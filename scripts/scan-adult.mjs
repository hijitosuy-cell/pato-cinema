// Revisa TODAS las listas de public/seed buscando contenido sexual por título, sinopsis y temas.
// Uso: node scripts/scan-adult.mjs [--fix]   (con --fix las quita)
import fs from 'node:fs';
import path from 'node:path';
const { isAdult } = await import('../src/lib/archive.js').catch(() => ({}));
const fix = process.argv.includes('--fix');
const KEEP = /^(Eva al desnudo|All About Eve|The Naked Gun|La pistola desnuda|The Naked City|La ciudad desnuda|The Naked Spur|Naked Lunch|El almuerzo desnudo|The Naked Kiss|Sex and the City|Sexo en Nueva York|La sexta parte del mundo|A Sixth Part of the World|Sex Education|The Seventh Seal)/i;
const walk = (d) => fs.readdirSync(d).flatMap((f) => { const p = path.join(d, f); return fs.statSync(p).isDirectory() ? (['subs'].includes(f) ? [] : walk(p)) : p.endsWith('.json') ? [p] : []; });
let total = 0; const hits = new Map();
for (const p of walk('public/seed')) {
  let j; try { j = JSON.parse(fs.readFileSync(p, 'utf8')); } catch { continue; }
  const check = (x) => x && typeof x === 'object' && (x.title || x.name) && !KEEP.test(x.title || '') && isAdult([x.title, x.originalTitle, x.overview, x.tags, x.iaId, (x.genres || []).join(' ')].join(' '));
  if (Array.isArray(j)) {
    const bad = j.filter(check); if (!bad.length) continue;
    total += bad.length; bad.forEach((x) => hits.set(x.title, (hits.get(x.title) || 0) + 1));
    if (fix) fs.writeFileSync(p, JSON.stringify(j.filter((x) => !bad.includes(x))));
  } else if (j && Array.isArray(j.items)) {
    const bad = j.items.filter(check); if (!bad.length) continue;
    total += bad.length; bad.forEach((x) => hits.set(x.title, (hits.get(x.title) || 0) + 1));
    if (fix) { j.items = j.items.filter((x) => !bad.includes(x)); fs.writeFileSync(p, JSON.stringify(j)); }
  }
}
console.log('Coincidencias:', total, '· títulos distintos:', hits.size);
console.log([...hits.keys()].join('\n'));
