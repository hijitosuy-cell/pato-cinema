import { createPortal } from 'react-dom';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Ico } from '../components/icons.jsx';
import { Loader, useAsync, toast, SubLines } from '../components/ui.jsx';
import { workPath } from '../lib/router.js';
import { iaFiles } from '../lib/archive.js';
import EnviarTele from '../components/EnviarTele.jsx';
import EnlazarPC from '../components/EnlazarPC.jsx';
import AgendaDeportes from '../components/AgendaDeportes.jsx';
import { CANAL_DEPORTES, DEPORTES } from '../lib/deportes.js';
import { CANAL_PROGRAMAS, EN_VIVO, QUIEN, ponerDelServidor, buscarProgramas, oirProgramas, quitarPrograma } from '../lib/programas.js';
import { AContinuacion, EstasViendo, Cortina, prepararCortina } from '../components/Continuacion.jsx';
import Radio from '../components/Radio.jsx';
import qrcode from 'qrcode-generator';
import Mando from './Mando.jsx';
import { abrirTele, miCodigo, oirMando, reintentarMando, soltarTele, contarALosCelulares, decirALosCelulares, codigoGuardado } from '../lib/mando.js';
import Mosca from '../components/Mosca.jsx';
import SalaTele from '../components/SalaTele.jsx';
import Perfiles, { Cara } from '../components/Perfiles.jsx';
import { actual, permitidos } from '../lib/perfiles.js';
import { alternarAviso, avisado, useAvisos } from '../lib/avisos.js';
import FuncionesTele from '../components/FuncionesTele.jsx';
import { useNumero } from '../lib/numero.js';
import { IMAGEN, useEncuadre } from '../lib/encuadre.js';
import { useImagen, mudarCanales, useFavoritos, useLuzBaja, useReloj, falta, favoritos, useSoloFav, pasoFav, STYLES, epocaDe } from '../lib/funciones.js';
import { categoria, partesDe } from '../lib/orden.js';
import { numerar, tandaDe, descOf, marcarVisto, marcarMalo, sinRepetir, directos, programacionDelDia, agendaDeportes, delServidor, aplicarDelDia, siguienteDeHoy, marcarHoy, cuando, grabadosDe, boton, ES_TV, MUNDO, ESPANA, ORDEN_GUIA, desfase } from '../lib/tvcanales.js';
import { guardarCodigoCasa } from '../lib/casa.js';
import { prepararMusica, sonarMusica, callarMusica } from '../lib/musiquita.js';
import { temaDe } from '../lib/temas.js';
import { probarVivo, cargando as avisarCarga } from '../lib/ytvivo.js';
import Guardados from '../components/Guardados.jsx';
import SugerenciasPato from '../components/SugerenciasPato.jsx';
import CharlaPato from '../components/CharlaPato.jsx';
import PATO_MINI from '../lib/pato-fab.js';
import { pensar as pensarCharla } from '../lib/charla.js';
import SerieCompleta, { capDe, nombreSerie } from '../components/SerieCompleta.jsx';
import { useGuardados, guardar as guardarPrograma, idGuardado, fotoGuardado } from '../lib/guardados.js';
import { fetchSub, subLang, isAsr, toVtt, vttUrl, canTranslate, translateVtt, seedSpanish, twoLines } from '../lib/subs.js';

// Pato TV: canales que emiten «en vivo» películas y series completas de dominio público.
// La programación es la misma para todos: depende de la hora, como la tele de verdad.
const EPOCH = Date.UTC(2026, 0, 1);
const pad = (n) => String(n).padStart(2, '0');
const hm = (d) => `${pad(d.getHours())}:${pad(d.getMinutes())}`;

// Al volver a entrar, cada canal sigue desde lo que estaba pasando: si la lista de videos cambió mientras tanto
// (una actualización, un video que se sacó, la medianoche), la programación no se corre
const idDe = (it) => it.local || it.casa || it.yt || it.url;
let va0 = null; const anclas = new Map();
const reanclar = () => { va0 = null; anclas.clear(); };
function ancla(ch, total, cuando) {
  const g = anclas.get(ch.key); if (g?.items === ch.items) return g.ms;
  // la lista cambió con la tele prendida (llegó lo nuevo del día): lo que está al aire sigue en el mismo minuto
  if (g) {
    const tot = g.items.reduce((a, b) => a + b.dur, 0); let t = (((cuando + g.ms - EPOCH) / 1000 + desfase(ch)) % tot + tot) % tot, k = 0;
    while (k < g.items.length - 1 && t >= g.items[k].dur) t -= g.items[k++].dur;
    const i = ch.items.findIndex((it) => idDe(it) === idDe(g.items[k])); let ms = g.ms;
    if (i >= 0) { let p = t; for (let j = 0; j < i; j++) p += ch.items[j].dur; ms = (p - (((cuando - EPOCH) / 1000 + desfase(ch)) % total)) * 1000; }
    anclas.set(ch.key, { items: ch.items, ms }); return ms;
  }
  va0 ||= vaLeer(); const v = va0[ch.key], now = Date.now(); let ms = 0;
  if (v && !v.hoy && !ch.items[0]?.cam && now - v.ini < 12 * 36e5) {
    let p = (now - v.ini) / 1000; const i = ch.items.findIndex((it) => idDe(it) === v.id);
    if (i >= 0) { for (let k = 0; k < i; k++) p += ch.items[k].dur; ms = (p - (((now - EPOCH) / 1000 + desfase(ch)) % total)) * 1000; }
  }
  anclas.set(ch.key, { items: ch.items, ms }); return ms;
}
function onAir(ch, now = Date.now()) {
  const total = ch.items.reduce((a, b) => a + b.dur, 0);
  if (!total) return null;
  let t = (((now + ancla(ch, total, now) - EPOCH) / 1000 + desfase(ch)) % total + total) % total; // cada canal va desfasado
  for (let i = 0; i < ch.items.length; i++) {
    const it = ch.items[i];
    if (t < it.dur) {
      const n1 = ch.items[(i + 1) % ch.items.length], n2 = ch.items[(i + 2) % ch.items.length];
      const endsAt = new Date(now + (it.dur - t) * 1000);
      return { i, it, offset: t, startedAt: new Date(now - t * 1000), endsAt, next: n1, nextAt: endsAt, after: n2, afterAt: new Date(endsAt.getTime() + n1.dur * 1000) };
    }
    t -= it.dur;
  }
  return null;
}

// Guía al estilo de las teles gratis en línea: categorías, imagen de cada canal, línea de tiempo y raya de «ahora»
const CATS = [
  ['Mi videoteca', (c) => c.key === 'mi-videoteca'],
  ['En directo ahora', (c) => c.cat === 'En directo ahora'],
  ['En inglés con subtítulos', (c) => c.cat === 'Subtitulados' || c.es === 'sub' || c.es === 'en'],
  ['Fiestas', (c) => !!c.months],
  ['Películas por década', (c) => c.cat === 'Cine por década'],
  ['Series por década', (c) => c.cat === 'Series por década'],
  ['Dibujos por década', (c) => c.cat === 'Dibujos por década'],
  ['Programas por década', (c) => c.cat === 'Programas por década'],
  ['Música por década', (c) => c.cat === 'Música por década'],
  ['Nick, Disney, Cartoon y Boomerang', (c) => c.cat === 'Nick, Disney, Cartoon y Boomerang'],
  ['Infantil', (c) => c.key === 'yt-peques'],
  // los que por su origen caerían en otro lado
  ['Podcasts y charlas', (c) => /^tv-(wild|leyendas)$/.test(c.key)],
  ['Ciencia, historia y tecnología', (c) => c.key === 'tv-tecno'],
  ['Arte y pensamiento', (c) => c.key === 'tv-arte'],
  ['Humor', (c) => /^(vivo-13humor|ytc-chiflados)$/.test(c.key)],
  ['Concursos y realities', (c) => c.key === 'vivo-13realities'],
  ['Novelas', (c) => /^vivo-(13t|novelas|kanald|bbcdrama|imagentv)$/.test(c.key)],
  ['Vida y hogar', (c) => c.key === 'vivo-mascotas'],
  ['Cine por dentro', (c) => c.key === 'vivo-n-trailers-es'],
  ['Radios en vivo', (c) => c.cat === 'Radios en vivo'],
  ['Política y geopolítica', (c) => c.cat === 'Política y geopolítica'],
  ['Salud y medicina', (c) => c.cat === 'Salud y medicina'],
  ['Cristianos', (c) => c.cat === 'Cristianos' || c.key === 'yt-biblia'],
  ['Anime', (c) => /^(ytc-pokemon|tv-supercampeones)$/.test(c.key)],
  ['Dibujos animados', (c) => c.cat === 'Dibujos clásicos'],
  ['Dibujos animados', (c) => /^(yt-sin-palabras|vivo-mrbean)$/.test(c.key)],
  ['Documentales', (c) => c.key === 'naturaleza' || c.key === 'vivo-historia'],
  ['Noticias de Uruguay', (c) => c.cat === 'Noticias de Uruguay' || c.key === 'vivo-canal-mas' || /^Canal Más \(Uruguay/.test(c.name)],
  ['Noticias del mundo', (c) => c.cat === 'Noticias del mundo' || c.cat === 'Noticias y canales públicos' && MUNDO.test(c.name)],
  ['Uruguay', (c) => c.cat === 'Uruguay'],
  ['Programas de fútbol', (c) => c.cat === 'Programas de fútbol'],
  ['Creadores de fútbol', (c) => c.cat === 'Creadores de fútbol'],
  ['Hinchadas y clubes', (c) => c.cat === 'Hinchadas y clubes'],
  ['Streamers y streaming', (c) => c.cat === 'Streamers y streaming'],
  ['Youtubers', (c) => c.cat === 'Youtubers'],
  ['Ídolos del fútbol', (c) => c.cat === 'Ídolos del fútbol'],
  ['Conspiraciones y ovnis', (c) => c.cat === 'Conspiraciones y ovnis'],
  ['Cámaras en vivo', (c) => c.cat === 'Cámaras en vivo'],
  ['Ciudades del mundo', (c) => c.cat === 'Ciudades del mundo'],
  ['Oficios y profesiones', (c) => c.cat === 'Oficios y profesiones'],
  ['Tribus urbanas y modas', (c) => c.cat === 'Tribus urbanas y modas'],
  ['Épocas de la historia', (c) => c.cat === 'Épocas de la historia'],
  ['Animales', (c) => c.cat === 'Animales'],
  ['Autos, motos y máquinas', (c) => c.cat === 'Autos, motos y máquinas'],
  ['Viajes', (c) => c.cat === 'Viajes'],
  ['Juguetes y coleccionismo', (c) => c.cat === 'Juguetes y coleccionismo'],
  ['Clima y naturaleza', (c) => c.cat === 'Clima y naturaleza'],
  ['Misterio y terror', (c) => c.cat === 'Misterio y terror'],
  ['Crímenes y casos reales', (c) => c.cat === 'Crímenes y casos reales'],
  ['Ciencia, historia y tecnología', (c) => c.cat === 'Ciencia e historia'],
  ['Videojuegos', (c) => c.cat === 'Videojuegos'],
  ['Exploración y aventura', (c) => c.cat === 'Exploración y aventura'],
  ['Documentales', (c) => c.cat === 'Documentales'],
  ['Arte y pensamiento', (c) => c.cat === 'Arte y pensamiento'],
  ['Cocina', (c) => c.cat === 'Cocina'],
  ['Novelas', (c) => c.cat === 'Novelas'],
  ['Documentales y ciencia', (c) => !c.live && c.cat === 'Cultura y documentales'],
  ['Cristianos', (c) => c.cat === 'Cristianos en vivo' || /alabanza|biblia/.test(c.key)],
  ['Música', (c) => c.cat === 'Música'],
  ['Más deportes', (c) => c.cat === 'Más deportes' || c.key === 'yt-deportes'],
  ['Podcasts y charlas', (c) => c.cat === 'Podcasts y charlas'],
  ['Humor', (c) => c.cat === 'Humor'],
  ['Concursos y realities', (c) => c.cat === 'Concursos y realities'],
  ['Vida y hogar', (c) => c.cat === 'Vida y hogar'],
  ['Cine por dentro', (c) => c.cat === 'Cine por dentro'],
  ['Anime', (c) => c.cat === 'Anime'],
  ['Para relajarse', (c) => c.cat === 'Para relajarse'],
  ['Fútbol: partidos y goles', (c) => !c.live && c.cat === 'Deportes'],
  ['Series', (c) => c.cat === 'Series clásicas' || c.cat === 'Series y clásicos'],
  ['Infantil', (c) => c.kids || c.cat === 'Infantil'],
  ['Películas', (c) => c.cat === 'Cine' || (!c.live && !c.ads && c.es === 'audio')],
  ['Series', (c) => !c.live && c.ads && c.es === 'audio'],
  ['Deportes en vivo', (c) => c.cat === 'Deportes'],
  ['Canales de España', (c) => c.cat === 'Noticias y canales públicos' && ESPANA.test(c.name)],
  ['Canales de América', (c) => c.cat === 'Noticias y canales públicos'],
  ['Cultura', (c) => c.cat === 'Cultura y documentales'],
  ['Sin palabras', (c) => c.es === 'mute'],
  ['Cultura', () => true],
];
// orden de las pestañas de la canalera, por tema
const DOCK_ORDER = ORDEN_GUIA;
// secciones que eran lo mismo partido en dos: van juntas
const JUNTAS = { 'Programas por década': 'Tele y música por década', 'Música por década': 'Tele y música por década', 'Películas por década': 'Películas', 'Series por década': 'Series', 'Dibujos por década': 'Dibujos animados', Anime: 'Dibujos animados', 'Canales de España': 'Canales de América y España', 'Canales de América': 'Canales de América y España', Cultura: 'Canales de América y España', 'Noticias de Uruguay': 'Uruguay', 'Creadores de fútbol': 'Fútbol', 'Programas de fútbol': 'Fútbol', 'Hinchadas y clubes': 'Fútbol', 'Fútbol: partidos y goles': 'Fútbol', 'Deportes en vivo': 'Deportes', 'Más deportes': 'Deportes', Youtubers: 'Streamers y youtubers', 'Streamers y streaming': 'Streamers y youtubers', 'Concursos y realities': 'Humor y concursos', Humor: 'Humor y concursos', 'Sin palabras': 'Humor y concursos', Videojuegos: 'Videojuegos y colecciones', 'Juguetes y coleccionismo': 'Videojuegos y colecciones', Documentales: 'Documentales y ciencia', 'Ciencia, historia y tecnología': 'Documentales y ciencia', 'Clima y naturaleza': 'Documentales y ciencia', 'Exploración y aventura': 'Viajes y aventura', Viajes: 'Viajes y aventura', 'Arte y pensamiento': 'Cultura y pensamiento', Cocina: 'Cocina, hogar y salud', 'Vida y hogar': 'Cocina, hogar y salud', 'Salud y medicina': 'Cocina, hogar y salud', 'Para relajarse': 'Música y relax', 'Música': 'Música y relax' };
const cual = new WeakMap(); // se pregunta miles de veces por la misma: queda anotada
const catOf = (c) => { let r = cual.get(c); if (!r) { const g = CATS.find(([, f]) => f(c))[0]; cual.set(c, r = categoria(c, JUNTAS[g] || g)); } return r; };
const filaVt = (v) => ({ title: v.series ? `${v.series}${v.season != null ? ` T${v.season}·E${v.episode}` : ''} — ${v.title}` : v.title, dur: Math.round(v.dur), year: v.year || null, img: v.img || v.thumb || v.poster || null });
const firma = (l) => l.map((i) => i.local || i.casa).join();
const videosDeAca = () => import('../lib/videoteca.js').then((m) => m.listVideos()).then((l) => l.filter((v) => isFinite(v.dur) && v.dur > 20).map((v) => ({ ...filaVt(v), local: v.id, de: v.casa || null }))).catch(() => []);
const PARTIDOS = { key: CANAL_DEPORTES, name: 'Partidos y deportes en directo', desc: 'Lo que se juega ahora y lo que viene, gratis y oficial', es: 'audio', cat: 'Deportes', items: [{ enlazar: 'agenda', title: 'Qué se juega ahora y qué viene', dur: 86400, img: 'https://i.ytimg.com/vi/TXnQThRtjHk/mqdefault.jpg' }] };
const PROGRAMAS_VIVO = { key: CANAL_PROGRAMAS, name: 'Programas en vivo: Luzu, OLGA, Vorterix y más', desc: 'Los que están al aire ahora mismo, en su transmisión oficial', es: 'audio', cat: 'Streamers y streaming', items: [{ enlazar: 'programas', title: 'Qué programas están en vivo ahora', dur: 86400, img: 'https://i.ytimg.com/vi/eYt0ZZPx_IA/mqdefault.jpg' }] };
// cada programa que está al aire es también un canal, en «En directo ahora», hasta que termina
const canalPrograma = (id, v) => { const p = QUIEN.get(id) || [id, '', v.canal, 'Deporte']; return { key: 'env-' + id, name: `${p[2]} · en directo`, quien: p[2], desc: `${p[2]} transmitiendo ahora · ${p[3]}`, es: 'audio', live: true, ads: true, cat: 'En directo ahora', vivo: v, items: [{ live: true, feed: 'UULV' + id.slice(2), title: v.title || p[2], img: `https://i.ytimg.com/vi/${v.id}/mqdefault.jpg`, dur: 86400 }] }; };
// un canal que pasó al directo no se repite en «En directo ahora» si ese mismo directo ya tiene su canal
const conVivo = (l) => { const p = new Set(l.filter((c) => c.key.startsWith('env-')).map((c) => c.vivo.id)); return (c) => !!c.vivo && c.cat !== 'En directo ahora' && !p.has(c.vivo.id); };
const esAgenda = (k) => k === CANAL_DEPORTES || k === CANAL_PROGRAMAS;
const avisoPC = (estado) => ({ key: 'mi-videoteca', name: 'Videoteca de la PC', desc: 'Tus videos de la PC de casa', es: 'audio', mine: true, items: [{ enlazar: estado, title: 'Conectá la PC de casa', dur: 86400, img: 'mascot/pato-casa.webp' }] });
const thumb = (it) => (it?.img ? it.img : it?.yt ? `https://i.ytimg.com/vi/${it.yt}/mqdefault.jpg` : it?.iaId ? `https://archive.org/services/img/${it.iaId}` : null);
// «lo último»: las noticias arrancan siempre por lo más nuevo; en los demás, cada 20 minutos toca otra fuente u otro de sus videos más nuevos
// por dónde va cada canal de «lo último» (video y hora en que empezó): al volver sigue de largo, como en la tele de siempre
const VA = 'patotv:va'; const vaLeer = () => { try { return JSON.parse(localStorage.getItem(VA)) || {}; } catch { return {}; } };
const vaGuardar = (k, v) => { const m = vaLeer(); delete m[k]; m[k] = v; for (const x of Object.keys(m).slice(0, -80)) delete m[x]; try { localStorage.setItem(VA, JSON.stringify(m)); } catch {} };
const vaPor = (k) => { const v = vaLeer()[k]; if (!v) return null; const s = (Date.now() - v.ini) / 1000; if (s < v.dur - 8) return { id: v.id, start: Math.max(0, Math.floor(s)), ...(v.hoy ? { hoy: v.hoy } : { suelto: true }), k: Date.now() }; if (v.hoy) marcarHoy(v.id); return null; };
const listaDe = (it) => { const f = it.feeds || [it.feed], n = Math.floor(Date.now() / 12e5); return { list: f[n % f.length], desde: it.feeds ? Math.floor(n / f.length) % 5 : 0, k: Date.now() }; };
// lo que da cada canal, en chico, para la guía del celular: [clave, portadas, título, empezó, termina, el que sigue, termina, el otro]
const corta = (u) => { const y = u?.match(/^https:\/\/i\.ytimg\.com\/vi\/([\w-]{11})\/mqdefault\.jpg$/); return y ? 'y:' + y[1] : u; };
const paraCel = (l) => l.map((c) => {
  const a = onAir(c), tapas = [...new Set([thumb(a?.it || c.items[0]), !c.live && thumb(c.items[1]), c.logo && 'l:' + c.logo].filter(Boolean))].slice(0, 3).map(corta), t = (it) => String(it?.title || '').slice(0, 90);
  return !a || c.live || a.it.live || a.it.feed ? [c.key, tapas, t(a?.it)] : [c.key, tapas, t(a.it), +a.startedAt, +a.endsAt, t(a.next), +a.afterAt, t(a.after)];
});
const hue = (s) => [...s].reduce((a, ch) => (a * 31 + ch.charCodeAt(0)) % 360, 7);
const CC_LANGS = { es: 'Español', en: 'Inglés', pt: 'Portugués', fr: 'Francés', it: 'Italiano' };
const shortName = (n) => n.replace(/\s*[—–-]\s*(en vivo|subtitulado|en inglés|dibujos|series)\s*$/i, '');
// Tira horizontal cómoda con mouse: flechas a los costados, rueda y arrastrar (en el celular, el dedo de siempre)
function Strip({ cls, resetKey, small, children }) {
  const box = useRef(); const [can, setCan] = useState([false, false]);
  const upd = () => { const el = box.current; if (el) setCan((p) => { const n = [el.scrollLeft > 4, el.scrollLeft < el.scrollWidth - el.clientWidth - 4]; return p[0] === n[0] && p[1] === n[1] ? p : n; }); };
  const go = (d) => box.current?.scrollBy({ left: d * box.current.clientWidth * 0.8, behavior: 'smooth' });
  useEffect(() => {
    const el = box.current; let drag = null;
    const wheel = (e) => {
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY) || e.ctrlKey) return;
      const px = e.deltaY * (e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? el.clientWidth : 1);
      const end = px > 0 ? el.scrollLeft >= el.scrollWidth - el.clientWidth - 2 : el.scrollLeft <= 1;
      if (end) return; // en la punta, la rueda sigue moviendo la página
      e.preventDefault(); el.scrollLeft += px;
    };
    const down = (e) => { if (e.pointerType === 'mouse' && e.button === 0) drag = { x: e.clientX, s: el.scrollLeft, moved: false }; };
    const move = (e) => { if (!drag) return; const dx = e.clientX - drag.x; if (Math.abs(dx) > 6) { drag.moved = true; el.classList.add('dragging'); } if (drag.moved) el.scrollLeft = drag.s - dx; };
    const up = () => { if (!drag) return; const m = drag.moved; drag = null; if (m) { const stop = (e) => { e.stopPropagation(); e.preventDefault(); }; addEventListener('click', stop, { capture: true, once: true }); setTimeout(() => { removeEventListener('click', stop, true); el.classList.remove('dragging'); }, 60); } };
    const nodrag = (e) => e.preventDefault();
    el.addEventListener('wheel', wheel, { passive: false }); el.addEventListener('pointerdown', down); el.addEventListener('dragstart', nodrag); addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', up);
    const ro = new ResizeObserver(upd); ro.observe(el);
    return () => { el.removeEventListener('wheel', wheel); el.removeEventListener('pointerdown', down); el.removeEventListener('dragstart', nodrag); removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); ro.disconnect(); };
  }, []);
  const first = useRef(true);
  useEffect(() => { if (first.current) first.current = false; else if (box.current) box.current.scrollLeft = 0; upd(); }, [resetKey]);
  return (
    <div className={'dock-strip' + (small ? ' small' : '')}>
      {can[0] && <button className="dock-arr l" tabIndex={-1} onClick={() => go(-1)} aria-label="Anteriores"><Ico name="ChevronLeft" size={small ? 16 : 26} /></button>}
      <div className={cls} ref={box} onScroll={upd}>{children}</div>
      {can[1] && <button className="dock-arr r" tabIndex={-1} onClick={() => go(1)} aria-label="Siguientes"><Ico name="ChevronRight" size={small ? 16 : 26} /></button>}
    </div>
  );
}
// Canalera flotante: todos los canales en miniatura sobre la tele, sin dejar de ver
function Dock({ channels, ci, onPick, onTune, onClose, inline }) {
  const groups = useMemo(() => { const m = new Map(); channels.forEach((c, i) => { const g = catOf(c); if (!m.has(g)) m.set(g, []); m.get(g).push(i); }); const fv = favoritos().map((k) => channels.findIndex((c) => c.key === k)).filter((i) => i >= 0); return [['Todos', channels.map((_, i) => i)], ...(fv.length ? [['Mis favoritos', fv]] : []), ...[...m].sort((x, y) => DOCK_ORDER.indexOf(x[0]) - DOCK_ORDER.indexOf(y[0]))]; }, [channels]);
  const [g, setG] = useState('Todos'); const [parte, setParte] = useState(null);
  const toda = (groups.find(([n]) => n === g) || groups[0])[1]; const partes = g === 'Todos' || g === 'Mis favoritos' ? [] : partesDe(toda.map((i) => channels[i]));
  const list = parte && partes.some(([p]) => p === parte) ? toda.filter((i) => channels[i].p === parte) : toda;
  const cur = useRef();
  const root = useRef();
  useEffect(() => { if (inline && innerWidth > 1020) root.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }, []);
  useEffect(() => { const b = root.current?.querySelector('.dock-cats .on'), p = b?.parentElement; if (p) p.scrollTo({ left: b.offsetLeft - p.clientWidth / 2 + b.offsetWidth / 2, behavior: 'smooth' }); }, [g]);
  const once = useRef(true);
  useEffect(() => { const b = cur.current, row = b?.parentElement; if (!row) return; const a = b.getBoundingClientRect(), w = row.getBoundingClientRect(); row.scrollBy({ left: a.left + a.width / 2 - (w.left + w.width / 2), behavior: once.current ? 'auto' : 'smooth' }); once.current = false; }, [ci]);
  // ← → recorren los canales de la categoría abierta
  useEffect(() => {
    const k = (e) => {
      if (/INPUT|SELECT|TEXTAREA/.test(e.target.tagName) || e.ctrlKey || e.altKey || e.metaKey) return;
      const b = boton(e), d = { der: 1, izq: -1 }[b];
      if (b === 'volver') { e.preventDefault(); onClose(); return; }
      if (b === 'ok') { if (e.target.closest?.('.dock-card,.dock-cats,.dock-x')) return; e.preventDefault(); onClose(); return; }
      // arriba y abajo: pasar de categoría (y sintonizar su primer canal)
      if (b === 'arriba' || b === 'abajo') { e.preventDefault(); const q = groups.findIndex(([n]) => n === g); const nx = groups[(q + (b === 'abajo' ? 1 : -1) + groups.length) % groups.length]; setG(nx[0]); setParte(null); if (!nx[1].includes(ci)) onTune(nx[1][0]); return; }
      if (!d) return;
      e.preventDefault(); const p = list.indexOf(ci); onTune(list[p < 0 ? 0 : (p + d + list.length) % list.length]);
    };
    addEventListener('keydown', k); return () => removeEventListener('keydown', k);
  }, [ci, list, onTune, g]);
  return (
    <div ref={root} className={'dock' + (inline ? ' inline' : '')} role={inline ? 'region' : 'dialog'} aria-label="Canales" onClick={(e) => { e.stopPropagation(); if (e.target === e.currentTarget) onClose(); }}>
      <div className="dock-sheet">
        <div className="dock-head">
          <b>Canales</b>
          <Strip cls="dock-cats" small>{groups.map(([n, l]) => <button key={n} className={g === n ? 'on' : ''} onClick={() => { setG(n); setParte(null); }}>{n}<small>{l.length}</small></button>)}</Strip>
          <button className="dock-x" onClick={onClose} aria-label="Cerrar"><Ico name="X" size={18} /></button>
        </div>
        {partes.length > 0 && <Strip cls="dock-partes" small resetKey={g}><button className={!parte ? 'on' : ''} onClick={() => setParte(null)}>Todo</button>{partes.map(([p, k]) => <button key={p} className={parte === p ? 'on' : ''} onClick={() => setParte(parte === p ? null : p)}>{p}<small>{k}</small></button>)}</Strip>}
        <Strip cls="dock-row" resetKey={g + parte}>
          {list.map((i) => { const c = channels[i], a = onAir(c), fijo = c.live || c.vivo || a?.it.live || a?.it.enlazar || a?.it.hoy; return (
            <button key={c.key} ref={i === ci ? cur : undefined} className={'dock-card' + (i === ci ? ' on' : '')} onClick={() => onPick(i)} title={descOf(c)}>
              <span className="dock-img" style={{ '--h': hue(c.name) }}><Portada c={c} air={a} />{(c.live || c.vivo) && <em>EN VIVO</em>}<b className="dc-n">{pad(c.n)}</b>{i === ci ? <span className="dc-q viendo">Viendo</span> : !fijo && a && <span className="dc-q">{resta(a.endsAt)}</span>}{!fijo && a && <i className="dc-b"><u style={{ width: `${Math.min(100, Math.max(2, ((Date.now() - a.startedAt) / (a.endsAt - a.startedAt)) * 100))}%` }} /></i>}</span>
              <span className="dc-t"><strong>{shortName(c.name)}</strong><em>{c.vivo ? c.vivo.title : c.live ? 'Transmitiendo ahora' : a?.it.title || ''}</em><small>{descOf(c)}</small></span>
            </button>); })}
        </Strip>
      </div>
    </div>
  );
}
const resta = (f) => { const m = Math.max(1, Math.round((f - Date.now()) / 60000)); return m > 59 ? `${Math.floor(m / 60)} h ${m % 60} min` : `${m} min`; };
const SPAN = 2 * 3600 * 1000; const PX = 6; // px por minuto
const PLUTO = [['Nickelodeon Clásico', '6824cda00101510f9eeaa011'], ['Hey Arnold!', '66c79221b1a34600087e264d'], ['Kenan y Kel', '5fcea93ffcf94500071c4b2f'], ['Los Padrinos Mágicos', '6322099c822bbc00074857db'], ['Bob Esponja', '6254598f5083f800076d8563'], ['Las Tortugas Ninja', '63dd5d7a4e83e700088fbca8'], ['Los Pitufos', '68a3a97fd8f7693ae3f8575f'], ['Hechizada', '631fb6be21b7440007b9f606'], ['Mi Bella Genio', '68ffc086a530e036bc8f0305'], ['Daria', '62d0895ebe7a970008785244'], ['Series Retro', '5de802659167b10009e7deba'], ['Cine Clásico', '609059dc63be6e0007b4eca6']];
// la portada de un canal: lo que está dando, el directo o su logo; si una foto no carga, prueba la siguiente
function Portada({ c, air }) {
  const srcs = useMemo(() => [...new Set([thumb(air?.it || c.items[0]), !c.live && thumb(c.items[1]), !c.live && thumb(c.items[5]), c.logo && 'logo:' + c.logo, ...(c.live ? [] : [9, 14, 20].map((k) => thumb(c.items[k])))].filter(Boolean))], [c.key, c.logo, air?.it.yt, air?.it.iaId, air?.it.img]);
  const [n, setN] = useState(0); useEffect(() => setN(0), [srcs]);
  const u = srcs[n]; if (!u) return <span className="pt-sin"><Ico name="Tv" size={30} /></span>;
  const logo = u.startsWith('logo:'); const av = logo && /googleusercontent|yt3\./.test(u); const sig = () => setN((x) => x + 1);
  return <span className={'pt' + (logo ? ' logo' : '') + (av ? ' av' : '')}>
    {av && <img className="pt-fondo" src={u.slice(5)} alt="" referrerPolicy="no-referrer" loading="lazy" />}
    <img key={u} src={logo ? u.slice(5) : u} alt="" loading="lazy" referrerPolicy="no-referrer" onError={sig} onLoad={(e) => { const w = e.currentTarget.naturalWidth; if (!logo && w <= 120 && /ytimg/.test(u) || w <= 1) sig(); }} />
  </span>;
}
// el código para conectar el celular como control
function MandoQR({ id, onClose }) {
  const local = /^(localhost|127\.|\[::1\])/.test(location.hostname);
  const url = `${local ? 'https://hijitosuy-cell.github.io/pato-cinema/' : location.origin + location.pathname.replace(/[^/]*$/, '')}mando.html#/mando/${id}`;
  const svg = useMemo(() => { const q = qrcode(0, 'M'); q.addData(url); q.make(); return q.createSvgTag({ cellSize: 6, margin: 2, scalable: true }); }, [url]);
  useEffect(() => { const k = (e) => e.key === 'Escape' && onClose(); addEventListener('keydown', k); return () => removeEventListener('keydown', k); }, []);
  const [como, setComo] = useState('conectando'); useEffect(() => oirMando(setComo), []);
  return createPortal(<div className="mando-qr" onClick={onClose}><div onClick={(e) => e.stopPropagation()}>
    <button className="cerrar" onClick={onClose} aria-label="Cerrar"><Ico name="X" size={18} /></button>
    <div className="mando-qr-code" dangerouslySetInnerHTML={{ __html: svg }} />
    <div><h2>Control con el celular</h2><p>Escaneá el código con la cámara del celular. También podés abrir Pato TV en el celular, tocar el botón <b>Control</b> y escribir:</p><code>{id.toUpperCase()}</code><em className={'mando-como ' + como} role="status">{{ listo: 'Listo para conectar', conectando: 'Preparando la conexión…', ocupado: 'Pato Cinema está abierto en otra ventana: cerrala y se conecta solo', 'sin-red': 'Sin conexión con el servidor: reintentando…' }[como]}</em><small>Queda guardado para siempre. Para tenerlo como app, tocá «Instalar» en el celular.</small></div>
  </div></div>, document.fullscreenElement || document.body);
}
function ChLogo({ c, air }) {
  return (
    <span className="epg-logo" style={{ '--h': hue(c.name) }}>
      <Portada c={c} air={air || onAir(c)} />
      {c.cat === 'En directo ahora' && <em className="epg-vivo">● EN VIVO</em>}
      <span className="epg-logo-t">{shortName(c.name)}</span>
    </span>
  );
}
function Epg({ channels, ci, now, onPick }) {
  const start = Math.floor(now / 1800000) * 1800000; // desde la media hora en punto
  const [an, setAn] = useState([0, 236, 76]); // ancho de la grilla, de la columna de canales y alto de fila: las dos horas ocupan todo el ancho que haya
  const px = Math.max(PX, (an[0] - an[1]) / (SPAN / 60000));
  const W = Math.floor((SPAN / 60000) * px);
  const x = (t) => ((t - start) / 60000) * px;
  const groups = useMemo(() => {
    const m = new Map();
    channels.forEach((c, k) => { const g = tandaDe(c) || catOf(c); if (!m.has(g)) m.set(g, []); m.get(g).push([c, k]); });
    return [...m].filter(([, l]) => l.length).sort((a, b) => ORDEN_GUIA.indexOf(a[0]) - ORDEN_GUIA.indexOf(b[0]));
  }, [channels]);
  const [cat, setCat] = useState(groups[0]?.[0]);
  const scroller = useRef(); const secs = useRef({});
  // solo se dibujan las secciones que están cerca de lo que se ve: con más de mil canales, la guía entera era pesada
  const [tope, setTope] = useState(0); const altos = useMemo(() => { let y = 40; return groups.map(([, l]) => { const a = y; y += 38 + l.length * an[2]; return [a, y]; }); }, [groups, an[2]]);
  useEffect(() => { const sc = scroller.current; if (!sc) return; const m = () => { const cs = getComputedStyle(sc.querySelector('.epg-grid')), f = sc.querySelector('.epg-row'); setAn([sc.clientWidth, parseFloat(cs.getPropertyValue('--chw')) || 236, f?.offsetHeight || 76]); }; const o = new ResizeObserver(m); o.observe(sc); return () => o.disconnect(); }, []);
  const nav = useRef();
  // la categoría activa siempre queda a la vista en la barra (en el celular es horizontal)
  useEffect(() => { const n = nav.current, b = n?.querySelector('.epg-cat.on'); if (n && b && n.scrollWidth > n.clientWidth) n.scrollTo({ left: b.offsetLeft - n.clientWidth / 2 + b.offsetWidth / 2, behavior: 'smooth' }); }, [cat]);
  const salto = useRef(0);
  const jump = (n) => { salto.current = Date.now(); setCat(n); const el = secs.current[n], sc = scroller.current; if (el && sc) sc.scrollTo({ top: el.offsetTop - 40, behavior: 'smooth' }); };
  const aParte = (gi, l, p) => { salto.current = Date.now(); scroller.current?.scrollTo({ top: altos[gi][0] - 2 + l.findIndex(([c]) => c.p === p) * an[2], behavior: 'smooth' }); };
  const onScroll = () => { const sc = scroller.current; if (sc) { const q = Math.floor(sc.scrollTop / 400) * 400; if (q !== tope) setTope(q); } if (!sc || Date.now() - salto.current < 900) return; let cur = groups[0]?.[0]; for (const n of [...groups.map(([g]) => g), 'Pluto']) { const el = secs.current[n]; if (el && el.offsetTop - 60 <= sc.scrollTop) cur = n; } if (cur !== cat) setCat(cur); };
  const blocks = (c) => {
    if (c.items[0]?.enlazar) return [{ t: c.items[0].title, a: start, b: start + SPAN, nota: c.key === CANAL_DEPORTES ? 'En directo y próximos' : c.key === CANAL_PROGRAMAS ? 'Los que están al aire ahora' : 'Entrá y seguí los pasos' }];
    if (c.items[0]?.hoy) return [{ t: c.items[0].title, a: start, b: start + SPAN, hoy: cuando(c.items[0].hoy[0][2]) }];
    if (c.live) return [{ t: c.items[0].title, a: start, b: start + SPAN, live: true }];
    const out = []; let t = start;
    for (let n = 0; n < 14 && t < start + SPAN; n++) {
      const a = onAir(c, t + 1000); if (!a) break;
      out.push({ t: a.it.title, y: a.it.year, a: a.startedAt.getTime(), b: a.endsAt.getTime() }); t = a.endsAt.getTime();
    }
    return out;
  };
  const avs = useAvisos(); const idAv = (c, bk) => `${c.key}@${Math.round(bk.a / 300000)}`;
  const avisar = (c, bk) => toast(alternarAviso({ id: idAv(c, bk), t: bk.t, c: shortName(c.name), ini: bk.a, key: c.key }) ? `Te aviso a las ${hm(new Date(bk.a))}: ${bk.t}` : 'Aviso quitado', 'BellRing');
  const left = (bk) => { const m = Math.max(1, Math.round((bk.b - now) / 60000)); return m > 59 ? `quedan ${Math.floor(m / 60)} h ${m % 60} min` : `quedan ${m} min`; };
  return (
    <div className="epg">
      <h2 className="ptv-gh"><Ico name="CalendarClock" size={20} /> Guía de canales <small>{channels.length} canales gratis</small></h2>
      <div className="epg-body">
        <nav className="epg-cats" aria-label="Categorías" ref={nav}>
          {groups.map(([n, l], gi) => <React.Fragment key={n}><button className={'epg-cat' + (cat === n ? ' on' : '')} onClick={() => jump(n)}>{n}<small>{l.length}</small></button>
            {cat === n && partesDe(l.map(([c]) => c)).map(([p]) => <button key={p} className="epg-parte" onClick={() => aParte(gi, l, p)}>{p}</button>)}</React.Fragment>)}
          <button className={'epg-cat' + (cat === 'Pluto' ? ' on' : '')} onClick={() => jump('Pluto')}>Más Nick en Pluto TV<small>{PLUTO.length}</small></button>
        </nav>
        <div className="epg-scroll" ref={scroller} onScroll={onScroll}>
          <div className="epg-grid" style={{ '--w': `${W}px` }}>
            <div className="epg-ruler"><span className="epg-corner"><b>Hoy</b> {hm(new Date(now))}</span><div className="epg-times">{[0, 1, 2, 3].map((h) => <span key={h} style={{ left: h * 30 * px }}>{hm(new Date(start + h * 1800000))}</span>)}</div></div>
            {groups.map(([n, l], gi) => (
              <React.Fragment key={n}>
                <div className="epg-sec" ref={(el) => { secs.current[n] = el; }}><span>{n}</span></div>
                {altos[gi][1] < tope - 1200 || altos[gi][0] > tope + 2600 ? <div style={{ height: l.length * an[2] }} /> : l.map(([c, k]) => (
                  <div key={c.key} className={'epg-row' + (k === ci ? ' on' : '')}>
                    <button className="epg-ch" onClick={() => onPick(k)} title={descOf(c)} aria-label={`Canal ${c.n}: ${c.name}. ${descOf(c)}`}><b>{c.n}</b><ChLogo c={c} air={c.live ? null : onAir(c, now)} /></button>
                    <div className="epg-line">
                      {blocks(c).map((bk, j) => {
                        const l0 = Math.max(0, x(bk.a)), r = Math.min(W, x(bk.b)); if (r - l0 < 2) return null;
                        const nowOn = bk.a <= now && now < bk.b, luego = bk.a > now + 60000, si = luego && avisado(avs, idAv(c, bk));
                        const an0 = r - l0, mini = an0 < 74, corto = an0 < 150;
                        return (
                          <button key={j} aria-label={bk.t} className={'epg-prog' + (mini ? ' mini' : '') + (nowOn ? ' now' : '') + (bk.live ? ' live' : '')} style={{ left: l0, width: r - l0 - 2 }} onClick={() => (luego ? avisar(c, bk) : onPick(k))} title={luego ? `${bk.t} · ${si ? 'quitar el aviso' : 'avisame cuando empiece'}` : bk.t}>
                            <b>{luego && r - l0 > 170 && <Ico name="BellRing" size={13} className={'epg-av' + (si ? ' on' : '')} />}{bk.t}</b><small>{bk.nota ? bk.nota : bk.hoy ? `Lo más nuevo · ${bk.hoy}` : bk.live ? '● En vivo · señal oficial' : nowOn ? (corto ? left(bk) : `Ahora · ${left(bk)}`) : corto ? hm(new Date(bk.a)) : `${hm(new Date(bk.a))} – ${hm(new Date(bk.b))}${bk.y ? ` · ${bk.y}` : ''}`}</small>
                            {nowOn && !bk.live && !bk.hoy && !bk.nota ? <i style={{ width: `${((now - bk.a) / (bk.b - bk.a)) * 100}%` }} /> : null}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </React.Fragment>
            ))}
            <div className="epg-sec" ref={(el) => { secs.current.Pluto = el; }}><span>Más Nick en Pluto TV · gratis, se abren aparte</span></div>
            {PLUTO.map(([name, id]) => (
              <a key={id} className="epg-row pluto" href={`https://pluto.tv/latam/live-tv/${id}`} target="_blank" rel="noreferrer">
                <span className="epg-ch"><b /><span className="epg-logo dark"><img src={`https://images.pluto.tv/channels/${id}/colorLogoPNG.png`} alt={name} loading="lazy" /></span></span>
                <span className="epg-line"><span className="epg-prog ext" style={{ left: 0, width: W - 2 }}><b>{name}</b><small>En español en Pluto TV · se abre en su web o app ↗</small></span></span>
              </a>
            ))}
            <i className="epg-now" style={{ left: `calc(var(--chw) + ${x(now)}px)` }} />
          </div>
        </div>
      </div>
    </div>
  );
}

// las señales en vivo que no contestan se abandonan enseguida, en vez de esperar los 20 segundos de siempre
const RAPIDO = { default: { maxTimeToFirstByteMs: 6000, maxLoadTimeMs: 9000, timeoutRetry: { maxNumRetry: 1, retryDelayMs: 0, maxRetryDelayMs: 0 }, errorRetry: { maxNumRetry: 2, retryDelayMs: 600, maxRetryDelayMs: 2000 } } };

export default function Tv() {
  const [vtLoc, setVtLoc] = useState([]); // videos guardados en este aparato
  const { data: cargado, loading, error } = useAsync(async () => {
    const [l1, pc, dir, hoy] = await Promise.all([fetch('seed/tv/channels.json').then((r) => { if (!r.ok) throw new Error('Sin programación'); return r.json(); }), fetch('seed/tv/solo-pc.json').then((r) => (r.ok ? r.json() : [])).catch(() => []), directos(1200).catch(() => ({ on: [] })), Promise.race([programacionDelDia().catch(() => null), new Promise((ok) => setTimeout(ok, 2500, null))])]); // lo que tarde más se suma solo después
    // canales que existen solo en esta PC (archivo que no se sube a internet)
    const l0 = [...l1, ...(Array.isArray(pc) ? pc : [])];
    mudarCanales(l0);
    // los programas vienen compactos: [id, título, segundos]
    const l = sinRepetir(l0.map((c) => ({ ...c, items: c.items.map((i) => (Array.isArray(i) ? { yt: i[0], title: i[1], dur: i[2], es: c.es } : i)) })));
    const out = l.filter((c) => c.items.length && (!c.months || c.months.includes(new Date().getMonth() + 1)));
    // tu canal: todo lo que subiste a Mi videoteca, las series en orden de capítulos
    setVtLoc(await videosDeAca());
    return { base: out, on: dir.on, hoy };
  }, []);
  // al guardar o borrar un video, el canal 10 se actualiza solo
  useEffect(() => { let off, vivo = true; import('../lib/videoteca.js').then((m) => { if (vivo) off = m.onVideoteca(() => videosDeAca().then((l) => vivo && setVtLoc((a) => (firma(a) === firma(l) ? a : l)))); }); return () => { vivo = false; off?.(); }; }, []);
  const [pc, setPc] = useState({ estado: 'buscando', l: [] }); const hayLoc = vtLoc.length > 0; const hayLocRef = useRef(hayLoc); hayLocRef.current = hayLoc;
  useEffect(() => {
    if (!cargado || (hayLocRef.current && /^localhost$/.test(location.hostname))) return; let vivo = true, t, hay = false;
    // mientras no haya videos, el canal 10 explica cómo conectar la PC; se sigue probando solo hasta que conteste
    const poner = (estado, l = []) => vivo && setPc((a) => (a.estado === estado && estado !== 'preparando' && firma(a.l) === firma(l) ? a : { estado, l }));
    const otraVez = (ms) => { clearTimeout(t); t = setTimeout(() => buscar(false), ms); };
    const buscar = (avisar) => import('../lib/casa.js').then(async (m) => {
      if (!m.hayCasa()) { poner('sin-codigo'); return; } if (avisar) poner('buscando'); m.atenderAlServiceWorker(); const l = await m.listaDeLaPC().catch(() => null); if (!vivo) return;
      if (!l?.length) { hay = false; poner(l ? 'vacia' : 'no-contesta'); otraVez(hayLocRef.current ? 60000 : 12000); return; }
      const ya = l.filter((v) => !v.prep); hay = ya.length > 0; poner(hay ? 'ok' : 'preparando', ya.map((v) => ({ ...filaVt(v), casa: v.id })));
      if (ya.length) import('../lib/guardar.js').then((g) => g.retomar(l));
      if (ya.length < l.length) otraVez(20000); // los que la PC todavía está preparando se suman solos
    });
    const otro = () => { clearTimeout(t); buscar(true); }; buscar(true); addEventListener('patotv:casa', otro);
    const nuevo = () => { if (!hay) otraVez(800); }; addEventListener('patotv:familia', nuevo); // apareció otro aparato de casa
    const seFue = () => { hay = false; poner('no-contesta'); otraVez(3000); }; addEventListener('patotv:sin-pc', seFue); // la PC se apagó: queda lo guardado acá
    return () => { vivo = false; clearTimeout(t); removeEventListener('patotv:casa', otro); removeEventListener('patotv:familia', nuevo); removeEventListener('patotv:sin-pc', seFue); };
  }, [cargado]);
  // canal 10: lo guardado en este aparato y, si la PC está prendida, también lo de la PC
  const canal10 = useMemo(() => {
    const ya = new Set(vtLoc.map((i) => i.de).filter(Boolean)); const l = [...vtLoc, ...pc.l.filter((i) => !ya.has(i.casa.split('~')[0]))].sort((a, b) => a.title.localeCompare(b.title, 'es', { numeric: true }));
    return l.length ? { key: 'mi-videoteca', name: hayLoc ? 'Mi videoteca' : 'Videoteca de la PC', desc: hayLoc ? '' : 'Tus videos de la PC de casa', es: 'audio', mine: true, items: l } : avisoPC(pc.estado);
  }, [vtLoc, pc]);
  const [on, setOn] = useState(null);
  const [hoy, setHoy] = useState(null); // lo de estos días, que se vuelve a pedir cada media hora
  useEffect(() => { const t = setInterval(() => { if (!document.hidden) programacionDelDia().then((h) => h && setHoy(h)).catch(() => {}); }, 600000); return () => clearInterval(t); }, []);
  useEffect(() => { if (!cargado || cargado.hoy) return; programacionDelDia().then((h) => h && setHoy(h)).catch(() => {}); }, [cargado]); // no llegó a tiempo al prender la tele
  const [vivos, setVivos] = useState({}); // canales de YouTube que están transmitiendo ahora
  const [alAire, setAlAire] = useState(() => new Map()); const [juegos, setJuegos] = useState(() => new Map()); // partidos que se están jugando: cada uno es un canal
  const onVivo = useCallback((k, v) => setVivos((m) => (m[k]?.id === v?.id ? m : { ...m, [k]: v || undefined })), []);
  const channels = useMemo(() => cargado && numerar(unSolo([PARTIDOS, PROGRAMAS_VIVO, ...aplicarDelDia(cargado.base, hoy || cargado.hoy).filter((c) => !c.flojo || vivos[c.key]), canal10, ...[...QUIEN.keys()].filter((k) => alAire.has(k)).map((k) => canalPrograma(k, alAire.get(k))), ...[...juegos].filter(([k, v]) => ![...alAire.values()].some((x) => x.id === v.id)).map(([k, v]) => canalPrograma(k, v)), ...(on || cargado.on)].map((c) => (vivos[c.key] ? { ...c, vivo: vivos[c.key] } : c))), catOf), [cargado, canal10, on, hoy, vivos, alAire, juegos]);
  useEffect(() => { if (delServidor) ponerDelServidor(delServidor.p, delServidor.t); }, [cargado, hoy]);
  useEffect(() => {
    if (!cargado) return; let stop = false;
    const todos = cargado.base.map((c) => [c.key, vivosDe(c)]).filter((x) => x[1].length);
    const l = todos.map(([k, y]) => [k, y.filter((id) => !EN_VIVO.has(id))]).filter((x) => x[1].length); // los programas se averiguan una sola vez para todos
    const puestos = new Set(); let antes = ''; const dejar = oirProgramas((m) => { const s = [...m].map(([k, v]) => k + v.id).join(); if (s === antes) return; antes = s; setAlAire(m);
      for (const [k, y] of todos) { const id = y.find((x) => m.has(x)); if (id) { puestos.add(k); onVivo(k, m.get(id)); } else if (puestos.delete(k)) onVivo(k, null); } });
    const t2 = setTimeout(buscarProgramas, 6000), i2 = setInterval(() => document.hidden || buscarProgramas(), 600000);
    const ver = async () => { for (const [k, y] of l) { if (stop) return; if (document.hidden) continue; const v = await probarVarios(y, () => stop); if (stop) return; if (v !== undefined) onVivo(k, v); await new Promise((ok) => setTimeout(ok, 1200)); } };
    const t = setTimeout(ver, 8000), i = setInterval(ver, 600000); return () => { stop = true; dejar(); clearTimeout(t); clearInterval(i); clearTimeout(t2); clearInterval(i2); };
  }, [cargado]);
  // los canales de fútbol y radio que juntan varias cuentas pasan solos al relato o partido que esté en vivo de verdad
  useEffect(() => {
    if (!cargado) return; let stop = false; const puestos = new Map();
    const de = cargado.base.filter((c) => !vivosDe(c).length && /Deporte|deporte|fútbol|Fútbol|Uruguay/.test(c.cat || '')).map((c) => [c.key, new Set((c.items[0]?.feeds || []).map((f) => f.replace(/^UU(LF)?/, 'UC')))]).filter((x) => x[1].size);
    const ver = async () => {
      if (document.hidden) return; const n = Date.now() / 60000, l = (await agendaDeportes().catch(() => [])).filter((e) => e[3] <= n + 3 && n - e[3] < 300).slice(-16);
      const si = []; for (const e of l) { if (stop) return; const v = await probarVivo(e[0]); if (v) si.push([e, v]); }
      if (!stop) setJuegos((m) => { const x = new Map(si.map(([e, v]) => ['dep-' + v.id, { id: v.id, title: e[1], canal: DEPORTES.find((y) => y[0] === e[2])?.[2] || 'Deporte' }])); return [...x.keys()].join() === [...m.keys()].join() ? m : x; });
      if (stop) return; for (const [k, s] of de) { const x = si.filter(([e]) => s.has(e[2])).at(-1); if (x) { puestos.set(k, 1); onVivo(k, x[1]); } else if (puestos.delete(k)) onVivo(k, null); }
    };
    const t = setTimeout(ver, 5000), i = setInterval(ver, 240000); return () => { stop = true; clearTimeout(t); clearInterval(i); };
  }, [cargado]);
  // cada minuto se mira quién sigue en directo; se da por terminado recién a la segunda vez que no aparece
  useEffect(() => {
    if (!cargado) return; let cur = cargado.on, stop = false; const faltas = new Map();
    const ver = async () => {
      if (document.hidden) return; const r = await directos(15000).catch(() => null); if (!r || stop) return;
      const keys = new Set(r.on.map((c) => c.key)); const quedan = cur.filter((c) => { if (keys.has(c.key)) { faltas.delete(c.key); return true; } if (r.sinResp.has(c.key) || r.sinResp.top && c.key.startsWith('kick-')) return true; const n = (faltas.get(c.key) || 0) + 1; faltas.set(c.key, n); return n < 2; });
      const ya = new Set(quedan.map((c) => c.quien)); const next = [...quedan, ...r.on.filter((c) => !ya.has(c.quien))];
      if (next.map((c) => c.key).join() !== cur.map((c) => c.key).join()) { cur = next; setOn(next); }
    };
    const t0 = setTimeout(ver, 4000), t = setInterval(ver, 60000); return () => { stop = true; clearTimeout(t0); clearInterval(t); };
  }, [cargado]);
  const [apagada, setApagada] = useState(false);
  const [yo, setYo] = useState(actual); const suyos = useMemo(() => permitidos(channels, yo.m), [channels, yo.m]); // cada persona de la casa ve lo suyo
  if (loading) return <div className="ptv"><div className="ptv-center"><Loader text="Encendiendo la tele…" /></div></div>;
  if (error || !channels?.length) return <div className="ptv"><div className="ptv-center"><Ico name="Tv" size={44} /><p>No hay programación disponible ahora.</p><a className="btn" href="#/">Volver</a></div></div>;
  if (apagada) return <Apagada onPrender={() => setApagada(false)} />;
  return <TvSet key={yo.id + yo.m} yo={yo} onPerfil={() => setYo(actual())} channels={suyos} onVivo={onVivo} onApagar={() => setApagada(true)} />;
}
// la tele apagada: no queda nada sonando ni cargando; con un toque, cualquier botón o el celular se prende en el mismo canal
function Apagada({ onPrender }) {
  const [, tic] = useState(0);
  useEffect(() => {
    if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
    const nace = Date.now(), p = () => { if (Date.now() - nace > 700) { window.__ptvGesture = true; onPrender(); } };
    const k = (e) => { if (e.ctrlKey || e.altKey || e.metaKey) return; e.preventDefault(); p(); };
    addEventListener('keydown', k); const i = setInterval(() => tic((x) => x + 1), 15000);
    if (codigoGuardado()) { abrirTele((d) => { if (d?.c === 'apagar' || d?.c === 'dormir') return; if (d?.c === 'pick' && d.key) try { localStorage.setItem('patotv:canal', d.key); } catch {} p(); }).catch(() => {}); contarALosCelulares({ apagada: true, dormir: null }); }
    return () => { removeEventListener('keydown', k); clearInterval(i); soltarTele(); contarALosCelulares({ apagada: false }); };
  }, []);
  return createPortal(<button className="tv-apagada" onClick={onPrender}><b>{hm(new Date())}</b><span><Ico name="Power" size={22} /> Tocá para prender la tele</span></button>, document.body);
}


const leer = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
const estiloGuardado = () => { try { const k = localStorage.getItem('patotv:look'); return STYLES.some(([x]) => x === k) ? k : ({ portatil: 't60', neon: 't80' }[k] || 'retro'); } catch { return 'retro'; } };
// «Un Agente Fuera de Serie - Película Completa Doblada | NetMovies» → «Un Agente Fuera de Serie»
const SOBRA = /pel[ií]cula|doblad|en espa[nñ]ol|latino|gratis|\bHD\b|\b4k\b|netmovies|movie central|cindie|televisi[oó]n$|^axn|completa$/i;
const tituloCorto = (t = '') => { const [a, ...r] = t.split(/\s+(?:[-|–—•\\]|\/\/|\|\|)\s+|\s*\|\s*/).map((x) => x.trim()).filter(Boolean); return a ? [a, ...r.filter((x) => !SOBRA.test(x) && x.length > 2)].slice(0, 2).join(' · ') : t; };
// sonido: si ya se tocó algo en la app, los navegadores dejan arrancar con sonido
// en iPhone y iPad un reproductor ajeno solo puede sonar si el toque es sobre el propio video: ahí los directos esperan el toque en ▶
const IOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const gestured = () => !!(window.__ptvGesture || navigator.userActivation?.hasBeenActive);
const ytDe = (c) => c.ytlive || c.items[0]?.ytlive;
// todas las cuentas de un canal que hacen programas en directo: alcanza con que una esté al aire
// (los que solo juntan videos de varias cuentas no pasan al directo: cada directo ya tiene su canal y se vería repetido)
const vivosDe = (c) => [...new Set([ytDe(c), ...(c.vivos || [])].filter(Boolean))];
// cada directo se ve en un solo canal; la excepción son los que buscan «lo que haya en vivo» (c.vivos)
const unSolo = (l) => { const s = new Set(); return l.map((c) => { if (!c.vivo || c.vivos || c.cat === 'En directo ahora') return c; if (s.has(c.vivo.id)) return { ...c, vivo: undefined }; s.add(c.vivo.id); return c; }).filter((c, _, a) => c.cat !== 'En directo ahora' || !c.vivo || !s.has(c.vivo.id)); };
const probarVarios = async (l, parar = () => false) => { let sin = false; for (const y of l) { const v = await probarVivo(y); if (v) return v; if (v === undefined) sin = true; if (parar()) return undefined; } return sin ? undefined : null; };
function useCelular() {
  const q = '(max-width: 640px)'; const [si, set] = useState(() => matchMedia(q).matches);
  useEffect(() => { const m = matchMedia(q), f = () => set(m.matches); m.addEventListener('change', f); return () => m.removeEventListener('change', f); }, []);
  return si;
}
// Canalera del celular: categorías a la izquierda y canales a la derecha, todo hacia abajo con el dedo, y un buscador
const recientes = () => { try { return JSON.parse(localStorage.getItem('patotv:rec') || '[]'); } catch { return []; } };
const llano = (t) => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
function Canalera({ channels, ci, onPick, onClose, cat }) {
  const groups = useMemo(() => {
    const m = new Map(); channels.forEach((c, i) => { const g = catOf(c); if (g === 'En directo ahora') return; if (!m.has(g)) m.set(g, []); m.get(g).push(i); });
    const cv = conVivo(channels); const vivo = channels.flatMap((c, i) => (cv(c) || c.cat === 'En directo ahora' || c.items[0]?.cam ? [i] : []));
    const rec = recientes().map((k) => channels.findIndex((c) => c.key === k)).filter((i) => i >= 0);
    const fv = favoritos().map((k) => channels.findIndex((c) => c.key === k)).filter((i) => i >= 0);
    return [...(fv.length ? [['Mis favoritos', fv]] : []), ...(rec.length > 1 ? [['Últimos vistos', rec]] : []), ...(vivo.length ? [['En directo ahora', vivo]] : []), ['Todos', channels.map((_, i) => i)], ...[...m].sort((x, y) => DOCK_ORDER.indexOf(x[0]) - DOCK_ORDER.indexOf(y[0]))];
  }, [channels]);
  const [g, setG] = useState(() => cat || catOf(channels[ci])); const [q, setQ] = useState('');
  const conPartes = !q && !/^(Todos|Mis favoritos|Últimos vistos|En directo ahora)$/.test(g);
  const navR = useRef(), lisR = useRef(); const primera = useRef(true);
  const list = useMemo(() => {
    if (!q.trim()) return (groups.find(([n]) => n === g) || groups.find(([n]) => n === 'Todos'))[1];
    const t = llano(q.trim()); if (/^\d+$/.test(t)) return channels.flatMap((c, i) => (String(c.n).startsWith(t) ? [i] : []));
    return channels.flatMap((c, i) => (llano(c.name + ' ' + (descOf(c) || '') + ' ' + catOf(c)).includes(t) ? [i] : []));
  }, [groups, g, q, channels]);
  useEffect(() => {
    const l = lisR.current; if (!l) return;
    const on = primera.current && l.querySelector('.can-r.on'); l.scrollTop = on ? on.offsetTop - l.offsetTop - 8 : 0;
    if (primera.current) { const b = navR.current?.querySelector('.on'); if (b) navR.current.scrollTop = b.offsetTop - navR.current.offsetTop - 50; }
    primera.current = false;
  }, [g, q]);
  return (
    <div className="can" role="dialog" aria-label="Canales" onClick={(e) => e.stopPropagation()} onDoubleClick={(e) => e.stopPropagation()}>
      <div className="can-top">
        <label className="can-q"><Ico name="Search" size={18} /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar canal o número" enterKeyHint="search" aria-label="Buscar canal" />{q && <button onClick={() => setQ('')} aria-label="Borrar"><Ico name="X" size={16} /></button>}</label>
        <button className="can-x" onClick={onClose} aria-label="Cerrar"><Ico name="X" size={22} /></button>
      </div>
      <div className="can-b">
        {!q && <nav className="can-cats" ref={navR} aria-label="Categorías">{groups.map(([n]) => <button key={n} className={(g === n ? 'on' : '') + (n === 'En directo ahora' ? ' vivo' : '')} onClick={() => setG(n)}>{n}</button>)}</nav>}
        <div className="can-l" ref={lisR}>
          {!list.length && <p className="can-nada">No hay canales con «{q}»</p>}
          {list.map((i, j) => { const c = channels[i], a = onAir(c), v = c.vivo || c.items[0]?.cam || c.live && !c.items[0]?.feed, tit = conPartes && c.p && c.p !== channels[list[j - 1]]?.p; return (<React.Fragment key={c.key}>
            {tit && <h4 className="can-p">{c.p}</h4>}<button className={'can-r' + (i === ci ? ' on' : '')} onClick={() => onPick(i)}>
              <span className="dock-img" style={{ '--h': hue(c.name) }}><Portada c={c} air={a} />{v && <em>EN VIVO</em>}</span>
              <span className="can-t"><strong><b>{c.n}</b> {shortName(c.name)}</strong><small>{c.vivo ? c.vivo.title : c.live ? descOf(c) : a?.it.title || ''}</small></span>
            </button></React.Fragment>); })}
        </div>
      </div>
    </div>
  );
}
// En la compu: escribir el número o el nombre de un canal y saltar directo, esté donde esté
function IrACanal({ channels, onPick }) {
  const [q, setQ] = useState(''); const [k, setK] = useState(0); const [ab, setAb] = useState(false); const inp = useRef();
  const l = useMemo(() => {
    const t = llano(q.trim()); if (!t) return []; const f = [];
    if (/^\d+$/.test(t)) { channels.forEach((c, i) => { if (String(c.n).startsWith(t)) f.push(i); }); f.sort((a, b) => (channels[b].n === +t) - (channels[a].n === +t)); }
    else { const p = [[], [], [], []]; channels.forEach((c, i) => { const n = llano(c.name); p[n.startsWith(t) ? 0 : n.includes(t) ? 1 : llano((descOf(c) || '') + ' ' + catOf(c)).includes(t) ? 2 : 3].push(i); }); f.push(...p[0], ...p[1], ...p[2]); }
    return f.slice(0, 7);
  }, [q, channels]);
  useEffect(() => setK(0), [q]);
  useEffect(() => { const f = (e) => { if (e.key === '/' && !/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) { e.preventDefault(); inp.current?.focus(); } }; addEventListener('keydown', f); return () => removeEventListener('keydown', f); }, []);
  const ir = (i) => { if (i == null) return; onPick(i); setQ(''); setAb(false); inp.current?.blur(); };
  const tecla = (e) => {
    if (e.key === 'Enter') { e.preventDefault(); ir(l[k]); } else if (e.key === 'Escape') { setQ(''); inp.current?.blur(); }
    else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (l.length) setK((x) => (x + (e.key === 'ArrowDown' ? 1 : -1) + l.length) % l.length); }
  };
  return (
    <div className="ir-canal" onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setAb(false); }}>
      <label><Ico name="Search" size={17} /><input ref={inp} value={q} onFocus={() => setAb(true)} onChange={(e) => { setQ(e.target.value); setAb(true); }} onKeyDown={tecla} placeholder="Ir al canal: número o nombre" aria-label="Ir al canal" autoComplete="off" spellCheck={false} /></label>
      {ab && q.trim() && <div className="ir-lista">
        {!l.length && <p>No hay canales con «{q.trim()}»</p>}
        {l.map((i, j) => { const c = channels[i]; return <button key={c.key} className={j === k ? 'on' : ''} onMouseEnter={() => setK(j)} onMouseDown={(e) => e.preventDefault()} onClick={() => ir(i)}><span className="dock-img" style={{ '--h': hue(c.name) }}><Portada c={c} air={onAir(c)} /></span><b>{c.n}</b><span>{shortName(c.name)}</span></button>; })}
      </div>}
    </div>
  );
}
// Guía del celular: las categorías en mosaico; al tocar una se abre la canalera ahí
function GuiaCel({ channels, onCat }) {
  // de portada, un canal de la categoría que tenga foto propia (mejor que uno que solo tiene logo) y que no se repita
  const tapa = useMemo(() => {
    const usados = new Set(), m = {}; const foto = (c) => !!thumb(onAir(c)?.it || c.items[0]);
    for (const c of [...channels.filter(conVivo(channels)).map((x) => ({ c: x, g: 'En directo ahora' })), ...channels.map((x) => ({ c: x, g: catOf(x) }))])
      if ((!m[c.g] || (!foto(m[c.g]) && foto(c.c))) && !usados.has(c.c.key)) { m[c.g] = c.c; usados.add(c.c.key); }
    return m;
  }, [channels]);
  const groups = useMemo(() => { const m = new Map(); channels.forEach((c) => { const g = catOf(c); m.set(g, (m.get(g) || 0) + 1); }); const v = channels.filter(conVivo(channels)).length; if (v) m.set('En directo ahora', (m.get('En directo ahora') || 0) + v); return [...m].sort((x, y) => (y[0] === 'En directo ahora') - (x[0] === 'En directo ahora') || DOCK_ORDER.indexOf(x[0]) - DOCK_ORDER.indexOf(y[0])); }, [channels]);
  return (
    <div className="guia-cel">
      <h2 className="ptv-gh"><Ico name="LayoutGrid" size={20} /> Todos los canales</h2>
      <div>{groups.map(([n, k]) => <button key={n} className={n === 'En directo ahora' ? 'vivo' : ''} style={{ '--h': hue(n) }} onClick={() => onCat(n)}><span className="gc-foto">{tapa[n] && <Portada c={tapa[n]} air={onAir(tapa[n])} />}</span><b>{n}</b><small>{k} {k === 1 ? 'canal' : 'canales'}</small></button>)}</div>
    </div>
  );
}
const faltaPara = (f) => { const m = Math.max(1, Math.round((f - Date.now()) / 60000)); return m === 1 ? 'Falta 1 min' : m < 60 ? `Faltan ${m} min` : `Faltan ${Math.floor(m / 60)} h ${m % 60} min`; };
function TvSet({ channels, onVivo, onApagar, yo, onPerfil }) {
  const [fijo, setLook] = useState(estiloGuardado); const [autoSala, setAutoSala] = useState(() => leer('patotv:sala-auto') === '1'); const [luzSala, setLuzSala] = useState(() => leer('patotv:luz') || 'auto'); const [con3d, setCon3d] = useState(null); // null: preparando la sala
  const [salas, setSalas] = useState(false); const anotar = (k, v) => { try { localStorage.setItem(k, v); } catch {} };
  const ponerLook = (k) => { const a = k === 'auto'; setAutoSala(a); anotar('patotv:sala-auto', a ? '1' : '0'); if (!a) { setLook(k); anotar('patotv:look', k); } }; const ponerLuz = (k) => { setLuzSala(k); anotar('patotv:luz', k); };
  const nextLook = () => { const i = STYLES.findIndex(([k]) => k === look); const n = STYLES[(i + 1) % STYLES.length]; ponerLook(n[0]); toast(`Tele: ${n[1]}`, 'Tv'); };
  // el canal se recuerda por su clave: aunque entren o salgan directos, la tele sigue en el mismo
  const [key, setKey] = useState(() => { let k; try { k = localStorage.getItem('patotv:canal'); } catch {} return (channels.find((c) => c.key === k) || channels.find((c) => !c.live) || channels[0]).key; });
  useEffect(() => { const t = setTimeout(() => { try { localStorage.setItem('patotv:rec', JSON.stringify([key, ...recientes().filter((k) => k !== key)].slice(0, 15))); } catch {} }, 6000); return () => clearTimeout(t); }, [key]);
  const ultimo = useRef(null); const pos = channels.findIndex((c) => c.key === key);
  const ci = pos >= 0 ? pos : 0;
  const ch = pos >= 0 ? channels[pos] : ultimo.current || channels[0];
  const look = (autoSala && epocaDe(ch)) || fijo;
  useEffect(() => { if (pos >= 0) ultimo.current = channels[pos]; }, [pos, channels]);
  // terminó el directo que se estaba viendo: aviso y sus videos grabados
  useEffect(() => {
    if (pos >= 0) return; const q = ultimo.current?.quien; const g = q && grabadosDe(q, channels);
    toast(q ? `${q} terminó el directo${g ? ` · seguimos con ${g.name}` : ''}` : 'Ese canal ya no está', 'Tv');
    const n = g || channels.find((c) => !c.live) || channels[0]; setKey(n.key); try { localStorage.setItem('patotv:canal', n.key); } catch {}
    if (!g) setDock(true);
  }, [pos, channels]);
  const [air, setAir] = useState(() => onAir(ch));
  const [staticOn, setStatic] = useState(true);
  const [osd, setOsd] = useState(true);
  const [muted, setMuted] = useState(false);
  const [vol, setVol] = useState(() => { const x = parseFloat(localStorage.getItem('patotv:vol')); return x >= 0 && x <= 1 ? x : 0.9; }); const volRef = useRef(vol); volRef.current = vol; const reintentosSonido = useRef(0); const pedidoSonido = useRef(0); const bajada = useRef(false); const pidioVol = useRef(0);
  const [needTap, setNeedTap] = useState(false);
  const [ytWait, setYtWait] = useState(false); // YouTube no arrancó solo: hay que tocar su ▶
  const [ante, setAnte] = useState(0); const anteDe = useRef(0); // presentación del canal mientras YouTube muestra su título y sus botones (los primeros segundos de cada video)
  useEffect(() => { if (!ante) return; const t = setTimeout(() => setAnte(0), 3100); return () => clearTimeout(t); }, [ante]);
  const [ytOn, setYtOn] = useState(false);     // YouTube está reproduciendo
  const [remoteOpen, setRemoteOpen] = useState(false);
  // el mando nunca tapa la imagen: va debajo de la pantalla de la tele o, si abajo no entra, al costado (y la tele se achica)
  const [rmLado, setRmLado] = useState(false);
  useEffect(() => {
    if (!remoteOpen) { setRmLado(false); return; }
    const medir = () => {
      const el = screenRef.current; if (!el) return;
      const alto = el.offsetHeight, lado = innerHeight - alto - 24 < 290; setRmLado(lado);
      el.style.scrollMarginTop = '10px'; el.scrollIntoView({ block: 'start' });
      requestAnimationFrame(() => document.documentElement.style.setProperty('--rm-top', Math.round(el.getBoundingClientRect().bottom + 10) + 'px'));
    };
    medir(); const t = setTimeout(medir, 350); addEventListener('resize', medir);
    return () => { clearTimeout(t); removeEventListener('resize', medir); };
  }, [remoteOpen]);
  const [fs, setFs] = useState(false); const [pf, setPf] = useState(false); const [lleno, setLleno] = useState(false); const f11 = useRef(false); // lleno: pantalla completa pedida desde el celular
  const [dock, setDock] = useState(false); const cel = useCelular(); const tel = cel || pf || document.documentElement.classList.contains('tel-h'); // celular, parado o acostado
  const abrirCanalera = (cat) => { setRemoteOpen(false); setDock(cat || true); };
  // en el celular la canalera va debajo de la imagen: la tele queda a la vista
  useEffect(() => {
    if (!dock || !cel) return; window.scrollTo(0, 0);
    const medir = () => { const e = document.querySelector('.crt-screen'); if (e) document.documentElement.style.setProperty('--can-top', Math.round(Math.min(e.getBoundingClientRect().bottom + 10, innerHeight * 0.52)) + 'px'); };
    medir(); document.documentElement.classList.add('can-on'); return () => document.documentElement.classList.remove('can-on');
  }, [!!dock, cel]);
 const toque = useRef(null);
  const [teclas, setTeclas] = useState(false);
  const [cc, setCc] = useState(() => { try { return localStorage.getItem('patotv:cc') !== '0'; } catch { return true; } });
  const [sub, setSub] = useState(null); // { url, label }
  const [ccMsg, setCcMsg] = useState(null);
  const [, tick] = useState(0);
  const vref = useRef(); const screenRef = useRef(); const crtRef = useRef(); const noiseRef = useRef(); const osdT = useRef();

  const showOsd = () => { setOsd(true); clearTimeout(osdT.current); osdT.current = setTimeout(() => setOsd(false), document.documentElement.classList.contains('pf-on') ? 6000 : 3500); };
  const autoMuted = useRef(false);
  const tune = useCallback((k) => { const n = (k + channels.length) % channels.length; if (autoMuted.current) { autoMuted.current = false; setMuted(false); setNeedTap(false); } setKey(channels[n].key); try { localStorage.setItem('patotv:canal', channels[n].key); } catch {} }, [channels]);
  // canal + y −: por todos, o solo entre los favoritos si así lo eligió
  const pend = useRef({ t: 0, n: 0 });
  const paso = (d) => { const base = Date.now() - pend.current.t < 1500 ? pend.current.n : ci; const f = soloFav ? pasoFav(channels, favs, base, d) : null; const n = ((f ?? base + d) + channels.length) % channels.length; pend.current = { t: Date.now(), n }; tune(n); };
  const tuneNum = (num) => { const j = channels.findIndex((c) => c.n === num); if (j >= 0) tune(j); else toast(`El canal ${num} no existe`, 'Tv'); };
  const { num: digits, marcar, borrar: borrarNum, ya: irNum, hay: hayNum } = useNumero(channels.at(-1)?.n, tuneNum);
  const press = (d) => { marcar(d); showOsd(); };

  // Sintonizar: estática, buscar lo que se está emitiendo y saltar al minuto exacto
  const [placa, setPlaca] = useState(false); const placaT = useRef(); const antes = useRef({});
  useEffect(() => { const t = setTimeout(() => { prepararCortina(); prepararMusica(); }, 6000); return () => clearTimeout(t); }, []);
  // Cada tanto, la cortina trae la promo de la programación, como en la tele de antes: «Maratón de Navidad», «Esta noche en Pato TV»…
  // Como mucho una cada dos horas, con lo que empieza enseguida en otros canales
  const [promo, setPromo] = useState(null); const ultPromo = useRef((() => { try { return +localStorage.getItem('patotv:promo') || 0; } catch { return 0; } })());
  const armarPromo = () => {
    const ahora = Date.now(), d = new Date(), ok = (c) => c.key !== ch.key && c.n && c.cat !== 'Subtitulados' && (!c.es || c.es === 'audio') && c.items?.length > 2 && c.items.every((i) => !i.live && !i.enlazar && !i.feed && !i.hoy && !i.cam);
    const fila = (c) => { const a = onAir(c, ahora); return a?.next && { n: c.n, canal: c.name, hora: hm(a.nextAt), titulo: a.next.title, it: a.next }; };
    const mezcla = (l) => l.map((c) => [Math.random(), c]).sort((x, y) => x[0] - y[0]).map((x) => x[1]);
    const nav = channels.filter((c) => ok(c) && /navidad/i.test(c.name)), cine = channels.filter((c) => ok(c) && /^(Cine|Series|Dibujos|Infantil|Novelas)/.test(c.cat || ''));
    // solo en ocasiones especiales: el maratón de Navidad en diciembre, o «Esta noche en Pato TV» una vez por día, de 19 a 22
    const hoyEs = d.toDateString(), noche = d.getHours() >= 19 && d.getHours() < 22; let ya = ''; try { ya = localStorage.getItem('patotv:promo-noche') || ''; } catch {}
    const es = d.getMonth() === 11 && d.getDate() <= 30 && nav.length >= 3 && !(noche && ya !== hoyEs);
    if (!es && (!noche || ya === hoyEs)) return null;
    if (!es) try { localStorage.setItem('patotv:promo-noche', hoyEs); } catch {}
    const filas = mezcla(es ? nav : cine).map(fila).filter(Boolean).slice(0, 3);
    if (filas.length < 2) return null;
    return es ? { sobre: 'Todo diciembre, las 24 horas', titulo: 'Maratón de Navidad', filas } : { sobre: 'No te lo pierdas', titulo: 'Esta noche en Pato TV', filas };
  };
  const cortina = () => {
    const p = Date.now() - ultPromo.current > 2 * 3600000 ? armarPromo() : null;
    if (p) { ultPromo.current = Date.now(); try { localStorage.setItem('patotv:promo', ultPromo.current); } catch {} }
    setPromo(p); setPlaca(Date.now()); clearTimeout(placaT.current); placaT.current = setTimeout(() => { setPlaca(false); setPromo(null); }, p ? 10000 : 5000);
  };
  useState(reanclar); const [prog, setProg] = useState(0); // avanza al siguiente programa
  // subtítulos de los programas de YouTube: apagados salvo que se pidan; el idioma se elige (español de entrada)
  const [ytCc, setYtCc] = useState(() => { try { const v = localStorage.getItem('patotv:ytcc'); return v === null ? null : v === '1'; } catch { return null; } });
  const [ccLang, setCcLang] = useState(() => { try { return localStorage.getItem('patotv:cclang') || 'es'; } catch { return 'es'; } });
  const ccRef = useRef(() => {}); const imagenRef = useRef(); const ytTracks = useRef([]); const ytStart = useRef(null);
  const [yt, setYt] = useState(null);  // programa de un canal oficial de YouTube
  const finYt = useRef(null); /* cuándo tendría que terminar el video de YouTube que está en pantalla */ const liveNo = useRef({}); const ytLiveOn = useRef(false); const ytRef = useRef(); const ytState = useRef(-1); const porDonde = useRef({}); const ytMuted = useRef(true); const skipRef = useRef(0); const shift = useRef({ ci: -1, ms: 0 }); const shifts = useRef({});
  // el navegador no dejó arrancar con sonido (si fue por un cambio rápido de canal, no es eso y no se calla nada)
  const callar = (v) => (e) => { if (e?.name !== 'NotAllowedError') return; autoMuted.current = true; v.muted = true; setMuted(true); v.play().catch(() => {}); setNeedTap(true); };
  // lo de estos días, uno atrás del otro: primero lo más nuevo que no se vio
  const deHoy = (l, saltar) => { const v = siguienteDeHoy(l, saltar); return v && { id: v[0], start: 0, hoy: v, k: Date.now() }; };
  const fallasHoy = useRef({ k: '', ids: [] });
  const otroDeHoy = (fallo) => {
    const l = ch.items[0]?.hoy; if (!l) return; if (fallasHoy.current.k !== ch.key) fallasHoy.current = { k: ch.key, ids: [] };
    if (fallo) { fallasHoy.current.ids.push(yt.id); if (fallasHoy.current.ids.length > 10) { fallasHoy.current.ids = []; toast(`${ch.name} no tiene videos disponibles ahora`, 'Tv'); paso(1); return; } } else marcarHoy(yt.id);
    const n = deHoy(l, [yt.id, ...fallasHoy.current.ids]); setStatic(true); if (!n) { paso(1); return; } if (!fallo) cortina(); setYt(fallo && yt.entra ? { ...n, entra: 1 } : n);
  };
  const now2 = () => Date.now() + (shift.current.ci === ch.key ? shift.current.ms : shifts.current[ch.key] || 0);
  useEffect(() => {
    if (shift.current.ci !== ch.key) shift.current = { ci: ch.key, ms: shifts.current[ch.key] || 0 };
    const a = onAir(ch, now2()); setAir(a); setStatic(true); setSub(null);
    // entre un programa y otro del mismo canal va la placa de Pato TV; al cambiar de canal, la estática de siempre
    if (antes.current.ch === ch.key && antes.current.prog !== prog && a && !a.it.live) cortina(); else { setPlaca(false); showOsd(); }
    antes.current = { ch: ch.key, prog };
    const v = vref.current; if (!v || !a) return;
    if (a.it.enlazar) { v.pause(); v.removeAttribute('src'); v.load(); setYt(null); setYtWait(false); setStatic(false); setNeedTap(false); setOsd(false); return; }
    if (a.it.twitch || a.it.kick || a.it.pluto || a.it.feed) {
      v.pause(); v.removeAttribute('src'); v.load(); setYtOn(false); setYtWait(false);
      setYt(a.it.twitch || a.it.kick || a.it.pluto ? { tw: a.it.twitch || a.it.kick || a.it.pluto, kick: !!a.it.kick, pluto: !!a.it.pluto, k: Date.now() } : ch.vivo ? { id: ch.vivo.id, vivo: ch.vivo.id, k: Date.now() } : vaPor(ch.key) || { ...((a.it.hoy && deHoy(a.it.hoy)) || listaDe(a.it)), entra: 1 });
      if (!gestured()) setNeedTap(true);
      const s = setTimeout(() => setStatic(false), a.it.feed ? 9000 : 2500);
      return () => clearTimeout(s);
    }
    if (a.it.yt) {
      // YouTube: se incrusta en la pantalla y arranca en el minuto que se está «emitiendo»
      v.pause(); v.removeAttribute('src'); v.load();
      // creador que también transmite: primero se prueba su directo; si no está en vivo, sigue la programación
      const prog0 = a.it.cam ? { id: a.it.yt, vivo: a.it.yt, cam: true, t: a.it.title, k: Date.now() } : { id: a.it.yt, start: Math.floor(a.offset), k: Date.now() };
      if (ch.vivo) setYt({ id: ch.vivo.id, vivo: ch.vivo.id, k: Date.now() });
      else setYt(prog0);
      setYtOn(false); setYtWait(false);
      // los celulares no dejan arrancar con sonido: arranca sin sonido y con un toque se activa
      if (!gestured()) setNeedTap(true);
      const s = setTimeout(() => setStatic(false), 9000); // la imagen aparece recién cuando el video arrancó de verdad
      // un capítulo nunca se corta: si cuando se cumple su hora todavía se está viendo (hubo publicidad o se trabó), se espera a que termine
      // de verdad, y si terminó antes se pasa enseguida; la programación del canal se corre lo que haga falta
      const ms = Math.max(1000, (a.it.dur - a.offset) * 1000 + 800); finYt.current = a.it.cam ? null : { t: Date.now() + ms, ck: ch.key, yk: prog0.k };
      const end = setTimeout(() => { if (ytLiveOn.current && !a.it.cam) return; if (finYt.current && (ytState.current === 1 || ytState.current === 3 || aMedias(prog0.k))) { finYt.current.espera = Date.now(); return; } finYt.current = null; setProg((x) => x + 1); }, ms);
      return () => { clearTimeout(s); clearTimeout(end); finYt.current = null; };
    }
    setYt(null);
    let hls = null;
    if (a.it.live) {
      // señal en vivo (HLS): Safari/iPhone la reproduce directo; el resto con hls.js
      const go = () => v.play().then(() => setNeedTap(false)).catch(callar(v));
      if (a.it.radio && !/m3u8/.test(a.it.url)) { v.src = a.it.url; v.load(); go(); }
      else if (v.canPlayType('application/vnd.apple.mpegurl')) { v.src = a.it.url; v.load(); v.addEventListener('loadedmetadata', go, { once: true }); }
      else import('hls.js').then(({ default: Hls }) => { if (vref.current !== v) return; let vueltas = 0; hls = new Hls({ enableWorker: true, lowLatencyMode: false, startLevel: 0, testBandwidth: false, startFragPrefetch: true, capLevelToPlayerSize: true, maxBufferLength: 20, backBufferLength: 30, manifestLoadPolicy: RAPIDO, playlistLoadPolicy: RAPIDO }); hls.loadSource(a.it.url); hls.attachMedia(v); hls.on(Hls.Events.MANIFEST_PARSED, go); hls.on(Hls.Events.ERROR, (_, d) => { if (d.fatal) { if (vueltas++ < 2) { if (d.type === Hls.ErrorTypes.MEDIA_ERROR) { hls.recoverMediaError(); return; } if (v.currentTime > 0 || vueltas === 1 && d.response?.code !== 403 && d.response?.code !== 404) { hls.loadSource(a.it.url); hls.startLoad(); return; } } toast('Esta señal en vivo no está disponible ahora. Cambiando…', 'Tv'); setTimeout(() => paso(1), 1500); } }); });
      const onPlayingL = () => setStatic(false);
      v.addEventListener('playing', onPlayingL);
      const stallL = setTimeout(() => { if (v.readyState < 2) { toast('Esta señal en vivo tarda en cargar. Cambiando…', 'Tv'); paso(1); } }, 20000);
      return () => { clearTimeout(stallL); v.removeEventListener('playing', onPlayingL); hls?.destroy(); v.removeAttribute('src'); v.load(); };
    }
    // tu videoteca: el archivo guardado en este dispositivo
    let blobUrl = null, gone = false;
    if (a.it.local) import('../lib/videoteca.js').then(async (m) => { const meta = await m.getVideo(a.it.local); if (gone) return; if (!meta) { setProg((x) => x + 1); return; } blobUrl = await m.videoUrl(meta); if (gone) { URL.revokeObjectURL(blobUrl); return; } v.src = blobUrl; v.load(); }).catch(() => setProg((x) => x + 1));
    else if (a.it.casa) import('../lib/casa.js').then(async (m) => { const r = await m.direccion(a.it); if (gone) { if (r.blob) URL.revokeObjectURL(r.url); return; } if (r.blob) blobUrl = r.url; v.src = r.url; v.load(); }).catch(() => { toast('No llego a la PC de casa: ¿está prendida y con Pato Cinema abierto?', 'Tv'); dispatchEvent(new Event('patotv:sin-pc')); setProg((x) => x + 1); });
    else { v.src = `${a.it.url}#t=${Math.floor(a.offset)}`; v.load(); }
    // Si el servidor (Archive.org) se corta a mitad del capítulo, se vuelve a conectar y sigue en el mismo segundo:
    // no se saltea el capítulo ni se cambia de canal, y la grilla del canal se corre lo que duró el corte
    let cayo = 0, desde = null, vueltas = 0, guardia = null, anduvo = false;
    const reconectar = () => { if (gone || a.it.local || a.it.casa) return false; if (vueltas >= 8) return false; vueltas += 1; if (!cayo) cayo = Date.now(); desde = Math.max(0, (v.currentTime || a.offset) - 2); v.src = `${a.it.url}#t=${Math.floor(desde)}`; v.load(); return true; };
    const vigilar = () => { clearTimeout(guardia); guardia = setTimeout(() => { if (v.readyState < 3 && anduvo) reconectar(); }, 12000); };
    const onMeta = () => { const cur = onAir(ch, now2()); v.currentTime = desde != null ? desde : Math.min(cur?.offset || a.offset, (v.duration || a.it.dur) - 5); v.muted = mutedRef.current; v.play().then(() => setNeedTap(autoMuted.current)).catch(callar(v)); };
    const onPlaying = () => { setStatic(false); skipRef.current = 0; anduvo = true; clearTimeout(guardia); if (cayo) { shifts.current[ch.key] = shift.current.ms -= Date.now() - cayo; cayo = 0; desde = null; } };
    const onWaiting = () => { if (anduvo) vigilar(); };
    const onEnded = () => setProg((x) => x + 1);
    const onErr = () => { if (anduvo && reconectar()) return; onErrViejo(); };
    const onErrViejo = () => { if (a.it.casa) dispatchEvent(new Event('patotv:sin-pc')); setStatic(true); skipRef.current += 1; if (skipRef.current <= 3) { shifts.current[ch.key] = shift.current.ms += Math.max(1, a.it.dur - a.offset + 1) * 1000; setTimeout(() => setProg((x) => x + 1), 900); return; } skipRef.current = 0; setTimeout(() => toast('Este canal tiene problemas de señal. Cambiando…', 'Tv'), 300); setTimeout(() => paso(1), 2000); };
    v.addEventListener('loadedmetadata', onMeta); v.addEventListener('playing', onPlaying); v.addEventListener('ended', onEnded); v.addEventListener('error', onErr); v.addEventListener('waiting', onWaiting); v.addEventListener('stalled', onWaiting);
    // si en 20 s no arrancó (servidor lento), se prueba una vez más; si tampoco, se pasa al siguiente programa
    const stall = setTimeout(() => { if (v.readyState >= 2) return; anduvo = true; if (!reconectar()) onErrViejo(); }, 15000);
    const stall2 = setTimeout(() => { if (v.readyState < 2 && !gone && vueltas <= 1) onErrViejo(); }, 30000);
    return () => { gone = true; if (blobUrl) URL.revokeObjectURL(blobUrl); clearTimeout(stall); clearTimeout(stall2); clearTimeout(guardia); v.removeEventListener('loadedmetadata', onMeta); v.removeEventListener('playing', onPlaying); v.removeEventListener('ended', onEnded); v.removeEventListener('error', onErr); v.removeEventListener('waiting', onWaiting); v.removeEventListener('stalled', onWaiting); };
  }, [ch.key, prog, !ch.items[0]?.enlazar]);
  // Precarga de los canales vecinos (anterior y siguiente): al cambiar, la imagen aparece casi al instante
  const pre = useRef([]);
  useEffect(() => {
    const t = setTimeout(() => {
      pre.current.forEach((v) => { v.removeAttribute('src'); v.load(); }); pre.current = [];
      for (const k of [ci + 1, ci - 1]) {
        const c2 = channels[(k + channels.length) % channels.length]; const a2 = onAir(c2, Date.now() + 4000);
        if (!a2 || a2.it.live || a2.it.yt || !a2.it.url) continue;
        const v = document.createElement('video'); v.muted = true; v.preload = 'auto'; v.src = `${a2.it.url}#t=${Math.floor(a2.offset)}`; v.load(); pre.current.push(v);
      }
    }, 2500);
    return () => clearTimeout(t);
  }, [ci]);
  useEffect(() => () => pre.current.forEach((v) => { v.removeAttribute('src'); v.load(); }), []);
  // ¿el canal está transmitiendo en YouTube? Se averigua al sintonizarlo y cada tres minutos; si empieza, la tele pasa sola al directo
  const vaDe = useRef({}); const malVisto = useRef(0); const entro = useRef(0); const listaMal = useRef({ t: 0 });
  // una cámara que se cortó: se pasa a la siguiente
  const otraCam = () => { if (malVisto.current === 'c' + yt.k) return; malVisto.current = 'c' + yt.k; setStatic(true); const a = onAir(ch, now2()); shifts.current[ch.key] = shift.current.ms += ((a ? a.it.dur - a.offset : 60) + 1) * 1000; setProg((x) => x + 1); };
  const finVivo = () => { if (yt?.cam) { otraCam(); return; } if (esAgenda(ch.key)) { setProg((x) => x + 1); return; } if (ch.key.startsWith('env-')) { quitarPrograma(ch.key.slice(4)); setJuegos((m) => { if (!m.has(ch.key.slice(4))) return m; const x = new Map(m); x.delete(ch.key.slice(4)); return x; }); return; } liveNo.current[ch.key] = Date.now(); ytLiveOn.current = false; onVivo(ch.key, null); };
  const vivoDe = useRef({});
  useEffect(() => {
    const y = vivosDe(ch); if (!y.length) return; let off = false;
    const ver = async () => { if (document.hidden || vivoDe.current.id || Date.now() - (liveNo.current[ch.key] || 0) < 120000) return; const r = await probarVarios(y, () => off); if (!off && r !== undefined) onVivo(ch.key, r); };
    const t = setTimeout(ver, 700), i = setInterval(ver, 180000); return () => { off = true; clearTimeout(t); clearInterval(i); };
  }, [ch.key]);
  useEffect(() => {
    const antes = vivoDe.current; vivoDe.current = { k: ch.key, id: ch.vivo?.id }; if (antes.k !== ch.key || antes.id === ch.vivo?.id) return;
    if (ch.vivo) { toast(`${ch.name} está en directo`, 'Tv'); setYt({ id: ch.vivo.id, vivo: ch.vivo.id, k: Date.now() }); }
    else { toast('Terminó el directo: seguimos con su programación', 'Tv'); setProg((x) => x + 1); }
  }, [ch.key, ch.vivo?.id]);
  // un solo reproductor de YouTube para todos los canales: al cambiar se le pide otro video. Así, con un toque al abrir
  // ya queda el sonido prendido (si se creara uno nuevo por canal, el iPhone lo volvería a callar cada vez)
  const [frame, setFrame] = useState(null); const ytListo = useRef(false); const ytNuevo = useRef(0); const sonando = useRef(false);
  useEffect(() => {
    // en un directo de Twitch o Kick, o en un canal sin YouTube, el reproductor de YouTube queda callado y en pausa: si todavía estaba cargando,
    // se le repite unos segundos para que no se oigan dos sonidos a la vez
    if (!yt || yt.tw) { const callar = () => { ytCmd('mute'); ytCmd('pauseVideo'); }; callar(); const ts = [600, 1500, 3000, 6000].map((ms) => setTimeout(callar, ms)); return () => ts.forEach(clearTimeout); }
    ytNuevo.current = Date.now();
    if (ytListo.current && ytRef.current) { if (yt.vivo) ytCmd('loadVideoById', [yt.id]); else if (yt.list) ytCmd('loadPlaylist', [{ list: yt.list, listType: 'playlist', index: yt.desde || 0 }]); else ytCmd('loadVideoById', [yt.id, yt.start]); if (!muted && gestured()) ytCmd('unMute'); return; }
    ytListo.current = false;
    setFrame({ k: yt.k, src: `https://www.youtube-nocookie.com/embed/${yt.vivo ? `${yt.id}?` : yt.list ? `videoseries?list=${yt.list}&${yt.desde ? `index=${yt.desde}&` : ''}` : `${yt.id}?start=${yt.start}&`}autoplay=1&controls=0&disablekb=1&rel=0&modestbranding=1&playsinline=1&iv_load_policy=3&fs=0&hl=es&cc_load_policy=0&vq=hd1080&enablejsapi=1&mute=1&origin=${encodeURIComponent(location.origin)}` });
  }, [yt]);
  // sonido del reproductor de YouTube (silencio, volumen) por la API de mensajes
  useEffect(() => {
    if (!yt || yt.tw) return; let tries = 0;
    const onMsg = (e) => {
      if (!/youtube(-nocookie)?\.com$/.test(new URL(e.origin).hostname)) return;
      let d; try { d = typeof e.data === 'string' ? JSON.parse(e.data) : e.data; } catch { return; }
      if (e.source !== ytRef.current?.contentWindow) return;
      if (d?.event === 'onReady' || d?.event === 'initialDelivery' || d?.event === 'infoDelivery') ytListo.current = true;
      const st = d?.info?.playerState ?? (d?.event === 'onStateChange' ? d.info : undefined);
      const antes = ytState.current; if (st !== undefined) ytState.current = st;
      // por dónde va de verdad el video: es lo que decide si un capítulo terminó, no el reloj
      if (typeof d?.info?.currentTime === 'number' && !yt.vivo) { const x = porDonde.current, i = d.info; if (x.k !== yt.k) porDonde.current = { k: yt.k, t: 0, dur: 0, movio: 0, n: 0, ult: 0 }; const y = porDonde.current; if (!i.videoData?.video_id || !yt.id || i.videoData.video_id === yt.id) { if (i.duration > 0) y.dur = i.duration; if (i.currentTime > y.t + 0.2) { y.t = i.currentTime; y.movio = Date.now(); if (y.t - (y.desde || 0) > 60) { y.n = 0; y.desde = y.t; } } } }
      if (st === 0 && antes !== 0 && aMedias(yt.k) && retomar()) return; // YouTube avisó «terminó» en el medio: se sigue desde ahí
      if (st === 0 && antes !== 0 && !yt.vivo && !yt.hoy && !yt.list && finYt.current?.yk === yt.k) { terminarYt(); return; }
      { const c = d?.info?.captions; if (c?.tracklist?.length) ytTracks.current = c.tracklist; else if (c?.track?.languageCode && !ytTracks.current.length) ytTracks.current = [c.track]; }
      if (st === 1) { if (anteDe.current !== yt.k) { anteDe.current = yt.k; setAnte(yt.k); } setYtOn(true); setYtWait(false); setStatic(false); if (ytNuevo.current && Date.now() - ytNuevo.current > 900) { ytNuevo.current = 0; ytStart.current?.(); } ytCmd('setPlaybackQuality', ['hd1080']); }
      if (typeof d?.info?.volume === 'number' && !bajada.current && Math.abs(d.info.volume - Math.round(volRef.current * 100)) > 2 && Date.now() - pidioVol.current > 1200) { pidioVol.current = Date.now(); ytCmd('setVolume', [Math.round(volRef.current * 100)]); }
      if (d?.info && typeof d.info.muted === 'boolean') { ytMuted.current = d.info.muted; if (!d.info.muted) { sonando.current = true; setNeedTap(false); }
        // si YouTube se silencia solo justo después de activar el sonido, se lo vuelve a pedir (hasta 4 veces por video, espaciadas: un canal que arranca lento quedaba mudo para siempre)
        else if (!mutedRef.current && gestured() && ytState.current === 1 && reintentosSonido.current < 4 && Date.now() - pedidoSonido.current > 900 * (reintentosSonido.current + 1)) { reintentosSonido.current++; pedidoSonido.current = Date.now(); ytCmd('unMute'); ytCmd('setVolume', [Math.round(volRef.current * 100)]); } }
      if (d?.event === 'onError' && yt.vivo) { finVivo(); return; }
      // ya no es un directo sino su grabación: nunca se pasa un partido o relato viejo como si fuera en vivo
      if (yt.vivo && ytState.current === 1 && d?.info?.videoData?.video_id === yt.id && d.info.videoData.isLive === false && Date.now() - yt.k > 2500) { if (malVisto.current === yt.k) return; malVisto.current = yt.k; ytCmd('pauseVideo'); if (esAgenda(ch.key)) toast('Esa transmisión ya terminó', 'Tv'); finVivo(); return; }
      if (!yt.vivo && (yt.id || yt.list) && typeof d?.info?.currentTime === 'number') {
        const i = d.info, x = vaDe.current; if (x.k !== yt.k) vaDe.current = { k: yt.k, t: 0 }; const y = vaDe.current;
        if (i.videoData?.video_id) { if (y.id !== i.videoData.video_id) { if (y.id) setAnte(yt.k); y.dur = 0; y.t = 0; } y.id = i.videoData.video_id; y.vivo = i.videoData.isLive; } if (i.duration > 0) y.dur = i.duration;
        // al poner el canal se engancha lo que ya va pasando, como en la tele (la hora manda: en todos los aparatos va por el mismo lado)
        if (yt.entra && entro.current !== yt.k && y.dur > 0 && (yt.list ? ytState.current === 1 && Date.now() - yt.k > 800 : y.id === yt.id)) { entro.current = yt.k; const va = Math.floor(Date.now() / 1000 % (y.dur * 0.85)); if (!y.vivo && y.dur > 90 && va > i.currentTime + 5) { ytCmd('seekTo', [va, true]); return; } }
        if (ytState.current === 1 && y.id && !y.vivo && y.dur > 30 && i.currentTime > 1 && (yt.list || y.id === yt.id) && Date.now() - y.t > 4000) { y.t = Date.now(); vaGuardar(ch.key, { id: y.id, ini: Math.round(Date.now() - i.currentTime * 1000), dur: Math.round(y.dur), ...(yt.hoy && { hoy: yt.hoy }) }); }
      }
      const vd = d?.info?.videoData; const roto = d?.event === 'onError' || (vd?.errorCode && vd.video_id !== 'live_stream');
      // en las listas de noticias, si uno está bloqueado se pide el que sigue (tapado con estática); si fallan varios, otro canal
      if (roto && yt.list) {
        if (Date.now() - listaMal.current.t < 1200) return; if (listaMal.current.k !== yt.k) listaMal.current = { k: yt.k, n: 0 };
        listaMal.current.t = Date.now(); const n = ++listaMal.current.n; tries = 0; setStatic(true); setYtWait(false);
        if (n > 10) { toast(`${ch.name} no tiene videos disponibles ahora`, 'Tv'); paso(1); return; }
        ytCmd('loadPlaylist', [{ list: yt.list, listType: 'playlist', index: (yt.desde || 0) + n }]); return;
      }
      const malo = d?.event === 'onError' || (d?.info?.videoData?.errorCode && d.info.videoData.video_id === yt.id);
      // video que YouTube no deja ver (borrado, bloqueado en el país…): se pasa solo al programa siguiente
      if (malo && yt.hoy) { if (malVisto.current === yt.k) return; malVisto.current = yt.k; if (![2, 5].includes(d?.info)) marcarMalo(yt.id); otroDeHoy(true); return; }
      if (malo && aMedias(yt.k) && (Date.now() - porDonde.current.ult < 8000 || retomar())) return; // se cortó la conexión en el medio: se retoma en el mismo minuto
      if (malo && malVisto.current !== yt.k) { malVisto.current = yt.k; setStatic(true); if (yt.id && ![2, 5].includes(d?.info)) marcarMalo(yt.id); const a = onAir(ch, now2()); shifts.current[ch.key] = shift.current.ms += Math.max(1, (a ? a.it.dur - a.offset : 60) + 1) * 1000; setProg((x) => x + 1); }
    };
    window.addEventListener('message', onMsg);
    reintentosSonido.current = 0; pedidoSonido.current = 0; ytState.current = -1; ytLiveOn.current = !!yt.vivo; ytTracks.current = [];
    // arranque automático: si no empezó, se le vuelve a dar play (sin sonido, que los navegadores siempre permiten)
    const kick = setInterval(() => {
      const st = ytState.current; { const f = finYt.current; if (f?.espera && Date.now() - Math.max(f.espera, porDonde.current.k === f.yk ? porDonde.current.movio : 0) > 5 * 60000) { terminarYt(); return; } } if (st === 1 || st === 3) { tries = 0; return; }
      if (st === 0) { if (yt.vivo) finVivo(); else if (yt.hoy) { if (Date.now() - yt.k > 4000) otroDeHoy(); } else if (yt.list) ytCmd('nextVideo'); else if (yt.suelto && Date.now() - yt.k > 4000) { setStatic(true); setYt(listaDe(ch.items[0])); } return; } tries++;
      if (tries >= (sonando.current ? 6 : 2)) { ytCmd('mute'); setNeedTap(true); }
      ytCmd('playVideo');
      // el reproductor ni contestó (quedaba la pantalla en negro): se carga de nuevo solo, y mientras tanto sigue la estática
      if (!ytListo.current && (tries === 6 || tries === 12)) setFrame((f) => f && { ...f, k: `${f.k}r` });
      if (tries >= (ytListo.current ? 5 : 16)) setYtWait(true);
    }, 1500);
    return () => { window.removeEventListener('message', onMsg); clearInterval(kick); };
  }, [yt]);
  // ¿el video de YouTube arrancó y todavía le falta? Entonces no se cambia de programa
  const aMedias = (k) => { const p = porDonde.current; return p.k === k && p.movio > 0 && p.dur > 0 && p.t < p.dur - 12; };
  const retomar = () => { const p = porDonde.current; if (!yt?.id || p.n >= 4) return false; p.n++; p.ult = Date.now(); setStatic(true); ytState.current = -1; ytCmd('loadVideoById', [yt.id, Math.max(0, Math.floor(p.t - 2))]); return true; };
  const ytListen = () => { const w = ytRef.current?.contentWindow; if (!w) return; [0, 600, 1500].forEach((ms) => setTimeout(() => w.postMessage(JSON.stringify({ event: 'listening', id: 'ptv', channel: 'widget' }), '*'), ms)); };
  const terminarYt = () => { const f = finYt.current; if (!f) return; finYt.current = null; const d = Date.now() - f.t; if (Math.abs(d) > 2500 && shift.current.ci === f.ck) shifts.current[f.ck] = shift.current.ms -= d; setProg((x) => x + 1); };
  const ytCmd = (func, args = []) => ytRef.current?.contentWindow?.postMessage(JSON.stringify({ event: 'command', func, args }), '*');
  // silencio y volumen: al instante (antes esperaba 1,5 s); al cambiar de video se vuelve a aplicar cuando el reproductor ya cargó
  useEffect(() => { if (!yt || yt.tw) return; reintentosSonido.current = 0; ytCmd(muted || !gestured() ? 'mute' : 'unMute'); ytCmd('setVolume', [Math.round(vol * 100)]); }, [muted, vol]);
  useEffect(() => { if (!yt || yt.tw) return; const t = setTimeout(() => { ytCmd(mutedRef.current || !gestured() ? 'mute' : 'unMute'); ytCmd('playVideo'); ytCmd('setVolume', [Math.round(volRef.current * 100)]); }, 1500); return () => clearTimeout(t); }, [yt]);
  useEffect(() => { if (yt && !yt.tw) ytCmd('setVolume', [Math.round(vol * 100)]); }, [vol]);
  // Twitch: el volumen se le pide al reproductor por mensajes (Kick no deja cambiarlo desde afuera: solo silenciar)
  const twRef = useRef(); const twCmd = (eventName, params) => twRef.current?.contentWindow?.postMessage({ eventName, params, namespace: 'twitch-embed-player-proxy' }, '*');
  // Pluto TV no arranca su video dentro de otra página: se abre su propia ventana encima de la tele y se cierra al cambiar de canal
  const plutoWin = useRef(null);
  const abrirPluto = (slug) => { const r = (screenRef.current || crtRef.current)?.getBoundingClientRect(); const bx = window.screenX + (window.outerWidth - window.innerWidth) / 2, by = window.screenY + window.outerHeight - window.innerHeight; const w = Math.max(720, Math.round(r?.width || 960)), h = Math.max(460, Math.round(r?.height || 600)); const x = Math.round(bx + (r ? r.left + r.width / 2 : window.innerWidth / 2) - w / 2), y = Math.round(by + (r ? r.top + r.height / 2 : window.innerHeight / 2) - h / 2); try { plutoWin.current = window.open(`https://pluto.tv/latam/live-tv/${slug}/`, 'pluto', `popup,width=${w},height=${h},left=${x},top=${y}`); plutoWin.current?.focus(); } catch {} };
  useEffect(() => { if (!yt?.pluto) { try { plutoWin.current?.close(); } catch {} plutoWin.current = null; return; } abrirPluto(yt.tw); }, [yt?.pluto, yt?.tw]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => { try { plutoWin.current?.close(); } catch {} }, []);
  useEffect(() => { if (!yt?.tw || yt.kick || yt.pluto) return; const f = () => { twCmd('setVolume', vol); twCmd('setMuted', !!muted); }; f(); const t = [800, 2500, 5000].map((ms) => setTimeout(f, ms)); return () => t.forEach(clearTimeout); }, [yt, vol, muted]);
  useEffect(() => { const v = vref.current; if (v) { v.muted = muted; v.volume = vol; } }, [muted, vol]);
  useEffect(() => { const t = setTimeout(() => { try { localStorage.setItem('patotv:vol', String(Math.round(vol * 100) / 100)); } catch {} }, 400); return () => clearTimeout(t); }, [vol]);
  const chAhora = useRef(); chAhora.current = ch; // la lista del canal puede cambiar con el canal puesto (la PC contestó, se guardó un video)
  useEffect(() => { const t = setInterval(() => { setAir(onAir(chAhora.current, now2())); tick((x) => x + 1); }, 20000); return () => clearInterval(t); }, [ch.key]);

  // lo que se miró un buen rato no vuelve a salir en este aparato por dos meses
  useEffect(() => { const it = air?.it; if (!it || it.live || it.cam || it.yt || it.enlazar || !idDe(it)) return; const t = setInterval(() => { const v = vref.current; if (v && !v.paused && v.currentTime > 1) vaGuardar(ch.key, { id: idDe(it), ini: Math.round(Date.now() - v.currentTime * 1000), dur: Math.round(it.dur) }); }, 4000); return () => clearInterval(t); }, [ch.key, air?.it]);
  useEffect(() => { const it = air?.it; if (!it || it.live || it.cam || !(it.yt || it.iaId)) return; const t = setTimeout(() => marcarVisto(it.yt || it.iaId), Math.min(600, it.dur * 0.4) * 1000); return () => clearTimeout(t); }, [ch.key, air?.it.yt, air?.it.iaId]);
  useEffect(() => { if (!yt?.hoy) return; const t = setTimeout(() => marcarHoy(yt.id), 240000); return () => clearTimeout(t); }, [yt?.k]);
  const enYt = !!yt && !yt.tw;
  const ytCcOn = ytCc ?? /^tv-(yestheory|cineia)$/.test(ch.key);
  const ccOn = enYt ? ytCcOn : cc;
  const toggleCc = () => {
    if (yt?.tw) { toast('Los subtítulos de este directo los maneja su plataforma', 'Subtitles'); return; }
    const on = !ccOn; if (enYt) { setYtCc(on); try { localStorage.setItem('patotv:ytcc', on ? '1' : '0'); } catch {} } else setCc(on);
    toast(on ? `Subtítulos: ${CC_LANGS[ccLang] || 'Español'}` : 'Subtítulos apagados', 'Subtitles');
  };
  const elegirCc = (v) => {
    const on = v !== 'off'; if (on) { setCcLang(v); try { localStorage.setItem('patotv:cclang', v); } catch {} }
    if (enYt) { setYtCc(on); try { localStorage.setItem('patotv:ytcc', on ? '1' : '0'); } catch {} } else setCc(on);
  };
  // YouTube: la pista en el idioma elegido; si no está, la traduce el propio YouTube
  const ccTimers = useRef([]);
  const ponerCc = () => {
    ccTimers.current.forEach(clearTimeout); ccTimers.current = [];
    if (!enYt) return;
    if (!ytCcOn) { ytCmd('setOption', ['captions', 'track', {}]); ytCmd('unloadModule', ['captions']); ytCmd('unloadModule', ['cc']); return; }
    ytCmd('loadModule', ['captions']);
    const una = () => {
      // sin lista, casi siempre hay una pista automática en español
      const l = ytTracks.current.length ? ytTracks.current : [{ languageCode: 'es', kind: 'asr' }];
      const de = (x) => (x.languageCode || '').split('-')[0];
      const t = l.find((x) => de(x) === ccLang && x.kind !== 'asr') || l.find((x) => de(x) === ccLang);
      const b = t || l.find((x) => x.kind !== 'asr') || l[0];
      ytCmd('setOption', ['captions', 'track', t ? { languageCode: t.languageCode, kind: t.kind || '' } : { languageCode: b.languageCode, kind: b.kind || '', translationLanguage: { languageCode: ccLang, languageName: CC_LANGS[ccLang] } }]);
    };
    ccTimers.current = [700, 2200].map((ms) => setTimeout(una, ms));
    ccTimers.current.push(setTimeout(() => { const l = ytTracks.current; if (l.length && !l.some((x) => (x.languageCode || '').split('-')[0] === ccLang)) toast(`Este programa no trae subtítulos en ${CC_LANGS[ccLang].toLowerCase()}: se le pide a YouTube que los traduzca, pero puede que no aparezcan`, 'Subtitles'); }, 2600));
  };
  ytStart.current = ponerCc; ccRef.current = toggleCc;
  useEffect(() => { ponerCc(); return () => ccTimers.current.forEach(clearTimeout); }, [ytCcOn, ccLang, yt]);
  // Subtítulos en español: los del Archive en español, o los ingleses traducidos por Chrome en el propio equipo
  useEffect(() => {
    try { localStorage.setItem('patotv:cc', cc ? '1' : '0'); } catch {}
    if (!cc || !air) { setSub(null); setCcMsg(null); return; }
    if (air.it.yt || air.it.live || air.it.es === 'audio' && !air.it.iaId) { setSub(null); setCcMsg(null); return; }
    let off = false;
    (async () => {
      const pre = ccLang === 'es' && await seedSpanish(air.it.iaId); if (off) return;
      if (pre) { setSub(pre); setCcMsg(null); return; }
      if (air.it.es === 'audio' && ccLang === 'es') { setCcMsg('Este programa ya está en español'); return; }
      const f = await iaFiles(air.it.iaId).catch(() => null); if (off) return;
      const list = (f?.subs || []); const real = list.filter((s) => !isAsr(s.name));
      if (!list.length) { setCcMsg('Este programa no trae subtítulos'); return; }
      const pick = real.find((s) => subLang(s.name) === ccLang) || real.find((s) => subLang(s.name) === 'es') || real[0] || list[0];
      const txt = await fetchSub(pick.url); if (off) return;
      if (!txt) { setCcMsg('Subtítulos no disponibles en esta versión web'); return; }
      const vtt = toVtt(pick.name, txt); const lang = subLang(pick.name);
      if (lang === 'es' || lang === ccLang) { setSub({ url: vttUrl(vtt), label: CC_LANGS[lang] || 'Español' }); setCcMsg(null); return; }
      const can = await canTranslate(lang); if (off) return;
      if (can === 'no') { setSub({ url: vttUrl(vtt), label: 'Inglés' }); setCcMsg('Tu navegador no traduce: subtítulos en inglés'); return; }
      setCcMsg('Traduciendo subtítulos al español…');
      try { const es = await translateVtt(vtt, lang); if (!off) { setSub({ url: vttUrl(es), label: isAsr(pick.name) ? 'Español (aprox.)' : 'Español' }); setCcMsg(null); } }
      catch { if (!off) { setSub({ url: vttUrl(vtt), label: 'Inglés' }); setCcMsg(null); } }
    })();
    return () => { off = true; };
  }, [cc, ccLang, air?.it.iaId]);
  // Subtítulos dibujados por la app (centrados y siempre dentro de la pantalla curva)
  const [cue, setCue] = useState('');
  useEffect(() => {
    const v = vref.current; if (!v) return; setCue('');
    const tt = v.textTracks; const t = tt[0]; if (!t) return;
    t.mode = sub ? 'hidden' : 'disabled'; if (!sub) return;
    const on = () => setCue(Array.from(t.activeCues || []).map((c) => c.text).join(' '));
    t.addEventListener('cuechange', on); return () => t.removeEventListener('cuechange', on);
  }, [sub]);

  // Ruido de estática dibujado en un canvas pequeño (barato)
  useEffect(() => {
    if (!staticOn) return;
    const c = noiseRef.current; if (!c) return; const x = c.getContext('2d'); const img = x.createImageData(c.width, c.height); let raf;
    const draw = () => { const d = img.data; for (let i = 0; i < d.length; i += 4) { const g = Math.random() * 255; d[i] = d[i + 1] = d[i + 2] = g; d[i + 3] = 255; } x.putImageData(img, 0, 0); raf = requestAnimationFrame(draw); };
    draw(); return () => cancelAnimationFrame(raf);
  }, [staticOn]);

  // Teclado: flechas para canal, números, M silencio, F pantalla completa, C subtítulos
  useEffect(() => {
    const k = (e) => {
      if (/INPUT|SELECT|TEXTAREA/.test(e.target.tagName) || e.ctrlKey || e.altKey || e.metaKey) return;
      const b = boton(e), open = !!document.querySelector('.dock');
      if (e.target.closest?.('.epg, .ptv-top, .ptv-quick, .remote, .ptv-side') && b === 'ok') return; // OK sobre un botón: lo aprieta
      if (b === 'ch+' || b === 'ch-') { e.preventDefault(); tune(ci + (b === 'ch+' ? 1 : -1)); }
      else if (open && /^(arriba|abajo|izq|der|ok|volver)$/.test(b || '')) return; // lo maneja la lista de canales
      else if ((b === 'arriba' || b === 'abajo') && agRef.current?.mover(b === 'abajo' ? 1 : -1)) e.preventDefault();
      else if (b === 'ok' && !hayNum() && agRef.current?.ok()) e.preventDefault();
      else if (b === 'arriba' || b === 'abajo') { e.preventDefault(); tune(ci + (b === 'arriba' ? 1 : -1)); }
      else if (b === 'izq' || b === 'der') { e.preventDefault(); tune(ci + (b === 'der' ? 1 : -1)); }
      else if (b === 'anterior' || e.key === 'r') { e.preventDefault(); volverRef.current(); }
      else if (e.key === 'z') { e.preventDefault(); imagenRef.current?.(); }
      else if (b === 'funciones' || e.key === 's') { e.preventDefault(); setFun((x) => !x); }
      else if (b === 'celular' || e.key === 'q') { e.preventDefault(); abrirMandoRef.current?.(true); }
      else if (b === 'ok') { e.preventDefault(); if (hayNum()) irNum(); else if (needTapRef.current) unmuteRef.current?.(); else if (ES_TV && !fs) full('screen'); else setDock(true); }
      else if (b === 'lista') { e.preventDefault(); setDock((d) => !d); }
      else if (b === 'info') showOsd();
      else if (b === 'volver' && e.key !== 'Escape') { e.preventDefault(); if (fs) salirFull(); else location.hash = '#/'; }
      else if (e.key === 'Escape' && lleno && !dock && !fun) { e.preventDefault(); salirFull(); }
      else if (e.key === 'm') setMuted((m) => !m); else if (e.key === 'f') full('screen'); else if (e.key === 't') full('tv'); else if (e.key === 'c') ccRef.current(); else if (e.key === 'g') setDock((d) => !d);
      else if (/^[0-9]$/.test(b || '')) press(b);
    };
    addEventListener('keydown', k); return () => removeEventListener('keydown', k);
  }, [ci, digits, fs]);
  // el reproductor incrustado no se queda con los botones del control
  useEffect(() => { if (!yt || yt.tw) return; const f = () => setTimeout(() => { if (document.activeElement === ytRef.current) { ytRef.current.blur(); window.focus(); } }, 400); addEventListener('blur', f); return () => removeEventListener('blur', f); }, [yt]);
  useEffect(() => { const f = () => { const e = document.fullscreenElement; setFs(!e ? false : e === crtRef.current ? 'tv' : 'screen'); }; document.addEventListener('fullscreenchange', f); return () => document.removeEventListener('fullscreenchange', f); }, []);
  // pantalla completa: solo la imagen, o la tele entera con su marco
  const full = async (mode = 'screen') => {
    if (pf) { setPf(false); setFs(false); return; } if (lleno) { salirFull(); if (mode !== 'tv') return; }
    if (document.fullscreenElement) { const was = fs; await document.exitFullscreen?.().catch(() => {}); if (was === mode || typeof mode !== 'string') return; }
    if (typeof mode !== 'string') mode = 'screen';
    const el = mode === 'tv' ? crtRef.current : screenRef.current;
    if (!IOS && el?.requestFullscreen) { try { await el.requestFullscreen(); await screen.orientation?.lock?.('landscape').catch(() => {}); return; } catch {} }
    // iPhone: no tiene pantalla completa para esto, así que la tele ocupa toda la pantalla (acostada, si el teléfono está parado)
    setPf(true); setFs('screen'); showOsd();
  };
  const [mueve, setMueve] = useState(false); const mueveT = useRef(); const ruedaT = useRef(0);
  useEffect(() => {
    if (!fs || pf) { setMueve(false); return; }
    let x = null, y = null;
    const dedo = matchMedia('(pointer: coarse)').matches; const ver = () => { setMueve(true); clearTimeout(mueveT.current); mueveT.current = setTimeout(() => setMueve(false), dedo ? 6000 : 2200); };
    const mov = (e) => { if (e.pointerType === 'mouse' && x !== null && Math.abs(e.clientX - x) + Math.abs(e.clientY - y) < 4) return; x = e.clientX; y = e.clientY; ver(); };
    const rueda = (e) => { if (e.target.closest?.('.dock, .can') || Math.abs(e.deltaY) < 8 || Date.now() - ruedaT.current < 450) return; ruedaT.current = Date.now(); tuneRef.current(e.deltaY > 0 ? 1 : -1); };
    ver(); addEventListener('pointermove', mov); addEventListener('pointerdown', ver); addEventListener('wheel', rueda, { passive: true });
    return () => { clearTimeout(mueveT.current); removeEventListener('pointermove', mov); removeEventListener('pointerdown', ver); removeEventListener('wheel', rueda); };
  }, [fs, pf]);
  const tuneRef = useRef(); tuneRef.current = (d) => { paso(d); showOsd(); };
  // una señal en vivo que entra enseguida no necesita cortina: alcanza con la nieve del cambio de canal. Si tarda, baja la cortina
  const [lerdo, setLerdo] = useState(false); useEffect(() => { setLerdo(false); if (!staticOn) return; const t = setTimeout(() => setLerdo(true), 1500); return () => clearTimeout(t); }, [staticOn, ch.key]);
  // el estilo del bloque de canales: la mosca, la cortina y los avisos se visten como el canal
  const estilo = temaDe(ch, catOf(ch), air?.it?.title); const estiloRef = useRef(estilo); estiloRef.current = estilo;
  const telon = !!(air && !air.it.enlazar && !air.it.pluto && (placa || yt && !yt.tw && (ante === yt.k || !ytOn && !staticOn) && !ytWait || !yt && staticOn && lerdo && air.it.live && !air.it.enlazar && !air.it.feed));
  // la cortina viene con su musiquita; mientras suena, el canal se calla del todo (que la frase no se escuche tapada)
  useEffect(() => {
    if (!telon) return; let baja = false, fin = false; const nivel = (x) => { const v = vref.current; if (v) v.volume = x; ytCmd('setVolume', [Math.round(x * 100)]); };
    if (!mutedRef.current && !needTapRef.current && gestured()) sonarMusica(volRef.current, estiloRef.current).then((si) => { if (!si) return; if (fin) { callarMusica(); return; } baja = true; bajada.current = true; nivel(0); });
    const t = setInterval(() => { if (baja) nivel(0); }, 400); // al cargar otro video, YouTube vuelve solo al volumen de siempre
    return () => { fin = true; clearInterval(t); bajada.current = false; if (baja) { nivel(volRef.current); setTimeout(() => nivel(volRef.current), 900); callarMusica(); } };
  }, [telon]);
  useEffect(() => { if (muted) callarMusica(.1); }, [muted]);
  // mientras el canal carga, las averiguaciones de quién está en vivo esperan su turno
  useEffect(() => { avisarCarga(!!(staticOn || telon)); }, [staticOn, telon, ch.key]);
  const salirFull = () => { if (pf) { setPf(false); setFs(false); } else if (lleno) { setLleno(false); setFs(false); if (f11.current) { f11.current = false; teclaF11(); } } else document.exitFullscreen?.(); };
  // pedida desde el celular: el navegador solo da la pantalla completa a quien toca ahí mismo. Si no la da, la imagen ocupa toda la ventana y,
  // en la app de la PC, el servidor de casa aprieta F11
  const teclaF11 = () => fetch('pantalla', { method: 'POST', headers: { 'x-pato': '1' } }).then((r) => r.json()).then((x) => !!x.ok).catch(() => false);
  const fullDeLejos = async () => {
    if (fs) { salirFull(); return; } const el = screenRef.current;
    try { if (!el.requestFullscreen) throw 0; await Promise.race([el.requestFullscreen(), new Promise((r) => setTimeout(r, 1200))]); if (document.fullscreenElement) return; } catch {}
    setLleno(true); setFs('screen');
    if (location.hostname === 'localhost' && innerHeight < screen.height - 4) f11.current = await teclaF11();
  };
  // abierta con el Prender del control (?lleno=1): el canal arranca a pantalla completa, como una tele.
  // Con el botón Pantalla del control se va a la sala y se vuelve cuando se quiera
  useEffect(() => { if (!new URLSearchParams(location.search).has('lleno')) return; const q = new URLSearchParams(location.search); q.delete('lleno'); history.replaceState(null, '', location.pathname + (q.size ? '?' + q : '') + location.hash); const t1 = setTimeout(() => { if (!fs) fullDeLejos(); }, 1200); const t2 = setTimeout(() => { if (location.hostname === 'localhost' && innerHeight < screen.height - 4 && !f11.current) teclaF11().then((x) => { f11.current = x; }); }, 6000); return () => { clearTimeout(t1); clearTimeout(t2); }; }, []);
  // en la app de la PC: mientras dura la pantalla completa, la ventana va por encima de la barra de tareas de Windows
  useEffect(() => { if (location.hostname !== 'localhost') return; const si = fs ? 1 : 0; fetch('pantalla').then((r) => r.json()).then((x) => { if (x.portero >= 3) fetch('pantalla?arriba=' + si, { method: 'POST', headers: { 'x-pato': '1' } }); }).catch(() => {}); }, [!!fs]); // el servidor viejo no sabe hacerlo (apretaría F11)
  useEffect(() => { document.documentElement.classList.toggle('pf-on', pf || lleno); return () => document.documentElement.classList.remove('pf-on'); }, [pf, lleno]);
  const mutedRef = useRef(muted); mutedRef.current = muted; const unmuteRef = useRef(); const needTapRef = useRef(false); needTapRef.current = needTap;
  useEffect(() => { const f = () => { window.__ptvGesture = true; if (needTapRef.current) unmuteRef.current?.(); }; addEventListener('pointerdown', f, true); addEventListener('keydown', f, true);
    // en iPhone el permiso de sonido se gana al soltar el dedo: se le da al reproductor de video y al de YouTube en ese momento
    let listo = false;
    // el primer toque en cualquier lado activa el sonido; menos si es justo el botón de silencio (si no, lo prendía y el botón lo volvía a apagar)
    const g = (e) => { const v = vref.current; window.__ptvGesture = true; if (v && !listo) { listo = true; if (!v.getAttribute('src') && !v.srcObject) v.load(); else if (v.paused) v.play().catch(() => {}); } if (e?.target?.closest?.('[aria-label="Silenciar"], [aria-label="Activar sonido"], .mando-mute')) return; if (needTapRef.current) unmuteRef.current?.(); else if (!mutedRef.current) ytCmd('unMute'); };
    addEventListener('click', g, true); addEventListener('touchend', g, true);
    return () => { removeEventListener('click', g, true); removeEventListener('touchend', g, true); removeEventListener('pointerdown', f, true); removeEventListener('keydown', f, true); }; }, []);
  const unmute = () => { window.__ptvGesture = true; setMuted(false); setNeedTap(false); if (yt) { ytCmd('unMute'); ytCmd('playVideo'); } else vref.current?.play().catch(() => {}); };
  unmuteRef.current = unmute;
  // el celular como control: lo que manda el celular y lo que la tele le cuenta
  const agRef = useRef(null); const [elegir, setElegir] = useState(null); // pantallas con opciones: lo que se puede elegir desde el control
  const pideCod = !!ch.items[0]?.enlazar && !esAgenda(ch.key) && ch.items[0].enlazar !== 'preparando', enLista = esAgenda(ch.key) && !!yt?.vivo;
  useEffect(() => { contarALosCelulares({ pideCod, enLista }); }, [pideCod, enLista]);
  const [mandoQR, setMandoQR] = useState(null); const [codPC, setCodPC] = useState(codigoGuardado); const [enviar, setEnviar] = useState(false); const antCanal = useRef(null);
  // Pato, el que ayuda a elegir: le hablás desde el control (o escribís) y propone canales acá en la pantalla
  const [sugPato, setSugPato] = useState(null); const charlaR = useRef({ hist: [], ctx: null, t: 0, n: 0 });
  const [charlaTv, setCharlaTv] = useState(false); const mandarCharla = (d) => { if (d?.c === 'charla') charlaRef.current(String(d.t || '').slice(0, 600), d.nueva); else if (d?.c === 'charla-cerrar') setSugPato(null); };
  const charlaRef = useRef(); charlaRef.current = async (t, nueva) => {
    const cr = charlaR.current; const id = ++cr.n;
    if (nueva || Date.now() - cr.t > 15 * 60000) { cr.hist = []; cr.ctx = null; }
    cr.t = Date.now();
    const avisar = (x) => { const m = { ...x, id }; decirALosCelulares({ charla: m }); dispatchEvent(new CustomEvent('pato-charla', { detail: m })); };
    const ahora = (c) => String(onAir(c)?.it?.title || '');
    avisar({ pensando: true }); setSugPato((x) => (x ? { ...x, pensando: true } : { pensando: true, l: [] }));
    let r = null, ia = false;
    try { const { claveIA, pensarIA } = await import('../lib/charla-ia.js'); if (claveIA() && t) { r = await pensarIA(cr.hist, t, channels, ahora); ia = true; } }
    catch (e) { r = null; if (e?.status === 401) toast('La clave de Claude no anda: revisala en Ajustes', 'Sparkles'); else if (e?.status === 429 || e?.status === 402) toast('Claude no tiene saldo o está saturado: por ahora te ayudo yo', 'Sparkles'); }
    if (!r) { r = pensarCharla(t, cr.ctx, channels, ahora); cr.ctx = r.ctx; }
    if (id !== cr.n) return; // mientras pensaba llegó otra cosa
    const sug = r.sug.map((k) => channels.find((c) => c.key === k)).filter(Boolean).map((c) => ({ key: c.key, n: c.n, name: c.name, foto: thumb(onAir(c)?.it || c.items[0]) || c.logo || null, ahora: ahora(c).slice(0, 90) }));
    if (r.ir) { const j = channels.findIndex((c) => c.key === r.ir); if (j >= 0 && j !== ci) tune(j); }
    setSugPato(r.fin ? null : { dice: r.corto || r.dice, l: sug, ir: r.ir, t: Date.now() });
    avisar({ dice: r.dice, corto: r.corto, sug: sug.map((c) => [c.key, c.n, c.name, c.foto, c.ahora]), ir: r.ir || null, fin: !!r.fin, ia, rapidas: !!r.rapidas });
  };
  useEffect(() => { if (!sugPato || sugPato.pensando) return; const x = setTimeout(() => setSugPato(null), sugPato.ir ? 9000 : 60000); return () => clearTimeout(x); }, [sugPato]);
  const cmdRef = useRef(); cmdRef.current = (d) => {
    if (d?.c === 'charla') { charlaRef.current(String(d.t || '').slice(0, 600), d.nueva); return; } if (d?.c === 'charla-cerrar') { setSugPato(null); return; }
    if (d?.c === 'programas') { const l = paraCel(channels); for (let i = 0; i < l.length; i += 120) decirALosCelulares({ prog: l.slice(i, i + 120) }); return; }
    if (d?.c === 'ver') { agRef.current?.ver(d.id); return; } if (d?.c === 'lista') { setProg((x) => x + 1); return; } if (d?.c === 'codigopc') { guardarCodigoCasa(d.v); return; }
    if (d?.c === 'ch') paso(d.d > 0 ? 1 : -1); else if (d?.c === 'num') tuneNum(d.n); else if (d?.c === 'vol') volBy(d.d);
    else if (d?.c === 'mute') { if (needTap || muted) unmute(); else setMuted(true); showOsd(); } else if (d?.c === 'cc') toggleCc();
    else if (d?.c === 'full') fullDeLejos(); else if (d?.c === 'guia') setDock((x) => !x); else if (d?.c === 'pick') { let j = channels.findIndex((c) => c.key === d.key); if (j < 0 && d.name) j = channels.findIndex((c) => c.name === d.name); if (j === ci) contarALosCelulares({ key: ch.key }); else if (j >= 0) tune(j); }
    else if (d?.c === 'atras') volverRef.current(); else if (d?.c === 'dormir') dormir(d.m); else if (d?.c === 'apagar') { onApagar(); if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname) && location.port === '4321') setTimeout(() => fetch('/cerrar', { method: 'POST', headers: { 'x-pato': '1' } }).catch(() => {}), 700); } else if (d?.c === 'fav') favorito(); else if (d?.c === 'guardar') guardarAhora(); else if (d?.c === 'guardados') setGdOpen((x) => !x); else if (d?.c === 'serie') { if (esSerie) setScOpen((x) => !x); } else if (d?.c === 'serieep') { setScAbrir(d.i); setScOpen(true); } else if (d?.c === 'gdver') { setGdAbrir(d.id); setGdOpen(true); } else if (d?.c === 'suave') setSuave(!suave); else if (d?.c === 'solofav') alternarSolo(); else if (d?.c === 'look') { const e = STYLES.find(([k]) => k === d.k); if (e) { ponerLook(e[0]); toast(`Tele: ${e[1]}`, 'Tv'); } }
  };
  const listaCel = () => channels.map((c) => [c.n, c.vivo && c.cat !== 'En directo ahora' ? `${c.name} · en vivo` : c.name, c.g, c.key, c.vivo || c.cat === 'En directo ahora' ? 1 : 0]);
  const abrirMando = (mostrar) => { if (mostrar) { setMandoQR(miCodigo()); reintentarMando(); } abrirTele((d) => cmdRef.current(d)).then((id) => { setCodPC(id); contarALosCelulares({ lista: listaCel() }); }).catch(() => { if (mostrar) { setMandoQR(null); toast('No se pudo preparar el control: revisá la conexión', 'Tv'); } }); };
  const abrirMandoRef = useRef(); abrirMandoRef.current = abrirMando;
  useEffect(() => { if (codigoGuardado() || ES_TV) abrirMando(false); }, []); // la tele siempre queda esperando al celular
  useEffect(() => soltarTele, []);
  useEffect(() => { if (channels.length) contarALosCelulares({ lista: listaCel() }); }, [channels]);
  const [copias, setCopias] = useState(null); // la PC haciendo las copias para el celular
  useEffect(() => { if (!/^localhost$/.test(location.hostname)) return; let vivo = true; const f = () => import('../lib/sonido.js').then((m) => vivo && setCopias(m.copias)); f(); addEventListener('patotv:copias', f); return () => { vivo = false; removeEventListener('patotv:copias', f); }; }, []);
  const tengoVideos = channels.some((c) => c.key === 'mi-videoteca' && c.items[0]?.local);
  useEffect(() => { if (!cel && tengoVideos) abrirMando(false); }, [tengoVideos]);
  // videos con el sonido en Dolby/DTS: se arreglan solos y, si justo se está viendo uno, se vuelve a cargar ya con sonido
  useEffect(() => { if (tengoVideos) import('../lib/sonido.js').then((m) => m.revisarSonido()); }, [tengoVideos]);
  const airRef = useRef(); airRef.current = air;
  useEffect(() => { if (air?.it.local) import('../lib/sonido.js').then((m) => m.mirarPrimero(air.it.local)); }, [air?.it.local]);
  useEffect(() => { const f = (e) => { if (airRef.current?.it.local === e.detail) setProg((x) => x + 1); }; addEventListener('patotv:sonido', f); return () => removeEventListener('patotv:sonido', f); }, []);
  // «Volver»: va y viene entre los dos últimos canales vistos. Los que se pasan de largo haciendo zapping no cuentan
  const canalAhora = useRef({ k: ch.key, t: 0 }); const [ant, setAnt] = useState(() => recientes().find((k) => k !== ch.key) || null); antCanal.current = ant;
  useEffect(() => { const a = canalAhora.current; if (a.k === ch.key) return; if (!ant || ant === ch.key || Date.now() - a.t > 6000) setAnt(a.k); canalAhora.current = { k: ch.key, t: Date.now() }; }, [ch.key]);
  const chAnt = ant && ant !== ch.key ? channels.find((c) => c.key === ant) : null;
  const volver = () => { if (!chAnt) { toast('Todavía no cambiaste de canal', 'Tv'); return; } tuneNum(chAnt.n); showOsd(); };
  const volverRef = useRef(); volverRef.current = volver;
  // favoritos, luz baja y apagado programado
  const [fun, setFun] = useState(false); const [favs, setFavs] = useFavoritos(); const [suave, setSuave] = useLuzBaja(); const [soloFav, setSoloFav] = useSoloFav(); const zf = soloFav && favs.length > 1; /* zapping entre favoritos: se avisa con un corazón al lado del canal */ const alternarSolo = () => { toast(soloFav ? 'Zapping por todos los canales' : 'Zapping solo en tus favoritos', 'Heart'); setSoloFav(!soloFav); };
  // la imagen: se agranda sola cuando el video trae franjas negras pegadas
  const [imagen, setImagen] = useImagen(); const zoomYt = useEncuadre(yt && !yt.tw && !yt.vivo && !yt.cam ? yt.hoy?.[0] || yt.id : null, imagen, screenRef);
  const cambiarImagen = (m) => { const k = m || IMAGEN[(IMAGEN.findIndex((x) => x[0] === imagen) + 1) % IMAGEN.length][0]; setImagen(k); toast(`Imagen: ${IMAGEN.find((x) => x[0] === k)[1].toLowerCase()}`, 'Maximize'); }; imagenRef.current = cambiarImagen;
  // «se ve o se escucha mal»: ese video no vuelve a salir en este aparato y la tele sigue con el próximo
  const malaCopia = air && !air.it.live && !air.it.enlazar && !air.it.cam && !air.it.local && !yt?.tw && !yt?.vivo && (yt?.hoy?.[0] || yt?.id || air.it.iaId) || null;
  const quitarCopia = () => { if (!malaCopia) return; marcarMalo(malaCopia); setFun(false); toast('Listo: ese video no sale más', 'Check'); if (yt?.hoy) { otroDeHoy(true); return; } setStatic(true); shifts.current[ch.key] = shift.current.ms += Math.max(1, air.it.dur - air.offset + 1) * 1000; setProg((x) => x + 1); };
  const esFav = favs.includes(ch.key); const favorito = () => { setFavs(esFav ? favs.filter((k) => k !== ch.key) : [...favs, ch.key]); toast(esFav ? `${ch.name} ya no está en favoritos` : `${ch.name} quedó en favoritos`, 'Heart'); };
  const [hasta, setHasta] = useState(null); useReloj(hasta); const apagarRef = useRef(); apagarRef.current = onApagar;
  const finProg = air && !air.it.live && !air.it.enlazar && !yt?.vivo && !yt?.hoy && air.endsAt > Date.now() ? +new Date(air.endsAt) : null;
  const dormir = (m) => { const h = !m ? null : m === 'fin' ? finProg : Date.now() + m * 60000; setHasta(h); setFun(false); toast(h ? `La tele se apaga a las ${hm(new Date(h))}` : 'La tele no se apaga sola', 'Timer'); };
  useEffect(() => { if (!hasta) return; const i = setInterval(() => { if (Date.now() >= hasta) apagarRef.current(); }, 1000); return () => clearInterval(i); }, [hasta]);
  const porApagar = hasta && hasta - Date.now() < 60000;
  useEffect(() => { contarALosCelulares({ ant: chAnt ? [chAnt.n, chAnt.name] : null, dormir: hasta, apagada: false, favs, suave, soloFav, look, fin: !!finProg }); }, [chAnt?.key, chAnt?.n, hasta, favs, suave, soloFav, look, !!finProg]);
  const extra = <>
    <button className="rk pato" onClick={() => { setRemoteOpen(false); setCharlaTv(true); }} aria-label="Pato te ayuda a elegir qué mirar: hablale o escribile" title="¿Qué veo? Pato te ayuda a elegir"><img src={PATO_MINI} alt="" /><small>Elegir</small></button>
    <button className="rk" onClick={volver} disabled={!chAnt} aria-label={chAnt ? `Volver al canal ${chAnt.n}, ${chAnt.name}` : 'Volver al canal anterior'} title={chAnt ? `Volver al ${chAnt.n} · ${chAnt.name} (R)` : 'Volver al último canal (R)'}><Ico name="Undo2" size={17} /><small>Volver</small></button>
    <button className={'rk' + (esFav ? ' fav' : '')} onClick={favorito} aria-label={esFav ? 'Quitar de favoritos' : 'Agregar a favoritos'} title="Favorito"><Ico name="Heart" size={17} /><small>Favorito</small></button>
    <button className={'rk' + (hasta ? ' on' : '')} onClick={() => { setRemoteOpen(false); setFun(true); }} aria-label="Temporizador: apagar sola la tele, favoritos y más" title="Temporizador y más (S)"><Ico name="Timer" size={17} /><small>{hasta ? falta(hasta) : 'Más'}</small></button>
    {cel && <button className={'rk' + (salas ? ' on' : '')} onClick={() => { setRemoteOpen(false); setDock(false); if (!salas) window.scrollTo({ top: 0, behavior: 'smooth' }); setSalas(!salas); }} aria-label="Cambiar el estilo de la sala" aria-expanded={salas}><Ico name="Palette" size={17} /><small>Sala</small></button>}
  </>;
  const [perf, setPerf] = useState(false);
  const dentro = fs ? document.fullscreenElement || screenRef.current : null;
  const carteles = perf && <Perfiles dentro={dentro} onCambio={onPerfil} onClose={() => setPerf(false)} />;
  // «Ver» en un aviso: va al canal y, si es un partido, derecho a su transmisión
  const irRef = useRef(); irRef.current = () => {
    let a; try { a = JSON.parse(sessionStorage.getItem('patotv:ir')); sessionStorage.removeItem('patotv:ir'); } catch {} if (!a) return;
    const j = channels.findIndex((c) => c.key === a.key); if (j < 0) return; tune(j); if (a.yt) setTimeout(() => { gestured() || setNeedTap(true); setYt({ id: a.yt, vivo: a.yt, t: a.t, canal: a.c, k: Date.now() }); }, 900);
  };
  useEffect(() => { irRef.current(); const f = () => irRef.current(); addEventListener('patotv:ir', f); return () => removeEventListener('patotv:ir', f); }, []);
  // «Ver más tarde»: el programa que se está viendo (nunca un directo) se guarda entero, para verlo después desde el principio
  const progG = (() => { const it = air?.it; if (!it || yt?.vivo || yt?.tw || it.live || it.enlazar || it.cam || it.radio || it.feed && !yt?.hoy) return null; const id = yt?.hoy ? yt.hoy[0] : it.yt; const url = !id && it.url && !/\.m3u8/i.test(it.url) ? it.url : null; if (!id && !url) return null;
    return { ...(id ? { yt: id } : { url }), title: yt?.hoy ? yt.hoy[1] : it.title, dur: yt?.hoy ? null : it.dur || null, ch: shortName(ch.name), ...(it.img ? { img: it.img } : {}) }; })();
  const gdL = useGuardados(); const yaG = !!progG && gdL.some((g) => idGuardado(g) === idGuardado(progG));
  const [gdOpen, setGdOpen] = useState(false); const [gdAbrir, setGdAbrir] = useState(null);
  // canales de series completas: además de verlos como tele, se elige temporada y capítulo
  const esSerie = !!ch.orden && ch.items.some((i) => capDe(Array.isArray(i) ? i[1] : i.title));
  const [scOpen, setScOpen] = useState(false); const [scAbrir, setScAbrir] = useState(null);
  useEffect(() => { setScOpen(false); }, [ch.key]);
  const serieProps = esSerie ? { nombre: nombreSerie(ch), onVer: () => { setFun(false); setScOpen(true); } } : null;
  useEffect(() => { contarALosCelulares({ serie: esSerie ? { nombre: nombreSerie(ch), abierto: scOpen, lista: ch.items.map((i) => { const c = capDe(Array.isArray(i) ? i[1] : i.title); return c ? `T${c.t} E${c.e}${c.nombre ? ' · ' + c.nombre : ''}` : ''; }) } : null }); }, [ch.key, esSerie, scOpen]);
  const guardarAhora = () => { if (!progG) { toast('Lo que está en directo no se puede guardar', 'Bookmark'); return; } toast(guardarPrograma(progG) ? `Guardado para ver más tarde: ${tituloCorto(progG.title)}` : 'Ya estaba en tus guardados', 'BookmarkCheck'); };
  const guardarProps = { puede: !!progG, ya: yaG, titulo: tituloCorto(progG?.title || ''), n: gdL.length, onGuardar: guardarAhora, onVer: () => { setFun(false); setGdOpen(true); } };
  // mientras se mira un guardado, la tele queda callada; al cerrar vuelve como estaba
  const mudoAntes = useRef(null); useEffect(() => { if (gdOpen || scOpen) { if (mudoAntes.current === null) mudoAntes.current = mutedRef.current; setMuted(true); } else if (mudoAntes.current !== null) { setMuted(mudoAntes.current); mudoAntes.current = null; } }, [gdOpen || scOpen]);
  useEffect(() => { contarALosCelulares({ gd: { puede: !!progG, ya: yaG, titulo: tituloCorto(progG?.title || ''), n: gdL.length, abierto: gdOpen, lista: gdL.slice(0, 40).map((g) => [idGuardado(g), tituloCorto(g.title), fotoGuardado(g)]) } }); }, [progG && idGuardado(progG), yaG, gdL, gdOpen]);
  const guardadosPanel = gdOpen && <Guardados dentro={dentro} abrir={gdAbrir} onAbierto={() => setGdAbrir(null)} onClose={() => setGdOpen(false)} />;
  const seriePanel = scOpen && esSerie && <SerieCompleta ch={ch} dentro={dentro} abrir={scAbrir} onAbierto={() => setScAbrir(null)} onClose={() => setScOpen(false)} />;
  const funciones = fun && <FuncionesTele serie={serieProps} guardar={guardarProps} onPerfiles={() => { setFun(false); setPerf(true); }} yo={yo.n} imagen={imagen} onImagen={cambiarImagen} onMala={malaCopia ? quitarCopia : null} {...{ ch, channels, hasta, finProg, favs, suave, soloFav }} onSoloFav={alternarSolo} ant={chAnt} onDormir={dormir} onFav={favorito} onSuave={() => setSuave(!suave)} onIr={(n) => { tuneNum(n); setFun(false); showOsd(); }} onApagar={onApagar} onClose={() => setFun(false)} />;
  useEffect(() => { contarALosCelulares({ n: ch.n, name: ch.name, key: ch.key, title: air?.it.title || '', muted: muted || needTap }); }, [ch.key, air?.it.title, muted, needTap]);
  const [volVe, setVolVe] = useState(false); const volT = useRef();
  const avisoKick = useRef(0);
  const volBy = (d) => { if (yt?.kick && Date.now() - avisoKick.current > 60000) { avisoKick.current = Date.now(); toast('En los directos de Kick el volumen se cambia con el del aparato; acá solo se puede silenciar', 'Tv'); } setVol((v) => Math.min(1, Math.max(0, +(v + d).toFixed(2)))); if (muted || needTap) unmute(); setVolVe(true); clearTimeout(volT.current); volT.current = setTimeout(() => setVolVe(false), 2000); if (pf) showOsd(); };
  useEffect(() => { contarALosCelulares({ vol: Math.round(vol * 100) }); }, [vol]); useEffect(() => { contarALosCelulares({ full: !!fs }); }, [fs]);

  const mins = air ? Math.floor(air.offset / 60) : 0;
  const pct = air ? (air.offset / air.it.dur) * 100 : 0;
  const now = Date.now();

  return (
    <div className={`ptv look-${look}${suave ? ' con-suave' : ''}${con3d ? ' con-3d' : con3d === null ? ' armando' : ''}`}>
      {carteles}
      {guardadosPanel}
      {seriePanel}
      <SalaTele look={look} luz={luzSala} onLista={setCon3d} />
      <header className="ptv-top">
        <a className="pe-ib" href="#/" aria-label="Volver al vestíbulo"><Ico name="ChevronLeft" size={20} /></a>
        <div className="ptv-brand"><b>Pato TV</b><span className="ptv-live"><i /> EN VIVO</span></div>
        {!cel && <IrACanal channels={channels} onPick={(i) => { tune(i); showOsd(); window.scrollTo({ top: 0, behavior: 'smooth' }); }} />}
        <button className="ptv-yo" onClick={() => setPerf(true)} aria-label={`Perfil: ${yo.n}. Cambiar`} title="Perfiles de la casa"><Cara p={yo} /><span>{yo.n}</span></button>
        <span className="ptv-clock">{hm(new Date(now))}</span>
      </header>

      <div className={'ptv-main' + (remoteOpen && rmLado ? ' con-lado' : '')}>
        <section className="ptv-set">
          <div className={'crt' + (fs && !pf ? (mueve || dock ? ' fs-mueve' : ' fs-quieto') : '')} ref={crtRef}>
            <div className="crt-body">
              <span className="crt-antenna l" /><span className="crt-antenna r" />
              <div className={'crt-screen' + (fs === 'screen' ? ' fs' : '') + (lleno ? ' lleno' : '') + (pf ? ' pf' + (osd || yt?.tw || ytWait ? ' barra' : '') : '') + (yt ? ' is-yt' : '') + (yt?.tw ? ' is-tw' : '') + (needTap && !IOS ? ' mudo' : '') + (ytWait ? ' ytwait' : '') + (yt && !yt.tw && !needTap && !ytWait ? ' sono' : '') + (estilo.tema ? ' tema-' + estilo.tema : '')} ref={screenRef}
                onTouchStart={(e) => { const t = e.touches[0]; toque.current = { x: t.clientX, y: t.clientY }; }}
                onTouchEnd={(e) => { const a = toque.current, t = e.changedTouches[0]; toque.current = null; if (!a || (pf && dock) || fs && !pf || e.target.closest('.dock, .can, .crt-fsbar, .crt-salir, .fs-teclas')) return;
                  // deslizar el dedo a lo ancho de la imagen cambia de canal (parado, la imagen está girada)
                  const parado = pf && innerHeight > innerWidth, d = parado ? t.clientY - a.y : t.clientX - a.x, o = parado ? t.clientX - a.x : t.clientY - a.y;
                  if (Math.abs(d) > 60 && Math.abs(d) > Math.abs(o) * 1.5) { paso(d < 0 ? 1 : -1); showOsd(); }
                  // en pantalla completa, deslizar para arriba o para abajo maneja el volumen (en el iPhone, sus botones del costado)
                  else if (fs && !IOS && Math.abs(o) > 40 && Math.abs(o) > Math.abs(d) * 1.5) { const sube = parado ? o > 0 : o < 0; volBy((sube ? 1 : -1) * Math.min(.5, Math.abs(o) / 300)); } }}
                onClick={() => { if (needTap) unmute(); else showOsd(); }} onDoubleClick={() => full('screen')}>
                {yt?.pluto ? <div className="crt-pluto">{ch.logo && <img src={ch.logo} alt="" referrerPolicy="no-referrer" />}<b>{ch.name.replace(' · Pluto TV', '')}</b><button onClick={() => abrirPluto(yt.tw)}>Ver en Pluto TV</button><small>Se abre en su propia ventana, encima de la tele; al cambiar de canal se cierra sola</small></div> : yt?.tw && <iframe ref={twRef} key={yt.k + (muted || (needTap && !IOS) ? 'm' : '')} className="crt-yt tw" title={air?.it.title || 'Directo'} allow="autoplay; fullscreen; encrypted-media" src={yt.pluto ? `https://pluto.tv/latam/live-tv/${yt.tw}/` : yt.kick ? `https://player.kick.com/${yt.tw}?autoplay=${!IOS || muted}&muted=${muted || (needTap && !IOS)}` : `https://player.twitch.tv/?channel=${yt.tw}${IOS ? '' : '&controls=false'}&parent=${location.hostname}&autoplay=${!IOS || muted}&muted=${muted || (needTap && !IOS)}`} />}
                {frame && <iframe key={frame.k} ref={ytRef} className="crt-yt" style={yt && !yt.tw ? (zoomYt > 1 && !ytWait ? { transform: `scale(${zoomYt.toFixed(3)})` } : undefined) : { visibility: 'hidden', pointerEvents: 'none' }} title={air?.it.title || 'Pato TV'} allow="autoplay; encrypted-media; picture-in-picture" onLoad={ytListen} src={frame.src} />}
                <video ref={vref} playsInline preload="auto" style={yt ? { visibility: 'hidden' } : imagen === 'llenar' ? { objectFit: 'cover' } : undefined}>{sub && <track key={sub.url} kind="subtitles" src={sub.url} srcLang="es" label={sub.label} default />}</video>
                {air?.it.radio && !yt && <Radio ch={ch} it={air.it} />}
                <canvas ref={noiseRef} width={160} height={120} className={'crt-noise' + (staticOn ? ' on' : '')} />
                <Cortina abierta={telon} promo={placa ? promo : null} cargando={!placa} air={yt?.hoy ? { it: { yt: yt.hoy[0] } } : yt?.vivo ? { it: { yt: yt.vivo } } : air} titulo={yt?.vivo ? yt.t || ch.vivo?.title || ch.name : yt?.hoy ? yt.hoy[1] : air?.it.title} vivo={!!yt?.vivo} callado={osd} quieta={ES_TV} tema={estilo.tema} logo={estilo.logo} />
                <div className="crt-lines" /><div className="crt-glare" />
                {sub && cue && <SubLines className="crt-sub" lines={twoLines(cue)} />}
                {!ytWait && !staticOn && !(osd && air) && !telon && <Mosca vivo={!!(air?.it.live && !air.it.feed && !air.it.radio || yt?.vivo)} tema={estilo.tema} logo={estilo.logo} />}
                <AContinuacion air={air} ahora={now2} oculto={!!air?.it.enlazar || osd || dock || ytWait || staticOn || telon || !!yt?.tw || !!yt?.vivo} />
                <EstasViendo tema={estilo.tema} air={yt?.vivo || yt?.hoy ? { it: { yt: yt.hoy ? yt.hoy[0] : yt.vivo } } : air} canal={shortName(ch.name)} vivo={!!(yt?.vivo || air?.it.live && !air.it.feed)} sinAviso={!!air?.it.feed}
                  titulo={yt?.tw || !air ? '' : yt?.vivo ? yt.t || ch.vivo?.title : yt?.hoy ? yt.hoy[1] : air.it.title} faltan={() => (air?.endsAt ? (air.endsAt - now2()) / 1000 : 999)} oculto={!!air?.it.enlazar || osd || dock || ytWait || staticOn || telon} />
                {esAgenda(ch.key) && !yt && <AgendaDeportes key={ch.key} programas={ch.key === CANAL_PROGRAMAS} control={agRef} onLista={(l) => { setElegir(l); contarALosCelulares({ elegir: l }); }} onVer={(x) => { gestured() || setNeedTap(true); setYt({ id: x.id, vivo: x.id, t: x.t, canal: x.canal, k: Date.now() }); }} />}
                {!esAgenda(ch.key) && ch.items[0]?.enlazar && <EnlazarPC estado={ch.items[0].enlazar} />}
                {suave && <div className="crt-suave" />}
                {porApagar && <div className="crt-duerme" onClick={(e) => e.stopPropagation()}><span>La tele se apaga en {falta(hasta)}</span><button onClick={() => dormir(0)}>Seguir viendo</button></div>}
                {fs && funciones}
                {(osd || digits) && air && <div className="crt-osd"><span className="ch">{digits ? digits.padEnd(3, '-') : `CH ${pad(ch.n)}`}</span><span>{(digits ? channels.find((c) => c.n === +digits)?.name || 'Seguí marcando…' : ch.name).toUpperCase()}</span>{zf && !digits && <span className="osd-fav">♥ SOLO FAVORITOS</span>}{!muted && <span className="vol">VOL {Math.round(vol * 100)}</span>}</div>}
                {osd && air && !air.it.enlazar && <div className="crt-info">{descOf(ch) && <em>{descOf(ch)}</em>}<b>{yt?.hoy ? yt.hoy[1] : air.it.title}{air.it.year ? ` (${air.it.year})` : ''}</b><small>{air.it.cam ? '● EN VIVO · cámaras del mundo' : yt?.hoy ? `${yt.hoy[3]} · ${cuando(yt.hoy[2])}` : air.it.feed ? 'Lo último, siempre actualizado' : air.it.live ? '● EN VIVO · señal oficial' : `${hm(air.startedAt)} – ${hm(air.endsAt)} · minuto ${mins}`}{sub ? ` · Subtítulos: ${sub.label}` : ''}</small>{!air.it.live && !air.it.feed && !yt?.hoy && !yt?.vivo && air.next && <span className="crt-sigue"><u>{faltaPara(air.endsAt)}</u><span>Después, {hm(air.nextAt)} · <b>{tituloCorto(air.next.title)}</b></span></span>}<i style={{ width: `${pct}%` }} /></div>}
                {copias?.sonido && copias.faltan.includes(air?.it.local) && !yt && <div className="crt-sonido" role="status"><Ico name="VolumeX" size={20} /><span><b>{copias.id === air.it.local ? `Arreglando el sonido: ${Math.round(copias.p * 100)} %` : 'En un rato va a tener sonido'}</b><small>{copias.id === air.it.local ? 'Vino en Dolby. Cuando termine se escucha solo: no cierres Pato Cinema' : `Antes se arregla «${copias.nombre}»: ${Math.round(copias.p * 100)} %`}</small></span></div>}
                {volVe && <div className="crt-volumen" role="status">{IOS || yt?.tw ? <><Ico name="Volume2" size={20} /><span>{IOS ? 'Usá los botones de volumen del celular' : 'El volumen de este directo se maneja desde el aparato'}</span></> : <><Ico name={vol ? 'Volume2' : 'VolumeX'} size={22} /><i><u style={{ width: `${vol * 100}%` }} /></i><b>{Math.round(vol * 100)}</b></>}</div>}
                {ytWait && <div className="crt-ythint"><Ico name="Play" size={16} /> Tocá ▶ en la pantalla para empezar</div>}
                {IOS && yt?.tw && !muted && <div key={'i' + yt.k} className="crt-ythint ios"><Ico name="Play" size={16} /> Tocá ▶ en el video para verlo con sonido</div>}
                {needTap && !ytWait && !(IOS && yt?.tw) && <button className={'crt-tap' + (yt ? ' top' : '')} onClick={(e) => { e.stopPropagation(); unmute(); }}><Ico name="Volume2" size={18} /> Toca para activar el sonido</button>}
                {((cel || fs) && !(fs && dock)) && <>
                  <button className={'crt-lado l' + (osd || yt?.tw || ytWait || mueve ? ' ve' : '')} onDoubleClick={(e) => e.stopPropagation()} onClick={(e) => { e.stopPropagation(); paso(-1); showOsd(); }} aria-label="Canal anterior"><Ico name="ChevronLeft" size={30} /></button>
                  <button className={'crt-lado r' + (osd || yt?.tw || ytWait || mueve ? ' ve' : '')} onDoubleClick={(e) => e.stopPropagation()} onClick={(e) => { e.stopPropagation(); paso(1); showOsd(); }} aria-label="Canal siguiente"><Ico name="ChevronRight" size={30} /></button>
                </>}
                {dock && pf && <Canalera channels={channels} ci={ci} cat={typeof dock === 'string' ? dock : null} onPick={(i) => { tune(i); setDock(false); }} onClose={() => setDock(false)} />}
                {dock && fs && !pf && <Dock channels={channels} ci={ci} onTune={(i) => tune(i)} onPick={(i) => { tune(i); setDock(false); }} onClose={() => setDock(false)} />}
                {teclas && fs && tel && <div className="fs-teclas" role="group" aria-label="Elegir canal por número" onClick={(e) => e.stopPropagation()} onDoubleClick={(e) => e.stopPropagation()}>
                  <div className="fs-t-ch"><b>{digits ? digits.padEnd(3, '–') : pad(ch.n)}</b><button onClick={() => setTeclas(false)} aria-label="Cerrar los números"><Ico name="X" size={18} /></button></div>
                  <small>{digits ? channels.find((c) => c.n === +digits)?.name || 'Seguí marcando…' : ch.name}</small>
                  <div>{[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => <button key={n} onClick={() => press(String(n))}>{n}</button>)}
                    <button onClick={() => borrarNum()} aria-label="Borrar">⌫</button><button onClick={() => press('0')}>0</button>
                    <button className="ir" onClick={() => { irNum(); setTeclas(false); }}>IR</button></div>
                </div>}
                {fs && tel && !dock && !teclas && !fun && !(pf ? osd || yt?.tw || ytWait : mueve) && <button className="crt-menu" onClick={(e) => { e.stopPropagation(); showOsd(); }} onDoubleClick={(e) => e.stopPropagation()} aria-label="Mostrar los controles"><Ico name="SlidersHorizontal" size={22} /></button>}
                {fs && tel && !dock && !fun && <button className={'crt-salir' + (teclas || osd || mueve || ytWait || yt?.tw ? ' ve' : '')} onClick={(e) => { e.stopPropagation(); salirFull(); }} onDoubleClick={(e) => e.stopPropagation()} aria-label="Salir de pantalla completa"><Ico name="X" size={22} /><span>Salir</span></button>}
                {fs && <div className="crt-fsbar" onClick={(e) => e.stopPropagation()}>
                  <button onClick={() => paso(-1)} aria-label="Canal anterior"><Ico name="ChevronDown" size={20} /></button>
                  <span>CH {pad(ch.n)} · {ch.name}</span>
                  <button onClick={() => paso(1)} aria-label="Canal siguiente"><Ico name="ChevronUp" size={20} /></button>
                  {tel && <button className="b123" onClick={() => { setDock(false); setTeclas((x) => !x); }} aria-label="Elegir canal por número">123</button>}
                  {!tel && <IrACanal channels={channels} onPick={(i) => { tune(i); showOsd(); }} />}
                  {!tel && <button onClick={volver} aria-label="Volver al último canal" title={chAnt ? `Volver al ${chAnt.n} · ${chAnt.name} (R)` : 'Volver al último canal (R)'}><Ico name="Undo2" size={19} /></button>}
                  <button onClick={() => { setDock(false); setTeclas(false); setFun(true); }} className={hasta ? 'on' : ''} aria-label={tel ? 'Más opciones' : 'Temporizador'} title="Temporizador, favoritos y más (S)"><Ico name={tel ? 'SlidersHorizontal' : 'Timer'} size={19} /></button>
                  <button onClick={() => setDock(true)} aria-label="Ver los canales" title="Canales"><Ico name="Rows3" size={19} /></button>
                  {!IOS && <button onClick={() => volBy(-.01)} aria-label="Bajar el volumen" title="Bajar el volumen"><Ico name="Minus" size={20} /></button>}
                  <button onClick={() => { if (needTap || muted) unmute(); else setMuted(true); showOsd(); }} aria-label={muted || needTap ? 'Activar sonido' : 'Silenciar'} title={muted || needTap ? 'Activar sonido' : 'Silenciar'} className={muted ? 'on' : ''}><Ico name={muted || needTap ? 'VolumeX' : 'Volume2'} size={20} /></button>
                  {!IOS && <button onClick={() => volBy(.01)} aria-label="Subir el volumen" title="Subir el volumen"><Ico name="Plus" size={20} /></button>}
                  <button onClick={toggleCc} aria-label="Subtítulos" className={ccOn ? 'on' : ''}><Ico name="Subtitles" size={19} /></button>
                  {!cel && <button onClick={() => abrirMando(true)} aria-label="Usar el celular como control" title="Control con el celular (Q)"><Ico name="Smartphone" size={19} /></button>}
                  {!tel && <button onClick={() => full(fs === 'tv' ? 'screen' : 'tv')} aria-label={fs === 'tv' ? 'Solo la imagen' : 'Con el marco de la tele'} title={fs === 'tv' ? 'Solo la imagen' : 'Con el marco de la tele'}><Ico name={fs === 'tv' ? 'Maximize' : 'Tv'} size={19} /></button>}
                  {!tel && <button onClick={nextLook} aria-label="Cambiar el estilo de la tele" title="Estilo de la tele"><Ico name="Palette" size={19} /></button>}
                  {!tel && <button onClick={salirFull} aria-label="Salir de pantalla completa"><Ico name="Minimize" size={20} /></button>}
                </div>}
              </div>
              <div className="crt-panel">
                <div className="crt-led">{pad(ch.n)}</div>
                <button className="crt-knob" onClick={() => paso(1)} aria-label="Canal siguiente" title="Canal +" style={{ transform: `rotate(${ci * 40}deg)` }}><i /></button>
                <button className="crt-knob sm" onWheel={(e) => { e.stopPropagation(); volBy(e.deltaY < 0 ? 0.01 : -0.01); }} onClick={() => setMuted((m) => !m)} aria-label={muted ? 'Activar sonido' : 'Silenciar'} title="Volumen" style={{ transform: `rotate(${muted ? -120 : vol * 240 - 120}deg)` }}><i /></button>
                <div className="crt-grill" />
                <span className="crt-brand">PATO</span>
              </div>
            </div>
            <div className="crt-feet"><i /><i /></div>
          </div>
          <div className="ptv-quick" role="group" aria-label="Cambiar de canal">
            <button className="rk" onClick={() => paso(-1)} aria-label="Canal anterior"><Ico name="ChevronLeft" size={22} /></button>
            <span className="ptv-qch" onClick={() => cel && abrirCanalera()}><b>{pad(ch.n)}{zf && <i className="sf"><Ico name="Heart" size={13} /> Favoritos</i>}</b><small>{ch.name}</small></span>
            <button className="rk" onClick={() => paso(1)} aria-label="Canal siguiente"><Ico name="ChevronRight" size={22} /></button>
            <button className={'rk' + (ccOn ? ' on' : '')} onClick={toggleCc} aria-label="Subtítulos en español"><b>CC</b></button>
            <div className={'ptv-vol' + (muted || needTap ? ' mudo' : '')} role="group" aria-label="Volumen">
              <button onClick={() => volBy(-0.01)} aria-label="Bajar volumen"><Ico name="Minus" size={16} /></button>
              <button className="m" onClick={() => (muted || needTap ? unmute() : setMuted(true))} aria-label={muted || needTap ? 'Activar sonido' : 'Silenciar'}><Ico name={muted || needTap ? 'VolumeX' : 'Volume2'} size={17} /><i style={{ '--v': muted || needTap ? 0 : vol }} /></button>
              <button onClick={() => volBy(0.01)} aria-label="Subir volumen"><Ico name="Plus" size={16} /></button>
            </div>
            <button className={'rk wide' + (dock ? ' on' : '')} onClick={() => setDock((d) => !d)} aria-label="Ver todos los canales" title="Canales (G)"><Ico name="Rows3" size={18} /><small>Canales</small></button>
            {cel ? <button className="rk rk-ctl" onClick={() => setEnviar(true)} aria-label="Ver en la tele o usar el celular como control" title="Ver en la tele"><Ico name="Cast" size={18} /><small>A la tele</small></button>
              : <button className="rk" onClick={() => abrirMando(true)} aria-label="Usar el celular como control" title="Control con el celular"><Ico name="Smartphone" size={18} /></button>}
            <button className={'rk rk-ctl rk-123' + (remoteOpen ? ' on' : '')} onClick={() => { setDock(false); setRemoteOpen((v) => !v); }} aria-label="Abrir el mando a distancia" title="Control remoto: números, volumen y canales"><b>123</b><small>Control</small></button>
            <button className="rk" onClick={() => full('tv')} aria-label="Pantalla completa con el marco de la tele" title="Pantalla completa con la tele"><Ico name="Tv" size={18} /></button>
            <button className="rk gold" onClick={() => full('screen')} aria-label="Pantalla completa" title="Pantalla completa"><Ico name="Maximize" size={18} /></button>
            <div className="ptv-extra">{extra}</div>
          </div>
          {!fs && funciones && createPortal(funciones, document.body)}
          {salas && !fs && createPortal(<div className="salas" role="dialog" aria-label="Elegir la sala" onKeyDown={(e) => { if (e.key === 'Escape') { e.stopPropagation(); setSalas(false); } }}>
            <header><b>Elegí la sala</b><button onClick={() => setSalas(false)} aria-label="Cerrar"><Ico name="X" size={18} /></button></header>
            <div className="salas-g">{[...STYLES, ['auto', 'Automática']].map(([k, l]) => { const si = k === 'auto' ? autoSala : !autoSala && k === look; return <button key={k} className={si ? 'on' : ''} aria-pressed={si} title={k === 'auto' ? 'La sala cambia sola según la época del canal' : l} onClick={() => ponerLook(k)}>{k === 'auto' ? <span className="salas-auto">{['consola50', 'retro', 't80', 'cine'].map((x) => <img key={x} src={`mascot/sala-${x}.webp`} alt="" />)}</span> : <img src={`mascot/sala-${k}.webp`} alt="" />}<b>{l}</b></button>; })}</div>
            <div className="salas-luz" role="group" aria-label="Luz de la sala">{[['auto', 'Luz según la hora', 'Clock'], ['dia', 'De día', 'Sun'], ['noche', 'De noche', 'Moon']].map(([k, l, i]) => <button key={k} className={luzSala === k ? 'on' : ''} aria-pressed={luzSala === k} onClick={() => ponerLuz(k)}><Ico name={i} size={16} />{l}</button>)}</div>
          </div>, document.body)}
          {enviar && <EnviarTele ch={ch} video={vref.current} yt={yt} seg={yt?.vivo || yt?.hoy || !air ? 0 : (Date.now() - air.startedAt) / 1000} cel={tel} toast={toast} onClose={() => setEnviar(false)} onControl={cel && (() => { setEnviar(false); setDock(false); setRemoteOpen(true); })}
            onListo={(x) => { setEnviar(false); setMuted(true); toast(`Ya se ve en ${x.n === 'Tele' ? 'la tele' : 'la PC'}. Acá quedó en silencio`, 'Tv'); if (cel) { try { localStorage.setItem('patotv:mando-tele', x.id); } catch {} location.hash = '#/mando'; } }} />}
          {charlaTv && createPortal(<div className="charla-tv"><CharlaPato mandar={mandarCharla} onCerrar={() => setCharlaTv(false)} /></div>, (fs && document.fullscreenElement) || document.body)}
          {mandoQR && <MandoQR key={String(fs)} id={mandoQR} onClose={() => setMandoQR(null)} />}
          <SugerenciasPato s={sugPato} onClose={() => setSugPato(null)} onPick={(k) => { const j = channels.findIndex((c) => c.key === k); if (j >= 0) tune(j); setSugPato(null); }} />
          {/* la guía se abre debajo de la tele: los botones de canal, volumen, etc. siguen a mano; elegir un canal no la cierra */}
          {dock && !fs && cel && createPortal(<Canalera key={String(dock)} channels={channels} ci={ci} cat={typeof dock === 'string' ? dock : null} onPick={(i) => tune(i)} onClose={() => setDock(false)} />, document.body)}
          {dock && !fs && !cel && <Dock inline channels={channels} ci={ci} onTune={(i) => tune(i)} onPick={(i) => tune(i)} onClose={() => setDock(false)} />}
          <div className="ptv-console" aria-hidden="true"><span className="vcr"><i>{hm(new Date(now))}</i></span><span className="ptv-tapes"><i /><i /><i /><i /></span></div>
        </section>

        <aside className="ptv-side">
          {air && (
            <div className="ptv-now">
              <span className="ptv-linea" title={`${ch.name}: ${yt?.vivo && yt.t ? yt.t : yt?.vivo && ch.vivo ? ch.vivo.title : yt?.hoy ? yt.hoy[1] : air.it.title}`}><em>{pad(ch.n)}{zf && <i className="sf solo" title="Zapping solo en favoritos"><Ico name="Heart" size={12} /></i>}</em><b className="ptv-tit">{tituloCorto(yt?.vivo && yt.t ? yt.t : yt?.vivo && ch.vivo ? ch.vivo.title : yt?.hoy ? yt.hoy[1] : air.it.title)}</b>{!yt?.vivo && !air.it.enlazar && !air.it.live && <small>{hm(air.startedAt)} – {hm(air.endsAt)}</small>}</span>
              {codPC && ch.items[0]?.local && <span className="ptv-cod">Para verla en el celular o la tele: canal 10, código <b>{codPC.toUpperCase()}</b></span>}
              {copias && ch.items[0]?.local && <span className="ptv-cod">{copias.sonido ? `Arreglando el sonido de «${copias.nombre}»` : `Preparando «${copias.nombre}» para el celular`}: {Math.round(copias.p * 100)} % ({copias.hechas + 1} de {copias.total}). No cierres Pato Cinema.</span>}
              {yt?.vivo ? <span className="muted" style={{ color: '#ff8080' }}>● En directo por YouTube</span> : air.it.enlazar ? <span className="muted">{/agenda|programas/.test(air.it.enlazar) ? 'Elegí en la pantalla qué querés ver' : air.it.enlazar === 'preparando' ? 'La PC está preparando los videos' : air.it.enlazar === 'no-contesta' ? 'La PC no contesta' : 'Escribí el código de la PC en la pantalla'}</span> : air.it.live ? <span className="muted">{air.it.cam ? '● EN VIVO · cámaras del mundo' : yt?.hoy ? `${yt.hoy[3]} · ${cuando(yt.hoy[2])}` : air.it.feed ? 'Lo último del canal, siempre actualizado' : '● En vivo · señal oficial y gratuita del canal'}</span> : <>
              <div className="ptv-bar"><i style={{ width: `${pct}%` }} /></div>
              </>}
              {esAgenda(ch.key) && yt?.vivo && <button className="btn sm ptv-guardar" onClick={() => setProg((x) => x + 1)}><Ico name="ListChecks" size={15} /> Volver a la lista</button>}
              {ch.items.some((i) => i.casa) && <a className="btn sm ptv-guardar" href="#/club/videoteca" onClick={() => sessionStorage.setItem('patotv:ir-pc', 1)}><Ico name="HardDriveDownload" size={15} /> Guardar para ver sin la PC</a>}
              {ccMsg && <span className="ptv-ccmsg"><Ico name="Subtitles" size={14} /> {ccMsg}</span>}
              {air.it.iaId && <a className="btn sm" href={workPath(`ia-${air.it.iaId}`)}><Ico name="Play" size={15} /> Verla desde el principio</a>}
            </div>
          )}

          {remoteOpen && matchMedia('(max-width: 1020px)').matches ? createPortal(<Mando local={{ lado: rmLado, programas: () => paraCel(channels),
            tele: { n: ch.n, name: ch.name, key: ch.key, title: air?.it.title || '', muted: muted || needTap, lista: listaCel(), ant: chAnt ? [chAnt.n, chAnt.name] : null, dormir: hasta, favs, suave, soloFav, look, fin: !!finProg, elegir, pideCod, enLista },
            mandar: (d) => (d.c === 'ch' ? paso(d.d > 0 ? 1 : -1) : cmdRef.current(d)), cerrar: () => setRemoteOpen(false), pantalla: () => { setRemoteOpen(false); full('screen'); } }} />, document.body) : ((mando) => remoteOpen && matchMedia('(max-width: 1020px)').matches ? createPortal(mando, document.body) : mando)(
          <div className={'remote' + (remoteOpen ? ' open' + (rmLado ? ' lado' : '') : '')} role="group" aria-label="Mando a distancia" onClick={(e) => { if (e.target.closest('.rm-close')) setRemoteOpen(false); }}>
            <button className="rm-close" aria-label="Cerrar el mando"><Ico name="X" size={18} /></button>
            <div className="rm-ir" aria-hidden="true" />
            <div className="rm-canal" aria-live="polite"><b>{digits ? digits.padEnd(3, '–') : pad(ch.n)}</b><small>{digits ? channels.find((c) => c.n === +digits)?.name || 'Seguí marcando…' : ch.name}</small></div>
            <div className="rm-row">
              <button className={'rk red' + (muted ? ' on' : '')} onClick={() => (muted ? unmute() : setMuted(true))} aria-label={muted ? 'Activar sonido' : 'Silenciar'}><Ico name={muted ? 'VolumeX' : 'Volume2'} size={18} /></button>
              <button className={'rk' + (ccOn ? ' on' : '')} onClick={toggleCc} aria-label="Subtítulos en español" title="Subtítulos en español"><b>CC</b><small>ES</small></button>
              <button className="rk" onClick={() => { setRemoteOpen(false); setEnviar(true); }} aria-label="Ver en la tele" title="Ver en la tele (Chromecast, Smart TV, AirPlay)"><Ico name="Cast" size={17} /></button>
              <button className="rk gold" onClick={() => full('screen')} aria-label="Pantalla completa"><Ico name="Maximize" size={17} /></button>
            </div>
            <div className="rm-row rm-extra">{extra}</div>
            {!cel && <button className="rm-cel" onClick={() => abrirMando(true)}><Ico name="Smartphone" size={16} /><span><b>Control con el celular</b><small>{ES_TV ? 'O tocá el botón amarillo del control' : 'Escaneá el código y manejá la tele · tecla Q'}</small></span></button>}
            <label className="rm-looks"><Ico name="Subtitles" size={14} /><select aria-label="Subtítulos" value={ccOn ? ccLang : 'off'} onChange={(e) => elegirCc(e.target.value)}><option value="off">Sin subtítulos</option>{Object.entries(CC_LANGS).map(([k, l]) => <option key={k} value={k}>Subtítulos: {l}</option>)}</select></label>
            <button className={'rm-sala' + (salas ? ' on' : '')} aria-expanded={salas} onClick={() => { setDock(false); setSalas(!salas); }}><img src={`mascot/sala-${look}.webp`} alt="" /><span><small>Sala</small>{autoSala ? 'Automática' : STYLES.find(([k]) => k === look)?.[1]}</span><Ico name="ChevronRight" size={16} /></button>
            <div className="rm-pad">
              {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => <button key={n} className="rk num" onClick={() => press(String(n))}>{n}</button>)}
              <button className="rk num" onClick={() => { setDock(true); setRemoteOpen(false); }} aria-label="Canales"><Ico name="LayoutGrid" size={16} /></button>
              <button className="rk num" onClick={() => press('0')}>0</button>
              {digits ? <button className="rk num ir" onClick={irNum} aria-label={`Ir al canal ${digits}`}>IR</button> : <button className="rk num" onClick={() => tune(ci)} aria-label="Volver a sintonizar"><Ico name="RotateCcw" size={16} /></button>}
            </div>
            <div className="rm-rockers">
              <div className="rocker"><button onClick={() => volBy(0.01)} aria-label="Subir volumen"><Ico name="Plus" size={18} /></button><span>VOL</span><button onClick={() => volBy(-0.01)} aria-label="Bajar volumen"><Ico name="Minus" size={18} /></button></div>
              <div className={'rocker' + (zf ? ' con-fav' : '')} title={zf ? 'Zapping solo en favoritos' : undefined}><button onClick={() => paso(1)} aria-label="Canal siguiente"><Ico name="ChevronUp" size={20} /></button><span>{zf ? <Ico name="Heart" size={14} /> : 'CH'}</span><button onClick={() => paso(-1)} aria-label="Canal anterior"><Ico name="ChevronDown" size={20} /></button></div>
            </div>
            <span className="rm-logo">PATO</span>
          </div>)}
        </aside>
      </div>

      <section className="ptv-guide" aria-label="Guía de canales">
        {cel ? <GuiaCel channels={channels} onCat={abrirCanalera} /> : <Epg channels={channels} ci={ci} now={now} onPick={(k) => { tune(k); window.scrollTo({ top: 0, behavior: 'smooth' }); }} />}
      </section>
    </div>
  );
}
