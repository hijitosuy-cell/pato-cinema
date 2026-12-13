// Videos de la videoteca que se ven pero no suenan: traen el audio en Dolby (AC3/E-AC3), DTS o TrueHD y Chrome no lo reproduce.
// Se mira qué audio trae cada archivo y, en la PC, se pasa a AAC con el servidor de la app (la imagen no se toca).
import { listVideos, getVideo, updateVideo, videoBlob, cambiarArchivo, guardarCopia } from './videoteca.js';
import { toast } from '../components/ui.jsx';

const DIFICIL = { 'ac-3': 'Dolby AC3', 'ec-3': 'Dolby E-AC3', dtsc: 'DTS', dtsh: 'DTS', dtsl: 'DTS', dtse: 'DTS', mlpa: 'TrueHD', A_AC3: 'Dolby AC3', A_EAC3: 'Dolby E-AC3', A_DTS: 'DTS', A_TRUEHD: 'TrueHD' };
const texto = async (b) => new TextDecoder('latin1').decode(await b.arrayBuffer());

/** Qué audio trae el archivo: { pistas:[códigos], mudo: nombre del formato que este navegador no reproduce, o null } */
export async function audioDe(blob) {
  const cab = await texto(blob.slice(0, 64)); let pistas = [];
  if (cab.slice(4, 8) === 'ftyp') {
    // MP4: se salta de caja en caja hasta «moov», que tiene la lista de pistas
    for (let p = 0; p < blob.size - 8;) {
      const d = new DataView(await blob.slice(p, p + 16).arrayBuffer()); let n = d.getUint32(0);
      const tipo = String.fromCharCode(d.getUint8(4), d.getUint8(5), d.getUint8(6), d.getUint8(7));
      if (n === 1 && d.byteLength >= 16) n = Number(d.getBigUint64(8)); else if (n === 0) n = blob.size - p;
      if (n < 8) break;
      if (tipo === 'moov') { const t = await texto(blob.slice(p, p + Math.min(n, 64 * 2 ** 20))); for (const m of t.matchAll(/stsd[\s\S]{12}([\s\S]{4})/g)) if (/^(mp4a|ac-3|ec-3|dts[chle]|mlpa|Opus|fLaC|\.mp3)$/.test(m[1])) pistas.push(m[1]); break; }
      p += n;
    }
  } else if (cab.startsWith('\x1aE\xdf\xa3')) {
    const t = await texto(blob.slice(0, 4 * 2 ** 20)); const fin = t.indexOf('\x1f\x43\xb6\x75'); // hasta el primer bloque de video
    pistas = [...(fin > 0 ? t.slice(0, fin) : t).matchAll(/A_(?:AC3|EAC3|DTS|TRUEHD|AAC|OPUS|VORBIS|FLAC|MPEG|PCM)/g)].map((m) => m[0]);
  }
  const puede = (c) => { const k = { A_AC3: 'ac-3', A_EAC3: 'ec-3', A_DTS: 'dtsc', A_TRUEHD: 'mlpa' }[c] || c; return !!document.createElement('video').canPlayType(`video/mp4; codecs="${k}"`); };
  const raras = pistas.filter((c) => DIFICIL[c] && !puede(c));
  return { pistas, mudo: pistas.length && raras.length === pistas.length ? DIFICIL[pistas[0]] : null };
}

async function servidor() { try { const r = await fetch('audio', { cache: 'no-store' }); return /json/.test(r.headers.get('content-type') || '') ? await r.json() : null; } catch { return null; } }

let andando = null, deNuevo = false;
/** Revisa toda la videoteca y arregla los videos sin sonido, de a uno */
export function revisarSonido() {
  if (andando) { deNuevo = true; return andando; }
  return (andando = arreglar().catch((e) => console.warn('sonido', e)).then(hacerCopias).catch((e) => console.warn('copias', e)).finally(() => { andando = null; if (deNuevo) { deNuevo = false; revisarSonido(); } }));
}
async function arreglar() {
    const pend = [];
    for (const v of await listVideos()) {
      if (v.sonido === 'ok') continue;
      try { const { mudo } = await audioDe(await videoBlob(v)); if (mudo) pend.push([v.id, mudo]); else await updateVideo(v.id, { sonido: 'ok' }); } catch {}
    }
    if (!pend.length) return;
    const s = await servidor();
    if (!s?.ffmpeg) { for (const [id, mudo] of pend) await updateVideo(id, { sonido: mudo }); toast(`${pend.length === 1 ? 'Un video tiene' : pend.length + ' videos tienen'} el sonido en ${pend[0][1]}, que el navegador no reproduce. ${/^localhost$/.test(location.hostname) ? 'Cerrá Pato Cinema y abrilo de nuevo desde su ícono para que lo arregle' : 'Abrí Pato Cinema en la PC para arreglarlo'}.`, 'VolumeX', 9000); return; }
    const total = pend.length; let hechas = 0;
    while (pend.length) {
      // primero el que se está mirando
      const k = Math.max(0, pend.findIndex(([id]) => id === mirando)), [id, mudo] = pend[k];
      const v = await getVideo(id); if (!v) { pend.splice(k, 1); continue; } const nombre = v.series ? `${v.series}${v.episode != null ? ` E${v.episode}` : ''}` : v.title;
      const va = (p) => contar({ sonido: true, hechas, total, nombre, p, id, faltan: pend.map((x) => x[0]) }); va(0);
      // la PC lo convierte mientras lo recibe (la mitad del trabajo); después vuelve y se guarda (la otra mitad)
      const t = setInterval(async () => { const x = (await servidor())?.va; if (x && copias?.p < 0.5) va(x.p / 2); }, 2000);
      try {
        const viejo = await videoBlob(v);
        const r = await fetch('audio', { method: 'POST', body: viejo }); clearInterval(t); if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error || r.status);
        const bytes = +r.headers.get('content-length') || viejo.size; let n = 0, ult = 0;
        const cuenta = new TransformStream({ transform(x, c) { n += x.byteLength; if (Date.now() - ult > 1000) { ult = Date.now(); va(0.5 + n / bytes * 0.49); } c.enqueue(x); } });
        await cambiarArchivo(id, new Response(r.body.pipeThrough(cuenta), { headers: r.headers })); hechas++;
        dispatchEvent(new CustomEvent('patotv:sonido', { detail: id }));
        toast(`«${nombre}» ya tiene sonido`, 'Volume2', 5000);
      } catch (e) { console.warn('sonido', e); await updateVideo(id, { sonido: mudo }); toast(`No pude arreglar el sonido de «${nombre}». El video quedó como estaba.`, 'VolumeX', 7000); } finally { clearInterval(t); }
      pend.splice(pend.findIndex((x) => x[0] === id), 1);
    }
    contar(null);
}
let mirando = null;
/** El video que se está viendo se arregla antes que los demás */
export const mirarPrimero = (id) => { mirando = id; };

// ——— copias para el celular: los iPhone no abren MKV ni Dolby, y 3 GB por película no entran en un teléfono ———
/** Cómo va el arreglo del sonido (con `sonido`) o la preparación de las copias: { hechas, total, nombre, p } o null si no hay nada en marcha */
export let copias = null;
const contar = (c) => { copias = c; dispatchEvent(new Event('patotv:copias')); };
const fallidas = new Set();
async function hacerCopias() {
  if (!/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) return;
  const faltan = [];
  for (const v of await listVideos()) {
    if (v.copia || v.store !== 'opfs' || fallidas.has(v.id)) continue;
    const f = await videoBlob(v).catch(() => null); if (!f) continue;
    // ya es un MP4 liviano con audio común: sirve tal cual
    if (/mp4/.test(v.mime) && f.size < 1.5e9 && f.size / (v.dur || 1) < 4e5 && v.sonido === 'ok') { const { pistas } = await audioDe(f).catch(() => ({ pistas: [] })); if (pistas.every((p) => p === 'mp4a')) { await updateVideo(v.id, { copia: 'igual' }); continue; } }
    faltan.push(v.id);
  }
  if (!faltan.length) return; const s = await servidor(); if (!s?.copia || !s.ffmpeg) return;
  let hechas = 0;
  for (const id of faltan) {
    const v = await getVideo(id); if (!v) continue; contar({ hechas, total: faltan.length, nombre: v.title, p: 0 });
    try {
      const r = await fetch('copia', { method: 'POST', body: await videoBlob(v) }); const { j, error } = await r.json(); if (!j) throw new Error(error || r.status);
      for (;;) {
        await new Promise((ok) => setTimeout(ok, 3000));
        const e = await fetch('copia?j=' + j, { cache: 'no-store' }).then((x) => x.json()); if (e.error) throw new Error(e.error);
        contar({ hechas, total: faltan.length, nombre: v.title, p: e.p }); if (e.lista) break;
      }
      await guardarCopia(id, await fetch(`copia?j=${j}&archivo=1`, { cache: 'no-store' })); hechas++;
    } catch (e) { console.warn('copia', e); fallidas.add(id); }
  }
  contar(null); if (hechas) toast(`${hechas === 1 ? 'Un video listo' : hechas + ' videos listos'} para ver y guardar en el celular`, 'Smartphone', 6000);
}
