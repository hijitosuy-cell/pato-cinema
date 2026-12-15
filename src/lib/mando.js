// El celular como control remoto de Pato TV: la tele y el celular se conectan directo (WebRTC con PeerJS).
// El servidor público de PeerJS solo los presenta; lo que se manda (canal, volumen) va de un aparato al otro.
import { aprender, presentarse } from './familia.js';
const PRE = 'patotv-', CLAVE = 'patotv:mando-id';
const nuevo = () => Array.from(crypto.getRandomValues(new Uint8Array(5)), (b) => 'abcdefghjkmnpqrstuvwxyz23456789'[b % 31]).join('');
let peer = null, abriendo = null, alRecibir = null, estado = null; const conns = new Set();
export const codigoGuardado = () => { try { return localStorage.getItem(CLAVE); } catch { return null; } };

// el código de este aparato: se arma una sola vez y se muestra enseguida, sin esperar al servidor
let sinGuardar = null;
export const miCodigo = () => { const g = codigoGuardado() || sinGuardar; if (g) return g; sinGuardar = nuevo(); try { localStorage.setItem(CLAVE, sinGuardar); } catch {} return sinGuardar; };
// cómo está la conexión: 'conectando' | 'listo' | 'ocupado' (otra ventana tiene este código) | 'sin-red'
let como = 'conectando'; const oyentes = new Set(); const pone = (x) => { if (x !== como) { como = x; oyentes.forEach((f) => f(x)); } };
export const oirMando = (f) => { oyentes.add(f); f(como); return () => oyentes.delete(f); };
// si hay dos ventanas de Pato Cinema, el código lo atiende la última que se usó
let cedido = false, otraVez = null, reloj = null, aviso = null; try { aviso = new BroadcastChannel('patotv-mando'); } catch {}
const pedirTurno = () => { cedido = false; aviso?.postMessage('mio'); };

// la tele: queda esperando celulares (mismo código siempre, así el celular se reconecta solo)
export function abrirTele(onCmd) {
  if (onCmd) alRecibir = onCmd; if (abriendo) return abriendo;
  return (abriendo = import('peerjs').then(({ Peer }) => new Promise((ok, mal) => {
    let intentos = 0; const id = miCodigo();
    const luego = (ms) => { clearTimeout(reloj); reloj = setTimeout(arrancar, ms); };
    const arrancar = () => {
      clearTimeout(reloj); if (cedido) return; try { peer?.destroy(); } catch {}
      const yo = peer = new Peer(PRE + id, { debug: 0 });
      peer.on('open', () => { if (yo !== peer) return; intentos = 0; pone('listo'); avisarPortero(id); navigator.storage?.persist?.().catch(() => {}); ok(id); });
      // si el código todavía figura ocupado (la página se recargó hace un instante) se reintenta el MISMO código:
      // así el celular que ya lo tiene guardado se vuelve a conectar solo
      peer.on('error', (e) => {
        if (yo !== peer || cedido) return;
        if (e.type === 'unavailable-id') { yo.destroy(); intentos++; if (intentos > 3) pone('ocupado'); luego(Math.min(8000, 1500 * intentos)); }
        else if (/^(network|server-error|socket-error|socket-closed)$/.test(e.type)) { if (!yo.open) { yo.destroy(); pone('sin-red'); luego(5000); } }
        else if (!yo.open && e.type === 'browser-incompatible') { abriendo = null; mal(e); }
      });
      peer.on('disconnected', () => { if (yo !== peer || yo.destroyed || cedido) return; pone('conectando'); setTimeout(() => { if (yo === peer && !yo.destroyed && yo.disconnected && !cedido) yo.reconnect(); }, 2000); });
      peer.on('connection', (c) => {
        const casa = c.metadata?.casa; // un aparato de casa que viene a ver la videoteca (no es un control)
        c.on('open', () => { c.send(presentarse(id)); if (!casa) { conns.add(c); if (estado) c.send(estado); } });
        c.on('data', (d) => { if (d?.fam) aprender(d.fam); else if (d?.ping) c.send({ pong: 1 }); else if (d?.vt) compartirVideoteca(c, d); else if (!casa) { if (alRecibir) alRecibir(d); else if (d?.c === 'pick') { try { localStorage.setItem('patotv:canal', String(d.key)); } catch {} location.hash = '#/tv'; } } });
        c.on('close', () => conns.delete(c));
      });
    };
    otraVez = () => { if (peer && !peer.destroyed && peer.open) return; pedirTurno(); intentos = 0; luego(600); };
    if (aviso) aviso.onmessage = (e) => { if (e.data !== 'mio') return; cedido = true; clearTimeout(reloj); try { peer?.destroy(); } catch {} };
    const volver = () => { if (!document.hidden && cedido) otraVez(); };
    addEventListener('focus', volver); document.addEventListener('visibilitychange', volver); addEventListener('online', () => { if (!cedido) otraVez(); });
    pedirTurno(); arrancar();
    // al cerrar o recargar la página se libera el código enseguida
    addEventListener('pagehide', () => { try { peer?.destroy(); } catch {} }); addEventListener('pageshow', (e) => { if (e.persisted) otraVez(); });
  })));
}
// al salir de Pato TV nadie atiende los botones; si llega un canal, se abre Pato TV en ese canal
export const soltarTele = () => { alRecibir = null; };
// la videoteca de este aparato, para los otros aparatos de casa: la lista y el video por partes
async function compartirVideoteca(c, d) {
  try {
    const vt = await import('./videoteca.js');
    if (d.vt === 'lista') {
      const l = (await vt.listVideos()).filter((v) => isFinite(v.dur) && v.dur > 20)
        .map((v) => ({ id: v.copia?.file ? v.id + '~c' : v.id, falta: !v.copia, kind: v.kind, workId: v.workId || null, wdId: v.wdId || null, workTitle: v.workTitle || null, afiche: !!v.poster, title: v.title, series: v.series || null, season: v.season ?? null, episode: v.episode ?? null, dur: Math.round(v.dur), year: v.year || null, img: v.poster || v.thumb || null, size: v.copia?.size || v.size, mime: v.copia?.file ? 'video/mp4' : v.mime }));
      const { copias } = await import('./sonido.js'); c.send({ rid: d.rid, l, copias });
    } else if (d.vt === 'trozo') {
      const [vid, cop] = String(d.id).split('~'); const meta = await vt.getVideo(vid); const blob = meta && await (cop && meta.copia?.file ? vt.copiaBlob(meta) : vt.videoBlob(meta));
      if (!blob) return c.send({ rid: d.rid, error: 'no-esta' });
      const s = Math.max(0, Math.floor(+d.s) || 0), e = Math.min(blob.size - 1, d.e == null ? s + 2 ** 21 - 1 : d.e, s + 2 ** 22 - 1);
      c.send({ rid: d.rid, total: blob.size, type: cop ? 'video/mp4' : meta.mime || blob.type || 'video/mp4', buf: await blob.slice(s, e + 1).arrayBuffer() });
    }
  } catch { try { c.send({ rid: d.rid, error: 'fallo' }); } catch {} }
}
/** Vuelve a probar ya mismo (al abrir el panel del código) */
export const reintentarMando = () => otraVez?.();
export const celularesConectados = () => conns.size;
export function contarALosCelulares(s) { estado = { ...estado, ...s }; for (const c of conns) if (c.open) try { c.send(s); } catch {} }

/** Les manda algo de una sola vez, sin guardarlo como estado (la programación de la guía, en partes) */
export function decirALosCelulares(s) { for (const c of conns) if (c.open) try { c.send(s); } catch {} }

// el celular: se conecta a la tele con su código y se queda conectado. Si la conexión muere (el teléfono se bloqueó,
// cambió de red, la tele se reinició) se vuelve a armar sola, sin tocar nada
export async function conectarCelular(id, { onEstado, onCambio }) {
  const { Peer } = await import('peerjs');
  let p = null, c = null, fin = false, vuelta = null, visto = 0, intento = 0, late = false; // late: la tele tiene una versión que contesta los latidos
  const otra = (ms) => { if (fin) return; clearTimeout(vuelta); vuelta = setTimeout(empezar, ms); };
  function empezar() {
    if (fin) return; clearTimeout(vuelta); const viejo = p; p = null; c = null; viejo?.destroy();
    onCambio('conectando'); const yo = ++intento, vale = () => !fin && yo === intento;
    const q = p = new Peer({ debug: 0 }); otra(12000);
    q.on('open', () => { if (!vale() || c) return; const k = c = q.connect(PRE + id, { reliable: true });
      k.on('open', () => { if (!vale()) return; clearTimeout(vuelta); visto = Date.now(); k.send(presentarse()); onCambio('listo'); });
      k.on('data', (d) => { if (!vale()) return; visto = Date.now(); if (d?.fam) { late = true; aprender(d.fam); } else if (!d?.pong) onEstado(d); });
      k.on('close', () => { if (vale()) { onCambio('perdido'); otra(1500); } });
      k.on('error', () => {}); });
    q.on('error', (e) => { if (!vale() || c?.open) return; if (e.type === 'peer-unavailable') onCambio('no-esta'); else if (/network|server-error|socket/.test(e.type)) onCambio('sin-red'); otra(4000); });
  }
  // latido: si la tele deja de contestar, se reconecta
  const pulso = setInterval(() => { if (document.hidden || !c?.open || !late) return; if (Date.now() - visto > 14000) empezar(); else try { c.send({ ping: 1 }); } catch {} }, 4000);
  let oculto = 0; const ver = () => { if (document.hidden) { oculto = Date.now(); return; } if (!c?.open || Date.now() - oculto > 8000) empezar(); else visto = Date.now(); };
  document.addEventListener('visibilitychange', ver); addEventListener('online', empezar); empezar();
  return { mandar: (d) => { if (c?.open) { c.send(d); return true; } return false; }, cerrar: () => { fin = true; clearTimeout(vuelta); clearInterval(pulso); document.removeEventListener('visibilitychange', ver); removeEventListener('online', empezar); p?.destroy(); } };
}

// En la PC (la app de localhost:4321) se le pasa el código al portero, que prende y apaga la ventana desde el celular
function avisarPortero(id) { if (!/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) return; fetch('/portero', { method: 'POST', headers: { 'x-pato': '1' }, body: id }).catch(() => {}); }
// El celular le pide al portero de la PC que abra o cierre Pato TV. Contesta false si la PC no responde
// (está apagada, sin internet o el portero no está instalado)
export async function avisarPC(id, que, extra = {}) {
  const { Peer } = await import('peerjs');
  return new Promise((ok) => {
    const q = new Peer({ debug: 0 }); let listo = false; const fin = (x) => { if (listo) return; listo = true; ok(x); setTimeout(() => q.destroy(), 1500); };
    q.on('open', () => { const c = q.connect(PRE + id + '-pc', { metadata: { portero: que, ...extra } }); c.on('error', () => {}); setTimeout(() => fin(true), 7000); });
    q.on('error', (e) => fin(e.type === 'peer-unavailable' ? false : null));
    setTimeout(() => fin(null), 15000);
  });
}
