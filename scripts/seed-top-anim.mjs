// Top de animación: toma las películas animadas ya presentes en las salas de animación y les busca la nota
// de Metacritic / Rotten Tomatoes en Wikidata (consultas chicas por tandas, que no se cortan).
// Uso: node scripts/seed-top-anim.mjs
import fs from 'node:fs';
const _fetch = globalThis.fetch;
globalThis.fetch = (url, o = {}) => _fetch(url, { ...o, headers: { ...(o.headers || {}), 'User-Agent': 'PatoCinemaSeed/1.0 (personal, non-commercial)' } });
const mem = new Map();
globalThis.localStorage = { getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, v), removeItem: (k) => mem.delete(k), key: (i) => [...mem.keys()][i], get length() { return mem.size; } };
const { sparql, qid } = await import('../src/lib/wikidata.js');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const pct = (s) => { const m = String(s).match(/([\d.]+)\s*(?:\/\s*(\d+)|%)/); if (!m) return null; const v = +m[1] / (m[2] ? +m[2] : 100) * 100; return v > 0 && v <= 100 ? v : null; };

const pool = new Map();
for (const f of fs.readdirSync('public/seed/anim')) {
  for (const x of JSON.parse(fs.readFileSync(`public/seed/anim/${f}`, 'utf8'))) if (x.wdId && x.type === 'movie' && x.poster && !pool.has(x.wdId)) pool.set(x.wdId, x);
}
console.log('Animadas en salas:', pool.size);
const ids = [...pool.keys()]; const sc = new Map();
for (let i = 0; i < ids.length; i += 150) {
  let rows = null;
  for (let t = 0; t < 4 && !rows; t++) { rows = await sparql(`SELECT ?f ?val ?src WHERE { VALUES ?f { ${ids.slice(i, i + 150).map((x) => 'wd:' + x).join(' ')} } ?f p:P444 ?st . ?st ps:P444 ?val ; pq:P447 ?src . VALUES ?src { wd:Q150248 wd:Q105584 } }`, 0.01).catch(() => null); if (!rows) await sleep(8000); }
  for (const r of rows || []) { const id = qid(r.f); const v = pct(r.val); if (v == null) continue; const e = sc.get(id) || { mc: [], rt: [] }; (qid(r.src) === 'Q150248' ? e.mc : e.rt).push(v); sc.set(id, e); }
  await sleep(1200);
}
const all = [...sc].map(([id, e]) => {
  const mc = e.mc.length ? Math.max(...e.mc) : null; const rt = e.rt.length ? Math.max(...e.rt) : null;
  const score = mc != null && rt != null ? mc * 0.65 + rt * 0.35 : mc ?? rt * 0.92;
  return { ...pool.get(id), score: Math.round(score), metacritic: mc != null ? Math.round(mc) : null, rotten: rt != null ? Math.round(rt) : null };
}).sort((a, b) => b.score - a.score || (b.links || 0) - (a.links || 0)).slice(0, 100).map((x, i) => ({ ...x, rank: i + 1 }));
fs.writeFileSync('public/seed/top/animacion.json', JSON.stringify(all));
console.log(all.length, all.slice(0, 20).map((x) => `${x.title} ${x.score}`).join(' | '));
