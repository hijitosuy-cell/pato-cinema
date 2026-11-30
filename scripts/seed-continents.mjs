// Salas por continente: junta las salas de países ya generadas y suma más países de Wikidata.
// Uso: node scripts/seed-continents.mjs
import fs from 'node:fs';
const _fetch = globalThis.fetch;
globalThis.fetch = (url, o = {}) => _fetch(url, { ...o, headers: { ...(o.headers || {}), 'User-Agent': 'PatoCinemaSeed/1.0 (personal, non-commercial)' } });
const mem = new Map();
globalThis.localStorage = { getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, v), removeItem: (k) => mem.delete(k), key: (i) => [...mem.keys()][i], get length() { return mem.size; } };
const { discoverWD } = await import('../src/lib/wikidata.js');
const { CONTINENTS } = await import('../src/data/rooms.js');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
fs.mkdirSync('public/seed/continent', { recursive: true });
for (const c of CONTINENTS) {
  const all = new Map();
  for (const k of c.have) { const f = `public/seed/country/${k.toLowerCase()}.json`; if (fs.existsSync(f)) for (const x of JSON.parse(fs.readFileSync(f, 'utf8'))) if (x.poster) all.set(x.id, x); }
  for (const name of c.more) {
    for (const type of ['movie', 'tv']) {
      const l = await discoverWD(type, { country: name, minLinks: 6 }, type === 'tv' ? 40 : 90).catch((e) => { console.log('  ✗', name, type, e.message); return []; });
      l.filter((x) => x.poster).forEach((x) => all.set(x.id, x)); await sleep(1500);
    }
  }
  const out = [...all.values()].sort((a, b) => (b.links || 0) - (a.links || 0)).slice(0, 600);
  fs.writeFileSync(`public/seed/continent/${c.key}.json`, JSON.stringify(out));
  console.log(`✓ ${c.name}: ${out.length} (series ${out.filter((x) => x.type === 'tv').length})`);
}
