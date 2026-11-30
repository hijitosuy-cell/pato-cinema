// TVMaze: series de TV con temporadas y capítulos (sin clave).
import { cached, getJSON } from './cache.js';

const API = 'https://api.tvmaze.com';
const strip = (s) => String(s || '').replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'").trim();
const LANGS = { English: 'en', Spanish: 'es', French: 'fr', Japanese: 'ja', Korean: 'ko', German: 'de', Italian: 'it', Portuguese: 'pt', Swedish: 'sv', Danish: 'da', Chinese: 'zh', Hindi: 'hi', Turkish: 'tr', Russian: 'ru', Norwegian: 'no', Polish: 'pl' };
const GENRE_ES = { Drama: 'Drama', Comedy: 'Comedia', Horror: 'Terror', 'Science-Fiction': 'Ciencia ficción', Thriller: 'Suspense', Crime: 'Crimen', Romance: 'Romance', Fantasy: 'Fantasía', Action: 'Acción', Adventure: 'Aventura', Anime: 'Anime', Family: 'Familiar', Mystery: 'Misterio', History: 'Histórica', War: 'Bélica', Western: 'Western', Music: 'Música', Supernatural: 'Sobrenatural', Children: 'Infantil', Medical: 'Médica', Legal: 'Judicial', Espionage: 'Espionaje', Sports: 'Deportes' };

export function normShow(s) {
  return {
    id: `tvm-${s.id}`, src: 'tvm', tvmId: s.id, type: 'tv', title: s.name, originalTitle: s.name,
    year: s.premiered ? +s.premiered.slice(0, 4) : null, poster: s.image?.medium || null, posterBig: s.image?.original || s.image?.medium || null,
    rating: s.rating?.average || null, overview: strip(s.summary), lang: LANGS[s.language] || null, genres: (s.genres || []).map((g) => GENRE_ES[g] || g),
    votes: s.weight, imdbId: s.externals?.imdb || null, network: s.network?.name || s.webChannel?.name || null, status: s.status,
  };
}

export async function tvmSearch(q) {
  const d = await cached('tvms:' + q, 6, () => getJSON(`${API}/search/shows?q=${encodeURIComponent(q)}`), { persist: false });
  return d.map((x) => normShow(x.show)).filter((x) => x.poster);
}

export async function tvmByImdb(imdb) {
  if (!imdb) return null;
  return cached('tvmi:' + imdb, 24 * 30, async () => { const r = await fetch(`${API}/lookup/shows?imdb=${imdb}`); return r.ok ? (await r.json()).id : null; });
}
export async function tvmByName(name, year) {
  const d = await cached('tvmn:' + name, 24 * 30, () => getJSON(`${API}/search/shows?q=${encodeURIComponent(name)}`));
  const hit = d.find((x) => !year || Math.abs(+String(x.show.premiered || '0').slice(0, 4) - year) <= 1) || d[0];
  return hit?.show?.id || null;
}

/** Ficha completa de una serie */
export async function tvmDetails(id) {
  const s = await cached('tvmd:' + id, 24 * 3, () => getJSON(`${API}/shows/${id}?embed[]=cast&embed[]=seasons&embed[]=crew`), { persist: false });
  const base = normShow(s);
  const cast = (s._embedded?.cast || []).slice(0, 30).map((c) => ({ id: 'n-' + encodeURIComponent(c.person.name), name: c.person.name, photo: c.person.image?.medium || null, role: c.character?.name }));
  const creators = (s._embedded?.crew || []).filter((c) => /creator|developer|showrunner/i.test(c.type)).map((c) => ({ id: 'n-' + encodeURIComponent(c.person.name), name: c.person.name, photo: c.person.image?.medium || null, role: { Creator: 'Creación', Developer: 'Desarrollo', Showrunner: 'Showrunner', 'Co-Creator': 'Cocreación' }[c.type] || c.type }));
  const seasons = (s._embedded?.seasons || []).filter((x) => x.number > 0).map((x) => ({ n: x.number, name: `Temporada ${x.number}`, episodes: x.episodeOrder, poster: x.image?.medium || null, year: x.premiereDate?.slice(0, 4), id: x.id }));
  return {
    ...base, backdrop: null, cast, directors: [], creators, seasons, numSeasons: seasons.length, runtime: s.averageRuntime || s.runtime || null,
    countries: s.network?.country?.name ? [s.network.country.name] : [], networks: s.network ? [{ name: s.network.name }] : s.webChannel ? [{ name: s.webChannel.name }] : [],
    homepage: s.officialSite, lastAir: s.ended, inProduction: s.status === 'Running', genres: base.genres,
  };
}

export async function tvmEpisodes(id, season) {
  const all = await cached('tvme:' + id, 24 * 3, () => getJSON(`${API}/shows/${id}/episodes`), { persist: false });
  return all.filter((e) => e.season === season).map((e) => ({ n: e.number, title: e.name, overview: strip(e.summary), still: e.image?.medium || null, date: e.airdate, runtime: e.runtime, rating: e.rating?.average }));
}

/** Catálogo para recomendar series sin TMDB: unas páginas de TVMaze filtradas en el navegador */
export async function tvmPool() {
  const pages = [0, 20, 40, 60, 75, 85, 95];
  const lists = await Promise.all(pages.map((p) => cached('tvmp:' + p, 24 * 7, () => getJSON(`${API}/shows?page=${p}`), { persist: false }).catch(() => [])));
  return lists.flat().filter((s) => s.image && s.weight > 60).map(normShow);
}
export { GENRE_ES };

/** Series en las que actuó una persona (para salas de actores con mucha carrera en TV) */
export async function tvmPersonShows(name) {
  const p = await cached('tvmpp:' + name, 24 * 7, () => getJSON(`${API}/search/people?q=${encodeURIComponent(name)}`)).catch(() => []);
  const id = p?.[0]?.person?.id; if (!id) return [];
  const credits = await cached('tvmpc:' + id, 24 * 7, () => getJSON(`${API}/people/${id}/castcredits?embed=show`)).catch(() => []);
  const seen = new Set();
  return credits.map((c) => c._embedded?.show).filter((s) => s && s.image?.medium && !seen.has(s.id) && seen.add(s.id)).map(normShow);
}
