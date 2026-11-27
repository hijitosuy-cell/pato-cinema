// «Llevar a casa»: guarda películas y capítulos en el dispositivo para verlos sin internet,
// como cuando te llevabas la cinta del videoclub. Solo fuentes legales o propias
// (copias libres del Internet Archive, tus enlaces y tu Jellyfin).
// El vídeo va a Cache Storage ("pato-videos") y la ficha a localStorage, así el reproductor funciona sin conexión.
const CACHE = 'pato-videos';
const META = 'patocinema:downloads';

export function listDownloads() { try { return JSON.parse(localStorage.getItem(META) || '[]'); } catch { return []; } }
function saveMeta(l) { try { localStorage.setItem(META, JSON.stringify(l)); } catch {} emit(); }

/** Descarga ya guardada para este id de obra/capítulo */
export const findDownload = (itemId) => listDownloads().find((d) => d.id === itemId);
/** Ficha guardada para poder abrir la obra sin conexión */
export function offlineWork(workId) {
  const d = listDownloads().find((x) => x.workId === workId || x.id === workId);
  return d?.work ? { ...d.work, id: workId } : null;
}

// ——— Descargas en curso (sobreviven a cambiar de pantalla) ———
const active = new Map(); // id -> { id, title, poster, p, got, ctrl }
const subs = new Set();
function emit() { subs.forEach((f) => f()); }
export function onDownloads(f) { subs.add(f); return () => subs.delete(f); }
export const activeDownloads = () => [...active.values()];
export const activeFor = (id) => active.get(id) || null;

export async function isDownloaded(url) { if (!('caches' in window)) return false; const c = await caches.open(CACHE); return !!(await c.match(url)); }

/**
 * Guarda un vídeo. meta: { id, workId, ep, title, poster, work }
 * Se escribe directamente a disco a medida que llega (no ocupa memoria).
 */
export async function download(url, meta, onProgress) {
  if (!('caches' in window)) throw new Error('Este navegador no permite guardar vídeos sin conexión');
  if (active.has(meta.id)) throw new Error('Ya se está descargando');
  const ctrl = new AbortController();
  const job = { id: meta.id, title: meta.title, poster: meta.poster, p: 0, got: 0, ctrl };
  active.set(meta.id, job); emit();
  try {
    if (navigator.storage?.persist) navigator.storage.persist().catch(() => {});
    const res = await fetch(url, { signal: ctrl.signal });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const total = +res.headers.get('content-length') || 0;
    const reader = res.body.getReader();
    let last = 0;
    const counted = new ReadableStream({
      async pull(c) {
        const { done, value } = await reader.read();
        if (done) { c.close(); return; }
        job.got += value.length; job.p = total ? job.got / total : 0;
        c.enqueue(value);
        const now = Date.now(); if (now - last > 250) { last = now; onProgress?.(job.p, job.got); emit(); }
      },
      cancel(r) { reader.cancel(r); },
    });
    const type = res.headers.get('content-type') || 'video/mp4';
    const c = await caches.open(CACHE);
    await c.put(url, new Response(counted, { headers: { 'Content-Type': type } }));
    const l = listDownloads().filter((d) => d.id !== meta.id);
    l.unshift({ url, size: job.got, at: new Date().toISOString(), ...meta });
    active.delete(meta.id); saveMeta(l); onProgress?.(1, job.got);
    return job.got;
  } catch (e) {
    active.delete(meta.id); emit();
    if (e.name === 'AbortError') throw new Error('Descarga cancelada');
    throw e;
  }
}
export function cancelDownload(id) { active.get(id)?.ctrl.abort(); }

export async function removeDownload(urlOrId) {
  const d = listDownloads().find((x) => x.url === urlOrId || x.id === urlOrId); if (!d) return;
  try { const c = await caches.open(CACHE); await c.delete(d.url); } catch {}
  saveMeta(listDownloads().filter((x) => x !== d && x.url !== d.url));
}

export async function offlineBlobUrl(url) {
  if (!('caches' in window)) return null;
  const c = await caches.open(CACHE); const r = await c.match(url); if (!r) return null;
  return URL.createObjectURL(await r.blob());
}

/** Guarda el archivo en el dispositivo (descarga clásica) */
export function saveFile(url, name) {
  const a = document.createElement('a'); a.href = url; a.download = name || ''; a.target = '_blank'; a.rel = 'noreferrer'; document.body.appendChild(a); a.click(); a.remove();
}

export function srtToVtt(s) {
  return 'WEBVTT\n\n' + s.replace(/\r/g, '').replace(/^\d+\s*$/gm, '').replace(/(\d{2}:\d{2}:\d{2}),(\d{3})/g, '$1.$2').replace(/\n{3,}/g, '\n\n').trim();
}

/** Lo justo de la ficha para mostrarla sin conexión */
export function workSnapshot(w) {
  const pick = ['id', 'src', 'type', 'title', 'originalTitle', 'year', 'poster', 'backdrop', 'overview', 'runtime', 'rating', 'genres', 'tmdbId', 'imdbId', 'wdId', 'iaId', 'tagline'];
  const o = {}; pick.forEach((k) => { if (w[k] != null) o[k] = w[k]; });
  if (w.directors) o.directors = w.directors.slice(0, 3).map((d) => (typeof d === 'string' ? d : { name: d.name, id: d.id }));
  if (w.cast) o.cast = w.cast.slice(0, 8).map((c) => ({ name: c.name, id: c.id, character: c.character }));
  return o;
}
