// Logos oficiales de los canales y estudios de dibujos (Nickelodeon, Cartoon Network, Pixar…) desde Wikidata (P154).
// Uso: node scripts/toon-logos.mjs   →   public/seed/toon-logos.json  { clave: url }
import fs from 'node:fs';
const _fetch = globalThis.fetch;
globalThis.fetch = (url, o = {}) => _fetch(url, { ...o, headers: { ...(o.headers || {}), 'User-Agent': 'PatoCinemaSeed/1.0 (personal, non-commercial)' } });
const mem = new Map();
globalThis.localStorage = { getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, v), removeItem: (k) => mem.delete(k), key: (i) => [...mem.keys()][i], get length() { return mem.size; } };
const { sparql, qid, commonsFile } = await import('../src/lib/wikidata.js');
const { TOONS } = await import('../src/data/rooms.js');
const ids = [...new Set(TOONS.flatMap((t) => t.q))];
const rows = await sparql(`SELECT ?x ?logo WHERE { VALUES ?x { ${ids.map((i) => 'wd:' + i).join(' ')} } ?x wdt:P154 ?logo }`, 0.01);
const logo = {}; for (const r of rows) logo[qid(r.x)] ||= decodeURIComponent(r.logo.split('FilePath/')[1] || '');
// los que no tienen logo en Wikidata: archivo de Wikimedia Commons elegido a mano
const MANUAL = { 'c-kids-wb': 'Kids WB (SVG Version).svg', 'c-mgm': 'Tom and Jerry logo.svg', 'c-warner': 'Warner Bros. Animation logo.svg' };
const out = {};
for (const t of TOONS) { const f = MANUAL[t.key] || t.q.map((q) => logo[q]).find(Boolean); if (f) out[t.key] = commonsFile(f, 600); }
fs.writeFileSync('public/seed/toon-logos.json', JSON.stringify(out, null, 1));
console.log(`Logos: ${Object.keys(out).length} de ${TOONS.length}`, TOONS.filter((t) => !out[t.key]).map((t) => t.name).join(', '));
