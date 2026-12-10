// Mi videoteca: tus propias películas, series y cortos guardados en este dispositivo, como los DVD de antes.
// El vídeo va al almacenamiento privado del navegador (OPFS si existe; si no, IndexedDB) y se ve sin internet.
// La ficha (título, tipo, temporada, portada, progreso…) va a IndexedDB.

const DB = 'pato-videoteca', META = 'meta', BLOBS = 'blobs';
let dbp = null;
function db() {
  if (!dbp) dbp = new Promise((ok, ko) => {
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => { const d = r.result; if (!d.objectStoreNames.contains(META)) d.createObjectStore(META, { keyPath: 'id' }); if (!d.objectStoreNames.contains(BLOBS)) d.createObjectStore(BLOBS); };
    r.onsuccess = () => ok(r.result); r.onerror = () => ko(r.error);
  });
  return dbp;
}
async function tx(store, mode, fn) {
  const d = await db();
  return new Promise((ok, ko) => { const t = d.transaction(store, mode); const s = t.objectStore(store); const r = fn(s); t.oncomplete = () => ok(r?.result); t.onerror = () => ko(t.error); t.onabort = () => ko(t.error || new Error('Sin espacio en el dispositivo')); });
}

// ——— avisos de cambios para que las pantallas se actualicen ———
const subs = new Set();
const emit = () => subs.forEach((f) => f());
export function onVideoteca(f) { subs.add(f); return () => subs.delete(f); }

export async function listVideos() { const l = (await tx(META, 'readonly', (s) => s.getAll())) || []; return l.sort((a, b) => b.added - a.added); }
export async function getVideo(id) { return tx(META, 'readonly', (s) => s.get(id)); }
export async function updateVideo(id, patch) { const v = await getVideo(id); if (!v) return; await tx(META, 'readwrite', (s) => s.put({ ...v, ...patch })); emit(); }
export async function saveProgress(id, t, d) { const v = await getVideo(id); if (!v) return; await tx(META, 'readwrite', (s) => s.put({ ...v, prog: { t, d, at: Date.now() } })); }

const hasOpfs = () => !!navigator.storage?.getDirectory && typeof FileSystemFileHandle !== 'undefined' && 'createWritable' in FileSystemFileHandle.prototype;
async function opfsDir() { const root = await navigator.storage.getDirectory(); return root.getDirectoryHandle('videoteca', { create: true }); }

/** Dirección para reproducir el vídeo guardado (hay que liberarla con URL.revokeObjectURL al terminar) */
export async function videoUrl(v) {
  let blob = null;
  if (v.store === 'opfs') { const dir = await opfsDir(); blob = await (await dir.getFileHandle(v.id)).getFile(); }
  else blob = await tx(BLOBS, 'readonly', (s) => s.get(v.id));
  if (!blob) throw new Error('No encuentro el archivo de este vídeo en el dispositivo');
  return URL.createObjectURL(blob);
}

export async function removeVideo(id) {
  const v = await getVideo(id);
  if (v?.store === 'opfs') { try { (await opfsDir()).removeEntry(id); } catch {} }
  await tx(BLOBS, 'readwrite', (s) => s.delete(id)).catch(() => {});
  await tx(META, 'readwrite', (s) => s.delete(id)); emit();
}

export async function usage() {
  const e = await navigator.storage?.estimate?.().catch(() => null);
  return e ? { used: e.usage || 0, quota: e.quota || 0 } : null;
}
export const fmtSize = (b) => (b >= 1e9 ? `${(b / 1e9).toFixed(1).replace('.', ',')} GB` : `${Math.max(1, Math.round(b / 1e6))} MB`);

// ——— leer el nombre del archivo: «Los.Simpson.S02E05.1990.mp4» → serie, temporada, capítulo, año ———
export function guessFromName(name) {
  let n = name.replace(/\.[a-z0-9]{2,4}$/i, '').replace(/[._]+/g, ' ').replace(/\s+/g, ' ').trim();
  let season = null, episode = null, series = null, year = null;
  const se = n.match(/\bs(\d{1,2})\s?e(\d{1,3})\b/i) || n.match(/\b(\d{1,2})x(\d{1,3})\b/) || n.match(/\btemporada\s?(\d{1,2}).*?cap[ií]tulo\s?(\d{1,3})/i);
  if (se) { season = +se[1]; episode = +se[2]; series = n.slice(0, se.index).replace(/[-–(\s]+$/, '').trim() || null; }
  const y = n.match(/\b(19[0-9]{2}|20[0-4][0-9])\b/); if (y) year = +y[1];
  // fuera lo técnico: 1080p, x264, webrip…
  const clean = (s) => s.replace(/\b(1080p|720p|480p|2160p|4k|x26[45]|h26[45]|hevc|web-?dl|web-?rip|bluray|brrip|dvdrip|hdrip|aac|ac3|5 1|dual|latino|castellano|subs?)\b.*$/i, '').replace(/[\[(]\s*$/, '').trim();
  let title = series ? clean(n.slice(se.index + se[0].length)).replace(/^[-–\s]+/, '') : clean(year ? n.slice(0, n.indexOf(String(year))) : n);
  title = title.replace(/[-–(\[\s]+$/, '').trim();
  if (series && !title) title = `Capítulo ${episode}`;
  return { title: title || n, series: series && clean(series), season, episode, year };
}

// ——— leer duración y sacar una portada de un fotograma (también dice si el navegador puede reproducirlo) ———
export function probe(file, at) {
  return new Promise((ok) => {
    const own = typeof file !== 'string'; const url = own ? URL.createObjectURL(file) : file; const v = document.createElement('video');
    v.muted = true; v.playsInline = true; v.preload = 'metadata'; v.src = url;
    const done = (r) => { if (own) URL.revokeObjectURL(url); v.removeAttribute('src'); v.load(); ok(r); };
    const timer = setTimeout(() => done({ playable: false }), 20000);
    v.onerror = () => { clearTimeout(timer); done({ playable: false }); };
    v.onloadedmetadata = () => {
      const dur = v.duration && isFinite(v.duration) ? v.duration : 0;
      if (!v.videoWidth) { clearTimeout(timer); return done({ playable: !!dur, dur, audioOnly: true }); }
      v.currentTime = at != null ? at : Math.min(Math.max(dur * 0.12, 1), 240);
    };
    v.onseeked = () => {
      clearTimeout(timer);
      const w = 480, h = Math.round((v.videoHeight / v.videoWidth) * w) || 270;
      const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(v, 0, 0, w, h);
      done({ playable: true, dur: v.duration, w: v.videoWidth, h: v.videoHeight, thumb: c.toDataURL('image/jpeg', 0.78) });
    };
  });
}

/** Guarda un archivo de vídeo. onProgress(0..1). Devuelve la ficha creada. */
export async function addVideo(file, onProgress = () => {}) {
  const info = await probe(file);
  if (!info.playable) throw new Error(`«${file.name}» está en un formato que el navegador no puede reproducir. Probá con MP4 o WebM.`);
  navigator.storage?.persist?.().catch(() => {});
  const u = await usage(); if (u?.quota && u.quota - u.used < file.size * 1.05) throw new Error(`No hay espacio libre para «${file.name}» (${fmtSize(file.size)}). Liberá espacio o borrá algún vídeo.`);
  const id = 'vt-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  let store = 'idb';
  if (hasOpfs()) {
    try {
      const fh = await (await opfsDir()).getFileHandle(id, { create: true }); const w = await fh.createWritable();
      const r = file.stream().getReader(); let got = 0;
      for (;;) { const { done, value } = await r.read(); if (done) break; await w.write(value); got += value.byteLength; onProgress(got / file.size); }
      await w.close(); store = 'opfs';
    } catch (e) { try { (await opfsDir()).removeEntry(id); } catch {} if (/quota/i.test(String(e))) throw new Error('No hay espacio libre en el dispositivo para este vídeo.'); }
  }
  if (store === 'idb') { onProgress(0.5); await tx(BLOBS, 'readwrite', (s) => s.put(file, id)); onProgress(1); }
  const g = guessFromName(file.name);
  const kind = g.series ? 'serie' : info.dur && info.dur < 40 * 60 ? 'corto' : 'pelicula';
  const meta = { id, store, name: file.name, size: file.size, mime: file.type, added: Date.now(), dur: info.dur || 0, thumb: info.thumb || null, kind, title: g.title, series: g.series || null, season: g.season, episode: g.episode, year: g.year, prog: null, subs: null };
  await tx(META, 'readwrite', (s) => s.put(meta)); emit();
  return meta;
}

/** Nueva portada: otro fotograma del vídeo (en el segundo t) o una imagen que elijas */
export async function newCover(v, { t, image } = {}) {
  let thumb = null;
  if (image) thumb = await new Promise((ok) => { const r = new FileReader(); r.onload = () => ok(r.result); r.readAsDataURL(image); });
  else { const url = await videoUrl(v); thumb = (await probe(url, t))?.thumb; URL.revokeObjectURL(url); }
  if (thumb) await updateVideo(v.id, { thumb });
}
