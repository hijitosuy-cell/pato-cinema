// Cliente TMDB (opcional: requiere una API key gratuita de themoviedb.org)
import { cached, getJSON } from './cache.js';
import { getState } from './store.js';

const API = 'https://api.themoviedb.org/3';
export const IMG = (p, size = 'w342') => (p ? `https://image.tmdb.org/t/p/${size}${p}` : null);
// La clave puede venir de Ajustes (de cada persona) o venir ya dentro de la app (VITE_TMDB_KEY, para todos)
const APP_KEY = (import.meta.env.VITE_TMDB_KEY || '').trim();
export const tmdbKeyNow = () => (getState().settings.tmdbKey || '').trim() || APP_KEY;
export const hasTmdb = () => !!tmdbKeyNow();

export const GENRES = {
  28: 'Acción', 12: 'Aventura', 16: 'Animación', 35: 'Comedia', 80: 'Crimen', 99: 'Documental', 18: 'Drama',
  10751: 'Familia', 14: 'Fantasía', 36: 'Historia', 27: 'Terror', 10402: 'Música', 9648: 'Misterio',
  10749: 'Romance', 878: 'Ciencia ficción', 10770: 'Película de TV', 53: 'Suspense', 10752: 'Bélica', 37: 'Western',
  10759: 'Acción y aventura', 10762: 'Infantil', 10763: 'Noticias', 10764: 'Reality', 10765: 'Sci-Fi y fantasía',
  10766: 'Telenovela', 10767: 'Talk show', 10768: 'Guerra y política',
};

export async function tmdb(path, params = {}, ttl = 24) {
  const { lang } = getState().settings;
  const key = tmdbKeyNow();
  const q = new URLSearchParams({ language: lang, ...params });
  const bearer = key.length > 60; // token de lectura v4
  if (!bearer) q.set('api_key', key);
  const url = `${API}${path}?${q}`;
  return cached('tm:' + path + '?' + new URLSearchParams(params) + lang, ttl, () =>
    getJSON(url, bearer ? { headers: { Authorization: `Bearer ${key}` } } : {}));
}

export function normTmdb(r, forceType) {
  const type = forceType || r.media_type || (r.first_air_date !== undefined || r.name ? 'tv' : 'movie');
  const date = r.release_date || r.first_air_date || '';
  return {
    id: `tm-${type}-${r.id}`, src: 'tmdb', tmdbId: r.id, type,
    title: r.title || r.name, originalTitle: r.original_title || r.original_name,
    year: date ? +date.slice(0, 4) : null, date,
    poster: IMG(r.poster_path), posterBig: IMG(r.poster_path, 'w780'), backdrop: IMG(r.backdrop_path, 'w1280'),
    rating: r.vote_average ? Math.round(r.vote_average * 10) / 10 : null, votes: r.vote_count,
    overview: r.overview, lang: r.original_language,
    genres: (r.genre_ids || r.genres?.map((g) => g.id) || []).map((g) => GENRES[g] || g).filter((g) => typeof g === 'string'),
  };
}

export async function discover(type = 'movie', params = {}, pages = 3) {
  const all = [];
  for (let p = 1; p <= pages; p++) {
    const d = await tmdb(`/discover/${type}`, { include_adult: 'false', ...params, page: String(p) });
    all.push(...d.results.map((r) => normTmdb(r, type)));
    if (p >= d.total_pages) break;
  }
  return dedupe(all);
}

export function dedupe(arr) { const s = new Set(); return arr.filter((x) => x && !s.has(x.id) && s.add(x.id)); }

export async function findPersonId(name) {
  const d = await tmdb('/search/person', { query: name }, 24 * 30);
  return d.results?.[0]?.id || null;
}
export async function findCompanyId(name) {
  const d = await tmdb('/search/company', { query: name }, 24 * 30);
  const exact = d.results?.find((c) => c.name.toLowerCase() === name.toLowerCase());
  return (exact || d.results?.[0])?.id || null;
}

export async function personWorks(personId, role = 'any') {
  const d = await tmdb(`/person/${personId}/combined_credits`, {}, 72);
  let list = [];
  if (role !== 'cast') list.push(...d.crew.filter((c) => role === 'any' || c.job === 'Director' || (role === 'crew')));
  if (role !== 'director') list.push(...d.cast);
  const items = dedupe(list.filter((c) => c.poster_path).map((c) => ({ ...normTmdb(c), job: c.job || c.character })));
  return items;
}

export async function details(type, id) {
  const append = type === 'movie'
    ? 'credits,videos,watch/providers,keywords,reviews,recommendations,similar,external_ids,release_dates,images'
    : 'aggregate_credits,credits,videos,watch/providers,keywords,reviews,recommendations,similar,external_ids,content_ratings,images';
  return tmdb(`/${type}/${id}`, { append_to_response: append, include_video_language: 'es,en,null', include_image_language: 'es,en,null' }, 24);
}
export async function season(tvId, n) { return tmdb(`/tv/${tvId}/season/${n}`, {}, 24); }
export async function person(id) {
  return tmdb(`/person/${id}`, { append_to_response: 'combined_credits,external_ids,images' }, 72);
}
export async function search(query, page = 1) {
  const d = await tmdb('/search/multi', { query, page: String(page), include_adult: 'false' }, 6);
  return d.results;
}
export async function englishReviews(type, id) {
  return tmdb(`/${type}/${id}/reviews`, { language: 'en-US' }, 48);
}
export async function fallbackOverview(type, id) {
  const d = await tmdb(`/${type}/${id}`, { language: 'en-US' }, 72);
  return d.overview;
}

/** Logos oficiales de las plataformas (Netflix, Disney+…) según TMDB: { nombreEnMinúsculas: urlDelLogo } */
export async function providerLogos(region = 'ES') {
  if (!hasTmdb()) return {};
  const out = {};
  for (const t of ['movie', 'tv']) {
    const r = await tmdb(`/watch/providers/${t}`, { watch_region: region.toUpperCase() }, 24 * 7).catch(() => null);
    for (const p of r?.results || []) if (p.logo_path && !out[p.provider_name.toLowerCase()]) out[p.provider_name.toLowerCase()] = IMG(p.logo_path, 'w92');
  }
  return out;
}
