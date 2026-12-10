// Pato TV: canales armados con lo MÁS VISTO de YouTube, solo de cuentas oficiales:
// youtubers clásicos (cada uno desde su propio canal), terror e historias, partidos completos que suben las ligas,
// y música por género desde los canales oficiales de los artistas (insignia de artista verificado).
// Siempre en español (o con el doblaje oficial al español), en 720p o más y que dejen verse dentro de la app.
// Uso: node scripts/seed-tv-search.mjs [clave …]
import fs from 'node:fs';
const UA = { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/126 Safari/537.36', 'Accept-Language': 'es-ES,es;q=0.9' };
const secs = (t) => String(t).split(':').reduce((a, x) => a * 60 + +x, 0);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const { isAdult } = await import('../src/lib/archive.js');
const BAD = /#shorts|podcast|en vivo|\blive\b|directo|tr[aá]iler|teaser|sorteo|giveaway|asmr|gore|cad[aá]ver|suicid|perturbador|deep ?web|onlyfans|\+18|sexy|twerk|lyric video|letra\)|\(audio\)|visualizer|visualiser/i;
// owners: nombre exacto del canal oficial (o artista verificado); dub: solo si trae audio doblado al español
const YT = (name, extra = {}) => ({ q: [name], owner: name, ...extra });
const CH = [
  { key: 'yt-youtubers', name: 'Youtubers clásicos', cat: 'Creadores', per: 7, min: 3, max: 40,
    from: [YT('elrubiusOMG'), YT('HolaSoyGerman.', { q: ['HolaSoyGerman'] }), YT('JuegaGerman'), YT('VEGETTA777', { q: ['Vegetta777'] }), YT('Willyrex'), YT('AuronPlay'), YT('Fernanfloo'), YT('LosPolinesios'), YT('Werever2morro', { q: ['Werevertumorro'] }), YT('enchufetv'), YT('Luisito Comunica'), YT('MrBeast', { dub: true }), YT('Smosh', { dub: true })] },
  { key: 'yt-terror', name: 'Terror e historias', cat: 'Creadores', per: 10, min: 8, max: 120,
    from: [YT('DrossRotzank', { q: ['DrossRotzank', 'Dross historias de terror'] }), YT('Mundo Desconocido'), YT('Jason Thores'), YT('Historias Innecesarias', { q: ['Historias Innecesarias'] }), YT('Relatos de la Noche', { q: ['Relatos de la Noche'] })] },
  { key: 'yt-futbol', name: 'Fútbol: partidos completos', cat: 'Deportes', per: 40, min: 80, max: 200, re: /partido completo|completo/i,
    from: [{ q: ['partido completo', 'LALIGA partido completo', 'El Clásico partido completo', 'Real Madrid partido completo', 'Barcelona partido completo', 'Atlético partido completo'], owner: 'LALIGA EA SPORTS' }] },
  { key: 'yt-musica-reggaeton', name: 'Reggaetón', cat: 'Música', per: 50, min: 2, max: 8, artist: true, from: [{ q: ['reggaeton video oficial', 'reggaeton', 'perreo video oficial', 'reggaeton 2025 video oficial'] }] },
  { key: 'yt-musica-trap', name: 'Trap latino', cat: 'Música', per: 50, min: 2, max: 8, artist: true, from: [{ q: ['trap latino video oficial', 'trap argentino video oficial', 'trap español video oficial', 'trap latino'] }] },
  { key: 'yt-musica-rap', name: 'Rap en español', cat: 'Música', per: 3, min: 2, max: 10, artists: ['Canserbero', 'Zeballos', 'Acru', 'Lil Supa', 'Apache', 'Vico C', 'Nach', 'Aposento Alto', 'El Philippe', 'Redimi2', 'Funky', 'Alex Zurdo', 'Manny Montes', 'Musiko', 'Sharif', 'Tote King', 'Arianna Puello', 'Rxnde Akozta', 'Residente', 'Calle 13', 'Porta', 'Nach', 'Kase.O', 'Violadores del Verso', 'SFDK', 'Mala Rodríguez', 'Ana Tijoux', 'Akapellah', 'Cartel de Santa', 'C-Kan', 'Santa Fe Klan', 'Duki', 'Paulo Londra', 'Trueno', 'Wos', 'Nicki Nicole', 'Bizarrap', 'Natos y Waor', 'Lefty SM', 'Alemán', 'Gera MX'] },
  { key: 'yt-musica-alabanza', name: 'Alabanza y adoración', cat: 'Música', per: 3, min: 3, max: 15, artists: ['Marcos Witt', 'Jesús Adrián Romero', 'Marco Barrientos', "Christine D'Clario", 'Miel San Marcos', 'Barak', 'Alex Campos', 'Danilo Montero', 'Generación 12', 'Evan Craft', 'Hillsong en Español', 'Su Presencia', 'Julio Melgar', 'Averly Morillo', 'Ingrid Rosario', 'Marcela Gándara', 'Lilly Goodman', 'Kike Pavón', 'Rojo', 'Tercer Cielo', 'Rescate', 'Jaime Murrell', 'Juan Carlos Alvarado', 'Coalo Zamorano', 'Twice Música', 'Montesanto', 'Torre Fuerte', 'Abel Zavala', 'Ricardo Rodríguez', 'Vino Nuevo', 'Un Corazón', 'Living'] },
  { key: 'yt-rap-extra', name: 'extra', cat: 'Música', per: 3, min: 2, max: 10, artists: ['Zeballos', 'Acru', 'Dillom', 'Under MC'] },
  { key: 'yt-musica-rap-en', name: 'Rap en inglés', cat: 'Música', per: 3, min: 2, max: 10, lang: 'any', artists: ['Eminem', '2Pac', 'Notorious BIG', 'Dr. Dre', 'Snoop Dogg', '50 Cent', 'Ice Cube', 'Nas', 'Jay-Z', 'Kanye West', 'Kendrick Lamar', 'Drake', 'J. Cole', 'Travis Scott', 'Lil Wayne', 'Nicki Minaj', 'Outkast', 'Wu-Tang Clan', 'Missy Elliott', 'Busta Rhymes', 'Run DMC', 'Beastie Boys', 'Cypress Hill', 'Coolio', 'Mac Miller', 'ASAP Rocky'] },
  { key: 'yt-musica-pop', name: 'Pop latino', cat: 'Música', per: 50, min: 2, max: 8, artist: true, from: [{ q: ['pop latino video oficial', 'pop en español video oficial', 'baladas pop en español video oficial'] }] },
  { key: 'yt-musica-rock', name: 'Rock en español', cat: 'Música', per: 50, min: 2, max: 9, artist: true, from: [{ q: ['rock en español video oficial', 'rock nacional argentino video oficial', 'rock uruguayo video oficial', 'rock latino video oficial'] }] },
  { key: 'yt-musica-cumbia', name: 'Cumbia y cuarteto', cat: 'Música', per: 50, min: 2, max: 8, artist: true, from: [{ q: ['cumbia video oficial', 'cumbia villera video oficial', 'cuarteto video oficial', 'cumbia uruguaya video oficial', 'cumbia 420 video oficial'] }] },
  { key: 'yt-musica-salsa', name: 'Salsa y bachata', cat: 'Música', per: 50, min: 2, max: 9, artist: true, from: [{ q: ['salsa video oficial', 'bachata video oficial', 'merengue video oficial'] }] },
  { key: 'yt-musica-regional', name: 'Regional mexicano', cat: 'Música', per: 50, min: 2, max: 8, artist: true, from: [{ q: ['corridos video oficial', 'regional mexicano video oficial', 'banda video oficial', 'mariachi video oficial'] }] },
];
function parse(html) {
  const m = html.match(/var ytInitialData = (\{.*?\});<\/script>/s); if (!m) return [];
  const out = [];
  JSON.stringify(JSON.parse(m[1]), (k, v) => {
    if (k === 'videoRenderer' && v?.videoId && v.lengthText?.simpleText) out.push({ id: v.videoId, title: (v.title?.runs || []).map((r) => r.text).join(''), dur: secs(v.lengthText.simpleText), owner: v.ownerText?.runs?.[0]?.text || '', badges: (v.ownerBadges || []).map((b) => b.metadataBadgeRenderer?.style || '').join(',') });
    return v;
  });
  return out;
}
const page = (u) => fetch(u, { headers: UA }).then((r) => (r.ok ? r.text() : '')).catch(() => '');
async function info(id) {
  for (let t = 0; t < 2; t++) {
    const w = await page(`https://www.youtube.com/watch?v=${id}&hl=es`);
    const m = w.match(/var ytInitialPlayerResponse = (\{.*?\});(?:var|<\/script>)/s);
    if (!m) { await sleep(4000); continue; }
    let p; try { p = JSON.parse(m[1]); } catch { return null; }
    if (p.playabilityStatus?.status !== 'OK' || !p.playabilityStatus?.playableInEmbed) return null;
    const mf = p.microformat?.playerMicroformatRenderer || {};
    if (mf.isFamilySafe === false || p.videoDetails?.isLiveContent) return null;
    const f = p.streamingData?.adaptiveFormats || [];
    const h = Math.max(0, ...f.map((x) => x.height || +(x.qualityLabel || '').replace(/p.*/, '') || 0));
    const tracks = [...new Set(f.map((x) => x.audioTrack?.displayName).filter(Boolean))];
    return { h, es: tracks.some((x) => /^espa[nñ]ol/i.test(x)), author: p.videoDetails?.author || '' };
  }
  return null;
}
async function grab(c, src) {
  const per = [];
  for (const q of src.q) { per.push(parse(await page(`https://www.youtube.com/results?search_query=${encodeURIComponent(q)}&sp=CAMSAhAB`))); await sleep(1200); }
  const got = []; for (let i = 0; per.some((l) => l[i]); i++) per.forEach((l) => l[i] && got.push(l[i]));
  const list = []; const seen = new Set(); const byOwner = new Map();
  for (const v of got) {
    if (list.length >= c.per) break;
    if (seen.has(v.id)) continue; seen.add(v.id);
    if (v.dur < c.min * 60 || v.dur > c.max * 60 || BAD.test(v.title) || isAdult(v.title) || (c.re && !c.re.test(v.title))) continue;
    if (src.owner && v.owner !== src.owner) continue;
    if (src.ownerLike) { const o = nrm(v.owner), core = o.replace(/vevo$|official$|oficial$|music$/, ''); if (/ - topic$/i.test(v.owner)) continue; if (src.ownerLike.length <= 4 ? core !== src.ownerLike && o !== src.ownerLike : !(o.includes(src.ownerLike) || (core.length >= 4 && src.ownerLike.includes(core)))) continue; }
    if (c.artist && !/VERIFIED_ARTIST/.test(v.badges)) continue;
    if (c.artist && (byOwner.get(v.owner) || 0) >= 3) continue; // variedad: hasta 3 por artista
    const i = await info(v.id); await sleep(400);
    if (!i || i.h < 720 || (src.dub && !i.es)) continue;
    byOwner.set(v.owner, (byOwner.get(v.owner) || 0) + 1);
    list.push({ yt: v.id, title: v.title, dur: v.dur, ch: i.author || v.owner, es: c.lang === 'any' ? 'music' : 'audio', ...(src.dub ? { dub: true } : {}), hd: i.h, ads: true });
  }
  console.log(`  ${src.owner || src.q[0]}: ${list.length}${list[0] ? ' · ' + list[0].title.slice(0, 60) : ''}`);
  // mejor calidad primero: lo que está en 1080p o más va adelante
  return [...list.filter((x) => x.hd >= 1080), ...list.filter((x) => x.hd < 1080)];
}
const mix = (by) => { const out = []; for (let i = 0; by.some((l) => l[i]); i++) by.forEach((l) => l[i] && out.push(l[i])); return out; };
const only = process.argv.slice(2);
const made = [];
const nrm = (x) => String(x || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]/g, '');
for (const c of CH.filter((x) => !only.length || only.includes(x.key))) {
  const by = [];
  if (c.artists) for (const a of c.artists) by.push(await grab(c, { q: [`${a} rap`, `${a} video oficial`, `${a} official video`], ownerLike: nrm(a) }));
  else for (const s of c.from) by.push(await grab(c, s));
  const items = mix(by);
  console.log(`✓ ${c.name}: ${items.length} videos, ${(items.reduce((a, b) => a + b.dur, 0) / 3600).toFixed(1)} h`);
  if (items.length >= 6) made.push({ key: c.key, name: c.name, es: c.lang === 'any' ? 'music' : 'audio', kids: false, ads: true, cat: c.cat, items });
}
const F = 'public/seed/tv/channels.json';
const all0 = JSON.parse(fs.readFileSync(F, 'utf8'));
const byKey = new Map(made.map((c) => [c.key, c]));
const cur = all0.map((c) => (byKey.has(c.key) ? byKey.get(c.key) : c));
const fresh = made.filter((c) => !all0.some((o) => o.key === c.key));
const at = cur.findIndex((c) => c.key === 'cine-es'); cur.splice(at < 0 ? cur.length : at, 0, ...fresh);
const fiestas = cur.filter((c) => c.key.startsWith('fiesta-')), rest = cur.filter((c) => !c.key.startsWith('fiesta-'));
fs.writeFileSync(F, JSON.stringify([...fiestas, ...rest].map((c, i) => ({ ...c, n: i + 1 }))));
console.log('Total canales:', fiestas.length + rest.length);
