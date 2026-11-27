// Cambia portadas que no son carteles (logotipos, fotogramas de Commons) por el cartel real
// del artículo de Wikipedia (vertical). Las obras sin cartel vertical se quedan sin portada
// (y la app no las muestra en las estanterías).
// Uso: node scripts/fix-posters.mjs
import fs from 'node:fs';
const UA = { 'User-Agent': 'PatoCinemaSeed/1.0 (personal, non-commercial)' };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const CACHE = 'scripts/.cache/pageimages.json';
const cache = fs.existsSync(CACHE) ? JSON.parse(fs.readFileSync(CACHE, 'utf8')) : {};
const files = [];
for (const k of fs.readdirSync('public/seed')) { const d = `public/seed/${k}`; if (!fs.statSync(d).isDirectory()) continue; for (const f of fs.readdirSync(d)) if (f.endsWith('.json')) files.push(`${d}/${f}`); }
const bad = (p) => !p || /\/wikipedia\/commons\/|Special:FilePath/.test(p);
const need = new Set();
for (const f of files) { let d; try { d = JSON.parse(fs.readFileSync(f, 'utf8')); } catch { continue; } if (!Array.isArray(d)) continue; for (const x of d) if (x.src === 'wd' && x.enTitle && bad(x.poster) && cache[x.enTitle] === undefined) need.add(x.enTitle); }
console.log(`Títulos por consultar: ${need.size}`);
const list = [...need];
for (let i = 0; i < list.length; i += 50) {
  const ch = list.slice(i, i + 50);
  const url = `https://en.wikipedia.org/w/api.php?action=query&format=json&prop=pageimages&piprop=thumbnail|original&pithumbsize=500&pilicense=any&redirects=1&titles=${encodeURIComponent(ch.join('|'))}`;
  let d = null;
  for (let a = 0; a < 5 && !d; a++) { try { const r = await fetch(url, { headers: UA }); const t = await r.text(); if (t.startsWith('{')) d = JSON.parse(t); else await sleep(15000 * (a + 1)); } catch { await sleep(5000); } }
  if (!d) { console.log('   sin respuesta, sigo'); continue; }
  const map = {}; (d.query.normalized || []).forEach((n) => { map[n.to] = n.from; }); (d.query.redirects || []).forEach((n) => { map[n.to] = map[n.from] || n.from; });
  ch.forEach((t) => { cache[t] = null; });
  for (const pg of Object.values(d.query.pages || {})) {
    const orig = map[pg.title] || pg.title; const th = pg.thumbnail; const o = pg.original;
    const portrait = (o?.height || th?.height || 0) > (o?.width || th?.width || 1) * 1.15;
    if (th?.source && portrait) cache[orig] = th.source;
  }
  if ((i / 50) % 10 === 0) { fs.writeFileSync(CACHE, JSON.stringify(cache)); console.log(`   ${i + ch.length}/${list.length}`); }
  await sleep(1200);
}
fs.writeFileSync(CACHE, JSON.stringify(cache));
let fixed = 0, dropped = 0;
for (const f of files) {
  let d; try { d = JSON.parse(fs.readFileSync(f, 'utf8')); } catch { continue; } if (!Array.isArray(d)) continue;
  let ch = false;
  for (const x of d) if (x.src === 'wd' && bad(x.poster)) { const c = x.enTitle ? cache[x.enTitle] : null; if (c) { x.poster = c; fixed++; } else { x.poster = null; dropped++; } ch = true; }
  if (ch) fs.writeFileSync(f, JSON.stringify(d));
}
console.log(`Hecho: ${fixed} carteles reales, ${dropped} sin cartel (ocultas)`);
