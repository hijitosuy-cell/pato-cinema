// Más películas y cortos que se ven DENTRO de la app, de forma legal:
process.on('uncaughtException', (e) => console.log('aviso:', e.message)); process.on('unhandledRejection', (e) => console.log('aviso:', e?.message));
//   · Wikimedia Commons (P10: vídeo de dominio público / licencia libre) → nuestro reproductor
//   · Vimeo (P4015), NFB – National Film Board of Canada (P4606), Dailymotion (P11731) → reproductor incrustado
//   · Library of Congress – National Screening Room → nuestro reproductor
// Regla del español: entra si su idioma es español, si no tiene diálogos, o si hay subtítulos en español
// (o en inglés, que luego se traducen con scripts/seed-subs.py --commons).
// Resultado: public/seed/watch.json
// Uso: node scripts/seed-watch.mjs
import fs from 'node:fs';
const UA = { 'User-Agent': 'PatoCinemaSeed/1.0 (personal, non-commercial)' };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const OUT = 'public/seed/watch.json';
const ES = 'Q1321', NOLANG = 'Q22282939';

import { sparql, details, adultIds } from './wd-details.mjs';
const v = (b, k) => b[k]?.value;
const q = (x) => x?.split('/').pop();

// 1) Wikidata: obras con vídeo en Commons, Vimeo, NFB o Dailymotion (una consulta ligera por fuente)
const films = new Map();
const get = (id) => { if (!films.has(id)) films.set(id, { id, files: new Set(), vimeo: new Set(), nfb: new Set(), dm: new Set() }); return films.get(id); };
for (const [prop, key] of [['P10', 'files'], ['P4015', 'vimeo'], ['P4606', 'nfb'], ['P11731', 'dm']]) {
  const rows = await sparql(`SELECT ?f ?v WHERE { ?f wdt:${prop} ?v ; wdt:P31/wdt:P279? wd:Q11424 . }`);
  for (const b of rows) { const val = key === 'files' ? decodeURIComponent(v(b, 'v').split('Special:FilePath/')[1]) : v(b, 'v'); get(q(v(b, 'f')))[key].add(val); }
  await sleep(2000);
}
const det = await details([...films.keys()]);
for (const f of films.values()) { const d = det[f.id] || {}; Object.assign(f, d, { langs: new Set(d.langs || []) }); if (!f.title) films.delete(f.id); }
console.log(`Obras en Wikidata con vídeo: ${films.size}`);
const spanishOk = (f) => f.langs.has(ES) || f.langs.has(NOLANG);

// 2) Commons: subtítulos disponibles (TimedText) y versión ligera para el móvil
async function commonsInfo(names) {
  const out = {};
  for (let i = 0; i < names.length; i += 40) {
    const ch = names.slice(i, i + 40);
    const u = `https://commons.wikimedia.org/w/api.php?action=query&format=json&formatversion=2&prop=videoinfo&viprop=url|size|mime|derivatives|timedtext&titles=${encodeURIComponent(ch.map((n) => 'File:' + n).join('|'))}`;
    const d = await fetch(u, { headers: UA }).then((r) => r.json()).catch(() => null); await sleep(600);
    for (const pg of d?.query?.pages || []) {
      const vi = pg.videoinfo?.[0]; if (!vi) continue;
      const langs = new Set((vi.timedtext || []).map((t) => t.srclang));
      const der = (vi.derivatives || []).filter((x) => /webm|mp4/.test(x.type || '')).map((x) => ({ src: x.src, h: +x.height || 0, type: x.type }));
      const pick = der.filter((x) => x.h && x.h <= 720).sort((a, b) => b.h - a.h)[0] || der[0];
      out[pg.title.replace(/^File:/, '').replace(/ /g, '_')] = { dur: +vi.duration || 0, url: vi.url, small: pick?.src || null, mime: vi.mime, size: vi.size, es: langs.has('es'), en: langs.has('en'), h: pick?.h || null };
    }
  }
  return out;
}
const allFiles = [...films.values()].flatMap((f) => [...f.files]).map((n) => n.replace(/ /g, '_'));
const ci = await commonsInfo(allFiles);

// 3) Comprobar que Vimeo / NFB / Dailymotion siguen en línea y se pueden incrustar
async function okUrl(u, json = true) { const r = await fetch(u, { headers: UA, signal: AbortSignal.timeout(15000) }).catch(() => null); if (!r || !r.ok) return null; return json ? r.json().catch(() => null) : (r.body?.cancel?.().catch(() => {}), true); }

const out = [];
for (const f of films.values()) {
  const src = [];
  for (const n0 of f.files) {
    const n = n0.replace(/ /g, '_'); const c = ci[n]; if (!c) continue;
    if (!spanishOk(f) && !c.es && !c.en) continue;
    // Commons guarda también tráileres y fragmentos (de dominio público) de películas que no lo son:
    // solo vale si el archivo dura casi lo mismo que la obra (o 40 min si no se sabe cuánto dura)
    if (/trailer|tr[aá]iler|teaser|clip|excerpt|fragment|scene|escena|avance/i.test(n)) continue;
    const need = f.min ? f.min * 60 * 0.8 : 40 * 60;
    if (!c.dur || c.dur < need) continue;
    src.push({ kind: 'commons', file: n, url: c.small || c.url, full: c.url, h: c.h, es: c.es || f.langs.has(ES), enSub: !c.es && c.en, mute: f.langs.has(NOLANG) });
  }
  if (spanishOk(f)) {
    for (const id of f.vimeo) { const d = await okUrl(`https://vimeo.com/api/oembed.json?url=${encodeURIComponent('https://vimeo.com/' + id)}`); if (d) src.push({ kind: 'vimeo', id, ch: d.author_name, es: f.langs.has(ES), mute: f.langs.has(NOLANG) }); await sleep(150); }
    for (const id of f.nfb) { const ok = await okUrl(`https://www.nfb.ca/film/${id}/embed/player/`, false); if (ok) src.push({ kind: 'nfb', id, ch: 'National Film Board of Canada', es: f.langs.has(ES), mute: f.langs.has(NOLANG) }); await sleep(150); }
    for (const id of f.dm) { const d = await okUrl(`https://www.dailymotion.com/services/oembed?url=${encodeURIComponent('https://www.dailymotion.com/video/' + id)}`); if (d) src.push({ kind: 'dm', id, ch: d.author_name, es: f.langs.has(ES), mute: f.langs.has(NOLANG) }); await sleep(150); }
  }
  if (!src.length) continue;
  out.push({ id: `wd-${f.id}`, src: 'wd', wdId: f.id, type: 'movie', title: f.title, year: f.year, links: f.links, enTitle: f.enTitle, esTitle: f.esTitle, tmdbId: f.tmdbId,
    short: f.min != null ? f.min < 40 : null, mute: f.langs.has(NOLANG), watch: src, poster: null });
}
console.log(`Con fuente válida y en español / sin diálogos / con subtítulos: ${out.length}`);

// 4) Library of Congress – National Screening Room (dominio público): sin diálogos o en español
const loc = [];
for (let page = 1; page <= 12; page++) {
  const d = await fetch(`https://www.loc.gov/collections/national-screening-room/?fo=json&c=100&sp=${page}`, { headers: UA }).then((r) => r.json()).catch(() => null); await sleep(1500);
  const res = d?.results || []; if (!res.length) break;
  for (const it of res) {
    const lang = (it.language || []).join(' ').toLowerCase();
    const silent = /silent/i.test(JSON.stringify(it.subject || []) + JSON.stringify(it.genre || []));
    const spanish = /spanish|español/.test(lang);
    if (!spanish && !(silent && !/intertitle/i.test(JSON.stringify(it.notes || it.description || '')))) continue;
    loc.push({ url: it.url, id: it.id, title: it.title, year: it.date ? +String(it.date).slice(0, 4) : null, image: (it.image_url || []).slice(-1)[0] || null, spanish });
  }
}
// archivo de vídeo de cada ítem
for (const l of loc) {
  const d = await fetch(`${l.id.replace(/\/$/, '')}/?fo=json`, { headers: UA }).then((r) => r.json()).catch(() => null); await sleep(700);
  const files = (d?.resources || []).flatMap((r) => (r.files || []).flat()).filter((x) => /video\/mp4/.test(x.mimetype || '') && x.url);
  const best = files.sort((a, b) => (b.height || 0) - (a.height || 0)).find((x) => (x.height || 480) <= 720) || files[0];
  if (!best) continue;
  out.push({ id: `loc-${l.id.split('/').filter(Boolean).pop()}`, src: 'loc', type: 'movie', title: l.title.replace(/\s*\/.*$/, '').replace(/\.$/, ''), year: l.year, links: 0, short: true, mute: !l.spanish,
    watch: [{ kind: 'loc', url: best.url, es: l.spanish, mute: !l.spanish, ch: 'Library of Congress' }], poster: l.image?.split('#')[0] || null, free: true });
}

// 5) Carteles (Wikipedia, verticales); si no hay, se usa la imagen de la LoC o queda la carátula con el título
const need = out.filter((x) => !x.poster && x.enTitle);
for (let i = 0; i < need.length; i += 50) {
  const ch = need.slice(i, i + 50);
  const u = `https://en.wikipedia.org/w/api.php?action=query&format=json&prop=pageimages&piprop=thumbnail|original&pithumbsize=500&pilicense=any&redirects=1&titles=${encodeURIComponent(ch.map((x) => x.enTitle).join('|'))}`;
  const d = await fetch(u, { headers: UA }).then((r) => r.json()).catch(() => null); await sleep(900);
  const map = {}; (d?.query?.normalized || []).forEach((x) => { map[x.to] = x.from; }); (d?.query?.redirects || []).forEach((x) => { map[x.to] = map[x.from] || x.from; });
  for (const pg of Object.values(d?.query?.pages || {})) { const th = pg.thumbnail, o = pg.original; if (!th) continue; const t = map[pg.title] || pg.title; const it = ch.find((x) => x.enTitle === t); if (it && (o?.height || th.height) > (o?.width || th.width) * 1.1) it.poster = th.source; }
}
// Commons: si no hay cartel, un fotograma del propio vídeo (los cortos antiguos rara vez tienen cartel)
for (const x of out) if (!x.poster) { const c = x.watch.find((w) => w.kind === 'commons'); if (c) x.poster = `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(c.file)}?width=330`; }
const adult = await adultIds(out.filter((x) => x.wdId).map((x) => x.wdId));
const final = out.filter((x) => x.poster && !adult.has(x.wdId)).sort((a, b) => b.links - a.links);
fs.writeFileSync(OUT, JSON.stringify(final));
const by = (k) => final.filter((x) => x.watch.some((w) => w.kind === k)).length;
console.log(`Hecho: ${final.length} obras · Commons ${by('commons')} · Vimeo ${by('vimeo')} · NFB ${by('nfb')} · Dailymotion ${by('dm')} · LoC ${by('loc')} · cortos ${final.filter((x) => x.short).length}`);
