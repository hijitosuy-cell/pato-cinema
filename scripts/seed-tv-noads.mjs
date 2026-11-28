// Pato TV sin publicidad: solo canales del Internet Archive (dominio público o licencia libre), sin YouTube.
// Arma canales nuevos (dibujos, cine mudo, documentales, series…) y conserva los que ya eran del Archive.
// Uso: node scripts/seed-tv-noads.mjs
import fs from 'node:fs';
process.on('unhandledRejection', (e) => console.log('aviso:', e?.message));
const UA = { 'User-Agent': 'PatoCinemaSeed/1.0 (personal, non-commercial)' };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const secs = (t) => String(t).split(':').reduce((a, x) => a * 60 + +x, 0);
const dur = (v) => { if (!v) return 0; const s = String(v); return s.includes(':') ? secs(s) : +s || 0; };
const RIP = /(dvd.?rip|tv.?rip|web.?rip|blu.?ray|bdrip|rarbg|\b(1080|720|540|480)p\b|y-?2-?mate|yt-?1s|laserdisc|\biso\b|x264)/i;
const SEX = /\b(sex|sexy|sexual|nude|nudist|erotic|porn|er[oó]tic|burlesque|stripper)/i;
const BAD = /trailer|tr[aá]iler|teaser|promo|commercial|anuncio|propaganda|nazi|hitler|blackface|minstrel/i;
const PD = '(year:[1880 TO 1965] OR licenseurl:(*creativecommons* OR *publicdomain*))';
const ES = 'language:(spa OR spanish OR Spanish)';

// es: 'audio' = hablado en español · 'mute' = sin diálogos (mudo o solo música) · 'sub' = con subtítulos
const NEW = [
  { key: 'dibujos-es', name: 'Dibujos animados en español', es: 'audio', kids: true, q: `(subject:(dibujos OR caricaturas OR "dibujos animados" OR cartoon OR cartoons OR animación OR animacion OR infantil) OR collection:(classic_cartoons OR animationandcartoons)) AND ${ES}`, min: 2, max: 60 },
  { key: 'western-es', name: 'Western en español', es: 'audio', q: `subject:(western OR vaqueros OR oeste) AND ${ES}`, min: 50, max: 160 },
  { key: 'terror-es', name: 'Terror y misterio en español', es: 'audio', q: `subject:(terror OR horror OR misterio OR mystery OR suspenso) AND ${ES}`, min: 50, max: 160 },
  { key: 'aventura-es', name: 'Aventuras en español', es: 'audio', q: `subject:(aventura OR aventuras OR adventure OR accion OR action) AND ${ES}`, min: 50, max: 160 },
  { key: 'mexicano-es', name: 'Cine mexicano clásico', es: 'audio', q: `subject:(mexico OR mexicano OR "cine mexicano" OR "época de oro") AND ${ES}`, min: 50, max: 160 },
  { key: 'espana-es', name: 'Cine de España', es: 'audio', q: `subject:(españa OR espana OR spain OR "cine español") AND ${ES}`, min: 50, max: 160 },
  { key: 'infantil-es', name: 'Cine infantil en español', es: 'audio', kids: true, q: `subject:(infantil OR niños OR children OR familia OR family OR animación OR animation) AND ${ES}`, min: 20, max: 140 },
  { key: 'series-es', name: 'Series clásicas en español', es: 'audio', q: `collection:(classic_tv OR television) AND ${ES}`, min: 15, max: 70 },
  { key: 'romance-es', name: 'Romance en español', es: 'audio', q: `subject:(romance OR romántica OR amor OR melodrama) AND ${ES}`, min: 50, max: 160 },
  { key: 'cine-es-2', name: 'Más cine en español', es: 'audio', q: `collection:(feature_films OR moviesandfilms OR opensource_movies) AND ${ES}`, min: 55, max: 180 },
  { key: 'dibujos-clasicos', name: 'Dibujos animados clásicos', es: 'mute', kids: true, q: 'collection:(classic_cartoons OR animationandcartoons) AND year:[1930 TO 1960]', min: 4, max: 20 },
  { key: 'historia', name: 'Historia en imágenes', es: 'mute', q: 'collection:(prelinger OR newsandpublicaffairs OR ephemera) AND subject:(history OR war OR "world war" OR historia)', min: 5, max: 60 },
  { key: 'docs-clasicos', name: 'Documentales clásicos', es: 'mute', q: 'collection:(prelinger OR feature_films OR documentaries) AND subject:(documentary OR documental) AND year:[1920 TO 1965]', min: 10, max: 90 },
  { key: 'dibujos-mudos', name: 'Dibujos clásicos sin palabras', es: 'mute', kids: true, q: 'collection:(classic_cartoons OR animationandcartoons) AND (year:[1900 TO 1932] OR subject:(silent OR "silent cartoon" OR "felix the cat" OR "koko" OR "out of the inkwell"))', min: 3, max: 15 },
  { key: 'comedia-muda', name: 'Genios de la comedia muda', es: 'mute', q: 'collection:(silent_films OR feature_films OR comedy_films) AND (title:(keaton OR "harold lloyd" OR chaplin OR "laurel" OR "hardy" OR "harry langdon") OR subject:("buster keaton" OR "harold lloyd" OR "charlie chaplin" OR "laurel and hardy" OR slapstick))', min: 10, max: 120 },
  { key: 'cine-mudo', name: 'Cine mudo', es: 'mute', q: 'collection:(silent_films) AND year:[1895 TO 1930]', min: 40, max: 200 },
  { key: 'docs-es', name: 'Documentales en español', es: 'audio', q: `mediatype:(movies) AND subject:(documental OR documentary OR documentales) AND ${ES}`, min: 15, max: 150 },
  { key: 'naturaleza', name: 'Naturaleza y ciencia', es: 'mute', q: 'collection:(prelinger) AND subject:(nature OR animals OR science OR ocean OR wildlife)', min: 5, max: 40 },
  { key: 'archivo', name: 'Archivo histórico', es: 'mute', q: 'collection:(prelinger OR newsandpublicaffairs) AND subject:(travel OR cities OR history OR transportation)', min: 5, max: 30 },
];

async function build(c, used) {
  const p = new URLSearchParams({ q: `mediatype:(movies) AND (${c.q}) AND ${PD} AND format:(h.264 OR MPEG4 OR "512Kb MPEG4" OR "h.264 IA")`, rows: '220', output: 'json' });
  ['identifier', 'title', 'year'].forEach((f) => p.append('fl[]', f)); p.append('sort[]', 'downloads desc');
  const docs = (await fetch(`https://archive.org/advancedsearch.php?${p}`, { headers: UA }).then((r) => r.json()).catch(() => null))?.response?.docs || [];
  const list = [];
  for (const d of docs) {
    if (list.length >= 30) break;
    const title = Array.isArray(d.title) ? d.title[0] : d.title;
    if (!title || used.has(d.identifier) || RIP.test(title) || RIP.test(d.identifier) || SEX.test(title) || BAD.test(title)) continue;
    const m = await fetch(`https://archive.org/metadata/${d.identifier}`, { headers: UA }).then((r) => r.json()).catch(() => null); await sleep(200);
    const vids = (m?.files || []).filter((f) => /\.mp4$/i.test(f.name) && dur(f.length) > 0 && !/512Kb/i.test(f.format || '') && /h\.264|^MPEG4$/i.test(f.format || ''));
    const best = vids.sort((a, b) => (/h\.264/i.test(b.format || '') - /h\.264/i.test(a.format || '')) || ((+b.height || 0) > 720 ? -1 : (+b.height || 0) - (+a.height || 0)))[0];
    if (!best) continue;
    const s = Math.round(dur(best.length)); if (s < c.min * 60 || s > c.max * 60) continue;
    used.add(d.identifier);
    list.push({ iaId: d.identifier, title: String(title).replace(/\s+/g, ' ').trim(), year: d.year ? +String(d.year).slice(0, 4) : null, dur: s, es: c.es, url: `https://archive.org/download/${d.identifier}/${encodeURIComponent(best.name).replace(/%2F/g, '/')}` });
  }
  console.log(`✓ ${c.name}: ${list.length} emisiones, ${(list.reduce((a, b) => a + b.dur, 0) / 3600).toFixed(1)} h`);
  return list;
}

const F = 'public/seed/tv/channels.json';
const cur = JSON.parse(fs.readFileSync(F, 'utf8'));
const keep = cur.filter((c) => !c.items.some((x) => x.yt)); // fuera YouTube (trae publicidad)
let dropped = 0;
for (const c of process.env.SKIPCHECK ? [] : keep) {
  const ok = [];
  for (const it of c.items) {
    if (!it.iaId) { ok.push(it); continue; }
    const m = await fetch(`https://archive.org/metadata/${it.iaId}`, { headers: UA }).then((r) => r.json()).catch(() => null); await sleep(120);
    const f = (m?.files || []).filter((f) => /\.mp4$/i.test(f.name) && !/512Kb/i.test(f.format || '') && /h\.264|^MPEG4$/i.test(f.format || '')).sort((a, b) => (/h\.264/i.test(b.format) - /h\.264/i.test(a.format)))[0];
    if (!f || m?.is_dark || m?.metadata?.access_restricted_item) { dropped++; continue; }
    ok.push({ ...it, url: `https://archive.org/download/${it.iaId}/${encodeURIComponent(f.name).replace(/%2F/g, '/')}` });
  }
  c.items = ok;
}
console.log('Emisiones quitadas por no reproducirse:', dropped);
keep.splice(0, keep.length, ...keep.filter((c) => c.items.length >= 4));
const used = new Set(keep.flatMap((c) => c.items.map((x) => x.iaId)));
const fresh = [];
for (const c of NEW) { if (keep.some((k) => k.key === c.key)) continue; const items = await build(c, used); if (items.length >= 5) fresh.push({ key: c.key, name: c.name, es: c.es, kids: !!c.kids, items }); }

// Orden: en español (dibujos primero), sin palabras, y después subtitulados
const rank = (c) => (c.es === 'audio' ? (c.kids ? 0 : 1) : c.es === 'mute' ? (c.kids ? 2 : 3) : 4);
const all = [...keep, ...fresh].sort((a, b) => rank(a) - rank(b));
const out = all.map((c, i) => ({ ...c, n: i + 1 }));
fs.writeFileSync(F, JSON.stringify(out));
console.log(`Hecho: ${out.length} canales sin publicidad (${out.filter((c) => c.es === 'audio').length} en español, ${out.filter((c) => c.es === 'mute').length} sin palabras, ${out.filter((c) => c.es === 'sub').length} subtitulados)`);
