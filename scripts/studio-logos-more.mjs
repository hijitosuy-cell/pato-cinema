// Completa public/seed/studio-logos.json con las productoras que no tenían logo en Wikidata (P154 con tipo de empresa):
//  1) Wikidata: cualquier entidad con ese nombre (o alias) que tenga logotipo P154
//  2) Wikipedia en inglés: imagen principal del artículo de la empresa (en las productoras suele ser el logo)
// Uso: node scripts/studio-logos-more.mjs
import fs from 'node:fs';
const R = await import('../src/data/rooms.js');
const F = 'public/seed/studio-logos.json';
const out = JSON.parse(fs.readFileSync(F, 'utf8'));
const UA = { 'User-Agent': 'PatoCinema/1.0 (catalogo de cine)', Accept: 'application/json' };
const missing = R.STUDIOS.map((s) => s.name).filter((n) => !out[n]);
console.log('Faltan', missing.length);
const fp = (file) => `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(file)}?width=330`;
const j = (u) => fetch(u, { headers: UA, signal: AbortSignal.timeout(20000) }).then((r) => (r.ok ? r.json() : null)).catch(() => null);

// 1) Wikidata
const q = `SELECT ?name ?logo ?sl WHERE { VALUES ?name { ${missing.map((n) => JSON.stringify(n) + '@en').join(' ')} }
  { ?co rdfs:label ?name } UNION { ?co skos:altLabel ?name } ?co wdt:P154 ?logo ; wikibase:sitelinks ?sl . }`;
const r = await j('https://query.wikidata.org/sparql?format=json&query=' + encodeURIComponent(q));
const best = {};
for (const b of r?.results?.bindings || []) { const n = b.name.value, sl = +b.sl.value; if (!best[n] || sl > best[n].sl) best[n] = { sl, logo: b.logo.value }; }
for (const [n, v] of Object.entries(best)) out[n] = fp(decodeURIComponent(v.logo.split('Special:FilePath/')[1]));
console.log('Wikidata:', Object.keys(best).length);

// 2) Wikipedia: logo del cuadro de datos del artículo (muchos logos están en Wikipedia, no en Commons)
let wp = 0;
const ALT = { 'Studio Canal': 'StudioCanal', 'Cannon Films': 'The Cannon Group, Inc.', 'Universal Studios': 'Universal Pictures', 'The Archers': 'The Archers (film company)', 'Showbox': 'Showbox (company)', 'Videocine': 'Videocine (company)', 'Zentropa': 'Zentropa', 'Lux Film': 'Lux Film', 'Rank Organisation': 'The Rank Organisation' };
const todo = missing.filter((x) => !out[x]);
const titles = todo.map((n) => ALT[n] || n);
const d = await j(`https://en.wikipedia.org/w/api.php?action=query&format=json&redirects=1&prop=revisions&rvprop=content&rvslots=main&titles=${encodeURIComponent(titles.join('|'))}`);
const red = {}; for (const x of [...(d?.query?.normalized || []), ...(d?.query?.redirects || [])]) red[x.from] = x.to;
const byTitle = {}; for (const p of Object.values(d?.query?.pages || {})) byTitle[p.title] = p.revisions?.[0]?.slots?.main?.['*'] || '';
todo.forEach((n, i) => {
  let t = titles[i]; while (red[t]) t = red[t];
  const w = (byTitle[t] || '').slice(0, 6000);
  const m = w.match(/\|\s*logo\s*=\s*(?:\[\[)?(?:File:|Image:)?([^|\]\n{}]+\.(?:svg|png|jpe?g|gif))/i);
  if (m) { out[n] = `https://en.wikipedia.org/wiki/Special:FilePath/${encodeURIComponent(m[1].trim())}?width=330`; wp++; }
});
console.log('Wikipedia:', wp);
fs.writeFileSync(F, JSON.stringify(out));
const still = R.STUDIOS.map((s) => s.name).filter((n) => !out[n]);
console.log(`Logos: ${R.STUDIOS.length - still.length} de ${R.STUDIOS.length}. Sin logo: ${still.join(', ')}`);
