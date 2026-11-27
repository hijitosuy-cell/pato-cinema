// Caché en memoria + localStorage con caducidad, y deduplicación de peticiones.
const mem = new Map();
const inflight = new Map();
const P = 'pc:c:';

export async function cached(key, ttlHours, fn, { persist = true } = {}) {
  if (mem.has(key)) return mem.get(key);
  if (persist) {
    try {
      const raw = localStorage.getItem(P + key);
      if (raw) {
        const { t, v } = JSON.parse(raw);
        if (Date.now() - t < ttlHours * 3600e3) { mem.set(key, v); return v; }
      }
    } catch {}
  }
  if (inflight.has(key)) return inflight.get(key);
  const p = (async () => {
    try {
      const v = await fn();
      mem.set(key, v);
      if (persist) {
        const s = JSON.stringify({ t: Date.now(), v });
        try { localStorage.setItem(P + key, s); } catch { evict(); try { localStorage.setItem(P + key, s); } catch {} }
      }
      return v;
    } finally { inflight.delete(key); }
  })();
  inflight.set(key, p);
  return p;
}

function evict() {
  const keys = [];
  for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k && k.startsWith(P)) keys.push(k); }
  keys.slice(0, Math.ceil(keys.length / 2)).forEach((k) => localStorage.removeItem(k));
}

export function clearCache() {
  mem.clear();
  const keys = [];
  for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k && k.startsWith(P)) keys.push(k); }
  keys.forEach((k) => localStorage.removeItem(k));
}

export async function getJSON(url, opts = {}) {
  const r = await fetch(url, opts);
  if (!r.ok) throw new Error(`HTTP ${r.status} ${url.slice(0, 80)}`);
  return r.json();
}

// Ejecuta tareas con concurrencia limitada
export async function pool(items, n, fn) {
  const out = new Array(items.length);
  let i = 0;
  await Promise.all(Array.from({ length: Math.min(n, items.length) }, async () => {
    while (i < items.length) { const k = i++; try { out[k] = await fn(items[k], k); } catch { out[k] = null; } }
  }));
  return out;
}
