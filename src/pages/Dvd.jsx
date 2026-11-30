import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Ico } from '../components/icons.jsx';
import { Loader, useAsync } from '../components/ui.jsx';
import { loadRoom, getWork, playableIds } from '../lib/catalog.js';
import { findRoom } from '../data/rooms.js';
import { itemWork, itemPlay, back, go } from '../lib/router.js';

// DVD de feria: «6 películas en 1 disco», con su menú como los de antes —
// video de fondo, la lista para elegir con el control (flechas y Enter) y la información de cada una.
export const PACKS = [
  ['anim', 'c-pixar', 'Pixar'], ['anim', 'c-disney', 'Clásicos Disney'], ['anim', 'c-ghibli', 'Studio Ghibli'], ['top', 'peliculas', 'Las mejores de la historia'],
  ['mood', 'miedo', 'Noche de terror'], ['mood', 'reir', 'Para reírse en familia'], ['free', 'mudo-comedia', 'Cine mudo · se ven acá'], ['genre', 'western', 'Western'],
  ['top', 'animacion', 'Lo mejor de la animación'], ['anim', 'c-dreamworks', 'DreamWorks'], ['genre', 'scifi', 'Ciencia ficción'], ['free', 'youtube', 'Para ver ya · gratis'],
];
const daySeed = () => Math.floor((Date.now() - new Date().getTimezoneOffset() * 6e4) / 864e5);
function pick6(list, seed) {
  const l = list.filter((x) => x.poster && x.type !== 'tv' && x.tag !== 'episode').slice(0, 60);
  const out = []; let s = seed * 9301 + 49297;
  const pool = [...l];
  while (out.length < 6 && pool.length) { s = (s * 9301 + 49297) % 233280; out.push(pool.splice(Math.floor((s / 233280) * pool.length), 1)[0]); }
  return out.sort((a, b) => (a.year || 0) - (b.year || 0));
}

export default function Dvd({ kind, k, n }) {
  const [disc, setDisc] = useState(+n || 0);
  const name = PACKS.find((p) => p[0] === kind && p[1] === k)?.[2] || (findRoom(kind, k).def?.name ?? 'Pato DVD');
  const d = useAsync(async () => {
    const [l, clips, play] = await Promise.all([loadRoom(kind, k), fetch('seed/clips.json').then((r) => (r.ok ? r.json() : [])).catch(() => []), playableIds()]);
    return { six: pick6(l, daySeed() + disc * 7), clips: new Map(clips.map((c) => [c.id, c.yt])), play };
  }, [kind, k, disc]);
  const [intro, setIntro] = useState(true);
  useEffect(() => { setIntro(true); const t = setTimeout(() => setIntro(false), 2200); return () => clearTimeout(t); }, [kind, k, disc]);
  const [sel, setSel] = useState(0);
  useEffect(() => setSel(0), [d.data]);
  const six = d.data?.six || [];
  const it = six[sel];
  const info = useAsync(() => (it ? getWork(it.id).catch(() => null) : Promise.resolve(null)), [it?.id]);
  const w = info.data || {};
  const yt = it && d.data?.clips.get(it.id);
  const canPlay = it && (it.free || it.watch || it.yt || it.iaId || d.data?.play?.has(it.id));
  const listRef = useRef();
  useEffect(() => {
    const key = (e) => {
      if (intro) { setIntro(false); return; }
      if (e.key === 'ArrowDown') { e.preventDefault(); setSel((s) => (s + 1) % Math.max(1, six.length)); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); setSel((s) => (s - 1 + six.length) % Math.max(1, six.length)); }
      else if (e.key === 'Enter' && it) go(canPlay ? itemPlay(it) : itemWork(it));
      else if (e.key === 'Escape' || e.key === 'Backspace') back('#/buscar');
    };
    addEventListener('keydown', key); return () => removeEventListener('keydown', key);
  }, [intro, six.length, it, canPlay]);

  if (d.loading) return <div className="dvdm"><div className="dvdm-center"><Loader text="Leyendo el disco…" /></div></div>;
  if (!six.length) return <div className="dvdm"><div className="dvdm-center"><p>Este disco vino vacío.</p><button className="btn" onClick={() => back('#/buscar')}>Volver</button></div></div>;
  const director = w.directors?.[0]?.name;
  return (
    <div className="dvdm" onClick={() => intro && setIntro(false)}>
      {/* fondo animado: el tráiler (sin sonido) o la carátula con movimiento lento */}
      <div className="dvdm-bg">
        {yt ? <iframe key={yt} title="" allow="autoplay; encrypted-media" src={`https://www.youtube-nocookie.com/embed/${yt}?autoplay=1&mute=1&controls=0&loop=1&playlist=${yt}&modestbranding=1&rel=0&playsinline=1&iv_load_policy=3&start=20`} />
          : <div key={it?.id} className="dvdm-kb" style={{ backgroundImage: `url("${w.backdrop || it?.posterBig || it?.poster}")` }} />}
        <i className="dvdm-shade" /><i className="dvdm-lines" />
      </div>

      {intro && (
        <div className="dvdm-intro">
          <div className="dvdm-disc"><span className="dvdm-hole" /><b>PATO DVD</b><small>6 en 1</small></div>
          <h1>{name}</h1>
          <p>6 películas en un solo disco</p>
          <small className="dvdm-skip">Tocá para entrar al menú</small>
        </div>
      )}

      <header className="dvdm-top">
        <button className="btn icon glass" onClick={(e) => { e.stopPropagation(); back('#/buscar'); }} aria-label="Volver"><Ico name="ChevronLeft" size={22} /></button>
        <div className="dvdm-brand"><b>PATO DVD</b><small>{name} · 6 en 1 · Disco {disc + 1}</small></div>
        <button className="btn sm glass" onClick={(e) => { e.stopPropagation(); setDisc((x) => x + 1); go(`#/dvd/${kind}/${encodeURIComponent(k)}/${disc + 1}`); }}><Ico name="Disc3" size={16} /> Otro disco</button>
      </header>

      <main className="dvdm-main">
        <nav className="dvdm-menu" ref={listRef} aria-label="Menú del DVD">
          <h2>MENÚ PRINCIPAL</h2>
          {six.map((x, i) => (
            <button key={x.id} className={'dvdm-item' + (i === sel ? ' on' : '')} onMouseEnter={() => setSel(i)} onFocus={() => setSel(i)} onClick={() => (i === sel ? go(canPlay ? itemPlay(x) : itemWork(x)) : setSel(i))}>
              <span className="dvdm-n">{i + 1}</span>
              <span className="dvdm-t"><b>{x.title}</b><small>{x.year || ''}</small></span>
              {i === sel && <Ico name="Play" size={16} />}
            </button>
          ))}
          <small className="dvdm-hint">▲▼ elegir · Enter ver · Esc salir</small>
        </nav>

        {it && (
          <section className="dvdm-info">
            <img className="dvdm-poster" src={it.posterBig || it.poster} alt="" />
            <div className="dvdm-txt">
              <h3>{it.title}</h3>
              <p className="dvdm-meta">{[it.year, w.runtime ? `${w.runtime} min` : null, director ? `de ${director}` : null, it.score ? `${it.score}/100` : null].filter(Boolean).join(' · ')}</p>
              {w.overview && <p className="dvdm-ov">{w.overview.slice(0, 320)}{w.overview.length > 320 ? '…' : ''}</p>}
              {w.cast?.length > 0 && <p className="dvdm-cast"><b>Con</b> {w.cast.slice(0, 4).map((c) => c.name).join(', ')}</p>}
              {w.composers?.length > 0 && <p className="dvdm-cast"><b>Música</b> {w.composers.slice(0, 2).map((c) => c.name).join(', ')}</p>}
              <div className="dvdm-btns">
                <a className="btn primary" href={canPlay ? itemPlay(it) : itemWork(it)}><Ico name="Play" size={18} /> {canPlay ? 'Reproducir' : 'Dónde verla'}</a>
                <a className="btn glass" href={itemWork(it)}><Ico name="Info" size={18} /> Ficha completa</a>
              </div>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
