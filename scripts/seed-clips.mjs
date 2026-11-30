// Clips: tráileres oficiales (YouTube, propiedad P1651 de Wikidata) de las obras de los rankings y salas populares.
// Uso: node scripts/seed-clips.mjs
import fs from 'node:fs';
const _fetch = globalThis.fetch;
globalThis.fetch = (url, o = {}) => _fetch(url, { ...o, headers: { ...(o.headers || {}), 'User-Agent': 'PatoCinemaSeed/1.0 (personal, non-commercial)' } });
const mem = new Map();
globalThis.localStorage = { getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, v), removeItem: (k) => mem.delete(k), key: (i) => [...mem.keys()][i], get length() { return mem.size; } };
const { sparql, qid } = await import('../src/lib/wikidata.js');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const read = (f) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return []; } };
const pool = new Map();
const add = (l) => l.forEach((x) => { if (x.poster && (x.wdId || x.imdbId) && !pool.has(x.id)) pool.set(x.id, x); });
['peliculas', 'animacion', 'series'].forEach((k) => add(read(`public/seed/top/${k}.json`)));
const y = new Date().getFullYear(); [y, y - 1, y - 2].forEach((k) => add(read(`public/seed/year/${k}.json`).slice(0, 80)));
add(read('public/seed/series/populares.json').slice(0, 80));
console.log('Obras:', pool.size);
const items = [...pool.values()]; const out = [];
for (let i = 0; i < items.length; i += 120) {
  const part = items.slice(i, i + 120);
  const byWd = part.filter((x) => x.wdId).map((x) => `wd:${x.wdId}`); const byImdb = part.filter((x) => !x.wdId && x.imdbId).map((x) => JSON.stringify(x.imdbId));
  const q = `SELECT ?f ?imdb ?yt WHERE { { VALUES ?f { ${byWd.join(' ') || 'wd:Q1'} } } UNION { VALUES ?imdb { ${byImdb.join(' ') || '"x"'} } ?f wdt:P345 ?imdb } ?f wdt:P1651 ?yt . OPTIONAL { ?f wdt:P345 ?imdb } }`;
  const rows = await sparql(q, 0.01).catch(() => []);
  const seen = new Set();
  for (const r of rows || []) {
    const id = qid(r.f); const it = part.find((x) => x.wdId === id || (r.imdb && x.imdbId === r.imdb));
    if (!it || seen.has(it.id)) continue; seen.add(it.id);
    out.push({ yt: r.yt, id: it.id, title: it.title, year: it.year, type: it.type, poster: it.poster, score: it.score || null });
  }
  await sleep(1500);
}
// mezcla: películas, series y animación alternadas
for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; }
fs.writeFileSync('public/seed/clips.json', JSON.stringify(out));
console.log('Clips:', out.length);
