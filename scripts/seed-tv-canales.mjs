// Pato TV: UN CANAL POR CREADOR o por programa (no mezclas): lo último que subió cada uno a su canal oficial de YouTube,
// incluidos sus programas y directos ya emitidos. En español (o con doblaje oficial), 720p o más y que se vea dentro de la app.
// Uso: node scripts/seed-tv-canales.mjs parte|todo <n° de grupo…>   → scripts/canales/<clave>.json
//      node scripts/seed-tv-canales.mjs unir                         → arma public/seed/tv/channels.json
import fs from 'node:fs';
const UA = { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/126 Safari/537.36', 'Accept-Language': 'es-ES,es;q=0.9' };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const secs = (t) => String(t).split(':').reduce((a, x) => a * 60 + +x, 0);
const { isAdult } = await import('../src/lib/archive.js');
const BAD = /#shorts?\b|tr[aá]iler|teaser|sorteo|giveaway|asmr|gore|suicid|onlyfans|\+18|sexy|sexo|porn|casino|apuesta|en blanco|standby/i;
const nrm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]/g, '');
// [nombre del canal en la tele, cómo buscarlo (nombre exacto o @usuario), opciones]
export const GROUPS = [
  ['Programas de fútbol', [['ESPN: F90, ESPN F12 y más', 'ESPN Fans', { min: 20, q: ['ESPN F90 programa completo', 'ESPN F12 programa completo', 'ESPN Fans programa completo'] }], ['TyC Sports: los programas', 'TyC Sports', { min: 15, q: ['TyC Sports programa completo', 'TyC Sports Sportia', 'TyC Sports Líbero'] }], ['DSports', 'DSPORTS', { min: 20 }], ['El Chiringuito de Jugones', 'El Chiringuito TV', { min: 5 }], ['AZZ · Flavio Azzaro', 'AZZ', { min: 10 }], ['Davoo Xeneize', 'Davoo Xeneize', { min: 8 }], ['La Cobra', 'LA COBRA', { min: 8 }], ['Jijantes · Gerard Romero', 'Jijantes FC', { min: 8 }], ['Gerard Romero', 'Gerard Romero', { min: 8 }], ['La Media Inglesa', 'La Media Inglesa', { min: 6 }], ['Punto Penal (Uruguay)', 'Punto Penal', { min: 5 }], ['Carrusel Deportivo', 'Carrusel Deportivo', { min: 5 }], ['Tiempo de Juego COPE', 'Tiempo de Juego COPE', { min: 5 }], ['FOX Deportes', 'FOX Deportes', { min: 12 }], ['ESPN Deportes: Fútbol Picante', 'ESPN Deportes', { min: 15 }], ['Claro Sports', 'Claro Sports', { min: 15 }], ['TUDN', 'TUDN', { min: 15 }], ['Kings League', 'Kings League', { min: 8 }], ['DjMaRiiO', 'DjMaRiiO', { min: 8 }], ['Post United', 'Post United', { min: 6 }], ['MARCA', 'MARCA', { min: 15 }], ['Diario AS', 'Diario AS', { min: 15 }], ['Picado TV', 'Picado TV', { min: 8 }], ['Bolavip', 'Bolavip', { min: 12 }], ['Última Pelota (Uruguay)', 'Última Pelota', { min: 5 }], ['Campeones: automovilismo', 'Campeones', { min: 8 }]]],
  ['Streamers y streaming', [['Ibai', 'Ibai'], ['TheGrefg', 'TheGrefg'], ['AuronPlay', 'auronplay'], ['El Rubius', 'elrubiusOMG'], ['Coscu', 'Coscu'], ['Spreen', 'Spreen'], ['Juan Guarnizo', 'JuanSGuarnizo'], ['Rivers', 'Rivers'], ['El Xokas', 'elxokas'], ['IlloJuan', 'IlloJuan'], ['Luzu TV', 'LUZU TV', { min: 15 }], ['OLGA', 'OLGA', { min: 15 }], ['Vorterix', 'VORTERIX', { min: 15 }], ['Blender', 'Blender', { min: 15 }], ['Gelatina', 'Gelatina', { min: 15 }], ['Bondi Live', 'Bondi Live', { min: 15 }], ['Carajo', 'CARAJO', { min: 15 }], ['Futurock', 'Futurock', { min: 15 }]]],
  ['Youtubers', [['HolaSoyGerman', 'HolaSoyGerman', { old: true, min: 3 }], ['MrBeast en español', 'MrBeast', { dub: true }], ['Luisito Comunica', 'Luisito Comunica'], ['Fede Vigevani', 'Fede Vigevani'], ['Ramilla de Aventura', 'ramilla de aventura'], ['Juega Germán', 'JuegaGerman'], ['Vegetta777', 'VEGETTA777'], ['Yo soy Plex', 'YoSoyPlex'], ['Mikecrack', 'Mikecrack'], ['Werevertumorro', 'werevertumorro', { min: 3 }], ['Te lo resumo', 'Te lo resumo así nomás'], ['Zoom F7: cine', 'ZoomF7'], ['Locos X el Asado', 'Locos X el Asado'], ['Paulina Cocina', 'Paulina Cocina', { min: 4 }], ['Nate Gentile', 'Nate Gentile'], ['Lethal Crysis', 'Lethal Crysis'], ['Zazza el italiano', 'Zazza el italiano'], ['The Wild Project', 'The Wild Project', { min: 20 }], ['Filo News y Caja Negra', 'Filo.news'], ['Marito Baracus', 'Marito Baracus']]],
  ['Viajes', [['Clavero', 'Clavero'], ['Alan x el mundo', 'alanxelmundo'], ['Drew Binsky en español', 'Drew Binsky', { dub: true }], ['Misias pero viajeras', 'Misias pero viajeras'], ['Antonio de viaje', 'ANTONIO DE VIAJE'], ['Ktraveling', 'Ktraveling'], ['Mochileros TV', 'Mochileros TV'], ['Viajando con Mirko', 'Viajando con Mirko'], ['Un Mundo Inmenso', 'Un Mundo Inmenso'], ['Jabiertzo: China', 'Jabiertzo'], ['Yellow Mellow', 'Yellow Mellow'], ['Sezar Blue', 'Sezar Blue'], ['Enrique Alex', 'Enrique Alex'], ['La Vida de Viaje', 'La vida de viaje'], ['Molinari Plus', 'Molinaripixel'], ['Camallerys Vlogs', 'Camallerys Vlogs']]],
  ['Misterio y terror', [['Dross', 'DrossRotzank'], ['Jason Thores', 'Jason Thores'], ['Lord Draugr', 'Lord Draugr'], ['Tenebris', 'Tenebris'], ['El Abismo', 'El Abismo'], ['Detrás de la Leyenda', 'Detrás de la Leyenda'], ['Relatos de la Noche', 'Relatos de la Noche'], ['Leyendas Legendarias', 'Leyendas Legendarias'], ['Mundo Desconocido', 'mundodesconocido'], ['Cuarto Milenio', 'Cuarto Milenio', { min: 4 }], ['Pepe y Teo', 'Extra Anormal'], ['VM Granmisterio', 'VM Granmisterio'], ['Voces Anónimas (Uruguay)', 'Voces Anónimas']]],
  ['Ciencia e historia', [['Jaime Altozano', 'Jaime Altozano'], ['Ter', 'Ter'], ['Date un Vlog', 'Date un Vlog'], ['QuantumFracture', 'QuantumFracture'], ['CdeCiencia', 'CdeCiencia'], ['Kurzgesagt en español', 'En Pocas Palabras – Kurzgesagt', { min: 5 }], ['Memorias de Pez', 'Memorias de Pez'], ['Bully Magnets', 'Bully Magnets - Historia Documental'], ['Pero eso es otra historia', 'Pero eso es otra Historia'], ['Academia Play', 'Academia Play', { min: 5 }], ['Visual Politik', 'VisualPolitik'], ['Robot de Platón', 'El Robot de Platón'], ['Veritasium en español', 'Veritasium en español'], ['El Traductor de Ingeniería', 'Lesics Español', { min: 4 }], ['Magnates', 'Magnates Media'], ['Dot CSV: inteligencia artificial', 'Dot CSV'], ['DW Documental', 'DW Documental', { min: 20 }]]],
];
// ritmo tranquilo: un pedido por vez y, si YouTube pide frenar (429), se espera lo que haga falta
async function page(u, t = 0) {
  await sleep(1500);
  const r = await fetch(u, { headers: UA, signal: AbortSignal.timeout(25000) }).catch(() => null);
  if (r && /google\.com\/sorry/.test(r.url)) throw new Error('YouTube pide verificación: se para acá');
  if (r?.status === 429) { if (t >= 4) throw new Error('YouTube pidió frenar'); const w = +(r.headers.get('retry-after') || 0) || 120 * (t + 1); console.log(`    (pausa de ${w}s)`); await sleep(w * 1000); return page(u, t + 1); }
  return r?.ok ? r.text() : '';
}
// ¿se puede ver dentro de la app? (consulta liviana)
const embeds = async (id) => { await sleep(250); const r = await fetch(`https://www.youtube.com/oembed?format=json&url=https://www.youtube.com/watch?v=${id}`, { headers: UA }).catch(() => null); return r?.ok ? true : r?.status === 401 || r?.status === 403 || r?.status === 404 ? false : null; };
const data = (html) => { const m = html.match(/var ytInitialData = (\{.*?\});<\/script>/s); try { return m ? JSON.parse(m[1]) : null; } catch { return null; } };
async function resolve(name) {
  if (name[0] === '@') return { title: name, url: '/' + name };
  const d = data(await page(`https://www.youtube.com/results?search_query=${encodeURIComponent(name)}&sp=EgIQAg%253D%253D`)); if (!d) return null;
  const found = []; JSON.stringify(d, (k, v) => { if (k === 'channelRenderer' && v?.channelId) found.push({ title: v.title?.simpleText || '', url: v.navigationEndpoint?.browseEndpoint?.canonicalBaseUrl || '', subs: v.videoCountText?.simpleText || '' }); return v; });
  const n = nrm(name);
  const m = found.find((c) => nrm(c.title) === n); if (m) return m;
  return found.slice(0, 4).find((c) => n.length > 5 && nrm(c.title).startsWith(n)) || (console.log(`    (¿${name}? vi: ${found.slice(0, 4).map((c) => c.title + ' ' + c.subs).join(' | ')})`), null);
}
function videos(html) {
  const d = data(html); if (!d) return []; const out = []; const seen = new Set();
  JSON.stringify(d, (k, v) => {
    if ((k === 'videoRenderer' || k === 'gridVideoRenderer') && v?.videoId && !seen.has(v.videoId)) { seen.add(v.videoId); const len = v.lengthText?.simpleText; if (len) out.push({ id: v.videoId, title: v.title?.runs?.map((r) => r.text).join('') || v.title?.simpleText || '', dur: secs(len) }); }
    if (k === 'lockupViewModel' && v?.contentId && v.contentType === 'LOCKUP_CONTENT_TYPE_VIDEO' && !seen.has(v.contentId)) { const js = JSON.stringify(v); const len = (js.match(/"text":"(\d{1,2}(?::\d{2}){1,2})"/) || [])[1]; if (len) { seen.add(v.contentId); out.push({ id: v.contentId, title: v.metadata?.lockupMetadataViewModel?.title?.content || '', dur: secs(len) }); } }
    return v;
  });
  return out;
}
async function info(id) {
  for (let t = 0; t < 2; t++) {
    const w = await page(`https://www.youtube.com/watch?v=${id}&hl=es`);
    const m = w.match(/var ytInitialPlayerResponse = (\{.*?\});(?:var|<\/script>)/s); if (!m) { await sleep(4000); continue; }
    let p; try { p = JSON.parse(m[1]); } catch { return null; }
    if (p.playabilityStatus?.status !== 'OK' || !p.playabilityStatus?.playableInEmbed) return { no: p.playabilityStatus?.status === 'OK' ? 'embed' : p.playabilityStatus?.status };
    const mf = p.microformat?.playerMicroformatRenderer || {};
    if (mf.isFamilySafe === false || p.videoDetails?.isLive) return { no: 'apto/vivo' };
    const f = p.streamingData?.adaptiveFormats || [];
    const h = Math.max(0, ...f.map((x) => x.height || +(x.qualityLabel || '').replace(/p.*/, '') || 0));
    const tracks = [...new Set(f.map((x) => x.audioTrack?.displayName).filter(Boolean))];
    const lang = (w.match(/"defaultAudioLanguage":"([a-z-]+)/i) || [])[1] || '';
    return { h, es: tracks.some((x) => /^espa[nñ]ol/i.test(x)), lang, author: p.videoDetails?.author || '' };
  }
  return { no: '?' };
}
const keyOf = (name) => 'cr-' + nrm(name).slice(0, 26);
const DIR = 'scripts/canales'; fs.mkdirSync(DIR, { recursive: true });
// Una sola búsqueda por creador («HD, del último año»), quedándose solo con lo que subió SU canal oficial
async function grab(cat, [name, find, o = {}]) {
  const file = `${DIR}/${keyOf(name)}.json`; if (fs.existsSync(file) || o.dub) return;
  const n = nrm(find), own = new Map(); const add = (html) => JSON.stringify(data(html) || {}, (k, v) => {
    if (k === 'videoRenderer' && v?.videoId && v.lengthText?.simpleText) {
      const who = v.ownerText?.runs?.[0]?.text || ''; const w = nrm(who); if (!(w === n || (n.length > 5 && w.startsWith(n)))) return v;
      const big = /VERIFIED/.test(JSON.stringify(v.ownerBadges || '')); const id = v.ownerText.runs[0].navigationEndpoint?.browseEndpoint?.canonicalBaseUrl || who;
      if (!own.has(id)) own.set(id, { who, big, l: new Map() });
      own.get(id).l.set(v.videoId, { id: v.videoId, title: v.title?.runs?.map((r) => r.text).join('') || '', dur: secs(v.lengthText.simpleText) });
    } return v; });
  for (const q of [find, ...(o.q || [find + ' completo'])]) { await sleep(5000); add(await page(`https://www.youtube.com/results?search_query=${encodeURIComponent(q)}&sp=${o.old ? 'EgIQAQ%253D%253D' : 'EgQIBRAB'}`)); }
  const ch = [...own.entries()].sort((a, b) => b[1].big - a[1].big || b[1].l.size - a[1].l.size)[0];
  if (!ch) return console.log(`✗ [${cat}] ${name}: no apareció`);
  const list = []; for (const v of ch[1].l.values()) {
    if (list.length >= 20 || v.dur < (o.min ?? 6) * 60 || v.dur > 240 * 60 || BAD.test(v.title) || isAdult(v.title)) continue;
    if ((await embeds(v.id)) === false) continue;
    list.push({ yt: v.id, title: v.title, dur: v.dur, ch: ch[1].who, es: 'audio', ads: true });
  }
  console.log(`${list.length >= 5 ? '✓' : '✗'} [${cat}] ${name} → ${ch[1].who} ${ch[0]} ${ch[1].big ? '✔' : ''}: ${list.length}/${ch[1].l.size} · ${list[0]?.title.slice(0, 55) || ''}`);
  if (list.length >= 5) fs.writeFileSync(file, JSON.stringify({ key: keyOf(name), name, es: 'audio', kids: false, ads: true, cat, items: list }));
}
const [mode, ...args] = process.argv.slice(2);
if (mode === 'bajar') for (const n of args.length ? args.map(Number) : GROUPS.keys()) for (const c of GROUPS[n][1]) await grab(GROUPS[n][0], c);
if (mode === 'unir') {
  // los canales que mezclaban creadores desaparecen: cada uno tiene ahora el suyo
  const OUT = ['yt-youtubers', 'yt-streamers', 'yt-buenos', 'yt-futbol-charla', 'yt-fede'];
  // mezclas que siguen un hilo: se quedan, dentro de su tema
  const TEMA = { 'yt-viajes': 'Viajes', 'yt-viajeros': 'Viajes', 'yt-misterio': 'Misterio y terror', 'yt-misterios2': 'Misterio y terror', 'yt-terror': 'Misterio y terror', 'yt-retos': 'Youtubers' };
  const F = 'public/seed/tv/channels.json'; let l = JSON.parse(fs.readFileSync(F, 'utf8')).filter((c) => !OUT.includes(c.key) && !c.key.startsWith('cr-')).map((c) => (TEMA[c.key] ? { ...c, cat: TEMA[c.key] } : c));
  const { LIST, keyOf: k2 } = await import('./seed-tv-canales2.mjs');
  const order = [...LIST.map(([c, n, , o = {}]) => [k2(n), o.cat || c]), ...GROUPS.flatMap(([c, cs]) => cs.map(([n]) => [keyOf(n), c]))];
  const DUP = ['cr-gerardromero']; // reemplazados por otro canal con más contenido
  const CATS = ['Programas de fútbol', 'Creadores de fútbol', 'Hinchadas y clubes', 'Deportes', 'Streamers y streaming', 'Youtubers', 'Viajes', 'Misterio y terror', 'Ciencia e historia'];
  const mine = [], done = new Set();
  for (const [k, c] of order) { const f = `${DIR}/${k}.json`; if (done.has(k) || DUP.includes(k) || !fs.existsSync(f)) continue; done.add(k); const d = JSON.parse(fs.readFileSync(f, 'utf8')); delete d.v; d.cat = c; d.items = d.items.filter((x) => /[a-z0-9]/i.test(x.title)); mine.push(d); }
  mine.sort((a, b) => CATS.indexOf(a.cat) - CATS.indexOf(b.cat));
  const at = l.findIndex((c) => c.key === 'yt-docs' || c.key === 'yt-futbol'); l.splice(at < 0 ? l.length : at, 0, ...mine);
  fs.writeFileSync(F, JSON.stringify(l.map((c, i) => ({ ...c, n: i + 1 })))); console.log('Total canales:', l.length, '· de creadores:', mine.length);
}
