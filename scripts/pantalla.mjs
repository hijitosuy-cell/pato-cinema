// Pantalla completa pedida desde el celular: aprieta F11, pero solo si la ventana de adelante es Pato Cinema.
import { execFile } from 'node:child_process';
const PS = `Add-Type -Namespace P -Name W -MemberDefinition '[DllImport("user32.dll")] public static extern IntPtr GetForegroundWindow(); [DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr h); [DllImport("user32.dll")] public static extern bool ShowWindow(IntPtr h, int c); [DllImport("user32.dll")] public static extern bool IsIconic(IntPtr h); [DllImport("user32.dll")] public static extern bool EnumWindows(EnumProc f, IntPtr l); public delegate bool EnumProc(IntPtr h, IntPtr l); [DllImport("user32.dll")] public static extern bool IsWindowVisible(IntPtr h); [DllImport("user32.dll", CharSet=CharSet.Unicode)] public static extern int GetWindowText(IntPtr h, System.Text.StringBuilder s, int n); [DllImport("user32.dll")] public static extern uint GetWindowThreadProcessId(IntPtr h, out uint p); [DllImport("user32.dll")] public static extern void keybd_event(byte k, byte s, uint f, UIntPtr e);'
# busca la ventana de Pato Cinema aunque haya otra adelante (por ejemplo si se tocó el celular o se clickeó otra cosa)
$es = { param($h) $t = New-Object Text.StringBuilder 200; [void][P.W]::GetWindowText($h, $t, 200); $p = 0; [void][P.W]::GetWindowThreadProcessId($h, [ref]$p); $t.ToString() -like 'Pato*' -and (Get-Process -Id $p).ProcessName -in 'chrome','msedge' }
$w = [P.W]::GetForegroundWindow(); if (-not (& $es $w)) { $w = [IntPtr]::Zero; [P.W]::EnumWindows({ param($h, $x) if ($w -eq [IntPtr]::Zero -and [P.W]::IsWindowVisible($h) -and (& $es $h)) { $global:w = $h }; $true }, [IntPtr]::Zero) | Out-Null }
if ($w -eq [IntPtr]::Zero) { 'no'; exit }
if ([P.W]::IsIconic($w)) { [void][P.W]::ShowWindow($w, 9) }
# Windows solo deja pasar al frente una ventana si se acaba de tocar una tecla: un Alt suelto lo habilita
if ([P.W]::GetForegroundWindow() -ne $w) { [P.W]::keybd_event(0x12, 0, 0, [UIntPtr]::Zero); [P.W]::keybd_event(0x12, 0, 2, [UIntPtr]::Zero); [void][P.W]::SetForegroundWindow($w); Start-Sleep -Milliseconds 250 }
if ([P.W]::GetForegroundWindow() -ne $w) { 'no'; exit }
[P.W]::keybd_event(0x7A, 0, 0, [UIntPtr]::Zero); [P.W]::keybd_event(0x7A, 0, 2, [UIntPtr]::Zero); 'si'`;
// Mientras Pato TV está en pantalla completa, su ventana queda por encima de todo (también de la barra de tareas de Windows,
// que a veces se queda adelante de Chrome). Al salir vuelve a ser una ventana común.
const ARRIBA = (si) => `Add-Type -Namespace P -Name A -MemberDefinition '[DllImport("user32.dll")] public static extern bool EnumWindows(EnumProc f, IntPtr l); public delegate bool EnumProc(IntPtr h, IntPtr l); [DllImport("user32.dll")] public static extern bool IsWindowVisible(IntPtr h); [DllImport("user32.dll", CharSet=CharSet.Unicode)] public static extern int GetWindowText(IntPtr h, System.Text.StringBuilder s, int n); [DllImport("user32.dll")] public static extern uint GetWindowThreadProcessId(IntPtr h, out uint p); [DllImport("user32.dll")] public static extern bool SetWindowPos(IntPtr h, IntPtr a, int x, int y, int cx, int cy, uint f); [DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr h);'
[P.A]::EnumWindows({ param($h, $x) if ([P.A]::IsWindowVisible($h)) { $t = New-Object Text.StringBuilder 200; [void][P.A]::GetWindowText($h, $t, 200); if ($t.ToString() -like 'Pato*') { $p = 0; [void][P.A]::GetWindowThreadProcessId($h, [ref]$p); if ((Get-Process -Id $p).ProcessName -in 'chrome','msedge') { [void][P.A]::SetWindowPos($h, [IntPtr](${si ? -1 : -2}), 0, 0, 0, 0, 0x13); ${si ? '[void][P.A]::SetForegroundWindow($h)' : ''} } } }; $true }, [IntPtr]::Zero) | Out-Null`;
export function pantalla(req, res) {
  const fin = (c, x) => { res.writeHead(c, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(x)); };
  if (!/^(::1|(::ffff:)?127\.0\.0\.1)$/.test(req.socket.remoteAddress || '')) return fin(403, {});
  if (req.method !== 'POST') return fin(200, { f11: 1, portero: 3 });
  if (req.headers['x-pato'] !== '1' || process.platform !== 'win32') return fin(403, {});
  const arriba = new URL(req.url, 'http://x').searchParams.get('arriba');
  if (arriba !== null) { execFile('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', ARRIBA(arriba === '1')], { windowsHide: true, timeout: 8000 }, () => {}); return fin(200, { ok: true }); }
  execFile('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', PS], { windowsHide: true, timeout: 8000 }, (e, out) => fin(200, { ok: !e && /si/.test(out) }));
}

// Cerrar la ventana de Pato Cinema (Apagar desde el control del celular). Solo desde esta PC.
const CERRAR = `Add-Type -Namespace P -Name C -MemberDefinition '[DllImport("user32.dll")] public static extern bool EnumWindows(EnumProc f, IntPtr l); public delegate bool EnumProc(IntPtr h, IntPtr l); [DllImport("user32.dll", CharSet=CharSet.Unicode)] public static extern int GetWindowText(IntPtr h, System.Text.StringBuilder s, int n); [DllImport("user32.dll")] public static extern bool IsWindowVisible(IntPtr h); [DllImport("user32.dll")] public static extern uint GetWindowThreadProcessId(IntPtr h, out uint p); [DllImport("user32.dll")] public static extern bool PostMessage(IntPtr h, uint m, IntPtr w, IntPtr l);'
[P.C]::EnumWindows({ param($h, $x) if ([P.C]::IsWindowVisible($h)) { $t = New-Object Text.StringBuilder 200; [void][P.C]::GetWindowText($h, $t, 200); if ($t.ToString() -like 'Pato Cinema*') { $p = 0; [void][P.C]::GetWindowThreadProcessId($h, [ref]$p); if ((Get-Process -Id $p).ProcessName -in 'chrome','msedge') { [void][P.C]::PostMessage($h, 0x10, [IntPtr]::Zero, [IntPtr]::Zero) } } }; $true }, [IntPtr]::Zero) | Out-Null`;
export function cerrar(req, res) {
  const fin = (c) => { res.writeHead(c); res.end(); };
  if (!/^(::1|(::ffff:)?127\.0\.0\.1)$/.test(req.socket.remoteAddress || '') || req.method !== 'POST' || req.headers['x-pato'] !== '1' || process.platform !== 'win32') return fin(403);
  execFile('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', CERRAR], { windowsHide: true, timeout: 10000 }, () => {}); fin(204);
}
