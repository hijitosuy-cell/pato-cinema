import { Ico } from '../components/icons.jsx';
import React, { useEffect, useMemo, useState } from 'react';
import { useStore, deleteList, getState, toggleWatchlist, markWatched } from '../lib/store.js';
import { playPath, itemWork, itemPlay } from '../lib/router.js';
import { evaluate, DIRECTOR_MARATHONS, directorCount, weekly } from '../lib/challenges.js';
import { Icon, Tape, Poster, Stars, useAsync, toast } from '../components/ui.jsx';
import { roomPath } from '../data/rooms.js';
import { workPath } from '../lib/router.js';
import { listDownloads, removeDownload, onDownloads, activeDownloads, cancelDownload } from '../lib/offline.js';

const TABS = [
  ['alquileres', 'Alquileres', 'Ticket'], ['descargas', 'En casa', 'HardDriveDownload'], ['diario', 'Diario', 'BookOpen'], ['listas', 'Listas', 'ListChecks'],
  ['resenas', 'Reseñas', 'PenLine'], ['retos', 'Retos', 'Trophy'], ['stats', 'Resumen', 'BarChart3'], ['ajustes', 'Ajustes', 'Settings'],
];

export default function Club({ tab = 'alquileres' }) {
  const s = useStore((x) => x);
  const lib = s.library;
  const entries = useMemo(() => Object.entries(lib).filter(([, e]) => e.item).map(([id, e]) => ({ id, ...e, item: { ...e.item, id } })), [lib]);
  const watched = entries.filter((e) => e.watched?.length && e.item.type !== 'episode');
  const pend = entries.filter((e) => e.watchlist);
  const [dv, setDv] = useState(0);
  useEffect(() => onDownloads(() => setDv((x) => x + 1)), []);
  const home = useMemo(() => listDownloads(), [dv]);
  const reviews = entries.filter((e) => e.review?.text).length;
  const done = evaluate(s).filter((c) => c.done).length;
  const counts = { alquileres: pend.length, descargas: home.length, diario: watched.length, listas: (s.lists || []).length, resenas: reviews, retos: done };
  const last = [...watched].sort((a, b) => b.watched[b.watched.length - 1].localeCompare(a.watched[a.watched.length - 1]))[0];
  const shelf = [...pend.map((e) => e.item), ...home.map((d) => ({ poster: d.poster, title: d.title }))].filter((x) => x.poster).slice(0, 7);
  const late = pend.filter((e) => e.rentedAt && Date.now() - new Date(e.rentedAt) > 3 * 864e5).length;
  const line = !entries.length ? '¡Bienvenido a mi casa! Aquí guardo todo lo que te llevas del videoclub. Ve a una sala y alquila tu primera cinta.'
    : late ? `Tienes ${late} cinta${late > 1 ? 's' : ''} con retraso. ¡Que no se te pase devolverla${late > 1 ? 's' : ''}!`
    : pend.length ? `Tienes ${pend.length} cinta${pend.length > 1 ? 's' : ''} alquilada${pend.length > 1 ? 's' : ''}${home.length ? ` y ${home.length} guardada${home.length > 1 ? 's' : ''} para ver sin internet` : ''}. ¿Ponemos una?`
    : last ? `La última que vimos fue «${last.item.title}». ¿Buscamos otra?` : 'Todo en orden por aquí. ¿Vamos al videoclub?';
  return (
    <div className="phx">
      <div className="phx-bg" aria-hidden="true"><i className="phx-window" /><i className="phx-lamp" /><i className="phx-frame f1" /><i className="phx-frame f2" /><i className="phx-floor" /><i className="phx-rug" /></div>
      <header className="pe-top phx-top">
        <div className="pe-title"><b>La casa de Pato</b><small>Socio nº {String(Object.keys(lib).length + 1000).padStart(5, '0')} · {watched.length} vistas · {pend.length} en casa</small></div>
        <a className="pe-ib" href="#/ajustes" aria-label="Ajustes" title="Ajustes"><Ico name="Settings" size={18} /></a>
      </header>
      <div className="phx-body">
        <section className="phx-stage">
          <div className="phx-scene">
            <div className="phx-duck"><img src="mascot/pato-casa.webp" alt="Pato en su casa" /></div>
            <div className="phx-bubble">{line}</div>
          </div>
          <div className="phx-furniture">
            <a className="ph-tv" href={last ? itemWork(last.item) : '#/tv'} aria-label={last ? `Última vista: ${last.item.title}` : 'Encender Pato TV'} title={last ? `Última vista: ${last.item.title}` : 'Encender Pato TV'}>
              <span className="ph-screen">{last?.item.poster ? <img src={last.item.poster} alt="" /> : <Ico name="Tv" size={26} />}</span>
              <span className="ph-knobs"><i /><i /></span>
            </a>
            {shelf.length > 0 && <div className="phx-shelf" aria-label="Cintas en casa">{shelf.map((x, i) => <a key={i} className="ph-tape" href={x.id ? itemWork(x) : '#/club/descargas'} title={x.title}><img src={x.poster} alt="" loading="lazy" /></a>)}</div>}
          </div>
        </section>

        <section className="phx-panel">
          <nav className="club-nav" aria-label="Secciones de Mi club">
            {TABS.map(([k, l, ic]) => (
              <a key={k} href={k === 'ajustes' ? '#/ajustes' : `#/club/${k}`} className={'club-tile' + (tab === k ? ' on' : '')}>
                <span className="ct-ico"><Ico name={ic} size={19} /></span>
                <b>{l}</b>{counts[k] != null && <small>{counts[k]}</small>}
              </a>
            ))}
          </nav>
          <div className="club-body">
            {tab === 'alquileres' && <Rentals pend={pend} watched={watched} />}
            {tab === 'diario' && <Diary watched={watched} />}
            {tab === 'resenas' && <ReviewsList entries={entries.filter((e) => e.review?.text)} />}
            {tab === 'listas' && <Lists lists={s.lists} lib={lib} />}
            {tab === 'retos' && <Challenges s={s} />}
            {tab === 'stats' && <Stats watched={watched} entries={entries} />}
            {tab === 'descargas' && <Downloads />}
          </div>
        </section>
      </div>
    </div>
  );
}

function Empty({ icon, text }) { return <div className="empty"><div className="big"><Ico name={icon} size={48} /></div><p>{text}</p><a className="btn primary" href="#/">Ir al videoclub</a></div>; }

function Diary({ watched }) {
  const rows = watched.flatMap((e) => e.watched.map((d) => ({ d, e }))).sort((a, b) => b.d.localeCompare(a.d));
  if (!rows.length) return <Empty icon="BookOpen" text="Tu diario de cine está vacío. Marca obras como vistas para empezarlo." />;
  let month = '';
  return (
    <div className="stack" style={{ gap: 10, maxWidth: 900 }}>
      {rows.map(({ d, e }, i) => {
        const m = new Date(d).toLocaleDateString('es', { month: 'long', year: 'numeric' }); const head = m !== month; month = m;
        return (
          <React.Fragment key={i}>
            {head && <h3 className="h2" style={{ fontSize: 26, marginTop: 14, textTransform: 'capitalize' }}>{m}</h3>}
            <a href={itemWork(e.item || { id: e.id })} className="glass row" style={{ padding: 10, borderRadius: 18, flexWrap: 'nowrap' }}>
              <div className="display" style={{ fontSize: 30, width: 44, textAlign: 'center' }}>{new Date(d).getDate()}</div>
              <div style={{ width: 46, borderRadius: 6, overflow: 'hidden', flex: 'none' }}><Poster item={e.item} /></div>
              <div className="grow"><b>{e.item.title}</b><div className="faint" style={{ fontSize: 13 }}>{[e.item.year, (e.item.directors || [])[0]].filter(Boolean).join(' · ')}</div></div>
              {e.rating ? <Stars value={e.rating} size={16} /> : null}
              {e.review?.text && <span title="Con reseña"><Ico name="PenLine" size={20} className="inl" /> </span>}
            </a>
          </React.Fragment>
        );
      })}
    </div>
  );
}

function ReviewsList({ entries }) {
  if (!entries.length) return <Empty icon="PenLine" text="Todavía no escribiste reseñas. Hazlo desde la pestaña «Reseñas» de cualquier ficha." />;
  return <div className="stack" style={{ maxWidth: 900 }}>{entries.sort((a, b) => b.review.date.localeCompare(a.review.date)).map((e) => (
    <a key={e.id} href={workPath(e.id)} className="review glass" style={{ display: 'flex', gap: 16 }}>
      <div style={{ width: 80, flex: 'none', borderRadius: 10, overflow: 'hidden' }}><Poster item={e.item} /></div>
      <div className="grow"><div className="between"><b className="display" style={{ fontSize: 24 }}>{e.item.title}</b>{e.rating ? <Stars value={e.rating} size={16} /> : null}</div>
        <div className="faint" style={{ fontSize: 12 }}>{new Date(e.review.date).toLocaleDateString('es')}{e.review.spoiler ? ' · spoilers' : ''}</div>
        <div className="txt clamp" style={{ marginTop: 6 }}>{e.review.text}</div></div>
    </a>))}</div>;
}

function Lists({ lists, lib }) {
  if (!lists.length) return <Empty icon="FolderKanban" text="Crea listas desde el botón «Listas» de cualquier ficha (maratones, ciclos, favoritas…)." />;
  return lists.map((l) => (
    <section key={l.id} className="section">
      <div className="section-head"><h2 className="h2">{l.name} <span className="faint" style={{ fontSize: 16, fontFamily: 'Inter' }}>{l.items.length}</span></h2><button className="btn sm" onClick={() => confirm(`¿Borrar la lista «${l.name}»?`) && deleteList(l.id)}>Borrar lista</button></div>
      <div className="scroller">{l.items.map((id) => lib[id]?.item && <Tape key={id} item={{ ...lib[id].item, id }} />)}</div>
    </section>
  ));
}

function Challenges({ s }) {
  const list = evaluate(s); const wk = weekly();
  return (
    <div className="stack">
      <div className="glass panel row"><div className="bigico"><Ico name="Target" size={34} /></div><div className="grow"><div className="faint" style={{ fontSize: 12, fontWeight: 700, letterSpacing: 1.3 }}>RETO DE LA SEMANA</div><div className="display" style={{ fontSize: 28 }}>{wk.t}</div></div><a className="btn primary" href={roomPath(...wk.room)}>Ir a la sala</a></div>
      <div className="facts" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))' }}>
        {list.map((c) => (
          <div key={c.id} className={'challenge glass' + (c.done ? ' done' : '')}>
            <div className="medal"><Ico name={c.icon} size={26} /></div>
            <div className="grow"><b>{c.name}</b><div className="muted" style={{ fontSize: 13 }}>{c.desc}</div><div className="bar"><i style={{ width: `${c.pct}%` }} /></div><div className="faint" style={{ fontSize: 12, marginTop: 4 }}>{c.value} / {c.goal}{s.unlocked[c.id] ? ` · logrado el ${new Date(s.unlocked[c.id]).toLocaleDateString('es')}` : ''}</div></div>
          </div>
        ))}
      </div>
      <h2 className="h2" style={{ marginTop: 20 }}>Maratones de autor</h2>
      <p className="muted" style={{ marginTop: -6 }}>Ve al menos 5 películas de cada director para completar su maratón.</p>
      <div className="facts" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))' }}>
        {DIRECTOR_MARATHONS.map((d) => { const n = directorCount(s, d); return (
          <a key={d} href={roomPath('director', d)} className={'challenge glass' + (n >= 5 ? ' done' : '')}><div className="medal"><Ico name="Clapperboard" size={26} /></div><div className="grow"><b>{d}</b><div className="bar"><i style={{ width: `${Math.min(100, n * 20)}%` }} /></div><div className="faint" style={{ fontSize: 12, marginTop: 4 }}>{Math.min(n, 5)} / 5</div></div></a>); })}
      </div>
    </div>
  );
}

function Stats({ watched, entries }) {
  const minutes = watched.reduce((a, e) => a + (e.item.runtime || 0) * e.watched.length, 0);
  const count = (fn) => { const m = {}; watched.forEach((e) => (fn(e) || []).forEach((k) => k && (m[k] = (m[k] || 0) + 1))); return Object.entries(m).sort((a, b) => b[1] - a[1]).slice(0, 8); };
  const decades = count((e) => [e.item.year && `${Math.floor(e.item.year / 10) * 10}s`]);
  const genres = count((e) => e.item.genres); const dirs = count((e) => e.item.directors); const countries = count((e) => e.item.countries);
  const rated = entries.filter((e) => e.rating); const avg = rated.length ? rated.reduce((a, e) => a + e.rating, 0) / rated.length / 2 : 0;
  const Bars = ({ title, data }) => data.length ? <div className="glass panel"><h3 className="h2" style={{ fontSize: 22, marginBottom: 12 }}>{title}</h3><div className="hbars">{data.map(([k, v]) => <div key={k} className="hb"><span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{k}</span><div className="tr"><i style={{ width: `${(v / data[0][1]) * 100}%` }} /></div><b>{v}</b></div>)}</div></div> : null;
  return (
    <div className="stack">
      <div className="stats">
        <div className="stat glass"><div className="n">{watched.length}</div><div className="l">obras vistas</div></div>
        <div className="stat glass"><div className="n">{Math.round(minutes / 60)}</div><div className="l">horas de cine</div></div>
        <div className="stat glass"><div className="n">{rated.length}</div><div className="l">calificadas</div></div>
        <div className="stat glass"><div className="n">{avg ? avg.toFixed(1) : '—'}</div><div className="l">nota media ★</div></div>
        <div className="stat glass"><div className="n">{entries.filter((e) => e.review?.text).length}</div><div className="l">reseñas</div></div>
      </div>
      <div className="facts" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))' }}>
        <Bars title="Por década" data={decades} /><Bars title="Géneros favoritos" data={genres} /><Bars title="Directores más vistos" data={dirs} /><Bars title="Países" data={countries} />
      </div>
      {!watched.length && <Empty icon="BarChart3" text="Las estadísticas aparecerán cuando marques obras como vistas." />}
    </div>
  );
}

function Downloads() {
  const [v, setV] = useState(0);
  useEffect(() => onDownloads(() => setV((x) => x + 1)), []);
  const list = useMemo(() => listDownloads(), [v]);
  const running = useMemo(() => activeDownloads(), [v]);
  const est = useAsync(() => navigator.storage?.estimate?.() || Promise.resolve(null), [v]);
  const ask = (d) => { if (confirm(`¿Devolver «${d.title}»? Se borrará de este dispositivo.`)) removeDownload(d.url).then(() => setV(v + 1)); };
  return (
    <div className="home-shelf">
      <div className="home-intro glass">
        <span className="bigico"><Ico name="HardDriveDownload" size={26} /></span>
        <div className="grow">
          <b>Tus cintas en casa</b>
          <p className="muted">Como en el videoclub: lo que te llevas se queda guardado en este dispositivo y lo ves aunque no tengas internet. Toca «Llevar a casa» en la ficha o en el reproductor de cualquier película libre, de tus enlaces o de tu Jellyfin.</p>
          {est.data && <small className="faint">Ocupa {(est.data.usage / 1073741824).toFixed(2)} GB · quedan {Math.max(0, (est.data.quota - est.data.usage) / 1073741824).toFixed(0)} GB libres</small>}
        </div>
      </div>
      {running.map((d) => (
        <div key={d.id} className="home-item glass">
          {d.poster ? <img src={d.poster} alt="" /> : <span className="ph"><Ico name="Film" /></span>}
          <div className="grow"><b>{d.title}</b><div className="bar" style={{ marginTop: 8 }}><i style={{ width: `${Math.round(d.p * 100)}%` }} /></div><small className="faint">Llevándola a casa… {d.p ? Math.round(d.p * 100) + '%' : (d.got / 1048576).toFixed(0) + ' MB'}</small></div>
          <button className="btn sm" onClick={() => cancelDownload(d.id)}><Ico name="X" size={15} /> Cancelar</button>
        </div>
      ))}
      {!list.length && !running.length && <Empty icon="HardDriveDownload" text="Todavía no te has llevado ninguna cinta a casa." />}
      <div className="home-grid">
        {list.map((d) => (
          <div key={d.url} className="home-card">
            <a className="home-cover" href={playPath(d.workId || d.id, d.ep ? `?s=${d.ep.s}&e=${d.ep.e}` : '')} aria-label={`Ver ${d.title}`}>
              {d.poster ? <img src={d.poster} alt="" loading="lazy" /> : <span className="ph"><Ico name="Film" size={30} /></span>}
              <span className="home-play"><Ico name="Play" size={22} /></span>
              <span className="home-badge"><Ico name="WifiOff" size={12} /> Sin internet</span>
            </a>
            <b title={d.title}>{d.title}</b>
            <small className="faint">{(d.size / 1048576).toFixed(0)} MB · {new Date(d.at).toLocaleDateString('es')}</small>
            <button className="btn sm" onClick={() => ask(d)}><Ico name="Undo2" size={14} /> Devolver</button>
          </div>
        ))}
      </div>
    </div>
  );
}

const DAY = 864e5;
function Rentals({ pend, watched }) {
  const now = Date.now();
  const list = [...pend].sort((a, b) => (a.rentedAt || '').localeCompare(b.rentedAt || ''));
  const returned = [...watched].sort((a, b) => b.watched[b.watched.length - 1].localeCompare(a.watched[a.watched.length - 1])).slice(0, 12);
  const late = list.filter((e) => e.rentedAt && now - new Date(e.rentedAt) > 3 * DAY).length;
  return (
    <div className="stack" style={{ gap: 22 }}>
      <div className="member-card">
        <div className="mc-top"><img src="icons/icon-192.png" alt="" /><div><b>PATO CINEMA</b><small>Tarjeta de socio</small></div><Ico name="CreditCard" size={26} /></div>
        <div className="mc-num">{String(Object.keys(getState().library).length + 1000).padStart(5, '0')} · {new Date().getFullYear()}</div>
        <div className="mc-row"><span><small>En casa</small><b>{list.length}</b></span><span><small>Devueltas</small><b>{watched.length}</b></span><span><small>Atrasadas</small><b className={late ? 'warn' : ''}>{late}</b></span></div>
      </div>
      {list.length === 0 ? <Empty icon="Ticket" text="No tienes cintas alquiladas. Entra al videoclub, saca una cinta de la estantería y pulsa «Alquilar»." /> : (
        <>
          <div className="between"><h2 className="h2">En tu casa</h2><a className="btn" href={roomPath('mine', 'watchlist')}><Ico name="Store" /> Ver tu estante en 3D</a></div>
          <div className="tickets">
            {list.map((e) => {
              const rented = e.rentedAt ? new Date(e.rentedAt) : new Date(); const due = new Date(rented.getTime() + 3 * DAY);
              const left = Math.ceil((due - now) / DAY); const isLate = left < 0;
              return (
                <div key={e.id} className={'ticket' + (isLate ? ' late' : '')}>
                  <a className="ticket-cover" href={itemWork(e.item || { id: e.id })}><Poster item={e.item} /><span className="vhs-label">VHS</span></a>
                  <div className="ticket-body">
                    <div className="ticket-head"><Ico name="Receipt" size={16} /> TICKET DE ALQUILER</div>
                    <b className="ticket-title">{e.item.title}</b>
                    <div className="ticket-lines">
                      <span>Alquilada</span><span>{rented.toLocaleDateString('es')}</span>
                      <span>Devolver</span><span>{due.toLocaleDateString('es')}</span>
                      <span>Estado</span><span className={isLate ? 'warn' : 'ok'}>{isLate ? `Atrasada ${-left} d` : left === 0 ? 'Vence hoy' : `Quedan ${left} d`}</span>
                    </div>
                    <div className="ticket-actions">
                      <a className="btn sm primary" href={itemPlay(e.item || { id: e.id })}><Ico name="Play" size={15} /> Ver</a>
                      <button className="btn sm" onClick={() => { markWatched(e.item, true); toast('Devuelta y anotada como vista', 'Undo2'); }}><Ico name="Undo2" size={15} /> Devolver</button>
                      <button className="btn sm" onClick={() => toggleWatchlist(e.item)} title="Cancelar alquiler"><Ico name="X" size={15} /></button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}
      {returned.length > 0 && <><h2 className="h2">Devueltas hace poco</h2><div className="grid-posters">{returned.map((e) => <Tape key={e.id} item={e.item} sub={`Vista el ${new Date(e.watched[e.watched.length - 1]).toLocaleDateString('es')}`} />)}</div></>}
    </div>
  );
}
