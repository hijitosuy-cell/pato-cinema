// Datos básicos de muchas obras de Wikidata en lotes pequeños (para no pasar el tiempo límite del servicio)
const UA = { 'User-Agent': 'PatoCinemaSeed/1.0 (personal, non-commercial)' };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
export async function sparql(q) {
  for (let a = 0; a < 5; a++) {
    const r = await fetch('https://query.wikidata.org/sparql?format=json&query=' + encodeURIComponent(q), { headers: { ...UA, Accept: 'application/sparql-results+json' } }).catch(() => null);
    const t = r ? await r.text().catch(() => '') : '';
    if (r?.ok && t.startsWith('{')) { try { return JSON.parse(t).results.bindings; } catch {} }
    await sleep(15000 * (a + 1));
  }
  throw new Error('wdqs');
}
export async function details(ids) {
  const out = {};
  for (let i = 0; i < ids.length; i += 150) {
    const ch = ids.slice(i, i + 150);
    const rows = await sparql(`SELECT ?f ?fLabel ?date ?sl ?dur ?art ?esart ?tmdb (GROUP_CONCAT(DISTINCT ?lang; separator=" ") AS ?langs) WHERE {
      VALUES ?f { ${ch.map((x) => 'wd:' + x).join(' ')} }
      OPTIONAL { ?f wdt:P364 ?lang } OPTIONAL { ?f wdt:P577 ?date } OPTIONAL { ?f wdt:P2047 ?dur } OPTIONAL { ?f wikibase:sitelinks ?sl }
      OPTIONAL { ?art schema:about ?f ; schema:isPartOf <https://en.wikipedia.org/> }
      OPTIONAL { ?esart schema:about ?f ; schema:isPartOf <https://es.wikipedia.org/> }
      OPTIONAL { ?f wdt:P4947 ?tmdb }
      SERVICE wikibase:label { bd:serviceParam wikibase:language "es,mul,en,fr". }
    } GROUP BY ?f ?fLabel ?date ?sl ?dur ?art ?esart ?tmdb`);
    for (const b of rows) {
      const id = b.f.value.split('/').pop(); if (out[id]) continue;
      out[id] = { title: b.fLabel?.value, year: b.date ? +b.date.value.slice(0, 4) : null, links: +(b.sl?.value || 0), min: b.dur ? Math.round(+b.dur.value) : null,
        enTitle: b.art ? decodeURIComponent(b.art.value.split('/wiki/')[1]).replace(/_/g, ' ') : null,
        esTitle: b.esart ? decodeURIComponent(b.esart.value.split('/wiki/')[1]).replace(/_/g, ' ') : null,
        tmdbId: b.tmdb ? +b.tmdb.value : null, langs: (b.langs?.value || '').split(' ').filter(Boolean).map((l) => l.split('/').pop()) };
    }
    await sleep(800);
  }
  return out;
}
/** Obras para adultos (género pornográfico o erótico, o «película para adultos»): nunca entran en la app */
export async function adultIds(ids) {
  const bad = new Set();
  for (let i = 0; i < ids.length; i += 200) {
    const ch = ids.slice(i, i + 200);
    const rows = await sparql(`SELECT DISTINCT ?f WHERE { VALUES ?f { ${ch.map((x) => 'wd:' + x).join(' ')} }
      { ?f wdt:P136/wdt:P279* ?g . VALUES ?g { wd:Q185529 wd:Q2000136 wd:Q599558 } }
      UNION { ?f wdt:P31/wdt:P279* wd:Q185529 } }`).catch(() => []);
    rows.forEach((b) => bad.add(b.f.value.split('/').pop()));
  }
  return bad;
}
