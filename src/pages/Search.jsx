import { Ico } from '../components/icons.jsx';
import React, { useEffect, useMemo, useState } from 'react';
import { search, loadRoom, roomSeries, seedPeek, sagaMap, groupSagas, playableIds, itemScores } from '../lib/catalog.js';
import { Icon, Tape, PersonCard, Loader, useAsync, Lazy, Poster } from '../components/ui.jsx';
import { loadSagas } from '../data/rooms.js';
import { CATEGORIES, DIRECTORS, ACTORS, STUDIOS, WOMEN_DIRECTORS, HOLIDAYS, MOODS_ROOMS, FORMATS, AWARDS, ANIM, CONTINENTS, JOBS, TOONS, findRoom } from '../data/rooms.js';
import { back } from '../lib/router.js';
import { useStore, setSetting } from '../lib/store.js';
import { cached } from '../lib/cache.js';
import { Shelf } from './Store.jsx';
import { itemWork, itemPlay } from '../lib/router.js';
import { CORRIENTES, ERAS } from '../data/corrientes.js';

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
const studioLogos = () => { _logos ||= fetch('seed/studio-logos.json?v=6').then((r) => (r.ok ? r.json() : {})).catch(() => ({})); return _logos; };
// logo en blanco (como en las plataformas) solo si la imagen es transparente y calada; si no, va sobre placa clara
function mono(e) {
  const im = e.currentTarget;
  try {
    const c = document.createElement('canvas'); c.width = c.height = 40; const x = c.getContext('2d'); x.drawImage(im, 0, 0, 40, 40);
    const p = x.getImageData(0, 0, 40, 40).data; let n = 0, luz = 0; for (let i = 3; i < p.length; i += 4) if (p[i] > 128) { n++; luz += p[i - 2]; }
    if (n > 20 && (n / 1600 < 0.5 || (n < 1590 && luz / n > 235))) im.parentElement.classList.add('mono');
  } catch {}
}
function StudioCard({ d, logos }) {
  const logo = logos?.[d.name];
  return <a className={'nfx-studio' + (logo ? ' logo' : '') + (/the-archers|gainsborough/.test(logo || '') ? ' foto' : '')} href={bx('studio', d.key)} style={{ '--h': hue(d.name) }} title={d.name}>{logo ? <img src={logo} alt={d.name} loading="lazy" crossOrigin={/(upload|thumb)\.wikimedia/.test(logo) ? 'anonymous' : undefined} onLoad={mono} onError={(e) => { e.currentTarget.parentElement.classList.remove('logo'); e.currentTarget.replaceWith(Object.assign(document.createElement('b'), { textContent: d.name })); }} /> : <b>{d.name}</b>}</a>;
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
  const onlyPlay = useStore((s) => !!s.settings.onlyPlay);
  const [text, setText] = useState(q);
  const [type, setType] = useState('all');
  useEffect(() => setText(q), [q]);
  useEffect(() => { const t = setTimeout(() => { if (text !== q) location.replace(`#/buscar?q=${encodeURIComponent(text)}`); }, 450); return () => clearTimeout(t); }, [text]);
  const res = useAsync(() => (q.trim().length > 1 ? search(q.trim()) : Promise.resolve(null)), [q]);
  const tv = useAsync(() => (q.trim().length > 1 ? import('../lib/tvcine.js').then((m) => m.buscarEnTv(q.trim())) : Promise.resolve(null)), [q]);
  const works = (res.data || []).filter((r) => r.kind !== 'person');
  const people = (res.data || []).filter((r) => r.kind === 'person');
  const movies = works.filter((w) => w.type !== 'tv'), series = works.filter((w) => w.type === 'tv');
  // Salas que coinciden con el texto (directores, países, productoras…)
  const sq = snd(q);
  const rooms = q.trim().length > 1 ? CATEGORIES.flatMap((c) => c.list.filter((d) => (d.name || d.title || '').toLowerCase().includes(q.toLowerCase()) || (sq.length > 3 && snd(d.name || d.title || '').includes(sq))).map((d) => ({ c, d }))).sort((a, b) => (b.c.key === 'corriente') - (a.c.key === 'corriente')).slice(0, 12) : [];
  const show = type === 'movie' ? [['movie', movies]] : type === 'tv' ? [['tv', series]] : (series[0] && works[0]?.type === 'tv' ? [['tv', series], ['movie', movies]] : [['movie', movies], ['tv', series]]);

  return (
    <div className="nfx fade-in">
      <form className="nfx-search glass strong" onSubmit={(e) => e.preventDefault()}>
        <Icon.search />
        <input autoFocus={!q} value={text} onChange={(e) => setText(e.target.value)} placeholder="Título, director, actor o género" />
        {text && <button type="button" className="btn icon" onClick={() => setText('')} aria-label="Borrar"><Icon.close /></button>}
      </form>

      {!q && <div className="sx-h"><h1>Explorar</h1><PlayToggle /></div>}
      {!q && !onlyPlay && <QuickBar />}
      {!q && (onlyPlay ? <PlayDiscover /> : <Discover />)}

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
          {(tv.data?.canales.length > 0 || tv.data?.pelis.length > 0) && type !== 'tv' && <section className="section"><h2 className="h2 sect-h"><Ico name="Tv" size={22} /> En Pato TV</h2>
            {tv.data.canales.length > 0 && <div className="nfx-rooms">{tv.data.canales.map((c) => <a key={c.key} className="nfx-room" href="#/tv" onClick={(e) => { e.preventDefault(); import('../lib/tvcine.js').then((m) => m.irAlCanal(c.key)); }}><Ico name="Tv" size={16} /><span>{c.name}</span><small>{c.tipo === 'p' ? 'Canal de películas' : 'Canal de series'}</small></a>)}</div>}
            {tv.data.pelis.length > 0 && <div className="grid-posters">{tv.data.pelis.map((w) => <Tape key={w.id} item={w} sub={[w.year, 'Pato TV'].filter(Boolean).join(' · ')} />)}</div>}
          </section>}
          {show.map(([t, l]) => (l.length ? <section key={t} className="section"><h2 className="h2 sect-h"><Ico name={t === 'tv' ? 'Tv' : 'Film'} size={22} /> {t === 'tv' ? 'Series' : 'Películas'}</h2><div className="grid-posters">{l.map((w) => <Tape key={w.id} item={w} />)}</div></section> : null))}
          {res.data && !res.data.length && <div className="empty"><div className="big"><Ico name="Search" size={48} /></div><p>No encontré nada con «{q}». Prueba con el título original o mira las salas de abajo.</p></div>}
        </>
      )}
    </div>
  );
}

const QUICK = [['Top 100', 'Trophy', bx('top')], ['Clips', 'MonitorPlay', '#/clips'], ['Series', 'Tv', bx('series')], ['Animación', 'Palette', bx('anim')], ['Anime', 'Sparkles', bx('series', 'anime')], ['Documentales', 'Newspaper', bx('genre', 'documentary')], ['Películas', 'Film', bx('genre')], ['En español', 'Languages', bx('free', 'espanol')], ['Para ver ya', 'Play', bx('free', 'youtube')], ['Cortos', 'Scissors', bx('genre', 'short')],
  ['Estado de ánimo', 'Smile', bx('mood')], ['Duración y temporadas', 'Timer', bx('format')], ['Fiestas', 'Gift', bx('holiday')], ['Premios', 'Trophy', bx('award')], ['Productoras', 'Building2', bx('studio')], ['Directores', 'Clapperboard', bx('director')], ['Actores', 'Star', bx('actor')], ['Hecho con IA', 'Wand2', bx('free', 'ia')]];
function QuickBar() {
  const [open, setOpen] = useState(false);
  useEffect(() => { if (!open) return; const k = (e) => e.key === 'Escape' && setOpen(false); addEventListener('keydown', k); return () => removeEventListener('keydown', k); }, [open]);
  return (
    <>
      <nav className="sx-btns" aria-label="Accesos rápidos">
        {[['Películas', 'Film', bx('genre')], ['Series', 'Tv', bx('series')], ['Animación', 'Palette', bx('anim')], ['Documentales', 'Newspaper', bx('genre', 'documentary')], ['Top 100', 'Trophy', bx('top')]].map(([l, i, h]) => <a key={l} className="sx-btn" href={h}><Ico name={i} size={26} />{l}</a>)}
        <button className="sx-btn" onClick={() => setOpen(true)}><Ico name="LayoutGrid" size={26} />Ver todo</button>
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
  // directores y directoras juntos, intercalados
  const dirs = useMemo(() => { const w = DIRECTORS.filter((d) => WOMEN_DIRECTORS.includes(d.name)), m = DIRECTORS.filter((d) => !WOMEN_DIRECTORS.includes(d.name)); const out = []; for (let i = 0; i < Math.max(w.length, m.length); i++) { if (m[i]) out.push(m[i]); if (i % 2 === 0 && w[i / 2]) out.push(w[i / 2]); } return [...out, ...w.slice(Math.ceil(m.length / 2))].filter((d, i, l) => l.indexOf(d) === i); }, []);
  const R = (k) => ROWS.find((r) => r.key === k);
  const row = (k) => { const r = R(k); return r ? <Lazy key={r.kind + r.key}><Row {...r} k={r.key} /></Lazy> : null; };
  const rest = ROWS.filter((r) => !['oscar', 'palme', 'espanol', 'mudo-comedia', 'feature_films', 'youtube', 'populares', 'anime', 'cortos-autor', 'short'].includes(r.key) || (r.kind === 'series' && r.key === 'espanol'));
  return (
    <>
      <Colecciones />
      <Marcas logos={logos.data} />
      <ContinueRow />
      <Hero />
      <Corrientes />

      <Sec id="top" title="Lo mejor según la crítica" sub="Metacritic y Rotten Tomatoes, sin algoritmos de moda">
        <Lazy><TopRow k="peliculas" title="Las 10 mejores películas" sub="Las cien, ordenadas por la crítica" /></Lazy>
        {row('palme')}
        <Lazy><TopRow k="series" title="Las 10 mejores series" sub="Por nota de la crítica en todas sus temporadas" /></Lazy>
        {row('oscar')}
        <Lazy><NewRow /></Lazy>
      </Sec>

      <Sec id="gratis" title="Para ver ya, gratis" sub="Completas, legales y aquí mismo · en español o con subtítulos">
        {row('cortos-autor')}
        {row('youtube')}
        {row('espanol')}
        {row('mudo-comedia')}
        {[1920, 1930, 1940, 1950].map((d) => <Lazy key={d}><Row kind="free" k={'d' + d} title={`Clásicos de los ${String(d).slice(2)}`} sub="De dominio público" /></Lazy>)}
      </Sec>

      <Sec id="autores" title="Autores" sub="Toda la obra de cada director y directora, en orden">
        <Lazy><People kind="director" list={dirs} title="Directores y directoras" sub="Entrá y recorré su filmografía completa" /></Lazy>
        <Lazy><People kind="actor" list={ACTORS} title="Actores y actrices" sub="Todas sus películas y series" /></Lazy>
        <SagaChips />
      </Sec>

      <Sec id="series" title="Series" sub="Las mejores, las de culto, en español y anime">
        {rest.filter((r) => r.kind === 'series').map((r) => <Lazy key={r.kind + r.key}><Row {...r} k={r.key} /></Lazy>)}
        {row('populares')}
        {row('anime')}
        {row('short')}
      </Sec>

      <Sec id="filmoteca" title="Filmoteca" sub="Explorá todo el archivo por país, década, género, premio, ánimo…">
        <nav className="cx-grid2" aria-label="Explorar por">
          {[['corriente', 'Corrientes', 'Compass'], ['director', 'Directores', 'Clapperboard'], ['actor', 'Actores', 'Star'], ['genre', 'Géneros', 'Film'], ['country', 'Países', 'Globe'], ['decade', 'Décadas', 'CalendarDays'], ['studio', 'Productoras', 'Building2'], ['award', 'Premios', 'Award'], ['language', 'Idiomas', 'Languages'], ['series', 'Series', 'Tv'], ['anim', 'Dibujos', 'Smile'], ['top', 'Rankings', 'Trophy'], ['saga', 'Sagas', 'Library'], ['mood', 'Ánimo', 'Heart'], ['format', 'Duración', 'Timer'], ['holiday', 'Fiestas', 'Gift'], ['continent', 'Continentes', 'Earth'], ['job', 'Profesiones', 'Briefcase']].map(([k, l, i]) => <a key={k} href={bx(k)}><Ico name={i} size={16} /><span>{l}</span></a>)}
        </nav>
        {rest.filter((r) => r.kind !== 'series').map((r) => <Lazy key={r.kind + r.key}><Row {...r} k={r.key} /></Lazy>)}
      </Sec>
    </>
  );
}

// ——— Corrientes del cine: tarjetas editoriales agrupadas por época ———
let _cx;
export const corrIndex = () => { _cx ||= fetch('seed/corriente/index.json').then((r) => (r.ok ? r.json() : {})).catch(() => ({})); return _cx; };
function Corrientes() {
  return (
    <Chips kind="corriente" list={CORRIENTES} title="Corrientes y movimientos" sub="Cada corriente con sus películas, sus autores y sus actores" />
  );
}
function CorrCard({ c, ix }) {
  const p = ix?.posters || [];
  return (
    <a className="cx-card" href={bx('corriente', c.key)} style={{ '--a': c.c[0], '--b': c.c[1] }}>
      <div className="cx-fan" aria-hidden="true">{p.slice(0, 3).map((u, i) => <img key={u} src={u} alt="" loading="lazy" style={{ '--i': i }} onError={(e) => { e.currentTarget.style.display = 'none'; }} />)}</div>
      <div className="cx-txt">
        <small>{c.years} · {c.place}</small>
        <b>{c.name}</b>
        <p>{c.blurb}</p>
        {ix?.directors?.length ? <em>{ix.directors.slice(0, 3).join(' · ')}</em> : null}
      </div>
    </a>
  );
}

const SECTIONS = [['top', 'Top', 'Trophy'], ['gratis', 'Gratis ya', 'Play'], ['series', 'Series', 'Tv'], ['sagas', 'Sagas y autores', 'Library'], ['dibujos', 'Dibujos', 'Smile'], ['animo', 'Ánimo', 'Heart'], ['temas', 'Temas', 'Globe'], ['explorar', 'Explorar', 'Compass']];
function Sec({ id, title, sub, children }) {
  return (
    <div className="nfx-sec" id={'sec-' + id}>
      <div className="nfx-sech"><h2>{title}</h2>{sub && <p>{sub}</p>}</div>
      {children}
    </div>
  );
}

// Mosaico de colecciones, como la portada de búsqueda de las plataformas
const COLS = [['genre', /^terror|horror/i], ['corriente', /noir|negro/i], ['genre', /ciencia/i], ['studio', /ghibli/i], ['corriente', /nouvelle|nueva ola/i], ['genre', /comedia/i], ['country', /argentina/i], ['genre', /western/i], ['corriente', /expresionismo/i], ['genre', /animaci/i]];
function Colecciones() {
  const l = useMemo(() => COLS.map(([k, re]) => { const c = CATEGORIES.find((x) => x.key === k); const d = c?.list.find((x) => re.test(x.name || x.title || '')); return d && { k, d, icon: c.icon }; }).filter(Boolean), []);
  return <section className="sx-cols" aria-label="Colecciones">{l.map(({ k, d, icon }) => <CatCard key={k + d.key} kind={k} d={d} icon={icon} />)}</section>;
}
function Marcas({ logos }) {
  if (!logos) return null;
  return (
    <section className="nfx-row" style={{ marginTop: 26 }}>
      <div className="nfx-rowh"><div className="grow"><h2 className="h2">Estudios</h2></div><a className="btn sm" href={bx('studio')}>Ver todos <Ico name="ChevronRight" size={16} /></a></div>
      <div className="scroller nfx-studios">{STUDIOS.filter((d) => logos[d.name]).slice(0, 24).map((d) => <StudioCard key={d.key} d={d} logos={logos} />)}</div>
    </section>
  );
}

// Top 10 como en las plataformas: el número grande al lado de la carátula
function TopRow({ k, title, sub }) {
  const d = useAsync(() => loadRoom('top', k).then((l) => l.filter((x) => x.poster).slice(0, 10)), [k]);
  if (!d.loading && !d.data?.length) return null;
  return (
    <section className="nfx-row">
      <div className="nfx-rowh"><div className="grow"><h2 className="h2">{title}</h2>{sub && <p className="muted">{sub}</p>}</div><a className="btn sm" href={bx('top', k)}>Ver las 100 <Ico name="ChevronRight" size={16} /></a></div>
      <div className="scroller nfx-top10">
        {(d.data || Array.from({ length: 6 }, () => null)).map((x, i) => (
          <a key={x?.id || i} className="nfx-topit" href={x ? itemWork(x) : undefined}>
            <span className="nfx-topn" aria-hidden="true">{i + 1}</span>
            {x ? <span className="nfx-topimg"><img src={x.poster} alt={x.title} loading="lazy" />{x.score ? <i className="nfx-score">{x.score}</i> : null}</span> : <span className="nfx-topimg skeleton" />}
          </a>
        ))}
      </div>
    </section>
  );
}

// Novedades: lo más comentado de este año y del anterior
function NewRow() {
  const y = new Date().getFullYear();
  const d = useAsync(() => Promise.all([loadRoom('year', String(y)).catch(() => []), loadRoom('year', String(y - 1)).catch(() => [])]).then(([a, b]) => { const s = new Set(); return [...a, ...b].filter((x) => x.poster && !s.has(x.id) && s.add(x.id)).sort((p, q) => (q.links || q.votes || 0) - (p.links || p.votes || 0)).slice(0, 24); }), []);
  if (!d.loading && !d.data?.length) return null;
  return (
    <section className="nfx-row">
      <div className="nfx-rowh"><div className="grow"><h2 className="h2">Novedades</h2><p className="muted">Lo más nuevo de {y - 1} y {y}</p></div><a className="btn sm" href={bx('year', String(y))}>Ver todo <Ico name="ChevronRight" size={16} /></a></div>
      <Shelf items={d.loading ? null : d.data} />
    </section>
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

// Canales y estudios de dibujos: su logo oficial, como las productoras
let _tl;
const toonLogos = () => { _tl ||= fetch('seed/toon-logos.json').then((r) => (r.ok ? r.json() : {})).catch(() => ({})); return _tl; };
function ToonCard({ d }) {
  const lg = useAsync(toonLogos, []);
  const logo = lg.data?.[d.key];
  return (
    <a className={'nfx-studio nfx-toon' + (logo ? ' logo' : '')} href={bx('anim', d.key)} style={{ '--h': hue(d.name) }} title={d.blurb || d.name}>
      {logo ? <img src={logo} alt={d.name} loading="lazy" crossOrigin={/(upload|thumb)\.wikimedia/.test(logo) ? 'anonymous' : undefined} onLoad={mono} onError={(e) => { e.currentTarget.parentElement.classList.remove('logo'); e.currentTarget.replaceWith(Object.assign(document.createElement('b'), { textContent: d.name })); }} /> : <b>{d.name}</b>}
    </a>
  );
}

const USED = new Map();
function CatCard({ kind, d, icon }) {
  if (kind === 'anim' && String(d.key).startsWith('c-')) return <ToonCard d={d} />;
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
  if (!peek.loading && !pic && (kind === 'job' || kind === 'continent' || kind === 'holiday' || kind === 'corriente')) return null; // sala todavía sin generar: no mostrar vacía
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
  const day = Math.floor((Date.now() - new Date().getTimezoneOffset() * 6e4) / 864e5);
  const kind = ['Película', 'Serie', 'Corto'][day % 3];
  const d = useAsync(async () => {
    const pool = kind === 'Película' ? await loadRoom('top', 'peliculas') : kind === 'Serie' ? await loadRoom('top', 'series') : (await loadRoom('free', 'cortos-autor').catch(() => [])).filter((x) => x.poster);
    const l = pool.filter((x) => x.poster).slice(0, 80);
    return l.length ? l[Math.floor(day / 3) % l.length] : (await loadRoom('award', 'oscar'))[0];
  }, [day]);
  const it = d.data;
  const bg = useMemo(() => it?.posterBig || it?.poster, [it]);
  if (!it) return <div className="nfx-hero skel" />;
  return (
    <section className="nfx-hero">
      <div className="nfx-hero-bg" style={{ backgroundImage: `url("${bg}")` }} />
      <div className="nfx-hero-in">
        <div className="nfx-hero-poster"><Poster item={it} /></div>
        <div className="nfx-hero-txt">
          <span className="nfx-kicker"><Ico name="Sparkles" size={14} /> {kind} del día</span>
          <h1 className="nfx-title">{it.title}</h1>
          <p className="muted">{[it.year, it.type === 'tv' ? 'Serie' : kind === 'Corto' ? 'Cortometraje' : 'Película', it.score ? `Puntuación ${it.score}/100` : null, it.free || it.watch ? 'Se ve aquí mismo' : null].filter(Boolean).join(' · ')}</p>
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
  const onlyPlay = useStore((s) => !!s.settings.onlyPlay);
  const [type, setType] = useState(onlyPlay ? 'play' : 'all'); const [sort, setSort] = useState(kind === 'saga' ? 'saga' : kind === 'top' ? 'rank' : 'crit');
  const d = useAsync(async () => {
    const [a, tv] = await Promise.all([loadRoom(kind, k), roomSeries(kind, k).catch(() => [])]);
    const seen = new Set(); return [...a, ...tv].filter((x) => (x.poster || kind === 'award' || x.wdId || x.tmdbId) && !seen.has(x.id) && seen.add(x.id));
  }, [kind, k]);
  const scs = useAsync(() => Promise.all((d.data || []).map((x) => itemScores(x).then((r) => [x.id, r]))).then(Object.fromEntries), [d.data]);
  const all = useMemo(() => (d.data || []).map((x) => { const r = scs.data?.[x.id]; return r ? { ...x, pts: r.pts, rtOnly: r.rt } : x; }), [d.data, scs.data]);
  const sm = useAsync(sagaMap, []);
  const pl = useAsync(playableIds, []);
  const canPlay = (x) => !!(x.free || x.watch || x.yt || x.iaId || x.src === 'ia' || pl.data?.has(x.id) || (x.wdId && pl.data?.has('wd-' + x.wdId)));
  const nPlay = all.filter(canPlay).length;
  const nEs = all.filter((x) => x.es).length;
  const lib = useStore((s) => s.library);
  const isSeen = (x) => !!(lib[x.id]?.watched?.length || (x.tmdbId && Object.values(lib).some((e) => e.item?.tmdbId === x.tmdbId && e.watched?.length)));
  const nSeen = all.filter(isSeen).length;
  const movies = all.filter((x) => x.type !== 'tv'), series = all.filter((x) => x.type === 'tv');
  let list = type === 'movie' ? movies : type === 'tv' ? series : type === 'play' ? all.filter(canPlay) : type === 'es' ? all.filter((x) => x.es) : type === 'seen' ? all.filter(isSeen) : type === 'unseen' ? all.filter((x) => !isSeen(x)) : all;
  list = sort === 'saga' ? list : [...list].sort(sort === 'rank' ? (a, b) => (a.rank || 999) - (b.rank || 999) : sort === 'new' ? (a, b) => (b.year || 0) - (a.year || 0) : sort === 'old' ? (a, b) => (a.year || 9999) - (b.year || 9999) : sort === 'crit' ? (a, b) => quality(b) - quality(a) : (a, b) => (b.votes || b.links || b.downloads || 0) - (a.votes || a.links || a.downloads || 0));
  if (sort !== 'rank' && sort !== 'saga' && sort !== 'crit') list = groupSagas(list, sm.data);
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
        <div className="grow"><small className="nfx-kicker">{cat?.name || 'Catálogo'}</small><h1 className="nfx-coltitle">{room.title}</h1>{!d.loading && all.length > 0 && <div className="nfx-seen"><span><b>Viste {nSeen} de {all.length}</b>{nSeen === all.length ? ' · ¡completo!' : ''}</span><i><u style={{ width: `${(nSeen / all.length) * 100}%` }} /></i></div>}{!d.loading && <p className="muted">{!movies.length ? `${series.length} series` : !series.length ? `${movies.length} ${movies.length === 1 ? 'película' : 'películas'}` : `${movies.length} películas · ${series.length} series`}</p>}</div>
      </div>
      {kind === 'corriente' && <CorrHead k={k} />}
      <div className="nfx-filters">
        <label className="nfx-sort"><Ico name="Film" size={15} /><select value={type} onChange={(e) => setType(e.target.value)} aria-label="Mostrar">{[['all', 'Todo'], ['movie', 'Películas'], ['tv', 'Series'], ['play', `▶ Se ven acá (${nPlay})`], ['es', `En español (${nEs})`], ['seen', `Vistas (${nSeen})`], ['unseen', 'Sin ver']].filter(([t]) => t === 'all' || (t === 'play' ? nPlay > 0 : t === 'es' ? nEs > 0 : (t === 'movie' ? movies.length && series.length : t === 'tv' ? series.length && movies.length : t === 'seen' ? nSeen > 0 : nSeen > 0))).map(([t, l]) => <option key={t} value={t}>{t === 'all' ? 'Mostrar todo' : l.replace('▶ ', '')}</option>)}</select><Ico name="ChevronDown" size={15} /></label>
        <label className="nfx-sort"><Ico name="SlidersHorizontal" size={15} /><select value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Ordenar">{kind === 'top' && <option value="rank">Ranking</option>}{kind === 'saga' && <option value="saga">Orden de la saga</option>}<option value="crit">Mejor puntaje</option><option value="pop">Populares</option><option value="new">Más nuevas</option><option value="old">Más antiguas</option></select><Ico name="ChevronDown" size={15} /></label>
      </div>
      {d.loading ? <div className="grid-posters">{Array.from({ length: 12 }, (_, i) => <div key={i} className="skeleton" style={{ aspectRatio: '2/3' }} />)}</div>
        : list.length && (kind === 'award' || kind === 'anim') && (sort === 'new' || sort === 'old') ? byDecade(list).map(([dec, l]) => <section key={dec} className="nfx-dec"><h2 className="nfx-dech">{dec ? `Años ${dec}` : 'Sin fecha'}<small>{l.length}</small></h2><div className="grid-posters">{l.map((w) => <Tape key={w.id} item={w} />)}</div></section>)
        : list.length && (kind === 'top' || (kind === 'saga' && sort === 'saga')) ? <div className="grid-posters nfx-ranked">{list.map((w, i) => <div key={w.id} className="nfx-rk"><span className="nfx-rkn">{kind === 'saga' ? i + 1 : w.rank}</span><Tape item={w} />{w.score ? <span className="nfx-rks">{w.metacritic != null ? `Metacritic ${w.metacritic}` : ''}{w.metacritic != null && w.rotten != null ? ' · ' : ''}{w.rotten != null ? `RT ${w.rotten}%` : ''}{w.rating ? `Nota ${w.rating}/10` : ''}</span> : null}</div>)}</div>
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


// Interruptor: ver solo lo que se reproduce completo dentro de la app
function PlayToggle() {
  const on = useStore((s) => !!s.settings.onlyPlay);
  return (
    <button className={'play-toggle' + (on ? ' on' : '')} onClick={() => setSetting('onlyPlay', !on)} aria-pressed={on}>
      <span className="pt-sw"><i /></span>
      <span className="pt-txt"><b>Se ve acá</b><small>{on ? 'Mostrando solo películas, series y cortos completos dentro de la app' : 'Activalo para ver solo lo que se reproduce en la app'}</small></span>
    </button>
  );
}
// Buscar cuando está activado: solo filas que se ven completas en la app
function PlayDiscover() {
  return (
    <>
      <Lazy><Row kind="free" k="youtube" title="Para ver ya" sub="Canales oficiales, NFB, Vimeo y archivos de cine: completas y en buena calidad" /></Lazy>
      <Lazy><Row kind="free" k="espanol" title="En español" sub="Habladas en español o con subtítulos en español" /></Lazy>
      <Lazy><Row kind="free" k="cortos-autor" title="Cortos de autor" sub="Animación y cortometrajes premiados" /></Lazy>
      <Lazy><Row kind="free" k="mudo-comedia" title="Genios del cine mudo" sub="Chaplin, Keaton, Lloyd, Laurel y Hardy: se entienden sin idioma" /></Lazy>
      <Lazy><Row kind="free" k="cortos" title="Dibujos animados clásicos" sub="Cortos de dominio público" /></Lazy>
      {[1930, 1940, 1950, 1960].map((d) => <Lazy key={d}><Row kind="free" k={'d' + d} title={`Clásicos de los ${String(d).slice(2)}`} sub="Completos, de dominio público" /></Lazy>)}
      <Lazy><Row kind="free" k="feature_films" title="Más clásicos con subtítulos" sub="Con subtítulos en español" /></Lazy>
      <Lazy><Row kind="free" k="ia" title="Hecho con IA" sub="Cortos premiados en festivales de IA" /></Lazy>
      <section className="nfx-row"><p className="muted" style={{ fontSize: 13 }}>¿Tenés tus propias películas? En Ajustes podés abrir tus archivos o tu Jellyfin y también se ven acá.</p></section>
    </>
  );
}

// Sagas: cada una con sus películas en orden
function SagaChips() {
  const l = useAsync(loadSagas, []);
  if (!l.data?.length) return null;
  return <Chips kind="saga" list={l.data.slice(0, 24)} title="Sagas" sub="Todas las películas de cada saga, en orden: 1, 2, 3…" />;
}

// Encabezado de una corriente: época, país, qué fue, sus autores y sus actores
function CorrHead({ k }) {
  const c = CORRIENTES.find((x) => x.key === k);
  const ix = useAsync(corrIndex, []);
  const d = ix.data?.[k];
  if (!c) return null;
  const ppl = [...(d?.directors || []).slice(0, 6).map((n) => ['director', n]), ...(d?.actors || []).slice(0, 4).map((n) => ['actor', n])];
  return (
    <section className="cx-intro" style={{ '--a': c.c[0], '--b': c.c[1] }}>
      <p className="cx-blurb"><span>{c.years} · {c.place}</span> {c.blurb}</p>
      {ppl.length > 0 && <div className="cx-ppl">{ppl.map(([kd, n]) => <a key={kd + n} className={kd} href={bx(kd, n)}><Ico name={kd === 'director' ? 'Clapperboard' : 'Star'} size={13} />{n}</a>)}</div>}
    </section>
  );
}

// «Nuvel bag» encuentra «Nouvelle Vague»: comparar por cómo suena
function snd(t) {
  return String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ou/g, 'u').replace(/[vw]/g, 'b').replace(/gu(?=[ei])/g, 'g').replace(/qu/g, 'k').replace(/c(?=[aou])/g, 'k').replace(/z/g, 's').replace(/h/g, '').replace(/(.)\1+/g, '$1').replace(/e\b/g, '').replace(/[^a-z ]/g, '').replace(/\s+/g, ' ').trim();
}

// Puntaje para ordenar: nota de la crítica (0–100) o la del público (0–10); si no hay, cuenta la fama
function quality(x) {
  const fame = Math.log10(1 + (x.votes || (x.links || 0) * 40 || x.downloads || 0)) / 10; // desempate
  if (x.pts != null) return 2000 + x.pts * 100 + fame;   // con puntos: de mayor a menor
  if (x.rtOnly != null) return 1000 + x.rtOnly + fame;   // solo Rotten Tomatoes: después
  return fame;                                           // sin nota: al final, las más conocidas primero
}
