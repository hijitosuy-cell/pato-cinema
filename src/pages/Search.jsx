import { Ico } from '../components/icons.jsx';
import React, { useEffect, useMemo, useState } from 'react';
import { search, loadRoom, roomSeries, seedPeek } from '../lib/catalog.js';
import { Icon, Tape, PersonCard, Loader, useAsync, Lazy, Poster } from '../components/ui.jsx';
import { CATEGORIES, DIRECTORS, ACTORS, STUDIOS, WOMEN_DIRECTORS, HOLIDAYS, MOODS_ROOMS, FORMATS, AWARDS, ANIM, findRoom } from '../data/rooms.js';
import { back } from '../lib/router.js';
import { useStore } from '../lib/store.js';
import { cached } from '../lib/cache.js';
import { Shelf } from './Store.jsx';
import { itemWork, itemPlay } from '../lib/router.js';

// Buscar: arriba se busca como en Netflix (filas de carátulas, entrar y mirar) y debajo se explora
// como en una filmoteca (directores, países, productoras, décadas, premios…).

const FACETS = [
  ['genre', 'Géneros'], ['series', 'Series'], ['director', 'Directores'], ['country', 'Países'], ['studio', 'Productoras'],
  ['decade', 'Décadas'], ['language', 'Idiomas'], ['award', 'Premios'], ['actor', 'Actores'], ['mood', 'Ánimo'], ['format', 'Duración'], ['holiday', 'Fiestas'],
];
const AWARD_PICKS = ['oscar-actor', 'oscar-actriz', 'oscar-director', 'oscar-musica', 'oscar-guion', 'oscar-corto', 'oscar-corto-anim', 'oscar-anim', 'oscar-docu', 'palme', 'lion', 'bear', 'goya', 'goya-actor', 'goya-actriz', 'globe', 'bafta', 'cesar', 'annie', 'emmy-drama'];
// Fiesta del momento según la fecha (mes*100+día)
const SEASON = [['ano-nuevo', 101, 110], ['san-valentin', 125, 215], ['san-patricio', 310, 318], ['pascua', 319, 425], ['halloween', 1001, 1027], ['muertos', 1028, 1103], ['navidad', 1115, 1231]];
// Las próximas fiestas (después de la actual), en orden de calendario, más las que no tienen fecha fija
function nextHolidays(cur, n = 4) {
  const i = Math.max(0, SEASON.findIndex(([k]) => k === cur?.key));
  const keys = [...SEASON.slice(i + 1), ...SEASON.slice(0, i)].map(([k]) => k);
  for (const h of HOLIDAYS) if (!keys.includes(h.key) && h.key !== cur?.key) keys.push(h.key);
  return keys.slice(0, n).map((k) => HOLIDAYS.find((h) => h.key === k)).filter(Boolean);
}
function seasonNow() { const d = new Date(), n = (d.getMonth() + 1) * 100 + d.getDate(); const s = SEASON.find(([, a, b]) => n >= a && n <= b) || SEASON.find(([, a]) => a > n) || SEASON[0]; return HOLIDAYS.find((h) => h.key === s[0]); }
const ROWS = [
  { kind: 'award', key: 'oscar', title: 'Imprescindibles', sub: 'Ganadoras del Óscar a mejor película' },
  { kind: 'free', key: 'espanol', title: 'Gratis y en español', sub: 'Películas, series y cortos libres con audio o subtítulos en español' },
  { kind: 'free', key: 'mudo-comedia', title: 'Genios del cine mudo', sub: 'Buster Keaton, Harold Lloyd, Chaplin, Laurel y Hardy: completas y gratis' },
  { kind: 'free', key: 'feature_films', title: 'Clásicos gratis', sub: 'Clásicos de dominio público, con subtítulos en español' },
  { kind: 'free', key: 'youtube', title: 'Para ver ya', sub: 'Canales oficiales de YouTube, Vimeo, NFB y archivos de cine: se ven aquí mismo, en español o con subtítulos' },
  { kind: 'series', key: 'populares', title: 'Series populares' },
  { kind: 'series', key: 'anime', title: 'Anime', sub: 'Las series japonesas animadas más queridas' },
  { kind: 'series', key: 'espanol', title: 'Series en español', sub: 'De España y Latinoamérica' },
  { kind: 'genre', key: 'short', title: 'Cortometrajes', sub: 'Grandes historias en pocos minutos' },
  { kind: 'free', key: 'cortos-autor', title: 'Cortos de autor', sub: 'Animación y cortometrajes del NFB, Vimeo y archivos de cine' },
  { kind: 'free', key: 'cortos', title: 'Cortos y dibujos clásicos', sub: 'Animación y cortos de dominio público' },
  { kind: 'free', key: 'ia', title: 'Hecho con IA', sub: 'Cortos premiados en festivales y concursos de IA (Runway, Higgsfield, Curious Refuge)' },
  { kind: 'studio', key: 'Studio Ghibli', title: 'Studio Ghibli' },
  { kind: 'award', key: 'palme', title: 'Palma de Oro', sub: 'Cine de autor premiado' },
  { kind: 'studio', key: 'A24', title: 'A24', sub: 'El cine independiente de hoy' },
  { kind: 'country', key: 'AR', title: 'Cine argentino' },
  { kind: 'country', key: 'JP', title: 'Cine japonés' },
  { kind: 'decade', key: '1960', title: 'Los años 60' },
  { kind: 'genre', key: 'noir', title: 'Cine negro clásico' },
];
// Todo se abre dentro de Buscar (catálogo en cuadrícula), no en las salas 3D del videoclub
const bx = (kind, key) => (key == null ? `#/buscar?k=${kind}` : `#/buscar?k=${kind}&v=${encodeURIComponent(key)}`);
let _logos;
const studioLogos = () => { _logos ||= fetch('seed/studio-logos.json').then((r) => (r.ok ? r.json() : {})).catch(() => ({})); return _logos; };
function StudioCard({ d, logos }) {
  const logo = logos?.[d.name];
  return <a className={'nfx-studio' + (logo ? ' logo' : '')} href={bx('studio', d.key)} style={{ '--h': hue(d.name) }} title={d.name}>{logo ? <img src={logo} alt={d.name} loading="lazy" onError={(e) => { e.currentTarget.parentElement.classList.remove('logo'); e.currentTarget.replaceWith(Object.assign(document.createElement('b'), { textContent: d.name })); }} /> : <b>{d.name}</b>}</a>;
}
const hue = (s) => { let h = 0; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) | 0; return Math.abs(h) % 360; };

export default function Search({ q, k, v }) {
  // cada catálogo abre arriba; al volver a Buscar, quedas donde estabas
  const pos = 'pc:buscar:' + (k || '') + (v || '') + (q || '');
  React.useLayoutEffect(() => {
    let y = 0; try { y = +sessionStorage.getItem(pos) || 0; } catch {}
    window.scrollTo(0, 0); if (y) { const t = setTimeout(() => window.scrollTo(0, y), 350); const t2 = setTimeout(() => window.scrollTo(0, y), 1200); return () => { clearTimeout(t); clearTimeout(t2); }; }
  }, [pos]);
  useEffect(() => {
    let t; const on = () => { clearTimeout(t); t = setTimeout(() => { try { sessionStorage.setItem(pos, String(window.scrollY)); } catch {} }, 120); };
    const arm = setTimeout(() => addEventListener('scroll', on, { passive: true }), 1400); // después de restaurar
    return () => { clearTimeout(arm); clearTimeout(t); removeEventListener('scroll', on); };
  }, [pos]);
  if (k) return <div className="nfx fade-in">{v != null ? <Collection kind={k} k={v} /> : <FacetAll kind={k} />}</div>;
  return <SearchMain q={q} />;
}
function SearchMain({ q }) {
  const [text, setText] = useState(q);
  const [type, setType] = useState('all');
  useEffect(() => setText(q), [q]);
  useEffect(() => { const t = setTimeout(() => { if (text !== q) location.replace(`#/buscar?q=${encodeURIComponent(text)}`); }, 450); return () => clearTimeout(t); }, [text]);
  const res = useAsync(() => (q.trim().length > 1 ? search(q.trim()) : Promise.resolve(null)), [q]);
  const works = (res.data || []).filter((r) => r.kind !== 'person');
  const people = (res.data || []).filter((r) => r.kind === 'person');
  const movies = works.filter((w) => w.type !== 'tv'), series = works.filter((w) => w.type === 'tv');
  // Salas que coinciden con el texto (directores, países, productoras…)
  const rooms = q.trim().length > 1 ? CATEGORIES.flatMap((c) => c.list.filter((d) => (d.name || d.title || '').toLowerCase().includes(q.toLowerCase())).map((d) => ({ c, d }))).slice(0, 12) : [];
  const show = type === 'movie' ? [['movie', movies]] : type === 'tv' ? [['tv', series]] : (series[0] && works[0]?.type === 'tv' ? [['tv', series], ['movie', movies]] : [['movie', movies], ['tv', series]]);

  return (
    <div className="nfx fade-in">
      <form className="nfx-search glass strong" onSubmit={(e) => e.preventDefault()}>
        <Icon.search />
        <input autoFocus={!q} value={text} onChange={(e) => setText(e.target.value)} placeholder="Película, serie, corto, director, actor, país, productora…" />
        {text && <button type="button" className="btn icon" onClick={() => setText('')} aria-label="Borrar"><Icon.close /></button>}
      </form>

      {!q && (
        <QuickBar />
      )}
      {!q && <Discover />}

      {q && (
        <>
          <div className="nfx-tabs" role="tablist">
            {[['all', 'Todo', works.length], ['movie', 'Películas', movies.length], ['tv', 'Series', series.length]].map(([k, l, n]) => (
              <button key={k} role="tab" aria-selected={type === k} className={'nfx-tab' + (type === k ? ' on' : '')} onClick={() => setType(k)}>{l}{res.data ? <small>{n}</small> : null}</button>
            ))}
          </div>
          {rooms.length > 0 && <div className="nfx-rooms">{rooms.map(({ c, d }) => <a key={c.key + d.key} className="nfx-room" href={bx(c.key, d.key)}><Ico name={c.icon} size={16} /><span>{d.title || d.name}</span><small>{c.name}</small></a>)}</div>}
          {res.loading && <Loader text="Buscando en el archivo…" />}
          {type === 'all' && people.length > 0 && <section className="section"><h2 className="h2" style={{ marginBottom: 14 }}>Personas</h2><div className="people">{people.map((p) => <PersonCard key={p.id} p={{ ...p, role: p.dept === 'Directing' ? 'Dirección' : p.dept === 'Acting' ? 'Interpretación' : p.dept }} />)}</div></section>}
          {show.map(([t, l]) => (l.length ? <section key={t} className="section"><h2 className="h2 sect-h"><Ico name={t === 'tv' ? 'Tv' : 'Film'} size={22} /> {t === 'tv' ? 'Series' : 'Películas'}</h2><div className="grid-posters">{l.map((w) => <Tape key={w.id} item={w} />)}</div></section> : null))}
          {res.data && !res.data.length && <div className="empty"><div className="big"><Ico name="Search" size={48} /></div><p>No encontré nada con «{q}». Prueba con el título original o mira las salas de abajo.</p></div>}
        </>
      )}
    </div>
  );
}

const QUICK = [['Series', 'Tv', bx('series')], ['Animación', 'Palette', bx('anim')], ['Anime', 'Sparkles', bx('series', 'anime')], ['Documentales', 'Newspaper', bx('genre', 'documentary')], ['Películas', 'Film', bx('genre')], ['En español', 'Languages', bx('free', 'espanol')], ['Para ver ya', 'Play', bx('free', 'youtube')], ['Cortos', 'Scissors', bx('genre', 'short')],
  ['Estado de ánimo', 'Smile', bx('mood')], ['Duración y temporadas', 'Timer', bx('format')], ['Fiestas', 'Gift', bx('holiday')], ['Premios', 'Trophy', bx('award')], ['Productoras', 'Building2', bx('studio')], ['Directores', 'Clapperboard', bx('director')], ['Actores', 'Star', bx('actor')], ['Hecho con IA', 'Wand2', bx('free', 'ia')]];
function QuickBar() {
  const [open, setOpen] = useState(false);
  useEffect(() => { if (!open) return; const k = (e) => e.key === 'Escape' && setOpen(false); addEventListener('keydown', k); return () => removeEventListener('keydown', k); }, [open]);
  return (
    <>
      <nav className="nfx-quick" aria-label="Accesos rápidos">
        {QUICK.slice(0, 6).map(([l, i, h]) => <a key={l} className="nfx-q" href={h}><Ico name={i} size={16} />{l}</a>)}
        <button className="nfx-q more" onClick={() => setOpen(true)}><Ico name="SlidersHorizontal" size={16} />Más filtros</button>
      </nav>
      {open && (
        <div className="nfx-modal" onClick={() => setOpen(false)}>
          <div className="nfx-sheet" onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Todos los filtros">
            <div className="nfx-sheet-h"><h2 className="h2">Explorar por</h2><button className="btn icon" onClick={() => setOpen(false)} aria-label="Cerrar"><Ico name="X" size={20} /></button></div>
            <div className="nfx-sheet-grid">
              {QUICK.map(([l, i, h]) => <a key={l} className="nfx-sq" href={h} onClick={() => setOpen(false)}><Ico name={i} size={20} /><span>{l}</span></a>)}
              {CATEGORIES.filter((c) => !QUICK.some(([, , h]) => h === bx(c.key))).map((c) => <a key={c.key} className="nfx-sq" href={bx(c.key)} onClick={() => setOpen(false)}><Ico name={c.icon} size={20} /><span>{c.name}</span></a>)}
            </div>
          </div>
        </div>
      )}
    </>
  );
}

function ContinueRow() {
  const lib = useStore((s) => s.library);
  const items = Object.values(lib).filter((e) => e.item && e.progress?.d && e.progress.t > 60 && e.progress.t / e.progress.d < 0.95)
    .sort((a, b) => String(b.progress.at).localeCompare(String(a.progress.at))).slice(0, 20).map((e) => e.item);
  if (!items.length) return null;
  return (
    <section className="nfx-row">
      <div className="nfx-rowh"><div className="grow"><h2 className="h2">Seguir viendo</h2><p className="muted">Retomá donde quedaste</p></div></div>
      <Shelf items={items} />
    </section>
  );
}

function Discover() {
  const [facet, setFacet] = useState('genre');
  const logos = useAsync(studioLogos, []);
  const cat = CATEGORIES.find((c) => c.key === facet);
  const season = useMemo(seasonNow, []);
  return (
    <>
      <Hero />
      <ContinueRow />
      {ROWS.slice(0, 1).map((r) => <Lazy key={r.kind + r.key}><Row {...r} k={r.key} /></Lazy>)}
      <Chips kind="mood" list={MOODS_ROOMS} title="¿Qué tenés ganas de sentir?" sub="Elegí según tu estado de ánimo" />
      {season && <Lazy><Row kind="holiday" k={season.key} title={`Especial ${season.name}`} sub={season.blurb} /></Lazy>}
      {nextHolidays(season).map((h) => <Lazy key={h.key}><Row kind="holiday" k={h.key} title={`Especial ${h.name}`} sub={h.blurb} /></Lazy>)}
      {ROWS.slice(1, 3).map((r) => <Lazy key={r.kind + r.key}><Row {...r} k={r.key} /></Lazy>)}
      <Chips kind="format" list={FORMATS} title="Según el tiempo que tengas" sub="Por duración, cantidad de temporadas y sagas" />
      <Chips kind="anim" list={ANIM.filter((a) => ['d1930', 'd1990', 'tradicional', 'computadora', 'stop-motion', 'plastilina', 'anime', 'series-animadas', 'series-anime', 'cortos', 'cortos-gratis', 'familia'].includes(a.key))} title="Animación" sub="Por década, técnica, estilo y género: películas, series y cortos" />
      {[1930, 1940, 1950, 1960].map((d) => <Lazy key={d}><Row kind="free" k={'d' + d} title={`Gratis: clásicos de los ${String(d).slice(2)}`} sub="Completos, de dominio público, se ven aquí mismo" /></Lazy>)}
      <Lazy><Row kind="genre" k="documentary" title="Documentales" sub="Historia, naturaleza, música, ciencia y grandes personajes" /></Lazy>
      <Lazy><Row kind="series" k="documentales" title="Series documentales" /></Lazy>
      <Chips kind="award" list={AWARD_PICKS.map((k) => AWARDS.find((a) => a.key === k)).filter(Boolean)} title="Premios" sub="Ganadoras por año: actuación, dirección, banda sonora, cortos, festivales…" />
      <Chips kind="holiday" list={HOLIDAYS} title="Especiales por fiestas" sub="Películas y capítulos especiales de cada fecha" />
      <Lazy><People kind="director" list={DIRECTORS} title="Grandes directores" sub="Toda la obra de cada autor" /></Lazy>
      <Lazy><People kind="director" list={DIRECTORS.filter((d) => WOMEN_DIRECTORS.includes(d.name))} title="Directoras" sub="Cineastas que hay que conocer" /></Lazy>
      <Lazy><People kind="actor" list={ACTORS} title="Actores y actrices" sub="Todas sus películas y series" /></Lazy>
      <section className="nfx-row">
        <div className="nfx-rowh"><div className="grow"><h2 className="h2">Productoras</h2><p className="muted">A24, Ghibli, Pixar, Hammer, Mubi…</p></div><a className="btn sm" href={bx('studio')}>Ver todas <Ico name="ChevronRight" size={16} /></a></div>
        <div className="scroller nfx-studios">{STUDIOS.slice(0, 30).map((d) => <StudioCard key={d.key} d={d} logos={logos.data} />)}</div>
      </section>
      <section className="nfx-explore">
        <div className="nfx-rowh"><div className="grow"><h2 className="h2">Explorar</h2><p className="muted">Como en una filmoteca: por autor, país, productora…</p></div><a className="btn sm" href={bx(facet)}>Ver todas <Ico name="ChevronRight" size={16} /></a></div>
        <div className="nfx-facets">{FACETS.map(([k, l]) => <button key={k} className={'nfx-facet' + (facet === k ? ' on' : '')} onClick={() => setFacet(k)}>{l}</button>)}</div>
        <div className="nfx-tiles">
          {(cat?.list || []).slice(0, 12).map((d) => <Tile key={d.key} kind={facet} d={d} icon={cat.icon} />)}
        </div>
      </section>
      {ROWS.slice(3).map((r) => <Lazy key={r.kind + r.key}><Row {...r} k={r.key} /></Lazy>)}
    </>
  );
}

function Chips({ kind, list, title, sub }) {
  return (
    <section className="nfx-row">
      <div className="nfx-rowh"><div className="grow"><h2 className="h2">{title}</h2>{sub && <p className="muted">{sub}</p>}</div><a className="btn sm" href={bx(kind)}>Ver todo <Ico name="ChevronRight" size={16} /></a></div>
      <div className="scroller nfx-cardrow">{list.map((d) => <CatCard key={d.key} kind={kind} d={d} />)}</div>
    </section>
  );
}

const USED = new Map();
function CatCard({ kind, d, icon }) {
  // portadas de la sala ya generada; si no tiene, se cargan las de su catálogo (cortos gratis, dramas…)
  const peek = useAsync(async () => {
    const [k1, k2] = d.alias || [kind, d.key];
    const l = await seedPeek(k1, k2, 10);
    if (l.length) return l;
    return loadRoom(k1, k2).then((r) => r.filter((x) => x.poster).slice(0, 10).map((x) => x.poster)).catch(() => []);
  }, [kind, d.key]);
  // una portada distinta por tarjeta: no repetir la que ya mostró otra categoría
  const pic = useMemo(() => { const l = peek.data || []; if (!l.length) return null; const k = kind + d.key; if (USED.has(k)) return USED.get(k); const p = l.find((u) => ![...USED.values()].includes(u)) || l[0]; USED.set(k, p); return p; }, [peek.data]);
  const name = d.title || d.name;
  return (
    <a className="nfx-cat" href={bx(kind, d.key)} style={{ '--h': hue(name) }}>
      <div className="nfx-cat-txt"><Ico name={d.icon || icon} size={20} /><b>{kind === 'award' || kind === 'anim' ? shortAward(d.name) : d.name}</b>{(d.blurb || (d.title && d.title !== d.name && d.title)) && <small>{d.blurb || d.title}</small>}</div>
      {pic && <div className="nfx-cat-art"><img className="bg" src={pic} alt="" loading="lazy" /><img className="cover" src={pic} alt="" loading="lazy" onError={(e) => { e.currentTarget.parentNode.style.display = 'none'; }} /></div>}
    </a>
  );
}

function Tile({ kind, d, icon, sub }) {
  if (kind !== 'decade' && kind !== 'year') return <CatCard kind={kind} d={d} icon={icon} />;
  const name = d.title || d.name;
  const style = d.colors ? { background: `linear-gradient(135deg, ${d.colors.map((c, i) => `${c} ${(i / d.colors.length) * 100}% ${((i + 1) / d.colors.length) * 100}%`).join(', ')})` } : { '--h': hue(name) };
  return (
    <a className={'nfx-tile' + (d.colors ? ' flag' : '') + (kind === 'decade' ? ' big' : '')} href={bx(kind, d.key)} style={style}>
      {!d.colors && kind !== 'decade' && <Ico name={d.icon || icon} size={22} />}
      <b>{kind === 'decade' ? `${String(d.key).slice(2)}s` : name}</b>
      {kind === 'decade' ? <small>{d.key}</small> : sub ? <small>{sub}</small> : null}
    </a>
  );
}

function Row({ kind, k, title, sub }) {
  const d = useAsync(() => loadRoom(kind, k).then((l) => { const s = new Set(); return l.filter((x) => x.poster && !s.has(x.id) && s.add(x.id)).slice(0, 24); }), [kind, k]);
  if (!d.loading && !d.data?.length) return null;
  return (
    <section className="nfx-row">
      <div className="nfx-rowh">
        <div className="grow"><h2 className="h2">{title}</h2>{sub && <p className="muted">{sub}</p>}</div>
        <a className="btn sm" href={bx(kind, k)}>Ver todo <Ico name="ChevronRight" size={16} /></a>
      </div>
      <Shelf items={d.loading ? null : d.data} />
    </section>
  );
}

// Destacada del día: cambia cada día, con botones para ver ya
function Hero() {
  const d = useAsync(() => Promise.all([loadRoom('award', 'oscar'), loadRoom('free', 'feature_films')]).then(([a, f]) => {
    const day = Math.floor(Date.now() / 864e5); const pool = day % 2 ? f.filter((x) => x.es).slice(0, 30) : a.slice(0, 60);
    return pool.length ? pool[day % pool.length] : a[0];
  }), []);
  const it = d.data;
  const bg = useMemo(() => it?.posterBig || it?.poster, [it]);
  if (!it) return <div className="nfx-hero skel" />;
  return (
    <section className="nfx-hero">
      <div className="nfx-hero-bg" style={{ backgroundImage: `url("${bg}")` }} />
      <div className="nfx-hero-in">
        <div className="nfx-hero-poster"><Poster item={it} /></div>
        <div className="nfx-hero-txt">
          <span className="nfx-kicker"><Ico name="Sparkles" size={14} /> Destacada de hoy</span>
          <h1 className="nfx-title">{it.title}</h1>
          <p className="muted">{[it.year, it.type === 'tv' ? 'Serie' : 'Película', it.free ? 'Gratis y completa' : null].filter(Boolean).join(' · ')}</p>
          {it.overview && <p className="nfx-ov clamp3">{it.overview}</p>}
          <div className="row" style={{ gap: 10, marginTop: 14 }}>
            <a className="btn primary" href={itemPlay(it)}><Ico name="Play" size={18} /> Ver</a>
            <a className="btn" href={itemWork(it)}><Ico name="Info" size={18} /> Más info</a>
          </div>
        </div>
      </div>
    </section>
  );
}

// «Grandes directores», como en las filmotecas: retrato y apellido en grande
const photos = (names) => cached('ph:' + names[0] + names.length, 24 * 30, async () => {
  const out = {};
  for (let i = 0; i < names.length; i += 50) {
    const u = `https://en.wikipedia.org/w/api.php?action=query&format=json&origin=*&formatversion=2&prop=pageimages&piprop=thumbnail&pithumbsize=500&redirects=1&titles=${encodeURIComponent(names.slice(i, i + 50).join('|'))}`;
    const d = await fetch(u).then((r) => r.json()).catch(() => null);
    const map = {}; (d?.query?.normalized || []).forEach((x) => { map[x.to] = x.from; }); (d?.query?.redirects || []).forEach((x) => { map[x.to] = map[x.from] || x.from; });
    for (const pg of d?.query?.pages || []) if (pg.thumbnail) out[map[pg.title] || pg.title] = pg.thumbnail.source;
  }
  return out;
});
function People({ kind, list: all, title, sub }) {
  const list = all.slice(0, 40);
  const ph = useAsync(() => photos(list.map((d) => d.name)), []);
  const sur = (n) => { const t = n.split(' '); return t.length > 1 && /^(de|del|von|van|da|di)$/i.test(t[t.length - 2]) ? t.slice(-2).join(' ') : t[t.length - 1]; };
  return (
    <section className="nfx-row">
      <div className="nfx-rowh"><div className="grow"><h2 className="h2">{title}</h2><p className="muted">{sub}</p></div><a className="btn sm" href={bx(kind)}>Ver todos <Ico name="ChevronRight" size={16} /></a></div>
      <div className="scroller nfx-dirs">
        {list.map((d) => (
          <a key={d.key} className="nfx-dir" href={bx(kind, d.key)}>
            {ph.data?.[d.name] ? <img src={ph.data[d.name]} alt="" loading="lazy" /> : <span className="nfx-dir-ph" />}
            <span className="nfx-dir-txt"><small>{d.name.split(' ').slice(0, -1).join(' ').replace(/ (de|del|von|van|da|di)$/i, '')}</small><b>{sur(d.name)}</b></span>
          </a>
        ))}
      </div>
    </section>
  );
}

// ——— Catálogo de una categoría (un director, un país, una productora…): cuadrícula con filtros ———
function Collection({ kind, k }) {
  const room = findRoom(kind, k);
  const [type, setType] = useState('all'); const [sort, setSort] = useState(kind === 'award' ? 'new' : kind === 'anim' && /^d\d/.test(k) ? 'old' : 'pop');
  const d = useAsync(async () => {
    const [a, tv] = await Promise.all([loadRoom(kind, k), roomSeries(kind, k).catch(() => [])]);
    const seen = new Set(); return [...a, ...tv].filter((x) => (x.poster || kind === 'award' || x.wdId || x.tmdbId) && !seen.has(x.id) && seen.add(x.id));
  }, [kind, k]);
  const all = d.data || [];
  const movies = all.filter((x) => x.type !== 'tv'), series = all.filter((x) => x.type === 'tv');
  let list = type === 'movie' ? movies : type === 'tv' ? series : all;
  list = [...list].sort(sort === 'new' ? (a, b) => (b.year || 0) - (a.year || 0) : sort === 'old' ? (a, b) => (a.year || 9999) - (b.year || 9999) : (a, b) => (b.votes || b.links || b.downloads || 0) - (a.votes || a.links || a.downloads || 0));
  const isPerson = kind === 'director' || kind === 'actor';
  const ph = useAsync(() => (isPerson ? photos([room.def.name]) : Promise.resolve({})), [k]);
  const cat = CATEGORIES.find((c) => c.key === kind);
  const logos = useAsync(() => (kind === 'studio' ? studioLogos() : Promise.resolve({})), [kind]);
  const logo = logos.data?.[room.def.name];
  return (
    <>
      <div className="nfx-colh">
        <button className="btn icon" onClick={() => back('#/buscar')} aria-label="Volver"><Ico name="ChevronLeft" size={22} /></button>
        {logo ? <span className="nfx-collogo"><img src={logo} alt="" /></span> : isPerson && ph.data?.[room.def.name] ? <img className="nfx-colph" src={ph.data[room.def.name]} alt="" /> : <span className="nfx-colic"><Ico name={room.def.icon || cat?.icon || 'Film'} size={24} /></span>}
        <div className="grow"><small className="nfx-kicker">{cat?.name || 'Catálogo'}</small><h1 className="nfx-coltitle">{room.title}</h1>{!d.loading && <p className="muted">{!movies.length ? `${series.length} series` : !series.length ? `${movies.length} ${movies.length === 1 ? 'película' : 'películas'}` : `${movies.length} películas · ${series.length} series`}</p>}</div>
      </div>
      <div className="nfx-filters">
        <div className="nfx-tabs">{[['all', 'Todo'], ['movie', 'Películas'], ['tv', 'Series']].filter(([t]) => t === 'all' || (t === 'movie' ? movies.length : series.length)).map(([t, l]) => <button key={t} className={'nfx-tab' + (type === t ? ' on' : '')} onClick={() => setType(t)}>{l}</button>)}</div>
        <label className="nfx-sort"><Ico name="SlidersHorizontal" size={15} /><select value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Ordenar"><option value="pop">Populares</option><option value="new">Más nuevas</option><option value="old">Más antiguas</option></select><Ico name="ChevronDown" size={15} /></label>
      </div>
      {d.loading ? <div className="grid-posters">{Array.from({ length: 12 }, (_, i) => <div key={i} className="skeleton" style={{ aspectRatio: '2/3' }} />)}</div>
        : list.length && (kind === 'award' || kind === 'anim') && sort !== 'pop' ? byDecade(list).map(([dec, l]) => <section key={dec} className="nfx-dec"><h2 className="nfx-dech">{dec ? `Años ${dec}` : 'Sin fecha'}<small>{l.length}</small></h2><div className="grid-posters">{l.map((w) => <Tape key={w.id} item={w} />)}</div></section>)
        : list.length ? <div className="grid-posters">{list.map((w) => <Tape key={w.id} item={w} />)}</div>
        : <div className="empty"><div className="big"><Ico name="Search" size={48} /></div><p>Todavía no hay títulos aquí.</p></div>}
    </>
  );
}

const shortAward = (n) => { const t = n.replace(/^(Óscar|Goya|BAFTA|César|Ariel|Emmy|Globo de Oro|Oso de Plata|Copa Volpi|Cannes:)\s*(a la|al|a)?\s*/i, ''); return t ? t[0].toUpperCase() + t.slice(1) : n; };
const byDecade = (l) => { const m = new Map(); for (const w of l) { const d = w.year ? Math.floor(w.year / 10) * 10 : 0; if (!m.has(d)) m.set(d, []); m.get(d).push(w); } return [...m]; };

// ——— Todas las opciones de una categoría (todos los países, todas las productoras…) ———
function FacetAll({ kind }) {
  const cat = CATEGORIES.find((c) => c.key === kind);
  const logos = useAsync(studioLogos, []);
  const isPeople = kind === 'director' || kind === 'actor';
  const ph = useAsync(() => (isPeople ? photos(cat.list.map((d) => d.name)) : Promise.resolve({})), [kind]);
  if (!cat) return null;
  return (
    <>
      <div className="nfx-colh">
        <button className="btn icon" onClick={() => back('#/buscar')} aria-label="Volver"><Ico name="ChevronLeft" size={22} /></button>
        <span className="nfx-colic"><Ico name={cat.icon} size={24} /></span>
        <div className="grow"><h1 className="nfx-coltitle">{cat.name}</h1><p className="muted">{cat.desc}</p></div>
      </div>
      {isPeople
        ? <div className="nfx-dirgrid">{cat.list.map((d) => <a key={d.key} className="nfx-dir" href={bx(kind, d.key)}>{ph.data?.[d.name] ? <img src={ph.data[d.name]} alt="" loading="lazy" /> : <span className="nfx-dir-ph" />}<span className="nfx-dir-txt"><small>{d.name.split(' ').slice(0, -1).join(' ')}</small><b>{d.name.split(' ').pop()}</b></span></a>)}</div>
        : kind === 'award' || kind === 'anim' ? [...new Set(cat.list.map((d) => d.g))].map((g) => <section key={g} className="nfx-dec"><h2 className="nfx-dech">{g}</h2><div className="nfx-cats">{cat.list.filter((d) => d.g === g).map((d) => <CatCard key={d.key} kind={kind} d={d} icon={cat.icon} />)}</div></section>)
        : kind === 'studio' ? <div className="nfx-studiogrid">{cat.list.map((d) => <StudioCard key={d.key} d={d} logos={logos.data} />)}</div>
        : kind === 'year' || kind === 'decade' ? <div className="nfx-tiles">{cat.list.map((d) => <Tile key={d.key} kind={kind} d={d} icon={cat.icon} />)}</div>
        : <div className="nfx-cats">{cat.list.map((d) => <CatCard key={d.key} kind={kind} d={d} icon={cat.icon} />)}</div>}
    </>
  );
}
