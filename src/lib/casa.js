// Ver en este aparato la videoteca de la PC de casa: se conecta directo a la PC (WebRTC con PeerJS)
// y pide el video por partes; el service worker se las da al reproductor como si fuera un archivo común.
import { familia, presentarse, aprender } from './familia.js';
const PRE = 'patotv-';
const pendientes = new Map(); let con = null, abriendo = null, codigo = null, rid = 0;

// el código de la PC: el mismo que se usa para el control con el celular
export const codigoCasa = () => { try { return localStorage.getItem('patotv:casa') || localStorage.getItem('patotv:mando-tele'); } catch { return null; } };
export const guardarCodigoCasa = (c) => { try { localStorage.setItem('patotv:casa', c); } catch {} dispatchEvent(new Event('patotv:casa')); };
export const limpiarCodigo = (t) => t.trim().toLowerCase().replace(/[^a-z0-9]/g, '');

function conectar(id) {
  if (con?.open && codigo === id) return Promise.resolve(con);
  if (abriendo && codigo === id) return abriendo;
  con?.close(); con = null; codigo = id;
  const este = import('peerjs').then(({ Peer }) => new Promise((ok, mal) => {
    const p = new Peer({ debug: 0 }); let listo = false;
    const falla = (e) => { if (listo) return; listo = true; clearTimeout(fin); p.destroy(); mal(e); };
    const fin = setTimeout(() => falla(new Error('La PC no contesta')), 12000);
    p.on('open', () => {
      const c = p.connect(PRE + id, { reliable: true, metadata: { casa: 1 } });
      c.on('open', () => { if (listo) return; listo = true; clearTimeout(fin); con = c; c.send(presentarse()); ok(c); });
      c.on('data', (d) => { if (d?.fam) return aprender(d.fam); const f = pendientes.get(d?.rid); if (f) { pendientes.delete(d.rid); f(d); } });
      c.on('close', () => { p.destroy(); if (con !== c) return; con = null; for (const f of pendientes.values()) f({ error: 'cortado' }); pendientes.clear(); });
    });
    p.on('error', falla);
  })).finally(() => { if (abriendo === este) abriendo = null; });
  return (abriendo = este);
}
async function pedir(msg, ms = 20000, id = codigoCasa()) {
  const c = await conectar(id);
  return new Promise((ok) => { const r = ++rid; const t = setTimeout(() => { pendientes.delete(r); if (con === c) { con = null; c.close(); } ok({ error: 'tarde' }); }, ms); pendientes.set(r, (d) => { clearTimeout(t); ok(d); }); c.send({ ...msg, rid: r }); });
}
// «~c» es la copia liviana que preparó la PC: un MP4 que abre cualquier celular. Los MKV o con Dolby todavía sin copia no se pueden ver acá.
export const idBase = (id) => String(id).split('~')[0];
const listo = (v) => /~c$/.test(v.id) || (v.falta !== true && /mp4|quicktime/.test(v.mime || ''));
/** Cómo va la PC preparando las copias ({ hechas, total, nombre, p }) según la última lista */
export let copiasPC = null;
export const hayCasa = () => familia().length > 0;
// se prueba primero la última que contestó y después los demás aparatos enlazados, hasta dar con el que tiene los videos
export async function listaDeLaPC() {
  const ult = localStorage.getItem('patotv:casa'); let alguno = false, error = null;
  const ids = [...new Set([ult, ...familia().sort((a, b) => (b.n === 'PC') - (a.n === 'PC')).map((x) => x.id)].filter(Boolean))];
  for (const id of ids) {
    const d = await pedir({ vt: 'lista' }, 10000, id).catch((e) => ({ error: e.message }));
    if (d.l?.length) { try { localStorage.setItem('patotv:casa', id); } catch {} copiasPC = d.copias || null; return d.l.map((v) => ({ ...v, prep: !listo(v) })); }
    if (d.l) alguno = true; else error = d.error;
  }
  if (!alguno && ids.length) throw new Error(error); return [];
}
// de a una parte por vez: si se piden varias juntas, los pedazos grandes se mezclan en la conexión y alguno no llega
let cola = Promise.resolve();
// los pedazos grandes llegan como Uint8Array: se pasan a ArrayBuffer para poder mandarlos al service worker
const plano = (b) => (b instanceof ArrayBuffer ? b : ArrayBuffer.isView(b) ? (b.byteOffset === 0 && b.byteLength === b.buffer.byteLength ? b.buffer : b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)) : b);
export const trozo = (id, s, e) => { const r = cola.then(() => pedir({ vt: 'trozo', id, s, e: e ?? s + 2 ** 20 - 1 }, 30000)).then((d) => (d.buf ? { ...d, buf: plano(d.buf) } : d)); cola = r.catch(() => {}); return r; };

// el service worker pide las partes del video a esta página
let escuchando = false;
export function atenderAlServiceWorker() {
  if (escuchando || !navigator.serviceWorker) return; escuchando = true;
  navigator.serviceWorker.addEventListener('message', async (ev) => {
    const q = ev.data?.vtCasa; if (!q || !ev.ports[0]) return;
    const d = await trozo(q.id, q.s, q.e).catch(() => ({ error: 'fallo' }));
    try { if (d.buf) ev.ports[0].postMessage({ buf: d.buf, total: d.total, type: d.type }, [d.buf]); else ev.ports[0].postMessage({ error: d.error || 'fallo' }); } catch { ev.ports[0].postMessage({ error: 'fallo' }); }
  });
  navigator.serviceWorker.startMessages?.(); // sin esto el navegador guarda los pedidos y no los entrega
}
// dirección para el reproductor: con service worker va por partes; si no hay, se trae el archivo entero
export async function direccion(it) {
  if (navigator.serviceWorker?.controller) { atenderAlServiceWorker(); return { url: `vt-casa/${encodeURIComponent(it.casa)}` }; }
  const partes = []; let s = 0, total = Infinity, type = 'video/mp4';
  while (s < total) { const d = await trozo(it.casa, s, s + 2 ** 22 - 1); if (!d.buf) throw new Error(d.error); partes.push(d.buf); total = d.total; type = d.type; s += d.buf.byteLength; }
  return { url: URL.createObjectURL(new Blob(partes, { type })), blob: true };
}
