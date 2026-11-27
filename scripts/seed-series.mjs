// Salas de Series (kind 'series') desde TVMaze: por género, tipo e idioma.
// Usa la caché de scripts/.cache/tvmaze-shows.json (la crea seed-extra.mjs) o la descarga.
// Uso: node scripts/seed-series.mjs
import fs from 'node:fs';
const R = await import('../src/data/rooms.js');
const UA = { 'User-Agent': 'PatoCinemaSeed/1.0 (personal, non-commercial)' };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const CACHE = 'scripts/.cache/tvmaze-shows.json';
let shows = fs.existsSync(CACHE) ? JSON.parse(fs.readFileSync(CACHE, 'utf8')) : null;
if (!shows) {
  shows = [];
  for (let p = 0; ; p++) {
    const r = await fetch(`https://api.tvmaze.com/shows?page=${p}`, { headers: UA });
    if (r.status === 404) break; if (r.status === 429) { await sleep(10000); p--; continue; }
    for (const s of await r.json()) if (s.image?.medium && (s.weight || 0) >= 70) shows.push({ id: s.id, name: s.name, premiered: s.premiered, ended: s.ended, status: s.status, runtime: s.averageRuntime || s.runtime, genres: s.genres, lang: s.language, rating: s.rating?.average, weight: s.weight, image: s.image.medium, imdb: s.externals?.imdb, type: s.type });
    await sleep(600);
  }
  fs.mkdirSync('scripts/.cache', { recursive: true }); fs.writeFileSync(CACHE, JSON.stringify(shows));
}
const score = (s) => (s.weight || 0) * 10 + (s.rating || 6) * 9;
shows.sort((a, b) => score(b) - score(a));
const item = (s) => ({ id: `tvm-${s.id}`, src: 'tvm', tvmId: s.id, type: 'tv', tag: 'series', title: s.name, year: s.premiered ? +s.premiered.slice(0, 4) : null, poster: s.image, rating: s.rating || null, votes: s.weight, links: Math.round((s.weight || 0) / 4 + (s.rating || 0) * 3), imdbId: s.imdb || null, runtime: s.runtime || null });
fs.mkdirSync('public/seed/series', { recursive: true });
for (const room of R.SERIES_ROOMS) {
  const f = room.match;
  const l = shows.filter((s) => (f.genres ? s.genres?.some((g) => f.genres.includes(g)) : true) && (f.types ? f.types.includes(s.type) : !['Talk Show', 'News', 'Sports', 'Award Show', 'Panel Show', 'Game Show'].includes(s.type)) && (f.lang ? f.lang.includes(s.lang) : true) && (f.notLang ? !f.notLang.includes(s.lang) : true)).slice(0, 200).map(item);
  fs.writeFileSync(`public/seed/series/${room.key}.json`, JSON.stringify(l));
  console.log(`✓ series/${room.key}: ${l.length}`);
}
