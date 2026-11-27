// Quita de Pato TV lo que parece una grabación de TV o una obra con derechos (marcas de estudios, doblajes de TV, «LATAM», etc.)
// Uso: node scripts/tv-clean.mjs [--dry]
import fs from 'node:fs';
const F = 'public/seed/tv/channels.json';
const BRANDS = /disney|mickey|minnie|donald|goofy|pluto|sinfon[ií]as bobas|silly symphon|looney|merrie|bugs bunny|porky|daffy|tooncast|picapiedra|flintstone|johnny test|galinha|pintadinha|pok[eé]mon|dragon ball|simpson|cartoon network|nickelodeon|warner|pixar|dreamworks|hanna|barbera|scooby|tom y jerry|tom and jerry|pantera rosa|pink panther|woody|pájaro loco|chavo|chespirito|el chapulin|bob esponja|spongebob|peppa|pocoy|masha|pitufo|smurf|garfield|snoopy|marvel|batman|superman|spider|transformers|thundercats|he-man|she-ra|naruto|sailor|digimon|caillou|barney|teletubbies|plaza s[eé]samo|sesame|muppet|power rangers|x-men|hey arnold|rugrats|dexter|las chicas superpoderosas|powerpuff|ben 10|avatar|shrek|madagascar|toy story|frozen|el rey le[oó]n|lion king|aladd|sirenita|bella y la bestia/i;
const RIP = /\blatam\b|latino|tem(p|porada)\s*\d|temporada completa|cap[ií]tulos? completos?|grabaci[oó]n|redoblaje|doblaje|dublagens|\bvhs\b|\btv rip\b|canal \d|episodio \d+ completo/i;
const ch = JSON.parse(fs.readFileSync(F, 'utf8'));
let out = 0;
for (const c of ch) {
  const before = c.items.length;
  c.items = c.items.filter((x) => !(BRANDS.test(x.title) || RIP.test(x.title) || BRANDS.test(x.iaId || '')));
  if (before !== c.items.length) { console.log(`${c.name}: −${before - c.items.length}`); out += before - c.items.length; }
}
const keep = ch.filter((c) => c.items.length >= 5).map((c, i) => ({ ...c, n: i + 1 }));
console.log(`Quitadas ${out} emisiones; canales: ${keep.length} (antes ${ch.length})`);
if (!process.argv.includes('--dry')) fs.writeFileSync(F, JSON.stringify(keep));
