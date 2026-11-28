// Más canales de Pato TV con subtítulos en español: películas del Archive que ya tienen subtítulos
// en español verificados (public/seed/subs/index.json), agrupadas por tema y por década. Sin publicidad.
// Uso: node scripts/seed-tv-subs.mjs
import fs from 'node:fs';
const UA = { 'User-Agent': 'PatoCinemaSeed/1.0 (personal, non-commercial)' };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const secs = (t) => String(t).split(':').reduce((a, x) => a * 60 + +x, 0);
const dur = (v) => { if (!v) return 0; const s = String(v); return s.includes(':') ? secs(s) : +s || 0; };
const F = 'public/seed/tv/channels.json';
const ch = JSON.parse(fs.readFileSync(F, 'utf8'));
const used = new Set(process.env.ALL ? [] : ch.flatMap((c) => c.items.map((i) => i.iaId)));
const ids = JSON.parse(fs.readFileSync('public/seed/subs/index.json', 'utf8')).filter((id) => !used.has(id));
console.log('Con subtítulos y sin usar:', ids.length);
const SEX = /\b(sex|sexy|nude|erotic|porn|burlesque|stripper)/i;
const THEMES = [
  ['hitchcock', 'Hitchcock y el suspenso', /hitchcock|suspense|thriller/i],
  ['comedia-clasica', 'Risas de antes', /chaplin|keaton|lloyd|laurel|hardy|marx|abbott|costello|three stooges|comedy|comedia/i],
  ['noir', 'Cine negro clásico', /noir|gangster|crime|detective|mystery|murder/i],
  ['terror-clasico', 'Terror y monstruos', /horror|terror|monster|vampire|zombie|ghost|dracula|frankenstein/i],
  ['scifi-clasica', 'Ciencia ficción retro', /science fiction|sci-fi|space|alien|mars|robot|future/i],
  ['western-clasico', 'Lejano Oeste', /western|cowboy|outlaw|frontier|ranch/i],
  ['guerra', 'Historias de guerra', /war|guerra|soldier|battle|army|navy|nazi/i],
  ['musicales', 'Musicales y romance', /musical|music|dance|romance|love/i],
  ['aventura-clasica', 'Aventuras clásicas', /adventure|jungle|pirate|sword|treasure|island/i],
  ['dramas', 'Grandes dramas', /drama/i],
];
const picked = new Map(THEMES.map(([k]) => [k, []])); const decades = new Map();
let n = 0;
for (const id of ids) {
  const m = await fetch(`https://archive.org/metadata/${id}`, { headers: UA }).then((r) => r.json()).catch(() => null); await sleep(150);
  if (!m?.metadata || m.is_dark) continue;
  const md = m.metadata; const title = [].concat(md.title || id)[0]; const year = +String([].concat(md.year || md.date || '')[0]).slice(0, 4) || null;
  if (!year || year > 1965 || SEX.test(title)) continue;
  const f = (m.files || []).filter((x) => /\.mp4$/i.test(x.name) && !/512Kb/i.test(x.format || '') && /h\.264|^MPEG4$/i.test(x.format || '') && dur(x.length) > 0).sort((a, b) => (/h\.264/i.test(b.format) - /h\.264/i.test(a.format)))[0];
  if (!f) continue;
  const s = Math.round(dur(f.length)); if (s < 10 * 60 || s > 200 * 60) continue;
  const it = { iaId: id, title: String(title).replace(/\s+/g, ' ').trim(), year, dur: s, es: 'sub', url: `https://archive.org/download/${id}/${encodeURIComponent(f.name).replace(/%2F/g, '/')}` };
  const text = [title, ...[].concat(md.subject || []), String(md.description || '').slice(0, 400)].join(' ');
  const th = THEMES.find(([k, , re]) => re.test(text) && picked.get(k).length < 30);
  if (th) picked.get(th[0]).push(it);
  else { const d = Math.floor(year / 10) * 10; if (!decades.has(d)) decades.set(d, []); if (decades.get(d).length < 30) decades.get(d).push(it); }
  if (++n % 50 === 0) console.log('  revisadas', n);
}
const fresh = [];
for (const [k, name] of THEMES) if (picked.get(k).length >= 5) fresh.push({ key: 'sub-' + k, name: name + ' · subtitulado', es: 'sub', items: picked.get(k) });
for (const [d, l] of [...decades].sort((a, b) => a[0] - b[0])) if (l.length >= 5) fresh.push({ key: 'sub-d' + d, name: `Cine de los ${String(d).slice(2)} · subtitulado`, es: 'sub', items: l });
const rank = (c) => (c.es === 'audio' ? (c.kids ? 0 : 1) : c.es === 'mute' ? (c.kids ? 2 : 3) : 4);
const out = [...ch.filter((c) => !fresh.some((f) => f.key === c.key)), ...fresh].sort((a, b) => rank(a) - rank(b)).map((c, i) => ({ ...c, n: i + 1 }));
fs.writeFileSync(F, JSON.stringify(out));
console.log('Nuevos:', fresh.map((c) => `${c.name} (${c.items.length})`).join(', '));
console.log(`Total: ${out.length} canales`);
