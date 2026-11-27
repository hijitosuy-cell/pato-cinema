// Completa las salas de Fiestas con pocos títulos con cine afín, en su propia estantería
// («Romances para San Valentín», «Cine mexicano»…), para que ninguna sala quede escasa.
// Uso (después de seed-themes): node scripts/enrich-small.mjs
import fs from 'node:fs';
const UA = { 'User-Agent': 'PatoCinemaSeed/1.0 (personal, non-commercial)', Accept: 'application/sparql-results+json' };
const read = (f) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return []; } };
const pop = (l) => [...l].filter((x) => x.poster).sort((a, b) => (b.links || 0) - (a.links || 0));
const known = new Map();
for (const k of fs.readdirSync('public/seed')) if (fs.statSync(`public/seed/${k}`).isDirectory()) for (const f of fs.readdirSync(`public/seed/${k}`)) for (const x of read(`public/seed/${k}/${f}`)) if (x.wdId && x.poster && !known.has(x.wdId)) known.set(x.wdId, x);

async function byCountry(label, n = 90) {
  const q = `SELECT ?f (SAMPLE(?sl) AS ?l) WHERE { ?f wdt:P31 wd:Q11424 ; wdt:P495 ?c ; wikibase:sitelinks ?sl . ?c rdfs:label "${label}"@en . FILTER(?sl >= 8) } GROUP BY ?f ORDER BY DESC(?l) LIMIT 400`;
  const r = await fetch('https://query.wikidata.org/sparql', { method: 'POST', headers: { ...UA, 'Content-Type': 'application/x-www-form-urlencoded' }, body: 'query=' + encodeURIComponent(q) });
  if (!r.ok) return [];
  const ids = (await r.json()).results.bindings.map((b) => b.f.value.split('/').pop());
  return ids.map((q2) => known.get(q2)).filter(Boolean).slice(0, n);
}

const PLAN = {
  'san-valentin': [['Romances para San Valentín', () => pop(read('public/seed/genre/romance.json')).slice(0, 100)], ['Para enamorarse', () => pop(read('public/seed/mood/romance.json')).filter((x) => x.type === 'tv').slice(0, 40)]],
  'accion-de-gracias': [['Cine en familia', () => pop(read('public/seed/genre/family.json')).slice(0, 80)]],
  muertos: [['Cine mexicano', () => pop(read('public/seed/country/mx.json')).slice(0, 80)]],
  januca: [['Cine judío', () => pop(read('public/seed/belief/judias.json')).slice(0, 80)]],
  'san-patricio': [['Cine irlandés', () => byCountry('Ireland')]],
  pascua: [['La Pasión en el cine', () => pop(read('public/seed/belief/jesus.json')).slice(0, 60)]],
};

for (const [key, extras] of Object.entries(PLAN)) {
  const file = `public/seed/holiday/${key}.json`;
  const base = read(file).filter((x) => !x.group);
  const ids = new Set(base.map((x) => x.id));
  const add = [];
  for (const [group, get] of extras) for (const x of await get()) if (!ids.has(x.id)) { ids.add(x.id); add.push({ ...x, tag: x.tag === 'series' ? 'series' : 'film', group }); }
  fs.writeFileSync(file, JSON.stringify([...base, ...add]));
  console.log(`✓ ${key}: ${base.length} propios + ${add.length} afines`);
}
