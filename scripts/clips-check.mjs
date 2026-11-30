// Deja en Clips solo los tráileres que YouTube permite ver incrustados (oEmbed responde 200).
// Uso: node scripts/clips-check.mjs
import fs from 'node:fs';
const F = 'public/seed/clips.json';
const l = JSON.parse(fs.readFileSync(F, 'utf8'));
const ok = []; let i = 0;
await Promise.all(Array.from({ length: 8 }, async () => { while (i < l.length) { const c = l[i++]; const r = await fetch(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent('https://www.youtube.com/watch?v=' + c.yt)}`).catch(() => null); if (r?.ok) ok.push(c); } }));
const out = l.filter((c) => ok.includes(c));
fs.writeFileSync(F, JSON.stringify(out));
console.log(`Clips que se ven: ${out.length} de ${l.length}`);
