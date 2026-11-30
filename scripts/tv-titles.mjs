// Pato TV: títulos limpios en la guía para los canales oficiales de YouTube
// («¡Robots locos! | Sonic El Erizo - WildBrain 🤖» → «¡Robots locos!»). Uso: node scripts/tv-titles.mjs
import fs from 'node:fs';
const F = 'public/seed/tv/channels.json';
const l = JSON.parse(fs.readFileSync(F, 'utf8'));
let n = 0;
for (const c of l) for (const it of c.items) {
  if (!it.yt) continue;
  const parts = it.title.split(/\s+[|｜]\s+/).map((x) => x.replace(/\p{Extended_Pictographic}|️|‍/gu, '').replace(/\s{2,}/g, ' ').trim()).filter(Boolean);
  // la primera parte suele ser el nombre del capítulo; si es genérica («Episodio completo»), se usa la siguiente
  let t = parts.find((x) => !/^(episodios? complet[oa]s?|cap[ií]tulos? complet[oa]s?|full episodes?|compilaci[oó]n|recopilaci[oó]n)$/i.test(x)) || parts[0] || it.title;
  if (/^episodio \d+$/i.test(t) && parts[1]) t = `${parts[1]} · ${t}`;
  if (t !== it.title) { it.title = t; n++; }
}
fs.writeFileSync(F, JSON.stringify(l));
console.log(`Títulos limpiados: ${n}`);
