import { Ico } from '../components/icons.jsx';
import React, { useRef, useState } from 'react';
import { recommend, hasTmdb } from '../lib/catalog.js';
import { GENRES, DECADES, LANGUAGES } from '../data/rooms.js';
import { Icon, Tape, Poster, toast } from '../components/ui.jsx';
import { workPath } from '../lib/router.js';
import { useStore, toggleWatchlist } from '../lib/store.js';

export default function Roulette() {
  const [genre, setGenre] = useState(''); const [decade, setDecade] = useState(''); const [lang, setLang] = useState(''); const [minRating, setMinRating] = useState(0);
  const [type, setType] = useState('movie');
  const [reel, setReel] = useState([]); const [winner, setWinner] = useState(null); const [spinning, setSpinning] = useState(false);
  const track = useRef();
  const lib = useStore((s) => s.library);
  const tm = hasTmdb();

  const spin = async () => {
    setSpinning(true); setWinner(null);
    try {
      const g = GENRES.find((x) => x.key === genre); const d = DECADES.find((x) => x.key === decade);
      let list = await recommend({ type, genres: g ? [type === 'tv' ? g.tmdbTv || g.tmdb : g.tmdb] : undefined, genreKeys: g ? [g.key] : undefined, from: d?.from, to: d?.to, lang, minRating: minRating || undefined, random: true });
      list = list.filter((x) => !lib[x.id]?.watched?.length);
      if (!list.length) { toast('Nada en esa combinación. Afloja algún filtro.', 'Dice5'); setSpinning(false); return; }
      const strip = Array.from({ length: 34 }, (_, i) => list[i % list.length]);
      const win = list[Math.floor(Math.random() * list.length)]; strip[30] = win;
      setReel(strip.map((x, i) => ({ ...x, _k: i })));
      requestAnimationFrame(() => {
        const el = track.current; if (!el) return;
        el.style.transition = 'none'; el.style.transform = 'translateX(0)';
        requestAnimationFrame(() => {
          const card = el.children[30]; const w = el.parentElement.clientWidth;
          const x = card.offsetLeft - w / 2 + card.clientWidth / 2;
          el.style.transition = 'transform 3.6s cubic-bezier(.12,.75,.12,1)'; el.style.transform = `translateX(${-x}px)`;
          setTimeout(() => { setWinner(win); setSpinning(false); }, 3700);
        });
      });
    } catch (e) { toast('Error: ' + e.message, 'AlertTriangle'); setSpinning(false); }
  };

  return (
    <div className="fade-in">
      <div className="between" style={{ marginTop: 10, flexWrap: 'wrap' }}>
        <h1 className="h1">La <span className="grad-text">ruleta</span> del videoclub</h1>
        <a className="btn" href="#/pato"><Icon.spark /> Prefiero que me pregunten</a>
      </div>
      <p className="muted">Elige (o no) algunas características y deja que el azar decida qué cinta te llevas esta noche.</p>
      <div className="glass panel" style={{ marginTop: 16 }}>
        <div className="row" style={{ gap: 12 }}>
          <select className="input" style={{ width: 'auto' }} value={type} onChange={(e) => setType(e.target.value)}><option value="movie">Películas</option><option value="tv">Series</option></select>
          <select className="input" style={{ width: 'auto' }} value={genre} onChange={(e) => setGenre(e.target.value)}><option value="">Cualquier género</option>{GENRES.map((g) => <option key={g.key} value={g.key}>{g.name}</option>)}</select>
          <select className="input" style={{ width: 'auto' }} value={decade} onChange={(e) => setDecade(e.target.value)}><option value="">Cualquier época</option>{DECADES.filter((d) => d.from >= 1910).map((d) => <option key={d.key} value={d.key}>{d.title}</option>)}</select>
          <select className="input" style={{ width: 'auto' }} value={lang} onChange={(e) => setLang(e.target.value)}><option value="">Cualquier idioma</option>{LANGUAGES.filter((l) => l.key !== 'xx').map((l) => <option key={l.key} value={l.key}>{l.name}</option>)}</select>
          {tm && <select className="input" style={{ width: 'auto' }} value={minRating} onChange={(e) => setMinRating(+e.target.value)}><option value={0}>Cualquier nota</option><option value={6}>★ 6+</option><option value={7}>★ 7+</option><option value={8}>★ 8+</option></select>}
          <button className="btn primary" onClick={spin} disabled={spinning}><Icon.dice /> {spinning ? 'Girando…' : '¡Girar!'}</button>
        </div>
      </div>
      {reel.length > 0 && (
        <div className="glass panel" style={{ marginTop: 20, position: 'relative', overflow: 'hidden' }}>
          <div style={{ position: 'absolute', left: '50%', top: 6, bottom: 6, width: 3, background: 'var(--beak)', boxShadow: '0 0 20px var(--beak)', zIndex: 2, transform: 'translateX(-50%)', borderRadius: 3 }} />
          <div className="reel-spin"><div ref={track} style={{ display: 'flex', gap: 14 }}>{reel.map((it) => <div key={it._k} style={{ flex: '0 0 140px' }}><div style={{ borderRadius: 10, overflow: 'hidden', aspectRatio: '2/3' }}><Poster item={it} /></div></div>)}</div></div>
        </div>
      )}
      {winner && (
        <div className="glass strong panel fade-in" style={{ marginTop: 20, display: 'flex', gap: 22, alignItems: 'center', flexWrap: 'wrap' }}>
          <div style={{ width: 160 }}><Tape item={winner} /></div>
          <div className="grow" style={{ minWidth: 220 }}>
            <div className="faint" style={{ fontWeight: 700, letterSpacing: 1.3, fontSize: 12 }}><Ico name="Sparkles" size={20} className="inl" /> ESTA NOCHE TOCA</div>
            <div className="h2">{winner.title}</div>
            <p className="muted" style={{ display: '-webkit-box', WebkitLineClamp: 4, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{winner.overview}</p>
            <div className="row">
              <a className="btn primary" href={workPath(winner.id)}><Icon.film /> Ver ficha</a>
              <button className="btn" onClick={() => { toggleWatchlist(winner); toast('Añadida a pendientes', 'Ticket'); }}><Icon.plus /> Pendiente</button>
              <button className="btn" onClick={spin}><Icon.dice /> Otra vez</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
