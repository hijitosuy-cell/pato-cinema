# Mini servidor de Pato Cinema (solo para este equipo). Se abre con «Abrir Pato Cinema.vbs».
$root = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot 'app'))
$port = 4321
function Open-PatoApp {
  $url = "http://localhost:$port/"
  $chrome = @("$env:ProgramFiles\Google\Chrome\Application\chrome.exe", "${env:ProgramFiles(x86)}\Google\Chrome\Application\chrome.exe", "$env:LocalAppData\Google\Chrome\Application\chrome.exe") | Where-Object { Test-Path $_ } | Select-Object -First 1
  $edge = @("${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe", "$env:ProgramFiles\Microsoft\Edge\Application\msedge.exe") | Where-Object { Test-Path $_ } | Select-Object -First 1
  if ($chrome) { Start-Process $chrome "--app=$url --start-maximized" }
  elseif ($edge) { Start-Process $edge "--app=$url --start-maximized" }
  else { Start-Process $url }
}
try { Invoke-WebRequest "http://localhost:$port/manifest.webmanifest" -UseBasicParsing -TimeoutSec 2 | Out-Null; Open-PatoApp; exit } catch {}
$mime = @{ '.html'='text/html; charset=utf-8'; '.js'='text/javascript'; '.css'='text/css'; '.json'='application/json'; '.webmanifest'='application/manifest+json'; '.png'='image/png'; '.webp'='image/webp'; '.ico'='image/x-icon'; '.svg'='image/svg+xml'; '.woff2'='font/woff2' }
$l = New-Object System.Net.HttpListener
$l.Prefixes.Add("http://localhost:$port/")
$l.Start()
Open-PatoApp
while ($l.IsListening) {
  try {
    $ctx = $l.GetContext()
    $p = [Uri]::UnescapeDataString($ctx.Request.Url.AbsolutePath)
    if ($p -eq '/sub') {
      # Paso para subtítulos del Internet Archive (no permiten leerlos directamente desde la app)
      $u = [Uri]$ctx.Request.QueryString['u']
      if ($u -and ($u.Host -eq 'archive.org' -or $u.Host.EndsWith('.archive.org')) -and $u.AbsolutePath -match '\.(srt|vtt)$') {
        $txt = (Invoke-WebRequest $u -UseBasicParsing -TimeoutSec 20).Content
        if ($txt -is [byte[]]) { $txt = [Text.Encoding]::UTF8.GetString($txt) }
        $b = [Text.Encoding]::UTF8.GetBytes([string]$txt)
        $ctx.Response.ContentType = 'text/plain; charset=utf-8'
        $ctx.Response.ContentLength64 = $b.Length
        $ctx.Response.OutputStream.Write($b, 0, $b.Length)
      } else { $ctx.Response.StatusCode = 400 }
      $ctx.Response.Close(); continue
    }
    if ($p -eq '/') { $p = '/index.html' }
    $f = [IO.Path]::GetFullPath((Join-Path $root ($p.TrimStart('/') -replace '/', '\')))
    if (-not $f.StartsWith($root) -or -not (Test-Path -LiteralPath $f -PathType Leaf)) { $f = Join-Path $root 'index.html' }
    $ext = [IO.Path]::GetExtension($f).ToLower()
    $ctx.Response.ContentType = $(if ($mime[$ext]) { $mime[$ext] } else { 'application/octet-stream' })
    if ($ext -eq '.html' -or $f.EndsWith('sw.js') -or $f.EndsWith('precache.json')) { $ctx.Response.Headers.Add('Cache-Control', 'no-cache') }
    $bytes = [IO.File]::ReadAllBytes($f)
    $ctx.Response.ContentLength64 = $bytes.Length
    $ctx.Response.OutputStream.Write($bytes, 0, $bytes.Length)
    $ctx.Response.Close()
  } catch { try { $ctx.Response.Abort() } catch {} }
}
