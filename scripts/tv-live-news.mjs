// Pato TV: más noticieros EN VIVO en español, tomados de la lista pública iptv-org (solo señales abiertas
// que los propios canales publican; nada que pida cabeceras especiales). Cada una se prueba como la pide
// el navegador (lista → calidad → video, con CORS) y solo quedan las que cargan.
import fs from 'node:fs';
import { check } from './tv-live-check.mjs';
const F = 'public/seed/tv/channels.json';
// categoría de iptv-org: news (por defecto) o religious
const CAT = process.argv[2] || 'news';
const LABEL = CAT === 'religious' ? 'Cristianos en vivo' : 'Noticias y canales públicos';
const get = (u) => fetch(u).then((r) => r.json());
const [chs, streams, feeds] = await Promise.all(['channels', 'streams', 'feeds'].map((x) => get(`https://iptv-org.github.io/api/${x}.json`)));
const spa = new Set(feeds.filter((f) => (f.languages || []).includes('spa')).map((f) => f.channel));
const byId = new Map(chs.map((c) => [c.id, c]));
const all = JSON.parse(fs.readFileSync(F, 'utf8'));
const have = new Set(all.filter((c) => c.live).flatMap((c) => [c.items?.[0]?.url || c.url, c.name.toLowerCase().replace(/ ·.*| \(.*/, '')]));
const PAID = /cnn|fox|espn|tnt|telemundo|univision|tudn|warner|discovery|hbo|history|a&e|tlc|amc|sony|universal|nat ?geo|cartoon|nick|disney|bein|dazn|movistar/i;
const cand = [];
for (const s of streams) {
  const c = byId.get(s.channel); if (!c || !spa.has(c.id) || c.is_nsfw || c.closed) continue;
  if (!(c.categories || []).includes(CAT)) continue;
  if (s.referrer || s.user_agent || !/^https:/.test(s.url) || PAID.test(c.name)) continue;
  if (have.has(s.url) || have.has(c.name.toLowerCase())) continue;
  if (s.quality && parseInt(s.quality) < 480) continue;
  cand.push({ c, s });
}
const seen = new Set(); const uniq = cand.filter(({ c }) => !seen.has(c.id) && seen.add(c.id));
console.log('candidatos', uniq.length);
const ok = []; let i = 0;
await Promise.all(Array.from({ length: 8 }, async () => { while (i < uniq.length) { const x = uniq[i++]; const e = await check(x.s.url); if (!e) { ok.push(x); console.log('✓', x.c.name, x.c.country); } } }));
const CTRY = { AR: 'Argentina', UY: 'Uruguay', MX: 'México', CL: 'Chile', CO: 'Colombia', PE: 'Perú', ES: 'España', VE: 'Venezuela', EC: 'Ecuador', PY: 'Paraguay', BO: 'Bolivia', CR: 'Costa Rica', DO: 'Rep. Dominicana', GT: 'Guatemala', HN: 'Honduras', SV: 'El Salvador', NI: 'Nicaragua', PA: 'Panamá', PR: 'Puerto Rico', CU: 'Cuba', US: 'EE. UU.' };
const made = ok.sort((a, b) => a.c.name.localeCompare(b.c.name)).map(({ c, s }) => ({ key: 'vivo-n-' + c.id.toLowerCase().replace(/[^a-z0-9]+/g, '-'), live: true, cat: LABEL, name: `${c.name}${CTRY[c.country] ? ` (${CTRY[c.country]})` : ''}`, es: 'audio', ads: true, items: [{ live: true, url: s.url, title: CAT === 'religious' ? `${c.name}: en vivo` : `${c.name}: noticias en vivo`, dur: 86400, year: null }] }));
const at = all.findIndex((c) => c.key === 'vivo-telesur');
all.splice(at < 0 ? all.length : at + 1, 0, ...made);
fs.writeFileSync(F, JSON.stringify(all.map((c, n) => ({ ...c, n: n + 1 }))));
console.log('noticieros nuevos:', made.length, '· canales', all.length);
