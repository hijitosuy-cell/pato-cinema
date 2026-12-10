// Pato TV: los canales de fiestas solo pasan programas de esa fiesta (el título tiene que nombrarla)
import fs from 'node:fs';
const F = 'public/seed/tv/channels.json';
const RE = {
  navidad: /navidad|navideñ|christmas|xmas|santa|pap[aá] noel|noel|nochebuena|reyes magos|a[ñn]o nuevo|new year|nativ|scrooge|reindeer|reno|[aá]rbol de navidad|beyond tomorrow|snow queen|reina de las nieves|snow foolin|vie en rose/i,
  halloween: /./,
};
const all = JSON.parse(fs.readFileSync(F, 'utf8'));
for (const c of all.filter((x) => x.key.startsWith('fiesta-'))) {
  const re = /halloween/.test(c.key) ? RE.halloween : /navidad/.test(c.key) ? RE.navidad : null; if (!re) continue;
  const out = c.items.filter((i) => !re.test(i.title));
  if (out.length) console.log(c.name, '· fuera:', out.map((i) => i.title).join(' | '));
  c.items = c.items.filter((i) => re.test(i.title));
}
fs.writeFileSync(F, JSON.stringify(all));
