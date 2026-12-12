// Año real de las películas de los canales: título en español de Wikidata + duración parecida (para no confundir homónimas).
import fs from 'node:fs';
const OUT = 'scripts/canales/anios.json', got = fs.existsSync(OUT) ? JSON.parse(fs.readFileSync(OUT, 'utf8')) : {};
const { PELIS_DEC } = await import('./tv-decadas.mjs'); const nrm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g, '');
const V = new Map(); for (const c of JSON.parse(fs.readFileSync('public/seed/tv/channels.json', 'utf8'))) if (/^Cine/.test(c.cat || '') && !c.live) for (const i of c.items) if (Array.isArray(i)) V.set(i[0], i);
for (const h of PELIS_DEC) { const f = `scripts/canales/cat/${nrm(h)}.json`; if (fs.existsSync(f)) { const d = JSON.parse(fs.readFileSync(f, 'utf8')); for (const v of [...d.items, ...Object.values(d.q || {}).flat()]) if (v[2] > 2700) V.set(v[0], v); } }
const trozos = (t) => t.split(/\/\/|\\\\?|[|•·🟣💔⚡😱😨💖🎬✦]| - |: ?PEL[IÍ]CULA|PEL[IÍ]CULAS? COMPLETAS?| CON (?=[A-Z])/iu).map((x) => x.replace(/\(.*?\)/g, '').replace(/[^\p{L}\p{N}\s:,.'¿?¡!&-]/gu, '').trim()).filter((x) => x.length > 3 && !/^(pel[ií]cula|acci[oó]n|terror|drama|comedia|romance|film plus|netmovies|filmelier|cine mexicano|suspen[cs]o|doblad|en español|hd|western|español)/i.test(x)).slice(0, 3);
const caja = (x) => { const m = x.toLowerCase(), f = m[0].toUpperCase() + m.slice(1); return [...new Set([x, f, m.replace(/(^|\s)(\p{L})/gu, (_, a, b) => a + b.toUpperCase()), m.split(' ').map((w, i) => (i && /^(de|del|la|el|los|las|y|en|un|una|al|a|con|por|para|o)$/.test(w) ? w : w[0] ? w[0].toUpperCase() + w.slice(1) : w)).join(' ')])]; };
const T = new Map(); for (const v of V.values()) if (!(v[0] in got)) for (const x of trozos(v[1])) for (const y of caja(x)) (T.get(y) || T.set(y, []).get(y)).push(v);
const L = [...T.keys()].filter((x) => !/["\\\n]/.test(x)); console.log(V.size, 'películas,', L.length, 'títulos a buscar'); const H = new Map();
for (let i = 0; i < L.length; i += 150) {
  const q = `SELECT ?l ?f (MIN(YEAR(?d)) AS ?y) (SAMPLE(?r) AS ?m) WHERE { VALUES ?l { ${L.slice(i, i + 150).flatMap((x) => [`"${x}"@es`, `"${x}"@en`]).join(' ')} } ?f rdfs:label|skos:altLabel ?l ; wdt:P577 ?d . ?f wdt:P31 ?t . VALUES ?t { wd:Q11424 wd:Q506240 wd:Q24862 wd:Q202866 wd:Q29168811 wd:Q24869 } OPTIONAL { ?f wdt:P2047 ?r } } GROUP BY ?l ?f`;
  const r = await fetch('https://query.wikidata.org/sparql?format=json', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'User-Agent': 'tv-guide-script/1.0', Accept: 'application/sparql-results+json' }, body: 'query=' + encodeURIComponent(q) }).catch(() => null);
  if (!r?.ok) { console.log(i, r?.status); await new Promise((k) => setTimeout(k, 8000)); continue; }
  for (const b of (await r.json()).results.bindings) (H.get(b.l.value) || H.set(b.l.value, []).get(b.l.value)).push([+b.y.value, b.m ? +b.m.value : 0, b.f.value]);
  await new Promise((k) => setTimeout(k, 1200));
}
let n = 0; for (const v of V.values()) { if (v[0] in got) continue; const c = new Map(); for (const x of trozos(v[1])) for (const y of caja(x)) for (const h of H.get(y) || []) c.set(h[2], h); const min = v[2] / 60; const ok = [...c.values()].filter((h) => h[1] && Math.abs(h[1] - min) <= (c.size > 1 ? 2.5 : 5)); const otras = [...c.values()].map((h) => h[0]); if (ok.length && Math.max(...otras) - Math.min(...otras) > 1) continue; /* homónimas: mejor sin año que con el equivocado */ const ys = [...new Set(ok.map((h) => h[0]))]; if (ys.length && Math.max(...ys) - Math.min(...ys) <= 1) { got[v[0]] = ys[0]; n++; } }
fs.writeFileSync(OUT, JSON.stringify(got)); console.log('años nuevos:', n, 'total', Object.keys(got).length); const k = {}; for (const y of Object.values(got)) { const d = Math.floor(y / 10) * 10; k[d] = (k[d] || 0) + 1; } console.log(JSON.stringify(k));
console.log([...V.values()].filter((v) => got[v[0]] && got[v[0]] < 2000).slice(0, 25).map((v) => got[v[0]] + ' ' + v[1]).join('\n'));
