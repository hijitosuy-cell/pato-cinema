// Proveedor unificado: usa TMDB si hay clave; si no, Wikidata + Wikipedia. Archive.org para cine libre.
import * as TM from './tmdb.js';
import * as WD from './wikidata.js';
import * as IA from './archive.js';
import * as TVM from './tvmaze.js';
import { directCommons } from './md5.js';
import { findRoom, GENRES, COUNTRIES, LANGUAGES, AWARDS } from '../data/rooms.js';
import { getState } from './store.js';

export const hasTmdb = TM.hasTmdb;

export async function loadRoom(kind, key, type = 'movie') {
  let r = await loadRoomRaw(kind, key, type);
  // Actores y directores: además, sus películas libres del Internet Archive (se ven completas en la app)
  if ((kind === 'actor' || kind === 'director' || kind === 'person') && type === 'movie') {
    const name = findRoom(kind, key).def.name || key;
    const free = await iaByPerson(name).catch(() => []);
    if (free.length) {
      const nt = (t) => String(t || '').toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g, '');
      const have = new Map((r || []).map((x) => [nt(x.enTitle || x.title) + (x.year || ''), x]));
      const extra = free.filter((f) => { const h = have.get(nt(f.title) + (f.year || '')); if (h) { h.free = true; h.iaId ||= f.iaId; return false; } return true; });
      r = [...(r || []), ...extra];
    }
  }
  return dedupeWorks((r || []).filter((x) => (x.poster ? !/\.svg(\?|$)/i.test(x.poster) : kind === 'award' || kind === 'anim')).map((x) => (x.poster?.includes('Special:FilePath') ? { ...x, poster: directCommons(x.poster) } : x)));
}
async function loadRoomRaw(kind, key, type = 'movie') {
  const room = findRoom(kind, key);
  const d = room.def;
  if (kind === 'free' && key === 'youtube') { const [a, b] = await Promise.all([ytAll(), watchAll()]); const seen = new Set(); return [...a, ...b].filter((x) => !x.short && !seen.has(x.id) && seen.add(x.id)).sort((x, y) => (y.links || 0) - (x.links || 0)); }
  if (kind === 'free' && key === 'mi-videoteca') {
    // tu sala: lo que subiste a Mi videoteca, con su obra (una cinta por película o serie)
    const l = await import('./videoteca.js').then((m) => m.listVideos()).catch(() => []); const seen = new Set();
    const up = l.filter((v) => v.workId && !seen.has(v.workId) && seen.add(v.workId)).map((v) => ({ id: v.workId, title: (v.kind === 'serie' ? v.series : null) || v.workTitle || v.title, poster: v.poster, year: v.year, wdId: v.wdId, type: v.kind === 'serie' ? 'tv' : 'movie', mine: true }));
    // y las que pusiste en tu sala desde cualquier estante o el buscador
    const { getState } = await import('./store.js');
    const pinned = Object.entries(getState().library || {}).filter(([id, e]) => e.shelf && e.item && !seen.has(id)).sort((a, b) => String(b[1].shelfAt).localeCompare(String(a[1].shelfAt))).map(([id, e]) => ({ ...e.item, id }));
    return [...up, ...pinned];
  }
  if (kind === 'free' && key === 'cortos-autor') return (await watchAll()).filter((x) => x.short);
  if (kind === 'free' && /^d\d{4}$/.test(key)) {
    const from = +key.slice(1);
    return onlySpanish(await IA.iaList({ collection: 'feature_films OR silent_films OR comedy_films OR Film_Noir OR sci-fi_horror OR classic_cartoons', from, to: from + 9, rows: 480 }));
  }
  if (kind === 'free' && key === 'ia') return aiAll();
  if (kind === 'saga') return (await seed('saga', String(key).toLowerCase())) || [];
  if (kind === 'anim') { const a = findRoom('anim', key).def; if (a.alias) return loadRoomRaw(...a.alias); return (await seed(kind, key)) || WD.discoverWD('movie', a.f || {}, 240); }
  if (kind === 'free' && key === 'docs') return onlySpanish(await IA.iaList({ collection: 'feature_films OR documentaries OR opensource_movies OR prelinger OR ephemera', q: 'subject:(documental OR documentary OR documentales OR documentaire)', rows: 480 }));
  if (kind === 'free' && key === 'mudo-comedia') return onlySpanish(await IA.iaList({ collection: 'feature_films OR silent_films OR comedy_films', q: 'title:(keaton OR "harold lloyd" OR chaplin OR "laurel and hardy" OR "laurel & hardy") OR subject:("buster keaton" OR "harold lloyd" OR "charlie chaplin" OR "laurel and hardy")', rows: 300 }));
  if (kind === 'free' && key === 'espanol') {
    // cine libre hablado en español (dominio público o licencia libre) + lo que se ve en español desde otras fuentes
    const [l, w] = await Promise.all([IA.iaList({ collection: 'feature_films OR silent_films OR comedy_films OR Film_Noir OR classic_tv OR short_films OR classic_cartoons OR animationandcartoons', q: 'language:(spa OR spanish OR Spanish)', rows: 1000 }), watchAll()]);
    return [...l.map((x) => ({ ...x, es: true })), ...w.filter((x) => x.watch.some((v) => v.es))];
  }
  if (kind === 'free') {
    // primero las que ya tienen subtítulos en español
    // «cortos»: cortometrajes y dibujos animados clásicos de dominio público
    const collection = key === 'cortos' ? 'short_films OR classic_cartoons OR animationandcartoons' : key || 'feature_films';
    // solo lo que se ve en español: hablado en español o con subtítulos en español
    return onlySpanish(await IA.iaList({ collection, rows: 480 }));
  }
  if (kind === 'mine') {
    const lib = getState().library;
    const ids = key === 'watchlist' ? Object.keys(lib).filter((i) => lib[i].watchlist) : Object.keys(lib).filter((i) => lib[i].watched?.length);
    return ids.map((i) => ({ ...lib[i].item, id: i })).filter((x) => x.title);
  }
  if (kind === 'award') return (await seed(kind, key)) || WD.discoverWD(d.tv ? 'tv' : 'movie', { award: d.wd }, 150);
  if (kind === 'holiday' || kind === 'belief' || kind === 'job' || kind === 'continent' || kind === 'top' || kind === 'corriente' || kind === 'mood' || kind === 'format' || kind === 'series') return (await seed(kind, key)) || [];

  if (TM.hasTmdb()) {
    const dateKey = type === 'tv' ? 'first_air_date' : 'primary_release_date';
    const base = { sort_by: 'vote_count.desc' };
    if (kind === 'year') return TM.discover(type, { ...base, [type === 'tv' ? 'first_air_date_year' : 'primary_release_year']: d.key }, 3);
    if (kind === 'decade') return TM.discover(type, { ...base, [`${dateKey}.gte`]: `${d.from}-01-01`, [`${dateKey}.lte`]: `${d.to}-12-31`, 'vote_count.gte': d.from < 1930 ? '5' : '50' }, 6);
    if (kind === 'genre') { const g = type === 'tv' ? d.tmdbTv || d.tmdb : d.tmdb; return TM.discover(type, { ...base, ...(g ? { with_genres: String(g) } : {}), ...(type === 'movie' ? d.extra || {} : {}) }, 6); }
    if (kind === 'country') return TM.discover(type, { ...base, with_origin_country: d.key }, 6);
    if (kind === 'language') return TM.discover(type, { ...base, with_original_language: d.key }, 6);
    if (kind === 'studio') { const id = await TM.findCompanyId(d.name); return id ? TM.discover(type, { ...base, with_companies: String(id) }, 6) : []; }
    if (kind === 'director' || kind === 'actor' || kind === 'person') {
      const id = String(key).startsWith('tm-') ? +key.slice(3) : await TM.findPersonId(d.name);
      if (!id) return [];
      const items = await TM.personWorks(id, kind === 'director' ? 'director' : kind === 'actor' ? 'cast' : 'any');
      if (kind === 'director') return items.sort((a, b) => (a.year || 9999) - (b.year || 9999));
      return items.filter((x) => (x.votes || 0) > 15 || x.type === 'movie').sort((a, b) => (b.votes || 0) - (a.votes || 0)).slice(0, 150);
    }
  }
  // Sin TMDB: salas pre-generadas (instantáneas) y si no, Wikidata en vivo
  if (type === 'movie') { const s = await seed(kind, key); if (s) return s; }
  if (kind === 'year') return WD.discoverWD(type, { from: d.from, to: d.to, minLinks: 8 }, 90).then((x) => WD.fillPosters(x));
  if (kind === 'decade') return WD.discoverWD(type, { from: d.from, to: d.to, minLinks: d.from < 1910 ? 2 : d.from < 1930 ? 6 : 15 });
  if (kind === 'genre') return WD.discoverWD(type, { genre: d.wd, ...(d.key === 'noir' ? { to: 1965 } : {}) });
  if (kind === 'country') return WD.discoverWD(type, { country: d.wd });
  if (kind === 'language') return WD.discoverWD(type, { lang: d.wd });
  if (kind === 'studio') return WD.discoverWD(type, { company: d.name, minLinks: 0 });
  if (kind === 'director' || kind === 'actor' || kind === 'person') {
    const q = String(key).startsWith('wd-') ? key.slice(3) : await WD.searchEntity(d.name, 'person');
    if (!q) return [];
    const items = await WD.discoverWD('movie', kind === 'director' ? { director: q } : kind === 'actor' ? { actor: q } : { person: q }, 150);
    if (kind === 'director') return items.sort((a, b) => (a.year || 0) - (b.year || 0));
    // actores y actrices: también sus series (por ejemplo, Millie Bobby Brown en Stranger Things)
    const tv = await TVM.tvmPersonShows(d.name || key).catch(() => []);
    return [...items, ...tv];
  }
  return [];
}

const slug = (k) => String(k).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
async function seed(kind, key) {
  try { const r = await fetch(`seed/${kind}/${slug(key)}.json`); if (!r.ok || !(r.headers.get('content-type') || '').includes('json')) return null; const d = await r.json(); return d.length ? d : null; } catch { return null; }
}

const peeks = new Map();
export function seedPeek(kind, key, n = 3) {
  const k = kind + ':' + key + ':' + n;
  if (!peeks.has(k)) peeks.set(k, seed(kind, key).then((d) => (d || []).filter((x) => x.poster).sort((a, b) => (b.links || 0) - (a.links || 0)).slice(0, n).map((x) => x.poster)).catch(() => []));
  return peeks.get(k);
}

/** Ficha completa normalizada */
export async function getWork(id) {
  const [src, ...rest] = id.split('-');
  if (src === 'yt' || src === 'loc') {
    // obras que solo existen como vídeo (cine hecho con IA, Library of Congress…)
    const [a, b] = await Promise.all([aiAll(), watchAll()]);
    const x = [...a, ...b].find((y) => y.id === id); if (!x) throw new Error('No encontrada');
    const w0 = x.watch[0];
    return { ...x, genres: x.ai ? ['Hecho con IA', 'Cortometraje'] : ['Cortometraje'], cast: [], directors: [], runtime: x.min || null,
      overview: x.ai ? `Cortometraje hecho con inteligencia artificial, publicado por ${w0.ch}.${w0.es ? ' En español.' : w0.subEs ? ' Con subtítulos en español.' : ' Sin subtítulos en español: puedes activar la traducción automática en el botón CC de YouTube.'}` : `Película de dominio público de la ${w0.ch}.` };
  }
  if (src === 'pt') {
    // película de Pato TV
    const { tvPelis, obraTv } = await import('./tvcine.js'); const { pelis, chs } = await tvPelis();
    const p = pelis.find((x) => x.id === rest.join('-')); if (!p) throw new Error('No encontrada');
    return obraTv(p, chs);
  }
  if (src === 'tm') {
    const [type, tid] = rest;
    const r = await TM.details(type, tid);
    return normDetails(r, type);
  }
  if (src === 'wd') {
    const q = rest.join('-');
    const w = await WD.wdDetails(q);
    return w;
  }
  if (src === 'tvm') {
    const w = await TVM.tvmDetails(rest.join('-'));
    // la sinopsis de TVMaze viene en inglés: se busca la de Wikipedia en español
    const es = await esSummaryForTvm(w.tvmId).catch(() => null);
    if (es) return { ...w, overview: es.text, overviewLang: 'es', esTitle: es.title };
    return { ...w, overviewLang: 'en' };
  }
  if (src === 'ia') {
    const iaId = rest.join('-');
    await IA.blockReady; if (IA.isBlocked(iaId)) throw new Error('Esta obra no está disponible');
    const [f] = await Promise.all([IA.iaFiles(iaId), IA.postersReady]);
    const real = IA.iaPoster(iaId) || await iaPosterLive(iaId).catch(() => null);
    const thumb = `https://archive.org/download/${iaId}/__ia_thumb.jpg`;
    return { id, src: 'ia', iaId, type: 'movie', title: f.title || iaId, year: f.year ? +f.year : null, overview: f.description, poster: real || thumb, posterBig: real ? real.replace(/\/\d+px-/, '/960px-') : thumb, free: true, iaFiles: f, runtime: parseRuntime(f.runtime), license: f.license, genres: [], cast: [], directors: [] };
  }
  throw new Error('ID desconocido');
}

function parseRuntime(r) {
  if (!r) return null; const m = String(r).match(/(\d+):(\d+)(?::(\d+))?/); if (m) return m[3] ? +m[1] * 60 + +m[2] : +m[1];
  const n = parseInt(r, 10); return isNaN(n) ? null : n;
}

function normDetails(r, type) {
  const base = TM.normTmdb(r, type);
  const credits = type === 'tv' ? (r.aggregate_credits || r.credits) : r.credits;
  const crew = credits?.crew || [];
  const P = (p) => ({ id: `tm-${p.id}`, name: p.name, photo: TM.IMG(p.profile_path, 'w185'), role: p.character || p.roles?.[0]?.character || p.job || p.jobs?.[0]?.job });
  const byJob = (...jobs) => uniq(crew.filter((c) => jobs.includes(c.job) || c.jobs?.some((j) => jobs.includes(j.job))).map(P));
  const region = getState().settings.region;
  const prov = r['watch/providers']?.results?.[region] || null;
  const cert = type === 'movie'
    ? r.release_dates?.results?.find((x) => x.iso_3166_1 === region || x.iso_3166_1 === 'US')?.release_dates?.find((x) => x.certification)?.certification
    : r.content_ratings?.results?.find((x) => x.iso_3166_1 === region || x.iso_3166_1 === 'US')?.rating;
  const vids = (r.videos?.results || []).filter((v) => v.site === 'YouTube').sort((a, b) => (b.type === 'Trailer') - (a.type === 'Trailer') || (b.official - a.official));
  return {
    ...base,
    genres: (r.genres || []).map((g) => g.name), tagline: r.tagline, status: r.status,
    runtime: r.runtime || r.episode_run_time?.[0] || null, budget: r.budget ? { amount: r.budget, unit: 'USD' } : null, boxOffice: r.revenue ? { amount: r.revenue, unit: 'USD' } : null,
    countries: (r.production_countries || []).map((c) => c.name).concat((r.origin_country || []).filter(() => !r.production_countries?.length)),
    languages: (r.spoken_languages || []).map((l) => l.name || l.english_name), lang: r.original_language,
    companies: (r.production_companies || []).map((c) => ({ id: c.id, name: c.name, logo: TM.IMG(c.logo_path, 'w154') })),
    networks: (r.networks || []).map((c) => ({ id: c.id, name: c.name, logo: TM.IMG(c.logo_path, 'w154') })),
    directors: type === 'tv' ? uniq((r.created_by || []).map(P).concat(byJob('Director').slice(0, 3))) : byJob('Director'),
    cast: (credits?.cast || []).slice(0, 40).map(P),
    writers: byJob('Screenplay', 'Writer', 'Story', 'Novel', 'Author').slice(0, 8), producers: byJob('Producer', 'Executive Producer').slice(0, 10),
    composers: byJob('Original Music Composer', 'Music').slice(0, 4), dops: byJob('Director of Photography').slice(0, 3), editors: byJob('Editor').slice(0, 3),
    videos: vids.map((v) => ({ key: v.key, name: v.name, type: v.type, lang: v.iso_639_1 })),
    providers: prov, certification: cert, keywords: (r.keywords?.keywords || r.keywords?.results || []).map((k) => k.name),
    reviewsTmdb: r.reviews?.results || [], recommendations: (r.recommendations?.results || []).map((x) => TM.normTmdb(x, type)),
    similar: (r.similar?.results || []).map((x) => TM.normTmdb(x, type)), imdbId: r.external_ids?.imdb_id || r.imdb_id, wdId: r.external_ids?.wikidata_id,
    seasons: (r.seasons || []).filter((s) => s.season_number > 0 || r.seasons.length === 1).map((s) => ({ n: s.season_number, name: s.name, episodes: s.episode_count, poster: TM.IMG(s.poster_path), year: s.air_date?.slice(0, 4), overview: s.overview })),
    numSeasons: r.number_of_seasons, numEpisodes: r.number_of_episodes, collection: r.belongs_to_collection?.name, collectionId: r.belongs_to_collection?.id,
    backdrops: (r.images?.backdrops || []).slice(0, 12).map((b) => TM.IMG(b.file_path, 'w1280')),
    homepage: r.homepage, voteCount: r.vote_count, popularity: r.popularity, lastAir: r.last_air_date, inProduction: r.in_production,
  };
}
const uniq = (arr) => { const s = new Set(); return arr.filter((x) => !s.has(x.id) && s.add(x.id)); };

/** Extras desde Wikidata para fichas TMDB: premios, puntuaciones, curiosidades */
export async function wdExtras(work) {
  try {
    let q = work.wdId;
    if (!q && work.tmdbId) q = await WD.findByTmdb(work.type, work.tmdbId);
    if (!q && work.tvmId) q = await WD.findByProp('P8600', work.tvmId);
    if (!q && work.imdbId) q = await WD.findByProp('P345', work.imdbId);
    if (!q) return null;
    const w = await WD.wdDetails(q);
    return w;
  } catch { return null; }
}

export async function getPerson(id) {
  if (id.startsWith('tm-')) {
    const p = await TM.person(id.slice(3));
    const cc = p.combined_credits || { cast: [], crew: [] };
    const all = [...cc.cast.map((c) => ({ ...c, _role: 'Reparto', _job: c.character })), ...cc.crew.map((c) => ({ ...c, _role: c.department === 'Directing' ? 'Dirección' : c.job, _job: c.job }))];
    const map = new Map();
    all.forEach((c) => {
      const it = TM.normTmdb(c);
      const prev = map.get(it.id);
      if (prev) { if (!prev.roles.includes(c._role)) prev.roles.push(c._role); return; }
      map.set(it.id, { ...it, roles: [c._role], job: c._job, character: c.character });
    });
    const works = [...map.values()].map((w) => ({ ...w, job: w.roles.join(' · ') + (w.character ? ` — ${w.character}` : '') }));
    return {
      id, tmdbId: p.id, name: p.name, photo: TM.IMG(p.profile_path, 'h632'), bio: p.biography, birth: p.birthday, death: p.deathday,
      birthplace: p.place_of_birth, dept: p.known_for_department, aka: p.also_known_as, imdbId: p.external_ids?.imdb_id, wdId: p.external_ids?.wikidata_id,
      works, photos: (p.images?.profiles || []).slice(0, 10).map((x) => TM.IMG(x.file_path, 'w300')),
    };
  }
  if (id.startsWith('wd-')) return WD.wdPerson(id.slice(3));
  if (id.startsWith('n-')) {
    const name = decodeURIComponent(id.slice(2));
    if (TM.hasTmdb()) { const t = await TM.findPersonId(name); if (t) return getPerson('tm-' + t); }
    const q = await WD.searchEntity(name, 'person'); if (q) return WD.wdPerson(q);
  }
  throw new Error('Persona no encontrada');
}

export async function search(q) {
  if (TM.hasTmdb()) {
    const r = await TM.search(q);
    return r.filter((x) => x.media_type !== 'person' || x.profile_path).map((x) => x.media_type === 'person'
      ? { kind: 'person', id: `tm-${x.id}`, name: x.name, photo: TM.IMG(x.profile_path, 'w185'), dept: x.known_for_department }
      : { kind: 'work', ...TM.normTmdb(x) });
  }
  const [wd, tv] = await Promise.all([WD.wdSearch(q).catch(() => []), TVM.tvmSearch(q).catch(() => [])]);
  const works = wd.filter((x) => x.kind !== 'person' && x.type === 'movie' && x.poster);
  // Orden: lo que coincide exacto con lo buscado y es más conocido, primero
  const norm = (t) => String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/^(the|el|la|los|las|le|les)\s+/, '').replace(/[^a-z0-9]+/g, ' ').trim();
  const nq = norm(q);
  const rank = (x) => (norm(x.title) === nq || norm(x.originalTitle) === nq ? 1000 : norm(x.title).startsWith(nq) ? 300 : 0) + Math.min(400, (x.links || 0) * 4 + (x.votes || 0) * 3);
  const all = [...works, ...tv.slice(0, 14).map((x) => ({ kind: 'work', ...x }))].sort((a, b) => rank(b) - rank(a));
  return [...wd.filter((x) => x.kind === 'person'), ...all];
}

/** Temporadas de una serie (TMDB, TVMaze o, para fichas de Wikidata, buscando en TVMaze) */
export async function seasonsFor(work) {
  if (work.type !== 'tv') return [];
  if (work.seasons?.length && (work.src === 'tmdb' || work.src === 'tvm')) return work.seasons;
  const id = await tvmIdFor(work); if (!id) return [];
  return (await TVM.tvmDetails(id)).seasons;
}
async function tvmIdFor(work) {
  if (work.src === 'tvm') return work.tvmId;
  return (await TVM.tvmByImdb(work.imdbId).catch(() => null)) || TVM.tvmByName(work.originalTitle || work.title, work.year).catch(() => null);
}
export async function seasonEpisodes(work, n) {
  if (work.src !== 'tmdb') { const id = await tvmIdFor(work); return id ? TVM.tvmEpisodes(id, n) : []; }
  const s = await TM.season(work.tmdbId, n);
  return (s.episodes || []).map((e) => ({ n: e.episode_number, title: e.name, overview: e.overview, still: TM.IMG(e.still_path, 'w300'), date: e.air_date, runtime: e.runtime, rating: e.vote_average }));
}

/** Recomendador: filtros simples → candidatos */
export async function recommend(f) {
  const type = f.type || 'movie';
  if (TM.hasTmdb()) {
    const dk = type === 'tv' ? 'first_air_date' : 'primary_release_date';
    const p = { sort_by: f.hidden ? 'vote_average.desc' : 'popularity.desc', 'vote_count.gte': f.hidden ? '150' : '400', 'vote_count.lte': f.hidden ? '3000' : '', include_adult: 'false' };
    if (!f.hidden) delete p['vote_count.lte'];
    if (f.genres?.length) p.with_genres = f.genres.join(f.genresAny ? '|' : ',');
    if (f.from) p[`${dk}.gte`] = `${f.from}-01-01`;
    if (f.to) p[`${dk}.lte`] = `${f.to}-12-31`;
    if (f.maxRuntime) p['with_runtime.lte'] = String(f.maxRuntime);
    if (f.minRuntime) p['with_runtime.gte'] = String(f.minRuntime);
    if (f.lang) p.with_original_language = f.lang;
    if (f.minRating) p['vote_average.gte'] = String(f.minRating);
    if (f.providers?.length) { p.with_watch_providers = f.providers.join('|'); p.watch_region = getState().settings.region; }
    const first = await TM.tmdb(`/discover/${type}`, { ...p, page: '1' }, 6);
    const pages = Math.min(first.total_pages || 1, 25);
    const page = f.random ? 1 + Math.floor(Math.random() * pages) : 1;
    const d = page === 1 ? first : await TM.tmdb(`/discover/${type}`, { ...p, page: String(page) }, 6);
    return d.results.map((x) => TM.normTmdb(x, type));
  }
  if (type === 'tv') {
    // series sin TMDB: catálogo de TVMaze filtrado
    const MAP = { comedy: 'Comedia', action: 'Acción', adventure: 'Aventura', horror: 'Terror', drama: 'Drama', romance: 'Romance', scifi: 'Ciencia ficción', fantasy: 'Fantasía', thriller: 'Suspense', crime: 'Crimen', animation: 'Anime', family: 'Familiar', mystery: 'Misterio', war: 'Bélica', history: 'Histórica', western: 'Western', musical: 'Música', documentary: 'Documental' };
    const want = (f.genreKeys || []).map((k) => MAP[k]).filter(Boolean);
    let pool = await TVM.tvmPool();
    pool = pool.filter((x) => (!want.length || x.genres.some((g) => want.includes(g))) && (!f.lang || x.lang === f.lang) && (!f.from || (x.year && x.year >= f.from)) && (!f.to || (x.year && x.year <= f.to)) && (x.rating || 0) >= (f.hidden ? 7.4 : 6.8));
    pool.sort((a, b) => (f.hidden ? (b.rating || 0) - (a.rating || 0) : (b.votes || 0) - (a.votes || 0)));
    return pool.slice(0, 40);
  }
  const g = f.genreKeys?.map((k) => GENRES.find((x) => x.key === k)?.wd).filter(Boolean);
  const lang = f.lang ? LANGUAGES.find((l) => l.key === f.lang)?.wd : null;
  return WD.discoverWD(type, { from: f.from, to: f.to, genre: g?.[0], lang, random: !!f.random, minLinks: f.hidden ? 5 : 20 }, 60);
}

/** Saga: el resto de películas de la colección, en orden */
export async function saga(work) {
  if (work.src === 'tmdb' && work.collectionId) {
    const c = await TM.tmdb(`/collection/${work.collectionId}`, {}, 24 * 7);
    return { name: c.name, items: c.parts.map((p) => TM.normTmdb(p, 'movie')).filter((x) => x.poster).sort((a, b) => (a.date || '9').localeCompare(b.date || '9')) };
  }
  const q = work.wdId;
  if (!q) return null;
  // una película puede estar en varias «series» (Toy Story y también «películas de Pixar»): la saga es la más chica
  const cand = await WD.sparql(`SELECT ?s (COUNT(DISTINCT ?f) AS ?n) WHERE { wd:${q} wdt:P179 ?s . ?f wdt:P179 ?s . } GROUP BY ?s`, 24 * 7).catch(() => []);
  const best = (cand || []).map((r) => ({ s: WD.qid(r.s), n: +r.n })).filter((r) => r.n >= 2 && r.n <= 40).sort((a, b) => a.n - b.n)[0];
  if (!best) return null;
  const rows = await WD.sparql(`SELECT ?sLabel ?logo ?f ?fLabel ?ord ?date ?art ?cls WHERE {
    BIND(wd:${best.s} AS ?s) OPTIONAL { ?s wdt:P154 ?logo }
    ?f p:P179 ?st . ?st ps:P179 ?s . OPTIONAL { ?st pq:P1545 ?ord }
    OPTIONAL { ?f wdt:P577 ?date } OPTIONAL { ?art schema:about ?f ; schema:isPartOf <https://en.wikipedia.org/> }
    SERVICE wikibase:label { bd:serviceParam wikibase:language "es,mul,en". } } LIMIT 200`, 24 * 7).catch(() => []);
  if (rows.length < 2) return null;
  const seen = new Set(); const items = [];
  rows.forEach((r) => { const id = WD.qid(r.f); if (seen.has(id) || /^Q\d+$/.test(r.fLabel)) return; seen.add(id); items.push({ id: `wd-${id}`, src: 'wd', wdId: id, type: 'movie', title: r.fLabel, year: r.date ? +r.date.slice(0, 4) : null, ord: r.ord ? parseFloat(r.ord) : null, enTitle: r.art ? decodeURIComponent(r.art.split('/wiki/')[1]).replace(/_/g, ' ') : null }); });
  await WD.attachPosters(items); await WD.fillPosters(items);
  items.sort((a, b) => (a.ord ?? 999) - (b.ord ?? 999) || (a.year || 9999) - (b.year || 9999));
  const lg = rows.find((r) => r.logo)?.logo;
  return { name: rows[0].sLabel, logo: lg ? WD.commonsFile(decodeURIComponent(lg.split('FilePath/')[1] || ''), 900) : null, items: items.filter((x) => x.poster) };
}


export async function freeMatches(work) {
  if (work.src === 'ia') return [];
  const titles = [work.originalTitle, work.title].filter(Boolean);
  const out = [];
  for (const t of [...new Set(titles)]) { (await IA.iaFind(t, work.year).catch(() => [])).forEach((x) => out.find((o) => o.id === x.id) || out.push(x)); if (out.length) break; }
  return (await onlySpanish(out)).slice(0, 5);
}

export { IA, TM, WD, COUNTRIES, AWARDS };

/** Resumen en español de una serie de TVMaze (Wikidata P8600 → artículo de Wikipedia en español) */
async function esSummaryForTvm(tvmId) {
  if (!tvmId) return null;
  const rows = await WD.sparql(`SELECT ?es WHERE { ?f wdt:P8600 "${String(tvmId).replace(/\D/g, '')}" . ?es schema:about ?f ; schema:isPartOf <https://es.wikipedia.org/> } LIMIT 1`, 24 * 30);
  const url = rows?.[0]?.es; if (!url) return null;
  const title = decodeURIComponent(url.split('/wiki/')[1]);
  const r = await fetch(`https://es.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title)}`); if (!r.ok) return null;
  const j = await r.json(); return j.extract ? { text: j.extract, title: j.title } : null;
}

let _esIdx;
/** Cine libre: solo lo que se ve en español (hablado en español o con subtítulos en español) */
export async function onlySpanish(l) {
  const es = await spanishIndex();
  return l.map((x) => (es.has(x.iaId) || x.lang === 'es' ? { ...x, es: true } : x)).filter((x) => x.es);
}
export function spanishIndex() { return (_esIdx ||= fetch('seed/subs/index.json').then((r) => (r.ok ? r.json() : [])).then((l) => new Set(l)).catch(() => new Set())); }

/** En qué plataformas está (Netflix, Disney+, Prime…) en tu país: necesita la clave gratis de TMDB */
export async function providersFor(w) {
  if (w.providers || !TM.hasTmdb()) return w.providers || null;
  const type = w.type === 'tv' ? 'tv' : 'movie';
  let id = w.tmdbId;
  if (!id && w.imdbId) { const f = await TM.tmdb(`/find/${w.imdbId}`, { external_source: 'imdb_id' }, 24 * 30).catch(() => null); id = (type === 'tv' ? f?.tv_results : f?.movie_results)?.[0]?.id; }
  if (!id) return null;
  const r = await TM.tmdb(`/${type}/${id}/watch/providers`, {}, 24).catch(() => null);
  return r?.results?.[(getState().settings.region || 'ES').toUpperCase()] || null;
}

/** Cartel real de una película del Archive buscado en el momento (Wikidata P724 → Wikipedia) */
async function iaPosterLive(iaId) {
  const rows = await WD.sparql(`SELECT ?art WHERE { ?f wdt:P724 ${JSON.stringify(iaId)} . ?art schema:about ?f ; schema:isPartOf <https://en.wikipedia.org/> } LIMIT 1`, 24 * 30);
  const url = rows?.[0]?.art; if (!url) return null;
  const r = await fetch(`https://en.wikipedia.org/api/rest_v1/page/summary/${url.split('/wiki/')[1]}`); if (!r.ok) return null;
  const j = await r.json(); const o = j.originalimage, t = j.thumbnail;
  return o && t && o.height > o.width * 1.15 ? t.source : null;
}

/** Títulos de los artículos de Wikipedia (español e inglés) de cualquier obra */
export async function wikiTitles(w, x) {
  const es = w.esWiki || x?.esWiki || w.esTitle, en = w.enWiki || x?.enWiki;
  if (es || en) return { esWiki: es || null, enWiki: en || null };
  const prop = w.src === 'tvm' ? ['P8600', String(w.tvmId)] : w.src === 'ia' ? ['P724', w.iaId] : w.imdbId ? ['P345', w.imdbId] : w.tmdbId ? [w.type === 'tv' ? 'P4983' : 'P4947', String(w.tmdbId)] : null;
  if (!prop) return {};
  const rows = await WD.sparql(`SELECT ?es ?en WHERE { ?f wdt:${prop[0]} ${JSON.stringify(prop[1])} . OPTIONAL { ?es schema:about ?f ; schema:isPartOf <https://es.wikipedia.org/> } OPTIONAL { ?en schema:about ?f ; schema:isPartOf <https://en.wikipedia.org/> } } LIMIT 1`, 24 * 30).catch(() => []);
  const t = (u) => (u ? decodeURIComponent(u.split('/wiki/')[1]).replace(/_/g, ' ') : null);
  return { esWiki: t(rows?.[0]?.es), enWiki: t(rows?.[0]?.en) };
}

// Enlaces directos a la película o serie DENTRO de cada plataforma (identificadores de Wikidata)
const DEEP = {
  P1874: ['netflix', (v) => `https://www.netflix.com/title/${v}`],
  P14440: ['prime', (v) => `https://www.primevideo.com/detail/${v}`],
  P8055: ['prime', (v) => `https://www.primevideo.com/detail/${v}`],
  P7595: ['disney', (v) => `https://www.disneyplus.com/movies/wd/${v}`],
  P7596: ['disney', (v) => `https://www.disneyplus.com/series/wp/${v}`],
  P8298: ['max', (v) => `https://play.max.com/${v}`],
  P9586: ['apple', (v) => `https://tv.apple.com/movie/${v}`],
  P9751: ['apple', (v) => `https://tv.apple.com/show/${v}`],
  P6466: ['hulu', (v) => `https://www.hulu.com/movie/${v}`],
  P6467: ['hulu', (v) => `https://www.hulu.com/series/${v}`],
  P7299: ['mubi', (v) => `https://mubi.com/films/${v}`],
  P11330: ['crunchyroll', (v) => `https://www.crunchyroll.com/series/${v}`],
  P13147: ['paramount', (v) => `https://www.paramountplus.com/shows/video/${v}/`],
  P11815: ['peacock', (v) => `https://www.peacocktv.com/stream-${v}`],
  P7760: ['tubi', (v) => `https://tubitv.com/movies/${v}`],
  P7761: ['tubi', (v) => `https://tubitv.com/series/${v}`],
  P11460: ['plex', (v) => `https://app.plex.tv/desktop/#!/provider/tv.plex.provider.metadata/details?key=/library/metadata/${v}`],
};
// Pluto TV a pedido (gratis y legal): índice título → página de la película o serie (scripts/pluto-vod.mjs)
let _pluto = null;
const plutoNorm = (t) => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\(.*?\)/g, '').replace(/[^a-z0-9ñ]+/g, ' ').trim();
export async function enPluto(w) {
  _pluto = _pluto || fetch('seed/pluto-vod.json').then((r) => (r.ok ? r.json() : {})).catch(() => ({}));
  const ix = await _pluto, tipo = w.type === 'tv' ? 'series' : 'movies';
  for (const t of [w.title, w.originalTitle]) {
    const m = ix[plutoNorm(t)]; if (!m || m[0] !== tipo) continue;
    if (m[2] && w.year && Math.abs(m[2] - w.year) > 1) continue; // otra película con el mismo nombre
    return tipo === 'series' ? `https://pluto.tv/latam/on-demand/series/${m[1]}/details` : `https://pluto.tv/latam/on-demand/movies/${m[1]}`;
  }
  return null;
}
/** Abre Pluto TV en su propia ventana, como los canales de Pato TV */
export const abrirPluto = (e, url) => { e?.preventDefault(); window.open(url, 'pluto', 'popup,width=1280,height=760'); };
/** { netflix: url, disney: url, … } para esta obra */
export async function deepLinks(w) {
  const pl = await enPluto(w).catch(() => null); const r = await deepLinksWD(w); return pl ? { ...r, pluto: pl } : r;
}
async function deepLinksWD(w) {
  const key = w.wdId ? `wd:${w.wdId}` : null;
  const find = key ? '' : w.imdbId ? `?f wdt:P345 ${JSON.stringify(w.imdbId)} .` : w.src === 'tvm' && w.tvmId ? `?f wdt:P8600 ${JSON.stringify(String(w.tvmId))} .` : w.tmdbId ? `?f wdt:${w.type === 'tv' ? 'P4983' : 'P4947'} ${JSON.stringify(String(w.tmdbId))} .` : null;
  if (!key && !find) return {};
  const props = Object.keys(DEEP);
  const q = `SELECT ?p ?v WHERE { ${key ? `BIND(${key} AS ?f)` : find} VALUES ?p { ${props.map((x) => 'wdt:' + x).join(' ')} } ?f ?p ?v } LIMIT 40`;
  const rows = await WD.sparql(q, 24 * 14).catch(() => []);
  const out = {};
  for (const r of rows || []) { const pid = String(r.p).split('/').pop(); const d = DEEP[pid]; if (d && !out[d[0]]) out[d[0]] = d[1](r.v); }
  return out;
}

/** Completa una sala década a década para que las estanterías queden llenas (40 por década):
 *  busca más obras de ese género / país / idioma / productora en TMDB (si hay clave) o en Wikidata. */
export async function fillDecades(kind, key, have) {
  if (!['genre', 'country', 'language', 'studio'].includes(kind)) return [];
  const d = findRoom(kind, key).def;
  const now = new Date().getFullYear(); const per = new Map();
  for (const it of have) if (it.type !== 'tv' && it.year) { const k = Math.floor(it.year / 10) * 10; per.set(k, (per.get(k) || 0) + 1); }
  const decades = []; for (let y = 1920; y <= now; y += 10) if ((per.get(y) || 0) < 40) decades.push(y);
  const tm = TM.hasTmdb(); let company = null;
  if (tm && kind === 'studio') company = await TM.findCompanyId(d.name).catch(() => null);
  const one = async (y) => {
    const to = Math.min(y + 9, now);
    if (tm) {
      const p = { sort_by: 'vote_count.desc', 'primary_release_date.gte': `${y}-01-01`, 'primary_release_date.lte': `${to}-12-31`, 'vote_count.gte': y < 1950 ? '3' : '10' };
      if (kind === 'genre') { if (d.tmdb) p.with_genres = String(d.tmdb); Object.assign(p, d.extra || {}); p['primary_release_date.gte'] = `${y}-01-01`; }
      if (kind === 'country') p.with_origin_country = d.key; if (kind === 'language') p.with_original_language = d.key;
      if (kind === 'studio') { if (!company) return []; p.with_companies = String(company); }
      return TM.discover('movie', p, 3).catch(() => []);
    }
    const f = { from: y, to, minLinks: y < 1950 ? 2 : 4 };
    if (kind === 'genre') f.genre = d.wd; if (kind === 'country') f.country = d.wd; if (kind === 'language') f.lang = d.wd; if (kind === 'studio') { f.company = d.name; f.minLinks = 0; }
    return WD.discoverWD('movie', f, 70).catch(() => []);
  };
  const out = [];
  for (let i = 0; i < decades.length; i += 3) (await Promise.all(decades.slice(i, i + 3).map(one))).forEach((l) => out.push(...l));
  // fuera repetidas (la misma obra puede venir de TMDB y de Wikidata) y sin cartel
  const norm = (t) => String(t || '').toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g, '');
  const seen = new Set(have.flatMap((x) => [x.id, x.tmdbId && 'tm' + x.tmdbId, norm(x.title) + x.year].filter(Boolean)));
  return out.filter((x) => x.poster && !/\.svg(\?|$)/i.test(x.poster)).filter((x) => { const k = [x.id, x.tmdbId && 'tm' + x.tmdbId, norm(x.title) + x.year].filter(Boolean); if (k.some((z) => seen.has(z))) return false; k.forEach((z) => seen.add(z)); return true; })
    .map((x) => (x.poster.includes('Special:FilePath') ? { ...x, poster: directCommons(x.poster) } : x));
}

/** Series del mismo género / país / idioma (solo con TMDB) */
export async function roomSeries(kind, key) {
  if (!TM.hasTmdb() || !['genre', 'country', 'language', 'studio'].includes(kind)) return [];
  return loadRoom(kind, key, 'tv').catch(() => []);
}

/** Cartel vertical original cuando la imagen que hay es apaisada o cuadrada (un fotograma, un cartel
 *  británico «quad», un logo…): TMDB (si hay clave) → cartel de Wikidata (P3383) → Wikipedia en español. */
const _bp = new Map();
export function betterPoster(it) {
  if (!it) return Promise.resolve(null);
  const k = it.id; if (_bp.has(k)) return _bp.get(k);
  const p = (async () => {
    const type = it.type === 'tv' ? 'tv' : 'movie';
    if (TM.hasTmdb() && it.tmdbId) {
      const d = await TM.tmdb(`/${type}/${it.tmdbId}`, {}, 24 * 14).catch(() => null);
      if (d?.poster_path) return TM.IMG(d.poster_path, 'w342');
    }
    if (it.wdId) {
      const rows = await WD.sparql(`SELECT ?img WHERE { wd:${it.wdId} wdt:P3383 ?img } LIMIT 1`, 24 * 30).catch(() => []);
      if (rows[0]?.img) return directCommons(rows[0].img.replace(/^http:/, 'https:') + '?width=500');
    }
    // cartel principal de la Wikipedia en otros idiomas (cada edición suele usar el cartel de su país)
    const pageImg = async (lang, title) => {
      const u = `https://${lang}.wikipedia.org/w/api.php?action=query&format=json&origin=*&formatversion=2&prop=pageimages&piprop=thumbnail|original&pithumbsize=500&pilicense=any&redirects=1&titles=${encodeURIComponent(title)}`;
      const d = await fetch(u).then((r) => r.json()).catch(() => null); const pg = d?.query?.pages?.[0];
      const o = pg?.original, th = pg?.thumbnail;
      return th?.source && (o?.height || th.height) > (o?.width || th.width) * 1.15 ? th.source : null;
    };
    if (it.esTitle) { const r = await pageImg('es', it.esTitle); if (r) return r; }
    if (it.wdId) {
      const langs = ['fr', 'it', 'de', 'pt', 'nl', 'pl', 'ja', 'ru'];
      const rows = await WD.sparql(`SELECT ?art WHERE { ?art schema:about wd:${it.wdId} ; schema:isPartOf ?w . VALUES ?w { ${langs.map((l) => `<https://${l}.wikipedia.org/>`).join(' ')} } }`, 24 * 30).catch(() => []);
      const by = Object.fromEntries(rows.map((r) => [r.art.split('//')[1].split('.')[0], decodeURIComponent(r.art.split('/wiki/')[1]).replace(/_/g, ' ')]));
      for (const l of langs) if (by[l]) { const r = await pageImg(l, by[l]); if (r) return r; }
    }
    return null;
  })().catch(() => null);
  _bp.set(k, p); return p;
}

/** Obras que se ven dentro de la app desde otras fuentes legales: canales oficiales de YouTube,
 *  Wikimedia Commons, Vimeo, NFB, Dailymotion y Library of Congress (seed/youtube.json + seed/watch.json) */
let _yt, _wa;
let _play;
/** Ids de todo lo que se puede ver dentro de la app (YouTube oficial, Commons, NFB, Vimeo, IA…) */
export function playableIds() {
  return (_play ||= Promise.all([ytAll(), watchAll(), aiAll(), spanishIndex()]).then(([a, b, c, es]) => { const s = new Set(); [a, b, c].flat().forEach((x) => { s.add(x.id); if (x.wdId) s.add('wd-' + x.wdId); }); es.forEach((i) => s.add('ia:' + i)); return s; }).catch(() => new Set()));
}
export function ytAll() { return (_yt ||= fetch('seed/youtube.json').then((r) => (r.ok ? r.json() : [])).catch(() => [])); }
export function aiAll() { return (_ai ||= fetch('seed/ai.json').then((r) => (r.ok ? r.json() : [])).catch(() => [])); }
let _ai;
export function watchAll() { return (_wa ||= fetch('seed/watch.json').then((r) => (r.ok ? r.json() : [])).catch(() => [])); }
const nT = (t) => String(t || '').toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g, '');
const same = (w, x) => (w.id && x.id === w.id) || (w.wdId && x.wdId === w.wdId) || (w.tmdbId && x.tmdbId === w.tmdbId) || (w.year && x.year === w.year && [w.title, w.originalTitle, w.enTitle].some((t) => t && (nT(t) === nT(x.title) || nT(t) === nT(x.enTitle))));
/** { pd: fuente de archivo (nuestro reproductor), embed: reproductor incrustado } */
export async function watchFor(w) {
  if (!w || w.type === 'tv') return null;
  if (w.watch) return { pd: w.watch.find((x) => x.kind === 'commons' || x.kind === 'loc') || null, embed: w.watch.find((x) => ['yt', 'vimeo', 'nfb', 'dm'].includes(x.kind)) || null };
  const [yt, wa0, ai] = await Promise.all([ytAll(), watchAll(), aiAll()]);
  const wa = [...wa0, ...ai];
  const h = wa.find((x) => same(w, x)); const y = yt.find((x) => same(w, x));
  const list = [...(h?.watch || []), ...(y?.yt || []).map((v) => ({ kind: 'yt', id: v.id, ch: v.ch, es: v.es, subEs: v.subEs }))];
  // en español primero
  list.sort((a, b) => (b.es ? 1 : 0) - (a.es ? 1 : 0));
  const pd = list.find((x) => x.kind === 'commons' || x.kind === 'loc') || null;
  let embed = list.find((x) => ['yt', 'vimeo', 'nfb', 'dm'].includes(x.kind)) || null;
  // si no hay otra, la de Pato TV (misma película, en español)
  if (!embed && !pd) embed = await import('./tvcine.js').then((m) => m.tvParaObra(w)).catch(() => null);
  return pd || embed ? { pd, embed } : null;
}
export const ytFor = async (w) => (await watchFor(w))?.embed || null;
/** URL del reproductor incrustado, pidiendo español y subtítulos en español cuando se puede */
export function embedUrl(e) {
  if (e.kind === 'yt') return `https://www.youtube-nocookie.com/embed/${e.id}?autoplay=1&rel=0&modestbranding=1&playsinline=1&iv_load_policy=3&hl=es&cc_lang_pref=es&cc_load_policy=1`;
  if (e.kind === 'vimeo') return `https://player.vimeo.com/video/${e.id}?autoplay=1&dnt=1&texttrack=es`;
  if (e.kind === 'nfb') return `https://www.nfb.ca/film/${e.id}/embed/player/?player_mode=&embed_mode=0&context_type=film`;
  if (e.kind === 'dm') return `https://www.dailymotion.com/embed/video/${e.id}?autoplay=1&subtitles-default=es&ui-start-screen-info=0`;
  return null;
}
export const EMBED_NAME = { yt: 'YouTube', vimeo: 'Vimeo', nfb: 'NFB', dm: 'Dailymotion' };

/** Películas libres (dominio público) de una persona en el Internet Archive, por título, tema o autor */
export async function iaByPerson(name) {
  if (!name) return [];
  const n = String(name).replace(/["()]/g, '');
  const l = await IA.iaList({ collection: 'feature_films OR silent_films OR comedy_films OR short_films OR classic_cartoons', q: `title:("${n}") OR subject:("${n}") OR creator:("${n}")`, rows: 200 });
  const clean = (t) => String(t || '').replace(/\s*[\[(].*?[\])]\s*/g, ' ').replace(/\s+/g, ' ').trim();
  // la misma película subida varias veces: queda la más vista (la lista ya viene ordenada por descargas)
  const nt = (t) => String(t || '').toLowerCase().normalize('NFD').replace(/^(the|a|an|el|la) /, '').replace(/[^a-z0-9]/g, '');
  const seen = new Set();
  return l.map((x) => ({ ...x, title: clean(x.title) || x.title })).filter((x) => { const k = nt(x.title); if (seen.has(k)) return false; seen.add(k); return true; });
}

/** Sin obras repetidas: mismo título (o título original) y año igual o pegado (1926 / 1927 = la misma).
 *  Se queda la primera, pero si la repetida se puede ver gratis, hereda esa copia. */
export function dedupeWorks(list) {
  const nt = (t) => String(t || '').toLowerCase().normalize('NFD').replace(/\s*[\[(].*?[\])]\s*/g, ' ').replace(/^(the|a|an|el|la|los|las) /, '').replace(/[^a-z0-9]/g, '');
  const keep = []; const idx = new Map();
  for (const x of list) {
    const keys = [...new Set([nt(x.title), nt(x.enTitle), nt(x.esTitle)].filter(Boolean))];
    let hit = null;
    for (const k of keys) { for (const h of idx.get(k) || []) { if (!x.year || !h.year || Math.abs(x.year - h.year) <= 1 || x.type !== h.type) { if (x.type === h.type) { hit = h; break; } } } if (hit) break; }
    if (hit) { if (!hit.free && x.free) { hit.free = true; hit.iaId ||= x.iaId; } continue; }
    keep.push(x); keys.forEach((k) => { if (!idx.has(k)) idx.set(k, []); idx.get(k).push(x); });
  }
  return keep;
}

// ——— Sagas: las películas de una misma saga van juntas y en orden (1, 2, 3…), donde aparece la primera ———
let _sagas;
export function sagaMap() { return (_sagas ||= fetch('seed/sagas.json').then((r) => (r.ok ? r.json() : { m: {}, n: {} })).catch(() => ({ m: {}, n: {} }))); }
export function groupSagas(list, map) {
  if (!map?.m || !list?.length) return list;
  const key = (x) => (x.wdId ? map.m[x.wdId] : null);
  const bySaga = new Map();
  list.forEach((x) => { const k = key(x); if (k) { if (!bySaga.has(k[0])) bySaga.set(k[0], []); bySaga.get(k[0]).push(x); } });
  for (const l of bySaga.values()) l.sort((a, b) => { const A = key(a), B = key(b); return (A[1] ?? 999) - (B[1] ?? 999) || (A[2] || a.year || 9999) - (B[2] || b.year || 9999); });
  const out = []; const done = new Set();
  for (const x of list) {
    const k = key(x);
    if (!k || (bySaga.get(k[0]) || []).length < 2) { out.push(x); continue; }
    if (done.has(k[0])) continue; done.add(k[0]);
    bySaga.get(k[0]).forEach((y) => out.push({ ...y, saga: map.n[k[0]] || null, sagaN: key(y)[1] }));
  }
  return out;
}

// ——— Puntajes de todas las fuentes que guarda Wikidata (IMDb, Metacritic, Rotten Tomatoes, Letterboxd, AllMovie, Roger Ebert),
// pedidos de a tandas y guardados ———
export const SCORE_SRC = { Q37312: 'IMDb', Q150248: 'Metacritic', Q105584: 'Rotten Tomatoes', Q18709181: 'Letterboxd', Q477809: 'AllMovie', Q212173: 'Roger Ebert' };
const _sc = new Map(); let _pend = new Map(); let _tm = null;
export const SCORE_SHORT = { IMDb: 'IMDb', Metacritic: 'MC', 'Rotten Tomatoes': 'RT', Letterboxd: 'LB', TMDB: 'TMDB', TVMaze: 'TVM', AllMovie: 'AM', 'Roger Ebert': 'Ebert' };
const _frac = (s) => { const m = String(s).replace(',', '.').match(/([\d.]+)\s*(?:\/\s*([\d.]+)|(%))/); if (!m) return null; const v = (+m[1] / (m[2] ? +m[2] : 100)) * 100; return v > 0 && v <= 100 ? v : null; };
/** Texto del puntaje tal como lo muestra cada sitio */
export const scoreText = (src, v) => (src === 'IMDb' ? (v / 10).toFixed(1).replace('.', ',') : src === 'Rotten Tomatoes' ? `${Math.round(v)}%` : src === 'Metacritic' ? String(Math.round(v)) : src === 'Letterboxd' || src === 'AllMovie' ? ((v / 100) * 5).toFixed(1).replace('.', ',') : src === 'Roger Ebert' ? ((v / 100) * 4).toFixed(1).replace('.', ',') : src === 'TMDB' || src === 'TVMaze' ? (v / 10).toFixed(1).replace('.', ',') : String(Math.round(v)));
async function _flush() {
  const batch = _pend; _pend = new Map(); _tm = null;
  const ids = [...batch.keys()];
  for (let i = 0; i < ids.length; i += 150) {
    const part = ids.slice(i, i + 150);
    const rows = await WD.sparql(`SELECT ?f ?src ?val WHERE { VALUES ?f { ${part.map((x) => 'wd:' + x).join(' ')} } ?f p:P444 ?st . ?st ps:P444 ?val ; pq:P447 ?src . VALUES ?src { ${Object.keys(SCORE_SRC).map((x) => 'wd:' + x).join(' ')} } }`, 24 * 30).catch(() => []);
    const acc = {};
    for (const r of rows) { const id = WD.qid(r.f), src = SCORE_SRC[WD.qid(r.src)], v = _frac(r.val); if (v == null || !src) continue; const a = (acc[id] ||= {}); a[src] = Math.max(a[src] || 0, v); }
    for (const id of part) { const res = acc[id] ? scoreSummary(acc[id]) : null; _sc.set(id, res); batch.get(id).forEach((f) => f(res)); }
  }
}
/** { all: [{src, v (0–100), txt}], pts (0–10, promedio de las notas de verdad), rt (% de Rotten Tomatoes si no hay otra), tags, raw } */
export function scoreSummary(m) {
  const order = ['IMDb', 'Metacritic', 'Letterboxd', 'TMDB', 'TVMaze', 'AllMovie', 'Roger Ebert', 'Rotten Tomatoes'];
  const all = order.filter((k) => m[k] != null).map((k) => ({ src: k, v: m[k], txt: scoreText(k, m[k]) }));
  if (!all.length) return null;
  const real = all.filter((x) => x.src !== 'Rotten Tomatoes');
  const pts = real.length ? Math.round(real.reduce((a, b) => a + b.v, 0) / real.length) / 10 : null;
  return { all, raw: m, pts, rt: pts == null ? m['Rotten Tomatoes'] : null, tags: (real.length ? real : all).map((x) => x.src), label: pts != null ? `promedio de ${real.length} ${real.length === 1 ? 'sitio' : 'sitios'}` : 'según la crítica' };
}
/** Puntajes de una obra de Wikidata (o null si nadie la puntuó) */
export function wdScore(id) {
  if (!id) return Promise.resolve(null);
  if (_sc.has(id)) return Promise.resolve(_sc.get(id));
  return new Promise((ok) => { if (!_pend.has(id)) _pend.set(id, []); _pend.get(id).push(ok); _tm ||= setTimeout(_flush, 80); });
}
/** Lo que ya trae la obra (TMDB, o Metacritic/RT de las listas) */
export function ownScores(x) {
  const m = {};
  if (x.metacritic != null) m.Metacritic = x.metacritic;
  if (x.rotten != null) m['Rotten Tomatoes'] = x.rotten;
  if (x.rating && String(x.id).startsWith('tm-')) m.TMDB = x.rating * 10;
  else if (x.rating && String(x.id).startsWith('tvm-')) m.TVMaze = x.rating * 10;
  return Object.keys(m).length ? m : null;
}

/** Todos los puntajes de una obra: los que trae + los de Wikidata */
export async function itemScores(x) {
  const own = ownScores(x) || {};
  const wd = x.wdId ? await wdScore(x.wdId) : null;
  const m = { ...(wd?.raw || {}), ...own };
  if (!Object.keys(m).length && x.rating) m.TMDB = x.rating * 10;
  return scoreSummary(m);
}
