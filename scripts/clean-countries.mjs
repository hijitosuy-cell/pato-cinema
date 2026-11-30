// Limpia las salas por país: solo obras que de verdad son de ese país (idioma original del país o único país de origen).
// Evita que Ratatouille o Rápido y furioso aparezcan como «cine japonés» por ser coproducciones o rodarse allí.
// Uso: node scripts/clean-countries.mjs
import fs from 'node:fs';
const _fetch = globalThis.fetch;
globalThis.fetch = (url, o = {}) => _fetch(url, { ...o, headers: { ...(o.headers || {}), 'User-Agent': 'PatoCinemaSeed/1.0 (personal, non-commercial)' } });
const mem = new Map();
globalThis.localStorage = { getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, v), removeItem: (k) => mem.delete(k), key: (i) => [...mem.keys()][i], get length() { return mem.size; } };
const { sparql, qid } = await import('../src/lib/wikidata.js');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
// idioma(s) propio(s) de cada país (ISO 639-1)
const LANG = { jp: ['ja'], fr: ['fr'], it: ['it'], es: ['es', 'ca', 'eu', 'gl'], mx: ['es'], ar: ['es'], uy: ['es'], br: ['pt'], cl: ['es'], co: ['es'], us: ['en'], gb: ['en'], de: ['de'], kr: ['ko'], cn: ['zh'], hk: ['zh', 'yue'],
  in: ['hi', 'ta', 'te', 'ml', 'bn', 'kn', 'mr', 'pa', 'ur'], ir: ['fa'], se: ['sv'], dk: ['da'], ru: ['ru'], pl: ['pl'], tw: ['zh'], au: ['en'], ca: ['en', 'fr'], ng: ['en', 'yo', 'ig', 'ha'], tr: ['tr'], be: ['fr', 'nl'] };
const removed = new Set();
for (const f of fs.readdirSync('public/seed/country')) {
  const cc = f.replace('.json', ''); const langs = LANG[cc]; if (!langs) continue;
  const file = `public/seed/country/${f}`; const l = JSON.parse(fs.readFileSync(file, 'utf8'));
  const info = new Map(); const ids = l.filter((x) => x.wdId).map((x) => x.wdId);
  for (let i = 0; i < ids.length; i += 200) {
    const rows = await sparql(`SELECT ?f (COUNT(DISTINCT ?c) AS ?nc) (GROUP_CONCAT(DISTINCT ?lc; separator=",") AS ?langs) WHERE { VALUES ?f { ${ids.slice(i, i + 200).map((x) => 'wd:' + x).join(' ')} }
      OPTIONAL { ?f wdt:P495 ?c } OPTIONAL { ?f wdt:P364 ?l . ?l wdt:P218 ?lc } } GROUP BY ?f`, 0.01).catch(() => null);
    for (const r of rows || []) info.set(qid(r.f), { nc: +r.nc, langs: String(r.langs || '').split(',').filter(Boolean) });
    await sleep(900);
  }
  const keep = l.filter((x) => {
    const inf = info.get(x.wdId); if (!inf) return true; // sin datos: se deja
    // coproducción hablada en inglés (Lost in Translation, Tokyo Drift): no es cine de un país de otra lengua
    if (!langs.includes('en') && inf.langs.includes('en') && inf.nc > 1) return false;
    if (inf.langs.some((g) => langs.includes(g))) return true;          // hablada en el idioma del país
    if (!inf.langs.length && inf.nc <= 1) return true;                     // sin idioma cargado y un solo país
    return false;
  });
  l.filter((x) => !keep.includes(x)).forEach((x) => removed.add(x.id));
  fs.writeFileSync(file, JSON.stringify(keep));
  console.log(`${cc}: ${l.length} → ${keep.length}`);
}
// los continentes se arman con los países: se quitan las mismas obras
for (const f of fs.readdirSync('public/seed/continent')) {
  const file = `public/seed/continent/${f}`; const l = JSON.parse(fs.readFileSync(file, 'utf8'));
  const keep = l.filter((x) => !removed.has(x.id)); fs.writeFileSync(file, JSON.stringify(keep)); console.log(`continente ${f}: ${l.length} → ${keep.length}`);
}
