// Prueba cada emisión de Pato TV (pide el archivo de video) y quita las que no responden.
// Uso: node scripts/tv-check.mjs
import fs from 'node:fs';
const F = 'public/seed/tv/channels.json';
const ch = JSON.parse(fs.readFileSync(F, 'utf8'));
const UA = { 'User-Agent': 'PatoCinemaSeed/1.0 (personal, non-commercial)', Range: 'bytes=0-1023' };
async function ok(it) {
  if (!it.url) return !!it.yt;
  for (let t = 0; t < 2; t++) {
    try {
      const r = await fetch(it.url, { headers: UA, redirect: 'follow', signal: AbortSignal.timeout(20000) });
      const type = r.headers.get('content-type') || '';
      r.body?.cancel?.();
      if ((r.status === 200 || r.status === 206) && /video|octet/.test(type)) return true;
      if (r.status === 403 || r.status === 404) return false;
    } catch { /* reintenta */ }
  }
  return false;
}
const all = ch.flatMap((c) => c.items.map((it) => [c, it]));
const bad = new Set(); let i = 0;
await Promise.all(Array.from({ length: 10 }, async () => { while (i < all.length) { const [c, it] = all[i++]; if (!(await ok(it))) { bad.add(it); console.log('✗', c.name, '·', it.title); } } }));
const out = ch.map((c) => ({ ...c, items: c.items.filter((it) => !bad.has(it)) })).filter((c) => c.items.length >= 4).map((c, n) => ({ ...c, n: n + 1 }));
fs.writeFileSync(F, JSON.stringify(out));
console.log(`Probadas ${all.length}, quitadas ${bad.size}. Canales: ${ch.length} → ${out.length}`);
for (const c of out) console.log(`${String(c.n).padStart(2)} ${c.name} (${c.es}) · ${c.items.length} · ${(c.items.reduce((a, b) => a + (b.dur || 0), 0) / 3600).toFixed(1)} h`);
