// Sagas: a qué saga pertenece cada obra de las salas y en qué orden va (P179 «parte de la serie» + P1545 «número»),
// para que en estantes y en Buscar las películas de una saga queden juntas y en orden.
// Uso: node scripts/seed-sagas.mjs   →   public/seed/sagas.json  { m: { Qobra: [Qsaga, orden, año] }, n: { Qsaga: nombre } }
import fs from 'node:fs';
const _fetch = globalThis.fetch;
globalThis.fetch = (url, o = {}) => _fetch(url, { ...o, headers: { ...(o.headers || {}), 'User-Agent': 'PatoCinemaSeed/1.0 (personal, non-commercial)' } });
const mem = new Map();
globalThis.localStorage = { getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, v), removeItem: (k) => mem.delete(k), key: (i) => [...mem.keys()][i], get length() { return mem.size; } };
const { sparql, qid } = await import('../src/lib/wikidata.js');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const ids = new Set();
for (const k of fs.readdirSync('public/seed').filter((d) => fs.statSync(`public/seed/${d}`).isDirectory())) for (const f of fs.readdirSync(`public/seed/${k}`)) {
  try { for (const x of JSON.parse(fs.readFileSync(`public/seed/${k}/${f}`, 'utf8'))) if (x.wdId && x.type !== 'tv') ids.add(x.wdId); } catch {}
}
const list = [...ids]; console.log('Obras:', list.length);
const m = {}, n = {}, all = {};
for (let i = 0; i < list.length; i += 350) {
  const q = `SELECT ?f ?s ?sLabel ?ord ?d WHERE { VALUES ?f { ${list.slice(i, i + 350).map((x) => 'wd:' + x).join(' ')} }
    ?f p:P179 ?st . ?st ps:P179 ?s . OPTIONAL { ?st pq:P1545 ?ord } OPTIONAL { ?f wdt:P577 ?d }
    ?s wdt:P31 ?sc . VALUES ?sc { wd:Q24856 wd:Q1257552 wd:Q196600 wd:Q17517379 wd:Q7725310 }
    SERVICE wikibase:label { bd:serviceParam wikibase:language "es,mul,en". } }`;
  let rows = null;
  for (let a = 0; a < 4 && !rows; a++) { rows = await sparql(q, 0.01).catch(() => null); if (!rows) await sleep(8000 * (a + 1)); }
  for (const r of rows || []) {
    const f = qid(r.f), s = qid(r.s); if (/^Q\d+$/.test(r.sLabel)) continue;
    const ord = r.ord ? parseFloat(r.ord) : null; const y = r.d ? +r.d.slice(0, 4) : null;
    (all[f] ||= []).push([s, Number.isFinite(ord) ? ord : null, y]);
    n[s] = r.sLabel;
  }
  if ((i / 350) % 10 === 0) console.log('  ', i, Object.keys(m).length);
  await sleep(700);
}
// cada obra va en su saga más chica (Toy Story, no «películas de Pixar»), con 2 a 40 obras
const size = {}; Object.values(all).forEach((l) => l.forEach(([s]) => { size[s] = (size[s] || 0) + 1; }));
for (const [f, l] of Object.entries(all)) { const ok = l.filter(([s]) => size[s] >= 2 && size[s] <= 40).sort((a, b) => size[a[0]] - size[b[0]]); if (ok[0]) m[f] = ok[0]; }
// solo sagas con al menos 2 películas en las salas
const count = {}; Object.values(m).forEach(([s]) => { count[s] = (count[s] || 0) + 1; });
for (const [f, [s]] of Object.entries(m)) if (count[s] < 2) delete m[f];
for (const s of Object.keys(n)) if (!(count[s] >= 2)) delete n[s];
fs.writeFileSync('public/seed/sagas.json', JSON.stringify({ m, n }));
console.log(`Sagas: ${Object.keys(n).length} · obras en sagas: ${Object.keys(m).length}`);
