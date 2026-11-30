// Revisión a ojo de todo lo gratis de Buscar: arma hojas con la portada de cada obra (Internet Archive, YouTube,
// cortos de autor, cine con IA) para mirarlas una por una. Salida: public/review/<sala>.html (no se publica: se borra después)
// Uso: node scripts/review-free.mjs
import fs from 'node:fs';
const mem = new Map();
globalThis.localStorage = { getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, v), removeItem: (k) => mem.delete(k), key: (i) => [...mem.keys()][i], get length() { return mem.size; } };
const _fetch = globalThis.fetch;
globalThis.fetch = (url, o = {}) => (String(url).startsWith('seed/') ? Promise.resolve(new Response(fs.readFileSync('public/' + url))) : _fetch(url, { ...o, headers: { ...(o.headers || {}), 'User-Agent': 'PatoCinemaSeed/1.0 (personal, non-commercial)' } }));
const IA = await import('../src/lib/archive.js');
const C = 'feature_films OR silent_films OR comedy_films OR Film_Noir OR sci-fi_horror OR classic_cartoons';
const rooms = {
  cortos: () => IA.iaList({ collection: 'short_films OR classic_cartoons OR animationandcartoons', rows: 480 }),
  feature_films: () => IA.iaList({ collection: 'feature_films', rows: 480 }),
  docs: () => IA.iaList({ collection: 'feature_films OR documentaries OR opensource_movies OR prelinger OR ephemera', q: 'subject:(documental OR documentary OR documentales OR documentaire)', rows: 480 }),
  'mudo-comedia': () => IA.iaList({ collection: 'feature_films OR silent_films OR comedy_films', q: 'title:(keaton OR "harold lloyd" OR chaplin OR "laurel and hardy" OR "laurel & hardy") OR subject:("buster keaton" OR "harold lloyd" OR "charlie chaplin" OR "laurel and hardy")', rows: 300 }),
  espanol: () => IA.iaList({ collection: 'feature_films OR silent_films OR comedy_films OR Film_Noir OR classic_tv OR short_films OR classic_cartoons OR animationandcartoons', q: 'language:(spa OR spanish OR Spanish)', rows: 1000 }),
};
for (let d = 1900; d <= 2020; d += 10) rooms['d' + d] = () => IA.iaList({ collection: C, from: d, to: d + 9, rows: 480 });
const seedList = (f) => JSON.parse(fs.readFileSync('public/seed/' + f, 'utf8'));
const thumb = (x) => x.poster || (x.iaId ? `https://archive.org/services/img/${x.iaId}` : x.yt ? `https://i.ytimg.com/vi/${x.yt}/mqdefault.jpg` : '');
fs.mkdirSync('public/review', { recursive: true });
const all = {};
for (const [k, fn] of Object.entries(rooms)) { try { all[k] = await fn(); } catch (e) { console.log('✗', k, e.message); all[k] = []; } console.log(k, all[k].length); }
all.youtube = seedList('youtube.json'); all.watch = seedList('watch.json'); all.ia = seedList('ai.json');
const seen = new Set(); const index = [];
for (const [k, l] of Object.entries(all)) {
  const items = l.filter((x) => !seen.has(x.id) && seen.add(x.id));
  for (let p = 0; p * 120 < items.length; p++) {
    const part = items.slice(p * 120, p * 120 + 120);
    const html = `<!doctype html><meta charset=utf8><style>body{margin:0;background:#111;color:#eee;font:10px sans-serif;display:grid;grid-template-columns:repeat(12,1fr);gap:3px}div{position:relative}img{width:100%;aspect-ratio:2/3;object-fit:cover;background:#333;display:block}span{display:block;height:24px;overflow:hidden}</style>` +
      part.map((x, i) => `<div><img loading=eager src="${thumb(x)}"><span>${p * 120 + i} ${String(x.title).replace(/</g, '')}</span></div>`).join('');
    const f = `${k}-${p}.html`; fs.writeFileSync('public/review/' + f, html); index.push(f);
  }
  fs.writeFileSync(`public/review/${k}.json`, JSON.stringify(items.map((x, i) => ({ i, id: x.id, iaId: x.iaId, title: x.title }))));
}
fs.writeFileSync('public/review/index.json', JSON.stringify(index));
console.log('hojas:', index.length, '· obras:', seen.size);
