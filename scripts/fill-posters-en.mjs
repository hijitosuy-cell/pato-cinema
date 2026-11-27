// Completa portadas que faltan en las salas ya generadas usando el cartel del artículo de Wikipedia en inglés.
// Uso: node scripts/fill-posters-en.mjs [carpeta]   (por ejemplo: award)
import fs from 'node:fs';
const _fetch = globalThis.fetch;
globalThis.fetch = (url, o = {}) => _fetch(url, { ...o, headers: { ...(o.headers || {}), 'User-Agent': 'PatoCinemaSeed/1.0 (personal, non-commercial)' } });
const mem = new Map();
globalThis.localStorage = { getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, v), removeItem: (k) => mem.delete(k), key: (i) => [...mem.keys()][i], get length() { return mem.size; } };
const { pageImages } = await import('../src/lib/wikidata.js');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const dir = `public/seed/${process.argv[2] || 'award'}`;
for (const f of fs.readdirSync(dir)) {
  const file = `${dir}/${f}`; const d = JSON.parse(fs.readFileSync(file, 'utf8'));
  const miss = d.filter((x) => !x.poster && (x.enTitle || x.esTitle));
  if (!miss.length) continue;
  const before = d.length - miss.length;
  for (const [lang, key] of [['en', 'enTitle'], ['es', 'esTitle']]) {
    const m = miss.filter((x) => !x.poster && x[key]);
    for (let i = 0; i < m.length; i += 50) {
      const part = m.slice(i, i + 50);
      let map = {};
      for (let t = 0; t < 3; t++) { map = await pageImages(lang, part.map((x) => x[key]), 400).catch(() => null); if (map) break; await sleep(15000); }
      part.forEach((x) => { if (map?.[x[key]]) x.poster = map[x[key]]; });
      await sleep(1200);
    }
  }
  fs.writeFileSync(file, JSON.stringify(d));
  console.log(`✓ ${file}: ${before} → ${d.filter((x) => x.poster).length}/${d.length}`);
}
