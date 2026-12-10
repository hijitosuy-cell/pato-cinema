import { findDownload } from '../lib/offline.js';
import React, { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { generatedCover } from '../three/painters.js';
import { workPath, personPath, itemWork } from '../lib/router.js';
import { useStore, getState } from '../lib/store.js';
import { Ico } from './icons.jsx';

// ——— Iconos (SVG inline) ———
const P = { fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round', viewBox: '0 0 24 24' };
export const Icon = {
  home: () => <svg {...P}><path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" /></svg>,
  rooms: () => <svg {...P}><rect x="3" y="4" width="5" height="16" rx="1" /><rect x="10" y="4" width="5" height="16" rx="1" /><path d="m17 5 4 1-3 14-4-1" /></svg>,
  search: () => <svg {...P}><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>,
  user: () => <svg {...P}><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></svg>,
  gear: () => <svg {...P}><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" /></svg>,
  play: () => <svg viewBox="0 0 24 24" fill="currentColor"><path d="M7 4.5v15a1 1 0 0 0 1.5.86l12.5-7.5a1 1 0 0 0 0-1.72L8.5 3.64A1 1 0 0 0 7 4.5z" /></svg>,
  pause: () => <svg viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="4" width="4" height="16" rx="1" /><rect x="14" y="4" width="4" height="16" rx="1" /></svg>,
  plus: () => <svg {...P}><path d="M12 5v14M5 12h14" /></svg>,
  check: () => <svg {...P}><path d="m5 12 5 5L20 7" /></svg>,
  back: () => <svg {...P}><path d="M15 18 9 12l6-6" /></svg>,
  close: () => <svg {...P}><path d="M18 6 6 18M6 6l12 12" /></svg>,
  dice: () => <svg {...P}><rect x="3" y="3" width="18" height="18" rx="4" /><circle cx="8.5" cy="8.5" r="1.2" fill="currentColor" /><circle cx="15.5" cy="15.5" r="1.2" fill="currentColor" /><circle cx="12" cy="12" r="1.2" fill="currentColor" /></svg>,
  spark: () => <svg {...P}><path d="M12 3v4M12 17v4M3 12h4M17 12h4M5.6 5.6l2.8 2.8M15.6 15.6l2.8 2.8M5.6 18.4l2.8-2.8M15.6 8.4l2.8-2.8" /></svg>,
  grid: () => <svg {...P}><rect x="3" y="3" width="7" height="7" rx="1.5" /><rect x="14" y="3" width="7" height="7" rx="1.5" /><rect x="3" y="14" width="7" height="7" rx="1.5" /><rect x="14" y="14" width="7" height="7" rx="1.5" /></svg>,
  cube: () => <svg {...P}><path d="M12 2 3 7v10l9 5 9-5V7z" /><path d="M3 7l9 5 9-5M12 12v10" /></svg>,
  full: () => <svg {...P}><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" /></svg>,
  tv: () => <svg {...P}><rect x="2" y="6" width="20" height="14" rx="3" /><path d="m8 2 4 4 4-4" /></svg>,
  cc: () => <svg {...P}><rect x="2" y="5" width="20" height="14" rx="3" /><path d="M10 10.5a2 2 0 1 0 0 3M17 10.5a2 2 0 1 0 0 3" /></svg>,
  vol: () => <svg {...P}><path d="M11 5 6 9H2v6h4l5 4zM15.5 8.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14" /></svg>,
  mute: () => <svg {...P}><path d="M11 5 6 9H2v6h4l5 4zM22 9l-6 6M16 9l6 6" /></svg>,
  rew: () => <svg {...P}><path d="M3 12a9 9 0 1 0 3-6.7L3 8" /><path d="M3 3v5h5" /><text x="8.2" y="15.5" fontSize="7" fill="currentColor" stroke="none" fontFamily="Inter" fontWeight="700">10</text></svg>,
  fwd: () => <svg {...P}><path d="M21 12a9 9 0 1 1-3-6.7L21 8" /><path d="M21 3v5h-5" /><text x="8.2" y="15.5" fontSize="7" fill="currentColor" stroke="none" fontFamily="Inter" fontWeight="700">10</text></svg>,
  pip: () => <svg {...P}><rect x="2" y="4" width="20" height="16" rx="2" /><rect x="12" y="11" width="8" height="7" rx="1" fill="currentColor" /></svg>,
  dl: () => <svg {...P}><path d="M12 3v12M7 10l5 5 5-5M4 21h16" /></svg>,
  link: () => <svg {...P}><path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7" /></svg>,
  film: () => <svg {...P}><rect x="2" y="3" width="20" height="18" rx="2" /><path d="M7 3v18M17 3v18M2 8h5M2 16h5M17 8h5M17 16h5M2 12h20" /></svg>,
  trophy: () => <svg {...P}><path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0zM17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3" /></svg>,
  list: () => <svg {...P}><path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01" /></svg>,
  eye: () => <svg {...P}><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" /><circle cx="12" cy="12" r="3" /></svg>,
  settings2: () => <svg {...P}><path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0" /><circle cx="16" cy="6" r="2" /><circle cx="10" cy="12" r="2" /><circle cx="18" cy="18" r="2" /></svg>,
  left: () => <svg {...P}><path d="m15 18-6-6 6-6" /></svg>,
  right: () => <svg {...P}><path d="m9 18 6-6-6-6" /></svg>,
  up: () => <svg {...P}><path d="m18 15-6-6-6 6" /></svg>,
  down: () => <svg {...P}><path d="m6 9 6 6 6-6" /></svg>,
  flip: () => <svg {...P}><path d="M21 12a9 9 0 0 1-15 6.7L3 16M3 12a9 9 0 0 1 15-6.7L21 8M21 3v5h-5M3 21v-5h5" /></svg>,
};

// ——— Hooks ———
export function useAsync(fn, deps) {
  const [st, set] = useState({ loading: true, data: null, error: null });
  useEffect(() => {
    let alive = true; set((s) => ({ ...s, loading: true, error: null }));
    Promise.resolve().then(fn).then((data) => alive && set({ loading: false, data, error: null })).catch((error) => { console.warn(error); alive && set({ loading: false, data: null, error }); });
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return st;
}

// ——— Toasts ———
let toasts = []; const tsubs = new Set();
export function toast(msg, icon = 'Info', ms = 3200) {
  const id = Math.random(); toasts = [...toasts, { id, msg, icon }]; tsubs.forEach((f) => f());
  setTimeout(() => { toasts = toasts.filter((t) => t.id !== id); tsubs.forEach((f) => f()); }, ms);
}
export function Toasts() {
  const list = useSyncExternalStore((f) => { tsubs.add(f); return () => tsubs.delete(f); }, () => toasts);
  return <div className="toasts">{list.map((t) => <div key={t.id} className="toast glass strong"><Ico name={t.icon} size={18} />{t.msg}</div>)}</div>;
}

// ——— Portada con respaldo generado ———
const coverCache = new Map();
export function coverFor(item) {
  const k = item.id;
  if (!coverCache.has(k)) coverCache.set(k, generatedCover(item.title, item.year, ['#2b1055', '#ff3d7f', '#ffb627'], 'Pato Cinema').toDataURL('image/jpeg', 0.8));
  return coverCache.get(k);
}
export function Poster({ item, big, className = '', style }) {
  const [err, setErr] = useState(false); const [wide, setWide] = useState(false); const [alt, setAlt] = useState(null); const tried = useRef(false);
  // Sin portada (o portada rota): se busca el cartel original en TMDB, Wikidata o Wikipedia
  useEffect(() => {
    if ((item.poster && !err) || alt || tried.current) return; tried.current = true; let off = false;
    import('../lib/catalog.js').then((m) => m.betterPoster(item)).then((u) => { if (!off && u) { setAlt(u); setErr(false); } }).catch(() => {});
    return () => { off = true; };
  }, [item.id, err]);
  const src = alt || (!err && (big ? item.posterBig || item.poster : item.poster));
  // Si la imagen no es un cartel vertical (foto apaisada, logo…), se muestra entera en vez de recortarla
  return <img className={className + (wide ? ' wide' : '')} style={style} loading="lazy" decoding="async" alt={item.title} src={src || coverFor(item)} onError={() => { if (alt) setAlt(null); setErr(true); }} onLoad={(e) => { const im = e.currentTarget; if (im.naturalWidth / im.naturalHeight > 0.82) setWide(true); }} />;
}

const PLAY = { set: new Set(), subs: new Set() };
// lo que se puede ver en la app, más lo que subiste a tu videoteca (asociado a su obra)
const loadPlay = () => Promise.all([import('../lib/catalog.js').then((m) => m.playableIds()), import('../lib/videoteca.js').then((m) => m.ownedIds()).catch(() => new Set())])
  .then(([a, b]) => { PLAY.set = new Set([...a, ...b]); PLAY.subs.forEach((f) => f()); }).catch(() => {});
loadPlay(); import('../lib/videoteca.js').then((m) => m.onVideoteca(loadPlay)).catch(() => {});
const usePlayable = (item) => useSyncExternalStore((f) => { PLAY.subs.add(f); return () => PLAY.subs.delete(f); }, () => !!((item.iaId && (item.es || item.lang === 'es' || PLAY.set.has('ia:' + item.iaId))) || (item.free && !item.iaId) || item.yt?.length || item.watch?.length || PLAY.set.has(item.id) || (item.wdId && PLAY.set.has('wd-' + item.wdId))));

export function Tape({ item, sub, href }) {
  const canPlay = usePlayable(item);
  const entry = useStore((s) => s.library[item.id]);
  const prog = entry?.progress && entry.progress.d ? entry.progress.t / entry.progress.d : 0;
  const mine = useStore((s) => (s.sources[item.id] || []).length > 0);
  const home = useMemo(() => !!findDownload(item.id), [item.id]);
  return (
    <a className={"tape fade-in" + (canPlay ? " can-play" : "")} href={href || itemWork(item)} title={item.show ? `${item.show}: ${item.title}` : item.title}>
      <div className="case">
        <Poster item={item} />
        <ScoreBadge item={item} />
        {item.type === 'tv' && <span className={'kind-badge' + (item.tag === 'episode' ? ' ep' : '')}>{item.tag === 'episode' ? 'CAPÍTULO' : 'SERIE'}</span>}
        {item.es ? <span className="es-badge" title="En español o con subtítulos en español">ESP</span> : item.lang === 'mute' ? <span className="es-badge mute" title="Cine mudo o sin diálogos: se entiende sin idioma">MUDO</span> : item.lang === 'en' ? <span className="es-badge en" title="En inglés y sin subtítulos en español">INGLÉS</span> : null}
        {(home || mine) && <span className="own-badge" title={home ? 'Descargada: se ve sin internet' : 'La cargaste tú'}><Ico name={home ? 'HardDriveDownload' : 'FolderOpen'} size={12} /> {home ? 'EN CASA' : 'TUYA'}</span>}
        {entry?.watched?.length ? <span className="badge gold">✓ VISTA</span> : canPlay ? <span className="badge play" title="Se ve completa dentro de Pato Cinema"><Ico name="Play" size={11} /> VER YA</span> : entry?.watchlist ? <span className="badge"><Ico name="Ticket" size={20} className="inl" /> PENDIENTE</span> : null}
        {prog > 0.01 && prog < 0.97 && <div className="progress-mini"><i style={{ width: `${prog * 100}%` }} /></div>}
      </div>
      <div className="meta">
        <div className="t">{item.title}</div>
        <div className="s">{canPlay && <b className="s-play">▶ Se ve aquí · </b>}{sub ?? [item.year, item.type === 'tv' ? 'Serie' : null, item.job].filter(Boolean).join(' · ')}</div>
      </div>
    </a>
  );
}

export function Row({ title, sub, items, loading, action, col }) {
  if (!loading && (!items || !items.length)) return null;
  return (
    <section className="section">
      <div className="section-head">
        <div><h2 className="h2">{title}</h2>{sub && <p>{sub}</p>}</div>
        {action}
      </div>
      <div className="scroller" style={col ? { '--col': col } : undefined}>
        {loading ? Array.from({ length: 8 }, (_, i) => <div key={i}><div className="skeleton" style={{ aspectRatio: '2/3' }} /><div className="skeleton" style={{ height: 14, marginTop: 10, width: '80%' }} /></div>)
          : items.map((it) => <Tape key={it.id} item={it} />)}
      </div>
    </section>
  );
}

export function PersonCard({ p }) {
  const initials = (p.name || '?').split(' ').map((x) => x[0]).slice(0, 2).join('');
  const href = p.id ? personPath(p.id) : personPath('n-' + encodeURIComponent(p.name));
  return (
    <a className="person" href={href}>
      <div className="ph">{p.photo ? <img src={p.photo} alt={p.name} loading="lazy" /> : initials}</div>
      <div className="nm">{p.name}</div>
      {p.role && <div className="rl">{p.role}</div>}
    </a>
  );
}

export function Score({ value, max = 10, label, size }) {
  const p = Math.max(0, Math.min(100, (value / max) * 100));
  const c = p >= 75 ? '#34d399' : p >= 60 ? '#ffb627' : '#ff5c7a';
  return (
    <div className="row" style={{ gap: 10 }}>
      <div className="score" style={{ '--p': p, '--c': c, ...(size ? { width: size, height: size } : {}) }}><span>{max === 10 ? Number(value).toFixed(1) : value}</span></div>
      {label && <div style={{ fontSize: 13, lineHeight: 1.25 }} className="muted">{label}</div>}
    </div>
  );
}

export function Stars({ value = 0, onChange, size }) {
  const [hover, setHover] = useState(null);
  const v = hover ?? value; // 0-10
  return (
    <div className="stars" onMouseLeave={() => setHover(null)}>
      {[1, 2, 3, 4, 5].map((i) => {
        const full = v >= i * 2, half = !full && v >= i * 2 - 1;
        return (
          <button key={i} style={size ? { fontSize: size } : undefined} className={full ? 'on' : half ? 'half' : ''}
            onMouseMove={(e) => { const r = e.currentTarget.getBoundingClientRect(); setHover(e.clientX - r.left < r.width / 2 ? i * 2 - 1 : i * 2); }}
            onClick={(e) => { const r = e.currentTarget.getBoundingClientRect(); const nv = e.clientX - r.left < r.width / 2 ? i * 2 - 1 : i * 2; onChange?.(nv === value ? 0 : nv); }}
            aria-label={`${i} estrellas`}>★</button>
        );
      })}
    </div>
  );
}

export function Loader({ text = 'Rebobinando la cinta…' }) {
  return <div className="vhs-loader" style={{ padding: 40 }}><div className="cass"><i /><i /></div><div className="muted">{text}</div></div>;
}

export function Modal({ children, onClose, className = 'modal glass strong' }) {
  useEffect(() => { const k = (e) => e.key === 'Escape' && onClose(); addEventListener('keydown', k); return () => removeEventListener('keydown', k); }, [onClose]);
  return <div className="modal-back" onClick={onClose}><div className={className} onClick={(e) => e.stopPropagation()}>{children}</div></div>;
}

export function Door({ href, kicker, name, css, icon, img, peek }) {
  const ref = useRef(); const vis = useInView(ref, '100px'); const [posters, setPosters] = useState([]);
  useEffect(() => { if (vis && peek) import('../lib/catalog.js').then((c) => c.seedPeek(peek[0], peek[1])).then(setPosters); }, [vis]);
  return (
    <a ref={ref} className="door" href={href} style={{ '--door': img ? `url(${img}) center/cover, ${css}` : css }}>
      {posters.length > 0 && <div className="door-fan">{posters.map((p, i) => <img key={p} src={p} alt="" loading="lazy" style={{ '--i': i }} />)}</div>}
      {icon && !posters.length && <span className="ic"><Ico name={icon} size={28} /></span>}
      <span className="k">{kicker}</span>
      <span className="n">{name}</span>
    </a>
  );
}

export const fmtTime = (s) => { if (!isFinite(s)) return '0:00'; s = Math.floor(s); const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = s % 60; return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(x).padStart(2, '0'); };
export const fmtMoney = (m) => m ? new Intl.NumberFormat('es', { style: 'currency', currency: m.unit || 'USD', maximumFractionDigits: 0, notation: m.amount > 1e7 ? 'compact' : 'standard' }).format(m.amount) : null;
export const fmtRuntime = (min) => min ? `${Math.floor(min / 60) ? Math.floor(min / 60) + ' h ' : ''}${min % 60} min` : null;

export function useInView(ref, margin = '200px') {
  const [v, setV] = useState(false);
  useEffect(() => { if (!ref.current) return; const o = new IntersectionObserver(([e]) => e.isIntersecting && (setV(true), o.disconnect()), { rootMargin: margin }); o.observe(ref.current); return () => o.disconnect(); }, []);
  return v;
}
export function Lazy({ children, h = 300 }) { const r = useRef(); const v = useInView(r); return <div ref={r} style={v ? undefined : { minHeight: h }}>{v && children}</div>; }
export { useMemo };

/** Dónde ver una obra gratis y legalmente (o en tu plataforma): búsqueda directa en servicios oficiales */
export function LegalLinks({ work, compact }) {
  // enlaces directos a la obra (Tubi, Plex…) cuando se conocen
  const [dl, setDl] = useState({});
  useEffect(() => { let on = true; import('../lib/catalog.js').then((m) => m.deepLinks(work)).then((d) => on && setDl(d || {})).catch(() => {}); return () => { on = false; }; }, [work.id]);
  const region = (getState().settings.region || 'ES').toLowerCase();
  const q = encodeURIComponent(work.originalTitle || work.title || '');
  const jwPath = ['es', 'mx', 'ar', 'co', 'cl', 'pe', 'uy', 'ec', 've', 'bo', 'py', 'cr', 'gt', 'hn', 'sv', 'ni', 'pa', 'do'].includes(region) ? `${region}/buscar` : region === 'us' || region === 'gb' ? `${region}/search` : `${region}/search`;
  const qes = encodeURIComponent(work.esTitle || work.title || work.originalTitle || '');
  const links = [
    { k: 'vix', name: 'ViX', note: 'Gratis · películas y series dobladas al español', url: `https://vix.com/es-es/search?q=${qes}`, icon: 'Languages' },
    { k: 'pluto', name: 'Pluto TV', note: 'Gratis · canales y cine en español', url: `https://pluto.tv/latam/search/details/?query=${qes}`, icon: 'Tv' },
    { k: 'jw', name: 'JustWatch', note: 'Dónde verla en español (gratis o en tus plataformas)', url: `https://www.justwatch.com/${jwPath}?q=${q}`, icon: 'Search' },
    { k: 'tubi', name: 'Tubi', note: 'Gratis con anuncios', url: dl.tubi || `https://tubitv.com/search/${q}`, icon: 'Tv', direct: !!dl.tubi },
    { k: 'plex', name: 'Plex', note: 'Gratis con anuncios', url: dl.plex || `https://watch.plex.tv/search?q=${q}`, icon: 'Play', direct: !!dl.plex },
  ];
  return (
    <div className={'legal-links' + (compact ? ' compact' : '')}>
      {links.map((l) => (
        <a key={l.k} className="legal-link" href={l.url} target="_blank" rel="noreferrer">
          <span className="ll-ico"><Ico name={l.icon} size={18} /></span>
          <span className="ll-t"><b>{l.name}</b><small>{l.direct ? 'Abre directamente esta obra' : l.note}</small></span>
          <Ico name="ExternalLink" size={15} />
        </a>
      ))}
    </div>
  );
}

/** Subtítulos siempre en 2 líneas como mucho: cada línea no se parte y, si no entra en el ancho
 *  (celular en vertical), la letra se achica lo justo hasta que entre. */
export function SubLines({ text, className = '', lines }) {
  const ref = useRef();
  const parts = lines || [text];
  React.useLayoutEffect(() => {
    const el = ref.current; if (!el) return;
    const spans = [...el.children]; spans.forEach((s) => { s.style.fontSize = ''; });
    const fit = () => {
      const max = el.clientWidth; if (!max) return;
      for (const s of spans) {
        let fs = parseFloat(getComputedStyle(s).fontSize);
        while (s.scrollWidth > max && fs > 10) { fs -= 1; s.style.fontSize = fs + 'px'; }
      }
      // todas las líneas con el mismo tamaño (el más chico)
      const min = Math.min(...spans.map((s) => parseFloat(getComputedStyle(s).fontSize)));
      spans.forEach((s) => { s.style.fontSize = min + 'px'; });
    };
    fit();
  }, [parts.join('\n')]);
  return <div ref={ref} className={className} aria-live="off">{parts.map((l, i) => <span key={i}>{l}</span>)}</div>;
}

// Puntaje en la portada: puntos del 1 al 10 (promedio de IMDb, Metacritic, Letterboxd, TMDB…) y de dónde salen.
// Rotten Tomatoes (% de críticas a favor) solo si no hay ninguna otra nota.
let _cat = null; const cat = () => (_cat ||= import('../lib/catalog.js'));
export function useScores(item) {
  const [sc, setSc] = useState(null);
  useEffect(() => { let on = true; cat().then((m) => m.itemScores(item)).then((r) => on && setSc(r)); return () => { on = false; }; }, [item.id, item.wdId]);
  return sc;
}
export function ScoreBadge({ item }) {
  const sc = useScores(item);
  const [short, setShort] = useState(null);
  useEffect(() => { cat().then((m) => setShort(m.SCORE_SHORT)); }, []);
  if (!sc || !short) return null;
  const isPts = sc.pts != null; const v10 = isPts ? sc.pts : sc.rt / 10;
  const tag = sc.tags.slice(0, 2).map((t) => short[t] || t).join('·');
  return (
    <span className={'score-badge ' + (v10 >= 7.5 ? 'hi' : v10 >= 6 ? 'mid' : 'lo')} title={'Puntos del 1 al 10 · ' + sc.all.map((x) => `${x.src}: ${(x.v / 10).toFixed(1).replace('.', ',')}`).join(' · ')}>
      <i>{tag}</i>{v10.toFixed(1).replace('.', ',')}
    </span>
  );
}

// En la ficha: los puntos de cada sitio, tal como los da cada uno, y el promedio en puntos del 1 al 10
const SC_MAX = { IMDb: '/10', Metacritic: '/100', 'Rotten Tomatoes': '', Letterboxd: '/5', TMDB: '/10', TVMaze: '/10', AllMovie: '/5', 'Roger Ebert': '/4' };
export function AllScores({ item, votes }) {
  const sc = useScores(item);
  if (!sc) return null;
  const pts = sc.pts ?? sc.rt / 10;
  const c = pts >= 7.5 ? '#34d399' : pts >= 6 ? '#ffb627' : '#ff5c7a';
  return (
    <div className="sc-board">
      {(
        <div className="sc-main" style={{ '--c': c, '--p': pts * 10 }}>
          <span className="sc-ring"><b>{pts.toFixed(1).replace('.', ',')}</b></span>
          <span className="sc-main-t"><b>Puntos</b><small>del 1 al 10 · {sc.label}</small></span>
        </div>
      )}
      <div className="sc-sites">
        {sc.all.map((s) => (
          <div key={s.src} className="sc-site" title={`En ${s.src}: ${s.txt}${SC_MAX[s.src] || (s.src === 'Rotten Tomatoes' ? '% de críticos a favor' : '')}`}>
            <b>{(s.v / 10).toFixed(1).replace('.', ',')}<small>/10</small></b>
            <span>{s.src}{s.src === 'TMDB' && votes ? ` · ${votes.toLocaleString('es')}` : ''}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
