// Salas de sagas para Buscar: cada saga con sus películas en orden (1, 2, 3…), armadas con las obras ya generadas.
// Uso: node scripts/build-sagas.mjs   →   public/seed/saga/index.json y public/seed/saga/<Qsaga>.json
import fs from 'node:fs';
const { m, n } = JSON.parse(fs.readFileSync('public/seed/sagas.json', 'utf8'));
const items = new Map();
for (const k of fs.readdirSync('public/seed').filter((d) => fs.statSync(`public/seed/${d}`).isDirectory() && d !== 'saga')) for (const f of fs.readdirSync(`public/seed/${k}`)) {
  try { for (const x of JSON.parse(fs.readFileSync(`public/seed/${k}/${f}`, 'utf8'))) if (x.wdId && x.poster && x.type !== 'tv' && (!items.has(x.wdId) || (x.links || 0) > (items.get(x.wdId).links || 0))) items.set(x.wdId, x); } catch {}
}
const by = new Map();
for (const [f, [s, ord, y]] of Object.entries(m)) { const it = items.get(f); if (!it) continue; if (!by.has(s)) by.set(s, []); by.get(s).push({ ...it, sagaN: ord, year: it.year || y }); }
fs.rmSync('public/seed/saga', { recursive: true, force: true }); fs.mkdirSync('public/seed/saga', { recursive: true });
const index = [];
for (const [s, l] of by) {
  if (l.length < 2) continue;
  l.sort((a, b) => (a.sagaN ?? 999) - (b.sagaN ?? 999) || (a.year || 9999) - (b.year || 9999));
  const name = n[s] || s;
  fs.writeFileSync(`public/seed/saga/${s.toLowerCase()}.json`, JSON.stringify(l.map((x) => ({ ...x, saga: name }))));
  index.push({ key: s, name, n: l.length, from: l[0].year, to: l[l.length - 1].year, posters: l.slice(0, 4).map((x) => x.poster), pop: l.reduce((a, x) => a + (x.links || 0), 0) });
}
index.sort((a, b) => b.pop - a.pop);
fs.writeFileSync('public/seed/saga/index.json', JSON.stringify(index));
console.log(`Sagas: ${index.length} ·`, index.slice(0, 15).map((x) => `${x.name} (${x.n})`).join(', '));
