// Guardar en este aparato los videos de la PC de casa, para verlos aunque la PC esté apagada.
// Llegan de a pedazos por la red de la casa y cada pedazo queda guardado al instante: si se corta (se bloqueó el teléfono,
// se fue el wifi, se cerró la app), sigue desde donde iba.
import { trozo, idBase } from './casa.js';
import { agregarGuardado, getVideo, usage, fmtSize } from './videoteca.js';
import { toast } from '../components/ui.jsx';

const CH = 4 * 1024 * 1024, PEND = 'patotv:bajando';
let dbp = null;
const db = () => (dbp ||= new Promise((ok, ko) => { const r = indexedDB.open('pato-partes', 1); r.onupgradeneeded = () => r.result.createObjectStore('p'); r.onsuccess = () => ok(r.result); r.onerror = () => { dbp = null; ko(r.error); }; }));
const tx = async (modo, fn) => { const d = await db(); return new Promise((ok, ko) => { const t = d.transaction('p', modo); const r = fn(t.objectStore('p')); t.oncomplete = () => ok(r?.result); t.onabort = t.onerror = () => ko(t.error || new Error('Sin espacio')); }); };
const rango = (id) => IDBKeyRange.bound([id, 0], [id, Infinity]);
export const borrarPartes = (id) => tx('readwrite', (s) => s.delete(rango(id)));
export async function armar(v) { const l = await tx('readonly', (s) => s.getAll(rango(v.id))); const b = new Blob(l, { type: 'video/mp4' }); if (b.size !== v.size) throw new Error('A este video le falta una parte: borralo y guardalo de nuevo'); return b; }

export const idGuardado = (casa) => 'c-' + idBase(casa);
const leer = () => { try { return JSON.parse(localStorage.getItem(PEND)) || []; } catch { return []; } };
const anotar = (l) => { try { localStorage.setItem(PEND, JSON.stringify(l)); } catch {} };

// ——— la fila: de a uno por vez, sigue aunque cambies de pantalla ———
const fila = new Map(); const oyentes = new Set(); let andando = false, pantalla = null;
const avisar = () => { const l = [...fila.values()].map((x) => ({ ...x })); oyentes.forEach((f) => f(l)); };
export function onGuardar(f) { oyentes.add(f); f([...fila.values()].map((x) => ({ ...x }))); return () => oyentes.delete(f); }
export async function guardar(items) {
  const u = await usage(), falta = items.reduce((a, i) => a + i.size, 0);
  if (u?.quota && u.quota - u.used < falta * 1.03) { toast(`No entra: hacen falta ${fmtSize(falta)} y quedan ${fmtSize(Math.max(0, u.quota - u.used))}. Probá guardando de a una.`, 'AlertTriangle', 7000); return; }
  navigator.storage?.persist?.().catch(() => {});
  for (const it of items) { const id = idGuardado(it.id), ya = fila.get(id); if (ya && ya.estado !== 'error') continue; if (!(await getVideo(id))) fila.set(id, { id, it, p: 0, estado: 'espera' }); }
  anotar([...fila.keys()]); avisar(); correr();
}
export async function cancelar(id) { fila.delete(id); anotar([...fila.keys()]); avisar(); if (!andando || andando !== id) await borrarPartes(id).catch(() => {}); }
/** Lo que quedó a medias la última vez sigue solo cuando aparece la PC */
export function retomar(lista) {
  const p = new Set(leer()); if (!p.size) return; for (const x of fila.values()) if (x.estado === 'error') fila.delete(x.id);
  const l = lista.filter((v) => !v.prep && p.has(idGuardado(v.id))); if (l.length) guardar(l);
}
async function correr() {
  if (andando) return; let x;
  const prender = async () => { if (!document.hidden && andando) pantalla = await navigator.wakeLock?.request('screen').catch(() => null); }; // que no se apague la pantalla mientras baja
  document.addEventListener('visibilitychange', prender);
  while ((x = [...fila.values()].find((y) => y.estado === 'espera'))) {
    andando = x.id; if (!pantalla || pantalla.released) prender(); x.estado = 'baja'; avisar();
    try {
      const { it, id } = x; let n = (await tx('readonly', (s) => s.count(rango(id)))) || 0, fallos = 0;
      if (n) { const u = await tx('readonly', (s) => s.get([id, 0])); const marca = leerMarca(id); if (!u || marca !== it.size) { await borrarPartes(id); n = 0; } }
      ponerMarca(id, it.size);
      while (n * CH < it.size) {
        if (!fila.has(id)) break;
        const s = n * CH, e = Math.min(it.size, s + CH) - 1; const d = await trozo(it.id, s, e).catch((err) => ({ error: err.message }));
        if (!d.buf || d.total !== it.size || d.buf.byteLength !== e - s + 1) { if (d.error === 'no-esta' || (d.buf && d.total !== it.size)) throw new Error('Ese video cambió en la PC: probá otra vez'); if (++fallos > 6) throw new Error('Se cortó la conexión con la PC. Sigue solo cuando vuelva.'); await new Promise((ok) => setTimeout(ok, 1500 * fallos)); continue; }
        fallos = 0; const key = [id, n]; await tx('readwrite', (st) => st.put(new Blob([d.buf]), key)); n++; x.p = Math.min(1, (n * CH) / it.size); avisar();
      }
      if (!fila.has(id)) { await borrarPartes(id); ponerMarca(id); continue; }
      const { afiche, img } = it;
      await agregarGuardado({ id, casa: idBase(it.id), store: 'partes', name: it.title, size: it.size, mime: 'video/mp4', added: Date.now(), dur: it.dur, kind: it.kind || (it.series ? 'serie' : 'pelicula'), title: it.title, series: it.series, season: it.season, episode: it.episode, year: it.year, thumb: img, frame: img, poster: afiche ? img : null, workId: it.workId || null, wdId: it.wdId || null, workTitle: it.workTitle || null, linkTried: true, prog: null, subs: null, sonido: 'ok', copia: 'igual' });
      fila.delete(id); ponerMarca(id); toast(`«${it.title}» quedó guardada: ya la podés ver con la PC apagada`, 'CheckCircle2', 5000);
    } catch (e) { x.estado = 'error'; x.err = /quota|espacio/i.test(String(e?.name) + e?.message) ? 'No queda espacio en este aparato' : e.message; }
    anotar([...fila.keys()]); avisar();
  }
  andando = false; document.removeEventListener('visibilitychange', prender); pantalla?.release?.().catch(() => {}); pantalla = null;
}
const leerMarca = (id) => +localStorage.getItem('patotv:parte:' + id) || 0;
const ponerMarca = (id, n) => { try { if (n) localStorage.setItem('patotv:parte:' + id, n); else localStorage.removeItem('patotv:parte:' + id); } catch {} };
