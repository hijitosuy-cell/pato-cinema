import { Ico } from '../components/icons.jsx';
import React, { useMemo } from 'react';
import { useStore } from '../lib/store.js';
import { Tape, useAsync, Lazy } from '../components/ui.jsx';
import { roomPath, CATEGORIES } from '../data/rooms.js';
import { loadRoom, IA } from '../lib/catalog.js';

// Explorar: todo en cuadrículas ordenadas (sin filas que haya que deslizar).
// Cada bloque muestra 12 obras y un botón para entrar a su sala completa.

const month = new Date().getMonth(); // 0 = enero
const SEASON = month === 9 ? ['holiday', 'halloween', 'Halloween se acerca', 'Ghost']
  : month === 10 || month === 11 ? ['holiday', 'navidad', 'Ya huele a Navidad', 'TreePine']
  : month === 1 ? ['holiday', 'san-valentin', 'Para San Valentín', 'Heart']
  : month === 2 || month === 3 ? ['holiday', 'pascua', 'Semana Santa', 'Egg']
  : ['mood', 'relajarme', 'Para desconectar', 'Smile'];

const BLOCKS = [
  { kind: 'award', rk: 'oscar', title: 'Películas imprescindibles', sub: 'Ganadoras del Óscar a mejor película', icon: 'Award' },
  { kind: 'series', rk: 'populares', title: 'Series más vistas', sub: 'Lo que todo el mundo está viendo', icon: 'Tv' },
  { kind: SEASON[0], rk: SEASON[1], title: SEASON[2], sub: 'Películas, especiales y capítulos de temporada', icon: SEASON[3] },
  { kind: 'mood', rk: 'reir', title: 'Para reírte', sub: 'Comedias y series para pasarlo bien', icon: 'Laugh' },
  { kind: 'series', rk: 'crimen', title: 'Series de crimen', sub: 'Policiacas, mafias y detectives', icon: 'Siren' },
  { kind: 'mood', rk: 'miedo', title: 'Para pasar miedo', sub: 'Terror en películas y series', icon: 'Ghost' },
  { kind: 'format', rk: 'sagas', title: 'Sagas completas', sub: 'En orden, de la primera a la última', icon: 'Clapperboard' },
  { kind: 'series', rk: 'anime', title: 'Anime', sub: 'Las series japonesas más queridas', icon: 'Sparkles' },
  { kind: 'decade', rk: '1980', title: 'El videoclub de los 80', sub: 'Neón, VHS y blockbusters', icon: 'Video' },
  { kind: 'series', rk: 'espanol', title: 'Series en español', sub: 'De España y Latinoamérica', icon: 'Languages' },
];

export default function Home() {
  const lib = useStore((s) => s.library);
  const continueList = useMemo(() => Object.entries(lib).filter(([, e]) => e.progress && e.progress.t > 30 && e.progress.t / e.progress.d < 0.95 && e.item)
    .sort((a, b) => b[1].progress.at.localeCompare(a[1].progress.at)).map(([id, e]) => ({ ...e.item, id })).slice(0, 6), [lib]);

  return (
    <div className="explore fade-in">
      <header className="ex-head">
        <div>
          <h1 className="h1">Explorar</h1>
          <p className="muted">Todo el videoclub ordenado: películas, series, fiestas, ánimos y más.</p>
        </div>
        <div className="ex-quick">
          <a className="btn primary" href="#/"><Ico name="Store" size={18} /> Videoclub 3D</a>
          <a className="btn" href="#/tv"><Ico name="Tv" size={18} /> Pato TV</a>
          <a className="btn" href="#/pato"><Ico name="Sparkles" size={18} /> Pato elige</a>
        </div>
      </header>

      <nav className="ex-cats" aria-label="Salas">
        {CATEGORIES.map((c) => (
          <a key={c.key} className="ex-cat" href={`#/sala/${c.key}`}>
            <span className="ex-cat-ico"><Ico name={c.icon} size={20} /></span>
            <b>{c.name}</b><small>{c.list.length} estanterías</small>
          </a>
        ))}
        <a className="ex-cat" href="#/sala/free/feature_films"><span className="ex-cat-ico"><Ico name="Film" size={20} /></span><b>Cinemateca libre</b><small>Gratis y completas</small></a>
      </nav>

      {continueList.length > 0 && <Grid title="Seguir viendo" icon="Play" items={continueList} />}
      {BLOCKS.map((b) => <Lazy key={b.kind + b.rk}><RoomGrid {...b} /></Lazy>)}
      <Lazy><FreeGrid /></Lazy>
    </div>
  );
}

function Grid({ title, sub, icon, items, href, loading }) {
  if (!loading && !items?.length) return null;
  return (
    <section className="ex-block">
      <div className="ex-bh">
        <span className="ex-bi"><Ico name={icon} size={20} /></span>
        <div className="grow"><h2 className="h2">{title}</h2>{sub && <p className="muted">{sub}</p>}</div>
        {href && <a className="btn sm" href={href}>Ver la sala <Ico name="ChevronRight" size={16} /></a>}
      </div>
      <div className="ex-grid">
        {loading ? Array.from({ length: 12 }, (_, i) => <div key={i} className="ex-skel" />) : items.map((w) => <Tape key={w.id} item={w} />)}
      </div>
    </section>
  );
}

function RoomGrid({ kind, rk: k, ...b }) {
  const r = useAsync(() => loadRoom(kind, k).then((l) => {
    const seen = new Set(); return l.filter((x) => x.poster && !seen.has(x.id) && seen.add(x.id)).sort((a, c) => (c.links || c.votes || 0) - (a.links || a.votes || 0)).slice(0, 12);
  }), [kind, k]);
  return <Grid {...b} items={r.data} loading={r.loading} href={roomPath(kind, k)} />;
}

function FreeGrid() {
  const f = useAsync(() => loadRoom('free', 'feature_films').then((l) => l.slice(0, 12)), []);
  return <Grid title="Cinemateca libre" sub="Clásicos completos y gratis, con subtítulos en español: dale al play o llévatelos a casa" icon="Film" items={f.data} loading={f.loading} href="#/sala/free/feature_films" />;
}
