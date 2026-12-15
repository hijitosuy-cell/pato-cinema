# Deja al «portero» arrancando solo con Windows (un acceso directo en la carpeta Inicio) y lo prende ahora
$dir = Split-Path -Parent $PSScriptRoot
$s = [Environment]::GetFolderPath('Startup')
$w = New-Object -ComObject WScript.Shell
$l = $w.CreateShortcut("$s\Pato portero.lnk")
$l.TargetPath = 'wscript.exe'
$l.Arguments = '"' + $dir + '\Pato portero.vbs"'
$l.WorkingDirectory = $dir
$l.Save()
Start-Process wscript.exe ('"' + $dir + '\Pato portero.vbs"')
Start-Sleep 3
if (Test-Path "$s\Pato portero.lnk") { 'Acceso directo en Inicio: listo' }
Get-CimInstance Win32_Process -Filter "Name='node.exe'" | Where-Object CommandLine -like '*portero*' | ForEach-Object { 'Portero prendido, proceso ' + $_.ProcessId }
