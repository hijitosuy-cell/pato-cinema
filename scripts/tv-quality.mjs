// Pato TV: quita las emisiones que el navegador no puede mostrar (sin imagen) y, para las que se ven a menos de 300p,
// busca en el Archive otra copia del mismo título con más resolución.
// Uso: node scripts/tv-quality.mjs <archivo.json con { bad: [urls], low: [urls] }>
import fs from 'node:fs';
const { bad = [], low = [] } = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const UA = { 'User-Agent': 'PatoCinemaSeed/1.0 (personal, non-commercial)' };
const F = 'public/seed/tv/channels.json';
const ch = JSON.parse(fs.readFileSync(F, 'utf8'));
const badS = new Set(bad), lowS = new Set(low);
const better = new Map();
for (const u of lowS) {
  const id = u.split('/download/')[1]?.split('/')[0]; if (!id) continue;
  const m = await fetch(`https://archive.org/metadata/${id}`, { headers: UA }).then((r) => r.json()).catch(() => null);
  const cur = (m?.files || []).find((f) => u.endsWith(encodeURIComponent(f.name).replace(/%2F/g, '/')));
  const curH = +cur?.height || 240;
  const cand = (m?.files || []).filter((f) => /\.mp4$/i.test(f.name) && !/512kb/i.test(f.name + (f.format || '')) && /h\.264|^MPEG4$/i.test(f.format || '') && +f.height >= 360 && +f.height > curH)
    .sort((a, b) => (/h\.264/i.test(b.format) - /h\.264/i.test(a.format)) || (+a.height - +b.height));
  if (cand[0]) { better.set(u, `https://archive.org/download/${id}/${encodeURIComponent(cand[0].name).replace(/%2F/g, '/')}`); console.log(`↑ ${id}: ${curH}p → ${cand[0].height}p`); }
}
let removed = 0, upgraded = 0;
const out = ch.map((c) => ({ ...c, items: c.items.filter((it) => { if (badS.has(it.url)) { removed++; return false; } return true; }).map((it) => (better.has(it.url) ? (upgraded++, { ...it, url: better.get(it.url) }) : it)) }))
  .filter((c) => c.live || c.items.length >= 4).map((c, i) => ({ ...c, n: i + 1 }));
fs.writeFileSync(F, JSON.stringify(out));
console.log(`Quitadas ${removed} emisiones sin imagen · ${upgraded} pasaron a mejor calidad · ${out.length} canales`);
