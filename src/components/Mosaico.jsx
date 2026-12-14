import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Ico } from './icons.jsx';
import { useFlechas } from '../lib/flechas.js';
import { ES_TV } from '../lib/tvcanales.js';

// El mosaico: varios canales a la vez. En la compu son cuatro andando de verdad y se escucha el que se señala;
// en el celular y en la tele van con su foto, porque varios videos juntos los trabarían.
const GRUPOS = [['Favoritos', 'Heart'], ['En directo', 'Tv'], ['Cine', 'Film', /pel[ií]cula|^cine/i], ['Series', 'Clapperboard', /series|novelas|comedia/i], ['Dibujos', 'Baby', /dibujos|infantil|nick|anime/i], ['Deportes', 'Trophy', /f[uú]tbol|deporte/i], ['Documentales', 'Globe', /documental|ciencia|animales|cultura|viajes/i], ['Música', 'Music', /m[uú]sica|radio/i]];
// qué video corresponde a cada canal en este momento
const videoDe = (c, aire) => { if (c.vivo) return { id: c.vivo.id }; const it = aire?.it; if (!it || it.twitch || it.kick || it.enlazar) return null; if (it.hoy?.[0]) return { id: it.hoy[0][0], s: 60 + (c.n * 37) % 240 }; if (it.yt) return { id: it.yt, s: it.cam ? 0 : Math.floor(aire.offset) }; return null; };

function Cuadro({ c, aire, foto, titulo, en, suena, onElegir, onMirar }) {
  const v = useMemo(() => (en ? videoDe(c, aire) : null), [c.key, en]); const fr = useRef(); const [anda, setAnda] = useState(false);
  const decir = (func, args = []) => fr.current?.contentWindow?.postMessage(JSON.stringify({ event: 'command', func, args }), '*');
  useEffect(() => {
    if (!v) return; let t;
    const f = (e) => { if (e.source !== fr.current?.contentWindow) return; let d; try { d = JSON.parse(e.data); } catch { return; } const st = d.event === 'onStateChange' ? d.info : d.info?.playerState; if (st === 1 && !t) t = setTimeout(() => setAnda(true), 3600); }; // los primeros segundos YouTube muestra su título
    addEventListener('message', f); return () => { removeEventListener('message', f); clearTimeout(t); };
  }, [v]);
  useEffect(() => { if (!v) return; if (suena) { decir('unMute'); decir('setVolume', [80]); } else decir('mute'); }, [suena, anda]);
  return (
    <button className={'mos-c' + (suena ? ' suena' : '')} onClick={onElegir} onPointerEnter={(e) => e.pointerType === 'mouse' && onMirar()} onFocus={onMirar} aria-label={`Canal ${c.n}: ${c.name}`}>
      <span className="mos-v">{foto}{v && <iframe ref={fr} className={anda ? 'anda' : ''} tabIndex={-1} title="" allow="autoplay; encrypted-media" onLoad={() => { fr.current?.contentWindow?.postMessage(JSON.stringify({ event: 'listening', id: c.key }), '*'); decir('addEventListener', ['onStateChange']); }}
        src={`https://www.youtube-nocookie.com/embed/${v.id}?${v.s ? `start=${v.s}&` : ''}autoplay=1&mute=1&controls=0&disablekb=1&rel=0&playsinline=1&iv_load_policy=3&fs=0&hl=es&enablejsapi=1&origin=${encodeURIComponent(location.origin)}`} />}
        {(c.vivo || c.live && !aire?.it.feed) && <em>EN VIVO</em>}{suena && anda && <i className="mos-s"><Ico name="Volume2" size={15} /></i>}</span>
      <span className="mos-t"><b>{c.n}</b><span><strong>{c.name}</strong><small>{titulo}</small></span></span>
    </button>
  );
}
export default function Mosaico({ channels, favs, actual, cel, onAir, Foto, dentro, onPick, onClose }) {
  const caja = useRef(); useFlechas(caja, onClose); const video = !cel && !ES_TV, por = video ? 4 : ES_TV ? 9 : 8;
  const listas = useMemo(() => {
    const sirve = (c) => !c.items[0]?.enlazar && (!video || videoDe(c, onAir(c)));
    return GRUPOS.map(([n, i, re]) => [n, i, channels.filter((c) => (n === 'Favoritos' ? favs.includes(c.key) : n === 'En directo' ? c.vivo || c.cat === 'En directo ahora' : re.test(c.g || c.cat || '')) && sirve(c))]).filter(([, , l]) => l.length > 1);
  }, [channels, favs]);
  const [g, setG] = useState(() => listas[0]?.[0]); const [p, setP] = useState(0); const [oye, setOye] = useState(null);
  const l = listas.find(([n]) => n === g)?.[2] || [], pags = Math.max(1, Math.ceil(l.length / por)), va = l.slice((p % pags) * por, (p % pags) * por + por);
  const firma = va.map((c) => c.key).join(); useEffect(() => setOye(va[0]?.key), [firma]);
  const pasar = (d) => setP((x) => (x + d + pags) % pags);
  return createPortal(
    <div className={'mos' + (video ? ' con-video' : ES_TV ? ' en-tele' : '')} ref={caja} role="dialog" aria-label="Mosaico de canales" onClick={(e) => e.stopPropagation()} onDoubleClick={(e) => e.stopPropagation()}>
      <header><b>Mosaico</b><nav>{listas.map(([n, i]) => <button key={n} className={n === g ? 'on' : ''} onClick={() => { setG(n); setP(0); }}><Ico name={i} size={16} /> {n}</button>)}</nav><button className="mos-x" onClick={onClose} aria-label="Cerrar el mosaico"><Ico name="X" size={22} /></button></header>
      <div className="mos-g">{va.map((c) => { const a = onAir(c); return <Cuadro key={c.key} c={c} aire={a} en={video} suena={video && oye === c.key} foto={<Foto c={c} air={a} />} titulo={c.vivo ? c.vivo.title : a?.it.hoy ? a.it.hoy[0][1] : a?.it.title || ''} onMirar={() => setOye(c.key)} onElegir={() => onPick(c.key)} />; })}</div>
      <footer><button onClick={() => pasar(-1)} disabled={pags < 2} aria-label="Canales anteriores"><Ico name="ChevronLeft" size={22} /></button><span>{video ? 'Señalá uno para escucharlo, tocalo para verlo' : 'Tocá uno para verlo'} · {p % pags + 1} de {pags}</span><button onClick={() => pasar(1)} disabled={pags < 2} aria-label="Más canales"><Ico name="ChevronRight" size={22} /></button></footer>
    </div>, dentro || document.body);
}
