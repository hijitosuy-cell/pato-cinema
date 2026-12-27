// Pato TV: números de canal, qué da cada canal, lo ya visto y los directos de creadores.
import { ordenar } from './orden.js';
export const MUNDO = /^(dw|france 24|24 horas( rtve| \(españa\)|\b.*en vivo)|euronews|cnn|ntn24|cgtn|telesur|rt en|bbc|canal 26|milenio|t13|estrella news|prensa latina)/i;
export const ESPANA = /españa|andaluc|canal sur|extremadura|pa[ií]s vasco|catalunya|canarias/i;
// orden de las categorías: los canales van numerados de corrido, sin saltos. Lo que entra y sale (tu videoteca
// y los directos) tiene sus números reservados, así los demás no cambian nunca durante el día
export const ORDER = ['Fiestas', 'Uruguay', 'En directo ahora', 'En vivo: tele, radio y deportes', 'Noticias del mundo', 'Canales de América y España', 'Películas', 'En vivo: streamers', 'Series', 'Novelas', 'Tele y música por década', 'Dibujos animados', 'Nick, Disney, Cartoon y Boomerang', 'En vivo: dibujos y comedia', 'Infantil', 'Realities y concursos', 'Humor y comedia', 'Homenajes', 'Fútbol', 'Ídolos del fútbol', 'Deportes', 'En vivo: más streamers', 'Streamers y youtubers', 'Podcasts y charlas', 'Documentales y ciencia', 'En vivo: cámaras y documentales', 'Tecnología e inteligencia artificial', 'Épocas de la historia', 'Viajes y aventura', 'Ciudades del mundo', 'Cámaras en vivo', 'Animales', 'Misterio y terror', 'Crímenes y casos reales', 'Conspiraciones y ovnis', 'Política y geopolítica', 'Cultura y pensamiento', 'Negocios y dinero', 'Cocina, hogar y salud', 'Oficios y profesiones', 'Autos, motos y máquinas', 'Tribus urbanas y modas', 'Videojuegos y colecciones', 'Cine por dentro', 'Música y relax', 'Radios en vivo', 'Cristianos', 'En inglés con subtítulos', 'Mi videoteca'];
// la guía va en el mismo orden que los números
export const ORDEN_GUIA = ORDER;
const pos = (g) => { const i = ORDER.indexOf(g); return i < 0 ? 99 : i; };
// los canales abiertos van juntos por país, con los del barrio primero
const PAIS = ['uruguay', 'argentin|neuqu|fueguin', 'paraguay', 'chile', 'per[uú]', 'bolivia', 'm[eé]xico', 'colombia|telepac', 'ecuador|telerama', 'venezuela', 'panam', 'costa rica', 'honduras', 'guatemala', 'salvador', 'rep\\. dom', 'puerto rico', 'ee\\. uu'].map((x) => new RegExp(x, 'i'));
const porPais = (l) => l.map((c) => [(PAIS.findIndex((r) => r.test(c.name)) + 100) % 100, c]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
// Uruguay: primero lo que está en vivo y Salto, después lo del día y al final lo grabado
const URU = ['vivo-canalmas-uy', 'tv-970universal', 'tv-salto', 'no-canal4', 'no-canal10', 'no-teledoce', 'no-canal5', 'no-tvciudad', 'tv-uyactualidad', 'tv-ladiaria', 'tv-uyprogramas', 'tv-lacolumna'];
const lugar = (c) => (URU.indexOf(c.key) + 99) % 99 + (URU.includes(c.key) ? 0 : 99);
// los directos van repartidos en tandas entre los demás canales, para no tener setenta seguidos. Con lugar guardado para cada
// tanda, que empiece o termine un directo no corre a los demás
const TANDAS = { 'En vivo: tele, radio y deportes': 40, 'En vivo: streamers': 30, 'En vivo: dibujos y comedia': 30, 'En vivo: más streamers': 40, 'En vivo: cámaras y documentales': 20 };
export function tandaDe(c) {
  if (c.cat !== 'En directo ahora') return null;
  if (/^(tw|kick)-/.test(c.key)) return CONOCIDOS.has(c.key) ? 'En vivo: streamers' : 'En vivo: más streamers';
  const d = c.desc || '';
  return /dibujos|chicos|looney|comedia|animaci[oó]n|cap[ií]tulos|vecinos/i.test(d) ? 'En vivo: dibujos y comedia' : /· (c[aá]maras|ciudades|animales|documentales|casos)/i.test(d) ? 'En vivo: cámaras y documentales' : /· streamer/i.test(d) && !/argentina|uruguay/i.test(d) ? 'En vivo: streamers' : 'En vivo: tele, radio y deportes';
}
export function numerar(list, catOf0) {
  const catOf = (c) => tandaDe(c) || catOf0(c);
  const by = new Map(); list.forEach((c) => { const g = catOf(c); if (!by.has(g)) by.set(g, []); by.get(g).push(c); });
  // Mi videoteca (lo que subiste vos) va siempre en el canal 10, fácil de recordar
  const mia = list.find((c) => c.key === 'mi-videoteca'), out = []; let u = 0;
  const pone = (c, g) => { if (++u === 10 && mia) { out.push({ ...mia, g: catOf(mia), n: u++ }); } out.push({ ...c, g: TANDAS[g] ? 'En directo ahora' : g, n: u }); };
  for (const g of [...new Set([...by.keys(), ...Object.keys(TANDAS)])].sort((a, b) => pos(a) - pos(b))) {
    const l = (by.get(g) || []).filter((c) => c !== mia), de = TANDAS[g] && Math.ceil((u + 1) / 10) * 10; if (de) u = de - 1;
    for (const c of g === 'Canales de América y España' ? porPais(l) : g === 'Uruguay' ? [...l].sort((a, b) => lugar(a) - lugar(b)) : ordenar(g, l)) pone(c, g);
    if (de) u = Math.max(u, de + TANDAS[g] - 1);
  }
  if (mia && !out.some((c) => c.key === mia.key)) out.push({ ...mia, g: catOf(mia), n: u + 1 });
  return out;
}
// desfase de la programación de cada canal: depende del canal, no del número
export const desfase = (c) => { let h = 7; for (const x of c.key) h = (h * 31 + x.charCodeAt(0)) % 1e6; return h; };
const DESC = { 'Tele y música por década': 'Programas y canciones de cada época', 'Cocina, hogar y salud': 'Para la casa y para vos', 'Política y geopolítica': 'Política, actualidad y el mundo', 'Radios en vivo': 'Radio en vivo', Fiestas: 'Especial de temporada', Uruguay: 'Las últimas noticias del Uruguay', 'Noticias del mundo': 'Noticias internacionales en vivo, las 24 horas', 'Canales de América y España': 'Canal abierto en vivo: noticias y programas locales', Deportes: 'Señal deportiva en vivo', Fútbol: 'Partidos, goles y resúmenes oficiales', 'Dibujos animados': 'Dibujos animados en español', 'Nick, Disney, Cartoon y Boomerang': 'Los de tu infancia, en español', Infantil: 'Para los más chicos', 'Películas': 'Películas en español, las 24 horas', Series: 'Series en español', 'En inglés con subtítulos': 'Hablados en inglés, con subtítulos en español', 'Música y relax': 'Videos oficiales, uno atrás del otro', Cristianos: 'Programación cristiana', 'Humor y comedia': 'Para reírse un rato', 'Realities y concursos': 'Concursos y convivencia', Homenajes: 'Para recordarlos', 'Negocios y dinero': 'Empresas, ventas y economía', 'Tecnología e inteligencia artificial': 'Lo nuevo de la tecnología, explicado', 'Cultura y pensamiento': 'Cultura y documentales en vivo', 'Documentales y ciencia': 'Documentales completos' };
export const descOf = (c) => c.desc || DESC[c.g] || '';
// lo ya visto en este aparato no vuelve a salir por dos meses (si el canal tiene con qué reemplazarlo)
const SEEN = 'patotv:visto', DAY = 864e5;
// el día cambia a las 5 de la mañana de acá, no a la medianoche de Londres (que eran las 21:00, en plena noche de tele)
const hoyEs = () => Math.floor((Date.now() - new Date().getTimezoneOffset() * 6e4 - 5 * 36e5) / DAY);
const read = () => { try { return JSON.parse(localStorage.getItem(SEEN)) || {}; } catch { return {}; } };
export function marcarVisto(id) { if (!id) return; const m = read(); m[id] = hoyEs(); try { localStorage.setItem(SEEN, JSON.stringify(m)); } catch {} }
// los que YouTube no deja ver (borrados, solo para miembros, bloqueados en el país) no vuelven a salir en este aparato
const MALOS = 'patotv:malos';
// Programación del día: los videos de estos días de cada canal de actualidad (la rehace GitHub cada dos horas, ver scripts/tv-actual.mjs)
const WEB = 'https://hijitosuy-cell.github.io/pato-cinema/seed/tv/actual.json';
let agenda = [], agendaT = 0;
/** Directos que encontró GitHub en su última pasada: [cuenta, video, título] */
export let delServidor = null;
/** Transmisiones deportivas en directo o por venir: [video, título, canal, minuto en que empieza] */
export async function agendaDeportes() { if (Date.now() - agendaT > 600000) await programacionDelDia(); return agenda; }
export async function programacionDelDia() {
  const bajar = async (u) => { const r = await fetch(u, { cache: 'no-cache', signal: AbortSignal.timeout(6000) }); if (!r.ok) throw 0; const d = await r.json(); if (!d?.c || !d.t) throw 0; return d; };
  // la copia de la PC no se actualiza sola: ahí se usa la de la web, y si no hay internet, la que tenga
  const l = (await Promise.all([bajar('seed/tv/actual.json').catch(() => null), /github\.io$/.test(location.hostname) ? null : bajar(WEB).catch(() => null)])).filter(Boolean).sort((a, b) => b.t - a.t);
  const s = l.find((x) => x.p); if (s) delServidor = { p: s.p, t: s.t2 || s.t };
  const a = l.find((x) => x.d); if (a) { agenda = a.d; agendaT = Date.now(); }
  return l[0] && Date.now() - l[0].t < 4 * DAY ? l[0].c : null;
}
export const aplicarDelDia = (list, hoy) => {
  if (!hoy) return list; const mal = new Set(malos());
  return list.flatMap((c) => {
    // cámaras en vivo: las que GitHub encontró transmitiendo en su última pasada
    if (c.items[0]?.cam) { const v = hoy[c.key]?.filter((x) => !mal.has(x[0])); return [v?.length ? { ...c, items: v.map(([yt, title]) => ({ yt, title, dur: c.items[0].dur, cam: true })) } : c]; }
    // youtubers: lo que subieron estos días va primero, y después todo lo de siempre
    if (c.ytcanal) { const n = (hoy['n:' + c.key] || []).filter((v) => !mal.has(v[0]) && !c.items.some((x) => (x.yt || x[0]) === v[0])).map((v) => (Array.isArray(v) ? { yt: v[0], title: v[1], dur: v[2], es: c.es } : v)).filter((v) => v.dur > 0); return [n.length ? { ...c, items: [...n, ...c.items] } : c]; }
    const it = c.items[0], l = it?.feed && hoy[c.key]?.filter((v) => !mal.has(v[0])); if (!l) return [c];
    // sin casi nada nuevo, el canal descansa (salvo que esté transmitiendo): mejor eso que repetir cosas viejas
    if (l.length < 3) return [{ ...c, flojo: true }];
    return [{ ...c, items: [{ ...it, hoy: l, title: l[0][1], img: `https://i.ytimg.com/vi/${l[0][0]}/mqdefault.jpg` }] }];
  });
};
// de lo del día, qué sigue: lo más nuevo que no se vio en este aparato
const HOY = 'patotv:hoy'; const vistosHoy = () => { try { return JSON.parse(localStorage.getItem(HOY) || '[]'); } catch { return []; } };
export function marcarHoy(id) { const l = vistosHoy(); if (id && !l.includes(id)) try { localStorage.setItem(HOY, JSON.stringify([...l, id].slice(-600))); } catch {} }
export function siguienteDeHoy(l, saltar = []) { const v = new Set(vistosHoy()), mal = new Set([...malos(), ...saltar]); const ok = l.filter((x) => !mal.has(x[0])); return ok.find((x) => !v.has(x[0])) || ok[0] || null; }
export const cuando = (min) => { const d = new Date(min * 60000), n = new Date(), h = (Date.now() - d) / 36e5; if (h < 1) return 'recién salido'; if (h < 12) return `hace ${Math.floor(h)} h`; const dias = Math.round((new Date(n.getFullYear(), n.getMonth(), n.getDate()) - new Date(d.getFullYear(), d.getMonth(), d.getDate())) / DAY); return dias <= 0 ? 'de hoy' : dias === 1 ? 'de ayer' : dias < 7 ? `del ${d.toLocaleDateString('es', { weekday: 'long' })}` : `del ${d.getDate()} de ${d.toLocaleDateString('es', { month: 'long' })}`; };
const malos = () => { try { return JSON.parse(localStorage.getItem(MALOS) || '[]'); } catch { return []; } };
export function marcarMalo(id) { const l = malos(); if (!id || l.includes(id) || !navigator.onLine) return; try { localStorage.setItem(MALOS, JSON.stringify([...l, id].slice(-1500))); } catch {} }
export function sinRepetir(list) {
  const mal = new Set(malos()); if (mal.size) list = list.map((c) => { if (c.live || c.mine) return c; const items = c.items.filter((i) => !mal.has(i.yt || i.iaId)); return items.length && items.length < c.items.length ? { ...c, items } : c; });
  const m = read(), dia = hoyEs(), min = dia - 60; let dirty = false;
  for (const k in m) if (m[k] < min) { delete m[k]; dirty = true; } if (dirty) try { localStorage.setItem(SEEN, JSON.stringify(m)); } catch {}
  // lo que quedó por la mitad no se saca: el canal tiene que seguir desde ahí
  let va = {}; try { va = JSON.parse(localStorage.getItem('patotv:va')) || {}; } catch {}
  return list.map((c) => { if (c.live || c.mine || c.items[0]?.cam) return c; const left = c.items.filter((i) => !(m[i.yt || i.iaId] < dia) || (va[c.key]?.id && va[c.key].id === (i.yt || i.url))); // lo visto hoy recién sale mañana: si no, al volver a entrar se correría toda la programación
    return left.length !== c.items.length && left.reduce((a, b) => a + b.dur, 0) > 4 * 3600 ? { ...c, items: left } : c; });
}
// Directos de Twitch: la miniatura pública existe solo mientras el canal está transmitiendo
const TW = [['elmariana', 'ElMariana'], ['arigameplays', 'AriGameplays'], ['alondrissa', 'Alondrissa · Las Yeguas'], ['elded', 'ElDed'], ['robleis', 'Robleis'], ['missasinfonia', 'MissaSinfonía'], ['staryuuki', 'StarYuuki'], ['vegetta777', 'Vegetta777'], ['cristinini', 'Cristinini'], ['perxitaa', 'Perxitaa'], ['nimuvt', 'Nimu'], ['aldo_geo', 'Aldo Geo'], ['natalan', 'Natalan'], ['mayichi', 'Mayichi'], ['amablitz', 'Amablitz'], ['westcol', 'Westcol'], ['gemita', 'Gemita'], ['conterstine', 'Conterstine'], ['rickyedit', 'RickyEdit'], ['willyrex', 'Willyrex'], ['karchez', 'Karchez'], ['menostrece', 'Menos Trece'], ['alexelcapo', 'Alexelcapo'], ['reventxz', 'Reven'], ['tanizen', 'Tanizen'], ['orslok', 'Orslok'], ['werlyb', 'Werlyb'], ['zeling', 'Zeling'], ['ibai', 'Ibai'], ['rubius', 'Rubius'], ['illojuan', 'IlloJuan'], ['elxokas', 'El Xokas'], ['thegrefg', 'TheGrefg'], ['auronplay', 'AuronPlay'], ['juansguarnizo', 'Juan Guarnizo'], ['rivers_gg', 'Rivers'], ['quackity', 'Quackity'], ['spreen', 'Spreen'], ['coscu', 'Coscu'], ['lacobraaa', 'La Cobra'], ['davooxeneize', 'Davoo Xeneize'], ['goncho', 'Goncho'], ['unicornio', 'Unicornio'], ['carreraaa', 'Carrera'], ['papigavi', 'Papi Gavi'], ['djmariio', 'DjMaRiiO'], ['gerardromero', 'Gerard Romero'], ['kingsleague', 'Kings League'], ['xbuyer', 'xBuyer'], ['robertpg', 'Robert PG'], ['knekro', 'Knekro'], ['ernesto', 'Ernesto'], ['biyin_', 'Biyín'], ['roberto_cein', 'Roberto Cein'], ['mariana', 'Mariana'], ['axozer', 'Axozer'], ['luzu', 'Luzu'], ['reborn_live', 'Reborn']];
// Kick: el estado público del canal dice si está transmitiendo; se ve con su reproductor oficial
const KICK = [['westcol', 'Westcol'], ['alondrissa', 'Alondrissa · Las Yeguas'], ['elzeein', 'ElZeein'], ['lonche', 'Lonche'], ['robleis', 'Robleis'], ['cristorata7', 'Cristorata7'], ['thegrefg', 'TheGrefg'], ['natalan', 'Natalan'], ['pelicanger', 'Pelicanger'], ['daarick', 'Daarick'], ['shadoune666', 'Shadoune'], ['conterstine', 'Conterstine'], ['davooxeneize', 'Davoo Xeneize'], ['lacobraaa', 'La Cobra'], ['coscu', 'Coscu'], ['spreen', 'Spreen'], ['goncho', 'Goncho'], ['unicornio', 'Unicornio'], ['mernuel', 'Mernuel'], ['brunenger', 'Brunenger'], ['momoladinastia', 'Momo'], ['duendepablo', 'Duende Pablo'], ['frankkaster', 'Frankkaster'], ['juansguarnizo', 'Juan Guarnizo'], ['djmariio', 'DjMaRiiO'], ['luzutv', 'Luzu TV'], ['olgaenvivo', 'OLGA']];
const CONOCIDOS = new Set([...TW.map(([x]) => 'tw-' + x), ...KICK.map(([x]) => 'kick-' + x)]);
const canal = (key, name, donde, it) => ({ key, name: `${name} · en directo`, quien: name, desc: `${name} transmitiendo ahora en ${donde}`, es: 'audio', live: true, ads: true, cat: 'En directo ahora', items: [{ live: true, dur: 86400, ...it }] });
// Los hispanos más vistos de Kick en este momento, sean quienes sean (sin apuestas ni contenido para adultos)
const NO_KICK = /slots|casino|gambl|poker|betting|apuesta|roulette|hot tub|pools|asmr|body art|sleep/i, NO_TIT = /\+18|18\+|sexy|\bsexo|porn|casino|slots|apuesta|stake\b|\bnsfw/i;
async function topKick() {
  const l = (await Promise.all([1, 2, 3, 4].map(async (p) => { const r = await fetch(`https://kick.com/stream/livestreams/es?page=${p}&limit=50&sort=desc`); if (!r.ok) throw 0; return (await r.json())?.data || []; }))).flat().filter((d) => /spanish|espa/i.test(d.language || ''));
  return l.filter((d) => d.is_live !== false && !d.is_mature && d.channel?.slug && d.viewer_count >= 400 && !(d.categories || []).some((c) => NO_KICK.test(c.name)) && !NO_TIT.test(d.session_title || '')).slice(0, 30)
    .map((d) => { const id = d.channel.slug, name = (KICK.find((x) => x[0] === id) || [])[1] || d.channel.user?.username || id; return canal('kick-' + id, name, 'Kick', { kick: id, title: d.session_title || `${name} en directo`, img: d.thumbnail?.src || null }); });
}
// quiénes están en directo ahora mismo; sinResp: los que no se pudo averiguar (no se los da por terminados)
export async function directos(ms = 4000) {
  const t = Math.floor(Date.now() / 60000), out = [], listos = new Set(), fallo = new Set();
  const ids = [...TW.map(([x]) => 'tw-' + x), ...KICK.map(([x]) => 'kick-' + x)];
  const tw = async ([id, name]) => { const k = 'tw-' + id; try { const r = await fetch(`https://static-cdn.jtvnw.net/previews-ttv/live_user_${id}-440x248.jpg?t=${t}`); if (r.ok && !/404_preview/.test(r.url)) out.push(canal(k, name, 'Twitch', { twitch: id, title: `${name} en directo`, img: r.url })); } catch { fallo.add(k); } listos.add(k); };
  const kick = async ([id, name]) => { const k = 'kick-' + id; try { const r = await fetch(`https://kick.com/api/v2/channels/${id}/livestream`); if (!r.ok) throw 0; const d = (await r.json())?.data; if (d && !d.is_mature) out.push(canal(k, name, 'Kick', { kick: id, title: d.session_title || `${name} en directo`, img: d.thumbnail?.src || null })); } catch { fallo.add(k); } listos.add(k); };
  let top = []; const masVistos = topKick().then((l) => { top = l; }).catch(() => { topFallo = true; }); let topFallo = false, topListo = false; masVistos.then(() => { topListo = true; });
  await Promise.race([Promise.all([masVistos, ...TW.map(tw), ...KICK.map(kick)]), new Promise((ok) => setTimeout(ok, ms))]);
  // quien transmite a la vez en los dos lados sale una sola vez
  const seen = new Set(); for (const c of top) if (!out.some((x) => x.key === c.key)) out.push(c);
  const puesto = (c) => { const i = top.findIndex((x) => x.key === c.key), j = ids.indexOf(c.key); return i >= 0 && i < 8 ? i - 100 : j >= 0 ? j : 500 + i; };
  const on = out.slice().sort((a, b) => puesto(a) - puesto(b)).filter((c) => !seen.has(c.quien) && seen.add(c.quien));
  const sinResp = new Set(ids.filter((k) => !listos.has(k) || fallo.has(k))); if (topFallo || !topListo) sinResp.top = true;
  return { on, sinResp };
}
// los videos grabados de quien estaba en directo
const plano = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g, '');
export function grabadosDe(quien, list) { const q = plano(quien); const l = list.filter((c) => c.cat !== 'En directo ahora'); return l.find((c) => plano(c.name) === q) || l.find((c) => plano(c.name).includes(q)) || l.find((c) => plano(c.desc).includes(q)) || null; }
// La tele de verdad: ¿estamos en el navegador de un televisor?
export const ES_TV = typeof navigator !== 'undefined' && (/\b(smart-?tv|smarttv|googletv|android tv|web0s|webos|tizen|bravia|hbbtv|viera|aquos|netcast|roku|aft[a-z]|crkey|vidaa|hisense)\b/i.test(navigator.userAgent) || /[?&]tv=1/.test(location.href));
// Traduce los botones del control remoto de cada marca
export function boton(e) {
  const K = { ColorF2Yellow: 'celular', Yellow: 'celular', ArrowUp: 'arriba', ArrowDown: 'abajo', ArrowLeft: 'izq', ArrowRight: 'der', Enter: 'ok', Select: 'ok', ChannelUp: 'ch+', PageUp: 'ch+', ChannelDown: 'ch-', PageDown: 'ch-', GoBack: 'volver', BrowserBack: 'volver', Escape: 'volver', Backspace: 'volver', XF86Back: 'volver', Info: 'info', Guide: 'lista', ColorF0Red: 'anterior', PreviousChannel: 'anterior', ColorF1Green: 'funciones' };
  const C = { 403: 'anterior', 10190: 'anterior', 404: 'funciones', 405: 'celular', 427: 'ch+', 428: 'ch-', 33: 'ch+', 34: 'ch-', 461: 'volver', 10009: 'volver', 8: 'volver', 27: 'volver', 13: 'ok', 457: 'info', 458: 'lista', 37: 'izq', 38: 'arriba', 39: 'der', 40: 'abajo' };
  if (/^[0-9]$/.test(e.key)) return e.key;
  if (!e.shiftKey && e.keyCode >= 48 && e.keyCode <= 57 && /^(Unidentified)?$/.test(e.key || '')) return String(e.keyCode - 48); // teles que no dicen la tecla
  return K[e.key] || C[e.keyCode] || null;
}
