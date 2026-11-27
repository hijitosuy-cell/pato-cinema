// Carteles originales para las películas y series libres del Internet Archive.
// La miniatura del Archive la elige quien sube el vídeo (a veces un fotograma o un logo);
// aquí se busca el cartel real: Wikidata (P724 = identificador del Archive) → artículo de Wikipedia →
// imagen principal vertical. Si no hay P724, se prueba por título y año («Título (1940 film)», «Título (film)»).
// Resultado: public/seed/ia-posters.json  { iaId: urlDelCartel }
// Uso: node scripts/ia-posters.mjs
import fs from 'node:fs';
const UA = { 'User-Agent': 'PatoCinemaSeed/1.0 (personal, non-commercial)' };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const OUT = 'public/seed/ia-posters.json';
const out = fs.existsSync(OUT) ? JSON.parse(fs.readFileSync(OUT, 'utf8')) : {};

async function json(url, opt = {}) {
  for (let a = 0; a < 5; a++) {
    try { const r = await fetch(url, { headers: { ...UA, ...(opt.headers || {}) } }); const t = await r.text(); if (r.ok && t.startsWith('{')) return JSON.parse(t); if (r.status === 429 || !t.startsWith('{')) await sleep(15000 * (a + 1)); } catch { await sleep(4000); }
  }
  return null;
}

// 1) Qué obras: Pato TV + las más vistas de la Cinemateca libre
const items = new Map();
for (const ch of JSON.parse(fs.readFileSync('public/seed/tv/channels.json', 'utf8'))) for (const it of ch.items) items.set(it.iaId, { title: it.title, year: it.year });
for (const page of [1, 2, 3, 4]) {
  const p = new URLSearchParams({ q: 'mediatype:(movies) AND (collection:(feature_films) OR collection:(silent_films) OR collection:(Film_Noir) OR collection:(sci-fi_horror) OR collection:(comedy_films)) AND (year:[1900 TO 1965] OR licenseurl:(*creativecommons* OR *publicdomain*))', rows: '250', page: String(page), output: 'json' });
  ['identifier', 'title', 'year'].forEach((f) => p.append('fl[]', f)); p.append('sort[]', 'downloads desc');
  const d = await json(`https://archive.org/advancedsearch.php?${p}`);
  for (const x of d?.response?.docs || []) if (!items.has(x.identifier)) items.set(x.identifier, { title: Array.isArray(x.title) ? x.title[0] : x.title, year: x.year ? +String(x.year).slice(0, 4) : null });
}
const todo = [...items.keys()].filter((k) => out[k] === undefined);
console.log(`Obras: ${items.size} · por buscar: ${todo.length}`);

// 2) Wikidata: identificador del Archive → artículo en inglés
const article = {};
for (let i = 0; i < todo.length; i += 150) {
  const ch = todo.slice(i, i + 150);
  const q = `SELECT ?ia ?art WHERE { VALUES ?ia { ${ch.map((x) => JSON.stringify(x)).join(' ')} } ?f wdt:P724 ?ia . ?art schema:about ?f ; schema:isPartOf <https://en.wikipedia.org/> }`;
  const d = await json(`https://query.wikidata.org/sparql?format=json&query=${encodeURIComponent(q)}`, { headers: { Accept: 'application/sparql-results+json' } });
  for (const b of d?.results?.bindings || []) article[b.ia.value] = decodeURIComponent(b.art.value.split('/wiki/')[1]).replace(/_/g, ' ');
  await sleep(800);
}
console.log(`Encontradas en Wikidata: ${Object.keys(article).length}`);

// 3) Sin P724: candidatos por título y año
const clean = (t) => String(t || '').replace(/\s*[\[(].*?[\])]\s*/g, ' ').replace(/\b(full movie|colorized|restored|hd|1080p|720p)\b/ig, '').replace(/\s+/g, ' ').trim();
const cands = {};
for (const id of todo) if (!article[id]) { const it = items.get(id); const t = clean(it.title); if (!t) continue; cands[id] = [it.year ? `${t} (${it.year} film)` : null, `${t} (film)`, t].filter(Boolean); }

// 4) Imagen principal de Wikipedia (solo si es vertical, como un cartel)
async function pageImages(titles) {
  const res = {};
  for (let i = 0; i < titles.length; i += 50) {
    const ch = titles.slice(i, i + 50);
    const url = `https://en.wikipedia.org/w/api.php?action=query&format=json&prop=pageimages&piprop=thumbnail|original&pithumbsize=500&pilicense=any&redirects=1&titles=${encodeURIComponent(ch.join('|'))}`;
    const d = await json(url); await sleep(1300);
    if (!d?.query) continue;
    const map = {}; (d.query.normalized || []).forEach((n) => { map[n.to] = n.from; }); (d.query.redirects || []).forEach((n) => { map[n.to] = map[n.from] || n.from; });
    for (const pg of Object.values(d.query.pages || {})) {
      const th = pg.thumbnail, o = pg.original; if (!th?.source) continue;
      const portrait = (o?.height || th.height) > (o?.width || th.width) * 1.15;
      if (portrait) res[map[pg.title] || pg.title] = th.source;
    }
  }
  return res;
}
const imgA = await pageImages([...new Set(Object.values(article))]);
for (const [id, t] of Object.entries(article)) if (imgA[t]) out[id] = imgA[t];
const flat = [...new Set(Object.values(cands).flat())];
const imgB = await pageImages(flat);
for (const [id, list] of Object.entries(cands)) { const hit = list.find((t) => imgB[t]); if (hit && out[id] === undefined) out[id] = imgB[hit]; }
for (const id of todo) if (out[id] === undefined) out[id] = null; // sin cartel: se queda la miniatura del Archive
fs.writeFileSync(OUT, JSON.stringify(out));
console.log(`Hecho: ${Object.values(out).filter(Boolean).length} carteles originales de ${Object.keys(out).length} obras`);
