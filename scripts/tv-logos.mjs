// Pato TV: logo oficial de cada canal EN VIVO (de la lista pública iptv-org), para que la guía muestre una portada
import fs from 'node:fs';
const F = 'public/seed/tv/channels.json';
const get = (u) => fetch(u).then((r) => r.json());
const [chs, streams, logos] = await Promise.all(['channels', 'streams', 'logos'].map((x) => get(`https://iptv-org.github.io/api/${x}.json`)));
const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ ·.*| \(.*|\btv\b|\bcanal\b|[^a-z0-9]/g, '');
const byUrl = new Map(streams.map((s) => [s.url, s.channel]));
const byName = new Map(); for (const c of chs) { for (const n of [c.name, ...(c.alt_names || [])]) if (!byName.has(norm(n))) byName.set(norm(n), c.id); }
const logoOf = new Map(); for (const l of logos) { if (l.feed) continue; const cur = logoOf.get(l.channel); if (!cur || (l.width || 0) > (cur.width || 0)) logoOf.set(l.channel, l); }
const all = JSON.parse(fs.readFileSync(F, 'utf8')); let n = 0, miss = [];
for (const c of all.filter((x) => x.live)) {
  const u = c.items?.[0]?.url || c.url;
  const id = (c.key.startsWith('vivo-n-') && chs.find((x) => 'vivo-n-' + x.id.toLowerCase().replace(/[^a-z0-9]+/g, '-') === c.key)?.id) || byUrl.get(u) || byName.get(norm(c.name));
  const l = id && logoOf.get(id);
  if (l?.url) { c.logo = l.url; n++; } else miss.push(c.name);
}
fs.writeFileSync(F, JSON.stringify(all));
console.log('con logo', n, '· sin logo', miss.length, miss.join('; '));
