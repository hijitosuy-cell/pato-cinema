// Películas completas publicadas en YouTube, según Wikidata (P1651 «ID de vídeo de YouTube», sin tráileres),
process.on('uncaughtException', (e) => console.log('aviso:', e.message)); process.on('unhandledRejection', (e) => console.log('aviso:', e?.message));
// comprobando que el vídeo sigue en línea y se puede reproducir dentro de otra web (oEmbed).
// Solo se quedan los canales de la lista OFFICIAL (estudios, distribuidoras y archivos con derechos).
// Uso: node scripts/seed-youtube.mjs [--channels]   (--channels: lista los canales encontrados para revisarlos)
import fs from 'node:fs';
const UA = { 'User-Agent': 'PatoCinemaSeed/1.0 (personal, non-commercial)' };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const OUT = 'public/seed/youtube.json';
const CACHE = 'scripts/.cache/yt-oembed.json';
const oc = fs.existsSync(CACHE) ? JSON.parse(fs.readFileSync(CACHE, 'utf8')) : {};

import { sparql, details, adultIds } from './wd-details.mjs';
const rows = await sparql(`SELECT ?f ?yt ?dur ?lang WHERE {
  ?f wdt:P31 wd:Q11424 ; p:P1651 ?st . ?st ps:P1651 ?yt .
  FILTER NOT EXISTS { ?st pq:P3831 ?role }
  FILTER NOT EXISTS { ?st wikibase:rank wikibase:DeprecatedRank }
  OPTIONAL { ?st pq:P2047 ?dur } OPTIONAL { ?st pq:P407 ?lang }
}`);
const byFilm = new Map();
for (const r of rows) {
  const id = r.f.value.split('/').pop(); const dur = r.dur ? +r.dur.value : null;
  if (dur != null && dur < 60) continue; // menos de un minuto: no es la obra
  const lang = r.lang?.value.split('/').pop() || null;
  const cur = byFilm.get(id) || { id, videos: [] };
  if (!cur.videos.some((v) => v.yt === r.yt.value)) cur.videos.push({ yt: r.yt.value, dur, lang });
  byFilm.set(id, cur);
}
console.log(`Películas con vídeo en YouTube: ${byFilm.size}`);

// oEmbed: existe y se puede incrustar (401 = incrustación desactivada, 404 = borrado)
const vids = [...byFilm.values()].flatMap((f) => f.videos.map((v) => v.yt)).filter((y) => oc[y] === undefined);
console.log(`Comprobando ${vids.length} vídeos…`);
let n = 0;
async function check(y) {
  const r = await fetch(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent('https://www.youtube.com/watch?v=' + y)}`, { headers: UA }).catch(() => null);
  if (!r) return; if (r.status === 429) { await sleep(30000); return check(y); }
  oc[y] = r.ok ? (await r.json().then((d) => ({ a: d.author_name, u: d.author_url })).catch(() => false)) : false;
}
for (let i = 0; i < vids.length; i += 12) {
  await Promise.all(vids.slice(i, i + 12).map(check)); n += 12;
  if (n % 600 === 0) { fs.writeFileSync(CACHE, JSON.stringify(oc)); console.log(`  ${n}/${vids.length}`); }
  await sleep(250);
}
fs.mkdirSync('scripts/.cache', { recursive: true }); fs.writeFileSync(CACHE, JSON.stringify(oc));

// canales
const count = {};
for (const f of byFilm.values()) for (const v of f.videos) if (oc[v.yt]) count[oc[v.yt].a] = (count[oc[v.yt].a] || 0) + 1;
if (process.argv.includes('--channels')) {
  for (const [a, c] of Object.entries(count).sort((x, y) => y[1] - x[1]).slice(0, 250)) console.log(String(c).padStart(5), a);
  process.exit(0);
}
// ¿Tiene subtítulos en español (hechos por el canal o por la comunidad, no automáticos)?
const capC = oc.__caps || (oc.__caps = {});
async function capsEs(id) {
  if (capC[id] !== undefined) return capC[id];
  const h = await fetch(`https://www.youtube.com/watch?v=${id}&hl=es`, { headers: { ...UA, 'Accept-Language': 'es' } }).then((r) => r.text()).catch(() => '');
  const m = h.match(/"captionTracks":(\[.*?\])/); let ok = false;
  if (m) { try { ok = JSON.parse(m[1]).some((t) => /^es/.test(t.languageCode) && t.kind !== 'asr'); } catch { ok = /"languageCode":"es/.test(m[1]); } }
  capC[id] = ok; await sleep(400); return ok;
}
const OFFICIAL = JSON.parse(fs.readFileSync('scripts/yt-official.json', 'utf8'));
const ok = new Set(OFFICIAL.map((x) => x.toLowerCase()));
const keep = [...byFilm.values()].filter((f) => f.videos.some((v) => oc[v.yt] && ok.has(String(oc[v.yt].a || '').toLowerCase())));
const det = await details(keep.map((f) => f.id)); keep.forEach((f) => Object.assign(f, det[f.id] || {}));
const out = [];
for (const f of keep) {
  const vs = f.videos.filter((v) => oc[v.yt] && ok.has(String(oc[v.yt].a || '').toLowerCase()));
  if (!vs.length) continue;
  // Regla del español: audio en español, sin diálogos, o subtítulos en español en YouTube
  const filmEs = (f.langs || []).includes('Q1321'), mute = (f.langs || []).includes('Q22282939');
  for (const v of vs) { v.es = v.lang === 'Q1321' || filmEs; if (!v.es && !mute) v.subEs = await capsEs(v.yt); }
  const good = vs.filter((v) => v.es || v.subEs || mute); if (!good.length) continue;
  vs.length = 0; vs.push(...good);
  // primero el vídeo en español, luego el más largo
  vs.sort((a, b) => (b.lang === 'Q1321' ? 1 : 0) - (a.lang === 'Q1321' ? 1 : 0) || (b.dur || 0) - (a.dur || 0));
  out.push({ id: `wd-${f.id}`, src: 'wd', wdId: f.id, type: 'movie', title: f.title, year: f.year, links: f.links, enTitle: f.enTitle, esTitle: f.esTitle, tmdbId: f.tmdbId,
    mute, yt: vs.map((v) => ({ id: v.yt, ch: oc[v.yt].a, es: !!v.es, subEs: !!v.subEs, mute, min: v.dur ? Math.round(v.dur / 60) : null })), short: vs[0].dur != null && vs[0].dur < 40 * 60, poster: null });
}
fs.writeFileSync(CACHE, JSON.stringify(oc));
console.log(`De canales oficiales, reproducibles y en español o subtituladas: ${out.length}`);
// carteles (imagen principal de Wikipedia, vertical)
for (let i = 0; i < out.length; i += 50) {
  const ch = out.slice(i, i + 50).filter((x) => x.enTitle);
  const u = `https://en.wikipedia.org/w/api.php?action=query&format=json&prop=pageimages&piprop=thumbnail|original&pithumbsize=500&pilicense=any&redirects=1&titles=${encodeURIComponent(ch.map((x) => x.enTitle).join('|'))}`;
  const d = await fetch(u, { headers: UA }).then((r) => r.json()).catch(() => null); await sleep(900);
  const map = {}; (d?.query?.normalized || []).forEach((x) => { map[x.to] = x.from; }); (d?.query?.redirects || []).forEach((x) => { map[x.to] = map[x.from] || x.from; });
  for (const pg of Object.values(d?.query?.pages || {})) { const th = pg.thumbnail, o = pg.original; if (!th) continue; const t = map[pg.title] || pg.title; const it = ch.find((x) => x.enTitle === t); if (it && (o?.height || th.height) > (o?.width || th.width) * 1.1) it.poster = th.source; }
}
const adult = await adultIds(out.filter((x) => x.wdId).map((x) => x.wdId));
const final = out.filter((x) => x.poster && !adult.has(x.wdId)).sort((a, b) => b.links - a.links);
fs.writeFileSync(OUT, JSON.stringify(final));
console.log(`Hecho: ${final.length} películas (${final.filter((x) => x.short).length} cortos, ${final.filter((x) => x.yt[0].es).length} en español)`);
