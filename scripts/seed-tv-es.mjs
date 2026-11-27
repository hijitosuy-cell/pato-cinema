// Pato TV en español: canales con audio en español.
//  · Dibujos, series y cine de canales OFICIALES de YouTube (verificados: Pocoyó, Masha y el Oso, Los Pitufos…)
//  · Cine libre hablado en español del Internet Archive (dominio público o licencia libre)
// Los canales con subtítulos en español (audio en inglés) quedan después, marcados como «subtitulado».
// Uso: node scripts/seed-tv-es.mjs
import fs from 'node:fs';
process.on('unhandledRejection', (e) => console.log('aviso:', e?.message));
const UA = { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/126 Safari/537.36', 'Accept-Language': 'es-ES,es;q=0.9' };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const secs = (t) => String(t).split(':').reduce((a, x) => a * 60 + +x, 0);

const YT = [
  { key: 'dibujos', name: 'Dibujos animados', min: 6, handles: ['LosPitufosLATAM', 'GarfieldShowEspanol', 'WBKidsLatino', 'MashaOso', 'MashaOsoCASTELLANO'] },
  { key: 'peques', name: 'Para los más chicos', min: 6, handles: ['pocoyocapitulosenespanol', 'pocoyolatam', 'PeppaPigEspanolLatinoOficial', 'CaillouEspanol', 'TeletubbiesEspañolWildBrain', 'ThomasFriendsLatinoamérica', 'BobelConstructorenEspañol'] },
  { key: 'sin-palabras', name: 'Risas sin palabras', min: 6, handles: ['MrBean', 'Pingu'] },
  { key: 'chespirito', name: 'Chespirito', min: 10, handles: ['ChespiritoysusAmigos'] },
  { key: 'cine-mexicano', name: 'Cine mexicano', min: 60, handles: ['cinemexicanotv', 'CINEDEOROMEXICANO'] },
];
function parse(html) {
  const m = html.match(/var ytInitialData = (\{.*?\});<\/script>/s); if (!m) return [];
  const out = []; const seen = new Set();
  JSON.stringify(JSON.parse(m[1]), (k, v) => {
    if ((k === 'videoRenderer' || k === 'gridVideoRenderer') && v?.videoId && !seen.has(v.videoId)) {
      seen.add(v.videoId);
      const title = v.title?.runs?.map((r) => r.text).join('') || v.title?.simpleText || '';
      const len = v.lengthText?.simpleText;
      if (len) out.push({ id: v.videoId, title, dur: secs(len) });
    }
    // formato nuevo de YouTube (lockupViewModel)
    if (k === 'lockupViewModel' && v?.contentId && v.contentType === 'LOCKUP_CONTENT_TYPE_VIDEO' && !seen.has(v.contentId)) {
      const js = JSON.stringify(v);
      const len = (js.match(/"text":"(\d{1,2}(?::\d{2}){1,2})"/) || [])[1];
      const title = v.metadata?.lockupMetadataViewModel?.title?.content || '';
      if (len) { seen.add(v.contentId); out.push({ id: v.contentId, title, dur: secs(len) }); }
    }
    return v;
  });
  return out;
}
async function oembed(id) {
  const r = await fetch(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent('https://www.youtube.com/watch?v=' + id)}`).catch(() => null);
  return r?.ok ? r.json().catch(() => null) : null;
}
const BAD = /#shorts|en vivo|live|tr[aá]iler|teaser|avance|promo|karaoke|canci[oó]n|music video|juguetes|unboxing/i;
const ytChannels = [];
for (const c of YT) {
  const items = [];
  for (const h of c.handles) {
    const urls = [`https://www.youtube.com/@${encodeURIComponent(h)}/videos`, `https://www.youtube.com/@${encodeURIComponent(h)}/search?query=${encodeURIComponent(c.min >= 60 ? 'película completa' : 'capítulos completos')}`];
    const got = [];
    for (const u of urls) { const html = await fetch(u, { headers: UA }).then((r) => r.text()).catch(() => ''); got.push(...parse(html)); await sleep(800); }
    const seen = new Set(); let ok = 0;
    for (const v of got) {
      if (seen.has(v.id) || v.dur < c.min * 60 || v.dur > 4 * 3600 || BAD.test(v.title)) continue; seen.add(v.id);
      const o = await oembed(v.id); await sleep(200);
      if (!o) continue;
      items.push({ yt: v.id, title: v.title.replace(/\s*[|｜]\s*.*$/, '').trim() || v.title, dur: v.dur, ch: o.author_name, es: 'audio' }); ok++;
      if (ok >= 14) break;
    }
    console.log(`  ${c.name} · @${h}: ${ok}`);
  }
  // intercalar canales (no 10 capítulos seguidos del mismo)
  const by = {}; items.forEach((x) => (by[x.ch] ||= []).push(x)); const lists = Object.values(by); const mix = [];
  for (let i = 0; lists.some((l) => l[i]); i++) lists.forEach((l) => l[i] && mix.push(l[i]));
  console.log(`✓ ${c.name}: ${mix.length} emisiones, ${(mix.reduce((a, b) => a + b.dur, 0) / 3600).toFixed(1)} h`);
  if (mix.length >= 4) ytChannels.push({ key: c.key, name: c.name, kids: c.key === 'dibujos' || c.key === 'peques', items: mix });
}

// Internet Archive: cine libre con audio en español
const IA = [
  { key: 'cine-es', name: 'Cine en español', q: 'collection:(feature_films OR Film_Noir OR comedy_films OR sci-fi_horror)', min: 55 },
  { key: 'cine-ar', name: 'Cine argentino', q: 'collection:(feature_films) AND subject:(argentina OR argentino OR tango)', min: 55 },
  { key: 'comedia-es', name: 'Comedia en español', q: 'collection:(feature_films OR comedy_films) AND subject:(comedia OR comedy)', min: 50 },
  { key: 'drama-es', name: 'Drama en español', q: 'collection:(feature_films) AND subject:(drama OR melodrama)', min: 55 },
  { key: 'cortos-es', name: 'Cortos en español', q: 'collection:(short_films OR classic_cartoons OR animationandcartoons OR classic_tv)', min: 2, max: 50 },
];
const PD = 'language:(spa OR spanish OR Spanish) AND format:(h.264 OR MPEG4 OR "512Kb MPEG4" OR "h.264 IA") AND (year:[1880 TO 1965] OR licenseurl:(*creativecommons* OR *publicdomain*))';
const RIP = /(dvd.?rip|tv.?rip|web.?rip|blu.?ray|bdrip|rarbg|\b(1080|720|540|480)p\b|y-?2-?mate|yt-?1s|laserdisc|\biso\b|x264)/i;
const SEX = /\b(sex|sexy|sexual|nude|nudist|erotic|porn|er[oó]tic)/i;
const dur = (v) => { if (!v) return 0; const s = String(v); return s.includes(':') ? secs(s) : +s || 0; };
const used = new Set();
const iaChannels = [];
for (const c of IA) {
  const p = new URLSearchParams({ q: `mediatype:(movies) AND (${c.q}) AND ${PD}`, rows: '200', output: 'json' });
  ['identifier', 'title', 'year'].forEach((f) => p.append('fl[]', f)); p.append('sort[]', 'downloads desc');
  const docs = (await fetch(`https://archive.org/advancedsearch.php?${p}`, { headers: UA }).then((r) => r.json()).catch(() => null))?.response?.docs || [];
  const list = [];
  for (const d of docs) {
    if (list.length >= 24) break;
    const title = Array.isArray(d.title) ? d.title[0] : d.title;
    if (!title || used.has(d.identifier) || RIP.test(title) || RIP.test(d.identifier) || SEX.test(title)) continue;
    const m = await fetch(`https://archive.org/metadata/${d.identifier}`, { headers: UA }).then((r) => r.json()).catch(() => null); await sleep(250);
    const vids = (m?.files || []).filter((f) => /\.mp4$/i.test(f.name) && dur(f.length) > 0);
    const best = vids.sort((a, b) => (/h\.264/i.test(b.format || '') - /h\.264/i.test(a.format || '')) || ((+b.height || 0) > 720 ? -1 : (+b.height || 0) - (+a.height || 0)))[0];
    if (!best) continue;
    const s = Math.round(dur(best.length)); if (s < c.min * 60 || (c.max && s > c.max * 60) || s > 200 * 60) continue;
    used.add(d.identifier);
    list.push({ iaId: d.identifier, title: String(title).replace(/\s+/g, ' ').trim(), year: d.year ? +String(d.year).slice(0, 4) : null, dur: s, es: 'audio', url: `https://archive.org/download/${d.identifier}/${encodeURIComponent(best.name).replace(/%2F/g, '/')}` });
  }
  console.log(`✓ ${c.name}: ${list.length} emisiones`);
  if (list.length >= 5) iaChannels.push({ key: c.key, name: c.name, items: list });
}

// Programación final: primero todo lo hablado en español, después lo subtitulado
const OLD = 'public/seed/tv/channels.json';
const old = JSON.parse(fs.readFileSync(OLD, 'utf8')).filter((c) => !c.es);
const out = [];
let n = 1;
for (const c of [...ytChannels, ...iaChannels]) out.push({ n: n++, key: c.key, name: c.name, es: 'audio', kids: !!c.kids, items: c.items });
for (const c of old) out.push({ ...c, n: n++, name: c.name.replace(/\s*· subtitulad[oa]$/i, '') + ' · subtitulado', es: 'sub' });
fs.writeFileSync(OLD, JSON.stringify(out));
console.log(`Hecho: ${ytChannels.length + iaChannels.length} canales en español y ${old.length} subtitulados`);
