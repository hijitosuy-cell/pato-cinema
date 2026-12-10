// Arma las salas del videoclub: qué estanterías hay y qué letrero lleva cada una.
import { CATEGORIES, findRoom, DECADES, PERSON_COUNTRY } from '../data/rooms.js';
import { THEMES, themeFor } from '../three/themes.js';
import { loadRoom, seedPeek, fillDecades, roomSeries, sagaMap, groupSagas } from './catalog.js';
import { getState } from './store.js';

// Colores de letrero de videoclub (se alternan como en una tienda real)
export const SIGN_COLORS = ['#e11d2e', '#1d4ed8', '#f59e0b', '#059669', '#7c3aed', '#db2777', '#0891b2', '#ea580c'];

const CAT_ACCENT = { year: '#ff3b6b', decade: '#ffcc00', genre: '#22d3ee', director: '#f97316', actor: '#facc15', country: '#34d399', language: '#a78bfa', award: '#fbbf24', studio: '#60a5fa', holiday: '#ff4d4d', belief: '#e6c35c', mood: '#f472b6', format: '#38bdf8', series: '#0a84ff' };
const catTheme = (cat) => ({ ...THEMES.videoclub, accent: CAT_ACCENT[cat] || '#ffcc00' });

const DOOR = {
  pato: { wall: '#f9a8d4', door: '#db2777', decor: 'neon', pattern: 'stripes', patternColors: ['#fbcfe8', '#f9a8d4'] },
  year: { wall: '#fde68a', door: '#b91c1c', decor: 'calendar', pattern: 'tile', patternColors: ['#fef3c7', '#fcd34d'] },
  decade: { wall: '#1e1b4b', door: '#312e81', decor: 'neon', pattern: 'grid', patternColors: ['#1e1b4b', '#ec4899'] },
  genre: { wall: '#7f1d1d', door: '#450a0a', decor: 'curtain', pattern: 'velvet', patternColors: ['#7f1d1d', '#991b1b'] },
  director: { wall: '#27272a', door: '#18181b', decor: 'clapper', pattern: 'brick', patternColors: ['#3f3f46', '#18181b'] },
  actor: { wall: '#4c1d95', door: '#7c3aed', decor: 'star', pattern: 'marquee', patternColors: ['#2e1065', '#fde68a'] },
  country: { wall: '#0c4a6e', door: '#0369a1', decor: 'globe', pattern: 'tile', patternColors: ['#0e7490', '#164e63'] },
  language: { wall: '#581c87', door: '#9333ea', decor: 'speech', pattern: 'pop', patternColors: ['#581c87', '#a855f7', '#f0abfc'] },
  award: { wall: '#1c1917', door: '#ca8a04', decor: 'gold', pattern: 'deco', patternColors: ['#1c1917', '#ca8a04'] },
  studio: { wall: '#334155', door: '#475569', decor: 'studio', pattern: 'concrete', patternColors: ['#475569'] },
  series: { wall: '#0b1f4a', door: '#0a84ff', decor: 'neon', pattern: 'grid', patternColors: ['#0b1f4a', '#38bdf8'] },
  tv: { wall: '#1f2937', door: '#065f46', decor: 'neon', pattern: 'grid', patternColors: ['#0f172a', '#22c55e'] },
  mood: { wall: '#831843', door: '#db2777', decor: 'neon', pattern: 'circles', patternColors: ['#831843', '#f472b6', '#fde68a'] },
  format: { wall: '#0c4a6e', door: '#0284c7', decor: 'calendar', pattern: 'grid', patternColors: ['#0c4a6e', '#38bdf8'] },
  holiday: { wall: '#14532d', door: '#b91c1c', decor: 'star', pattern: 'stripes', patternColors: ['#b91c1c', '#f8fafc'] },
  belief: { wall: '#d6ccb4', door: '#5b3a1a', decor: 'gold', pattern: 'deco', patternColors: ['#3b2f25', '#e6c35c'] },
  free: { wall: '#14532d', door: '#166534', decor: 'film', pattern: 'brick', patternColors: ['#166534', '#052e16'] },
  mine: { wall: '#78350f', door: '#b45309', decor: 'ticket', pattern: 'wood', patternColors: ['#92400e', '#78350f'] },
};

/** Vestíbulo: una puerta por sala */
export async function lobbyUnits() {
  const base = CATEGORIES.map((c, i) => ({
    kind: 'category', key: c.key, title: c.name, subtitle: `${c.list.length} estanterías`, icon: c.icon, color: SIGN_COLORS[i % SIGN_COLORS.length], href: `#/sala/${c.key}`,
    sample: c.key === 'year' ? ['year', '1994'] : c.key === 'decade' ? ['decade', '1980'] : c.key === 'genre' ? ['genre', 'horror'] : c.key === 'director' ? ['director', 'Stanley Kubrick'] : c.key === 'actor' ? ['actor', 'Al Pacino'] : c.key === 'country' ? ['country', 'JP'] : c.key === 'language' ? ['language', 'fr'] : c.key === 'award' ? ['award', 'oscar'] : c.key === 'series' ? ['series', 'populares'] : c.key === 'mood' ? ['mood', 'reir'] : c.key === 'format' ? ['format', 'sagas'] : c.key === 'holiday' ? ['holiday', 'navidad'] : c.key === 'belief' ? ['belief', 'jesus'] : ['studio', 'Studio Ghibli'],
  }));
  const lib = getState().library;
  const rented = Object.values(lib).filter((e) => e.watchlist && e.item?.poster).map((e) => e.item.poster);
  base.unshift({ kind: 'pato', key: 'pato', title: 'Pato elige', subtitle: 'Pídeme una recomendación', color: '#ec4899', href: '#/pato', image: 'mascot/pato-taquillero.webp', icon: 'Sparkles' });
  base.splice(1, 0, { kind: 'tv', key: 'tv', title: 'Pato TV', subtitle: 'Canales en vivo', color: '#16a34a', href: '#/tv', icon: 'Tv' });
  base.push({ kind: 'free', key: 'feature_films', title: 'Cinemateca libre', subtitle: 'Películas completas gratis', color: '#16a34a', href: '#/sala/free/feature_films', icon: 'Film' });
  base.push({ kind: 'free', key: 'youtube', title: 'Cine para ver ya', subtitle: 'YouTube oficial, Vimeo, NFB, Commons…', color: '#dc2626', href: '#/sala/free/youtube', icon: 'MonitorPlay' });
  base.push({ kind: 'free', key: 'espanol', title: 'Libres en español', subtitle: 'Habladas en español, gratis', color: '#ea580c', href: '#/sala/free/espanol', icon: 'Languages' });
  base.push({ kind: 'free', key: 'ia', title: 'Cine hecho con IA', subtitle: 'Cortos de festivales y concursos', color: '#0891b2', href: '#/sala/free/ia', icon: 'Sparkles' });
  base.push({ kind: 'free', key: 'cortos-autor', title: 'Cortos de autor', subtitle: 'Vimeo, NFB y archivos de cine', color: '#7c3aed', href: '#/sala/free/cortos-autor', icon: 'Scissors' });
  base.push({ kind: 'free', key: 'cortos', title: 'Cortos libres', subtitle: 'Cortos y dibujos clásicos gratis', color: '#0ea5e9', href: '#/sala/free/cortos', icon: 'Scissors' });
  // tu propia sala: lo que subiste a Mi videoteca
  const vt = await import('./videoteca.js').then((m) => m.listVideos()).catch(() => []);
  const vtw = vt.filter((v) => v.workId); const vtn = new Set(vtw.map((v) => v.workId)).size;
  const pins = Object.values(lib).filter((e) => e.shelf && e.item);
  if (vt.length || pins.length) base.splice(2, 0, { kind: 'free', key: 'mi-videoteca', title: 'Mi sala', subtitle: `${vtn + pins.length} en tu estantería${vtn ? ` · ${vtn} subidas por vos` : ''}`, color: '#22c55e', href: '#/sala/free/mi-videoteca', icon: 'Disc3', posters: [...vtw.map((v) => v.poster), ...pins.map((e) => e.item.poster)].filter(Boolean).slice(0, 6) });
  base.push({ kind: 'mine', key: 'watchlist', title: 'Mis alquileres', subtitle: rented.length ? `${rented.length} en casa` : 'Lo que te llevaste', color: '#f59e0b', href: '#/club/alquileres', icon: 'Ticket' });
  await Promise.all(base.map(async (u) => { u.style = DOOR[u.kind === 'category' ? u.key : u.kind] || DOOR.director; if (u.key === 'mi-videoteca') u.poster = u.posters?.[0] || null; u.posters = null; if (u.sample) u.poster = (await seedPeek(...u.sample, 1).catch(() => []))[0] || null; }));
  return base;
}

/** Sala de una categoría: una estantería por cada elemento (cada director, cada año…) */
export function categoryRoom(cat) {
  const c = CATEGORIES.find((x) => x.key === cat);
  // Directores y actores: ordenados por país, con el país en el letrero
  const byCountry = cat === 'director' || cat === 'actor';
  const list = byCountry ? [...c.list].sort((a, b) => (PERSON_COUNTRY[a.key] || 'zz').localeCompare(PERSON_COUNTRY[b.key] || 'zz', 'es') || a.name.localeCompare(b.name, 'es')) : c.list;
  const countries = byCountry ? [...new Set(list.map((d) => PERSON_COUNTRY[d.key] || 'Otros'))] : [];
  const units = list.map((d, i) => ({
    kind: cat, key: d.key, title: d.title || d.name, color: byCountry ? SIGN_COLORS[countries.indexOf(PERSON_COUNTRY[d.key] || 'Otros') % SIGN_COLORS.length] : SIGN_COLORS[i % SIGN_COLORS.length],
    subtitle: cat === 'decade' ? `${d.from}–${d.to}` : cat === 'year' ? 'Estrenos del año' : cat === 'director' ? `Cine de ${PERSON_COUNTRY[d.key] || 'otros países'}` : cat === 'actor' ? `Cine de ${PERSON_COUNTRY[d.key] || 'otros países'}` : cat === 'award' ? 'Ganadoras' : cat === 'genre' ? 'Género' : cat === 'country' ? 'Cine de' : cat === 'language' ? 'Versión original' : cat === 'series' ? 'Series' : cat === 'mood' ? 'Estado de ánimo' : cat === 'format' ? d.title : cat === 'holiday' ? 'Fiesta' : cat === 'belief' ? 'Creencia' : 'Productora',
    href: `#/sala/${cat}/${encodeURIComponent(d.key)}`,
  }));
  const shown = new Set();
  if (byCountry) {
    // Estanterías por país con 2 o 3 personas cada una (40 obras, sin repetir)
    const pu = [];
    countries.forEach((ct, ci) => {
      const ppl = list.filter((d) => (PERSON_COUNTRY[d.key] || 'Otros') === ct);
      // tamaños de grupo: de 3 en 3; si sobra 1, los dos últimos grupos son de 2
      const n = ppl.length, sizes = [];
      let left = n; while (left > 0) { if (left === 4) { sizes.push(2, 2); left = 0; } else { const k = Math.min(3, left); sizes.push(k); left -= k; } }
      let i = 0;
      for (const k of sizes) {
        const grp = ppl.slice(i, i + k); i += k;
        pu.push({ kind: cat, key: grp[0].key, country: ct, people: grp, title: ct, subtitle: grp.map((d) => surname(d.name)).join(' · '), color: SIGN_COLORS[ci % SIGN_COLORS.length], href: `#/sala/${cat}/${encodeURIComponent(grp[0].key)}` });
      }
    });
    const loadPeople = async (u) => {
      const lists = await Promise.all(u.people.map((d) => loadRoom(cat, d.key).then(popular).catch(() => [])));
      const out = [];
      for (let r = 0; out.length < 60 && lists.some((l) => l[r]); r++) for (const l of lists) { const it = l[r]; if (it && !shown.has(it.id) && !out.some((x) => x.id === it.id)) out.push(it); }
      out.slice(0, 40).forEach((it) => shown.add(it.id));
      return out;
    };
    return { title: `Sala de ${c.name}`, subtitle: 'Por países', theme: catTheme(cat), units: pu, loadUnit: loadPeople };
  }
  const loadUnit = (u) => loadRoom(u.kind, u.key).then((l) => {
    const out = [];
    for (const it of cat === 'director' ? l : popular(l)) { if (out.length >= 60) break; if (shown.has(it.id)) continue; out.push(it); }
    out.slice(0, 40).forEach((it) => shown.add(it.id));
    return out;
  });
  return { title: `Sala de ${c.name}`, subtitle: c.desc, theme: catTheme(cat), units, loadUnit };
}

/** Sala individual (un director, un año, un país…): estanterías por década / año */
export async function singleRoom(kind, key) {
  const room = findRoom(kind, key);
  let items = [];
  if (kind === 'mine') {
    const lib = getState().library;
    items = Object.entries(lib).filter(([, e]) => (key === 'watchlist' ? e.watchlist : e.watched?.length) && e.item?.poster).map(([id, e]) => ({ ...e.item, id }));
  } else {
    items = await loadRoom(kind, key);
    // estanterías llenas: se completa cada década con más obras (y las series del mismo género si hay TMDB)
    // como mucho 6 s de espera: lo que llegue después queda guardado y la próxima visita la sala ya está completa
    const late = (p) => Promise.race([p.catch(() => []), new Promise((r) => setTimeout(() => r([]), 6000))]);
    const [more, tv] = await Promise.all([late(fillDecades(kind, key, items)), late(roomSeries(kind, key))]);
    const ids = new Set(items.map((x) => x.id)); items = [...items, ...more, ...tv.filter((x) => !ids.has(x.id))];
  }
  const groups = new Map();
  const add = (g, it) => { if (!groups.has(g)) groups.set(g, []); groups.get(g).push(it); };
  const ordered = kind === 'holiday' || kind === 'belief' || kind === 'mood' || (kind === 'format' && items.some((x) => x.saga));
  if (ordered && items.some((x) => x.saga)) {
    // Cada saga en su estantería, en orden
    items.forEach((it) => add(it.saga, it));
  } else if (ordered) {
    // Películas primero, luego especiales de TV, series y capítulos (agrupados por serie); al final, el cine afín
    const extra = items.filter((x) => x.group); items = items.filter((x) => !x.group);
    popular(items.filter((x) => !x.tag || x.tag === 'film')).forEach((it, i) => add(i < 40 ? 'Imprescindibles' : 'Más películas', it));
    popular(items.filter((x) => x.tag === 'special')).forEach((it) => add('Especiales de TV', it));
    popular(items.filter((x) => x.tag === 'series')).forEach((it) => add('Series', it));
    [...items.filter((x) => x.tag === 'episode')].sort((a, b) => (a.show || '').localeCompare(b.show || '') || (a.ep?.s || 0) - (b.ep?.s || 0)).forEach((it) => add('Capítulos de series', it));
    extra.forEach((it) => add(it.group, it));
    items = [...items, ...extra];
  } else if (kind === 'decade') {
    items.forEach((it) => add(it.year ? String(it.year) : 'Sin fecha', it));
  } else if (items.length <= 8 && kind !== 'year' && kind !== 'mine' && kind !== 'free') {
    items.forEach((it) => add(room.title, it));
  } else if (kind === 'year' || kind === 'mine' || kind === 'free') {
    // por popularidad en bloques
    const sorted = kind === 'mine' || kind === 'free' ? items : popular(items);
    const names = kind === 'mine' ? ['Tus cintas'] : kind === 'free' ? [key === 'cortos' ? 'Cortos y dibujos' : key === 'youtube' ? 'Para ver ya' : key === 'cortos-autor' ? 'Cortos de autor' : key === 'ia' ? 'Hecho con IA' : key === 'espanol' ? 'En español' : 'Clásicos libres'] : ['Lo más alquilado', 'Imprescindibles', 'Joyas ocultas', 'Más títulos'];
    sorted.forEach((it, i) => add(names[Math.min(Math.floor(i / 40), names.length - 1)] + (i >= 40 * names.length ? ` ${Math.floor(i / 40) + 1}` : ''), it));
  } else {
    items.forEach((it) => { const d = it.year ? Math.floor(it.year / 10) * 10 : 0; add(d ? (d >= 2000 ? `Años ${d}` : `Años ${String(d).slice(2)}`) : 'Sin fecha', it); });
  }
  // Cada grupo (una década, un año, una saga…) tiene SUS estanterías: nunca se mezclan los años 20 con los 90.
  // Dentro de cada grupo, películas y series van en estanterías separadas (si sobran pocas, comparten una:
  // películas arriba, series abajo). Solo se juntan grupos vecinos muy pequeños (p. ej. «Años 20 y 30»).
  const sortedG = [...groups.entries()].sort((a, b) => (ordered ? 0 : sortKey(a[0]) - sortKey(b[0])));
  const seen = new Set(); const packs = [];
  for (const [g, list] of sortedG) { const l = list.filter((it) => !seen.has(it.id) && seen.add(it.id)); if (l.length) packs.push({ names: [g], list: l }); }
  const SMALL = 10, N = 40;
  for (let i = 0; i < packs.length - 1; i++) {
    const a1 = packs[i], b1 = packs[i + 1];
    if ((a1.list.length < SMALL || b1.list.length < SMALL) && a1.list.length + b1.list.length <= N && a1.names.length + b1.names.length <= 2) { packs.splice(i, 2, { names: [...a1.names, ...b1.names], list: [...a1.list, ...b1.list] }); i--; }
  }
  const isTv = (x) => x.type === 'tv';
  const kindOf = (part) => (part.every((x) => !isTv(x)) ? 'Películas' : part.every(isTv) ? 'Series' : 'Películas y series');
  const joinNames = (n) => (n.length === 1 ? n[0] : /^Años /.test(n[0]) && /^Años /.test(n[1]) ? `${n[0]} y ${n[1].replace(/^Años /, '')}` : n.join(' · '));
  const units = []; const spare = [];
  for (const pk of packs) {
    const M = pk.list.filter((x) => !isTv(x)), S = pk.list.filter(isTv);
    const parts = [];
    const fullM = Math.floor(M.length / N) * N, fullS = Math.floor(S.length / N) * N;
    for (let i = 0; i < fullM; i += N) parts.push(M.slice(i, i + N));
    for (let i = 0; i < fullS; i += N) parts.push(S.slice(i, i + N));
    let restM = M.slice(fullM), restS = S.slice(fullS);
    // si ya hay estanterías llenas, unas pocas sobrantes no forman una repisa casi vacía: quedan de repuesto
    if (parts.length && restM.length + restS.length < 16) { spare.push(...restM, ...restS); restM = []; restS = []; }
    if (restM.length + restS.length <= N) { if (restM.length + restS.length) parts.push([...restM, ...restS]); }
    else { if (restM.length) parts.push(restM); if (restS.length) parts.push(restS); }
    const title = joinNames(pk.names);
    parts.forEach((part, j) => units.push({ kind, key, base: title, title: parts.length > 1 ? `${title} (${j + 1})` : title, subtitle: `${kindOf(part)} · ${room.title}`, color: SIGN_COLORS[units.length % SIGN_COLORS.length], items: part }));
  }
  return { title: room.title, subtitle: room.theme.name, theme: room.theme, units, spare, total: items.length };
}

// Apellido para el letrero: «Bong» (Bong Joon-ho), «De Palma», «del Toro», «von Trier»
function surname(n) {
  const t = n.split(' '); if (t.length === 1) return n;
  if (t[t.length - 1].includes('-') && t.length <= 3) return t[t.length - 2];
  const pre = t[t.length - 2]; if (/^(de|del|von|van|da|di|la)$/i.test(pre)) return `${pre} ${t[t.length - 1]}`;
  return t[t.length - 1];
}
function sortKey(name) { const m = /(\d{2,4})/.exec(name); if (!m) return name.startsWith('Lo más') ? -3 : name.startsWith('Impres') ? -2 : name.startsWith('Joyas') ? -1 : 9999; let y = +m[1]; if (y < 100) y += 1900; return y; }
// populares primero, pero las sagas juntas y en orden (Toy Story 1, 2, 3, 4)
let SM = null; sagaMap().then((m) => { SM = m; });
function popular(l) { return groupSagas([...l].sort((a, b) => (b.votes || b.links || 0) - (a.votes || a.links || 0)), SM); }
export { DECADES, THEMES };
