// Corrientes del cine: junta las películas de cada movimiento (categorías de Wikipedia, Wikidata y la obra de sus
// autores en esos años), con nota de la crítica, directores y actores más presentes. Sale public/seed/corriente/<key>.json
// Uso: node scripts/seed-corrientes.mjs [clave …]
import fs from 'node:fs';
const UA = { 'User-Agent': 'PatoCinemaSeed/1.0 (personal, non-commercial)' };
const _fetch = globalThis.fetch;
globalThis.fetch = (url, o = {}) => _fetch(url, { ...o, headers: { ...(o.headers || {}), ...UA } });
const mem = new Map();
globalThis.localStorage = { getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, v), removeItem: (k) => mem.delete(k), key: (i) => [...mem.keys()][i], get length() { return mem.size; } };
const { sparql, qid, attachPosters, fillPosters } = await import('../src/lib/wikidata.js');
const { isAdult } = await import('../src/lib/archive.js');
const { CORRIENTES } = await import('../src/data/corrientes.js');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const W = 'https://en.wikipedia.org/w/api.php';
async function wjson(params) {
  for (let t = 0; t < 5; t++) {
    const r = await fetch(W + '?' + new URLSearchParams({ format: 'json', formatversion: '2', ...params })).catch(() => null);
    if (r?.ok) { const j = await r.json().catch(() => null); if (j) return j; }
    await sleep(3000 * (t + 1));
  }
  return null;
}
async function sq(q) { for (let t = 0; t < 4; t++) { const r = await sparql(q, 0.01).catch(() => null); if (r) return r; await sleep(15000); } return []; }
// artículos de Wikipedia → elementos de Wikidata
async function qids(titles) {
  const out = new Map();
  for (let i = 0; i < titles.length; i += 50) {
    const d = await wjson({ action: 'query', prop: 'pageprops', ppprop: 'wikibase_item', redirects: '1', titles: titles.slice(i, i + 50).join('|') });
    const back = {}; (d?.query?.normalized || []).forEach((n) => { back[n.to] = n.from; }); (d?.query?.redirects || []).forEach((n) => { back[n.to] = back[n.from] || n.from; });
    for (const p of d?.query?.pages || []) if (p.pageprops?.wikibase_item) out.set(back[p.title] || p.title, p.pageprops.wikibase_item);
    await sleep(400);
  }
  return out;
}
async function catMembers(cat) {
  const ids = []; let cont = {};
  for (let n = 0; n < 12; n++) {
    const d = await wjson({ action: 'query', generator: 'categorymembers', gcmtitle: 'Category:' + cat, gcmnamespace: '0', gcmlimit: '500', prop: 'pageprops', ppprop: 'wikibase_item', ...cont });
    for (const p of d?.query?.pages || []) if (p.pageprops?.wikibase_item) ids.push(p.pageprops.wikibase_item);
    if (!d?.continue) break; cont = d.continue; await sleep(500);
  }
  return ids;
}
const CLASSES = 'wd:Q11424 wd:Q24862 wd:Q202866 wd:Q93204 wd:Q506240 wd:Q20650540 wd:Q29168811 wd:Q17517379 wd:Q226730';
const pct = (s) => { const m = String(s).match(/([\d.]+)\s*(?:\/\s*(\d+)|%)/); if (!m) return null; const v = (+m[1] / (m[2] ? +m[2] : 100)) * 100; return v > 0 && v <= 100 ? v : null; };
const BAD_GENRE = 'wd:Q185867 wd:Q859369 wd:Q1814283 wd:Q3072049 wd:Q1257444';

fs.mkdirSync('public/seed/corriente', { recursive: true });
const only = process.argv.slice(2);
const index = {};
try { Object.assign(index, JSON.parse(fs.readFileSync('public/seed/corriente/index.json', 'utf8'))); } catch {}
for (const c of CORRIENTES.filter((x) => !only.length || only.includes(x.key))) {
  const ids = new Set();
  for (const cat of c.cats || []) (await catMembers(cat)).forEach((x) => ids.add(x));
  if (c.p135) (await sq(`SELECT ?f WHERE { ?f wdt:P135 wd:${c.p135} }`)).forEach((r) => ids.add(qid(r.f)));
  let dirIds = [];
  if (c.dirs?.length) {
    const m = await qids(c.dirs); dirIds = [...m.values()];
    const miss = c.dirs.filter((d) => !m.has(d)); if (miss.length) console.log('  sin artículo:', miss.join(', '));
    if (dirIds.length) (await sq(`SELECT DISTINCT ?f WHERE { VALUES ?d { ${dirIds.map((x) => 'wd:' + x).join(' ')} } ?f wdt:P57 ?d ; wdt:P31 ?t ; wdt:P577 ?date . VALUES ?t { ${CLASSES} } ${c.country ? `VALUES ?co { ${c.country.map((x) => 'wd:' + x).join(' ')} } ?f wdt:P495 ?co .` : ''} FILTER(YEAR(?date) >= ${c.from} && YEAR(?date) <= ${c.to}) }`)).forEach((r) => ids.add(qid(r.f)));
  }
  const all = [...ids];
  const by = new Map(); const dirCount = new Map(); const castCount = new Map();
  for (let i = 0; i < all.length; i += 120) {
    const ch = all.slice(i, i + 120).map((x) => 'wd:' + x).join(' ');
    const rows = await sq(`SELECT ?f ?fLabel ?date ?links ?art ?esart ?tmdb ?imdb ?dur WHERE {
      VALUES ?f { ${ch} } ?f wdt:P31 ?t . VALUES ?t { ${CLASSES} }
      FILTER NOT EXISTS { ?f wdt:P136 ?bg . VALUES ?bg { ${BAD_GENRE} } }
      ?f wikibase:sitelinks ?links . OPTIONAL { ?f wdt:P577 ?date }
      OPTIONAL { ?f wdt:P4947 ?tmdb } OPTIONAL { ?f wdt:P345 ?imdb } OPTIONAL { ?f wdt:P2047 ?dur }
      OPTIONAL { ?art schema:about ?f ; schema:isPartOf <https://en.wikipedia.org/> }
      OPTIONAL { ?esart schema:about ?f ; schema:isPartOf <https://es.wikipedia.org/> }
      SERVICE wikibase:label { bd:serviceParam wikibase:language "es,mul,en". } }`);
    for (const r of rows) {
      const id = qid(r.f); if (/^Q\d+$/.test(r.fLabel)) continue;
      const y = r.date ? +r.date.slice(0, 4) : null;
      if (y && (y < c.from - 2 || y > c.to + 2)) continue;
      const e = by.get(id);
      if (e) { if (y && (!e.year || y < e.year)) e.year = y; continue; }
      by.set(id, { id: `wd-${id}`, src: 'wd', wdId: id, type: 'movie', title: r.fLabel, year: y, tmdbId: r.tmdb ? +r.tmdb : null, imdbId: r.imdb || null,
        enTitle: r.art ? decodeURIComponent(r.art.split('/wiki/')[1]).replace(/_/g, ' ') : null,
        esTitle: r.esart ? decodeURIComponent(r.esart.split('/wiki/')[1]).replace(/_/g, ' ') : null,
        links: +r.links || 0, dur: r.dur ? Math.round(+r.dur) : null, poster: null });
    }
    // críticas, directores y reparto
    const ch2 = [...by.keys()].filter((k) => all.slice(i, i + 120).includes(k)).map((x) => 'wd:' + x).join(' ');
    if (ch2) {
      const sc = await sq(`SELECT ?f ?src ?val WHERE { VALUES ?f { ${ch2} } ?f p:P444 ?st . ?st ps:P444 ?val ; pq:P447 ?src . VALUES ?src { wd:Q150248 wd:Q105584 } }`);
      for (const r of sc) { const e = by.get(qid(r.f)); const v = pct(r.val); if (!e || v == null) continue; (qid(r.src) === 'Q150248' ? (e._mc ||= []) : (e._rt ||= [])).push(v); }
      const ppl = await sq(`SELECT ?f ?p ?pLabel ?role WHERE { VALUES ?f { ${ch2} } { ?f wdt:P57 ?p . BIND("d" AS ?role) } UNION { ?f wdt:P161 ?p . BIND("a" AS ?role) } SERVICE wikibase:label { bd:serviceParam wikibase:language "es,mul,en". } }`);
      for (const r of ppl) {
        const e = by.get(qid(r.f)); if (!e || /^Q\d+$/.test(r.pLabel)) continue;
        if (r.role === 'd') { (e.directors ||= []).includes(r.pLabel) || e.directors.push(r.pLabel); const k = r.pLabel; dirCount.set(k, (dirCount.get(k) || 0) + 1 + e.links / 100); }
        else { const k = r.pLabel; castCount.set(k, (castCount.get(k) || { n: 0, w: 0 })); const cc = castCount.get(k); cc.n++; cc.w += e.links; }
      }
    }
    await sleep(1500);
  }
  let films = [...by.values()].filter((x) => !isAdult([x.title, x.enTitle, x.esTitle].join(' ')));
  for (const x of films) {
    const mc = x._mc ? Math.max(...x._mc) : null, rt = x._rt ? Math.max(...x._rt) : null;
    x.score = mc != null && rt != null ? Math.round(mc * 0.65 + rt * 0.35) : mc != null ? Math.round(mc) : rt != null ? Math.round(rt * 0.92) : null;
    x.metacritic = mc != null ? Math.round(mc) : null; x.rotten = rt != null ? Math.round(rt) : null; delete x._mc; delete x._rt;
    if (x.directors) x.directors = x.directors.slice(0, 2);
  }
  // orden: fama dentro de la corriente (enlaces) con un plus por la crítica
  const rank = (x) => x.links + (x.score ? (x.score - 60) * 0.8 : 0);
  films = films.sort((a, b) => rank(b) - rank(a)).slice(0, 160);
  await fillPosters(films); await attachPosters(films);
  films = films.filter((x) => x.poster || x.links >= 25);
  const directors = [...dirCount].sort((a, b) => b[1] - a[1]).slice(0, 14).map(([n]) => n);
  const actors = [...castCount].filter(([n, v]) => v.n >= 2 && !dirCount.has(n)).sort((a, b) => b[1].n * 40 + b[1].w - (a[1].n * 40 + a[1].w)).slice(0, 14).map(([n]) => n);
  fs.writeFileSync(`public/seed/corriente/${c.key}.json`, JSON.stringify(films));
  index[c.key] = { n: films.length, directors, actors, posters: films.filter((x) => x.poster).slice(0, 6).map((x) => x.poster) };
  fs.writeFileSync('public/seed/corriente/index.json', JSON.stringify(index));
  console.log(`✓ ${c.name}: ${films.length} (portada ${films.filter((x) => x.poster).length}) · ${films.slice(0, 3).map((x) => x.title).join(', ')} · ${directors.slice(0, 4).join(', ')} · ${actors.slice(0, 3).join(', ')}`);
  await sleep(2000);
}
