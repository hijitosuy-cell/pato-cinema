// Pre-genera las salas de Fiestas y Creencias.
// Fuentes: categorías de Wikipedia (leídas a través del servicio de consultas de Wikidata, MWAPI)
// y películas de Wikidata cuyo género o tema principal coincide.
// Uso: node scripts/seed-themes.mjs [holiday|belief] [clave]
import fs from 'node:fs';
const R = await import('../src/data/rooms.js');
const { directCommons } = await import('../src/lib/md5.js');

const UA = { 'User-Agent': 'PatoCinemaSeed/1.0 (personal, non-commercial)', Accept: 'application/sparql-results+json' };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const slug = (k) => String(k).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const esc = (s) => s.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
const qid = (u) => u.split('/').pop();

async function sparql(q, tries = 4) {
  for (let a = 0; a < tries; a++) {
    try {
      const r = await fetch('https://query.wikidata.org/sparql', { method: 'POST', headers: { ...UA, 'Content-Type': 'application/x-www-form-urlencoded' }, body: 'query=' + encodeURIComponent(q) });
      if (r.ok) return (await r.json()).results.bindings;
      console.log('   SPARQL', r.status); await sleep(r.status === 429 ? 65000 : 6000 * (a + 1));
    } catch (e) { console.log('   SPARQL error', e.message); await sleep(6000 * (a + 1)); }
  }
  return [];
}

const FILM = new Set('Q11424 Q29168811 Q20650540 Q117209498 Q17517379 Q202866 Q24869 Q93204 Q506240 Q226730 Q24862 Q1261214 Q130232 Q157394 Q645928 Q5442753 Q1054574 Q842256 Q959790 Q336144 Q622548 Q31235'.split(' '));
const SPECIAL = new Set(['Q1261214', 'Q506240']);
const EPISODE = new Set(['Q21191270', 'Q1983062', 'Q21664088']);
const SERIES = new Set('Q5398426 Q581714 Q1259759 Q117467246 Q63952888 Q526877 Q1366112'.split(' '));

/** Páginas de una categoría de Wikipedia (y sus subcategorías hasta `depth`) con su elemento de Wikidata y portada */
async function catPages(cat, depth, skip, seen = new Set(), out = new Map()) {
  if (seen.has(cat)) return out; seen.add(cat);
  const gen = `wikibase:endpoint "en.wikipedia.org"; wikibase:api "Generator"; mwapi:generator "categorymembers"; mwapi:gcmtitle "Category:${esc(cat)}"; mwapi:gcmlimit "max"`;
  // MWAPI no da elemento y portada en la misma consulta: páginas con su elemento, portadas y subcategorías por separado
  const rows = await sparql(`SELECT ?title ?item WHERE { SERVICE wikibase:mwapi { bd:serviceParam ${gen}; mwapi:gcmtype "page". ?title wikibase:apiOutput mwapi:title. ?item wikibase:apiOutputItem mwapi:item. } }`);
  const thumbs = new Map();
  if (rows.length) {
    await sleep(400);
    (await sparql(`SELECT ?title ?thumb WHERE { SERVICE wikibase:mwapi { bd:serviceParam ${gen}; mwapi:gcmtype "page"; mwapi:prop "pageimages"; mwapi:piprop "thumbnail"; mwapi:pithumbsize "500"; mwapi:pilicense "any". ?title wikibase:apiOutput mwapi:title. ?thumb wikibase:apiOutput "thumbnail/@source". } }`)).forEach((r) => r.thumb && thumbs.set(r.title.value, r.thumb.value));
  }
  for (const r of rows) { if (!r.item || !r.title) continue; const id = qid(r.item.value); if (!out.has(id)) out.set(id, { thumb: thumbs.get(r.title.value) || null, title: r.title.value }); }
  let subs = [];
  if (depth > 0) { await sleep(400); subs = (await sparql(`SELECT ?title WHERE { SERVICE wikibase:mwapi { bd:serviceParam ${gen}; mwapi:gcmtype "subcat". ?title wikibase:apiOutput mwapi:title. } }`)).map((r) => r.title.value.replace(/^Category:/, '')); }
  await sleep(700);
  if (depth > 0) for (const s of subs) { if (skip && skip.test(s)) continue; if (/navigational|by (country|century|decade|language|year)$/i.test(s) && depth < 1) continue; await catPages(s, depth - 1, skip, seen, out); }
  return out;
}

/** Películas de Wikidata cuyo género (P136) o tema principal (P921) tiene esa etiqueta en inglés */
async function wdByLabel(label) {
  const rows = await sparql(`SELECT DISTINCT ?f WHERE { ?x rdfs:label "${esc(label)}"@en . ?f wdt:P136|wdt:P921 ?x . ?f wdt:P31 ?c . FILTER(?c IN (${[...FILM, ...EPISODE, ...SERIES].map((q) => 'wd:' + q).join(',')})) } LIMIT 1500`);
  return rows.map((r) => qid(r.f.value));
}

async function details(ids) {
  const out = new Map();
  for (let k = 0; k < ids.length; k += 90) {
    const ch = ids.slice(k, k + 90);
    const rows = await sparql(`SELECT ?f ?fLabel ?cls ?d1 ?d2 ?sl ?tm ?tmtv ?imdb ?art ?esart ?ser ?serLabel ?sn ?en ?p ?i WHERE {
      VALUES ?f { ${ch.map((x) => 'wd:' + x).join(' ')} }
      ?f wdt:P31 ?cls .
      OPTIONAL { ?f wdt:P577 ?d1 } OPTIONAL { ?f wdt:P580 ?d2 }
      OPTIONAL { ?f wikibase:sitelinks ?sl }
      OPTIONAL { ?f wdt:P4947 ?tm } OPTIONAL { ?f wdt:P4983 ?tmtv } OPTIONAL { ?f wdt:P345 ?imdb }
      OPTIONAL { ?art schema:about ?f ; schema:isPartOf <https://en.wikipedia.org/> }
      OPTIONAL { ?esart schema:about ?f ; schema:isPartOf <https://es.wikipedia.org/> }
      OPTIONAL { ?f wdt:P179 ?ser }
      OPTIONAL { ?f p:P4908 ?st . ?st ps:P4908 ?season . OPTIONAL { ?st pq:P1545 ?en } OPTIONAL { ?season p:P179 ?ss . ?ss pq:P1545 ?sn } }
      OPTIONAL { ?f wdt:P3383 ?p } OPTIONAL { ?f wdt:P18 ?i }
      SERVICE wikibase:label { bd:serviceParam wikibase:language "es,mul,en". }
    }`);
    for (const r of rows) {
      const id = qid(r.f.value);
      const o = out.get(id) || { id, cls: new Set(), ser: null };
      o.cls.add(qid(r.cls.value));
      o.label = r.fLabel?.value; o.sl = +(r.sl?.value || 0);
      const d = r.d1?.value || r.d2?.value; if (d && (!o.year || +d.slice(0, 4) < o.year)) o.year = +d.slice(0, 4);
      if (r.tm) o.tm = +r.tm.value; if (r.tmtv) o.tmtv = +r.tmtv.value; if (r.imdb) o.imdb = r.imdb.value;
      if (r.art) o.en = decodeURIComponent(r.art.value.split('/wiki/')[1]).replace(/_/g, ' ');
      if (r.esart) o.es = decodeURIComponent(r.esart.value.split('/wiki/')[1]).replace(/_/g, ' ');
      if (r.ser && !o.ser) { o.ser = qid(r.ser.value); o.serLabel = r.serLabel?.value; }
      if (r.sn) o.sn = +r.sn.value; if (r.en) o.epn = +r.en.value;
      if (r.p) o.img = r.p.value; else if (r.i && !o.img) o.img = r.i.value;
      out.set(id, o);
    }
    await sleep(900);
  }
  return out;
}

// Portadas ya conocidas en las demás salas pregeneradas
const known = new Map();
for (const k of fs.readdirSync('public/seed').filter((d) => fs.statSync(`public/seed/${d}`).isDirectory())) for (const f of fs.readdirSync(`public/seed/${k}`)) {
  try { for (const x of JSON.parse(fs.readFileSync(`public/seed/${k}/${f}`, 'utf8'))) if (x.wdId && x.poster && !known.has(x.wdId)) known.set(x.wdId, x.poster); } catch {}
}
const commons = (u) => (u && !/\.(svg|tiff?|pdf|djvu)$/i.test(decodeURIComponent(u)) ? directCommons(u.replace(/^http:/, 'https:') + '?width=500') : null);
const realLabel = (l) => l && !/^Q\d+$/.test(l);

async function buildRoom(kind, room) {
  const t0 = Date.now();
  const pages = new Map();
  for (const [cat, depth] of room.cats || []) { const before = pages.size; await catPages(cat, depth, room.skip, new Set(), pages); console.log(`   ${cat}: +${pages.size - before}`); }
  const fromWd = [];
  for (const l of room.wd || []) { const ids = await wdByLabel(l); fromWd.push(...ids); console.log(`   wd «${l}»: ${ids.length}`); await sleep(800); }
  const ids = [...new Set([...pages.keys(), ...fromWd])];
  const det = await details(ids);
  const items = [], seriesNeed = new Set();
  for (const o of det.values()) {
    if (!realLabel(o.label)) continue;
    const cls = [...o.cls];
    const isEp = cls.some((c) => EPISODE.has(c));
    const isSeries = !isEp && cls.some((c) => SERIES.has(c));
    const isFilm = !isEp && !isSeries && cls.some((c) => FILM.has(c));
    if (!isEp && !isSeries && !isFilm) continue;
    const poster = pages.get(o.id)?.thumb || known.get(o.id) || commons(o.img);
    const base = { id: `wd-${o.id}`, src: 'wd', wdId: o.id, title: o.label, year: o.year || null, imdbId: o.imdb || null, enTitle: o.en || null, esTitle: o.es || null, links: o.sl, poster: poster || null };
    if (isEp) {
      if (!o.ser) continue;
      seriesNeed.add(o.ser);
      items.push({ ...base, type: 'tv', tag: 'episode', series: `wd-${o.ser}`, seriesWd: o.ser, show: realLabel(o.serLabel) ? o.serLabel : null, ep: o.sn && o.epn ? { s: o.sn, e: o.epn } : null });
    } else if (isSeries) items.push({ ...base, type: 'tv', tag: 'series', tmdbId: o.tmtv || null });
    else items.push({ ...base, type: 'movie', tag: cls.some((c) => SPECIAL.has(c)) ? 'special' : 'film', tmdbId: o.tm || null });
  }
  // Portadas de las series para los capítulos sin imagen propia
  if (seriesNeed.size) {
    const sd = await details([...seriesNeed]);
    for (const it of items) if (it.tag === 'episode') {
      const s = sd.get(it.seriesWd); if (!s) continue;
      if (!it.show && realLabel(s.label)) it.show = s.label;
      it.seriesTmdb = s.tmtv || null; it.seriesImdb = s.imdb || null; it.seriesYear = s.year || null;
      if (!it.poster) it.poster = pages.get(s.id)?.thumb || known.get(s.id) || commons(s.img);
    }
  }
  const by = (tag, n) => items.filter((x) => x.tag === tag && x.poster && (tag !== 'episode' || x.show)).sort((a, b) => b.links - a.links).slice(0, n);
  const final = [...by('film', 420), ...by('special', 120), ...by('series', 60), ...by('episode', 220)];
  const dir = `public/seed/${kind}`; fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(`${dir}/${slug(room.key)}.json`, JSON.stringify(final));
  const c = (t) => final.filter((x) => x.tag === t).length;
  console.log(`✓ ${kind}/${room.key}: ${final.length} (películas ${c('film')}, especiales ${c('special')}, series ${c('series')}, capítulos ${c('episode')}) en ${((Date.now() - t0) / 1000).toFixed(0)}s`);
}

const [onlyKind, onlyKey] = process.argv.slice(2);
for (const [kind, list] of [['holiday', R.HOLIDAYS], ['belief', R.BELIEFS], ['job', R.JOBS]]) {
  if (onlyKind && onlyKind !== kind) continue;
  for (const room of list) {
    if (onlyKey && onlyKey !== room.key) continue;
    if (fs.existsSync(`public/seed/${kind}/${slug(room.key)}.json`) && !process.env.FORCE) continue;
    console.log(`→ ${kind}/${room.key}`);
    try { await buildRoom(kind, room); } catch (e) { console.log(`✗ ${room.key}: ${e.stack}`); }
  }
}
