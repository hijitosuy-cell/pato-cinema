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

/** El archivo guardado de un vídeo (para pasarlo por partes a otro aparato de casa) */
export async function videoBlob(v) {
  if (v.store === 'opfs') { const dir = await opfsDir(); return (await dir.getFileHandle(v.file || v.id)).getFile(); }
  if (v.store === 'partes') return (await import('./guardar.js')).armar(v);
  return tx(BLOBS, 'readonly', (s) => s.get(v.id));
}
/** Dirección para reproducir el vídeo guardado (hay que liberarla con URL.revokeObjectURL al terminar) */
export async function videoUrl(v) {
  const blob = await videoBlob(v);
  if (!blob) throw new Error('No encuentro el archivo de este vídeo en el dispositivo');
  return URL.createObjectURL(blob);
}

/** Cambia el archivo de un vídeo por otro que llega de la red (por ejemplo, con el sonido arreglado). El viejo se borra recién al final. */
export async function cambiarArchivo(id, resp) {
  const v = await getVideo(id); if (!v) return; const total = +resp.headers.get('content-length') || 0; let patch;
  if (v.store === 'opfs') {
    const dir = await opfsDir(); const file = `${id}-${Date.now().toString(36)}`; const w = await (await dir.getFileHandle(file, { create: true })).createWritable();
    try { await resp.body.pipeTo(w); const f = await (await dir.getFileHandle(file)).getFile(); if (!f.size || (total && f.size !== total)) throw new Error('Llegó incompleto'); const p = await probe(f); if (!p.playable || Math.abs((p.dur || 0) - v.dur) > Math.max(5, v.dur * 0.02)) throw new Error('No quedó bien'); patch = { file, size: f.size }; }
    catch (e) { await dir.removeEntry(file).catch(() => {}); throw e; }
    const viejo = v.file || v.id; await updateVideo(id, { ...patch, mime: 'video/mp4', sonido: 'ok' });
    setTimeout(() => dir.removeEntry(viejo).catch(() => {}), 8000); // la tele puede estar usándolo: se le da tiempo a cambiar
  } else {
    const f = await resp.blob(); if (!f.size || (total && f.size !== total) || !(await probe(f)).playable) throw new Error('No quedó bien');
    await tx(BLOBS, 'readwrite', (s) => s.put(f, id)); await updateVideo(id, { size: f.size, mime: 'video/mp4', sonido: 'ok' });
  }
}
/** La copia liviana de un vídeo (MP4 720p que reproduce cualquier celular): la hace la PC y la reciben los otros aparatos de casa */
export async function guardarCopia(id, resp) {
  const v = await getVideo(id); if (!v || v.store !== 'opfs') return; const total = +resp.headers.get('content-length') || 0;
  const dir = await opfsDir(); const file = `${id}-copia-${Date.now().toString(36)}`;
  try {
    await resp.body.pipeTo(await (await dir.getFileHandle(file, { create: true })).createWritable());
    const f = await (await dir.getFileHandle(file)).getFile(); if (!f.size || (total && f.size !== total)) throw new Error('Llegó incompleta');
    const p = await probe(f); if (!p.playable || Math.abs((p.dur || 0) - v.dur) > Math.max(5, v.dur * 0.02)) throw new Error('No quedó bien');
    if (!(await getVideo(id))) throw new Error('El video ya no está');
    await updateVideo(id, { copia: { file, size: f.size } });
  } catch (e) { await dir.removeEntry(file).catch(() => {}); throw e; }
}
export async function copiaBlob(v) { return (await (await opfsDir()).getFileHandle(v.copia.file)).getFile(); }
/** Suma a esta videoteca un video que ya quedó guardado por partes (ver guardar.js) */
export async function agregarGuardado(meta) { await tx(META, 'readwrite', (s) => s.put(meta)); emit(); }
export async function removeVideo(id) {
  const v = await getVideo(id);
  if (v?.store === 'opfs') { try { (await opfsDir()).removeEntry(v.file || id); } catch {} }
  if (v?.copia?.file) opfsDir().then((d) => d.removeEntry(v.copia.file)).catch(() => {});
  if (v?.store === 'partes') await (await import('./guardar.js')).borrarPartes(id).catch(() => {});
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
    let dur = 0, fixing = false;
    const goThumb = () => { v.currentTime = at != null ? at : Math.min(Math.max(dur * 0.12, 1), 240); };
    v.onloadedmetadata = () => {
      dur = v.duration && isFinite(v.duration) ? v.duration : 0;
      // algunos WebM no dicen cuánto duran hasta llegar al final: se salta al final para averiguarlo
      if (v.duration === Infinity) { fixing = true; v.currentTime = 1e101; return; }
      if (!v.videoWidth) { clearTimeout(timer); return done({ playable: !!dur, dur, audioOnly: true }); }
      goThumb();
    };
    v.onseeked = () => {
      if (fixing) { fixing = false; dur = isFinite(v.duration) ? v.duration : 0; goThumb(); return; }
      clearTimeout(timer);
      const w = 480, h = Math.round((v.videoHeight / v.videoWidth) * w) || 270;
      const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(v, 0, 0, w, h);
      done({ playable: true, dur: isFinite(v.duration) ? v.duration : dur, w: v.videoWidth, h: v.videoHeight, thumb: c.toDataURL('image/jpeg', 0.78) });
    };
  });
}

/** Guarda un archivo de vídeo. onProgress(0..1). job (opcional) permite pausar: job.paused + job.wait(). Devuelve la ficha creada. */
export async function addVideo(file, onProgress = () => {}, job = null) {
  const info = await probe(file);
  if (!info.playable) throw new Error(`«${file.name}» está en un formato que el navegador no puede reproducir. Probá con MP4 o WebM.`);
  navigator.storage?.persist?.().catch(() => {});
  const u = await usage(); if (u?.quota && u.quota - u.used < file.size * 1.05) throw new Error(`No hay espacio libre para «${file.name}» (${fmtSize(file.size)}). Liberá espacio o borrá algún vídeo.`);
  const id = 'vt-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  let store = 'idb';
  if (hasOpfs()) {
    try {
      const fh = await (await opfsDir()).getFileHandle(id, { create: true }); const w = await fh.createWritable();
      // se copia de a pedazos de 8 MB: entre pedazo y pedazo se puede pausar, reanudar o cancelar
      const CH = 8 * 1024 * 1024; let got = 0;
      while (got < file.size) {
        if (job?.canceled) { await w.abort?.().catch(() => {}); throw new Error('Carga cancelada'); }
        if (job?.paused) await job.wait();
        if (job?.canceled) { await w.abort?.().catch(() => {}); throw new Error('Carga cancelada'); }
        const part = file.slice(got, got + CH); await w.write(part); got += part.size; onProgress(got / file.size);
      }
      await w.close(); store = 'opfs';
    } catch (e) { try { (await opfsDir()).removeEntry(id); } catch {} if (job?.canceled) throw e; if (/quota/i.test(String(e))) throw new Error('No hay espacio libre en el dispositivo para este vídeo.'); }
  }
  if (store === 'idb') { if (job?.paused) await job.wait(); if (job?.canceled) throw new Error('Carga cancelada'); onProgress(0.5); await tx(BLOBS, 'readwrite', (s) => s.put(file, id)); onProgress(1); }
  const g = guessFromName(file.name);
  const kind = g.series ? 'serie' : info.dur && info.dur < 40 * 60 ? 'corto' : 'pelicula';
  const meta = { id, store, name: file.name, size: file.size, mime: file.type, added: Date.now(), dur: info.dur || 0, thumb: info.thumb || null, frame: info.thumb || null, kind, title: g.title, series: g.series || null, season: g.season, episode: g.episode, year: g.year, prog: null, subs: null };
  await tx(META, 'readwrite', (s) => s.put(meta)); emit();
  // se busca sola su obra en la app (portada, ficha y año); si no aparece, queda con el fotograma
  linkToWork(meta).catch(() => {});
  import('./sonido.js').then((m) => m.revisarSonido()).catch(() => {}); // si el audio viene en Dolby o DTS, se arregla solo
  return meta;
}

// ——— cargas: varias a la vez, con pausa, reanudación y cancelación; siguen aunque cambies de pantalla ———
const jobs = []; const jsubs = new Set(); const MAX_AT_ONCE = 2;
const jemit = () => { const snap = jobs.map(({ file, resolve, ...j }) => ({ ...j })); jsubs.forEach((f) => f(snap)); };
export function onUploads(f) { jsubs.add(f); f(jobs.map(({ file, resolve, ...j }) => ({ ...j }))); return () => jsubs.delete(f); }
function pump() {
  while (jobs.filter((j) => j.state === 'running' || j.state === 'paused').length < MAX_AT_ONCE) {
    const j = jobs.find((x) => x.state === 'queued'); if (!j) break;
    j.state = 'running'; jemit();
    addVideo(j.file, (p) => { j.p = p; jemit(); }, j)
      .then((v) => { j.state = 'done'; j.p = 1; j.title = v.series ? `${v.series}${v.season != null ? ` T${v.season}·E${v.episode}` : ''}` : v.title; j.file = null; setTimeout(() => { const i = jobs.indexOf(j); if (i >= 0) jobs.splice(i, 1); jemit(); }, 6000); })
      .catch((e) => { if (j.canceled) { const i = jobs.indexOf(j); if (i >= 0) jobs.splice(i, 1); } else { j.state = 'error'; j.err = e.message; } j.file = null; })
      .finally(() => { jemit(); pump(); });
  }
}
export function enqueueUploads(files) {
  for (const file of files) {
    const j = { id: 'up-' + Math.random().toString(36).slice(2, 9), name: file.name, size: file.size, p: 0, state: 'queued', paused: false, canceled: false, file, resolve: null };
    j.wait = () => new Promise((r) => { j.resolve = r; });
    jobs.push(j);
  }
  jemit(); pump();
}
export function pauseUpload(id) { const j = jobs.find((x) => x.id === id); if (!j) return; if (j.state === 'queued') { j.state = 'held'; } else if (j.state === 'running') { j.paused = true; j.state = 'paused'; } jemit(); }
export function resumeUpload(id) { const j = jobs.find((x) => x.id === id); if (!j) return; if (j.state === 'held') j.state = 'queued'; else if (j.state === 'paused') { j.paused = false; j.state = 'running'; j.resolve?.(); j.resolve = null; } jemit(); pump(); }
export function cancelUpload(id) { const j = jobs.find((x) => x.id === id); if (!j) return; if (j.state === 'running' || j.state === 'paused') { j.canceled = true; j.paused = false; j.resolve?.(); } else { jobs.splice(jobs.indexOf(j), 1); } jemit(); }
export function pauseAll(on) { jobs.forEach((j) => (on ? pauseUpload(j.id) : resumeUpload(j.id))); }

// ——— asociar con la obra de la app: así la ficha, los estantes y el buscador saben que la tenés ———
const norm = (t) => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/^(the|el|la|los|las|le|les|a|an)\s+/, '').replace(/[^a-z0-9]+/g, ' ').trim();
export async function findWorks(q, { year, type } = {}) {
  const { search } = await import('./catalog.js');
  const r = (await search(q).catch(() => [])).filter((x) => x.kind === 'work');
  const nq = norm(q);
  const score = (x) => (norm(x.title) === nq || norm(x.originalTitle) === nq ? 100 : norm(x.title).startsWith(nq) || nq.startsWith(norm(x.title)) ? 40 : 0)
    + (year && x.year ? (Math.abs(x.year - year) <= 1 ? 60 : -40) : 0) + (type && x.type === type ? 30 : type ? -20 : 0) + (x.poster ? 5 : 0);
  return r.map((x) => ({ x, s: score(x) })).sort((a, b) => b.s - a.s).map((o) => ({ ...o.x, _s: o.s }));
}
export async function linkToWork(meta, work = null) {
  if (!work) {
    const q = meta.series || meta.title; if (!q || q.length < 2) return null;
    const l = await findWorks(q, { year: meta.series ? null : meta.year, type: meta.kind === 'serie' ? 'tv' : meta.kind === 'pelicula' ? 'movie' : null });
    work = l[0] && l[0]._s >= 70 ? l[0] : null; if (!work) return null;
  }
  const w = { workId: work.id, workTitle: work.title, poster: work.poster || null, wdId: work.wdId || null, year: meta.series ? meta.year : (work.year || meta.year) };
  // a todos los capítulos de la misma serie
  const all = meta.kind === 'serie' ? (await listVideos()).filter((v) => v.kind === 'serie' && (v.series || v.title) === (meta.series || meta.title)) : [meta];
  const kindOf = (v) => (work.type === 'tv' ? 'serie' : work.type === 'movie' && v.kind === 'corto' && !/corto|short/i.test(work.genres?.join?.(' ') || '') ? 'pelicula' : v.kind);
  for (const v of all) await tx(META, 'readwrite', (s) => s.put({ ...v, ...w, kind: kindOf(v), title: v.kind === 'serie' || v.titleSet ? v.title : work.title, series: kindOf(v) === 'serie' ? (v.series || work.title) : null }));
  emit(); return w;
}
export async function unlinkWork(id) { const v = await getVideo(id); if (!v) return; const { workId, workTitle, poster, wdId, ...rest } = v; await tx(META, 'readwrite', (s) => s.put(rest)); emit(); }
/** Tus vídeos de una obra (por su id de la app o de Wikidata), en orden de capítulos */
export async function videosForWork(w) {
  const ids = new Set([w?.id, w?.wdId && 'wd-' + w.wdId].filter(Boolean));
  const l = (await listVideos().catch(() => [])).filter((v) => ids.has(v.workId) || (v.wdId && ids.has('wd-' + v.wdId)));
  return l.sort((a, b) => (a.season ?? 0) - (b.season ?? 0) || (a.episode ?? 0) - (b.episode ?? 0));
}
/** Ids de obras que tenés subidas (para marcar «Se ve aquí» en estantes y búsquedas) */
export async function ownedIds() { const s = new Set(); (await listVideos().catch(() => [])).forEach((v) => { if (v.workId) s.add(v.workId); if (v.wdId) s.add('wd-' + v.wdId); }); return s; }

/** Nueva portada: otro fotograma del vídeo (en el segundo t) o una imagen que elijas */
export async function newCover(v, { t, image } = {}) {
  let thumb = null;
  if (image) thumb = await new Promise((ok) => { const r = new FileReader(); r.onload = () => ok(r.result); r.readAsDataURL(image); });
  else { const url = await videoUrl(v); thumb = (await probe(url, t))?.thumb; URL.revokeObjectURL(url); }
  if (thumb) await updateVideo(v.id, { thumb });
}
