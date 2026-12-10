// Corrientes: las películas de 1930 o antes ya son de dominio público. Se buscan en Internet Archive
// (colecciones de cine mudo y clásico) y, si aparecen con el mismo título y año, se marcan para verlas en la app.
// Uso: node scripts/corriente-free.mjs
import fs from 'node:fs';
const UA = { 'User-Agent': 'PatoCinemaSeed/1.0 (personal, non-commercial)' };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const norm = (t) => String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\(.*?\)/g, '').replace(/^(the|a|an|el|la|los|las|le|les|der|die|das)\s+/, '').replace(/[^a-z0-9]+/g, ' ').trim();
const dir = 'public/seed/corriente';
let found = 0, tried = 0;
for (const f of fs.readdirSync(dir).filter((x) => x !== 'index.json')) {
  const l = JSON.parse(fs.readFileSync(`${dir}/${f}`, 'utf8')); let ch = false;
  for (const x of l) {
    if (!x.year || x.year > 1930 || x.iaId) continue;
    tried++;
    const names = [...new Set([x.enTitle?.replace(/\s*\(.*\)$/, ''), x.title].filter(Boolean))];
    for (const n of names) {
      const q = `title:(${JSON.stringify(n)}) AND year:[${x.year - 1} TO ${x.year + 1}] AND collection:(silent_films OR feature_films OR Film_Noir OR classic_cartoons) AND mediatype:movies`;
      const u = `https://archive.org/advancedsearch.php?q=${encodeURIComponent(q)}&fl[]=identifier&fl[]=title&fl[]=year&fl[]=downloads&sort[]=downloads+desc&rows=5&output=json`;
      const d = await fetch(u, { headers: UA }).then((r) => r.json()).catch(() => null); await sleep(700);
      const hit = (d?.response?.docs || []).find((doc) => { const a = norm(doc.title), b = norm(n); return a === b || a.startsWith(b + ' ') || a.startsWith(b); });
      if (hit) { x.iaId = hit.identifier; x.free = true; if (x.year < 1929) x.lang = 'mute'; found++; ch = true; console.log('  ✓', x.title, x.year, '→', hit.identifier); break; }
    }
  }
  if (ch) fs.writeFileSync(`${dir}/${f}`, JSON.stringify(l));
}
console.log(`Para ver en la app: ${found} de ${tried} películas de 1930 o antes`);
