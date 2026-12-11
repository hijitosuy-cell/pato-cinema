// Pato TV: números de canal, qué da cada canal, lo ya visto y los directos de creadores.
export const MUNDO = /^(dw|france 24|24 horas( rtve| \(españa\)|\b.*en vivo)|euronews|cnn|ntn24|cgtn|telesur|rt en|bbc|canal 26|milenio|t13|estrella news|prensa latina)/i;
export const ESPANA = /españa|andaluc|canal sur|extremadura|pa[ií]s vasco|catalunya|canarias/i;
// orden de las categorías: los canales van numerados de corrido, sin saltos. Lo que entra y sale (tu videoteca
// y los directos) lleva los últimos números, así los demás no cambian nunca durante el día
export const ORDER = ['Fiestas', 'Noticias de Uruguay', 'Noticias del mundo', 'Canales de América', 'Canales de España', 'Deportes en vivo', 'Radios en vivo', 'Política y geopolítica', 'Uruguay', 'Programas de fútbol', 'Fútbol: partidos y goles', 'Hinchadas y clubes', 'Creadores de fútbol', 'Más deportes', 'Streamers y streaming', 'Podcasts y charlas', 'Humor', 'Concursos y realities', 'Youtubers', 'Videojuegos', 'Documentales', 'Documentales y ciencia', 'Ciencia, historia y tecnología', 'Salud y medicina', 'Exploración y aventura', 'Viajes', 'Misterio y terror', 'Arte y pensamiento', 'Cocina', 'Vida y hogar', 'Cine por dentro', 'Cine en español', 'Cine', 'Novelas', 'Series y clásicos', 'Anime', 'Dibujos clásicos', 'Dibujos y series', 'Infantil', 'Sin palabras', 'Subtitulados', 'En inglés', 'Música', 'Para relajarse', 'Cultura', 'Cristianos', 'Mi videoteca', 'En directo ahora'];
// la guía va en el mismo orden que los números
export const ORDEN_GUIA = ORDER;
const pos = (g) => { const i = ORDER.indexOf(g); return i < 0 ? 99 : i; };
// los canales abiertos van juntos por país, con los del barrio primero
const PAIS = ['uruguay', 'argentin|neuqu|fueguin', 'paraguay', 'chile', 'per[uú]', 'bolivia', 'm[eé]xico', 'colombia|telepac', 'ecuador|telerama', 'venezuela', 'panam', 'costa rica', 'honduras', 'guatemala', 'salvador', 'rep\\. dom', 'puerto rico', 'ee\\. uu'].map((x) => new RegExp(x, 'i'));
const porPais = (l) => l.map((c) => [(PAIS.findIndex((r) => r.test(c.name)) + 100) % 100, c]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
export function numerar(list, catOf) {
  const by = new Map(); list.forEach((c) => { const g = catOf(c); if (!by.has(g)) by.set(g, []); by.get(g).push(c); });
  const out = []; for (const g of [...by.keys()].sort((a, b) => pos(a) - pos(b))) for (const c of g === 'Canales de América' ? porPais(by.get(g)) : by.get(g)) out.push({ ...c, g });
  // Mi videoteca (lo que subiste vos) va siempre en el canal 10, fácil de recordar
  const i = out.findIndex((c) => c.key === 'mi-videoteca');
  if (i >= 0) out.splice(Math.min(9, out.length - 1), 0, ...out.splice(i, 1));
  return out.map((c, j) => ({ ...c, n: j + 1 }));
}
// desfase de la programación de cada canal: depende del canal, no del número
export const desfase = (c) => { let h = 7; for (const x of c.key) h = (h * 31 + x.charCodeAt(0)) % 1e6; return h; };
const DESC = { 'Salud y medicina': 'Médicos que explican', 'Política y geopolítica': 'Política, actualidad y el mundo', 'Radios en vivo': 'Radio en vivo', Fiestas: 'Especial de temporada', 'Noticias de Uruguay': 'Las últimas noticias del Uruguay', 'Noticias del mundo': 'Noticias internacionales en vivo, las 24 horas', 'Canales de América': 'Canal abierto en vivo: noticias y programas locales', 'Deportes en vivo': 'Señal deportiva en vivo', 'Fútbol: partidos y goles': 'Partidos, goles y resúmenes oficiales', 'Dibujos y series': 'Dibujos animados en español', Infantil: 'Para los más chicos', 'Cine en español': 'Películas clásicas en español', Cine: 'Películas en vivo, las 24 horas', 'Series y clásicos': 'Series y novelas', Subtitulados: 'Clásicos con subtítulos en español', 'En inglés': 'Clásicos en inglés', 'Música': 'Videos oficiales, uno atrás del otro', Cristianos: 'Programación cristiana', 'Sin palabras': 'Humor sin diálogos, para todos', Cultura: 'Cultura y documentales en vivo', 'Documentales y ciencia': 'Documentales completos' };
export const descOf = (c) => c.desc || DESC[c.g] || '';
// lo ya visto en este aparato no vuelve a salir por dos meses (si el canal tiene con qué reemplazarlo)
const SEEN = 'patotv:visto', DAY = 864e5;
const read = () => { try { return JSON.parse(localStorage.getItem(SEEN)) || {}; } catch { return {}; } };
export function marcarVisto(id) { if (!id) return; const m = read(); m[id] = Math.floor(Date.now() / DAY); try { localStorage.setItem(SEEN, JSON.stringify(m)); } catch {} }
// los que YouTube no deja ver (borrados, solo para miembros, bloqueados en el país) no vuelven a salir en este aparato
const MALOS = 'patotv:malos';
const malos = () => { try { return JSON.parse(localStorage.getItem(MALOS) || '[]'); } catch { return []; } };
export function marcarMalo(id) { const l = malos(); if (!id || l.includes(id) || !navigator.onLine) return; try { localStorage.setItem(MALOS, JSON.stringify([...l, id].slice(-1500))); } catch {} }
export function sinRepetir(list) {
  const mal = new Set(malos()); if (mal.size) list = list.map((c) => { if (c.live || c.mine) return c; const items = c.items.filter((i) => !mal.has(i.yt)); return items.length && items.length < c.items.length ? { ...c, items } : c; });
  const m = read(), min = Math.floor(Date.now() / DAY) - 60; let dirty = false;
  for (const k in m) if (m[k] < min) { delete m[k]; dirty = true; } if (dirty) try { localStorage.setItem(SEEN, JSON.stringify(m)); } catch {}
  return list.map((c) => { if (c.live || c.mine) return c; const left = c.items.filter((i) => !m[i.yt || i.iaId]); return left.length !== c.items.length && left.reduce((a, b) => a + b.dur, 0) > 4 * 3600 ? { ...c, items: left } : c; });
}
// Directos de Twitch: la miniatura pública existe solo mientras el canal está transmitiendo
const TW = [['ibai', 'Ibai'], ['rubius', 'Rubius'], ['illojuan', 'IlloJuan'], ['elxokas', 'El Xokas'], ['thegrefg', 'TheGrefg'], ['auronplay', 'AuronPlay'], ['juansguarnizo', 'Juan Guarnizo'], ['rivers_gg', 'Rivers'], ['quackity', 'Quackity'], ['spreen', 'Spreen'], ['coscu', 'Coscu'], ['lacobraaa', 'La Cobra'], ['davooxeneize', 'Davoo Xeneize'], ['goncho', 'Goncho'], ['unicornio', 'Unicornio'], ['carreraaa', 'Carrera'], ['papigavi', 'Papi Gavi'], ['djmariio', 'DjMaRiiO'], ['gerardromero', 'Gerard Romero'], ['kingsleague', 'Kings League'], ['xbuyer', 'xBuyer'], ['robertpg', 'Robert PG'], ['knekro', 'Knekro'], ['ernesto', 'Ernesto'], ['biyin_', 'Biyín'], ['roberto_cein', 'Roberto Cein'], ['mariana', 'Mariana'], ['axozer', 'Axozer'], ['luzu', 'Luzu'], ['reborn_live', 'Reborn']];
// Kick: el estado público del canal dice si está transmitiendo; se ve con su reproductor oficial
const KICK = [['davooxeneize', 'Davoo Xeneize'], ['lacobraaa', 'La Cobra'], ['coscu', 'Coscu'], ['spreen', 'Spreen'], ['goncho', 'Goncho'], ['unicornio', 'Unicornio'], ['mernuel', 'Mernuel'], ['brunenger', 'Brunenger'], ['momoladinastia', 'Momo'], ['duendepablo', 'Duende Pablo'], ['frankkaster', 'Frankkaster'], ['juansguarnizo', 'Juan Guarnizo'], ['djmariio', 'DjMaRiiO'], ['luzutv', 'Luzu TV'], ['olgaenvivo', 'OLGA']];
const canal = (key, name, donde, it) => ({ key, name: `${name} · en directo`, quien: name, desc: `${name} transmitiendo ahora en ${donde}`, es: 'audio', live: true, ads: true, cat: 'En directo ahora', items: [{ live: true, dur: 86400, ...it }] });
// quiénes están en directo ahora mismo; sinResp: los que no se pudo averiguar (no se los da por terminados)
export async function directos(ms = 4000) {
  const t = Math.floor(Date.now() / 60000), out = [], listos = new Set(), fallo = new Set();
  const ids = [...TW.map(([x]) => 'tw-' + x), ...KICK.map(([x]) => 'kick-' + x)];
  const tw = async ([id, name]) => { const k = 'tw-' + id; try { const r = await fetch(`https://static-cdn.jtvnw.net/previews-ttv/live_user_${id}-440x248.jpg?t=${t}`); if (r.ok && !/404_preview/.test(r.url)) out.push(canal(k, name, 'Twitch', { twitch: id, title: `${name} en directo`, img: r.url })); } catch { fallo.add(k); } listos.add(k); };
  const kick = async ([id, name]) => { const k = 'kick-' + id; try { const r = await fetch(`https://kick.com/api/v2/channels/${id}/livestream`); if (!r.ok) throw 0; const d = (await r.json())?.data; if (d && !d.is_mature) out.push(canal(k, name, 'Kick', { kick: id, title: d.session_title || `${name} en directo`, img: d.thumbnail?.src || null })); } catch { fallo.add(k); } listos.add(k); };
  await Promise.race([Promise.all([...TW.map(tw), ...KICK.map(kick)]), new Promise((ok) => setTimeout(ok, ms))]);
  // quien transmite a la vez en los dos lados sale una sola vez
  const seen = new Set(); const on = out.slice().sort((a, b) => ids.indexOf(a.key) - ids.indexOf(b.key)).filter((c) => !seen.has(c.quien) && seen.add(c.quien));
  return { on, sinResp: new Set(ids.filter((k) => !listos.has(k) || fallo.has(k))) };
}
// los videos grabados de quien estaba en directo
const plano = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g, '');
export function grabadosDe(quien, list) { const q = plano(quien); const l = list.filter((c) => c.cat !== 'En directo ahora'); return l.find((c) => plano(c.name) === q) || l.find((c) => plano(c.name).includes(q)) || l.find((c) => plano(c.desc).includes(q)) || null; }
// La tele de verdad: ¿estamos en el navegador de un televisor?
export const ES_TV = typeof navigator !== 'undefined' && (/\b(smart-?tv|smarttv|googletv|android tv|web0s|webos|tizen|bravia|hbbtv|viera|aquos|netcast|roku|aft[a-z]|crkey|vidaa|hisense)\b/i.test(navigator.userAgent) || /[?&]tv=1/.test(location.href));
// Traduce los botones del control remoto de cada marca
export function boton(e) {
  const K = { ColorF2Yellow: 'celular', Yellow: 'celular', ArrowUp: 'arriba', ArrowDown: 'abajo', ArrowLeft: 'izq', ArrowRight: 'der', Enter: 'ok', Select: 'ok', ChannelUp: 'ch+', PageUp: 'ch+', ChannelDown: 'ch-', PageDown: 'ch-', GoBack: 'volver', BrowserBack: 'volver', Escape: 'volver', Backspace: 'volver', XF86Back: 'volver', Info: 'info', Guide: 'lista', ColorF0Red: 'rojo' };
  const C = { 405: 'celular', 427: 'ch+', 428: 'ch-', 33: 'ch+', 34: 'ch-', 461: 'volver', 10009: 'volver', 8: 'volver', 27: 'volver', 13: 'ok', 457: 'info', 458: 'lista', 37: 'izq', 38: 'arriba', 39: 'der', 40: 'abajo' };
  if (/^[0-9]$/.test(e.key)) return e.key;
  return K[e.key] || C[e.keyCode] || null;
}
