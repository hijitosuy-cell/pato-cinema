// Internet Archive: miles de películas de dominio público / licencia libre, para ver y descargar legalmente.
import { cached, getJSON } from './cache.js';

const ADV = 'https://archive.org/advancedsearch.php';

// Carteles originales (scripts/ia-posters.mjs); la miniatura del Archive solo si no hay otro
let POSTERS = {};
export const postersReady = fetch('seed/ia-posters.json').then((r) => (r.ok ? r.json() : {})).then((m) => { POSTERS = m || {}; }).catch(() => {});
export const iaPoster = (id) => POSTERS[id] || null;
// Obras revisadas una por una y quitadas (contenido sexual, desnudos o explotación): scripts/review-free.mjs
let BLOCK = new Set();
export const blockReady = fetch('seed/blocked.json').then((r) => (r.ok ? r.json() : [])).then((l) => { BLOCK = new Set(l); }).catch(() => {});
export const isBlocked = (id) => BLOCK.has(String(id || '').replace(/^ia-/, ''));

export const IA_COLLECTIONS = [
  { key: 'feature_films', name: 'Largometrajes clásicos' },
  { key: 'silent_films', name: 'Cine mudo' },
  { key: 'film_noir', name: 'Cine negro' },
  { key: 'sci-fi_horror', name: 'Sci-fi y terror' },
  { key: 'comedy_films', name: 'Comedias' },
  { key: 'classic_cartoons', name: 'Dibujos clásicos' },
  { key: 'classic_tv', name: 'TV clásica' },
  { key: 'short_films', name: 'Cortometrajes' },
];

// idioma del audio según los datos del Archive: 'es', 'en', 'mute' (mudo / sin diálogos) o null si no se sabe
function iaLang(d) {
  const l = [].concat(d.language || []).join(' ').toLowerCase(); const sub = [].concat(d.subject || []).join(' ').toLowerCase();
  const y = d.year ? +String(d.year).slice(0, 4) : null;
  if (/spa|españ|espan|castellano/.test(l) || /español|espanol|doblad/.test(sub)) return 'es';
  if (/silent|mudo|no dialog|sin diálogo/.test(sub) || (y && y < 1928)) return 'mute';
  if (/eng|english|inglés/.test(l)) return 'en';
  return null;
}
// Contenido adulto: nada de desnudos, erotismo ni pornografía (en inglés y en español)
const ADULT = /(\bsex|sexy|sexual|sexo\b|sexploit|\bnud(e|es|ity|ist|ism|ie|ies)\b|\bnaked|naturis|nudis|topless|desnud|er[oó]tic|erotica|porn|\bxxx|\badult(s)? only|\badult film|\bstag\b|stag film|burles|strip.?tease|stripper|\bpin.?ups?\b|playboy|penthouse|hentai|ecchi|lingerie|\bbikini|girlie|peep.?show|fetish|bondage|seduc|sensual|lujuria|\blust\b|harem|vixen|nympho|\bgo.?go\b|cabaret girls|hot girls|sinful|\bvice\b|\bbrothel|prostitu|kinky)/i;
const ADULT_TERMS = 'sex OR sexy OR nude OR nudity OR nudist OR naked OR erotic OR erotica OR porn OR pornography OR adult OR stag OR burlesque OR striptease OR stripper OR pinup OR "pin-up" OR playboy OR hentai OR lingerie OR desnudo OR desnuda OR erotico OR sexploitation';
export const isAdult = (text) => ADULT.test(String(text || ''));
export function normIA(d) {
  return {
    id: `ia-${d.identifier}`, src: 'ia', iaId: d.identifier, type: 'movie',
    title: Array.isArray(d.title) ? d.title[0] : d.title,
    year: d.year ? +String(d.year).slice(0, 4) : null,
    poster: POSTERS[d.identifier] || `https://archive.org/download/${d.identifier}/__ia_thumb.jpg`,
    overview: stripHtml(Array.isArray(d.description) ? d.description[0] : d.description || ''),
    downloads: d.downloads, free: true, lang: iaLang(d), tags: [].concat(d.subject || []).join(' ').slice(0, 400),
  };
}
export const stripHtml = (s) => String(s || '').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();

export async function iaList({ collection = 'feature_films', q = '', from, to, sort = 'downloads desc', rows = 120, page = 1 } = {}) {
  let query = `mediatype:(movies) AND collection:(${collection})`;
  // solo ítems que de verdad tienen el vídeo (algunos se vaciaron y solo queda la ficha)
  query += ' AND format:(h.264 OR MPEG4 OR "512Kb MPEG4" OR "h.264 IA" OR "Ogg Video" OR WebM)';
  if (q) query += ` AND (${q})`;
  query += ` AND NOT subject:(${ADULT_TERMS}) AND NOT title:(${ADULT_TERMS}) AND NOT collection:(adultcdroms OR adult OR erotica OR stagfilms OR "pinups")`;
  if (from || to) query += ` AND year:[${from || 1880} TO ${to || 2100}]`;
  const params = new URLSearchParams({ q: query, rows: String(rows), page: String(page), output: 'json' });
  ['identifier', 'title', 'year', 'description', 'downloads', 'licenseurl', 'language', 'subject'].forEach((f) => params.append('fl[]', f));
  params.append('sort[]', sort);
  await Promise.all([postersReady, blockReady]);
  return cached('ia7:' + params, 24 * 3, async () => (await getJSON(`${ADV}?${params}`)).response.docs.filter(pd)).then((docs) => docs.map(normIA).filter(legit));
}
// Fuera lo adulto y lo que parece una copia ripeada (DVD, Blu-ray, YouTube…): solo dominio público de verdad
const RIP = /(dvd.?rip|tv.?rip|web.?rip|blu.?ray|bdrip|rarbg|\b(1080|720|540|480)p\b|y-?2-?mate|yt-?1s|laserdisc|\biso\b|lat-mx|x264|audio latino|doblaje)/i;
// dominio público: de 1965 o antes, o con licencia libre declarada
const pd = (d) => /creativecommons|publicdomain/i.test(String(d.licenseurl || '')) || ((+String(d.year || '').slice(0, 4)) > 0 && +String(d.year).slice(0, 4) <= 1965);
const legit = (d) => !BLOCK.has(d.iaId) && !isAdult([d.title, d.overview, d.tags, d.iaId].join(' ')) && !RIP.test(d.title || '') && !RIP.test(d.iaId || '');

/** Busca la copia libre de ESA obra (no una parecida): mismo título, mismo año y que sea de dominio
 *  público o con licencia libre. Así «Seven» (1995) no abre cualquier vídeo que se llame «Seven». */
const normT = (x) => String(x || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
  .replace(/\((19|20)\d\d\)|\[(19|20)\d\d\]/g, ' ').replace(/\b(full movie|pelicula completa|hd|restored|remastered|colorized)\b/g, ' ')
  .replace(/&/g, ' and ').replace(/[^a-z0-9 ]/g, ' ').replace(/^(the|a|an|el|la|los|las|le|les|il|der|die|das) /, '').replace(/\s+/g, ' ').trim();
export async function iaFind(title, year) {
  if (!title) return [];
  const t = title.replace(/[^\p{L}\p{N} ]/gu, ' ').trim();
  const q = `title:(${t}) AND mediatype:(movies) AND (collection:(feature_films) OR collection:(silent_films) OR collection:(film_noir) OR collection:(sci-fi_horror) OR collection:(comedy_films) OR collection:(classic_cartoons))`;
  const params = new URLSearchParams({ q, rows: '20', output: 'json' });
  ['identifier', 'title', 'year', 'downloads', 'licenseurl'].forEach((f) => params.append('fl[]', f));
  params.append('sort[]', 'downloads desc');
  await blockReady;
  const docs = await cached('iaf2:' + params, 24 * 7, async () => (await getJSON(`${ADV}?${params}`)).response.docs);
  const want = normT(title);
  return docs.filter((d) => {
    const n = normT(Array.isArray(d.title) ? d.title[0] : d.title);
    if (n !== want) return false;                                       // el mismo título, no uno que lo contenga
    const y = d.year ? +String(d.year).slice(0, 4) : null;
    if (year && (!y || Math.abs(y - year) > 1)) return false;           // y del mismo año
    const lic = String(d.licenseurl || '');
    const free = (year || y) <= 1965 || /creativecommons|publicdomain/i.test(lic);
    return free;                                                        // lo moderno solo si tiene licencia libre
  }).map(normIA).filter(legit);
}

/** Capítulo completo de una serie clásica de dominio público (colecciones de TV del Archive) */
export async function iaFindEpisode(series, epTitle) {
  if (!series || !epTitle) return null;
  const clean = (x) => x.replace(/[^\p{L}\p{N} ]/gu, ' ').replace(/\s+/g, ' ').trim();
  const q = `mediatype:(movies) AND (collection:(classic_tv) OR collection:(classic_tv_1950s) OR collection:(classic_tv_1960s)) AND title:("${clean(series)}") AND title:("${clean(epTitle)}")`;
  const params = new URLSearchParams({ q, rows: '5', output: 'json' });
  ['identifier', 'title', 'downloads'].forEach((f) => params.append('fl[]', f));
  params.append('sort[]', 'downloads desc');
  const docs = await cached('iae:' + params, 24 * 7, async () => (await getJSON(`${ADV}?${params}`)).response.docs).catch(() => []);
  return docs[0]?.identifier || null;
}

/** Archivos reproducibles de un ítem del Archive */
export async function iaFiles(identifier) {
  const d = await cached('iam:' + identifier, 24 * 7, () => getJSON(`https://archive.org/metadata/${identifier}`));
  const base = `https://archive.org/download/${identifier}/`;
  const files = d.files || [];
  const videos = files.filter((f) => /\.(mp4|webm|ogv|m4v)$/i.test(f.name))
    .map((f) => ({ name: f.name, url: base + encodeURIComponent(f.name).replace(/%2F/g, '/'), size: +f.size || 0, format: f.format, height: +f.height || 0 }))
    .sort((a, b) => score(b) - score(a));
  const subs = files.filter((f) => /\.(srt|vtt)$/i.test(f.name)).map((f) => ({ name: f.name, url: base + encodeURIComponent(f.name).replace(/%2F/g, '/') }));
  const meta = d.metadata || {};
  return { videos, subs, title: meta.title, description: stripHtml(meta.description), year: meta.year || meta.date?.slice(0, 4), runtime: meta.runtime, license: meta.licenseurl };
}
function score(f) {
  // Mejor calidad primero (720p > 480p > 240p); si falla, el reproductor prueba el siguiente
  let s = 0;
  const fmt = f.format || '';
  if (/h\.264/i.test(fmt)) s += 40; else if (/^MPEG4$/i.test(fmt)) s += 30; else if (/webm/i.test(f.name)) s += 15;
  if (/\.mp4$/i.test(f.name)) s += 10;
  if (/512kb/i.test(f.name + fmt)) s -= 40;
  const h = f.height || (/512kb/i.test(f.name + fmt) ? 240 : 480);
  s += h >= 700 && h <= 1100 ? 25 : h >= 400 && h < 700 ? 15 : h > 1100 ? 6 : -10;
  if (f.size > 4e9) s -= 12;
  return s;
}
