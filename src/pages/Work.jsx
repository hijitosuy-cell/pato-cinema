import { findDownload } from '../lib/offline.js';
import { jfConfigured } from '../lib/jellyfin.js';
import { Ico } from '../components/icons.jsx';
import React, { useEffect, useMemo, useState, lazy, Suspense } from 'react';
import { createPortal } from 'react-dom';
import { videosForWork, onVideoteca } from '../lib/videoteca.js';
const VtPlayer = lazy(() => import('./Videoteca.jsx').then((m) => ({ default: m.VtPlayer })));
import { getWork, wdExtras, freeMatches, seasonEpisodes, seasonsFor, saga, hasTmdb, providersFor, spanishIndex, wikiTitles, deepLinks, abrirPluto } from '../lib/catalog.js';
import { fallbackOverview, englishReviews } from '../lib/tmdb.js';
import { toSpanish } from '../lib/subs.js';
import { wikiPlot } from '../lib/wikidata.js';
import { triviaFor, wdFacts, episodeArticle, wikiTrivia } from '../lib/trivia.js';
import { useStore, toggleMyShelf, toggleWatchlist, markWatched, rate, saveReview, addSource, removeSource, toggleInList, createList } from '../lib/store.js';
import { LegalLinks, Icon, Poster, PersonCard, Score, Stars, Loader, AllScores, useAsync, Row, Modal, toast, fmtMoney, fmtRuntime, Lazy } from '../components/ui.jsx';
import { back, playPath, workPath, go, replace } from '../lib/router.js';
import { roomPath, COUNTRIES, LANGUAGES, GENRES as G2 } from '../data/rooms.js';
import { saga as sagaOf } from '../lib/catalog.js';
import { PLATFORMS, platformFor } from '../lib/platforms.js';

export default function Work({ id }) {
  const { data: w, loading, error } = useAsync(() => getWork(id), [id]);
  // Si viene de Wikidata y hay TMDB con id, saltar a la ficha TMDB (más rica)
  useEffect(() => { if (w && w.src === 'wd' && w.tmdbId && hasTmdb()) replace(workPath(`tm-${w.type}-${w.tmdbId}`)); }, [w]);
  if (loading) return <div style={{ display: 'grid', placeItems: 'center', minHeight: '70vh' }}><Loader text="Sacando la cinta de la estantería…" /></div>;
  if (error || !w) return <div className="empty"><div className="big"><Ico name="Video" size={48} /></div><h2 className="h2">No pude abrir esta ficha</h2><p>{String(error?.message || '')}</p><button className="btn" onClick={() => back()}>Volver</button></div>;
  return <WorkView w={w} key={id} />;
}

function WorkView({ w }) {
  const entry = useStore((s) => s.library[w.id]) || {};
  const sources = useStore((s) => s.sources[w.id]) || [];
  const myPlatforms = useStore((s) => s.settings.platforms);
  const lists = useStore((s) => s.lists);
  const [tab, setTab] = useState(() => { const t = sessionStorage.getItem('pc:tab'); sessionStorage.removeItem('pc:tab'); return t || 'info'; });
  const [trailer, setTrailer] = useState(null);
  const [showSrc, setShowSrc] = useState(false);
  const [showLists, setShowLists] = useState(false);
  const extras = useAsync(() => (w.src === 'tmdb' || w.src === 'tvm' || (w.src !== 'wd' && w.imdbId) ? wdExtras(w) : Promise.resolve(w.src === 'wd' ? w : null)), [w.id]);
  const free = useAsync(() => (w.free ? Promise.resolve([]) : freeMatches(w)), [w.id]);
  const enOverview = useAsync(() => (w.src === 'tmdb' && !w.overview ? fallbackOverview(w.type, w.tmdbId) : Promise.resolve(null)), [w.id]);
  const x = extras.data || {};
  const rawOverview = w.overview || enOverview.data || x.overview || '';
  const isEn = w.overviewLang === 'en' || w.src === 'tvm' && w.overviewLang !== 'es' || (w.src === 'tmdb' && !w.overview && !!enOverview.data) || w.src === 'ia' || (!w.overview && x.overviewLang === 'en');
  const esOverview = useAsync(() => (isEn && rawOverview ? toSpanish(rawOverview.slice(0, 1500)) : Promise.resolve(null)), [w.id, rawOverview]);
  const overview = esOverview.data || rawOverview;
  // la historia de verdad: el argumento de Wikipedia (en español; si no hay, el inglés traducido)
  const plot = useAsync(async () => {
    const t = await wikiTitles(w, x).catch(() => ({}));
    const es = await wikiPlot('es', t.esWiki).catch(() => null); if (es) return es;
    const en = await wikiPlot('en', t.enWiki).catch(() => null); if (!en) return null;
    return (await toSpanish(en.slice(0, 2000))) || null;
  }, [w.id, x.wdId]);
  const [plotOpen, setPlotOpen] = useState(false);
  const awards = x.awards || []; const noms = x.nominations || [];
  const prog = entry.progress?.d ? entry.progress.t / entry.progress.d : 0;
  // la copia libre solo cuenta si se ve en español (hablada en español o con subtítulos en español)
  const esOk = useAsync(() => (w.free && w.iaId && w.lang !== 'es' ? spanishIndex().then((s) => s.has(w.iaId)) : Promise.resolve(true)), [w.id]);
  const enTv = useAsync(() => (w.type === 'tv' || w.free || w.watch ? Promise.resolve(null) : import('../lib/tvcine.js').then((m) => m.tvParaObra(w))), [w.id]);
  const canPlay = (w.free && esOk.data) || sources.length > 0 || !!enTv.data || !!w.watch?.length;
  // tu copia: lo que subiste a Mi videoteca asociado a esta obra
  const [mine, setMine] = useState([]); const [vtPlay, setVtPlay] = useState(null);
  useEffect(() => { const f = () => videosForWork({ id: w.id, wdId: w.wdId || x.wdId }).then(setMine).catch(() => {}); f(); return onVideoteca(f); }, [w.id, x.wdId]);
  const mineNext = mine.find((v) => !(v.prog && v.prog.d && v.prog.t > v.prog.d - 60)) || mine[0];
  // en series manda quien la creó; la dirección de capítulos va aparte (p. ej. Merlina: creada por Gough y Millar, dirigida por Tim Burton)
  const pick = (k) => (w[k]?.length ? w[k] : x[k] || []);
  const creators = w.type === 'tv' ? pick('creators') : [];
  const directors = pick('directors');
  const director = directors[0];

  const facts = [
    ['Año', w.year], ['Duración', fmtRuntime(w.runtime)], ['Clasificación', w.certification], ['Estado', w.status && w.type === 'tv' ? ({ Running: 'En emisión', Ended: 'Finalizada', 'To Be Determined': 'Sin confirmar', 'In Development': 'En desarrollo', 'Returning Series': 'Renovada', Canceled: 'Cancelada' }[w.status] || w.status) : null],
    ['Temporadas', w.numSeasons || x.seasons], ['Episodios', w.numEpisodes || x.episodes], ['Idioma original', langName(w.lang) || (w.languages || x.languages || [])[0]],
    ['Países', (w.countries?.length ? w.countries : x.countries || []).slice(0, 3).join(', ')], ['Presupuesto', fmtMoney(w.budget || x.budget)], ['Recaudación', fmtMoney(w.boxOffice || x.boxOffice)],
    ['Saga', w.collection], ['Título original', w.originalTitle !== w.title ? w.originalTitle : null],
  ].filter(([, v]) => v);

  const trivia = useMemo(() => buildTrivia(w, x), [w, x]);

  return (
    <div className="fade-in">
      <div className="work-hero">
        <WorkBg w={w} x={x} />
        <button className="btn icon glass work-back" onClick={() => back()} aria-label="Volver"><Icon.back /></button>
        <div className="work-grid">
          <div className="posterbox"><Poster item={w} big /></div>
          <div>
            <div className="work-chips">
              <span className="chip">{w.type === 'tv' ? 'Serie' : 'Película'}</span>
              {w.free && <span className="chip" style={{ background: 'rgba(52,211,153,.2)' }}><Ico name="Film" size={20} className="inl" /> Dominio público</span>}
              {awards.length > 0 && <span className="chip" style={{ background: 'rgba(255,182,39,.18)' }}><Ico name="Trophy" size={20} className="inl" /> {awards.length} premio{awards.length > 1 ? 's' : ''}</span>}
              {(w.genres || x.genres || []).filter((g) => G2.some((z) => z.name.toLowerCase() === g.toLowerCase()) || g.length <= 14).slice(0, 3).map((g) => { const gg = G2.find((z) => z.name.toLowerCase() === g.toLowerCase()); return gg ? <a key={g} className="chip" href={roomPath('genre', gg.key)}>{g}</a> : <EsChip key={g} text={g} />; })}
            </div>
            <h1 className="h1" style={{ fontSize: 'clamp(40px, 5.5vw, 74px)' }}>{w.title}</h1>
            {w.tagline && <div className="muted" style={{ fontStyle: 'italic', fontSize: 17, marginTop: 4 }}>“{w.tagline}”</div>}
            <div className="row muted" style={{ margin: '10px 0 16px', fontSize: 15 }}>
              {w.year && <span>{w.year}</span>}{w.runtime && <span>· {fmtRuntime(w.runtime)}</span>}
              {creators.length > 0 && <span>· creada por {creators.slice(0, 2).map((p, i) => <React.Fragment key={p.id}>{i ? ' y ' : ''}<a className="link" href={`#/persona/${encodeURIComponent(p.id)}`}>{p.name}</a></React.Fragment>)}</span>}
              {director && <span>· {w.type === 'tv' ? 'dirigida por' : 'de'} {directors.slice(0, w.type === 'tv' ? 2 : 1).map((p, i) => <React.Fragment key={p.id}>{i ? ' y ' : ''}<a className="link" href={p.id ? `#/persona/${encodeURIComponent(p.id)}` : '#'}>{p.name}</a></React.Fragment>)}</span>}
            </div>
            <div className="work-scores">
              <AllScores item={{ ...w, wdId: w.wdId || x.wdId }} votes={w.voteCount} />
              <div className="ws-mine"><small>TU NOTA</small><Stars value={entry.rating || 0} onChange={(v) => { rate(w, v); toast(v ? `Calificada con ${v / 2} ★` : 'Nota quitada', 'Star'); }} /></div>
            </div>
            <div className="work-actions">
              {mine.length > 0 && <button className="btn primary wa-play wa-mine" onClick={() => setVtPlay(mineNext)}><Ico name="Disc3" size={18} /> {mineNext.prog?.t > 30 ? 'Seguir viendo tu copia' : 'Ver tu copia'}{mineNext.season != null ? ` · T${mineNext.season} E${mineNext.episode}` : ''}</button>}
              {vtPlay && createPortal(<Suspense fallback={null}><VtPlayer start={vtPlay} queue={mine} onClose={() => setVtPlay(null)} /></Suspense>, document.body)}
              {mine.length > 0 ? null : w.type === 'tv'
                ? <a className="btn primary wa-play" href={playPath(w.id, `?s=${entry.progress?.s || 1}&e=${entry.progress?.e || 1}`)}><Icon.play /> {entry.progress?.s ? `Continuar T${entry.progress.s} · E${entry.progress.e}` : 'Ver T1 · E1'}</a>
                : (canPlay || free.data?.length || (prog > 0.02 && prog < 0.95)
                  ? <a className="btn primary wa-play" href={playPath(w.id)}><Icon.play /> {prog > 0.02 && prog < 0.95 ? 'Continuar' : 'Reproducir'}</a>
                  // sin copia para verla acá: no se promete reproducir, se muestra dónde verla
                  : <a className="btn wa-play wa-where" href={playPath(w.id)}><Ico name="MapPin" size={18} /> Dónde verla</a>)}
              <div className="wa-grid">
                <button className={'wa' + (entry.review?.text ? ' on' : '')} onClick={() => { setTab('reviews'); setTimeout(() => { document.querySelector('.my-review')?.scrollIntoView({ behavior: 'smooth', block: 'center' }); document.querySelector('.my-review textarea')?.focus(); }, 150); }}><Ico name="PenLine" size={19} /><span>Opinar</span></button>
                <button className={'wa' + (entry.watchlist ? ' on' : '')} onClick={() => { toggleWatchlist(w); toast(entry.watchlist ? 'Quitada de pendientes' : 'Añadida a pendientes', 'Ticket'); }}><Ico name={entry.watchlist ? 'Check' : 'Plus'} size={19} /><span>Pendiente</span></button>
                <button className={'wa' + (entry.watched?.length ? ' on' : '')} onClick={() => { markWatched(w, !entry.watched?.length); toast(entry.watched?.length ? 'Marcada como no vista' : '¡Vista! Anotada en tu diario', 'CheckCircle2'); }}><Ico name="Eye" size={19} /><span>{entry.watched?.length > 1 ? `Vista ×${entry.watched.length}` : 'Vista'}</span></button>
                <button className={'wa' + (entry.shelf ? ' on' : '')} onClick={() => { toggleMyShelf(w); toast(entry.shelf ? 'Sacada de tu sala' : 'Puesta en tu sala «Mi videoteca»', 'Disc3'); }} title="Ponela en tu propia sala del videoclub"><Ico name={entry.shelf ? 'Check' : 'Disc3'} size={19} /><span>Mi sala</span></button>
                <button className="wa" onClick={() => setShowLists(true)}><Ico name="ListChecks" size={19} /><span>Listas</span></button>
                <DvdButton w={w} />
                {(w.videos?.length > 0 || x.videos?.length > 0) && <button className="wa" onClick={() => setTrailer((w.videos?.length ? w.videos : x.videos)[0])}><Ico name="Film" size={19} /><span>Tráiler</span></button>}
                {w.type !== 'tv' && (findDownload(w.id) ? <a className="wa on" href={playPath(w.id)} title="Se ve sin internet"><Ico name="CheckCircle2" size={19} /><span>En casa</span></a>
                  : (canPlay || free.data?.length > 0 || jfConfigured()) && <a className="wa" href={playPath(w.id, '?llevar=1')} title="Guárdala en este dispositivo para verla sin internet"><Ico name="HardDriveDownload" size={19} /><span>Llevar</span></a>)}
              </div>
            </div>
            <MyPlatforms w={w} mine={myPlatforms} />
            {prog > 0.02 && prog < 0.95 && <div style={{ maxWidth: 420, marginTop: 12 }}><div className="bar"><i style={{ width: `${prog * 100}%` }} /></div><div className="faint" style={{ fontSize: 12, marginTop: 4 }}>Te quedaste en el {Math.round(prog * 100)}%</div></div>}
          </div>
        </div>
      </div>

      <div className="tabs glass" style={{ margin: '24px 0 20px' }}>
        {[['info', 'Ficha'], ['cast', 'Reparto y equipo'], w.type === 'tv' ? ['eps', 'Temporadas y capítulos'] : null, ['watch', 'Dónde verla'], ['trivia', 'Curiosidades'], ['reviews', 'Opiniones'], ['awards', 'Premios y datos']].filter(Boolean).map(([k, l]) => <button key={k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{l}</button>)}
      </div>

      {tab === 'info' && (
        <div className="two-col fade-in">
          <div className="stack">
            <div className="glass panel">
              <h3 className="h2" style={{ fontSize: 26 }}>Sinopsis</h3>
              {plot.data ? <><h4 className="plot-h">De qué se trata</h4><p className={'plot-txt' + (plotOpen ? ' open' : '')}>{plot.data}</p>{plot.data.length > 420 && <button className="link" onClick={() => setPlotOpen(!plotOpen)}>{plotOpen ? 'Mostrar menos' : 'Leer la historia completa'}</button>}{overview && <><h4 className="plot-h">Sobre la obra</h4><p style={{ fontSize: 15, color: 'rgba(245,243,255,.75)', whiteSpace: 'pre-line' }}>{overview}</p></>}</> : <p style={{ fontSize: 16, color: 'rgba(245,243,255,.88)', whiteSpace: 'pre-line' }}>{overview || (plot.loading ? 'Buscando la sinopsis…' : 'Sin sinopsis disponible todavía.')}</p>}
              {esOverview.data ? <div className="faint" style={{ fontSize: 12 }}>Sinopsis traducida al español automáticamente.</div> : isEn && rawOverview && !esOverview.loading ? <div className="faint" style={{ fontSize: 12 }}>Sinopsis original en inglés (este navegador no la puede traducir).</div> : null}
              {x.wikiUrl && <a className="link" href={x.wikiUrl} target="_blank" rel="noreferrer">Leer más en Wikipedia ↗</a>}
            </div>
            {w.cast?.length > 0 && <div className="glass panel"><div className="between"><h3 className="h2" style={{ fontSize: 26 }}>Reparto principal</h3><button className="btn sm" onClick={() => setTab('cast')}>Ver todo</button></div><div className="people" style={{ marginTop: 14 }}>{w.cast.slice(0, 12).map((p) => <PersonCard key={p.id + p.role} p={p} />)}</div></div>}
            {trivia.length > 0 && <div className="glass panel"><h3 className="h2" style={{ fontSize: 26 }}>Datos curiosos</h3><ul style={{ margin: '10px 0 0', paddingLeft: 20, display: 'grid', gap: 8 }}>{trivia.slice(0, 8).map((t, i) => <li key={i}>{t}</li>)}</ul></div>}
          </div>
          <div className="stack">
            <div className="facts">{facts.map(([k, v]) => <div key={k} className="fact glass"><div className="k">{k}</div><div className="v">{v}</div></div>)}</div>
            <RoomLinks w={w} x={x} />
            {w.keywords?.length > 0 && <div className="glass panel"><div className="faint" style={{ fontSize: 12, fontWeight: 700, letterSpacing: 1.2, marginBottom: 8 }}>PALABRAS CLAVE</div><div className="row" style={{ gap: 6 }}>{w.keywords.slice(0, 18).map((k) => <span key={k} className="chip" style={{ fontSize: 12 }}>{k}</span>)}</div></div>}
            {free.data?.length > 0 && <FreeBox list={free.data} w={w} />}
          </div>
        </div>
      )}

      {tab === 'cast' && <CastTab w={w} x={x} />}
      {tab === 'eps' && <Episodes w={w} />}
      {tab === 'watch' && <div className="glass panel stack" style={{ marginBottom: 14 }}><h3 className="h2" style={{ fontSize: 24 }}>Verla doblada al español, gratis y legal</h3><p className="muted" style={{ margin: 0, fontSize: 14 }}>Busca esta obra en servicios oficiales: JustWatch te dice si está gratis (Tubi, Pluto TV, Plex, RTVE Play…) o en tus plataformas en tu país.</p><LegalLinks work={w} /></div>}
      {tab === 'watch' && <WatchTab w={w} sources={sources} myPlatforms={myPlatforms} free={free.data} onAdd={() => setShowSrc(true)} />}
      {tab === 'trivia' && <Trivia w={w} x={x} />}
      {tab === 'reviews' && <Reviews w={w} entry={entry} />}
      {tab === 'awards' && <AwardsTab awards={awards} noms={noms} trivia={trivia} loading={extras.loading} />}

      {w.backdrops?.length > 1 && tab === 'info' && (
        <section className="section"><h2 className="h2" style={{ marginBottom: 14 }}>Fotogramas</h2>
          <div className="scroller" style={{ '--col': 'min(420px, 80vw)' }}>{w.backdrops.map((b) => <img key={b} src={b} loading="lazy" style={{ borderRadius: 16, aspectRatio: '16/9', objectFit: 'cover', width: '100%' }} alt="" />)}</div>
        </section>
      )}
      {tab === 'info' && <Lazy><Gallery w={w} x={x} /></Lazy>}
      <Saga w={w} />
      <Row title="Si te gustó esta…" items={w.recommendations?.length ? w.recommendations : w.similar} />
      {director && <Lazy><DirectorMore director={director} current={w.id} /></Lazy>}

      {trailer && <Modal onClose={() => setTrailer(null)} className="trailer-modal"><iframe src={`https://www.youtube-nocookie.com/embed/${trailer.key}?autoplay=1&rel=0`} allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen title="Tráiler" /></Modal>}
      {showSrc && <SourceModal w={w} free={free.data} sources={sources} onClose={() => setShowSrc(false)} />}
      {showLists && (
        <Modal onClose={() => setShowLists(false)}>
          <h3 className="h2">Añadir a una lista</h3>
          <div className="stack" style={{ marginTop: 14, gap: 8 }}>
            {lists.map((l) => <button key={l.id} className={'btn' + (l.items.includes(w.id) ? ' on' : '')} style={{ justifyContent: 'space-between' }} onClick={() => toggleInList(l.id, w)}>{l.name}<span>{l.items.includes(w.id) ? '✓' : '+'}</span></button>)}
            <form className="row" onSubmit={(e) => { e.preventDefault(); const n = e.target.n.value.trim(); if (n) { const lid = createList(n); toggleInList(lid, w); e.target.reset(); } }}>
              <input name="n" className="input grow" placeholder="Nueva lista (ej. Maratón de Halloween)" /><button className="btn primary">Crear</button>
            </form>
          </div>
        </Modal>
      )}
    </div>
  );
}

/** Tus plataformas en la cabecera: si TMDB dice que está, se marca; si no, acceso directo para buscarla */
function MyPlatforms({ w, mine }) {
  const pv = useAsync(() => providersFor(w), [w.id]); const p = pv.data;
  const dl = useAsync(() => deepLinks(w), [w.id]);
  // directo a la película o serie; si no, la página de TMDB con los enlaces; si no, la búsqueda
  const linkFor = (pl) => dl.data?.[pl.key] || (p?.link && avail.some((o) => o.pl.key === pl.key) ? p.link : pl.search(w.originalTitle || w.title)); const all = p ? [...(p.flatrate || []), ...(p.free || []), ...(p.ads || [])] : [];
  const avail = all.map((x) => ({ x, pl: platformFor(x.provider_name) })).filter((o) => o.pl);
  const minePl = mine.map((k) => PLATFORMS.find((x) => x.key === k)).filter(Boolean);
  const plutoPl = PLATFORMS.find((x) => x.key === 'pluto'); const conPluto = dl.data?.pluto ? [{ pl: plutoPl, on: true }] : [];
  const shown = [...conPluto, ...(avail.length ? avail.map((o) => ({ pl: o.pl, logo: `https://image.tmdb.org/t/p/w92${o.x.logo_path}`, on: true })) : minePl.map((pl) => ({ pl, on: false })))];
  if (!shown.length) return null;
  const uniq = [...new Map(shown.map((o) => [o.pl.key, o])).values()];
  return (
    <div className="plat-row">
      <span className="plat-k">{avail.length || conPluto.length ? 'Disponible en' : 'Buscar en tus plataformas'}</span>
      {uniq.map(({ pl, logo, on }) => (
        <a key={pl.key} className={'plat-pill' + (on && mine.includes(pl.key) ? ' mine' : '')} href={linkFor(pl)} target="_blank" rel="noreferrer" onClick={pl.key === 'pluto' && dl.data?.pluto ? (e) => abrirPluto(e, dl.data.pluto) : undefined} style={{ '--pc': pl.color }}>
          {logo ? <img src={logo} alt="" /> : <span className="plat-dot">{pl.name[0]}</span>}<span>{pl.name}</span><Ico name="ChevronRight" size={16} />
        </a>
      ))}
    </div>
  );
}

const langName = (code) => code ? (LANGUAGES.find((l) => l.key === code)?.name || new Intl.DisplayNames(['es'], { type: 'language' }).of(code)) : null;

function RoomLinks({ w, x }) {
  const links = [];
  (w.directors || []).slice(0, 2).forEach((d) => links.push([`Sala ${d.name}`, roomPath('director', d.name)]));
  if (w.year) { const d = Math.floor(w.year / 10) * 10; links.push([`Años ${d >= 2000 ? d : String(d).slice(2)}`, roomPath('decade', String(Math.max(1890, d)))]); }
  const cNames = w.countries?.length ? w.countries : x.countries || [];
  cNames.forEach((c) => { const cc = COUNTRIES.find((z) => z.name === c || z.wd === c || (c === 'United States of America' && z.key === 'US') || (c === 'Estados Unidos de América' && z.key === 'US')); if (cc) links.push([`${cc.name}`, roomPath('country', cc.key)]); });
  if (w.lang && LANGUAGES.find((l) => l.key === w.lang)) links.push([`En ${langName(w.lang).toLowerCase()}`, roomPath('language', w.lang)]);
  (w.companies || x.companies || []).slice(0, 3).forEach((c) => links.push([`${c.name}`, roomPath('studio', c.name)]));
  (w.cast || []).slice(0, 2).forEach((c) => links.push([`${c.name}`, roomPath('actor', c.name)]));
  if (!links.length) return null;
  return <div className="glass panel"><div className="faint" style={{ fontSize: 12, fontWeight: 700, letterSpacing: 1.2, marginBottom: 10 }}>VISITA SUS SALAS</div><div className="row" style={{ gap: 8 }}>{[...new Map(links.map((l) => [l[1], l])).values()].map(([l, h]) => <a key={h} className="chip" href={h}>{l}</a>)}</div></div>;
}

function CastTab({ w, x }) {
  const m = (k) => { const a = w[k] || [], b = x?.[k] || []; const seen = new Set(a.map((p) => String(p.name).toLowerCase())); return [...a, ...b.filter((p) => !seen.has(String(p.name).toLowerCase()))]; };
  const groups = [['Creación', w.type === 'tv' ? m('creators') : []], ['Dirección', m('directors')], ['Guion', m('writers')], ['Producción', m('producers')], ['Música', m('composers')], ['Fotografía', m('dops')], ['Montaje', m('editors')],
    ['Diseño de producción', m('design')], ['Dirección de arte', m('artDir')], ['Vestuario', m('costume')], ['Maquillaje', m('makeup')], ['Coreografía', m('choreo')], ['Narración', m('narrators')], ['Voces', m('voices')]].filter(([, l]) => l?.length);
  return (
    <div className="stack fade-in">
      {w.cast?.length > 0 && <div className="glass panel"><h3 className="h2" style={{ fontSize: 26, marginBottom: 14 }}>Reparto</h3><div className="grid-posters" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(110px, 1fr))' }}>{w.cast.map((p) => <PersonCard key={p.id + p.role} p={p} />)}</div></div>}
      {groups.map(([t, l]) => <div key={t} className="glass panel"><h3 className="h2" style={{ fontSize: 24, marginBottom: 14 }}>{t}</h3><div className="people">{l.map((p) => <PersonCard key={p.id + t} p={{ ...p, role: p.role && p.role !== t ? p.role : null }} />)}</div></div>)}
      {(w.companies?.length || x.companies?.length) ? <div className="glass panel"><h3 className="h2" style={{ fontSize: 24, marginBottom: 14 }}>Productoras</h3><div className="row">{(w.companies || x.companies).map((c) => <a key={c.name} className="glass" href={roomPath('studio', c.name)} style={{ padding: '10px 14px', borderRadius: 16, display: 'flex', alignItems: 'center', gap: 10 }}>{c.logo && <img src={c.logo} alt="" style={{ height: 22, filter: 'brightness(0) invert(1)', opacity: 0.85 }} />}<b>{c.name}</b></a>)}</div></div> : null}
    </div>
  );
}

function Episodes({ w }) {
  const seasons = useAsync(() => seasonsFor(w), [w.id]);
  const lib = useStore((s) => s.library);
  const last = lib[w.id]?.progress?.s ? lib[w.id].progress : null;
  const [n, setN] = useState(null);
  const sn = n ?? last?.s ?? seasons.data?.[0]?.n ?? 1;
  const eps = useAsync(() => (seasons.data?.length ? seasonEpisodes(w, sn) : Promise.resolve([])), [w.id, sn, seasons.data?.length]);
  if (seasons.loading) return <Loader text="Buscando las temporadas…" />;
  if (!seasons.data?.length) return <div className="empty"><div className="big"><Ico name="Tv" size={44} /></div><p>No encontré la lista de capítulos de esta serie.</p></div>;
  const seen = (e) => lib[`${w.id}-s${sn}e${e.n}`]?.watched?.length;
  const prog = (e) => { const p = lib[`${w.id}-s${sn}e${e.n}`]?.progress; return p?.d ? p.t / p.d : 0; };
  return (
    <div className="fade-in">
      <div className="season-bar">
        <select className="input season-select" value={sn} onChange={(e) => setN(+e.target.value)} aria-label="Temporada">
          {seasons.data.map((s) => <option key={s.n} value={s.n}>{s.name}{s.episodes ? ` · ${s.episodes} capítulos` : ''}</option>)}
        </select>
        {last && <a className="btn primary" href={playPath(w.id, `?s=${last.s}&e=${last.e}`)}><Ico name="Play" /> Continuar T{last.s} · E{last.e}</a>}
        {!last && eps.data?.[0] && <a className="btn primary" href={playPath(w.id, `?s=${sn}&e=${eps.data[0].n}`)}><Ico name="Play" /> Empezar temporada</a>}
      </div>
      {eps.loading ? <Loader /> : (
        <div className="ep-list">
          {(eps.data || []).map((e) => {
            const eid = `${w.id}-s${sn}e${e.n}`; const p = prog(e);
            return (
              <div key={e.n} className={'ep2' + (seen(e) ? ' seen' : '')}>
                <a className="ep2-thumb" href={playPath(w.id, `?s=${sn}&e=${e.n}`)} aria-label={`Ver capítulo ${e.n}`}>
                  {e.still ? <img src={e.still} alt="" loading="lazy" /> : <div className="noimg"><Ico name="Film" size={26} /></div>}
                  <span className="ep2-play"><Ico name="Play" size={20} /></span>
                  {p > 0.02 && <span className="ep2-bar"><i style={{ width: `${p * 100}%` }} /></span>}
                </a>
                <div className="ep2-body">
                  <div className="ep2-head"><b>{e.n}. {e.title}</b><span>{e.runtime ? `${e.runtime} min` : ''}</span></div>
                  {e.overview && <EsText text={e.overview} />}
                  <div className="ep2-meta">{[e.date && new Date(e.date + 'T12:00').toLocaleDateString('es'), e.rating ? `${Number(e.rating).toFixed(1)}/10` : null].filter(Boolean).join(' · ')}
                    <button className={'ep2-check' + (seen(e) ? ' on' : '')} onClick={() => markWatched({ id: eid, type: 'episode', title: `${w.title} · T${sn}E${e.n}`, year: w.year, poster: w.poster }, !seen(e))}><Ico name="Check" size={15} /> {seen(e) ? 'Visto' : 'Marcar visto'}</button>
                  </div>
                  <EpTrivia show={w.originalTitle || w.title} ep={e.title} />
                  <EpOpinion item={{ id: eid, type: 'episode', title: `${w.title} · T${sn}E${e.n} · ${e.title}`, year: w.year, poster: w.poster }} />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function Saga({ w }) {
  const { data } = useAsync(() => (w.type === 'movie' ? saga(w).catch(() => null) : Promise.resolve(null)), [w.id]);
  if (!data?.items?.length || data.items.length < 2) return null;
  return (
    <section className="section">
      <div className="section-head"><div><h2 className="h2">Saga: {data.name}</h2><p>{data.items.length} películas, en orden</p></div></div>
      <div className="saga">
        {data.items.map((it, i) => (
          <a key={it.id} href={workPath(it.id)} className={'saga-item' + (it.id === w.id || (w.tmdbId && it.tmdbId === w.tmdbId) ? ' cur' : '')}>
            <span className="saga-n">{i + 1}</span>
            <div className="saga-cover"><Poster item={it} /></div>
            <b>{it.title}</b><small>{it.year || ''}</small>
          </a>
        ))}
      </div>
    </section>
  );
}

// ¿La tengo? En casa (descargada), cargada por mí, copia libre y subtítulos en español
function MyStatus({ w, sources, free }) {
  const home = findDownload(w.id);
  const iaId = w.iaId || free?.[0]?.iaId;
  const es = useAsync(() => (iaId ? spanishIndex().then((s) => s.has(iaId)) : Promise.resolve(false)), [iaId]);
  const rows = [
    [!!home, 'HardDriveDownload', 'En casa', home ? 'Descargada en este dispositivo: se ve sin internet' : 'No la tienes descargada'],
    [sources.length > 0, 'FolderOpen', 'Tus vídeos', sources.length ? `La cargaste tú (${sources.length} ${sources.length === 1 ? 'fuente' : 'fuentes'})` : 'No has cargado ningún archivo o enlace'],
    [!!(w.free || free?.length), 'Film', 'Copia libre', w.free || free?.length ? 'Completa y gratis aquí mismo' : 'No hay copia libre: mira «Dónde verla»'],
    [!!es.data, 'Subtitles', 'En español', es.data ? 'Con subtítulos en español' : 'Sin subtítulos en español todavía'],
  ];
  return (
    <div className="glass panel my-status">
      <h3 className="h2" style={{ fontSize: 24 }}>En tu app</h3>
      {rows.map(([on, ic, t, d]) => (
        <div key={t} className={'ms-row' + (on ? ' on' : '')}><span className="ms-ico"><Ico name={ic} size={18} /></span><span className="ms-t"><b>{t}</b><small>{d}</small></span><Ico name={on ? 'CheckCircle2' : 'X'} size={18} /></div>
      ))}
    </div>
  );
}

function WatchTab({ w, sources, myPlatforms, free, onAdd }) {
  const pv = useAsync(() => providersFor(w), [w.id]); const p = pv.data;
  const dl = useAsync(() => deepLinks(w), [w.id]); const region = useStore((s) => s.settings.region);
  const sections = p ? [['flatrate', 'Incluida en suscripción'], ['free', 'Gratis'], ['ads', 'Gratis con anuncios'], ['rent', 'Alquiler'], ['buy', 'Compra']].filter(([k]) => p[k]?.length) : [];
  const mine = myPlatforms.map((k) => PLATFORMS.find((x) => x.key === k)).filter(Boolean);
  return (
    <div className="two-col fade-in">
      <div className="stack">
        {dl.data?.pluto && <div className="glass panel ver-pluto"><div><b>Gratis en Pluto TV</b><span>{w.type === 'tv' ? 'La serie está completa en Pluto TV' : 'La película está entera en Pluto TV'}, gratis y con publicidad. Se abre en su ventana.</span></div><a className="btn primary" href={dl.data.pluto} target="_blank" rel="noreferrer" onClick={(e) => abrirPluto(e, dl.data.pluto)}><Ico name="Play" size={17} /> Ver en Pluto TV</a></div>}
        {sections.length > 0 ? sections.map(([k, t]) => (
          <div key={k} className="glass panel">
            <h3 className="h2" style={{ fontSize: 24, marginBottom: 12 }}>{t} <span className="faint" style={{ fontSize: 14, fontFamily: 'Inter' }}>en {region}</span></h3>
            <div className="row">{p[k].map((pr) => { const pl = platformFor(pr.provider_name); const isMine = pl && myPlatforms.includes(pl.key); return (
              <a key={pr.provider_id} className={'prov glass' + (isMine ? ' mine' : '')} href={pl ? (dl.data?.[pl.key] || p.link || pl.search(w.title)) : p.link} target="_blank" rel="noreferrer">
                <img src={`https://image.tmdb.org/t/p/w92${pr.logo_path}`} alt="" /><div><b style={{ fontSize: 14 }}>{pr.provider_name}</b>{isMine && <div style={{ fontSize: 11.5, color: 'var(--beak)' }}>Tu plataforma</div>}</div>
              </a>); })}</div>
          </div>
        )) : (
          <div className="glass panel"><h3 className="h2" style={{ fontSize: 24 }}>Plataformas</h3><p className="muted">{hasTmdb() ? `No hay datos de plataformas para ${region}.` : 'Añade una clave de TMDB en Ajustes para ver en qué plataforma está disponible en tu país.'}</p>
            {mine.length > 0 && <><div className="faint" style={{ fontSize: 13, marginBottom: 8 }}>Buscar en tus plataformas:</div><div className="row">{mine.map((pl) => <a key={pl.key} className="btn sm" href={dl.data?.[pl.key] || pl.search(w.title)} target="_blank" rel="noreferrer"><span style={{ width: 10, height: 10, borderRadius: 3, background: pl.color }} /> {pl.name}</a>)}</div></>}
          </div>
        )}
        {p?.link && <a className="link" href={p.link} target="_blank" rel="noreferrer">Ver todas las opciones en JustWatch / TMDB ↗</a>}
      </div>
      <div className="stack">
        <MyStatus w={w} sources={sources} free={free} />
        <div className="glass panel">
          <h3 className="h2" style={{ fontSize: 24 }}>Tus fuentes</h3>
          <p className="muted" style={{ fontSize: 14 }}>Enlaza un archivo propio (de tu disco, NAS, Jellyfin/Plex) o una URL de vídeo directa (.mp4, .webm, .m3u8) y se reproducirá aquí con guardado de progreso.</p>
          {sources.map((s) => <div key={s.url} className="between glass" style={{ padding: '8px 12px', borderRadius: 14, marginBottom: 8 }}><span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{s.label || s.url}</span><button className="btn sm" onClick={() => removeSource(w.id, s.url)}>Quitar</button></div>)}
          <button className="btn primary" onClick={onAdd}><Icon.link /> Añadir fuente</button>
        </div>
        {free?.length > 0 && <FreeBox list={free} w={w} />}
      </div>
    </div>
  );
}

function FreeBox({ list, w }) {
  return (
    <div className="glass panel" style={{ borderColor: 'rgba(52,211,153,.45)' }}>
      <div className="faint" style={{ fontSize: 12, fontWeight: 700, letterSpacing: 1.2 }}><Ico name="Film" size={20} className="inl" /> DISPONIBLE GRATIS Y LEGAL</div>
      <p className="muted" style={{ fontSize: 13.5, margin: '6px 0 10px' }}>Encontré copias de dominio público en el Internet Archive:</p>
      <div className="stack" style={{ gap: 8 }}>
        {list.map((f) => <div key={f.id} className="between"><span style={{ fontSize: 14 }}>{f.title} {f.year ? `(${f.year})` : ''}</span><a className="btn sm primary" href={playPath(f.id, `?para=${encodeURIComponent(w.id)}`)}><Icon.play /> Ver</a></div>)}
      </div>
    </div>
  );
}

function SourceModal({ w, free, onClose }) {
  const [url, setUrl] = useState(''); const [label, setLabel] = useState('');
  return (
    <Modal onClose={onClose}>
      <h3 className="h2">¿Cómo quieres verla?</h3>
      {free?.length > 0 && <div style={{ marginTop: 14 }}><FreeBox list={free} w={w} /></div>}
      <div className="glass panel" style={{ marginTop: 14 }}>
        <b>Abrir un archivo de tu dispositivo</b>
        <p className="muted" style={{ fontSize: 13.5, margin: '4px 0 10px' }}>Se reproduce localmente, con subtítulos .srt/.vtt y progreso guardado.</p>
        <a className="btn" href={playPath(w.id, '?local=1')}><Icon.film /> Elegir archivo</a>
      </div>
      <form className="glass panel stack" style={{ marginTop: 14, gap: 10 }} onSubmit={(e) => { e.preventDefault(); if (!url.trim()) return; addSource(w.id, { url: url.trim(), label: label.trim() || new URL(url.trim(), location.href).hostname }); toast('Fuente guardada', 'Link2'); onClose(); go(playPath(w.id)); }}>
        <b>Enlazar una URL de vídeo</b>
        <input className="input" placeholder="https://…/pelicula.mp4 o .m3u8" value={url} onChange={(e) => setUrl(e.target.value)} />
        <input className="input" placeholder="Nombre (opcional, ej. Mi Jellyfin)" value={label} onChange={(e) => setLabel(e.target.value)} />
        <button className="btn primary">Guardar y reproducir</button>
      </form>
      <div className="row" style={{ marginTop: 14 }}><button className="btn" onClick={onClose}>Cerrar</button></div>
    </Modal>
  );
}

function Reviews({ w, entry }) {
  const [text, setText] = useState(entry.review?.text || ''); const [spoiler, setSpoiler] = useState(!!entry.review?.spoiler);
  const en = useAsync(() => (w.src === 'tmdb' && !w.reviewsTmdb?.length ? englishReviews(w.type, w.tmdbId).then((d) => d.results) : Promise.resolve(w.reviewsTmdb || [])), [w.id]);
  const [open, setOpen] = useState({});
  return (
    <div className="two-col fade-in">
      <div className="stack">
        <div className="glass panel stack my-review" style={{ gap: 12 }}>
          <h3 className="h2" style={{ fontSize: 26 }}>Tu opinión</h3>
          <Stars value={entry.rating || 0} onChange={(v) => rate(w, v)} size={32} />
          <textarea className="input" rows={6} placeholder="¿Qué te pareció? La fotografía, la música, ese final…" value={text} onChange={(e) => setText(e.target.value)} />
          <label className="row" style={{ gap: 8, fontSize: 14 }}><input type="checkbox" checked={spoiler} onChange={(e) => setSpoiler(e.target.checked)} /> Contiene spoilers</label>
          <div className="row">
            <button className="btn primary" onClick={() => { saveReview(w, { text, spoiler }); if (!entry.watched?.length) markWatched(w, true); toast('Reseña guardada en tu diario', 'PenLine'); }}>Guardar reseña</button>
            {entry.review && <button className="btn" onClick={() => { saveReview(w, null); setText(''); }}>Borrar</button>}
          </div>
          {entry.review?.date && <div className="faint" style={{ fontSize: 12 }}>Última edición: {new Date(entry.review.date).toLocaleString('es')}</div>}
        </div>
      </div>
      <div className="stack">
        <h3 className="h2" style={{ fontSize: 26 }}>Reseñas de la comunidad</h3>
        {en.loading ? <Loader /> : (en.data || []).length === 0 ? <div className="muted">Aún no hay reseñas públicas{hasTmdb() ? '' : ' (añade TMDB para verlas)'}.</div> :
          en.data.slice(0, 10).map((r) => (
            <div key={r.id} className="review glass">
              <div className="between"><b>{r.author}</b>{r.author_details?.rating ? <span style={{ color: 'var(--beak)', fontWeight: 700 }}>★ {r.author_details.rating}/10</span> : null}</div>
              <div className="faint" style={{ fontSize: 12, marginBottom: 8 }}>{new Date(r.created_at).toLocaleDateString('es')}</div>
              <div className={'txt' + (open[r.id] ? '' : ' clamp')}>{r.content}</div>
              {r.content.length > 400 && <button className="link" style={{ marginTop: 6 }} onClick={() => setOpen({ ...open, [r.id]: !open[r.id] })}>{open[r.id] ? 'Menos' : 'Leer completa'}</button>}
            </div>
          ))}
      </div>
    </div>
  );
}

function AwardsTab({ awards, noms, trivia, loading }) {
  if (loading) return <Loader text="Buscando en el archivo de premios…" />;
  return (
    <div className="two-col fade-in">
      <div className="stack">
        <div className="glass panel">
          <h3 className="h2" style={{ fontSize: 26 }}><Ico name="Trophy" size={20} className="inl" /> Premios ganados</h3>
          {awards.length ? <div className="stack" style={{ gap: 8, marginTop: 12 }}>{awards.map((a, i) => <div key={i} className="between" style={{ borderBottom: '1px solid var(--stroke2)', paddingBottom: 8 }}><span>{a.name}</span><span className="faint">{a.year}</span></div>)}</div> : <p className="muted">No hay premios registrados en Wikidata para esta obra.</p>}
        </div>
        {noms.length > 0 && <div className="glass panel"><h3 className="h2" style={{ fontSize: 26 }}>Nominaciones</h3><div className="stack" style={{ gap: 8, marginTop: 12 }}>{noms.map((a, i) => <div key={i} className="between" style={{ borderBottom: '1px solid var(--stroke2)', paddingBottom: 8 }}><span className="muted">{a.name}</span><span className="faint">{a.year}</span></div>)}</div></div>}
      </div>
      <div className="glass panel"><h3 className="h2" style={{ fontSize: 26 }}>Datos curiosos</h3>{trivia.length ? <ul style={{ paddingLeft: 20, display: 'grid', gap: 8 }}>{trivia.map((t, i) => <li key={i}>{t}</li>)}</ul> : <p className="muted">Sin datos adicionales.</p>}</div>
    </div>
  );
}

function DirectorMore({ director, current }) {
  const { data } = useAsync(() => import('../lib/catalog.js').then((c) => c.loadRoom('director', director.name)), [director.name]);
  const list = (data || []).filter((x) => x.id !== current).slice(0, 20);
  return <Row title={`Más de ${director.name}`} items={list} action={<a className="btn sm" href={roomPath('director', director.name)}><Icon.cube /> Entrar a su sala</a>} />;
}

function buildTrivia(w, x) {
  const t = [];
  const b = w.budget || x.budget, r = w.boxOffice || x.boxOffice;
  if (b && r && b.amount > 0) { const ratio = r.amount / b.amount; t.push(ratio >= 1 ? `Recaudó ${ratio.toFixed(1)} veces su presupuesto (${fmtMoney(b)} → ${fmtMoney(r)}).` : `Fue un fracaso de taquilla: costó ${fmtMoney(b)} y recaudó ${fmtMoney(r)}.`); }
  if (x.basedOn?.length) t.push(`Está basada en ${x.basedOn.map((a) => a.name).join(', ')}.`);
  if (x.locations?.length) t.push(`Se rodó en ${x.locations.slice(0, 5).join(', ')}.`);
  if (x.narrative?.length) t.push(`La historia transcurre en ${x.narrative.slice(0, 4).join(', ')}.`);
  if (x.follows?.length) t.push(`Continúa la historia de ${x.follows.map((a) => a.name).join(', ')}.`);
  if (x.followedBy?.length) t.push(`Tuvo continuación: ${x.followedBy.map((a) => a.name).join(', ')}.`);
  if (x.subjects?.length) t.push(`Temas principales: ${x.subjects.slice(0, 5).join(', ')}.`);
  if (x.awards?.length) { const osc = x.awards.filter((a) => /Óscar|Academy Award/i.test(a.name)).length; if (osc) t.push(`Ganó ${osc} premio${osc > 1 ? 's' : ''} Óscar.`); }
  if (x.nominations?.length) t.push(`Acumuló ${x.nominations.length} nominaciones registradas en Wikidata.`);
  if (w.collection) t.push(`Forma parte de la saga «${w.collection}».`);
  if (w.year && w.year < 1930) t.push('Es una obra del periodo mudo o de los inicios del sonoro.');
  if (x.composers?.length && !w.composers?.length) t.push(`Música de ${x.composers.map((c) => c.name).join(', ')}.`);
  if (w.dops?.length) t.push(`Dirección de fotografía: ${w.dops.map((c) => c.name).join(', ')}.`);
  if (w.runtime > 180) t.push(`Dura más de tres horas: ${fmtRuntime(w.runtime)}. Prepara palomitas extra.`);
  return t;
}

// Tu nota y tu opinión de un capítulo concreto
function EpOpinion({ item }) {
  const entry = useStore((s) => s.library[item.id]) || {};
  const [open, setOpen] = useState(false); const [text, setText] = useState(entry.review?.text || '');
  return (
    <div className="ep-op">
      <div className="ep-op-row">
        <Stars value={entry.rating || 0} onChange={(v) => { rate(item, v); toast('Nota del capítulo guardada', 'Star'); }} size={18} />
        <button className={'ep2-check' + (entry.review?.text ? ' on' : '')} onClick={() => setOpen((o) => !o)}><Ico name="PenLine" size={14} /> {entry.review?.text ? 'Mi opinión' : 'Opinar'}</button>
      </div>
      {entry.review?.text && !open && <p className="ep-op-text">«{entry.review.text}»</p>}
      {open && (
        <div className="ep-op-edit">
          <textarea className="input" rows={3} autoFocus placeholder="¿Qué te pareció este capítulo?" value={text} onChange={(e) => setText(e.target.value)} />
          <div className="row">
            <button className="btn sm primary" onClick={() => { saveReview(item, text.trim() ? { text: text.trim() } : null); setOpen(false); toast('Opinión guardada en tu diario', 'PenLine'); }}>Guardar</button>
            <button className="btn sm" onClick={() => setOpen(false)}>Cancelar</button>
          </div>
        </div>
      )}
    </div>
  );
}

// Texto en español: si viene en inglés, Chrome lo traduce en el propio equipo
// género que vino en inglés (p. ej. «buddy film»): se muestra traducido
function EsChip({ text }) {
  const es = useAsync(() => (/[a-z]/i.test(text) && !/[áéíóúñ]/i.test(text) ? toSpanish(text) : Promise.resolve(null)), [text]);
  return <span className="chip">{es.data || text}</span>;
}
function EsText({ text }) {
  const es = useAsync(() => toSpanish(text), [text]);
  return <p>{es.data || text}</p>;
}

// Curiosidades: datos de Wikidata + apartados de Wikipedia (rodaje, producción, anécdotas…)
function Trivia({ w, x }) {
  const facts = wdFacts(w.src === 'wd' ? w : x);
  const t = useAsync(async () => triviaFor(await wikiTitles(w, x)), [w.id]);
  return (
    <div className="stack fade-in trivia">
      {facts.length > 0 && <div className="glass panel"><h3 className="h2" style={{ fontSize: 24 }}><Ico name="Sparkles" size={20} className="inl" /> En pocas palabras</h3><ul className="triv-facts">{facts.map((f) => <li key={f}>{f}</li>)}</ul></div>}
      {t.loading && <Loader text="Pato está buscando curiosidades…" />}
      {t.data?.list?.map((sec) => (
        <div key={sec.title} className="glass panel"><h3 className="h2" style={{ fontSize: 22 }}>{sec.title}</h3>{sec.paras.map((p, i) => <p key={i} className="triv-p">{p}</p>)}</div>
      ))}
      {t.data?.lang === 'tr' && <p className="faint" style={{ fontSize: 12 }}>Traducido automáticamente de la Wikipedia en inglés.</p>}
      {t.data?.lang === 'en' && <p className="faint" style={{ fontSize: 12 }}>Texto original de la Wikipedia en inglés (este navegador no lo puede traducir).</p>}
      {!t.loading && !facts.length && !t.data?.list?.length && <div className="glass panel"><p className="muted" style={{ margin: 0 }}>Todavía no hay curiosidades de esta obra.</p></div>}
      {t.data?.list?.length > 0 && <p className="faint" style={{ fontSize: 12 }}>Fuente: Wikipedia (licencia CC BY-SA).</p>}
    </div>
  );
}

// Curiosidades de un capítulo (si tiene artículo en Wikipedia)
function EpTrivia({ show, ep }) {
  const [open, setOpen] = useState(false);
  const t = useAsync(async () => { if (!open) return null; const a = await episodeArticle(show, ep); return a ? triviaFor({ enWiki: a }) : { list: [] }; }, [open, show, ep]);
  if (!open) return <button className="ep2-check" onClick={() => setOpen(true)}><Ico name="Sparkles" size={14} /> Curiosidades</button>;
  return (
    <div className="ep-triv">
      {t.loading ? <small className="faint">Buscando…</small> : t.data?.list?.length ? t.data.list.slice(0, 3).map((s) => <div key={s.title}><b>{s.title}</b>{s.paras.slice(0, 2).map((p, i) => <p key={i}>{p}</p>)}</div>) : <small className="faint">Este capítulo no tiene curiosidades en Wikipedia.</small>}
    </div>
  );
}

// Fondo de la ficha: un fotograma apaisado a todo el ancho y entero (sin recortar), que se funde abajo.
// Si la obra no trae uno, se busca un fotograma en sus artículos de Wikipedia; nunca un cartel estirado.
const isWide = (src) => new Promise((ok) => { if (!src) return ok(0); const im = new Image(); im.onload = () => { const r = im.naturalWidth / im.naturalHeight; ok(r > 1.3 && im.naturalWidth >= 700 ? r : 0); }; im.onerror = () => ok(0); im.src = src; });
const STILL = new Map();
async function wikiStill(w, x) {
  if (STILL.has(w.id)) return STILL.get(w.id);
  const t = await wikiTitles(w, x).catch(() => ({})); let best = null;
  // solo imágenes de la propia obra: el nombre del archivo menciona el título o dice que es un fotograma/escena
  const norm = (v) => String(v || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const words = [...new Set([w.title, w.originalTitle, w.esTitle, t.enWiki, t.esWiki].flatMap((v) => norm(v).replace(/\(.*?\)/g, '').split(/[^a-z0-9]+/)).filter((v) => v.length >= 4 && !/^(film|pelicula|serie|series|movie|the|los|las|una|with|para|that)$/.test(v)))];
  const mine = (f) => { const n = norm(f); return /screenshot|still|scene|escena|fotograma|trailer|captura/.test(n) || words.some((v) => n.includes(v)); };
  for (const [lang, title] of [['en', t.enWiki], ['es', t.esWiki]]) {
    if (!title || best) continue;
    const u = `https://${lang}.wikipedia.org/w/api.php?action=query&format=json&origin=*&generator=images&gimlimit=30&titles=${encodeURIComponent(title)}&prop=imageinfo&iiprop=url|size&iiurlwidth=1600`;
    const d = await fetch(u).then((r) => r.json()).catch(() => null);
    const l = Object.values(d?.query?.pages || {}).map((p) => ({ p, ii: p.imageinfo?.[0] })).filter(({ p, ii }) => ii && !SKIP_IMG.test(p.title) && mine(p.title) && !/poster|cartel|afiche/i.test(p.title) && ii.width >= 900 && ii.width / ii.height > 1.3 && ii.width / ii.height < 2.6);
    l.sort((a, b) => b.ii.width - a.ii.width); if (l[0]) best = { src: l[0].ii.thumburl || l[0].ii.url, r: l[0].ii.width / l[0].ii.height };
  }
  STILL.set(w.id, best); return best;
}
function WorkBg({ w, x }) {
  const [bg, setBg] = React.useState(null);
  React.useEffect(() => {
    let off = false; setBg(null);
    (async () => {
      const src = w.backdrop || ''; const r = await isWide(src);
      if (r) return !off && setBg({ src, r });
      const st = await wikiStill(w, x); if (!off) setBg(st || { none: true });
    })();
    return () => { off = true; };
  }, [w.id, w.backdrop, x?.enWiki, x?.esWiki]);
  // sin fotograma: un ambiente de sala de cine (luz cálida y telón), sin imágenes borrosas ni cortadas
  if (!bg || bg.none) return <div className="bg theater" />;
  return <div className="bg whole" style={{ backgroundImage: `url(${bg.src})`, aspectRatio: String(bg.r) }} />;
}

// Galería: carteles, fotogramas y fotos del rodaje de los artículos de Wikipedia (español e inglés) y Wikimedia Commons
const SKIP_IMG = /\.(svg|gif|tif?f|ogg|ogv|webm)$|logo|icon|flag|bandera|escudo|signature|firma|wikidata|commons-logo|question_book|ambox|edit-clear|crystal_|nuvola|symbol|padlock|star_|disambig|portal|wiktionary|wikiquote|increase|decrease|steady/i;
function Gallery({ w, x }) {
  const [open, setOpen] = useState(null);
  const pics = useAsync(async () => {
    const t = await wikiTitles(w, x); const out = []; const seen = new Set();
    for (const [lang, title] of [['en', t.enWiki], ['es', t.esWiki]]) {
      if (!title) continue;
      const u = `https://${lang}.wikipedia.org/w/api.php?action=query&format=json&origin=*&generator=images&gimlimit=40&titles=${encodeURIComponent(title)}&prop=imageinfo&iiprop=url|size|extmetadata&iiurlwidth=900`;
      const d = await fetch(u).then((r) => r.json()).catch(() => null);
      for (const p of Object.values(d?.query?.pages || {})) {
        const ii = p.imageinfo?.[0]; if (!ii || SKIP_IMG.test(p.title) || ii.width < 320 || ii.height < 200) continue;
        const key = p.title.replace(/^[^:]+:/, '').toLowerCase(); if (seen.has(key)) continue; seen.add(key);
        const cap = String(ii.extmetadata?.ImageDescription?.value || '').replace(/<[^>]+>/g, '').trim().slice(0, 140);
        out.push({ src: ii.thumburl || ii.url, full: ii.url, w: ii.width, h: ii.height, cap, page: ii.descriptionurl });
      }
    }
    return out.slice(0, 24);
  }, [w.id]);
  const l = pics.data || [];
  if (!l.length) return null;
  return (
    <section className="section">
      <h2 className="h2" style={{ marginBottom: 6 }}>Galería</h2>
      <p className="muted" style={{ margin: '0 0 12px', fontSize: 14 }}>Carteles, fotogramas, rodaje y arte relacionado (Wikipedia y Wikimedia Commons)</p>
      <div className="scroller wk-gal">{l.map((p, i) => <button key={p.src} className={'wk-pic' + (p.h > p.w ? ' tall' : '')} onClick={() => setOpen(i)} title={p.cap || ''}><img src={p.src} alt={p.cap || ''} loading="lazy" /></button>)}</div>
      {open != null && l[open] && (
        <Modal onClose={() => setOpen(null)} className="wk-modal">
          <img src={l[open].full} alt={l[open].cap || ''} style={{ maxWidth: '100%', maxHeight: '78vh', display: 'block', margin: '0 auto', borderRadius: 12 }} />
          <div className="row" style={{ justifyContent: 'space-between', marginTop: 10, gap: 10 }}>
            <button className="btn sm" onClick={() => setOpen((open - 1 + l.length) % l.length)} aria-label="Anterior"><Ico name="ChevronLeft" size={18} /></button>
            <small className="muted" style={{ flex: 1, textAlign: 'center' }}>{l[open].cap} <a className="link" href={l[open].page} target="_blank" rel="noreferrer">Fuente</a></small>
            <button className="btn sm" onClick={() => setOpen((open + 1) % l.length)} aria-label="Siguiente"><Ico name="ChevronRight" size={18} /></button>
          </div>
        </Modal>
      )}
    </section>
  );
}

// Menú DVD (opcional): solo en series y en películas que forman parte de una saga
function DvdButton({ w }) {
  const on = useStore((s) => s.settings.dvdMenus !== false);
  const sg = useAsync(() => (on && w.type === 'movie' ? sagaOf(w).catch(() => null) : Promise.resolve(null)), [w.id, on]);
  if (!on || !(w.type === 'tv' || sg.data?.items?.length > 1)) return null;
  return <a className="wa" href={`#/dvd/${encodeURIComponent(w.id)}`}><Ico name="Disc3" size={19} /><span>Menú DVD</span></a>;
}
