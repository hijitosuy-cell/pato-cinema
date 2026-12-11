// El celular como control remoto de Pato TV: la tele y el celular se conectan directo (WebRTC con PeerJS).
// El servidor público de PeerJS solo los presenta; lo que se manda (canal, volumen) va de un aparato al otro.
const PRE = 'patotv-', CLAVE = 'patotv:mando-id';
const nuevo = () => Array.from(crypto.getRandomValues(new Uint8Array(5)), (b) => 'abcdefghjkmnpqrstuvwxyz23456789'[b % 31]).join('');
let peer = null, abriendo = null, alRecibir = null, estado = null; const conns = new Set();
export const codigoGuardado = () => { try { return localStorage.getItem(CLAVE); } catch { return null; } };

// la tele: queda esperando celulares (mismo código siempre, así el celular se reconecta solo)
export function abrirTele(onCmd) {
  alRecibir = onCmd; if (peer && !peer.destroyed) return abriendo;
  return (abriendo = import('peerjs').then(({ Peer }) => new Promise((ok, mal) => {
    const guardado = codigoGuardado(); let id = guardado || nuevo(), intentos = 0;
    const arrancar = () => {
      peer = new Peer(PRE + id, { debug: 0 });
      peer.on('open', () => { try { localStorage.setItem(CLAVE, id); } catch {} ok(id); });
      // si el código todavía figura ocupado (la página se recargó hace un instante) se reintenta el MISMO código:
      // así el celular que ya lo tiene guardado se vuelve a conectar solo. Solo un código nuevo se cambia si está tomado.
      peer.on('error', (e) => {
        if (e.type === 'unavailable-id') { peer.destroy(); intentos++; if (!guardado && intentos > 2) id = nuevo(); setTimeout(arrancar, Math.min(8000, 1500 * intentos)); }
        else if (e.type === 'network' || e.type === 'server-error' || e.type === 'socket-error') { if (!peer.open) { peer.destroy(); setTimeout(arrancar, 5000); } }
        else if (!peer.open) mal(e);
      });
      peer.on('disconnected', () => { if (!peer.destroyed) setTimeout(() => peer.reconnect(), 2000); });
      peer.on('connection', (c) => { c.on('open', () => { conns.add(c); if (estado) c.send(estado); }); c.on('data', (d) => alRecibir?.(d)); c.on('close', () => conns.delete(c)); });
    };
    arrancar();
    // al cerrar o recargar la página se libera el código enseguida
    addEventListener('pagehide', () => { try { peer?.destroy(); } catch {} });
  })));
}
export const celularesConectados = () => conns.size;
export function contarALosCelulares(s) { estado = { ...estado, ...s }; for (const c of conns) if (c.open) try { c.send(s); } catch {} }

// el celular: se conecta a la tele con su código
export async function conectarCelular(id, { onEstado, onCambio }) {
  const { Peer } = await import('peerjs');
  let p = new Peer({ debug: 0 }), c = null, fin = false, vuelta = null;
  const conectar = () => { if (fin) return; onCambio('conectando'); c = p.connect(PRE + id, { reliable: true });
    c.on('open', () => onCambio('listo')); c.on('data', (d) => onEstado(d));
    c.on('close', () => { if (!fin) { onCambio('perdido'); clearTimeout(vuelta); vuelta = setTimeout(conectar, 2500); } });
    c.on('error', () => {}); };
  p.on('open', conectar);
  p.on('error', (e) => { if (e.type === 'peer-unavailable') { onCambio('no-esta'); clearTimeout(vuelta); vuelta = setTimeout(conectar, 4000); } else if (e.type === 'network' || e.type === 'server-error') onCambio('sin-red'); });
  p.on('disconnected', () => { if (!fin) setTimeout(() => p.reconnect(), 2000); });
  return { mandar: (d) => { if (c?.open) { c.send(d); return true; } return false; }, cerrar: () => { fin = true; clearTimeout(vuelta); p.destroy(); } };
}
