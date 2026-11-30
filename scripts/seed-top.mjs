// Ranking «Top 100» por puntuación de la crítica (Metacritic y Rotten Tomatoes, tal como figuran en Wikidata).
// Genera public/seed/top/{peliculas,series,animacion}.json con el campo `score` (0–100) y la posición `rank`.
// Uso: node scripts/seed-top.mjs
import fs from 'node:fs';
const _fetch = globalThis.fetch;
globalThis.fetch = (url, o = {}) => _fetch(url, { ...o, headers: { ...(o.headers || {}), 'User-Agent': 'PatoCinemaSeed/1.0 (personal, non-commercial)' } });
const mem = new Map();
globalThis.localStorage = { getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, v), removeItem: (k) => mem.delete(k), key: (i) => [...mem.keys()][i], get length() { return mem.size; } };
const { sparql, qid, attachPosters, pageImages } = await import('../src/lib/wikidata.js');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const JOBS = [
  { key: 'peliculas', type: 'movie', cls: 'wd:Q11424', min: 40, extra: '' },
  { key: 'animacion', type: 'movie', cls: 'wd:Q11424', min: 25, extra: '', anim: true },
  { key: 'series', type: 'tv', cls: '?cls', min: 25, extra: 'VALUES ?cls { wd:Q5398426 wd:Q1259759 wd:Q117467246 wd:Q63952888 wd:Q581714 }', seasons: true },
];
// Metacritic (Q150248) y Rotten Tomatoes (Q105584): «94/100», «97%»…
const pct = (s) => { const m = String(s).match(/([\d.]+)\s*(?:\/\s*(\d+)|%)/); if (!m) return null; const v = +m[1] / (m[2] ? +m[2] : 100) * 100; return v > 0 && v <= 100 ? v : null; };

fs.mkdirSync('public/seed/top', { recursive: true });
for (const j of JOBS.filter((x) => !process.argv[2] || process.argv.slice(2).includes(x.key))) {
  const q = `SELECT ?film ?filmLabel ?date ?links ?src ?val ?tmdb ?imdb ?art ?esart WHERE {
  { SELECT ?film (MIN(?d) AS ?date) (SAMPLE(?sl) AS ?links) WHERE {
      ?film wdt:P31 ${j.cls} ; wikibase:sitelinks ?sl . FILTER(?sl >= ${j.min})
      ${j.extra}
      ${j.seasons ? '{ ?film p:P444 [ pq:P447 ?s0 ] } UNION { ?sea wdt:P179 ?film ; p:P444 [ pq:P447 ?s0 ] }' : '?film p:P444 [ pq:P447 ?s0 ] .'} VALUES ?s0 { wd:Q150248 wd:Q105584 }
      ?film wdt:${j.type === 'tv' ? 'P580' : 'P577'} ?d .
    } GROUP BY ?film }
  ${j.seasons ? '{ ?film p:P444 ?st } UNION { ?sea2 wdt:P179 ?film ; p:P444 ?st }' : '?film p:P444 ?st .'} ?st ps:P444 ?val ; pq:P447 ?src . VALUES ?src { wd:Q150248 wd:Q105584 }
  OPTIONAL { ?film wdt:${j.type === 'tv' ? 'P4983' : 'P4947'} ?tmdb }
  OPTIONAL { ?film wdt:P345 ?imdb }
  OPTIONAL { ?art schema:about ?film ; schema:isPartOf <https://en.wikipedia.org/> }
  OPTIONAL { ?esart schema:about ?film ; schema:isPartOf <https://es.wikipedia.org/> }
  SERVICE wikibase:label { bd:serviceParam wikibase:language "es,mul,en". }
}`;
  let rows = null;
  for (let t = 0; t < 3 && !rows; t++) { rows = await sparql(q, 0.01).catch((e) => { console.log('  reintento', e.message); return null; }); if (!rows) await sleep(20000); }
  if (!rows) { console.log('✗', j.key); continue; }
  const by = new Map();
  for (const r of rows) {
    const id = qid(r.film); if (/^Q\d+$/.test(r.filmLabel)) continue;
    const v = pct(r.val); if (v == null) continue;
    const e = by.get(id) || { id: `wd-${id}`, src: 'wd', wdId: id, type: j.type, title: r.filmLabel, year: r.date ? +r.date.slice(0, 4) : null,
      tmdbId: r.tmdb ? +r.tmdb : null, imdbId: r.imdb || null,
      enTitle: r.art ? decodeURIComponent(r.art.split('/wiki/')[1]).replace(/_/g, ' ') : null,
      esTitle: r.esart ? decodeURIComponent(r.esart.split('/wiki/')[1]).replace(/_/g, ' ') : null,
      links: +r.links || 0, poster: null, mc: [], rt: [] };
    (qid(r.src) === 'Q150248' ? e.mc : e.rt).push(v);
    by.set(id, e);
  }
  // nota: Metacritic manda (más exigente); RT completa. Desempate por fama (enlaces de Wikipedia)
  const scored = [...by.values()].map((e) => {
    const agg = (l) => (!l.length ? null : j.seasons ? l.reduce((a, b) => a + b, 0) / l.length : Math.max(...l)); const mc = agg(e.mc); const rt = agg(e.rt);
    const score = mc != null && rt != null ? mc * 0.65 + rt * 0.35 : mc ?? rt * 0.92;
    const { mc: _a, rt: _b, ...x } = e; return { ...x, score: Math.round(score), metacritic: mc != null ? Math.round(mc) : null, rotten: rt != null ? Math.round(rt) : null };
  }).filter((x) => x.metacritic != null || x.links >= 60)
    .sort((a, b) => b.score - a.score || b.links - a.links);
  if (j.anim) { // solo las animadas: se comprueba en tandas
    const ok = new Set(); const ids = scored.map((x) => x.wdId);
    for (let i = 0; i < ids.length; i += 250) {
      const r = await sparql(`SELECT DISTINCT ?f WHERE { VALUES ?f { ${ids.slice(i, i + 250).map((x) => 'wd:' + x).join(' ')} } { ?f wdt:P136 ?ag } UNION { ?f wdt:P31 ?ag } VALUES ?ag { wd:Q202866 wd:Q20650540 wd:Q28968258 wd:Q17517379 wd:Q29168811 } }`, 0.01).catch(() => []);
      r.forEach((x) => ok.add(qid(x.f))); await sleep(1500);
    }
    scored.splice(0, scored.length, ...scored.filter((x) => ok.has(x.wdId)));
  }
  const all = scored.slice(0, 100);
  await attachPosters(all);
  const miss = all.filter((x) => !x.poster && x.enTitle);
  if (miss.length) { const m = await pageImages('en', miss.map((x) => x.enTitle), 400).catch(() => ({})); miss.forEach((x) => { if (m?.[x.enTitle]) x.poster = m[x.enTitle]; }); }
  all.forEach((x, i) => { x.rank = i + 1; });
  fs.writeFileSync(`public/seed/top/${j.key}.json`, JSON.stringify(all));
  console.log(`✓ ${j.key}: ${all.length} (con portada ${all.filter((x) => x.poster).length}) · 1º ${all[0]?.title} ${all[0]?.score}`);
  await sleep(3000);
}
