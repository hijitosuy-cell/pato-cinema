// Pantalla completa pedida desde el celular: aprieta F11, pero solo si la ventana de adelante es Pato Cinema.
import { execFile } from 'node:child_process';
const PS = `Add-Type -Namespace P -Name W -MemberDefinition '[DllImport("user32.dll")] public static extern IntPtr GetForegroundWindow(); [DllImport("user32.dll", CharSet=CharSet.Unicode)] public static extern int GetWindowText(IntPtr h, System.Text.StringBuilder s, int n); [DllImport("user32.dll")] public static extern uint GetWindowThreadProcessId(IntPtr h, out uint p); [DllImport("user32.dll")] public static extern void keybd_event(byte k, byte s, uint f, UIntPtr e);'
$h = [P.W]::GetForegroundWindow(); $t = New-Object Text.StringBuilder 200; [void][P.W]::GetWindowText($h, $t, 200); $p = 0; [void][P.W]::GetWindowThreadProcessId($h, [ref]$p)
if ($t.ToString() -like 'Pato*' -and (Get-Process -Id $p).ProcessName -in 'chrome','msedge') { [P.W]::keybd_event(0x7A, 0, 0, [UIntPtr]::Zero); [P.W]::keybd_event(0x7A, 0, 2, [UIntPtr]::Zero); 'si' } else { 'no' }`;
export function pantalla(req, res) {
  const fin = (c, x) => { res.writeHead(c, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(x)); };
  if (!/^(::1|(::ffff:)?127\.0\.0\.1)$/.test(req.socket.remoteAddress || '')) return fin(403, {});
  if (req.method !== 'POST') return fin(200, { f11: 1, portero: 1 });
  if (req.headers['x-pato'] !== '1' || process.platform !== 'win32') return fin(403, {});
  execFile('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', PS], { windowsHide: true, timeout: 8000 }, (e, out) => fin(200, { ok: !e && /si/.test(out) }));
}
