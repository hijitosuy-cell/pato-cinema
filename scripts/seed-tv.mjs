// Programación de Pato TV: canales con películas y series completas de dominio público (Internet Archive).
// Guarda public/seed/tv/channels.json con la duración real de cada vídeo para emitir «en vivo».
// Uso: node scripts/seed-tv.mjs
import fs from 'node:fs';
const UA = { 'User-Agent': 'PatoCinemaSeed/1.0 (personal, non-commercial)' };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export const CHANNELS = [
  { n: 1, key: 'clasicos', name: 'Clásicos', q: 'collection:(feature_films) AND NOT subject:(horror OR western OR cartoon)', min: 60 },
  { n: 2, key: 'terror', name: 'Terror', q: '(collection:(sci-fi_horror) OR collection:(feature_films)) AND subject:(horror)', min: 50 },
  { n: 3, key: 'scifi', name: 'Ciencia ficción', q: '(collection:(sci-fi_horror) OR collection:(feature_films)) AND subject:(science fiction OR sci-fi)', min: 50 },
  { n: 4, key: 'noir', name: 'Cine negro', q: 'collection:(Film_Noir) OR (collection:(feature_films) AND subject:("film noir" OR noir))', min: 50 },
  { n: 5, key: 'comedia', name: 'Comedia', q: 'collection:(comedy_films) OR (collection:(feature_films) AND subject:(comedy))', min: 40 },
  { n: 6, key: 'western', name: 'Western', q: 'collection:(feature_films) AND subject:(western)', min: 45 },
  { n: 7, key: 'mudo', name: 'Cine mudo', q: 'collection:(silent_films)', min: 30 },
  { n: 8, key: 'dibujos', name: 'Dibujos animados', q: 'collection:(classic_cartoons)', min: 4, max: 30 },
  { n: 9, key: 'series', name: 'Series clásicas', q: 'collection:(classic_tv)', min: 15, max: 70 },
  { n: 10, key: 'espanol', name: 'Cine en español', q: '(collection:(feature_films) OR collection:(Film_Noir) OR collection:(sci-fi_horror) OR collection:(silent_films)) AND (language:(spa OR Spanish OR español OR castellano) OR title:("spanish subtitles" OR subtitulos OR subtítulos OR castellano OR "en español"))', min: 40 },
  { n: 11, key: 'aventuras', name: 'Aventuras', q: 'collection:(feature_films) AND subject:(adventure)', min: 50 },
  { n: 12, key: 'musicales', name: 'Musicales', q: 'collection:(feature_films) AND subject:(musical)', min: 50 },
  { n: 13, key: 'policiaco', name: 'Policiaco', q: 'collection:(feature_films) AND subject:(crime OR detective OR mystery)', min: 50 },
  { n: 14, key: 'belico', name: 'Cine bélico', q: 'collection:(feature_films) AND subject:(war)', min: 50 },
  { n: 15, key: 'artes-marciales', name: 'Artes marciales', q: 'collection:(feature_films) AND subject:(kung fu OR martial arts OR karate)', min: 50 },
  { n: 16, key: 'romance', name: 'Romance', q: 'collection:(feature_films) AND subject:(romance)', min: 50 },
  { n: 17, key: 'documentales', name: 'Documentales', q: '(collection:(feature_films) OR collection:(prelinger)) AND subject:(documentary)', min: 25 },
  { n: 18, key: 'seriales', name: 'Seriales de matiné', q: 'collection:(serials) OR (collection:(feature_films) AND subject:(serial))', min: 12, max: 60 },
  // Canales de series: capítulos completos de la televisión clásica de dominio público
  { n: 19, key: 'tv-comedia', name: 'Series de comedia', q: 'collection:(classic_tv) AND subject:(comedy OR sitcom)', min: 18, max: 60, series: true },
  { n: 20, key: 'tv-detectives', name: 'Series de detectives', q: 'collection:(classic_tv) AND subject:(detective OR crime OR mystery OR police)', min: 20, max: 70, series: true },
  { n: 21, key: 'tv-western', name: 'Series del Oeste', q: 'collection:(classic_tv) AND subject:(western)', min: 20, max: 70, series: true },
  { n: 22, key: 'tv-scifi', name: 'Series de ciencia ficción', q: 'collection:(classic_tv) AND subject:(science fiction OR sci-fi OR space)', min: 18, max: 70, series: true },
  { n: 23, key: 'tv-aventuras', name: 'Series de aventuras', q: 'collection:(classic_tv) AND subject:(adventure OR action)', min: 18, max: 70, series: true },
  { n: 24, key: 'tv-drama', name: 'Dramas y misterio', q: 'collection:(classic_tv) AND subject:(drama OR anthology OR suspense)', min: 20, max: 70, series: true },
  { n: 25, key: 'tv-infantil', name: 'Series infantiles', q: '(collection:(classic_tv) AND subject:(kids OR children OR cartoon OR animation)) OR collection:(classic_cartoons)', min: 5, max: 40, series: true },
];
// Solo colecciones curadas de dominio público y nada que huela a copia ripeada
const OK_COL = new Set(['feature_films', 'silent_films', 'sci-fi_horror', 'Film_Noir', 'comedy_films', 'classic_tv', 'classic_cartoons', 'serials', 'prelinger', 'SciFi_Horror', 'film_noir']);
const RIP = /(dvd.?rip|tv.?rip|web.?rip|blu.?ray|bdrip|rarbg|\b(1080|720|540|480)p\b|y-?2-?mate|yt-?1s|laserdisc|\biso\b|lat-mx|x264|h264|\blat\b|audio latino|doblaje)/i;
const BAD = /\b(sex|sexy|sexual|sexuellement|nude|nudist|erotic|porn|lust|pleasure|trailer|preview|teaser)\b/i;
const dur = (v) => { if (!v) return 0; const s = String(v); if (s.includes(':')) return s.split(':').reduce((a, b) => a * 60 + +b, 0); return +s || 0; };

async function json(url) {
  for (let a = 0; a < 4; a++) {
    try { const r = await fetch(url, { headers: UA }); if (r.ok) return await r.json(); if (r.status === 429) await sleep(15000); } catch {}
    await sleep(2000 * (a + 1));
  }
  return null;
}

const out = [];
for (const ch of CHANNELS) {
  const p = new URLSearchParams({ q: `mediatype:(movies) AND (${ch.q})`, rows: '300', output: 'json' });
  ['identifier', 'title', 'year', 'date', 'downloads', 'collection', 'licenseurl'].forEach((f) => p.append('fl[]', f));
  p.append('sort[]', 'downloads desc');
  const docs = (await json(`https://archive.org/advancedsearch.php?${p}`))?.response?.docs || [];
  const list = [];
  for (const d of docs) {
    if (list.length >= 28) break;
    const title = Array.isArray(d.title) ? d.title[0] : d.title;
    if (!title || BAD.test(title) || RIP.test(title) || RIP.test(d.identifier)) continue;
    const cols = [].concat(d.collection || []); if (!cols.some((c) => OK_COL.has(c))) continue;
    // Dominio público de verdad: obras de 1965 o antes, o con licencia libre declarada (Creative Commons)
    const yr = +String(d.year || d.date || '').slice(0, 4) || +((String(title).match(/\b(19[0-9]\d)\b/) || [])[1] || 0);
    const lic = /creativecommons|publicdomain/i.test(String(d.licenseurl || ''));
    if (!lic && !(yr && yr <= 1965)) continue;
    const m = await json(`https://archive.org/metadata/${d.identifier}`); await sleep(250);
    if (!m?.files) continue;
    const vids = m.files.filter((f) => /\.mp4$/i.test(f.name) && dur(f.length) > 0);
    const best = vids.sort((a, b) => (/h\.264/i.test(b.format || '') - /h\.264/i.test(a.format || '')) || ((+b.height || 0) > 720 ? -1 : (+b.height || 0) - (+a.height || 0)))[0];
    if (!best) continue;
    const secs = Math.round(dur(best.length)); const mins = secs / 60;
    if (mins < ch.min || (ch.max && mins > ch.max) || mins > 200) continue;
    list.push({ iaId: d.identifier, title: String(title).replace(/\s+/g, ' ').trim(), year: d.year ? +String(d.year).slice(0, 4) : null, dur: secs, url: `https://archive.org/download/${d.identifier}/${encodeURIComponent(best.name).replace(/%2F/g, '/')}` });
  }
  console.log(`✓ Canal ${ch.n} ${ch.name}: ${list.length} emisiones, ${(list.reduce((a, b) => a + b.dur, 0) / 3600).toFixed(1)} h`);
  if (list.length >= 6) out.push({ n: ch.n, key: ch.key, name: ch.name, series: !!ch.series, items: list }); else console.log('   (canal omitido: pocas emisiones libres)');
}
fs.mkdirSync('public/seed/tv', { recursive: true });
fs.writeFileSync('public/seed/tv/channels.json', JSON.stringify(out));
console.log('Hecho');
