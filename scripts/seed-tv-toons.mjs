// Más canales de dibujos animados para Pato TV (dominio público del Internet Archive, sin publicidad).
// Uso: node scripts/seed-tv-toons.mjs
import fs from 'node:fs';
process.on('unhandledRejection', (e) => console.log('aviso:', e?.message));
const UA = { 'User-Agent': 'PatoCinemaSeed/1.0 (personal, non-commercial)' };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const secs = (t) => String(t).split(':').reduce((a, x) => a * 60 + +x, 0);
const dur = (v) => { if (!v) return 0; const s = String(v); return s.includes(':') ? secs(s) : +s || 0; };
const RIP = /(dvd.?rip|tv.?rip|web.?rip|blu.?ray|bdrip|\b(1080|720|540|480)p\b|y-?2-?mate|yt-?1s|x264|latino|doblaje|español latino|castellano)/i;
const BAD = /trailer|promo|commercial|anuncio|propaganda|nazi|hitler|blackface|minstrel|coal black|uncle tom|jungle jitters|tokio jokio|bugs bunny nips|you're a sap|herr meets hare|der fuehrer/i;
const BASE = 'collection:(classic_cartoons OR animationandcartoons) AND year:[1928 TO 1965]';
const NEW = [
  { key: 'toon-fleischer', name: 'Popeye y Betty Boop', q: `${BASE} AND (title:(popeye OR "betty boop" OR fleischer) OR subject:(popeye OR "betty boop" OR fleischer))` },
  { key: 'toon-superman', name: 'Superman de los años 40', q: `${BASE} AND (title:(superman) OR subject:(superman))` },
  { key: 'toon-looney', name: 'Looney Tunes clásicos', q: `${BASE} AND (title:("merrie melodies" OR "looney tunes" OR "bugs bunny" OR "daffy duck" OR "porky pig" OR "elmer") OR subject:("looney tunes" OR "merrie melodies"))` },
  { key: 'toon-casper', name: 'Casper y Famous Studios', q: `${BASE} AND (title:(casper OR "little lulu" OR noveltoons OR "herman and katnip" OR "baby huey") OR subject:(casper OR "famous studios" OR noveltoons))` },
  { key: 'toon-lantz', name: 'Walter Lantz y Ub Iwerks', q: `${BASE} AND (title:("woody woodpecker" OR "andy panda" OR "flip the frog" OR "willie whopper" OR comicolor OR lantz OR iwerks) OR subject:(lantz OR iwerks OR "flip the frog"))` },
  { key: 'toon-30s', name: 'Dibujos de los años 30', q: 'collection:(classic_cartoons OR animationandcartoons) AND year:[1930 TO 1939]' },
  { key: 'toon-40s', name: 'Dibujos de los años 40', q: 'collection:(classic_cartoons OR animationandcartoons) AND year:[1940 TO 1949]' },
  { key: 'toon-50s', name: 'Dibujos de los años 50 y 60', q: 'collection:(classic_cartoons OR animationandcartoons) AND year:[1950 TO 1965]' },
];
async function build(c, used) {
  const p = new URLSearchParams({ q: `mediatype:(movies) AND (${c.q}) AND format:(h.264 OR MPEG4)`, rows: '300', output: 'json' });
  ['identifier', 'title', 'year', 'language'].forEach((f) => p.append('fl[]', f)); p.append('sort[]', 'downloads desc');
  const docs = (await fetch(`https://archive.org/advancedsearch.php?${p}`, { headers: UA }).then((r) => r.json()).catch(() => null))?.response?.docs || [];
  const list = [];
  for (const d of docs) {
    if (list.length >= 40) break;
    const title = Array.isArray(d.title) ? d.title[0] : d.title;
    if (!title || used.has(d.identifier) || RIP.test(title) || RIP.test(d.identifier) || BAD.test(title)) continue;
    const m = await fetch(`https://archive.org/metadata/${d.identifier}`, { headers: UA }).then((r) => r.json()).catch(() => null); await sleep(150);
    if (!m || m.is_dark || m.metadata?.access_restricted_item) continue;
    // mejor calidad que el navegador pueda reproducir (h.264), nunca la de 512 kb
    const vids = (m.files || []).filter((f) => /\.mp4$/i.test(f.name) && dur(f.length) > 0 && !/512kb/i.test(f.name + (f.format || '')) && /h\.264/i.test(f.format || ''));
    const best = vids.sort((a, b) => (+b.height || 0) - (+a.height || 0))[0];
    if (!best) continue;
    const s = Math.round(dur(best.length)); if (s < 3 * 60 || s > 30 * 60) continue;
    used.add(d.identifier);
    // un mismo archivo con varios cortos seguidos también vale (compilados)
    list.push({ iaId: d.identifier, title: String(title).replace(/\s+/g, ' ').trim(), year: d.year ? +String(d.year).slice(0, 4) : null, dur: s, es: 'en', url: `https://archive.org/download/${d.identifier}/${encodeURIComponent(best.name).replace(/%2F/g, '/')}` });
  }
  console.log(`✓ ${c.name}: ${list.length} emisiones, ${(list.reduce((a, b) => a + b.dur, 0) / 3600).toFixed(1)} h`);
  return list;
}
const F = 'public/seed/tv/channels.json';
const cur = JSON.parse(fs.readFileSync(F, 'utf8')).filter((c) => !c.key.startsWith('toon-'));
const used = new Set(cur.flatMap((c) => c.items.map((x) => x.iaId)));
const fresh = [];
for (const c of NEW) { const items = await build(c, used); if (items.length >= 6) fresh.push({ key: c.key, name: c.name + ' · en inglés', es: 'en', kids: true, items }); }
const rank = (c) => (c.es === 'audio' ? (c.live ? 2 : c.kids ? 0 : 1) : c.es === 'mute' ? (c.kids ? 3 : 4) : c.es === 'en' ? 5 : 6);
const out = [...cur, ...fresh].sort((a, b) => rank(a) - rank(b)).map((c, i) => ({ ...c, n: i + 1 }));
fs.writeFileSync(F, JSON.stringify(out));
console.log(`Total: ${out.length} canales (${fresh.length} de dibujos nuevos)`);
