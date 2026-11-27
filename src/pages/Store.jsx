import React, { useEffect, useMemo, useRef, useState } from 'react';
import { lobbyUnits, categoryRoom, singleRoom } from '../lib/storeData.js';
import { themeFor } from '../three/themes.js';
import { betterPoster } from '../lib/catalog.js';
import { useStore, toggleWatchlist, markWatched, visitRoom, rate } from '../lib/store.js';
import { Poster, Tape, Loader, toast, useInView, Stars } from '../components/ui.jsx';
import { Ico } from '../components/icons.jsx';
import { back, go, workPath, playPath, itemWork, itemPlay } from '../lib/router.js';
import { renderToStaticMarkup } from 'react-dom/server';
import { ICONS } from '../components/icons.jsx';

function webglOk() { try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch { return false; } }

/** mode: 'lobby' | 'category' | 'single' */
export default function Store({ mode, cat, kind, roomKey }) {
  const quality = useStore((s) => s.settings.quality);
  const [view, setView] = useState(quality === '2d' || !webglOk() ? 'list' : '3d');
  const [room, setRoom] = useState(null); const [err, setErr] = useState(null);
  useEffect(() => {
    let alive = true; setRoom(null); setErr(null);
    (async () => {
      if (mode === 'lobby') { const units = await lobbyUnits(); return { title: 'Pato Cinema', subtitle: 'Videoclub', theme: themeFor('videoclub'), units, lobby: true }; }
      if (mode === 'category') return categoryRoom(cat);
      return singleRoom(kind, roomKey);
    })().then((r) => alive && setRoom(r)).catch((e) => alive && setErr(e));
    if (mode !== 'lobby') visitRoom(mode === 'category' ? `cat:${cat}` : `${kind}:${roomKey}`);
    return () => { alive = false; };
  }, [mode, cat, kind, roomKey]);

  return (
    <div className="room" style={{ '--rc': room?.theme?.fog || '#120a24' }}>
      {!room && !err && <div className="room-loading"><div className="glass strong panel" style={{ textAlign: 'center', maxWidth: 420 }}><Loader text={mode === 'lobby' ? 'Abriendo las puertas del videoclub…' : 'Encendiendo las luces de la sala…'} /></div></div>}
      {err && <div className="room-loading"><div className="glass strong panel" style={{ textAlign: 'center', maxWidth: 440 }}><Ico name="AlertTriangle" size={40} /><h3 className="h2">La cinta se enganchó</h3><p className="muted">{String(err.message || err)}</p><button className="btn primary" onClick={() => location.reload()}>Reintentar</button></div></div>}
      {room && room.units.length === 0 && <div className="room-loading"><div className="glass strong panel" style={{ textAlign: 'center', maxWidth: 440 }}><Ico name="Library" size={40} /><h3 className="h2">Estantería vacía</h3><p className="muted">Todavía no hay cintas aquí.</p><button className="btn" onClick={() => back('#/')}>Volver</button></div></div>}
      {room && room.units.length > 0 && (mode === 'lobby' ? <Lobby room={room} /> : view === '3d' ? <View3D room={room} mode={mode} quality={quality} /> : <ListView room={room} mode={mode} />)}
      <TopBar room={room} mode={mode} view={view} setView={setView} />
    </div>
  );
}

function TopBar({ room, mode, view, setView }) {
  const [menu, setMenu] = useState(false);
  return (
    <>
      <div className="room-top">
        {mode !== 'lobby'
          ? <button className="btn icon glass" onClick={() => back('#/')} aria-label="Volver"><Ico name="ChevronLeft" size={22} /></button>
          : <img src="icons/icon-192.png" alt="Pato Cinema" className="room-logo" />}
        <div className="title glass grow"><b>{room?.title || 'Pato Cinema'}</b><small>{mode === 'lobby' ? 'Elige una sala y entra' : room?.subtitle}</small></div>
        {mode !== 'lobby' && <button className="btn icon glass" title={view === '3d' ? 'Ver como lista' : 'Ver en 3D'} onClick={() => setView(view === '3d' ? 'list' : '3d')}><Ico name={view === '3d' ? 'LayoutGrid' : 'Store'} size={20} /></button>}
        <a className="btn icon glass" href="#/buscar" title="Buscar"><Ico name="Search" size={20} /></a>
        <button className="btn icon glass" onClick={() => setMenu(!menu)} aria-label="Menú"><Ico name={menu ? 'X' : 'Menu'} size={20} /></button>
      </div>
      {menu && (
        <div className="menu-sheet glass strong" onClick={() => setMenu(false)}>
          {[['#/', 'Store', 'Entrada del videoclub'], ['#/explorar', 'LayoutGrid', 'Explorar catálogo'], ['#/buscar', 'Search', 'Buscar'], ['#/pato', 'Sparkles', 'Pato elige por ti'], ['#/ruleta', 'Dice5', 'Ruleta'], ['#/club/alquileres', 'Ticket', 'Mis alquileres'], ['#/club', 'User', 'Mi club'], ['#/libre', 'Film', 'Cinemateca libre'], ['#/ajustes', 'Settings', 'Ajustes']].map(([h, i, l]) => (
            <a key={h} href={h} className="menu-item"><Ico name={i} size={20} /><span>{l}</span></a>
          ))}
        </div>
      )}
    </>
  );
}

function View3D({ room, mode, quality }) {
  const ref = useRef(); const r3 = useRef();
  const [ask, setAsk] = useState(false);
  const [picked, setPicked] = useState(null); const [hover, setHover] = useState(null); const [ready, setReady] = useState(false);
  const [dir, setDir] = useState(false); const [counts, setCounts] = useState({}); const [door, setDoor] = useState(0); const [all, setAll] = useState(false);
  const [hint, setHint] = useState(() => { try { return !localStorage.getItem('pc:hint3d'); } catch { return true; } });
  const coarse = useMemo(() => matchMedia('(pointer: coarse)').matches, []);
  useEffect(() => {
    let inst, dead = false;
    // Al volver de una ficha o del reproductor, quedas frente a la misma repisa
    const key = 'pc:pos:' + location.hash.split('?')[0];
    let restore = null; try { const v = JSON.parse(sessionStorage.getItem(key) || 'null'); if (v && Date.now() - v.at < 3 * 3600e3) restore = v; } catch {}
    const save = () => { if (!inst?.cam) return; const c = inst.cam; try { sessionStorage.setItem(key, JSON.stringify({ x: c.tx, z: c.tz, yaw: c.tyaw, pitch: c.tpitch, at: Date.now() })); } catch {} };
    addEventListener('pagehide', save);
    const fonts = document.fonts ? Promise.all(['Bebas Neue', 'Inter', 'Playfair Display'].map((f) => document.fonts.load(`40px "${f}"`).catch(() => {}))) : Promise.resolve();
    Promise.all([import('../three/Store3D.js'), fonts]).then(([{ Store3D }]) => {
      if (dead || !ref.current) return;
      inst = new Store3D(ref.current, {
        mode: mode === 'lobby' ? 'lobby' : 'store', theme: room.theme, units: room.units, title: room.title, subtitle: room.subtitle, quality, logo: 'icons/icon-512-square.png',
        loadUnit: room.loadUnit, spare: [...(room.spare || [])], onPick: setPicked, onUnpick: () => setPicked(null), onDoor: (u) => go(u.href),
        onHover: (it, unit) => setHover(it ? { t: it.title + (it.year ? ` (${it.year})` : '') } : unit ? { t: unit.title, s: unit.subtitle } : null),
        onUnitLoaded: (i, items) => setCounts((c) => ({ ...c, [i]: items.length })),
        onInteract: () => setHint(false), onFocus: setDoor, restore, betterPoster,
      });
      r3.current = inst; setReady(true);
    });
    return () => { dead = true; save(); removeEventListener('pagehide', save); inst?.dispose(); r3.current = null; };
  }, [room, quality]);
  useEffect(() => { if (!hint) try { localStorage.setItem('pc:hint3d', '1'); } catch {} }, [hint]);
  const close = () => { r3.current?.unpick(); setPicked(null); };
  // botones Películas / Series: te llevan a la estantería más cercana de ese tipo
  const goKind = (tv) => {
    const s3 = r3.current; if (!s3) return;
    const all = s3.allItems(); const count = new Map(); all.forEach((x) => { if ((x.it.type === 'tv') === tv) count.set(x.unit, (count.get(x.unit) || 0) + 1); });
    const best = [...count.entries()].sort((a, b) => b[1] - a[1])[0];
    if (best) { s3.goToUnit(best[0]); toast(tv ? 'Las series están en las cajas azules' : 'Las películas están en las cajas negras', tv ? 'Tv' : 'Clapperboard'); }
    else toast(tv ? 'En esta sala no hay series' : 'En esta sala no hay películas', 'Info');
  };
  useEffect(() => { const k = (e) => { if (e.key === 'Escape') { if (picked) close(); else setDir(false); } }; addEventListener('keydown', k); return () => removeEventListener('keydown', k); });
  const hold = (fn) => { let t; const start = (e) => { e.preventDefault(); fn(); t = setInterval(fn, 80); }; const stop = () => clearInterval(t); return { onPointerDown: start, onPointerUp: stop, onPointerLeave: stop, onPointerCancel: stop }; };

  return (
    <>
      <div ref={ref} style={{ position: 'absolute', inset: 0 }} />
      {ready && hint && !picked && (
        <div className="room-hint glass strong">
          <Ico name="Footprints" size={30} />
          <b>{mode === 'lobby' ? 'Bienvenido a Pato Cinema' : 'Bienvenido a la sala'}</b>
          <div className="muted" style={{ fontSize: 14 }}>{coarse ? 'Toca un círculo del suelo para ir ahí y arrastra para mirar alrededor · toca una estantería para acercarte y una cinta para sacarla' : 'Clic en un círculo del suelo para ir ahí y arrastra para mirar 360° (o WASD) · clic en una estantería para acercarte y en una cinta para sacarla'}</div>
          <button className="btn sm primary" style={{ marginTop: 10 }} onClick={() => setHint(false)}>Entendido</button>
        </div>
      )}
      {hover && !picked && <div className="room-hover glass strong"><b>{hover.t}</b>{hover.s && <span className="muted"> · {hover.s}</span>}</div>}
      {!picked && mode !== 'lobby' && (
        <div className="room-bottom glass strong">
          <span className="case-legend" role="group" aria-label="Ir a películas o series">
            <button className="cl peli" onClick={() => goKind(false)} title="Películas: estuches negros de DVD"><span className="cl-ico"><Ico name="Clapperboard" size={18} /></span><b>Películas</b></button>
            <button className="cl serie" onClick={() => goKind(true)} title="Series: estuches azules"><span className="cl-ico"><Ico name="Tv" size={18} /></span><b>Series</b></button>
          </span>
          <button className="btn sm pato-ask-btn" onClick={() => setAsk(true)}><img src="mascot/pato-taquillero.webp" alt="" /> <span className="rb-long">Pregúntale a Pato</span><span className="rb-short">Pato</span></button>
          <button className="btn sm" onClick={() => setDir(true)} aria-label="Directorio"><Ico name="Map" /> <span className="rb-long">Directorio</span></button>
          {coarse && <>
            <button className="btn icon" {...hold(() => r3.current?.turn(0.08))} aria-label="Girar a la izquierda"><Ico name="ChevronLeft" /></button>
            <button className="btn icon" {...hold(() => r3.current?.step(0.25))} aria-label="Avanzar"><Ico name="ChevronUp" /></button>
            <button className="btn icon" {...hold(() => r3.current?.step(-0.25))} aria-label="Retroceder"><Ico name="ChevronDown" /></button>
            <button className="btn icon" {...hold(() => r3.current?.turn(-0.08))} aria-label="Girar a la derecha"><Ico name="ChevronRight" /></button>
          </>}
        </div>
      )}
      {dir && (
        <div className="directory glass strong">
          <div className="between"><h3 className="h2" style={{ fontSize: 26 }}>Directorio</h3><button className="btn icon" onClick={() => setDir(false)}><Ico name="X" /></button></div>
          <Directory room={room} counts={counts} onGo={(i) => { r3.current?.goToUnit(i); setDir(false); }} />
        </div>
      )}
      {ask && <PatoHelp room={room} r3={r3} onClose={() => setAsk(false)} />}
      {picked && <PickCard item={picked} onClose={close} onFlip={() => r3.current?.flip()} />}
    </>
  );
}

// Pato, el dependiente: le preguntas dónde está algo y te lleva hasta la estantería
const norm = (x) => String(x || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
function PatoHelp({ room, r3, onClose }) {
  const [q, setQ] = useState('');
  const [msg, setMsg] = useState('¡Hola! Soy Pato. Dime una película, una serie o un actor y te llevo hasta su estantería. También puedo decirte dónde están las series o las películas.');
  const [res, setRes] = useState([]);
  const units = room?.units || [];
  const shelvesWith = (tv) => {
    const all = r3.current?.allItems() || [];
    const set = new Map(); all.forEach((x) => { if ((x.it.type === 'tv') === tv) set.set(x.unit, (set.get(x.unit) || 0) + 1); });
    return [...set.entries()].sort((a, b) => b[1] - a[1]).map(([i, n]) => ({ unit: i, n }));
  };
  const answer = (text) => {
    const t = norm(text); setRes([]);
    if (!t) return;
    if (/\b(series?|capitulos?|temporadas?)\b/.test(t) && t.split(' ').length <= 5) {
      const l = shelvesWith(true);
      if (!l.length) { setMsg('En esta sala no hay series. Prueba la puerta «Series» del vestíbulo: allí están todas, por géneros e idiomas.'); return; }
      setMsg(`Las series van en cajas azules. Están en ${l.length === 1 ? 'esta estantería' : `estas ${l.length} estanterías`} `);
      setRes(l.slice(0, 8).map((x) => ({ kind: 'unit', unit: x.unit, label: units[x.unit]?.title, sub: `${x.n} series` }))); return;
    }
    if (/\b(peliculas?|pelis?|films?|cine)\b/.test(t) && t.split(' ').length <= 5) {
      const l = shelvesWith(false);
      setMsg(`Las películas van en cajas negras de DVD. Están en ${l.length === 1 ? 'esta estantería' : `estas ${l.length} estanterías`}:`);
      setRes(l.slice(0, 8).map((x) => ({ kind: 'unit', unit: x.unit, label: units[x.unit]?.title, sub: `${x.n} películas` }))); return;
    }
    if (/sorprend|cualquiera|al azar|recomienda/.test(t)) {
      const all = r3.current?.allItems() || []; const x = all[Math.floor(Math.random() * all.length)];
      if (x) { setMsg(`Te recomiendo «${x.it.title}». Te la saco de la estantería.`); go(x.it); } return;
    }
    const words = t.replace(/\b(donde|esta|estan|busco|quiero|ver|la|el|los|las|de|serie|pelicula|hay|tienes|me|una|un)\b/g, ' ').replace(/\s+/g, ' ').trim() || t;
    const all = r3.current?.allItems() || [];
    const hits = all.filter((x) => norm(x.it.title).includes(words) || norm(x.it.show).includes(words) || norm(x.it.originalTitle).includes(words) || (x.it.cast || []).some((c) => norm(c).includes(words)));
    const u = units.map((x, i) => ({ x, i })).filter(({ x }) => norm(x.title).includes(words) || norm(x.subtitle).includes(words));
    if (hits.length) {
      setMsg(hits.length === 1 ? `¡Sí! «${hits[0].it.title}» está en la estantería «${hits[0].title}». Vamos.` : `Encontré ${hits.length}. ¿Cuál buscas?`);
      if (hits.length === 1) go(hits[0].it);
      setRes(hits.slice(0, 8).map((x) => ({ kind: 'item', it: x.it, label: x.it.title, sub: `${x.it.type === 'tv' ? 'Serie' : 'Película'}${x.it.year ? ' · ' + x.it.year : ''} · ${x.title}` }))); return;
    }
    if (u.length) { setMsg('Esa estantería está aquí:'); setRes(u.slice(0, 8).map(({ x, i }) => ({ kind: 'unit', unit: i, label: x.title, sub: x.subtitle }))); return; }
    setMsg(`No la tengo en esta sala. ¿La busco en todo el videoclub?`);
    setRes([{ kind: 'search', label: `Buscar «${text}» en todo el videoclub`, q: text }]);
  };
  const go = (it) => { if (r3.current?.showItem(it.id)) setTimeout(onClose, 400); };
  const pick = (r) => {
    if (r.kind === 'item') go(r.it);
    else if (r.kind === 'unit') { r3.current?.goToUnit(r.unit); onClose(); }
    else location.hash = `#/buscar?q=${encodeURIComponent(r.q)}`;
  };
  return (
    <div className="pato-help glass strong" role="dialog" aria-label="Pregúntale a Pato">
      <div className="ph-head">
        <img src="mascot/pato-taquillero.webp" alt="" className="ph-duck" />
        <p className="ph-bubble">{msg}</p>
        <button className="btn icon" onClick={onClose} aria-label="Cerrar"><Ico name="X" /></button>
      </div>
      <form className="ph-form" onSubmit={(e) => { e.preventDefault(); answer(q); }}>
        <input className="input grow" autoFocus placeholder="Ej.: ¿dónde está The Office?" value={q} onChange={(e) => setQ(e.target.value)} />
        <button className="btn primary" type="submit"><Ico name="Search" size={17} /></button>
      </form>
      <div className="ph-chips">
        {['¿Dónde están las series?', '¿Dónde están las películas?', 'Sorpréndeme'].map((c) => <button key={c} className="chip" onClick={() => { setQ(c); answer(c); }}>{c}</button>)}
      </div>
      {res.length > 0 && <div className="ph-res">{res.map((r, i) => (
        <button key={i} className="ph-r" onClick={() => pick(r)}>
          {r.it?.poster ? <img src={r.it.poster} alt="" /> : <span className="ph-ri"><Ico name={r.kind === 'search' ? 'Search' : 'Library'} size={18} /></span>}
          <span><b>{r.label}</b>{r.sub && <small>{r.sub}</small>}</span>
          <Ico name="ChevronRight" size={18} />
        </button>
      ))}</div>}
    </div>
  );
}

function Directory({ room, counts, onGo }) {
  const [q, setQ] = useState('');
  const list = room.units.map((u, i) => ({ u, i })).filter(({ u }) => !q || u.title.toLowerCase().includes(q.toLowerCase()));
  return (
    <>
      <input className="input" autoFocus placeholder="Buscar estantería…" value={q} onChange={(e) => setQ(e.target.value)} style={{ margin: '10px 0' }} />
      <div className="dir-list">
        {list.map(({ u, i }) => (
          <div key={i} className="dir-item">
            <button onClick={() => onGo(i)}><span className="dot" style={{ background: u.color }} /><b>{u.title}</b><small>{u.items ? `${u.items.length} cintas` : counts[i] != null ? `${counts[i]} cintas` : u.subtitle}</small></button>
            {u.href && <a className="btn sm" href={u.href} title="Entrar a su sala"><Ico name="Store" size={16} /></a>}
          </div>
        ))}
      </div>
    </>
  );
}

function Lobby({ room }) {
  const ref = useRef(); const r3 = useRef(); const [hover, setHover] = useState(null);
  useEffect(() => {
    let inst, dead = false;
    const units = room.units.map((u) => {
      const C = ICONS[u.icon] || ICONS.Store;
      return { ...u, svg: u.image ? null : renderToStaticMarkup(<C size={116} color="#ffffff" strokeWidth={2.2} xmlns="http://www.w3.org/2000/svg" />) };
    });
    const fonts = document.fonts ? Promise.all(['Bebas Neue', 'Inter', 'VT323'].map((f) => document.fonts.load(`40px "${f}"`).catch(() => {}))) : Promise.resolve();
    Promise.all([import('../three/Lobby3D.js'), fonts]).then(([{ Lobby3D }]) => {
      if (dead || !ref.current) return;
      inst = new Lobby3D(ref.current, { units, logo: 'icons/icon-512-square.png', onDoor: (u) => go(u.href), onHover: setHover });
      r3.current = inst;
    });
    return () => { dead = true; inst?.dispose(); r3.current = null; };
  }, [room]);
  return (
    <>
      <div ref={ref} style={{ position: 'absolute', inset: 0 }} />
      <button className="side-arrow l" onClick={() => r3.current?.prev()} aria-label="Sala anterior"><Ico name="ChevronLeft" size={28} /></button>
      <button className="side-arrow r" onClick={() => r3.current?.next()} aria-label="Sala siguiente"><Ico name="ChevronRight" size={28} /></button>
      {hover && <div className="room-hover glass strong"><b>{hover.title}</b><span className="muted"> · {hover.subtitle}</span></div>}
    </>
  );
}

export function PickCard({ item, onClose, onFlip }) {
  const entry = useStore((s) => s.library[item.id]);
  const hasSrc = useStore((s) => (s.sources[item.id] || []).length > 0);
  return (
    <div className="pick-card glass strong">
      <div className="row" style={{ alignItems: 'flex-start', flexWrap: 'nowrap', gap: 14 }}>
        <div style={{ width: 84, flex: 'none', borderRadius: 8, overflow: 'hidden', boxShadow: '0 10px 30px rgba(0,0,0,.5)' }}><Poster item={item} /></div>
        <div className="grow">
          {item.show && <div className="faint" style={{ fontSize: 13, fontWeight: 700, letterSpacing: '.3px', textTransform: 'uppercase', marginBottom: 3 }}>{item.show}</div>}
          <div className="display" style={{ fontSize: 28, lineHeight: 1 }}>{item.title}</div>
          <div className="muted" style={{ fontSize: 14, marginTop: 4 }}>{[item.year, item.tag === 'episode' ? (item.ep ? `Capítulo · T${item.ep.s} E${item.ep.e}` : 'Capítulo de serie') : item.tag === 'special' ? 'Especial de TV' : item.type === 'tv' ? 'Serie' : 'Película', item.job].filter(Boolean).join(' · ')}</div>
          {item.rating ? <div className="row" style={{ marginTop: 6, gap: 4, color: 'var(--beak)', fontWeight: 700 }}><Ico name="Star" size={15} /> {item.rating}<span className="faint" style={{ fontWeight: 500 }}>/10</span></div> : null}
        </div>
        <button className="btn icon" onClick={onClose} aria-label="Devolver a la estantería"><Ico name="X" /></button>
      </div>
      {item.overview && <p className="muted clamp5" style={{ fontSize: 14, marginBottom: 0 }}>{item.overview}</p>}
      <div className="pick-rate">
        <span className="faint">Tu nota</span>
        <Stars value={entry?.rating || 0} onChange={(v) => { rate(item, v); toast('Nota guardada', 'Star'); }} size={24} />
        <a className="btn sm" href={itemWork(item)} onClick={() => { try { sessionStorage.setItem('pc:tab', 'reviews'); } catch {} }}><Ico name="PenLine" size={15} /> {entry?.review?.text ? 'Editar mi reseña' : 'Escribir reseña'}</a>
      </div>
      <div className="pick-actions">
        <a className="btn primary" href={itemWork(item)}><Ico name="Info" /> {item.series ? 'Ver serie' : 'Ver ficha'}</a>
        <a className="btn pink" href={itemPlay(item)}><Ico name="Play" /> {item.free || hasSrc ? 'Reproducir' : 'Ver'}</a>
        <button className={'btn' + (entry?.watchlist ? ' on' : '')} onClick={() => { toggleWatchlist(item); toast(entry?.watchlist ? 'Devuelta a la estantería' : 'Alquilada: está en Mis alquileres', 'Ticket'); }}><Ico name={entry?.watchlist ? 'Check' : 'Ticket'} /> {entry?.watchlist ? 'Alquilada' : 'Alquilar'}</button>
        <button className={'btn' + (entry?.watched?.length ? ' on' : '')} onClick={() => markWatched(item, !entry?.watched?.length)}><Ico name="Eye" /> {entry?.watched?.length ? 'Vista' : 'Ya la vi'}</button>
        <button className="btn icon" onClick={onFlip} title="Girar la caja"><Ico name="Repeat" /></button>
      </div>
    </div>
  );
}

function ListView({ room, mode }) {
  if (mode === 'lobby') return null;
  return (
    <div className="room-list">
      <div className="room-list-inner">
        {room.units.map((u, i) => <ListUnit key={i} u={u} load={room.loadUnit} />)}
      </div>
    </div>
  );
}
function ListUnit({ u, load }) {
  const ref = useRef(); const vis = useInView(ref, '400px'); const [items, setItems] = useState(u.items || null);
  useEffect(() => { if (vis && !items && load) load(u).then((l) => setItems(l.slice(0, 40))).catch(() => setItems([])); }, [vis]);
  return (
    <section ref={ref} className="section" style={{ marginTop: 0 }}>
      <div className="section-head">
        <div className="row" style={{ gap: 10 }}><span className="shelf-sign" style={{ background: u.color }}>{u.title}</span><span className="muted" style={{ fontSize: 13 }}>{u.subtitle}</span></div>
        {u.href && <a className="btn sm" href={u.href}><Ico name="Store" size={16} /> Entrar</a>}
      </div>
      <Shelf items={items} />
    </section>
  );
}
export function Shelf({ items }) {
  const sc = useRef();
  const by = (d) => sc.current?.scrollBy({ left: d * sc.current.clientWidth * 0.85, behavior: 'smooth' });
  return (
    <div className="shelf-wrap">
      <button className="shelf-arrow l" onClick={() => by(-1)} aria-label="Anterior"><Ico name="ChevronLeft" /></button>
      <div className="scroller" ref={sc}>
        {!items ? Array.from({ length: 8 }, (_, i) => <div key={i}><div className="skeleton" style={{ aspectRatio: '2/3' }} /></div>) : items.map((it) => <Tape key={it.id} item={it} />)}
      </div>
      <button className="shelf-arrow r" onClick={() => by(1)} aria-label="Siguiente"><Ico name="ChevronRight" /></button>
    </div>
  );
}
