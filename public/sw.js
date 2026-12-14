// Pato Cinema service worker
// - Guarda la app entera al instalarse, para que abra sin internet
// - Sirve los vídeos que te llevaste a casa (Cache Storage "pato-videos")
// - Guarda portadas y catálogos ya vistos
const SHELL = 'pato-shell-v4';
self.addEventListener('install', (e) => {
  self.skipWaiting();
  e.waitUntil((async () => {
    try {
      const r = await fetch('./precache.json', { cache: 'no-store' });
      if (!r.ok) return;
      const { files } = await r.json();
      const c = await caches.open(SHELL);
      await Promise.all(files.map((f) => c.add(new Request(f, { cache: 'reload' })).catch(() => {})));
    } catch {}
  })());
});
self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k.startsWith('pato-shell-') && k !== SHELL) await caches.delete(k);
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // Videoteca de la PC de casa: las partes del video llegan por la página (conexión directa con la PC)
  if (url.pathname.includes('/vt-casa/')) { e.respondWith(desdeLaPC(e, url)); return; }
  // Vídeos llevados a casa (con soporte de saltos en la línea de tiempo)
  if (req.destination === 'video' || /\.(mp4|webm|ogv|m4v)(\?|$)/i.test(url.pathname)) {
    e.respondWith((async () => {
      const cache = await caches.open('pato-videos');
      const hit = await cache.match(req.url);
      if (!hit) return fetch(req);
      const range = req.headers.get('range');
      if (!range) return hit;
      const blob = await hit.blob();
      const m = /bytes=(\d+)-(\d*)/.exec(range);
      const start = +m[1]; const end = m[2] ? +m[2] : blob.size - 1;
      return new Response(blob.slice(start, end + 1), { status: 206, headers: {
        'Content-Range': `bytes ${start}-${end}/${blob.size}`, 'Accept-Ranges': 'bytes',
        'Content-Length': String(end - start + 1), 'Content-Type': hit.headers.get('Content-Type') || 'video/mp4' } });
    })());
    return;
  }
  // La lista de canales pesa mucho: se abre al instante con la guardada y la nueva queda lista para la próxima vez
  if (url.origin === self.location.origin && url.pathname.endsWith('/seed/tv/channels.json')) {
    e.respondWith((async () => {
      const c = await caches.open(SHELL); const hit = await c.match(req, { ignoreSearch: true });
      const red = fetch(req).then(async (res) => { if (res.ok) await c.put(req, res.clone()); return res; });
      if (!hit) return red; e.waitUntil(red.catch(() => {})); return hit;
    })());
    return;
  }
  // La propia app: red primero y, sin conexión, lo guardado
  if (url.origin === self.location.origin) {
    e.respondWith(fetch(req).then((res) => {
      if (res.ok) { const copy = res.clone(); caches.open(SHELL).then((c) => c.put(req, copy)); }
      return res;
    }).catch(async () => (await caches.match(req, { ignoreSearch: true })) || (req.mode === 'navigate' ? caches.match('./') : Response.error())));
    return;
  }
  // Portadas: primero lo guardado
  if (req.destination === 'image') {
    e.respondWith(caches.open('pato-img').then(async (c) => {
      const hit = await c.match(req); if (hit) return hit;
      const res = await fetch(req); if (res.ok || res.type === 'opaque') c.put(req, res.clone()); return res;
    }).catch(() => fetch(req)));
  }
});

async function desdeLaPC(e, url) {
  const id = decodeURIComponent(url.pathname.split('/vt-casa/')[1] || '');
  const m = /bytes=(\d+)-(\d*)/.exec(e.request.headers.get('range') || '') || [0, '0', ''];
  const s = +m[1], fin = m[2] ? +m[2] : null;
  const todos = await self.clients.matchAll({ type: 'window' });
  const cl = (e.clientId && await self.clients.get(e.clientId)) || todos.find((c) => c.visibilityState === 'visible') || todos[0];
  if (!cl) return new Response('', { status: 504 });
  const r = await new Promise((ok) => { const ch = new MessageChannel(); ch.port1.onmessage = (ev) => ok(ev.data); cl.postMessage({ vtCasa: { id, s, e: fin } }, [ch.port2]); setTimeout(() => ok(null), 35000); });
  if (!r || !r.buf) return new Response('', { status: 502 });
  const n = r.buf.byteLength;
  return new Response(r.buf, { status: 206, headers: { 'Content-Range': `bytes ${s}-${s + n - 1}/${r.total}`, 'Accept-Ranges': 'bytes', 'Content-Length': String(n), 'Content-Type': r.type || 'video/mp4' } });
}
