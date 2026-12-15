// El «portero» de Pato Cinema: queda esperando, sin ventana, desde que se prende la PC.
// Cuando en el control del celular se toca Prender, abre Pato TV; con Apagar, cierra la ventana.
// Usa el mismo servidor de PeerJS que el control: solo lee el aviso, no se manda nada más.
import fs from 'node:fs';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const NOTA = path.join(dir, '.mando-codigo');
const leer = () => { try { return fs.readFileSync(NOTA, 'utf8').trim(); } catch { return ''; } };
const ps = (cmd) => new Promise((ok) => execFile('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', cmd], { windowsHide: true, timeout: 15000 }, (e, out) => ok(String(out || ''))));
// ventanas de Pato Cinema (Chrome o Edge): se buscan por el título
const VENTANAS = `Add-Type -Namespace P -Name V -MemberDefinition '[DllImport("user32.dll")] public static extern bool EnumWindows(EnumProc f, IntPtr l); public delegate bool EnumProc(IntPtr h, IntPtr l); [DllImport("user32.dll", CharSet=CharSet.Unicode)] public static extern int GetWindowText(IntPtr h, System.Text.StringBuilder s, int n); [DllImport("user32.dll")] public static extern bool IsWindowVisible(IntPtr h); [DllImport("user32.dll")] public static extern uint GetWindowThreadProcessId(IntPtr h, out uint p); [DllImport("user32.dll")] public static extern bool PostMessage(IntPtr h, uint m, IntPtr w, IntPtr l); [DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr h); [DllImport("user32.dll")] public static extern bool ShowWindow(IntPtr h, int c); [DllImport("user32.dll")] public static extern void keybd_event(byte k, byte s, uint f, UIntPtr e); [DllImport("user32.dll")] public static extern IntPtr GetForegroundWindow();'
$l = New-Object System.Collections.ArrayList
[P.V]::EnumWindows({ param($h, $x) if ([P.V]::IsWindowVisible($h)) { $t = New-Object Text.StringBuilder 200; [void][P.V]::GetWindowText($h, $t, 200); if ($t.ToString() -like 'Pato Cinema*') { $p = 0; [void][P.V]::GetWindowThreadProcessId($h, [ref]$p); if ((Get-Process -Id $p).ProcessName -in 'chrome','msedge') { [void]$l.Add($h) } } }; $true }, [IntPtr]::Zero) | Out-Null
`;
const abierta = async () => /\d/.test(await ps(VENTANAS + '$l.Count'));
async function prender() {
  log('abriendo');
  const vbs = path.join(dir, 'Pato Cinema.vbs').replace(/'/g, "''");
  const cmd = FRENTE.replace('#ABRIR#', `$v = Buscar; if ($v -ne [IntPtr]::Zero) { 'estaba colgada: la reinicio'; [void][P.F]::PostMessage($v, 0x10, [IntPtr]::Zero, [IntPtr]::Zero); for ($i = 0; $i -lt 40 -and (Buscar) -ne [IntPtr]::Zero; $i++) { Start-Sleep -Milliseconds 100 } }
Start-Process wscript.exe -ArgumentList ('"' + '${vbs}' + '"'), 'tv', 'ventana'`);
  execFile('powershell.exe', ['-NoProfile', '-NonInteractive', '-EncodedCommand', Buffer.from(cmd, 'utf16le').toString('base64')], { windowsHide: true, timeout: 40000 }, (e, out) => log(String(out || e?.message || '').trim().replace(/\s+/g, ' ')));
}
const FRENTE = String.raw`Add-Type -Namespace P -Name F -MemberDefinition @'
[DllImport("user32.dll")] public static extern bool EnumWindows(EnumProc f, IntPtr l); public delegate bool EnumProc(IntPtr h, IntPtr l);
[DllImport("user32.dll", CharSet=CharSet.Unicode)] public static extern int GetWindowText(IntPtr h, System.Text.StringBuilder s, int n);
[DllImport("user32.dll")] public static extern bool IsWindowVisible(IntPtr h);
[DllImport("user32.dll")] public static extern uint GetWindowThreadProcessId(IntPtr h, out uint p);
[DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr h);
[DllImport("user32.dll")] public static extern bool ShowWindow(IntPtr h, int c);
[DllImport("user32.dll")] public static extern IntPtr GetForegroundWindow();
[DllImport("user32.dll")] public static extern void keybd_event(byte k, byte s, uint f, UIntPtr e);
[DllImport("user32.dll")] public static extern bool PostMessage(IntPtr h, uint m, IntPtr w, IntPtr l);
[DllImport("user32.dll")] public static extern void SwitchToThisWindow(IntPtr h, bool a);
[DllImport("user32.dll")] public static extern bool AttachThreadInput(uint a, uint b, bool c);
[DllImport("user32.dll")] public static extern uint GetWindowThreadProcessId(IntPtr h, IntPtr p);
[DllImport("kernel32.dll")] public static extern uint GetCurrentThreadId();
[DllImport("user32.dll")] public static extern bool BringWindowToTop(IntPtr h);
[DllImport("user32.dll")] public static extern bool SetWindowPos(IntPtr h, IntPtr d, int x, int y, int cx, int cy, uint f);
'@
function Buscar {
  $script:v = [IntPtr]::Zero
  [P.F]::EnumWindows({ param($h, $x)
    if ([P.F]::IsWindowVisible($h)) {
      $t = New-Object Text.StringBuilder 200; [void][P.F]::GetWindowText($h, $t, 200); $n = $t.ToString()
      if ($n -like 'Pato Cinema*' -or $n -like 'localhost:4321*') { $p = 0; [void][P.F]::GetWindowThreadProcessId($h, [ref]$p); if ((Get-Process -Id $p).ProcessName -in 'chrome', 'msedge') { $script:v = $h } }
    }
    $true }, [IntPtr]::Zero) | Out-Null
  return $script:v
}
#ABRIR#
$h = [IntPtr]::Zero
for ($i = 0; $i -lt 200 -and $h -eq [IntPtr]::Zero; $i++) { Start-Sleep -Milliseconds 80; $h = Buscar }
if ($h -eq [IntPtr]::Zero) { 'no aparecio'; exit }
for ($i = 0; $i -lt 10; $i++) {
  $fg = [P.F]::GetForegroundWindow(); $a = [P.F]::GetWindowThreadProcessId($fg, [IntPtr]::Zero); $yo = [P.F]::GetCurrentThreadId()
  [void][P.F]::AttachThreadInput($yo, $a, $true)
  [P.F]::keybd_event(0x12, 0, 0, [UIntPtr]::Zero); [P.F]::keybd_event(0x12, 0, 2, [UIntPtr]::Zero)
  if ($i -eq 3) { [void][P.F]::ShowWindow($h, 6) }
  [void][P.F]::ShowWindow($h, 3); [void][P.F]::SetWindowPos($h, [IntPtr](-1), 0, 0, 0, 0, 0x43); [void][P.F]::SetWindowPos($h, [IntPtr](-2), 0, 0, 0, 0, 0x43)
  [void][P.F]::BringWindowToTop($h); [void][P.F]::SetForegroundWindow($h); [P.F]::SwitchToThisWindow($h, $true)
  [void][P.F]::AttachThreadInput($yo, $a, $false)
  Start-Sleep -Milliseconds 300
  if ([P.F]::GetForegroundWindow() -eq $h) { 'al frente'; exit }
}
'no quedo al frente'
`;
async function apagar() { await ps(VENTANAS + 'foreach ($h in $l) { [void][P.V]::PostMessage($h, 0x10, [IntPtr]::Zero, [IntPtr]::Zero) }'); log('apagada'); }

let ws = null, codigo = '', latido = null, ultimo = 0, abierto = 0;
const log = (...x) => console.log(new Date().toLocaleString('es-UY'), ...x);
function conectar() {
  codigo = leer(); clearInterval(latido);
  if (!/^[a-z0-9]{4,12}$/.test(codigo)) { setTimeout(conectar, 15000); return; } // todavía no se abrió Pato TV en esta PC
  const id = 'patotv-' + codigo + '-pc', token = Math.random().toString(36).slice(2);
  ws = new WebSocket(`wss://0.peerjs.com/peerjs?key=peerjs&id=${id}&token=${token}&version=1.5.4`);
  const yo = ws; abierto = 0; setTimeout(() => { if (ws === yo && !abierto) { log('no conecta, reintento'); try { yo.close(); } catch {} } }, 20000);
  ws.onopen = () => { latido = setInterval(() => { try { ws.send(JSON.stringify({ type: 'HEARTBEAT' })); } catch {} }, 5000); };
  ws.onmessage = (e) => {
    let d; try { d = JSON.parse(e.data); } catch { return; }
    if (d.type === 'OPEN') { abierto = Date.now(); log('esperando al control', codigo); }
    if (d.type === 'ID-TAKEN') { ws.close(); return; }
    if (d.type === 'OPEN' || d.type === 'HEARTBEAT') return;
    const pide = d.type === 'OFFER' && d.payload?.metadata?.portero;
    if (!pide || Date.now() - ultimo < 3000) return; ultimo = Date.now();
    log('pedido', pide); if (pide === 'prender') prender(); else if (pide === 'apagar') apagar();
  };
  ws.onclose = () => { if (ws !== yo) return; clearInterval(latido); ws = null; log('se cortó, reconecto'); setTimeout(conectar, 5000); };
  ws.onerror = () => {};
}
// si el código cambia (se vinculó otra vez), se vuelve a conectar con el nuevo
setInterval(() => { const c = leer(); if (c && c !== codigo) { try { ws?.close(); } catch {} } }, 20000);
conectar();
setInterval(() => { if (ws && Date.now() - abierto > 600000) { try { ws.close(); } catch {} } }, 60000);
