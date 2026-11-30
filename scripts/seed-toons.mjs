// Dibujos animados por canal y estudio (Nickelodeon, Cartoon Network, Disney, Hanna-Barbera, Pixar, Ghibli…):
// series por cadena de estreno (P449) y películas/series por productora (P272). Solo obras animadas, con portada.
// Uso: node scripts/seed-toons.mjs [clave]
import fs from 'node:fs';
const _fetch = globalThis.fetch;
globalThis.fetch = (url, o = {}) => _fetch(url, { ...o, headers: { ...(o.headers || {}), 'User-Agent': 'PatoCinemaSeed/1.0 (personal, non-commercial)' } });
const mem = new Map();
globalThis.localStorage = { getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, v), removeItem: (k) => mem.delete(k), key: (i) => [...mem.keys()][i], get length() { return mem.size; } };
const { sparql, qid, attachPosters, pageImages } = await import('../src/lib/wikidata.js');
const { TOONS } = await import('../src/data/rooms.js');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const ANIM = 'wd:Q202866 wd:Q20650540 wd:Q28968258 wd:Q17517379 wd:Q29168811 wd:Q117467246 wd:Q581714 wd:Q63952888 wd:Q1107';
// portadas ya conocidas en las salas generadas
const known = new Map();
for (const k of fs.readdirSync('public/seed').filter((d) => fs.statSync(`public/seed/${d}`).isDirectory())) for (const f of fs.readdirSync(`public/seed/${k}`)) {
  try { for (const x of JSON.parse(fs.readFileSync(`public/seed/${k}/${f}`, 'utf8'))) if (x.wdId && x.poster && !known.has(x.wdId)) known.set(x.wdId, x.poster); } catch {}
}
fs.mkdirSync('public/seed/anim', { recursive: true });
for (const t of TOONS.filter((x) => !process.argv[2] || x.key === process.argv[2])) {
  const vals = t.q.map((x) => 'wd:' + x).join(' ');
  const q = `SELECT ?f ?fLabel ?d ?sl ?tv ?art ?esart ?imdb ?tm ?tmtv WHERE {
  { ?f wdt:P449 ?n . VALUES ?n { ${vals} } } UNION { ?f wdt:P272 ?n2 . VALUES ?n2 { ${vals} } }
  { ?f wdt:P136 ?ag } UNION { ?f wdt:P31 ?ag } VALUES ?ag { ${ANIM} }
  ?f wikibase:sitelinks ?sl . FILTER(?sl >= 4)
  OPTIONAL { ?f wdt:P577 ?d0 } OPTIONAL { ?f wdt:P580 ?d1 } BIND(COALESCE(?d1, ?d0) AS ?d)
  BIND(EXISTS { ?f wdt:P31 ?c . VALUES ?c { wd:Q5398426 wd:Q117467246 wd:Q581714 wd:Q63952888 } } AS ?tv)
  OPTIONAL { ?f wdt:P345 ?imdb } OPTIONAL { ?f wdt:P4947 ?tm } OPTIONAL { ?f wdt:P4983 ?tmtv }
  OPTIONAL { ?art schema:about ?f ; schema:isPartOf <https://en.wikipedia.org/> }
  OPTIONAL { ?esart schema:about ?f ; schema:isPartOf <https://es.wikipedia.org/> }
  SERVICE wikibase:label { bd:serviceParam wikibase:language "es,mul,en". }
} LIMIT 3000`;
  let rows = null;
  for (let a = 0; a < 4 && !rows; a++) { rows = await sparql(q, 0.01).catch((e) => { console.log('  reintento', e.message); return null; }); if (!rows) await sleep(20000 * (a + 1)); }
  if (!rows) { console.log('✗', t.name); continue; }
  const by = new Map();
  for (const r of rows) {
    const id = qid(r.f); if (by.has(id) || /^Q\d+$/.test(r.fLabel)) continue;
    const tv = r.tv === 'true' || r.tv === true;
    by.set(id, { id: `wd-${id}`, src: 'wd', wdId: id, type: tv ? 'tv' : 'movie', tag: tv ? 'series' : 'film', title: r.fLabel, year: r.d ? +r.d.slice(0, 4) : null,
      imdbId: r.imdb || null, tmdbId: tv ? (r.tmtv ? +r.tmtv : null) : (r.tm ? +r.tm : null),
      enTitle: r.art ? decodeURIComponent(r.art.split('/wiki/')[1]).replace(/_/g, ' ') : null,
      esTitle: r.esart ? decodeURIComponent(r.esart.split('/wiki/')[1]).replace(/_/g, ' ') : null,
      links: +r.sl || 0, poster: known.get(id) || null });
  }
  const all = [...by.values()];
  const miss = all.filter((x) => !x.poster);
  if (miss.length) await attachPosters(miss).catch(() => {});
  for (const [lang, k] of [['en', 'enTitle'], ['es', 'esTitle']]) {
    const m = all.filter((x) => !x.poster && x[k]);
    for (let i = 0; i < m.length; i += 50) { const map = await pageImages(lang, m.slice(i, i + 50).map((x) => x[k]), 400).catch(() => ({})); m.slice(i, i + 50).forEach((x) => { if (map?.[x[k]]) x.poster = map[x[k]]; }); await sleep(800); }
  }
  // solo con portada original (nada de carátulas inventadas) y sin logos/SVG
  const out = all.filter((x) => x.poster && !/\.svg(\?|$)/i.test(x.poster)).sort((a, b) => b.links - a.links).slice(0, 500);
  fs.writeFileSync(`public/seed/anim/${t.key}.json`, JSON.stringify(out));
  console.log(`✓ ${t.name}: ${out.length} (series ${out.filter((x) => x.type === 'tv').length}, películas ${out.filter((x) => x.type !== 'tv').length})`);
  await sleep(4000);
}
