// Pato TV: prueba cada señal EN VIVO como la pide el navegador (lista → calidad → primer pedazo de video,
// con permiso CORS para verse dentro de la app). Las que no cargan quedan grises: con --fix se quitan.
// Uso: node scripts/tv-live-check.mjs [--fix]
import fs from 'node:fs';
const F = 'public/seed/tv/channels.json';
const ORIGIN = 'https://hijitosuy-cell.github.io';
const H = { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/126 Safari/537.36', Origin: ORIGIN };
const cors = (r) => { const a = r.headers.get('access-control-allow-origin'); return a === '*' || a === ORIGIN; };
async function get(u) { const r = await fetch(u, { headers: H, redirect: 'follow', signal: AbortSignal.timeout(15000) }); return r; }
export async function check(url) {
  try {
    let r = await get(url); if (!r.ok) return `HTTP ${r.status}`; if (!cors(r)) return 'sin CORS';
    let t = await r.text(); let base = r.url;
    if (!t.includes('#EXTM3U')) return 'no es HLS';
    if (t.includes('#EXT-X-STREAM-INF')) {
      const vs = t.split('\n').map((l) => l.trim()).filter((l) => l && !l.startsWith('#'));
      const v = new URL(vs[0], base).href; r = await get(v); if (!r.ok) return `calidad HTTP ${r.status}`; if (!cors(r)) return 'calidad sin CORS';
      t = await r.text(); base = r.url;
    }
    const seg = t.split('\n').map((l) => l.trim()).filter((l) => l && !l.startsWith('#'))[0]; if (!seg) return 'lista vacía';
    const s = await fetch(new URL(seg, base).href, { headers: H, signal: AbortSignal.timeout(15000) });
    s.body?.cancel?.();
    if (!(s.ok || s.status === 206)) return `video HTTP ${s.status}`; if (!cors(s)) return 'video sin CORS';
    return null;
  } catch (e) { return e.name === 'TimeoutError' ? 'no responde' : 'error de red'; }
}
if (process.argv[1]?.endsWith('tv-live-check.mjs')) {
  const ch = JSON.parse(fs.readFileSync(F, 'utf8'));
  const live = ch.filter((c) => c.live);
  const bad = new Map(); let i = 0;
  await Promise.all(Array.from({ length: 8 }, async () => { while (i < live.length) { const c = live[i++]; const u = c.items?.[0]?.url || c.url; let e = await check(u); if (e && e !== 'sin CORS') e = await check(u); if (e) { bad.set(c.key, e); console.log('✗', c.name, '·', e); } } }));
  console.log(`En vivo: ${live.length}, fallan ${bad.size}`);
  if (process.argv.includes('--fix')) {
    const out = ch.filter((c) => !bad.has(c.key)).map((c, n) => ({ ...c, n: n + 1 }));
    fs.writeFileSync(F, JSON.stringify(out)); console.log('Canales:', ch.length, '→', out.length);
  }
}
