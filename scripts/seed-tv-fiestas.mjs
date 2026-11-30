// Pato TV: canales especiales de temporada (Navidad, Halloween) y de comedia clásica (Los Tres Chiflados),
// con películas, cortos y dibujos de dominio público del Internet Archive. Los de temporada solo salen en sus meses.
// Uso: node scripts/seed-tv-fiestas.mjs
import fs from 'node:fs';
process.on('unhandledRejection', (e) => console.log('aviso:', e?.message));
const UA = { 'User-Agent': 'PatoCinemaSeed/1.0 (personal, non-commercial)' };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const secs = (t) => String(t).split(':').reduce((a, x) => a * 60 + +x, 0);
const dur = (v) => { if (!v) return 0; const s = String(v); return s.includes(':') ? secs(s) : +s || 0; };
const RIP = /(dvd.?rip|tv.?rip|web.?rip|blu.?ray|bdrip|\b(1080|720|540|480)p\b|y-?2-?mate|yt-?1s|x264)/i;
const BAD = /trailer|promo|commercial|nazi|hitler|blackface|minstrel|coal black|uncle tom|sex|nude|naked|erotic|burlesque|strip/i;
const BLOCK = new Set(JSON.parse(fs.readFileSync('public/seed/blocked.json', 'utf8')));
const SUBS = new Set(JSON.parse(fs.readFileSync('public/seed/subs/index.json', 'utf8')));
const COL = 'collection:(feature_films OR classic_cartoons OR animationandcartoons OR silent_films OR classic_tv OR comedy_films OR short_films)';
const NEW = [
  { key: 'fiesta-navidad', name: 'Especial Navidad', months: [11, 12, 1], max: 45, min: 3, maxDur: 140,
    q: `${COL} AND year:[1898 TO 1965] AND (title:(christmas OR xmas OR navidad OR santa OR scrooge OR "christmas carol" OR "night before christmas" OR "babes in toyland" OR rudolph OR "wonderful life") OR subject:(christmas OR navidad OR "santa claus"))` },
  { key: 'fiesta-halloween', name: 'Especial Halloween y monstruos', months: [10], max: 40, min: 5, maxDur: 110,
    q: `${COL} AND year:[1910 TO 1965] AND (title:(halloween OR ghost OR haunted OR spooks OR skeleton OR witch OR dracula OR frankenstein OR zombie OR mummy) OR subject:(halloween OR horror))` },
  { key: 'clasico-chiflados', name: 'Los Tres Chiflados', max: 40, min: 8, maxDur: 40,
    q: `${COL} AND (title:("three stooges" OR stooges) OR subject:("three stooges"))` },
  { key: 'clasico-cantinflas-NO', name: 'Cantinflas (desactivado: solo hay copias subidas sin permiso)', max: 30, min: 5, maxDur: 140,
    q: `mediatype:(movies) AND (title:(cantinflas) OR subject:(cantinflas)) AND year:[1930 TO 1965]` },
];
async function build(c, used) {
  const p = new URLSearchParams({ q: `mediatype:(movies) AND (${c.q}) AND format:(h.264 OR MPEG4)`, rows: '300', output: 'json' });
  ['identifier', 'title', 'year', 'language', 'licenseurl'].forEach((f) => p.append('fl[]', f)); p.append('sort[]', 'downloads desc');
  const docs = (await fetch(`https://archive.org/advancedsearch.php?${p}`, { headers: UA }).then((r) => r.json()).catch(() => null))?.response?.docs || [];
  const list = [];
  for (const d of docs) {
    if (list.length >= c.max) break;
    const title = Array.isArray(d.title) ? d.title[0] : d.title;
    if (!title || used.has(d.identifier) || BLOCK.has(d.identifier) || RIP.test(title) || RIP.test(d.identifier) || BAD.test(title)) continue;
    const yr = d.year ? +String(d.year).slice(0, 4) : null;
    if (!(yr && yr <= 1965) && !/creativecommons|publicdomain/i.test(String(d.licenseurl || ''))) continue; // solo dominio público
    const m = await fetch(`https://archive.org/metadata/${d.identifier}`, { headers: UA }).then((r) => r.json()).catch(() => null); await sleep(150);
    if (!m || m.is_dark || m.metadata?.access_restricted_item) continue;
    const vids = (m.files || []).filter((f) => /\.mp4$/i.test(f.name) && dur(f.length) > 0 && /h\.264|mpeg4/i.test(f.format || ''));
    const best = vids.sort((a, b) => (/512kb/i.test(a.name) - /512kb/i.test(b.name)) || (+b.height || 0) - (+a.height || 0))[0];
    if (!best) continue;
    const s = Math.round(dur(best.length)); if (s < c.min * 60 || s > c.maxDur * 60) continue;
    used.add(d.identifier);
    const lang = String([].concat(d.language || []).join(' '));
    const es = /spa|español|spanish/i.test(lang) ? 'audio' : SUBS.has(d.identifier) ? 'sub' : 'en';
    list.push({ iaId: d.identifier, title: String(title).replace(/\s+/g, ' ').trim(), year: yr, dur: s, es, url: `https://archive.org/download/${d.identifier}/${encodeURIComponent(best.name).replace(/%2F/g, '/')}` });
  }
  console.log(`✓ ${c.name}: ${list.length} emisiones, ${(list.reduce((a, b) => a + b.dur, 0) / 3600).toFixed(1)} h · ${list.slice(0, 6).map((x) => x.title).join(' | ')}`);
  return list;
}
const F = 'public/seed/tv/channels.json';
const cur = JSON.parse(fs.readFileSync(F, 'utf8')).filter((c) => !c.key.startsWith('fiesta-') && !c.key.startsWith('clasico-'));
const used = new Set(cur.flatMap((c) => c.items.map((x) => x.iaId).filter(Boolean)));
const fresh = [];
for (const c of NEW) {
  const items = await build(c, used);
  if (items.length < 5) { console.log('  (sin suficientes obras libres para', c.name + ')'); continue; }
  const es = items.every((x) => x.es === 'audio') ? 'audio' : 'sub';
  fresh.push({ key: c.key, name: c.name, es, kids: c.key !== 'clasico-cantinflas', ...(c.months ? { months: c.months } : {}), items });
}
// los especiales de temporada van primero (canal 1 en diciembre = Navidad)
const rank = (c) => (c.months ? -1 : c.es === 'audio' ? (c.live ? 2 : c.kids ? 0 : 1) : c.es === 'mute' ? (c.kids ? 3 : 4) : c.es === 'en' ? 5 : 6);
const out = [...cur, ...fresh].sort((a, b) => rank(a) - rank(b)).map((c, i) => ({ ...c, n: i + 1 }));
fs.writeFileSync(F, JSON.stringify(out));
console.log(`Total: ${out.length} canales`);
