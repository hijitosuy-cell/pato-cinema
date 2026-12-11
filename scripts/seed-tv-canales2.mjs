// Pato TV: segunda tanda de canales por creador/programa, leyendo el canal oficial (videos + directos ya emitidos + búsquedas dentro del canal).
// Ritmo tranquilo; si YouTube pide frenar, se para y lo ya bajado queda guardado (se puede retomar). Después: node scripts/seed-tv-canales.mjs unir
import fs from 'node:fs';
const UA = { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/126 Safari/537.36', 'Accept-Language': 'es-ES,es;q=0.9' };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms)); const secs = (t) => String(t).split(':').reduce((a, x) => a * 60 + +x, 0);
const { isAdult } = await import('../src/lib/archive.js');
const BAD = /#shorts?\b|tr[aá]iler|teaser|sorteo|giveaway|asmr|gore|suicid|onlyfans|\+18|sexy|sexo|porn|casino|apuesta|standby/i;
const nrm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]/g, '');
const F = 'Programas de fútbol', P = 'Hinchadas y clubes', C = 'Creadores de fútbol', S = 'Streamers y streaming', Y = 'Youtubers', V = 'Viajes', M = 'Misterio y terror', K = 'Ciencia e historia';
export const LIST = [
  // programas de fútbol
  [F, '412: El Programa del Fútbol', '@programa412', { q: ['programa completo', 'debate'] }],
  [F, 'El Chiringuito', '@ChiringuitoTvInside', { min: 4, q: ['programa completo', 'Pedrerol'] }],
  [F, 'AZZ · Flavio Azzaro', '@somosazz', { min: 10 }],
  [F, 'AZZ: No Podemos Perder', '@somosazz', { min: 10, q: ['no podemos perder'], re: /no podemos perder/i }],
  [F, 'AZZ: CEF', '@somosazz', { min: 8, q: ['CEF', 'CEF en vivo'], re: /\bcef\b/i }],
  [F, 'AZZ: Zona Liberada', '@somosazz', { min: 8, q: ['zona liberada'], re: /zona liberada/i }],
  [F, 'ESPN: F90, ESPN F12 y más', '@ESPNFans', { min: 12 }],
  [F, 'ESPN F90', '@ESPNFans', { min: 6, q: ['F90', 'ESPN F90 programa completo'], re: /f ?90/i }],
  [F, 'ESPN F12', '@ESPNFans', { min: 6, q: ['F12', 'ESPN F12 Pollo Vignolo'], re: /f ?12/i }],
  [F, 'ESPN: Equipo F y 90 Minutos', '@ESPNFans', { min: 6, q: ['equipo F', '90 minutos de fútbol'], re: /equipo ?f|90 minutos/i }],
  [F, 'TyC Sports: los programas', '@tycsports', { min: 12 }],
  [F, 'TyC: Líbero y Sportia', '@tycsports', { min: 6, q: ['líbero', 'sportia', 'superfútbol'], re: /l[ií]bero|sportia|superf[uú]tbol/i }],
  [F, 'DSports', '@dsportsok', { min: 8, q: ['programa completo', 'De fútbol se habla así'] }],
  [F, 'DSports Radio', '@dsportsradio', { min: 8 }],
  [F, 'ESPN Deportes: Fútbol Picante', '@espndeportes', { min: 8, q: ['futbol picante'] }],
  [F, 'TUDN México', '@TUDNMexico', { min: 5 }], [F, 'TUDN USA', '@tudn_usa', { min: 5 }], [F, 'Telemundo Deportes', '@deportes', { min: 5 }],
  [F, 'FOX Deportes', '@foxdeportes', { min: 4 }], [F, 'Claro Sports', '@clarosports', { min: 8 }],
  [F, 'Gerard Romero y Jijantes', '@GerardRomerotv', { min: 8 }], [F, 'La Media Inglesa', '@Lamediainglesa', { min: 6 }],
  [F, 'MARCA', '@marca', { min: 8 }], [F, 'Diario AS', '@diarioas', { min: 8 }], [F, 'Carrusel Deportivo', '@CarruselDeportivo', { min: 5 }], [F, 'Tiempo de Juego COPE', '@TiempodeJuegoCOPE', { min: 5 }],
  [F, 'El Partidazo de COPE', 'El Partidazo de COPE', { min: 5 }], [F, 'Radioestadio Onda Cero', 'Radioestadio', { min: 5 }], [F, 'Relevo', 'Relevo', { min: 5 }], [F, 'DAZN España', 'DAZN España', { min: 5 }], [F, 'Movistar Plus+ Deportes', 'Deportes Movistar Plus', { min: 5 }], [F, 'Mundo Deportivo', 'Mundo Deportivo', { min: 5 }], [F, 'SPORT', 'Diario SPORT', { min: 5 }],
  [F, 'Mister Chip', '@2010MisterChip', { min: 5 }], [F, 'Mundo Maldini', 'Mundo Maldini', { min: 5 }], [F, 'Clank! con Juan Pablo Varsky', 'Clank!', { min: 10 }], [F, 'Picado TV', '@picadotvok', { min: 10 }], [F, 'Bolavip', '@Bolavip', { min: 5 }], [F, 'Olé', 'Diario Olé', { min: 4 }],
  [F, 'Faitelson sin censura', 'Faitelson Sin Censura', { min: 5 }], [F, 'Win Sports (Colombia)', 'Win Sports', { min: 5 }], [F, 'Caracol Deportes (Colombia)', 'Gol Caracol', { min: 4 }], [F, 'El VBAR Caracol', 'El VBAR Caracol', { min: 8 }], [F, 'ESPN Chile', 'ESPN Chile', { min: 5 }], [F, 'TNT Sports Chile', 'TNT Sports Chile', { min: 4 }], [F, 'L1 MAX (Perú)', 'L1 MAX', { min: 4 }], [F, 'Movistar Deportes (Perú)', 'Movistar Deportes Perú', { min: 4 }], [F, 'El Canal del Fútbol (Ecuador)', 'El Canal del Fútbol', { min: 5 }],
  [F, 'Punto Penal (Uruguay)', '@PUNTOPENALURUGUAY', { min: 4 }], [F, 'Damián y la pelota (Uruguay)', '@damianylapelota', { min: 5 }], [F, 'El Espectador Deportes (Uruguay)', '@elespectador810', { min: 6 }], [F, 'Las Voces del Fútbol (Uruguay)', '@lasvocesdelfutboluy', { min: 6 }], [F, 'Campeones: automovilismo', '@CampeonesTV', { min: 6, cat: 'Deportes' }],
  // creadores de fútbol
  [C, 'La Cobra', '@lacobraaa', { min: 8 }], [C, 'Davoo Xeneize', '@DavooXeneizePlusX', { min: 6 }], [C, 'Davoo Xeneize Fútbol', '@DavooXeneizeFutbol', { min: 5 }], [C, 'Davoo Xeneize en directo', '@DavooXeneizeTwitch', { min: 6 }],
  [C, 'DjMaRiiO', '@DjMaRiiO', { min: 8 }], [C, 'Post United', '@PostUnited', { min: 6 }], [C, 'Kings League España', '@KingsLeagueOfficial', { min: 5 }], [C, 'Kings League México', '@kingsleague_mex', { min: 5 }], [C, 'xBuyer', 'xBuyer', {}], [C, 'TheDonato', 'TheDonato', {}], [C, 'Robert PG', 'Robert PG', {}], [C, 'Delantero09', 'DELANTERO09', {}], [C, 'Koko DC', 'Koko DC', {}], [C, 'Fut Crunch', 'Fut Crunch', { min: 5 }], [C, 'Los Futbolitos', 'Los Futbolitos', { min: 5 }], [C, 'Papi Gavi', 'Papi Gavi', {}], [C, 'Iñaki Angulo', 'Iñaki Angulo', {}], [C, 'Fútbol Ilustrado', 'Futbol Ilustrado', { min: 5 }], [C, 'El Contraataque', 'El Contraataque', { min: 5 }], [C, 'La Scaloneta: Selección Argentina', 'Selección Argentina', { min: 3, cat: P }],
  // clubes y selecciones
  [P, 'Peñarol', 'Peñarol', { min: 3 }], [P, 'Nacional', 'Club Nacional de Football', { min: 3 }], [P, 'AUF TV: fútbol uruguayo', '@AUFoficial', { min: 4 }], [P, 'Boca Juniors', 'Boca Juniors', { min: 3 }], [P, 'River Plate', 'River Plate', { min: 3 }], [P, 'Racing Club', 'Racing Club', { min: 3 }], [P, 'Independiente', 'Club Atlético Independiente', { min: 3 }], [P, 'San Lorenzo', 'San Lorenzo de Almagro', { min: 3 }], [P, 'Barcelona', 'FC Barcelona', { min: 4, es: /[ñáéíóú¿¡]|\b(el|la|los|de|del|con|gol|goles|partido|resumen)\b/i }], [P, 'Real Madrid', 'Real Madrid', { min: 4, es: /[ñáéíóú¿¡]|\b(el|la|los|del|con|gol|goles|partido|resumen)\b/i }], [P, 'Atlético de Madrid', 'Atlético de Madrid', { min: 3 }], [P, 'Club América', 'Club América', { min: 3 }], [P, 'Colo-Colo', 'Colo-Colo', { min: 3 }], [P, 'Relatos de Fútbol', 'Relatos de Fútbol', { min: 5 }], [P, 'Liga Profesional Argentina', 'Liga Profesional de Fútbol de AFA', { min: 4 }], [P, 'CONMEBOL Libertadores', '@Libertadores', { min: 3 }], [P, 'CONMEBOL Sudamericana', '@Sudamericana', { min: 3 }], [P, 'LaLiga', '@LaLiga', { min: 3, es: /[ñáéíóú¿¡]|\b(el|la|los|de|del|con|gol|goles|partido|resumen)\b/i }],
  // streamers y streaming
  [S, 'Rubius', '@elrubius', { min: 5 }], [S, 'elrubiusOMG: los clásicos', '@elrubiusOMG', { min: 3, q: ['mejores', 'gameplay'] }], [S, 'Juan Guarnizo', '@JuanSGuarnizo', { min: 4 }], [S, 'Rivers', '@Rivers_gg', { min: 5 }], [S, 'Rivers +', '@riversggplus', { min: 5 }], [S, 'Ibai', '@IbaiLlanos', { min: 5 }], [S, 'Coscu', '@Coscu', { min: 5, q: ['sin filtro'] }], [S, 'El Xokas', '@elxokasTV', {}], [S, 'IlloJuan', '@IlloJuan_', {}], [S, 'Spreen', '@Spreen', {}], [S, 'AuronPlay', '@AuronPlay', {}], [S, 'TheGrefg', '@TheGrefg', {}], [S, 'Quackity', 'Quackity', {}], [S, 'La Velada del Año', '@IbaiLlanos', { q: ['la velada del año', 'velada combate'], re: /velada/i, min: 3 }], [S, 'Carrera', 'Carreraaa', {}], [S, 'Goncho', 'Goncho', {}], [S, 'Unicornio', 'Unicornio', {}], [S, 'La Casa Streaming', 'La Casa Streaming', { min: 10 }],
  [S, 'Luzu: Nadie Dice Nada', '@luzutv', { min: 12, q: ['nadie dice nada', 'nadie dice nada completo'], re: /nadie ?dice ?nada/i }], [S, 'Luzu: Antes que Nadie', '@luzutv', { min: 12, q: ['antes que nadie'], re: /antes ?que ?nadie/i }], [S, 'Luzu: Patria y Familia', '@luzutv', { min: 12, q: ['patria y familia'], re: /patria ?y ?familia/i }],
  [S, 'OLGA: Soñé que volaba', '@olgaenvivo_', { min: 12, q: ['soñé que volaba'], re: /so[ñn][eé] ?que ?volaba/i }], [S, 'OLGA: Sería Increíble', '@olgaenvivo_', { min: 12, q: ['sería increíble'], re: /ser[ií]a ?incre[ií]ble/i }], [S, 'OLGA: fútbol', '@olgaenvivo_', { min: 6, q: ['fútbol', 'selección argentina'], re: /f[uú]tbol|selecci[oó]n|mundial|boca|river/i }], [S, 'Vorterix: Paren la Mano', '@VorterixOficial', { min: 12, q: ['paren la mano'], re: /paren ?la ?mano/i }],
  // youtubers, viajes, misterio y ciencia que faltaban
  [Y, 'Te lo resumo', '@Teloresumoasinomas', { min: 3 }], [Y, 'Luisito Comunica', '@luisitocomunica', {}], [Y, 'Fede Vigevani', '@fedevigevani', {}], [Y, 'Fernanfloo', 'Fernanfloo', { min: 3 }], [Y, 'Enchufe TV', 'enchufetv', { min: 2 }], [Y, 'Los Polinesios', 'LosPolinesios', {}], [Y, "Juega Germán", '@JuegaGerman', {}], [Y, 'Alvinsch', 'Alvinsch', {}], [Y, "Curiosidades con Mike", 'Curiosidades con Mike', {}], [Y, 'Franco Escamilla', 'Franco Escamilla', { min: 5 }],
  [V, 'Clavero', '@Clavero', {}], [V, 'HiClavero', '@HiClavero', {}], [V, 'Mochileros TV', '@Mochileros-TV', { min: 4 }], [V, 'Misias pero viajeras', 'Misias pero viajeras', { min: 4 }], [V, 'Antonio de viaje', '@ANTONIODEVIAJE', {}],
  [M, 'Tenebris', 'Tenebris', {}], [M, 'Historias Innecesarias', 'Historias Innecesarias', {}], [M, 'Extra Anormal', 'Extra Anormal', { min: 5 }], [K, 'Kurzgesagt en español', '@kurzgesagt_es', { min: 4 }], [K, 'Dot CSV', '@DotCSV', { min: 5 }], [K, 'National Geographic en español', 'Nat Geo en Español', { min: 4 }],
];
class Stop extends Error {}
const CACHE = new Map();
async function page(u) {
  if (CACHE.has(u)) return CACHE.get(u);
  await sleep(4200); const r = await fetch(u, { headers: UA, signal: AbortSignal.timeout(25000) }).catch(() => null);
  if (r && (r.status === 429 || /google\.com\/sorry/.test(r.url))) throw new Stop('YouTube pidió frenar');
  const t = r?.ok ? await r.text() : ''; CACHE.set(u, t); return t;
}
const data = (html) => { const m = html.match(/var ytInitialData = (\{.*?\});<\/script>/s); try { return m ? JSON.parse(m[1]) : null; } catch { return null; } };
function videos(html) {
  const out = [], seen = new Set();
  JSON.stringify(data(html) || {}, (k, v) => {
    if ((k === 'videoRenderer' || k === 'gridVideoRenderer') && v?.videoId && !seen.has(v.videoId)) { const len = v.lengthText?.simpleText; if (len && !/miembros|members/i.test(JSON.stringify(v.badges || ''))) { seen.add(v.videoId); out.push({ id: v.videoId, title: v.title?.runs?.map((r) => r.text).join('') || v.title?.simpleText || '', dur: secs(len) }); } }
    if (k === 'lockupViewModel' && v?.contentId && v.contentType === 'LOCKUP_CONTENT_TYPE_VIDEO' && !seen.has(v.contentId)) { const js = JSON.stringify(v); const len = (js.match(/"text":"(\d{1,2}(?::\d{2}){1,2})"/) || [])[1]; if (len && !/solo para miembros|members only/i.test(js)) { seen.add(v.contentId); out.push({ id: v.contentId, title: v.metadata?.lockupMetadataViewModel?.title?.content || '', dur: secs(len) }); } }
    return v;
  });
  return out;
}
async function resolve(name) {
  const found = []; JSON.stringify(data(await page(`https://www.youtube.com/results?search_query=${encodeURIComponent(name)}&sp=EgIQAg%253D%253D`)) || {}, (k, v) => { if (k === 'channelRenderer' && v?.channelId) found.push({ t: v.title?.simpleText || '', u: v.navigationEndpoint?.browseEndpoint?.canonicalBaseUrl || '', ok: /VERIFIED/.test(JSON.stringify(v.ownerBadges || '')), s: v.videoCountText?.simpleText || '' }); return v; });
  const n = nrm(name); const big = (c) => c.ok || /\d (M|k) /.test(c.s.replace(',', '.')) && parseFloat(c.s.replace(',', '.')) >= (/M/.test(c.s) ? 0.1 : 100);
  const m = found.find((c) => nrm(c.t) === n && big(c)) || found.find((c) => nrm(c.t).startsWith(n) && c.ok);
  if (!m) console.log(`    (¿${name}? ${found.slice(0, 4).map((c) => c.t + ' ' + c.s).join(' | ')})`);
  return m;
}
const embeds = async (id) => { await sleep(300); const r = await fetch(`https://www.youtube.com/oembed?format=json&url=https://www.youtube.com/watch?v=${id}`, { headers: UA }).catch(() => null); return r?.ok ? (await r.json()).author_name || true : r && [401, 403, 404].includes(r.status) ? false : null; };
export const keyOf = (name) => 'cr-' + nrm(name).slice(0, 26);
const DIR = 'scripts/canales';
if (process.argv[2] === 'bajar') try {
  for (const [cat0, name, find, o = {}] of LIST) {
    const cat = o.cat || cat0, file = `${DIR}/${keyOf(name)}.json`;
    if (fs.existsSync(file) && JSON.parse(fs.readFileSync(file, 'utf8')).v === 2) continue;
    const ch = find[0] === '@' ? { u: '/' + find, t: find } : await resolve(find);
    if (!ch?.u) { console.log(`✗ [${cat}] ${name}: no encontrado`); continue; }
    const B = 'https://www.youtube.com' + ch.u; const ls = [];
    if (!o.re) ls.push(videos(await page(B + '/videos')), videos(await page(B + '/streams')).filter((x) => x.dur < 5 * 3600));
    for (const q of o.q || []) ls.push(videos(await page(`${B}/search?query=${encodeURIComponent(q)}`)));
    if (o.re) ls.push(videos(await page(B + '/videos')), videos(await page(B + '/streams')));
    const got = [], seen = new Set(); for (let i = 0; ls.some((l) => l[i]); i++) for (const l of ls) if (l[i] && !seen.has(l[i].id)) { seen.add(l[i].id); got.push(l[i]); }
    const pick = got.filter((v) => v.dur >= (o.min ?? 6) * 60 && v.dur <= 300 * 60 && /[a-z0-9]/i.test(v.title) && !BAD.test(v.title) && !isAdult(v.title) && (!o.re || o.re.test(v.title)) && (!o.es || o.es.test(v.title))).slice(0, 60);
    let bad = 0, author = ''; const no = new Set(); for (const v of pick.slice(0, 5)) { const e = await embeds(v.id); if (e === false) { bad++; no.add(v.id); } else if (typeof e === 'string') author ||= e; }
    const list = bad >= 3 ? [] : pick.filter((v) => !no.has(v.id)).map((v) => ({ yt: v.id, title: v.title, dur: v.dur, ch: author || ch.t.replace('@', ''), es: 'audio', ads: true }));
    const ok = list.length >= 5; console.log(`${ok ? '✓' : '✗'} [${cat}] ${name} → ${author || ch.t} ${ch.u}: ${list.length}/${got.length}${bad ? ` (sin permiso ${bad}/5)` : ''} · ${list[0]?.title.slice(0, 50) || ''}`);
    if (ok) fs.writeFileSync(file, JSON.stringify({ key: keyOf(name), name, es: 'audio', kids: false, ads: true, cat, v: 2, items: list }));
  }
  console.log('FIN');
} catch (e) { console.log('PARÉ:', e.message); }
