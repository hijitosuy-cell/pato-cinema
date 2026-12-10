// Portadas de las corrientes: el afiche original y nada más.
// Orden: imagen principal del artículo en inglés (casi siempre el afiche) → cartel de Wikidata (P3383) →
// artículo en español solo si el archivo es un afiche. Fuera logos, fotos de cines, retratos, mapas, .svg…
// Uso: node scripts/fix-corriente-posters.mjs
import fs from 'node:fs';
const UA = { 'User-Agent': 'PatoCinemaSeed/1.0 (personal, non-commercial)' };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const BAD = /logo|\.svg|cin[eé]ma_|louxor|theat(er|re)|playhouse|_ad_|pont_|bridge|portrait|retrato|map[_.]|flag|signature|firma|festival|award|premio|_\d{4}\.jpe?g$.*cannes|photocall|red_carpet|alfombra/i;
const POSTERISH = /poster|affiche|cartel|afiche|cartaz|locandina|plakat|filmposter|_cover|dvd|one[-_]sheet/i;
async function getJSON(u) { for (let t = 0; t < 5; t++) { const r = await fetch(u, { headers: UA }).catch(() => null); if (r?.ok) { const j = await r.json().catch(() => null); if (j) return j; } await sleep(2500 * (t + 1)); } return null; }
async function pageImages(lang, titles) {
  const out = {};
  for (let i = 0; i < titles.length; i += 50) {
    const part = titles.slice(i, i + 50);
    const d = await getJSON(`https://${lang}.wikipedia.org/w/api.php?action=query&prop=pageimages&piprop=thumbnail|name&pithumbsize=500&pilicense=any&redirects=1&format=json&formatversion=2&titles=${encodeURIComponent(part.join('|'))}`);
    const back = {}; (d?.query?.normalized || []).forEach((n) => { back[n.to] = n.from; }); (d?.query?.redirects || []).forEach((n) => { back[n.to] = back[n.from] || n.from; });
    for (const p of d?.query?.pages || []) if (p.thumbnail?.source) out[back[p.title] || p.title] = { url: p.thumbnail.source, file: p.pageimage || '' };
    await sleep(350);
  }
  return out;
}
async function wdPosters(ids) {
  const out = {};
  for (let i = 0; i < ids.length; i += 150) {
    const q = `SELECT ?f ?p WHERE { VALUES ?f { ${ids.slice(i, i + 150).map((x) => 'wd:' + x).join(' ')} } ?f wdt:P3383 ?p }`;
    const d = await getJSON('https://query.wikidata.org/sparql?format=json&query=' + encodeURIComponent(q));
    for (const b of d?.results?.bindings || []) { const id = b.f.value.split('/').pop(); const file = decodeURIComponent(b.p.value.split('FilePath/')[1] || ''); if (file && !/\.svg$/i.test(file)) out[id] ||= { url: `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(file)}?width=500`, file }; }
    await sleep(1500);
  }
  return out;
}
const dir = 'public/seed/corriente';
const files = fs.readdirSync(dir).filter((f) => f !== 'index.json');
const all = files.flatMap((f) => JSON.parse(fs.readFileSync(`${dir}/${f}`, 'utf8')).map((x) => ({ f, x })));
const en = await pageImages('en', [...new Set(all.map(({ x }) => x.enTitle).filter(Boolean))]);
const wd = await wdPosters([...new Set(all.map(({ x }) => x.wdId).filter(Boolean))]);
const es = await pageImages('es', [...new Set(all.map(({ x }) => x.esTitle).filter(Boolean))]);
let fixed = 0, none = 0;
const pick = (x) => {
  const a = x.enTitle && en[x.enTitle]; if (a && !BAD.test(a.file + a.url)) return a.url;
  const b = wd[x.wdId]; if (b && !BAD.test(b.file)) return b.url;
  const c = x.esTitle && es[x.esTitle]; if (c && POSTERISH.test(c.file) && !BAD.test(c.file)) return c.url;
  return null;
};
const byFile = {};
for (const { f, x } of all) { const p = pick(x); if (p !== x.poster) fixed++; if (!p) none++; x.poster = p; (byFile[f] ||= []).push(x); }
const index = JSON.parse(fs.readFileSync(`${dir}/index.json`, 'utf8'));
for (const [f, l] of Object.entries(byFile)) {
  fs.writeFileSync(`${dir}/${f}`, JSON.stringify(l));
  const k = f.replace('.json', ''); if (index[k]) index[k].posters = l.filter((x) => x.poster).slice(0, 6).map((x) => x.poster);
}
fs.writeFileSync(`${dir}/index.json`, JSON.stringify(index));
console.log(`Portadas cambiadas: ${fixed} · sin afiche (portada dibujada): ${none} de ${all.length}`);
