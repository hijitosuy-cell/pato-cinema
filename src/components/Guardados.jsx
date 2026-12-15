import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Ico } from './icons.jsx';
import { useGuardados, quitarGuardado, idGuardado, posGuardado, fotoGuardado, duracion } from '../lib/guardados.js';

// «Mis guardados»: los programas guardados con su miniatura, como en YouTube. Al elegir uno se ve entero,
// con su barra para adelantar y atrasar, y sigue donde había quedado.
export default function Guardados({ dentro, abrir, onAbierto, onClose }) {
  const l = useGuardados(); const [ver, setVer] = useState(null);
  // el celular eligió uno a distancia
  useEffect(() => { if (!abrir) return; const g = l.find((x) => idGuardado(x) === abrir); if (g) setVer(g); onAbierto?.(); }, [abrir]);
  useEffect(() => { const k = (e) => { if (e.key === 'Escape' || e.key === 'Backspace' || e.key === 'BrowserBack') { e.preventDefault(); e.stopImmediatePropagation(); ver ? setVer(null) : onClose(); } }; addEventListener('keydown', k, true); return () => removeEventListener('keydown', k, true); }, [ver]);
  return createPortal(
    <div className="gd-fondo" role="dialog" aria-label="Mis guardados" onClick={(e) => e.stopPropagation()} onDoubleClick={(e) => e.stopPropagation()}>
      {ver ? <Reproductor g={ver} onClose={() => setVer(null)} /> : <>
        <header className="gd-cab"><b><Ico name="Bookmark" size={22} /> Mis guardados</b><span>{l.length ? `${l.length} ${l.length === 1 ? 'programa' : 'programas'} para ver cuando quieras` : ''}</span><button className="gd-x" onClick={onClose} aria-label="Cerrar"><Ico name="X" size={22} /></button></header>
        {!l.length ? <div className="gd-nada"><Ico name="Bookmark" size={40} /><b>Todavía no guardaste nada</b><span>Cuando estés viendo un programa que no sea en directo, tocá «Guardar para ver más tarde» en el menú del control (o desde el celular).</span></div>
          : <div className="gd-grilla">{l.map((g) => { const id = idGuardado(g), f = fotoGuardado(g); return (
            <div key={id} className="gd-it">
              <button className="gd-foto" onClick={() => setVer(g)} aria-label={`Ver ${g.title}`}>
                {f ? <img src={f} alt="" loading="lazy" referrerPolicy="no-referrer" /> : <span className="gd-sin"><Ico name="Film" size={34} /></span>}
                {g.dur > 0 && <em>{duracion(g.dur)}</em>}
                {g.pos > 0 && g.dur > 0 && <i style={{ width: `${Math.min(100, g.pos / g.dur * 100)}%` }} />}
              </button>
              <div className="gd-txt"><b title={g.title}>{g.title}</b><small>{g.ch}{g.pos > 0 ? ' · seguís donde quedaste' : ''}</small>
                <button className="gd-quitar" onClick={() => quitarGuardado(id)} aria-label={`Quitar ${g.title} de guardados`}><Ico name="Trash2" size={16} /></button></div>
            </div>); })}</div>}
      </>}
    </div>, dentro || document.body);
}

export function Reproductor({ g, onClose }) {
  const id = idGuardado(g), fr = useRef(), vid = useRef(), desde = g.pos || 0;
  // YouTube cuenta por dónde va: se guarda cada tanto para seguir desde ahí
  useEffect(() => {
    if (!g.yt) return; let ult = desde;
    const oir = (e) => { if (!/youtube/.test(e.origin)) return; try { const d = typeof e.data === 'string' ? JSON.parse(e.data) : e.data; const t = d?.info?.currentTime; if (typeof t === 'number') ult = t; } catch {} };
    const hola = () => fr.current?.contentWindow?.postMessage(JSON.stringify({ event: 'listening', id: 1, channel: 'widget' }), '*');
    addEventListener('message', oir); const t = setInterval(() => { hola(); posGuardado(id, ult); }, 5000);
    return () => { removeEventListener('message', oir); clearInterval(t); posGuardado(id, ult); };
  }, [id]);
  // si el servidor se corta a mitad del capítulo, se vuelve a conectar solo y sigue desde el mismo segundo
  const vuelta = useRef({ n: 0, t: null, guardia: null });
  useEffect(() => {
    const v = vid.current; if (!v || g.yt) return; const q = vuelta.current;
    const reconectar = () => { if (q.n >= 10) return; q.n += 1; q.t = Math.max(0, v.currentTime - 2); v.src = g.url; v.load(); };
    const meta = () => { if (q.t != null) { v.currentTime = q.t; q.t = null; v.play().catch(() => {}); } };
    const espera = () => { clearTimeout(q.guardia); q.guardia = setTimeout(() => { if (v.readyState < 3 && !v.paused) reconectar(); }, 12000); };
    const anda = () => { clearTimeout(q.guardia); };
    const err = () => reconectar();
    v.addEventListener('loadedmetadata', meta); v.addEventListener('waiting', espera); v.addEventListener('stalled', espera); v.addEventListener('playing', anda); v.addEventListener('error', err);
    return () => { clearTimeout(q.guardia); v.removeEventListener('loadedmetadata', meta); v.removeEventListener('waiting', espera); v.removeEventListener('stalled', espera); v.removeEventListener('playing', anda); v.removeEventListener('error', err); };
  }, [id]);
  return (
    <div className="gd-ver">
      <header className="gd-cab"><button className="gd-x" onClick={onClose} aria-label="Volver a mis guardados"><Ico name="ArrowLeft" size={22} /></button><b title={g.title}>{g.title}</b><span>{g.ch}</span></header>
      <div className="gd-video">
        {g.yt ? <iframe ref={fr} title={g.title} allow="autoplay; fullscreen; encrypted-media; picture-in-picture" allowFullScreen
            src={`https://www.youtube-nocookie.com/embed/${g.yt}?autoplay=1&controls=1&rel=0&playsinline=1&enablejsapi=1&start=${Math.floor(desde)}&origin=${encodeURIComponent(location.origin)}`} onLoad={() => fr.current?.contentWindow?.postMessage(JSON.stringify({ event: 'listening', id: 1, channel: 'widget' }), '*')} />
          : <video ref={vid} src={g.url} controls autoPlay playsInline onLoadedMetadata={(e) => { if (desde && !vuelta.current.n) e.currentTarget.currentTime = desde; }} onTimeUpdate={(e) => { const t = e.currentTarget.currentTime; if (Math.floor(t) % 5 === 0) posGuardado(id, t); }} onPause={(e) => posGuardado(id, e.currentTarget.currentTime)} />}
      </div>
    </div>
  );
}
