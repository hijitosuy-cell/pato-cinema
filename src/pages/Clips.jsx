import React, { useEffect, useRef, useState } from 'react';
import { Ico } from '../components/icons.jsx';
import { Loader, useAsync } from '../components/ui.jsx';
import { itemWork, back } from '../lib/router.js';

// Clips: tráileres en vertical, uno por pantalla, como en las apps de video. Deslizás y cada uno te lleva a su ficha.
export default function Clips() {
  const d = useAsync(() => fetch('seed/clips.json').then((r) => (r.ok ? r.json() : [])), []);
  const [cur, setCur] = useState(0);
  const [sound, setSound] = useState(false);
  const box = useRef(); const frames = useRef({});
  useEffect(() => {
    const el = box.current; if (!el) return;
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting && e.intersectionRatio > 0.6) setCur(+e.target.dataset.i); }), { root: el, threshold: [0.6] });
    el.querySelectorAll('.clip').forEach((c) => io.observe(c)); return () => io.disconnect();
  }, [d.data]);
  useEffect(() => { const k = (e) => { if (e.key === 'ArrowDown') box.current?.scrollBy({ top: innerHeight, behavior: 'smooth' }); if (e.key === 'ArrowUp') box.current?.scrollBy({ top: -innerHeight, behavior: 'smooth' }); }; addEventListener('keydown', k); return () => removeEventListener('keydown', k); }, []);
  const cmd = (i, func) => frames.current[i]?.contentWindow?.postMessage(JSON.stringify({ event: 'command', func, args: [] }), '*');
  useEffect(() => { cmd(cur, sound ? 'unMute' : 'mute'); }, [sound, cur]);
  if (d.loading) return <div className="clips-page"><Loader text="Rebobinando los clips…" /></div>;
  const list = d.data || [];
  return (
    <div className="clips-page">
      <button className="btn icon glass clips-back" onClick={() => back('#/buscar')} aria-label="Volver"><Ico name="ChevronLeft" size={22} /></button>
      <button className="btn icon glass clips-sound" onClick={() => { setSound((s) => !s); }} aria-label={sound ? 'Silenciar' : 'Activar sonido'}><Ico name={sound ? 'Volume2' : 'VolumeX'} size={20} /></button>
      <div className="clips" ref={box}>
        {list.map((c, i) => (
          <section key={c.id} className="clip" data-i={i}>
            <div className="clip-bg" style={{ backgroundImage: `url("${c.poster}")` }} />
            {Math.abs(i - cur) <= 1 && (
              <iframe ref={(f) => { frames.current[i] = f; }} className={'clip-yt' + (i === cur ? ' on' : '')} title={c.title} allow="autoplay; encrypted-media"
                src={`https://www.youtube-nocookie.com/embed/${c.yt}?autoplay=${i === cur ? 1 : 0}&mute=${sound && i === cur ? 0 : 1}&controls=0&rel=0&playsinline=1&loop=1&playlist=${c.yt}&modestbranding=1&iv_load_policy=3&enablejsapi=1&hl=es&cc_lang_pref=es&cc_load_policy=1&origin=${encodeURIComponent(location.origin)}`} />
            )}
            <div className="clip-info">
              <img src={c.poster} alt="" />
              <div className="grow">
                <b>{c.title}</b>
                <small>{[c.year, c.type === 'tv' ? 'Serie' : 'Película', c.score ? `Puntuación ${c.score}` : null].filter(Boolean).join(' · ')}</small>
              </div>
              <a className="btn primary sm" href={itemWork(c)}><Ico name="Info" size={16} /> Ver ficha</a>
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
