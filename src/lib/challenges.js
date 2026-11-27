// Retos y logros del socio del videoclub.
const watchedItems = (s) => Object.values(s.library).filter((e) => e.watched?.length && e.item);
const uniqCount = (arr) => new Set(arr.filter(Boolean)).size;
const decades = (s) => uniqCount(watchedItems(s).map((e) => e.item.year && Math.floor(e.item.year / 10) * 10));

export const CHALLENGES = [
  { id: 'first', icon: 'Video', name: 'Primer alquiler', desc: 'Marca tu primera obra como vista.', goal: 1, val: (s) => watchedItems(s).length },
  { id: 'ten', icon: 'Ticket', name: 'Socio frecuente', desc: 'Ve 10 películas o series.', goal: 10, val: (s) => watchedItems(s).length },
  { id: 'fifty', icon: 'Popcorn', name: 'Cinéfilo de sofá', desc: 'Ve 50 obras.', goal: 50, val: (s) => watchedItems(s).length },
  { id: 'hundred', icon: 'Film', name: 'Rata de videoclub', desc: 'Ve 100 obras.', goal: 100, val: (s) => watchedItems(s).length },
  { id: 'thousand', icon: 'Crown', name: 'Leyenda del videoclub', desc: 'Ve 1000 obras. Lo tuyo es serio.', goal: 1000, val: (s) => watchedItems(s).length },
  { id: 'time', icon: 'Hourglass', name: 'Viajero del tiempo', desc: 'Ve algo de 8 décadas distintas.', goal: 8, val: decades },
  { id: 'silent', icon: 'Clapperboard', name: 'El silencio es oro', desc: 'Ve 3 películas anteriores a 1930.', goal: 3, val: (s) => watchedItems(s).filter((e) => e.item.year && e.item.year < 1930).length },
  { id: 'world', icon: 'Globe', name: 'Ciudadano del mundo', desc: 'Ve cine de 10 países distintos.', goal: 10, val: (s) => uniqCount(watchedItems(s).flatMap((e) => e.item.countries || [])) },
  { id: 'poly', icon: 'Languages', name: 'Políglota', desc: 'Ve obras en 6 idiomas originales.', goal: 6, val: (s) => uniqCount(watchedItems(s).map((e) => e.item.lang)) },
  { id: 'auteur', icon: 'Clapperboard', name: 'Autorista', desc: 'Ve películas de 15 directores distintos.', goal: 15, val: (s) => uniqCount(watchedItems(s).flatMap((e) => e.item.directors || [])) },
  { id: 'genres', icon: 'Drama', name: 'Todoterreno', desc: 'Ve películas de 8 géneros principales distintos.', goal: 8, val: (s) => uniqCount(watchedItems(s).map((e) => (e.item.genres || [])[0]?.toLowerCase())) },
  { id: 'horror', icon: 'Ghost', name: 'Noche de terror', desc: 'Ve 5 películas de terror.', goal: 5, val: (s) => watchedItems(s).filter((e) => (e.item.genres || []).some((g) => /terror|horror/i.test(g))).length },
  { id: 'critic', icon: 'PenLine', name: 'Crítico de barrio', desc: 'Escribe 10 reseñas.', goal: 10, val: (s) => Object.values(s.library).filter((e) => e.review?.text).length },
  { id: 'rater', icon: 'Star', name: 'Jurado', desc: 'Califica 25 obras.', goal: 25, val: (s) => Object.values(s.library).filter((e) => e.rating).length },
  { id: 'explorer', icon: 'Compass', name: 'Explorador de pasillos', desc: 'Visita 20 salas distintas.', goal: 20, val: (s) => Object.keys(s.rooms).length },
  { id: 'collector', icon: 'Library', name: 'Coleccionista', desc: 'Ten 25 obras en pendientes a la vez.', goal: 25, val: (s) => Object.values(s.library).filter((e) => e.watchlist).length },
  { id: 'marathon', icon: 'Footprints', name: 'Maratón', desc: 'Ve 3 obras el mismo día.', goal: 3, val: (s) => { const m = {}; watchedItems(s).forEach((e) => e.watched.forEach((d) => { const k = d.slice(0, 10); m[k] = (m[k] || 0) + 1; })); return Math.max(0, ...Object.values(m)); } },
  { id: 'lists', icon: 'FolderKanban', name: 'Programador', desc: 'Crea 3 listas propias.', goal: 3, val: (s) => s.lists.length },
];

// Directores con maratón completa
export const DIRECTOR_MARATHONS = ['Stanley Kubrick', 'Alfred Hitchcock', 'Akira Kurosawa', 'David Lynch', 'Andrei Tarkovsky', 'Hayao Miyazaki', 'Quentin Tarantino', 'Christopher Nolan', 'Wes Anderson', 'Pedro Almodóvar', 'Federico Fellini', 'Ingmar Bergman'];
export function directorCount(s, name) {
  return watchedItems(s).filter((e) => (e.item.directors || []).some((d) => d.toLowerCase() === name.toLowerCase())).length;
}

export function evaluate(s) {
  return CHALLENGES.map((c) => { const v = c.val(s); return { ...c, value: Math.min(v, c.goal), done: v >= c.goal, pct: Math.min(100, (v / c.goal) * 100) }; });
}

// Reto semanal determinista
const WEEKLY = [
  { t: 'Ve una película de los años 40', room: ['decade', '1940'] }, { t: 'Descubre una película japonesa', room: ['country', 'JP'] },
  { t: 'Ve algo de Kubrick', room: ['director', 'Stanley Kubrick'] }, { t: 'Una ganadora de la Palma de Oro', room: ['award', 'palme'] },
  { t: 'Una película muda', room: ['decade', '1920'] }, { t: 'Una de terror clásico', room: ['genre', 'horror'] },
  { t: 'Cine coreano', room: ['country', 'KR'] }, { t: 'Un western', room: ['genre', 'western'] },
  { t: 'Algo de Studio Ghibli', room: ['studio', 'Studio Ghibli'] }, { t: 'Una ganadora del Óscar a Mejor Película', room: ['award', 'oscar'] },
  { t: 'Cine italiano', room: ['country', 'IT'] }, { t: 'Una de los 70', room: ['decade', '1970'] }, { t: 'Cine negro', room: ['genre', 'noir'] },
  { t: 'Algo de Wong Kar-wai', room: ['director', 'Wong Kar-wai'] }, { t: 'Cine argentino', room: ['country', 'AR'] }, { t: 'Un León de Oro', room: ['award', 'lion'] },
  { t: 'Una de Hitchcock', room: ['director', 'Alfred Hitchcock'] }, { t: 'Ciencia ficción ochentera', room: ['decade', '1980'] }, { t: 'Cine mexicano', room: ['country', 'MX'] },
  { t: 'Algo de Bergman', room: ['director', 'Ingmar Bergman'] }, { t: 'Cine francés', room: ['country', 'FR'] }, { t: 'Un musical', room: ['genre', 'musical'] },
];
export function weekly() {
  const d = new Date(); const start = new Date(d.getFullYear(), 0, 1); const wk = Math.floor((d - start) / 6048e5) + d.getFullYear() * 53;
  return WEEKLY[wk % WEEKLY.length];
}
