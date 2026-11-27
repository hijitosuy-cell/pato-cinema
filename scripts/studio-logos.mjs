// Logos reales de las productoras (Wikidata P154 «logotipo» → Wikimedia Commons)
// Resultado: public/seed/studio-logos.json  { "A24": "https://upload.wikimedia.org/…" }
import fs from 'node:fs';
import { sparql } from './wd-details.mjs';
const R = await import('../src/data/rooms.js');
const names = R.STUDIOS.map((s) => s.name);
const out = {};
for (let i = 0; i < names.length; i += 40) {
  const ch = names.slice(i, i + 40);
  const rows = await sparql(`SELECT ?name ?logo ?sl WHERE {
    VALUES ?name { ${ch.map((n) => JSON.stringify(n) + '@en').join(' ')} }
    ?co rdfs:label ?name ; wdt:P154 ?logo ; wikibase:sitelinks ?sl .
    ?co wdt:P31/wdt:P279* ?t . VALUES ?t { wd:Q1762059 wd:Q4830453 wd:Q375336 wd:Q43229 wd:Q1366047 wd:Q18127 }
  }`).catch(() => []);
  // si hay varias entidades con el mismo nombre, la más conocida
  const best = {};
  for (const b of rows) { const n = b.name.value, sl = +b.sl.value; if (!best[n] || sl > best[n].sl) best[n] = { sl, logo: b.logo.value }; }
  for (const [n, v] of Object.entries(best)) {
    const file = decodeURIComponent(v.logo.split('Special:FilePath/')[1]);
    out[n] = `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(file)}?width=330`;
  }
}
fs.writeFileSync('public/seed/studio-logos.json', JSON.stringify(out));
console.log(`Logos: ${Object.keys(out).length} de ${names.length}`);
