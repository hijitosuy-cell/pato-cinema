// Quita de todas las salas las obras que Wikidata clasifica como eróticas, pornográficas o de explotación sexual
// (por GÉNERO, no por palabras del título: así «Eva al desnudo» o «La pistola desnuda» se quedan).
// Uso: node scripts/clean-adult-genres.mjs
import fs from 'node:fs';
const _fetch = globalThis.fetch;
globalThis.fetch = (url, o = {}) => _fetch(url, { ...o, headers: { ...(o.headers || {}), 'User-Agent': 'PatoCinemaSeed/1.0 (personal, non-commercial)' } });
const mem = new Map();
globalThis.localStorage = { getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, v), removeItem: (k) => mem.delete(k), key: (i) => [...mem.keys()][i], get length() { return mem.size; } };
const { sparql, qid } = await import('../src/lib/wikidata.js');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
// cine erótico, pornográfico, softcore, sexploitation, pinku eiga, hentai, comedia sexual, «nudie», cine para adultos
const ADULT = 'wd:Q859369 wd:Q185529 wd:Q1144437 wd:Q1146335 wd:Q1270568 wd:Q172067 wd:Q1636329 wd:Q2296539 wd:Q7024986 wd:Q2003287 wd:Q16950433 wd:Q1062637 wd:Q1199254';
const files = []; const ids = new Set();
for (const d of fs.readdirSync('public/seed').filter((x) => fs.statSync(`public/seed/${x}`).isDirectory() && !['tv', 'subs'].includes(x))) for (const f of fs.readdirSync(`public/seed/${d}`)) {
  const p = `public/seed/${d}/${f}`; try { const l = JSON.parse(fs.readFileSync(p, 'utf8')); if (!Array.isArray(l)) continue; files.push(p); l.forEach((x) => x.wdId && ids.add(x.wdId)); } catch {}
}
const list = [...ids]; const bad = new Set();
for (let i = 0; i < list.length; i += 400) {
  const rows = await sparql(`SELECT DISTINCT ?f WHERE { VALUES ?f { ${list.slice(i, i + 400).map((x) => 'wd:' + x).join(' ')} } { ?f wdt:P136 ?g } UNION { ?f wdt:P31 ?g } VALUES ?g { ${ADULT} } }`, 0.01).catch(() => null);
  (rows || []).forEach((r) => bad.add(qid(r.f)));
  await sleep(600);
}
console.log('Obras revisadas:', list.length, '· adultas:', bad.size);
let removed = 0; const names = new Set();
for (const p of files) {
  const l = JSON.parse(fs.readFileSync(p, 'utf8')); const k = l.filter((x) => !(x.wdId && bad.has(x.wdId)));
  if (k.length < l.length) { removed += l.length - k.length; l.filter((x) => !k.includes(x)).forEach((x) => names.add(x.title)); fs.writeFileSync(p, JSON.stringify(k)); }
}
console.log('Quitadas de las salas:', removed, '·', [...names].slice(0, 40).join(' | '));
