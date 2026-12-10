// Wikidata + Wikipedia: catálogo abierto (cientos de miles de películas y series) sin necesidad de claves.
import { cached, getJSON, pool } from './cache.js';
import { directCommons } from './md5.js';

const SPARQL = 'https://query.wikidata.org/sparql';
const WD_API = 'https://www.wikidata.org/w/api.php';

export async function sparql(q, ttl = 24 * 7) {
  return cached('wd:' + hash(q), ttl, async () => {
    const r = await fetch(SPARQL + '?format=json&query=' + encodeURIComponent(q), { headers: { Accept: 'application/sparql-results+json' } });
    if (!r.ok) throw new Error('Wikidata ' + r.status);
    const d = await r.json();
    return d.results.bindings.map((b) => Object.fromEntries(Object.entries(b).map(([k, v]) => [k, v.value])));
  });
}

function hash(s) { let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return (h >>> 0).toString(36) + s.length; }
const esc = (s) => String(s).replace(/["\\]/g, '\\$&');
export const qid = (uri) => uri?.split('/').pop();

const MOVIE_CLASSES = 'wd:Q11424 wd:Q29168811 wd:Q20650540 wd:Q117209498 wd:Q17517379 wd:Q202866 wd:Q24869 wd:Q93204 wd:Q506240 wd:Q226730 wd:Q24862';
const TV_CLASSES = 'wd:Q5398426 wd:Q581714 wd:Q1259759 wd:Q117467246 wd:Q63952888';

/** filters: { from, to, director, actor, person, country, lang, genre, company, award, minLinks, random } */
export async function discoverWD(type = 'movie', f = {}, limit = 140) {
  const lines = [];
  if (f.director) lines.push(`?film wdt:P57 wd:${f.director} .`);
  if (f.actor) lines.push(`?film wdt:P161 wd:${f.actor} .`);
  if (f.person) lines.push(`{ ?film wdt:P57 wd:${f.person} } UNION { ?film wdt:P161 wd:${f.person} } UNION { ?film wdt:P58 wd:${f.person} } UNION { ?film wdt:P162 wd:${f.person} } UNION { ?film wdt:P86 wd:${f.person} } UNION { ?film wdt:P344 wd:${f.person} }`);
  if (f.country) lines.push(`?film wdt:P495 ?cty . ?cty rdfs:label "${esc(f.country)}"@en .`);
  if (f.lang) lines.push(`?film wdt:P364 ?lng . ?lng rdfs:label "${esc(f.lang)}"@en .`);
  if (f.genre) lines.push(`?film wdt:P136 ?gen . ?gen rdfs:label "${esc(f.genre)}"@en .`);
  if (f.genre2) lines.push(`?film wdt:P136 ?gen2 . ?gen2 rdfs:label "${esc(f.genre2)}"@en .`);
  // animación como género o como tipo de obra (Wikidata usa las dos cosas)
  if (f.animated) lines.push('{ ?film wdt:P136 ?ag } UNION { ?film wdt:P31 ?ag } VALUES ?ag { wd:Q202866 wd:Q20650540 wd:Q28968258 wd:Q17517379 }');
  // técnica de animación (P2079: método de fabricación)
  if (f.tech) lines.push(`?film wdt:P2079 ?tec . ?tec rdfs:label "${esc(f.tech)}"@en .`);
  // productora o distribuidora (A24, Neon, Mubi… figuran sobre todo como distribuidoras)
  if (f.company) lines.push(`?co rdfs:label "${esc(f.company)}"@en . { ?film wdt:P272 ?co } UNION { ?film wdt:P750 ?co }`);
  if (f.award) lines.push(`?aw rdfs:label "${esc(f.award)}"@en . { ?film p:P166 ?ast . ?ast ps:P166 ?aw . } UNION { ?aw p:P1346 ?wst . ?wst ps:P1346 ?film . } UNION { ?who p:P166 ?pst . ?pst ps:P166 ?aw ; pq:P1686 ?film . } UNION { ?aw p:P1346 ?wst2 . ?wst2 pq:P1686 ?film . }`);  // también premios a personas (actor, dirección, música…) por esa obra
  const minLinks = f.minLinks ?? (f.director || f.actor || f.person || f.award ? 0 : 12);
  const dateF = [];
  if (f.from) dateF.push(`?d >= "${f.from}-01-01T00:00:00Z"^^xsd:dateTime`);
  if (f.to) dateF.push(`?d < "${f.to + 1}-01-01T00:00:00Z"^^xsd:dateTime`);
  const order = f.award ? 'DESC(?date)' : f.random ? 'MD5(CONCAT(STR(?film), "' + Math.random() + '"))' : 'DESC(?links)';
  const q = `SELECT ?film ?filmLabel ?date ?links ?tmdb ?imdb ?art ?esart WHERE {
  { SELECT ?film (MIN(?dAll) AS ?date) (SAMPLE(?sl) AS ?links) WHERE {
      ${lines.join('\n      ')}
      ${dateF.length && !lines.length ? `?film wdt:P31 ${type === 'tv' ? 'wd:Q5398426' : 'wd:Q11424'} .` : `?film wdt:P31 ?cls . FILTER(?cls IN (${(type === 'tv' ? TV_CLASSES : MOVIE_CLASSES).split(' ').join(', ')}))`}
      ?film wikibase:sitelinks ?sl .
      ${minLinks ? `FILTER(?sl >= ${minLinks})` : ''}
      ?film wdt:${type === 'tv' ? 'P580' : 'P577'} ?d .
      ${dateF.length ? `FILTER(${dateF.join(' && ')}) ?film wdt:${type === 'tv' ? 'P580' : 'P577'} ?dAll .` : 'BIND(?d AS ?dAll)'}
    } GROUP BY ?film ORDER BY ${order} LIMIT ${limit} }
  OPTIONAL { ?film wdt:${type === 'tv' ? 'P4983' : 'P4947'} ?tmdb }
  OPTIONAL { ?film wdt:P345 ?imdb }
  OPTIONAL { ?art schema:about ?film ; schema:isPartOf <https://en.wikipedia.org/> }
  OPTIONAL { ?esart schema:about ?film ; schema:isPartOf <https://es.wikipedia.org/> }
  SERVICE wikibase:label { bd:serviceParam wikibase:language "es,mul,en". }
} ORDER BY ${f.award ? 'DESC(?date)' : 'DESC(?links)'}`;
  const rows = await sparql(q, f.random ? 0.01 : 24 * 7);
  const seen = new Set();
  const items = [];
  for (const r of rows) {
    const id = qid(r.film);
    if (seen.has(id)) continue; seen.add(id);
    if (f.from && r.date && +r.date.slice(0, 4) < f.from) continue; // reestreno de una película anterior
    if (/^Q\d+$/.test(r.filmLabel)) continue; // sin etiqueta
    items.push({
      id: `wd-${id}`, src: 'wd', wdId: id, type,
      title: r.filmLabel, year: r.date ? +r.date.slice(0, 4) : null,
      tmdbId: r.tmdb ? +r.tmdb : null, imdbId: r.imdb || null,
      enTitle: r.art ? decodeURIComponent(r.art.split('/wiki/')[1]).replace(/_/g, ' ') : null,
      esTitle: r.esart ? decodeURIComponent(r.esart.split('/wiki/')[1]).replace(/_/g, ' ') : null,
      links: +r.links || 0, poster: null,
    });
  }
  await attachPosters(items);
  return items;
}

/** Segunda pasada de portadas: cartel de Commons (P3383) o imagen del artículo en español */
export async function fillPosters(items) {
  const miss = items.filter((i) => !i.poster && i.wdId);
  for (let k = 0; k < miss.length; k += 60) {
    const ch = miss.slice(k, k + 60);
    const rows = await sparql(`SELECT ?f ?p ?i ?es WHERE { VALUES ?f { ${ch.map((x) => 'wd:' + x.wdId).join(' ')} } OPTIONAL { ?f wdt:P3383 ?p } OPTIONAL { ?f wdt:P18 ?i } OPTIONAL { ?es schema:about ?f ; schema:isPartOf <https://es.wikipedia.org/> } }`, 24 * 30).catch(() => []);
    const byId = {}; rows.forEach((r) => { byId[qid(r.f)] = r; });
    const es = [];
    ch.forEach((x) => {
      const r = byId[x.wdId]; if (!r) return;
      const file = r.p; // solo el cartel (P3383); la imagen genérica (P18) suele ser una foto o un fotograma
      if (file) x.poster = commonsFile(decodeURIComponent(file.split('FilePath/')[1] || ''), 400);
      else if (r.es) { x.esTitle = decodeURIComponent(r.es.split('/wiki/')[1]).replace(/_/g, ' '); es.push(x); }
    });
    for (let j = 0; j < es.length; j += 50) {
      const part = es.slice(j, j + 50);
      const map = await pageImages('es', part.map((x) => x.esTitle), 400).catch(() => ({}));
      // del artículo en español solo si la imagen es un afiche (no logos, fotos de cines, retratos…)
      part.forEach((x) => { const u = map[x.esTitle]; if (u && /poster|affiche|cartel|afiche|cartaz|locandina|plakat|cover/i.test(decodeURIComponent(u)) && !/logo|\.svg|cin[eé]ma_|theat|portrait|retrato/i.test(decodeURIComponent(u))) x.poster = u; });
    }
  }
  return items;
}

/** Portadas: imagen principal del artículo de Wikipedia (suele ser el póster original). */
export async function attachPosters(items, size = 400) {
  const need = items.filter((i) => !i.poster && i.enTitle);
  const chunks = [];
  for (let i = 0; i < need.length; i += 50) chunks.push(need.slice(i, i + 50));
  await pool(chunks, 3, async (ch) => {
    const titles = ch.map((i) => i.enTitle);
    const map = await pageImages('en', titles, size);
    ch.forEach((i) => { i.poster = map[i.enTitle] || null; });
  });
  return items;
}

export async function pageImages(lang, titles, size = 400) {
  const key = `wpi:${lang}:${size}:${hash(titles.join('|'))}`;
  return cached(key, 24 * 14, async () => {
    const u = `https://${lang}.wikipedia.org/w/api.php?action=query&prop=pageimages&piprop=thumbnail&pithumbsize=${size}&pilicense=any&redirects=1&format=json&origin=*&titles=${encodeURIComponent(titles.join('|'))}`;
    const d = await getJSON(u);
    const back = {};
    (d.query?.normalized || []).forEach((n) => { back[n.to] = n.from; });
    (d.query?.redirects || []).forEach((n) => { back[n.to] = back[n.from] || n.from; });
    const out = {};
    Object.values(d.query?.pages || {}).forEach((p) => {
      if (p.thumbnail?.source) { out[p.title] = p.thumbnail.source; if (back[p.title]) out[back[p.title]] = p.thumbnail.source; }
    });
    return out;
  });
}

// Argumento de la obra: el apartado «Argumento / Sinopsis / Trama» (o «Plot») del artículo de Wikipedia
export async function wikiPlot(lang, title) {
  if (!title) return null;
  return cached(`wpplot2:${lang}:${title}`, 24 * 14, async () => {
    const base = `https://${lang}.wikipedia.org/w/api.php?format=json&origin=*&redirects=1`;
    const d = await getJSON(`${base}&action=parse&prop=sections&page=${encodeURIComponent(title)}`);
    const secs = d.parse?.sections || [];
    const re = lang === 'es' ? /^(argumento|sinopsis|trama|historia|resumen|premisa|desarrollo de la trama)/i : /^(plot|synopsis|premise|story|summary|plot summary)/i;
    const sec = secs.find((s) => re.test(String(s.line).replace(/<[^>]+>/g, '').trim()));
    if (!sec) return null;
    const t = await getJSON(`${base}&action=parse&prop=text&disabletoc=1&section=${sec.index}&page=${encodeURIComponent(title)}`);
    const html = t.parse?.text?.['*'] || '';
    const div = document.createElement('div'); div.innerHTML = html;
    div.querySelectorAll('sup, .mw-editsection, table, style, .hatnote, .reference, h2, h3, h4, .noprint, figure').forEach((e) => e.remove());
    const paras = [...div.querySelectorAll('p')].map((p) => p.textContent.replace(/\[\d+\]/g, '').replace(/\s+/g, ' ').trim()).filter((p) => p.length > 40);
    const txt = paras.join('\n\n');
    return txt.length > 80 ? txt.slice(0, 2600) : null;
  });
}
export async function wikiExtract(lang, title) {
  if (!title) return null;
  return cached(`wpx:${lang}:${title}`, 24 * 14, async () => {
    const u = `https://${lang}.wikipedia.org/w/api.php?action=query&prop=extracts&exintro=1&explaintext=1&redirects=1&format=json&origin=*&titles=${encodeURIComponent(title)}`;
    const d = await getJSON(u);
    const p = Object.values(d.query?.pages || {})[0];
    return p?.extract || null;
  });
}

export async function searchEntity(name, kind = 'person') {
  return cached(`wds3:${kind}:${name}`, 24 * 60, async () => {
    const d = await getJSON(`${WD_API}?action=wbsearchentities&search=${encodeURIComponent(name)}&language=en&uselang=es&type=item&limit=10&format=json&origin=*`);
    const ids = d.search.map((s) => s.id);
    if (!ids.length) return null;
    if (kind !== 'person') return ids[0];
    // Solo humanos; preferir el orden de búsqueda y, a igualdad, el más famoso
    const rows = await sparql(`SELECT ?x ?sl WHERE { VALUES ?x { ${ids.map((i) => 'wd:' + i).join(' ')} } ?x wdt:P31 wd:Q5 ; wikibase:sitelinks ?sl . }`, 24 * 60);
    const humans = new Map(rows.map((r) => [qid(r.x), +r.sl]));
    const exact = ids.filter((i) => humans.has(i));
    if (!exact.length) return null;
    const desc = (i) => d.search.find((s) => s.id === i)?.description || '';
    const film = exact.filter((i) => /(film|actor|actress|director|filmmaker|animator|comedian|screenwriter|cinemat|producer|composer|cineasta|actriz|director)/i.test(desc(i)));
    const pool = film.length ? film : exact;
    return pool.sort((a, b) => humans.get(b) - humans.get(a))[0];
  });
}

export async function entities(ids, props = 'labels|descriptions|claims|sitelinks') {
  const out = {};
  const chunks = [];
  for (let i = 0; i < ids.length; i += 50) chunks.push(ids.slice(i, i + 50));
  await pool(chunks, 3, async (ch) => {
    const d = await cached(`wde:${props}:${ch.join(',')}`, 24 * 7, () =>
      getJSON(`${WD_API}?action=wbgetentities&ids=${ch.join('|')}&props=${props}&languages=es|mul|en&format=json&origin=*`), { persist: props !== 'labels|descriptions|claims|sitelinks' });
    Object.assign(out, d.entities);
  });
  return out;
}

const lbl = (e) => e?.labels?.es?.value || e?.labels?.mul?.value || e?.labels?.en?.value || '';
const claimIds = (c, p) => (c[p] || []).map((s) => s.mainsnak?.datavalue?.value?.id).filter(Boolean);
const claimVal = (c, p) => c[p]?.[0]?.mainsnak?.datavalue?.value;
export const commonsFile = (name, w = 500) => name ? directCommons(`https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(name)}?width=${w}`) : null;

export async function findByProp(prop, val) {
  const rows = await sparql(`SELECT ?f WHERE { ?f wdt:${prop} ${JSON.stringify(String(val))} } LIMIT 1`, 24 * 30).catch(() => []);
  return rows?.[0] ? qid(rows[0].f) : null;
}
export async function findByTmdb(type, tmdbId) {
  const prop = type === 'tv' ? 'P4983' : 'P4947';
  const rows = await sparql(`SELECT ?f WHERE { ?f wdt:${prop} "${tmdbId}" } LIMIT 1`, 24 * 30);
  return rows[0] ? qid(rows[0].f) : null;
}

/** Ficha completa desde Wikidata */
export async function wdDetails(id) {
  const ent = (await entities([id]))[id];
  if (!ent) throw new Error('No encontrado');
  const c = ent.claims || {};
  const P = { director: 'P57', cast: 'P161', writer: 'P58', producer: 'P162', exec: 'P1431', composer: 'P86', dop: 'P344', editor: 'P1040', company: 'P272', distributor: 'P750', country: 'P495', language: 'P364', genre: 'P136', location: 'P915', narrative: 'P840', basedOn: 'P144', follows: 'P155', followedBy: 'P156', subject: 'P921', series: 'P179', creator: 'P170', costume: 'P2515', makeup: 'P4805', design: 'P2554', art: 'P3174', choreo: 'P1809', narrator: 'P2438', voice: 'P725' };
  const ref = new Set();
  Object.values(P).forEach((p) => claimIds(c, p).forEach((x) => ref.add(x)));
  (c.P166 || []).forEach((s) => s.mainsnak?.datavalue && ref.add(s.mainsnak.datavalue.value.id));
  (c.P1411 || []).forEach((s) => s.mainsnak?.datavalue && ref.add(s.mainsnak.datavalue.value.id));
  (c.P444 || []).forEach((s) => s.qualifiers?.P447?.[0]?.datavalue && ref.add(s.qualifiers.P447[0].datavalue.value.id));
  const labels = await entities([...ref].slice(0, 200), 'labels|descriptions');
  const photoOf = {};
  const L = (x) => ({ id: 'wd-' + x, name: lbl(labels[x]) || x, desc: labels[x]?.descriptions?.es?.value || labels[x]?.descriptions?.en?.value, photo: photoOf[x] || null });
  const list = (p) => claimIds(c, P[p]).map(L);
  const dateRaw = claimVal(c, 'P577')?.time || claimVal(c, 'P580')?.time;
  const year = dateRaw ? +dateRaw.slice(1, 5) : null;
  const dur = claimVal(c, 'P2047');
  const awards = (c.P166 || []).filter((s) => s.mainsnak?.datavalue).map((s) => ({
    ...L(s.mainsnak.datavalue.value.id),
    year: s.qualifiers?.P585?.[0]?.datavalue?.value?.time?.slice(1, 5),
  }));
  const noms = (c.P1411 || []).filter((s) => s.mainsnak?.datavalue).map((s) => ({ ...L(s.mainsnak.datavalue.value.id), year: s.qualifiers?.P585?.[0]?.datavalue?.value?.time?.slice(1, 5) }));
  const scores = (c.P444 || []).map((s) => ({ value: s.mainsnak?.datavalue?.value, by: s.qualifiers?.P447?.[0]?.datavalue ? L(s.qualifiers.P447[0].datavalue.value.id).name : '' })).filter((s) => s.value);
  const money = (p) => { const v = claimVal(c, p); if (!v) return null; return { amount: +v.amount, unit: v.unit?.endsWith('Q4917') ? 'USD' : v.unit?.endsWith('Q4916') ? 'EUR' : '' }; };
  const enTitle = ent.sitelinks?.enwiki?.title; const esTitle = ent.sitelinks?.eswiki?.title;
  const isTv = claimIds(c, 'P31').some((x) => TV_CLASSES.includes(`wd:${x} `) || TV_CLASSES.endsWith(`wd:${x}`));
  let poster = null;
  const posterFile = claimVal(c, 'P3383');
  if (posterFile) poster = commonsFile(posterFile, 500);
  if (!poster && enTitle) poster = (await pageImages('en', [enTitle], 500))[enTitle] || null;
  if (!poster && esTitle) poster = (await pageImages('es', [esTitle], 500))[esTitle] || null;
  // Fotos (Wikimedia Commons) de las personas del reparto y equipo
  const people = [...new Set([...claimIds(c, 'P57'), ...claimIds(c, 'P170'), ...claimIds(c, 'P161').slice(0, 40), ...claimIds(c, 'P725').slice(0, 20), ...claimIds(c, 'P58'), ...claimIds(c, 'P162'), ...claimIds(c, 'P86'), ...claimIds(c, 'P344'), ...claimIds(c, 'P2515'), ...claimIds(c, 'P4805'), ...claimIds(c, 'P2554')])].slice(0, 120);
  const photos = {};
  if (people.length) {
    const rows = await sparql(`SELECT ?p ?img WHERE { VALUES ?p { ${people.map((x) => 'wd:' + x).join(' ')} } ?p wdt:P18 ?img }`, 24 * 30).catch(() => []);
    rows.forEach((r) => { photoOf[qid(r.p)] = photos[qid(r.p)] = commonsFile(decodeURIComponent(r.img.split('FilePath/')[1] || ''), 240); });
  }
  const [extractEs, extractEn] = await Promise.all([wikiExtract('es', esTitle).catch(() => null), esTitle ? null : wikiExtract('en', enTitle).catch(() => null)]);
  return {
    id: `wd-${id}`, src: 'wd', wdId: id, type: isTv ? 'tv' : 'movie',
    esWiki: esTitle || null, enWiki: enTitle || null,
    title: lbl(ent), originalTitle: claimVal(c, 'P1476')?.text, description: ent.descriptions?.es?.value || ent.descriptions?.en?.value,
    year, date: dateRaw?.slice(1, 11), runtime: dur ? Math.round(+dur.amount) : null,
    animated: claimIds(c, 'P31').some((k) => ['Q202866', 'Q29168811', 'Q20650540', 'Q17517379', 'Q581714', 'Q117467246', 'Q63952888', 'Q1107'].includes(k)) || claimIds(c, 'P136').some((k) => ['Q202866', 'Q581714', 'Q1107', 'Q20650540'].includes(k)),
    poster, posterBig: poster, backdrop: null, logo: claimVal(c, 'P154') ? commonsFile(claimVal(c, 'P154'), 900) : null,
    overview: extractEs || extractEn || '', overviewLang: extractEs ? 'es' : 'en',
    tmdbId: claimVal(c, isTv ? 'P4983' : 'P4947') ? +claimVal(c, isTv ? 'P4983' : 'P4947') : null, imdbId: claimVal(c, 'P345'),
    directors: list('director'), cast: list('cast').slice(0, 40), writers: list('writer'), producers: list('producer').concat(list('exec')),
    composers: list('composer'), dops: list('dop'), editors: list('editor'), creators: list('creator'), costume: list('costume'), makeup: list('makeup'), design: list('design'), artDir: list('art'), choreo: list('choreo'), narrators: list('narrator'), voices: list('voice').slice(0, 30), companies: list('company'), distributors: list('distributor'),
    countries: list('country').map((x) => x.name), countryItems: list('country'), languages: list('language').map((x) => x.name),
    genres: list('genre').map((x) => x.name.replace(/^(película|cine) (de )?/i, '')),
    locations: list('location').map((x) => x.name), narrative: list('narrative').map((x) => x.name),
    basedOn: list('basedOn'), follows: list('follows'), followedBy: list('followedBy'), subjects: list('subject').map((x) => x.name),
    awards, nominations: noms, scores, budget: money('P2130'), boxOffice: money('P2142'),
    videos: (c.P1651 || []).map((x) => x.mainsnak?.datavalue?.value).filter(Boolean).map((key) => ({ key, name: 'Tráiler', type: 'Trailer' })),
    seasons: claimVal(c, 'P2437')?.amount ? +claimVal(c, 'P2437').amount : null, episodes: claimVal(c, 'P1113')?.amount ? +claimVal(c, 'P1113').amount : null,
    enTitle, esTitle, wikiUrl: esTitle ? `https://es.wikipedia.org/wiki/${encodeURIComponent(esTitle)}` : enTitle ? `https://en.wikipedia.org/wiki/${encodeURIComponent(enTitle)}` : null,
  };
}

/** Persona desde Wikidata */
export async function wdPerson(id) {
  const ent = (await entities([id]))[id];
  const c = ent.claims || {};
  const ref = new Set([...claimIds(c, 'P19'), ...claimIds(c, 'P27'), ...claimIds(c, 'P106'), ...claimIds(c, 'P166')]);
  const labels = await entities([...ref].slice(0, 100), 'labels|descriptions');
  const L = (x) => lbl(labels[x]) || x;
  const t = (p) => claimVal(c, p)?.time?.slice(1, 11);
  const enTitle = ent.sitelinks?.enwiki?.title; const esTitle = ent.sitelinks?.eswiki?.title;
  const bio = (await wikiExtract('es', esTitle).catch(() => null)) || (await wikiExtract('en', enTitle).catch(() => null));
  const rows = await sparql(`SELECT ?film ?filmLabel ?date ?role ?art ?tmdb ?tv WHERE {
    VALUES (?prop ?role) { (wdt:P57 "Dirección") (wdt:P161 "Reparto") (wdt:P58 "Guion") (wdt:P162 "Producción") (wdt:P86 "Música") (wdt:P344 "Fotografía") }
    ?film ?prop wd:${id} .
    OPTIONAL { ?film wdt:P577|wdt:P580 ?date }
    OPTIONAL { ?film wdt:P4947 ?tmdb } OPTIONAL { ?film wdt:P4983 ?tv }
    OPTIONAL { ?art schema:about ?film ; schema:isPartOf <https://en.wikipedia.org/> }
    SERVICE wikibase:label { bd:serviceParam wikibase:language "es,mul,en". }
  } LIMIT 600`, 24 * 7);
  const byId = new Map();
  rows.forEach((r) => {
    const fid = qid(r.film);
    const prev = byId.get(fid);
    const year = r.date ? +r.date.slice(0, 4) : null;
    if (prev) { if (!prev.roles.includes(r.role)) prev.roles.push(r.role); if (year && (!prev.year || year < prev.year)) prev.year = year; return; }
    if (/^Q\d+$/.test(r.filmLabel)) return;
    byId.set(fid, { id: `wd-${fid}`, src: 'wd', wdId: fid, type: r.tv ? 'tv' : 'movie', title: r.filmLabel, year, roles: [r.role], job: r.role, tmdbId: r.tmdb ? +r.tmdb : r.tv ? +r.tv : null, enTitle: r.art ? decodeURIComponent(r.art.split('/wiki/')[1]).replace(/_/g, ' ') : null });
  });
  const works = [...byId.values()].sort((a, b) => (b.year || 0) - (a.year || 0));
  await attachPosters(works, 300);
  works.forEach((w) => { w.job = w.roles.join(' · '); });
  return {
    id: `wd-${id}`, wdId: id, name: lbl(ent), description: ent.descriptions?.es?.value || ent.descriptions?.en?.value,
    photo: commonsFile(claimVal(c, 'P18'), 500), birth: t('P569'), death: t('P570'), birthplace: claimIds(c, 'P19').map(L)[0],
    citizenship: claimIds(c, 'P27').map(L), occupations: claimIds(c, 'P106').map(L), awards: claimIds(c, 'P166').map(L),
    bio, works, tmdbId: claimVal(c, 'P4985') ? +claimVal(c, 'P4985') : null, imdbId: claimVal(c, 'P345'),
    wikiUrl: esTitle ? `https://es.wikipedia.org/wiki/${encodeURIComponent(esTitle)}` : enTitle ? `https://en.wikipedia.org/wiki/${encodeURIComponent(enTitle)}` : null,
  };
}

/** Búsqueda libre en Wikidata limitada a películas, series y personas del cine */
export async function wdSearch(query) {
  const d = await getJSON(`${WD_API}?action=wbsearchentities&search=${encodeURIComponent(query)}&language=es&uselang=es&type=item&limit=30&format=json&origin=*`);
  const ids = d.search.map((s) => s.id);
  if (!ids.length) return [];
  const rows = await sparql(`SELECT ?x ?xLabel ?kind ?date ?art ?img WHERE {
    VALUES ?x { ${ids.map((i) => 'wd:' + i).join(' ')} }
    { VALUES ?c { ${MOVIE_CLASSES} } ?x wdt:P31 ?c . BIND("movie" AS ?kind) } UNION
    { VALUES ?c { ${TV_CLASSES} } ?x wdt:P31 ?c . BIND("tv" AS ?kind) } UNION
    { ?x wdt:P31 wd:Q5 ; wdt:P106 ?o . VALUES ?o { wd:Q33999 wd:Q2526255 wd:Q10800557 wd:Q3282637 wd:Q28389 wd:Q10798782 wd:Q266569 wd:Q222344 } BIND("person" AS ?kind) }
    OPTIONAL { ?x wdt:P577 ?date } OPTIONAL { ?x wdt:P18 ?img }
    OPTIONAL { ?art schema:about ?x ; schema:isPartOf <https://en.wikipedia.org/> }
    SERVICE wikibase:label { bd:serviceParam wikibase:language "es,mul,en". }
  }`, 6);
  const seen = new Set(); const out = [];
  ids.forEach((id) => {
    const r = rows.find((x) => qid(x.x) === id);
    if (!r || seen.has(id)) return; seen.add(id);
    if (r.kind === 'person') out.push({ kind: 'person', id: `wd-${id}`, name: r.xLabel, photo: r.img ? commonsFile(decodeURIComponent(r.img.split('FilePath/')[1] || ''), 300) : null });
    else out.push({ kind: 'work', id: `wd-${id}`, src: 'wd', wdId: id, type: r.kind, title: r.xLabel, year: r.date ? +r.date.slice(0, 4) : null, enTitle: r.art ? decodeURIComponent(r.art.split('/wiki/')[1]).replace(/_/g, ' ') : null });
  });
  await attachPosters(out.filter((o) => o.kind === 'work'));
  return out;
}
