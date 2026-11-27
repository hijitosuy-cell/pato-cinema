// Pre-genera las salas de Estados de ánimo (kind 'mood') y de Duración, temporadas y sagas (kind 'format').
// Películas: salas ya generadas + duración de Wikidata (P2047). Series: TVMaze (duración media, temporadas).
// Sagas: Wikidata (P179 «parte de la serie» con orden P1545).
// Uso: node scripts/seed-extra.mjs [mood|format]
import fs from 'node:fs';
const R = await import('../src/data/rooms.js');
const { directCommons } = await import('../src/lib/md5.js');

const UA = { 'User-Agent': 'PatoCinemaSeed/1.0 (personal, non-commercial)' };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const slug = (k) => String(k).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const qid = (u) => u.split('/').pop();
const CACHE = 'scripts/.cache'; fs.mkdirSync(CACHE, { recursive: true });
const only = process.argv[2];

async function sparql(q, tries = 5) {
  for (let a = 0; a < tries; a++) {
    try {
      const r = await fetch('https://query.wikidata.org/sparql', { method: 'POST', headers: { ...UA, Accept: 'application/sparql-results+json', 'Content-Type': 'application/x-www-form-urlencoded' }, body: 'query=' + encodeURIComponent(q) });
      if (r.ok) return (await r.json()).results.bindings;
      console.log('   SPARQL', r.status); await sleep(r.status === 429 ? 65000 : 8000 * (a + 1));
    } catch (e) { console.log('   SPARQL', e.message); await sleep(8000 * (a + 1)); }
  }
  return [];
}
const read = (f) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return null; } };
const write = (kind, key, items) => { fs.mkdirSync(`public/seed/${kind}`, { recursive: true }); fs.writeFileSync(`public/seed/${kind}/${slug(key)}.json`, JSON.stringify(items)); };
const pop = (l) => [...l].sort((a, b) => (b.links || b.votes || 0) - (a.links || a.votes || 0));
const uniq = (l) => { const s = new Set(); return l.filter((x) => (s.has(x.id) ? false : s.add(x.id))); };
/** Intercala listas (una de cada) para mezclar géneros */
const mix = (lists) => { const out = []; const m = Math.max(0, ...lists.map((l) => l.length)); for (let i = 0; i < m; i++) lists.forEach((l) => l[i] && out.push(l[i])); return uniq(out); };

// ——— Películas ya conocidas (todas las salas generadas) ———
const films = new Map();
for (const k of ['genre', 'decade', 'year', 'director', 'actor', 'country', 'language', 'award', 'studio']) {
  if (!fs.existsSync(`public/seed/${k}`)) continue;
  for (const f of fs.readdirSync(`public/seed/${k}`)) for (const x of read(`public/seed/${k}/${f}`) || []) if (x.wdId && x.poster && x.type === 'movie' && !films.has(x.wdId)) films.set(x.wdId, x);
}
console.log(`Películas conocidas: ${films.size}`);
const genre = (g) => pop((read(`public/seed/genre/${g}.json`) || []).filter((x) => x.poster));

// ——— Series de TVMaze (todas las páginas, guardado en caché) ———
async function tvmShows() {
  const f = `${CACHE}/tvmaze-shows.json`;
  let all = read(f);
  if (!all) {
    all = [];
    for (let p = 0; ; p++) {
      const r = await fetch(`https://api.tvmaze.com/shows?page=${p}`, { headers: UA });
      if (r.status === 404) break;
      if (r.status === 429) { await sleep(10000); p--; continue; }
      const d = await r.json();
      for (const s of d) if (s.image?.medium && (s.weight || 0) >= 70) all.push({ id: s.id, name: s.name, premiered: s.premiered, ended: s.ended, status: s.status, runtime: s.averageRuntime || s.runtime, genres: s.genres, lang: s.language, rating: s.rating?.average, weight: s.weight, image: s.image.medium, imdb: s.externals?.imdb, type: s.type });
      if (p % 20 === 0) console.log(`   TVMaze página ${p}: ${all.length} series`);
      await sleep(600);
    }
    fs.writeFileSync(f, JSON.stringify(all));
  }
  return all;
}
async function withSeasons(shows) {
  const f = `${CACHE}/tvmaze-seasons.json`;
  const seen = read(f) || {};
  let n = 0;
  for (const s of shows) {
    if (seen[s.id] != null) { s.seasons = seen[s.id]; continue; }
    const r = await fetch(`https://api.tvmaze.com/shows/${s.id}/seasons`, { headers: UA });
    if (r.status === 429) { await sleep(10000); continue; }
    if (r.ok) { const d = await r.json(); s.seasons = seen[s.id] = d.filter((x) => x.number > 0 && (x.episodeOrder || x.premiereDate)).length; }
    if (++n % 50 === 0) { fs.writeFileSync(f, JSON.stringify(seen)); console.log(`   temporadas: ${n}`); }
    await sleep(550);
  }
  fs.writeFileSync(f, JSON.stringify(seen));
  return shows;
}
const showItem = (s) => ({ id: `tvm-${s.id}`, src: 'tvm', tvmId: s.id, type: 'tv', tag: 'series', title: s.name, year: s.premiered ? +s.premiered.slice(0, 4) : null, poster: s.image, rating: s.rating || null, votes: s.weight, links: Math.round((s.weight || 0) / 4 + (s.rating || 0) * 3), imdbId: s.imdb || null, runtime: s.runtime || null, seasons: s.seasons ?? null });
const rank = (l) => [...l].sort((a, b) => (b.weight || 0) * 10 + (b.rating || 0) * 8 - ((a.weight || 0) * 10 + (a.rating || 0) * 8));

const shows = rank((await tvmShows()).filter((s) => ['Scripted', 'Animation', 'Documentary', 'Reality'].includes(s.type) || !s.type));
console.log(`Series de TVMaze: ${shows.length}`);
const byGenre = (gs, n = 120) => shows.filter((s) => s.genres?.some((g) => gs.includes(g))).slice(0, n).map(showItem);

// ——— Estados de ánimo ———
const MOODS = {
  reir: { films: ['comedy', 'animation'], tv: ['Comedy'] },
  emocionarme: { films: ['drama', 'romance'], tv: ['Drama', 'Romance'] },
  adrenalina: { films: ['action', 'adventure'], tv: ['Action', 'Adventure'] },
  miedo: { films: ['horror'], tv: ['Horror', 'Supernatural'] },
  tension: { films: ['thriller', 'crime', 'mystery', 'noir'], tv: ['Thriller', 'Crime', 'Mystery', 'Espionage'] },
  pensar: { films: ['documentary', 'history', 'war', 'mystery'], tv: ['History', 'Legal', 'Medical', 'War'] },
  sonar: { films: ['fantasy', 'scifi'], tv: ['Fantasy', 'Science-Fiction'] },
  relajarme: { films: ['family', 'animation', 'musical'], tv: ['Family', 'Children', 'Music', 'Food', 'Nature', 'Travel'] },
  romance: { films: ['romance', 'musical'], tv: ['Romance'] },
  nostalgia: { decades: ['1980', '1990'], tvYears: [1980, 2002] },
};
if (!only || only === 'mood') {
  for (const m of R.MOODS_ROOMS) {
    const d = MOODS[m.key]; if (!d) continue;
    let mv = d.films ? mix(d.films.map(genre)) : mix(d.decades.map((k) => pop(read(`public/seed/decade/${k}.json`) || [])));
    mv = mv.slice(0, 360).map((x) => ({ ...x, tag: 'film' }));
    const tv = d.tv ? byGenre(d.tv) : shows.filter((s) => { const y = +String(s.premiered || '0').slice(0, 4); return y >= d.tvYears[0] && y <= d.tvYears[1]; }).slice(0, 120).map(showItem);
    write('mood', m.key, [...mv, ...tv]);
    console.log(`✓ mood/${m.key}: ${mv.length} películas, ${tv.length} series`);
  }
}

if (!only || only === 'format') {
  // ——— Duración de las películas (Wikidata P2047) ———
  const rtFile = `${CACHE}/runtimes.json`;
  const rt = read(rtFile) || {};
  const need = [...films.keys()].filter((q) => rt[q] === undefined);
  console.log(`Duraciones por pedir: ${need.length}`);
  for (let i = 0; i < need.length; i += 300) {
    const ch = need.slice(i, i + 300);
    const rows = await sparql(`SELECT ?f (MAX(?m) AS ?min) WHERE { VALUES ?f { ${ch.map((x) => 'wd:' + x).join(' ')} } OPTIONAL { ?f p:P2047/psv:P2047 ?v . ?v wikibase:quantityAmount ?a ; wikibase:quantityUnit ?u . BIND(IF(?u = wd:Q11574, ?a / 60, IF(?u = wd:Q25235, ?a * 60, ?a)) AS ?m) } } GROUP BY ?f`);
    ch.forEach((q) => { rt[q] = null; });
    rows.forEach((r) => { if (r.min) rt[qid(r.f.value)] = Math.round(+r.min.value); });
    fs.writeFileSync(rtFile, JSON.stringify(rt));
    await sleep(1500);
  }
  const withRt = pop([...films.values()].filter((x) => rt[x.wdId] >= 40 && rt[x.wdId] <= 600).map((x) => ({ ...x, runtime: rt[x.wdId] })));
  const filmRoom = (key, f) => { const l = withRt.filter((x) => f(x.runtime)).slice(0, 480); write('format', key, l); console.log(`✓ format/${key}: ${l.length}`); };
  filmRoom('peli-corta', (m) => m < 90);
  filmRoom('peli-estandar', (m) => m >= 90 && m <= 120);
  filmRoom('peli-larga', (m) => m > 120 && m <= 150);
  filmRoom('peli-epica', (m) => m > 150);

  // ——— Series: temporadas y duración de capítulos ———
  const top = await withSeasons(shows.slice(0, 900));
  const tvRoom = (key, f) => { const l = top.filter(f).slice(0, 320).map(showItem); write('format', key, l); console.log(`✓ format/${key}: ${l.length}`); };
  tvRoom('miniseries', (s) => s.seasons === 1 && s.status === 'Ended');
  tvRoom('series-cortas', (s) => s.seasons >= 2 && s.seasons <= 4);
  tvRoom('series-largas', (s) => s.seasons >= 7);
  tvRoom('caps-cortos', (s) => s.runtime && s.runtime <= 30);
  tvRoom('caps-largos', (s) => s.runtime && s.runtime >= 50);

  // ——— Sagas ———
  const rows = await sparql(`SELECT ?s ?sLabel ?n ?tot ?f ?fLabel ?ord ?date ?sl ?tm ?imdb ?p ?i WHERE {
    { SELECT ?s (COUNT(DISTINCT ?f2) AS ?n) (SUM(?sl2) AS ?tot) WHERE { ?f2 wdt:P179 ?s ; wdt:P31 wd:Q11424 ; wikibase:sitelinks ?sl2 . ?s wdt:P31 wd:Q24856 . } GROUP BY ?s HAVING(?n >= 3 && ?tot >= 150) ORDER BY DESC(?tot) LIMIT 160 }
    ?f wdt:P179 ?s ; wdt:P31 wd:Q11424 ; wikibase:sitelinks ?sl .
    OPTIONAL { ?f p:P179 ?st . ?st ps:P179 ?s . ?st pq:P1545 ?ord }
    OPTIONAL { ?f wdt:P577 ?date } OPTIONAL { ?f wdt:P4947 ?tm } OPTIONAL { ?f wdt:P345 ?imdb }
    OPTIONAL { ?f wdt:P3383 ?p } OPTIONAL { ?f wdt:P18 ?i }
    SERVICE wikibase:label { bd:serviceParam wikibase:language "es,mul,en". } }`);
  const sagas = new Map();
  for (const r of rows) {
    const s = qid(r.s.value), f = qid(r.f.value);
    if (!sagas.has(s)) sagas.set(s, { name: r.sLabel.value, tot: +r.tot.value, films: new Map() });
    const g = sagas.get(s); if (g.films.has(f)) continue;
    const img = r.p?.value || r.i?.value;
    const poster = films.get(f)?.poster || (img && !/\.(svg|tiff?)$/i.test(decodeURIComponent(img)) ? directCommons(img.replace(/^http:/, 'https:') + '?width=500') : null);
    const yr = r.date ? +r.date.value.slice(0, 4) : null;
    g.films.set(f, { id: `wd-${f}`, src: 'wd', wdId: f, type: 'movie', tag: 'film', title: r.fLabel.value, year: yr, tmdbId: r.tm ? +r.tm.value : null, imdbId: r.imdb?.value || null, links: +r.sl.value, poster, ord: r.ord ? parseFloat(r.ord.value) : null, saga: /^Q\d+$/.test(r.sLabel.value) ? null : r.sLabel.value });
  }
  const list = [...sagas.values()].filter((g) => !/^Q\d+$/.test(g.name)).map((g) => ({ ...g, items: [...g.films.values()].filter((x) => x.poster && !/^Q\d+$/.test(x.title)).sort((a, b) => (a.ord ?? 999) - (b.ord ?? 999) || (a.year || 0) - (b.year || 0)) })).filter((g) => g.items.length >= 3).sort((a, b) => b.tot - a.tot);
  const sagaRoom = (key, f) => { const l = list.filter((g) => f(g.items.length)).flatMap((g) => g.items.map((x, i) => ({ ...x, saga: g.name, sagaN: g.items.length, part: i + 1 }))); write('format', key, l); console.log(`✓ format/${key}: ${l.length} películas`); };
  sagaRoom('trilogias', (n) => n === 3);
  sagaRoom('sagas', (n) => n >= 4 && n <= 6);
  sagaRoom('sagas-largas', (n) => n >= 7);
}
console.log('Hecho');
