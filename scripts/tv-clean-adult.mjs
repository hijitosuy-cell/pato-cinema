// Pato TV sin contenido adulto: revisa título, descripción y temas de cada emisión del Archive y quita lo que tenga
// desnudos, erotismo o pornografía. Uso: node scripts/tv-clean-adult.mjs
import fs from 'node:fs';
const UA = { 'User-Agent': 'PatoCinemaSeed/1.0 (personal, non-commercial)' };
const ADULT = /(\bsex|sexy|sexual|sexo\b|sexploit|\bnud(e|es|ity|ist|ism|ie|ies)\b|\bnaked|naturis|nudis|topless|desnud|er[oó]tic|erotica|porn|\bxxx|\badult(s)? only|\badult film|\bstag\b|stag film|burles|strip.?tease|stripper|\bpin.?ups?\b|playboy|penthouse|hentai|ecchi|lingerie|\bbikini|girlie|peep.?show|fetish|bondage|seduc|sensual|lujuria|\blust\b|harem|vixen|nympho|\bgo.?go\b|cabaret girls|hot girls|sinful|\bbrothel|prostitu|kinky)/i;
const F = 'public/seed/tv/channels.json';
const ch = JSON.parse(fs.readFileSync(F, 'utf8'));
const all = ch.flatMap((c) => c.items.filter((it) => it.iaId).map((it) => [c, it]));
const bad = new Set(); let i = 0;
await Promise.all(Array.from({ length: 8 }, async () => {
  while (i < all.length) {
    const [c, it] = all[i++];
    if (ADULT.test(it.title)) { bad.add(it); console.log('✗', c.name, '·', it.title); continue; }
    const m = await fetch(`https://archive.org/metadata/${it.iaId}`, { headers: UA }).then((r) => r.json()).catch(() => null);
    const md = m?.metadata || {};
    const text = [md.title, [].concat(md.subject || []).join(' '), String([].concat(md.description || []).join(' ')).replace(/<[^>]+>/g, ' ').slice(0, 3000), [].concat(md.collection || []).join(' ')].join(' ');
    if (ADULT.test(text)) { bad.add(it); console.log('✗', c.name, '·', it.title, '→', (text.match(ADULT) || [])[0]); }
  }
}));
// también los videos de YouTube por título
for (const c of ch) for (const it of c.items) if (it.yt && ADULT.test(it.title)) { bad.add(it); console.log('✗ YT', c.name, '·', it.title); }
const out = ch.map((c) => ({ ...c, items: c.items.filter((it) => !bad.has(it)) })).filter((c) => c.live || c.items.length >= 4).map((c, n) => ({ ...c, n: n + 1 }));
fs.writeFileSync(F, JSON.stringify(out));
console.log(`Revisadas ${all.length}, quitadas ${bad.size}. Canales: ${ch.length} → ${out.length}`);
