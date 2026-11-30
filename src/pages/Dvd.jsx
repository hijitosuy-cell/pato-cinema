import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Ico } from '../components/icons.jsx';
import { useAsync } from '../components/ui.jsx';
import { getWork, saga, seasonsFor, seasonEpisodes, wikiTitles, wdExtras } from '../lib/catalog.js';
import { sparql, qid } from '../lib/wikidata.js';
import { triviaFor } from '../lib/trivia.js';
import { useStore } from '../lib/store.js';
import { workPath, playPath, back, go } from '../lib/router.js';

// Menú de DVD (opcional) para sagas y series, como los de las ediciones de colección:
// fondo en movimiento (tráiler sin sonido o fotogramas que se van fundiendo), el título en grande,
// el pato como cursor, «Episodios» como una tira de película y «Extras» con tráiler y curiosidades.
const hueOf = (s) => { let h = 0; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) | 0; return Math.abs(h) % 360; };

// color dominante del cartel (si el servidor de la imagen lo permite)
function useAccent(src, fallback) {
  const [c, setC] = useState(null);
  useEffect(() => {
    if (!src) return; const im = new Image(); im.crossOrigin = 'anonymous';
    im.onload = () => { try { const cv = document.createElement('canvas'); cv.width = 24; cv.height = 36; const x = cv.getContext('2d'); x.drawImage(im, 0, 0, 24, 36); const d = x.getImageData(0, 0, 24, 36).data; let best = null, bs = -1;
      for (let i = 0; i < d.length; i += 4) { const r = d[i], g = d[i + 1], b = d[i + 2]; const mx = Math.max(r, g, b), mn = Math.min(r, g, b); const sat = mx ? (mx - mn) / mx : 0; const sc = sat * (mx / 255) * (mx > 60 ? 1 : 0.2); if (sc > bs) { bs = sc; best = [r, g, b]; } }
      if (best) setC(`rgb(${best.join(',')})`); } catch { /* imagen sin permiso de lectura */ } };
    im.src = src;
  }, [src]);
  return c || `hsl(${fallback} 85% 60%)`;
}

// Cada saga o serie con su propio estilo de menú, según su género
const LOOKS = [
  ['horror', /terror|horror|slasher|zombi|vampir/i, 'Creepster'],
  ['anim', /anima|anime|infantil|famil|children|cartoon/i, 'Luckiest Guy'],
  ['scifi', /ciencia ficci|science fiction|sci-fi|ciberpunk|cyberpunk|espacial/i, 'Orbitron:wght@700;900'],
  ['fantasy', /fantas|magia|medieval|mitol/i, 'Cinzel Decorative:wght@700'],
  ['western', /western|oeste/i, 'Rye'],
  ['noir', /crimen|crime|policia|negro|noir|thriller|suspens|mafia|gángster|gangster|misterio|mystery/i, 'Special Elite'],
  ['comedy', /comedia|comedy|sitcom/i, 'Bangers'],
  ['epic', /bélic|guerra|war|histór|historical|aventura|adventure|acción|action|superh/i, 'Cinzel:wght@700;900'],
  ['drama', /drama|romance|romántic|musical/i, 'Playfair Display:ital,wght@0,700;1,700'],
];
function lookFor(w, x) {
  if (w?.animated || x?.animated) return LOOKS.find(([k]) => k === 'anim');
  const g = [...(w?.genres || []), ...(x?.genres || []), w?.title || ''].join(' | ');
  return LOOKS.find(([, re]) => re.test(g)) || ['classic', null, null];
}
function useFont(spec) {
  useEffect(() => {
    if (!spec || document.querySelector(`link[data-f="${spec}"]`)) return;
    const l = document.createElement('link'); l.rel = 'stylesheet'; l.dataset.f = spec;
    l.href = `https://fonts.googleapis.com/css2?family=${spec.replace(/ /g, '+')}&display=swap`; document.head.appendChild(l);
  }, [spec]);
}

// Logo oficial de la serie o saga (como en Netflix o en los DVD): si es oscuro se aclara para que se lea sobre el fondo
function Logo({ src, alt, onFail }) {
  const [cls, setCls] = useState('');
  const check = (e) => {
    try {
      const im = e.currentTarget; const cv = document.createElement('canvas'); cv.width = 64; cv.height = 32; const x = cv.getContext('2d'); x.drawImage(im, 0, 0, 64, 32);
      const d = x.getImageData(0, 0, 64, 32).data; let lum = 0, sat = 0, n = 0;
      for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 80) { const r = d[i] / 255, g = d[i + 1] / 255, b = d[i + 2] / 255; const mx = Math.max(r, g, b), mn = Math.min(r, g, b); lum += 0.2126 * r + 0.7152 * g + 0.0722 * b; sat += mx ? (mx - mn) / mx : 0; n++; }
      // logo de colores (Toy Story): se deja tal cual · logo oscuro y sin color (negro, gris): se pasa a blanco
      if (n && lum / n < 0.42 && sat / n < 0.35) setCls(' white');
    } catch { /* sin permiso de lectura: se deja como está */ }
  };
  const [plain, setPlain] = useState(false); // si el servidor no permite leer la imagen, se muestra igual (sin medir el color)
  if (plain) return <img className="dvdm-logo white" src={src} alt={alt} onError={onFail} />;
  return <img className={'dvdm-logo' + cls} src={src} alt={alt} crossOrigin="anonymous" onLoad={check} onError={() => setPlain(true)} />;
}

export default function Dvd({ id }) {
  const w = useAsync(() => getWork(id), [id]);
  const work = w.data;
  const isTv = work?.type === 'tv';
  const sg = useAsync(() => (work && !isTv ? saga(work).catch(() => null) : Promise.resolve(null)), [work?.id]);
  const x = useAsync(() => (work ? wdExtras(work).catch(() => null) : Promise.resolve(null)), [work?.id]);
  const clips = useAsync(() => fetch('seed/clips.json').then((r) => (r.ok ? r.json() : [])).catch(() => []), []);
  const seasons = useAsync(() => (work && isTv ? seasonsFor(work).catch(() => []) : Promise.resolve([])), [work?.id]);
  const [sn, setSn] = useState(null);
  const s = sn ?? seasons.data?.[0]?.n ?? 1;
  const eps = useAsync(() => (work && isTv && seasons.data?.length ? seasonEpisodes(work, s).catch(() => []) : Promise.resolve([])), [work?.id, s, seasons.data?.length]);
  const trivia = useAsync(async () => (work ? triviaFor(await wikiTitles(work, x.data || {})).catch(() => null) : null), [work?.id, x.data]);
  const lib = useStore((st) => st.library);
  const prog = work ? lib[work.id]?.progress : null;

  const films = sg.data?.items || [];
  const videos = work?.videos?.length ? work.videos : x.data?.videos || [];
  // el fondo siempre es video: tráiler de esta obra o, si no tiene, el de otra película de la misma saga
  const sagaYt = useAsync(async () => {
    const ids = films.map((f) => f.wdId).filter(Boolean); if (!ids.length) return [];
    const rows = await sparql(`SELECT ?f ?yt WHERE { VALUES ?f { ${ids.map((i) => 'wd:' + i).join(' ')} } ?f wdt:P1651 ?yt }`, 24 * 7).catch(() => []);
    return ids.map((i) => rows.find((r) => qid(r.f) === i)?.yt).filter(Boolean);
  }, [films.length]);
  const yt = videos[0]?.key || (clips.data || []).find((c) => c.id === work?.id)?.yt || (clips.data || []).find((c) => films.some((f) => f.id === c.id))?.yt || sagaYt.data?.[0] || null;
  const name = isTv ? work?.title : sg.data?.name || work?.title;
  const accent = useAccent(work?.poster, hueOf(name || ''));
  const [look, , font] = lookFor(work, x.data);
  const [logoBad, setLogoBad] = useState(false);
  const logo = logoBad ? null : isTv ? (work?.logo || x.data?.logo) : sg.data?.logo || (films.length < 2 ? work?.logo || x.data?.logo : null);
  useFont(font);
  const fam = font ? `'${font.split(':')[0]}'` : null;

  // fondo: fotogramas de los capítulos o carteles de la saga que se van fundiendo
  const slides = useMemo(() => {
    const l = isTv ? (eps.data || []).map((e) => e.still).filter(Boolean) : films.map((f) => f.posterBig || f.poster).filter(Boolean);
    return [work?.backdrop, ...l].filter(Boolean).slice(0, 12);
  }, [eps.data, films, work?.backdrop, isTv]);
  const [slide, setSlide] = useState(0);
  useEffect(() => { if (slides.length < 2) return; const t = setInterval(() => setSlide((v) => (v + 1) % slides.length), 5200); return () => clearInterval(t); }, [slides.length]);

  const items = useMemo(() => [
    ['play', prog?.s ? `Continuar T${prog.s}·E${prog.e}` : 'Reproducir'],
    isTv ? ['eps', 'Episodios'] : ['films', `Las ${films.length} películas`],
    ['extras', 'Extras'],
    ['info', 'Ficha completa'],
  ], [isTv, films.length, prog?.s, prog?.e]);
  const [sel, setSel] = useState(0);
  const [panel, setPanel] = useState(null);
  const [trailer, setTrailer] = useState(false);
  const btns = useRef([]);
  const [cur, setCur] = useState({ top: 0, h: 0 });
  useEffect(() => { const b = btns.current[sel]; if (b) setCur({ top: b.offsetTop, h: b.offsetHeight }); }, [sel, items, work]);

  const doItem = (k) => {
    if (k === 'play') {
      if (isTv) go(playPath(work.id, prog?.s ? `?s=${prog.s}&e=${prog.e}` : `?s=${s}&e=1`));
      else go(playPath((films.find((f) => f.id === work.id) || films[0] || work).id));
    } else if (k === 'info') go(workPath(work.id));
    else setPanel(k);
  };
  useEffect(() => {
    const key = (e) => {
      if (trailer) { if (e.key === 'Escape') setTrailer(false); return; }
      if (panel) { if (e.key === 'Escape' || e.key === 'Backspace') setPanel(null); return; }
      if (e.key === 'ArrowDown') { e.preventDefault(); setSel((v) => (v + 1) % items.length); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); setSel((v) => (v - 1 + items.length) % items.length); }
      else if (e.key === 'Enter') doItem(items[sel][0]);
      else if (e.key === 'Escape') back(workPath(id));
    };
    addEventListener('keydown', key); return () => removeEventListener('keydown', key);
  });

  if (w.loading || !work) return <div className="dvdm" style={{ '--dv': '#ffd25a' }} />;
  return (
    <div className={`dvdm look-${look}`} style={{ '--dv': accent, ...(fam ? { '--dvf': fam } : {}) }}>
      <div className="dvdm-bg" aria-hidden="true">
        {yt ? <iframe title="" allow="autoplay; encrypted-media" src={`https://www.youtube-nocookie.com/embed/${yt}?autoplay=1&mute=1&controls=0&loop=1&playlist=${yt}&modestbranding=1&rel=0&playsinline=1&iv_load_policy=3&start=15`} />
          : slides.map((u, i) => <div key={u} className={'dvdm-slide' + (i === slide ? ' on' : '')} style={{ backgroundImage: `url("${u}")` }} />)}
        {!yt && !slides.length && <div className="dvdm-slide on" style={{ backgroundImage: `url("${work.posterBig || work.poster}")` }} />}
        <i className="dvdm-tint" /><i className="dvdm-sweep" /><i className="dvdm-grain" /><i className="dvdm-fx" />
      </div>

      <button className="btn icon glass dvdm-close" onClick={() => back(workPath(id))} aria-label="Volver"><Ico name="ChevronLeft" size={22} /></button>

      <main className="dvdm-main">
        <div className="dvdm-head">
          <small>{isTv ? `Serie${seasons.data?.length ? ` · ${seasons.data.length} temporadas` : ''}` : `Colección · ${films.length} películas`}</small>
          {logo ? <h1 className="has-logo"><Logo src={logo} alt={name} onFail={() => setLogoBad(true)} /></h1> : <h1>{name}</h1>}
          {(work.tagline || work.year) && <p>{work.tagline || `${work.year}${films.length > 1 ? `–${films[films.length - 1].year || ''}` : ''}`}</p>}
        </div>
        <nav className="dvdm-menu" aria-label="Menú">
          <span className="dvdm-cursor" style={{ transform: `translateY(${cur.top}px)`, height: cur.h }}><img src="mascot/pato-sillon.webp" alt="" /></span>
          {items.map(([k, l], i) => (
            <button key={k} ref={(b) => { btns.current[i] = b; }} className={'dvdm-opt' + (i === sel ? ' on' : '')} onMouseEnter={() => setSel(i)} onFocus={() => setSel(i)} onClick={() => doItem(k)}>{l}</button>
          ))}
        </nav>
      </main>

      {panel && (
        <section className="dvdm-panel" role="dialog" aria-label={panel}>
          <div className="dvdm-ph"><button className="btn icon glass" onClick={() => setPanel(null)} aria-label="Volver al menú"><Ico name="ChevronLeft" size={20} /></button><h2>{panel === 'eps' ? 'Episodios' : panel === 'films' ? 'Las películas' : 'Extras'}</h2></div>

          {panel === 'eps' && (<>
            {(seasons.data || []).length > 1 && <div className="dvdm-seasons">{seasons.data.map((x0) => <button key={x0.n} className={x0.n === s ? 'on' : ''} onClick={() => setSn(x0.n)}>Temporada {x0.n}</button>)}</div>}
            <div className="dvdm-strip">
              {(eps.data || []).map((e) => (
                <a key={e.n} className="dvdm-frame" href={playPath(work.id, `?s=${s}&e=${e.n}`)}>
                  <span className="dvdm-shot">{e.still ? <img src={e.still} alt="" loading="lazy" /> : <b>{e.n}</b>}<i>{e.n}</i></span>
                  <b>{e.title || `Episodio ${e.n}`}</b><small>{[e.runtime ? `${e.runtime} min` : null, e.date?.slice(0, 4)].filter(Boolean).join(' · ')}</small>
                </a>
              ))}
              {eps.loading && <p className="dvdm-wait">Buscando los capítulos…</p>}
            </div>
          </>)}

          {panel === 'films' && (
            <div className="dvdm-strip films">
              {films.map((f, i) => (
                <a key={f.id} className={'dvdm-frame poster' + (f.id === work.id ? ' cur' : '')} href={workPath(f.id)}>
                  <span className="dvdm-shot"><img src={f.poster} alt="" loading="lazy" /><i>{i + 1}</i></span>
                  <b>{f.title}</b><small>{f.year || ''}</small>
                </a>
              ))}
            </div>
          )}

          {panel === 'extras' && (
            <div className="dvdm-extras">
              {yt && <button className="dvdm-x" onClick={() => setTrailer(true)}><Ico name="Film" size={22} /><b>Tráiler</b><small>Con sonido, a pantalla completa</small></button>}
              <a className="dvdm-x" href={workPath(work.id)}><Ico name="Users" size={22} /><b>Reparto y equipo</b><small>Quién hizo la música, el vestuario, el maquillaje…</small></a>
              {(trivia.data?.list || []).slice(0, 4).map((t, i) => (
                <div key={i} className="dvdm-trivia"><b>{t.title}</b><p>{(t.paras || [])[0]?.slice(0, 360)}{(t.paras || [])[0]?.length > 360 ? '…' : ''}</p></div>
              ))}
              {trivia.loading && <p className="dvdm-wait">Buscando curiosidades…</p>}
            </div>
          )}
        </section>
      )}

      {trailer && yt && (
        <div className="dvdm-tr" onClick={() => setTrailer(false)}>
          <iframe title="Tráiler" allow="autoplay; encrypted-media; fullscreen" allowFullScreen src={`https://www.youtube-nocookie.com/embed/${yt}?autoplay=1&rel=0&hl=es&cc_lang_pref=es&cc_load_policy=1`} />
        </div>
      )}
    </div>
  );
}
