// Top 100 de series: nota del público en TVmaze (las series ya presentes en las salas), con un mínimo de fama.
// Uso: node scripts/seed-top-series.mjs
import fs from 'node:fs';
const pool = new Map();
for (const f of fs.readdirSync('public/seed/series')) for (const x of JSON.parse(fs.readFileSync(`public/seed/series/${f}`, 'utf8'))) if (x.rating && x.poster && (x.links || 0) >= 15 && !pool.has(x.id)) pool.set(x.id, x);
const all = [...pool.values()].sort((a, b) => b.rating - a.rating || (b.links || 0) - (a.links || 0)).slice(0, 100).map((x, i) => ({ ...x, score: Math.round(x.rating * 10), rank: i + 1 }));
fs.writeFileSync('public/seed/top/series.json', JSON.stringify(all));
console.log(pool.size, all.slice(0, 25).map((x) => `${x.title} ${x.rating}`).join(' | '));
