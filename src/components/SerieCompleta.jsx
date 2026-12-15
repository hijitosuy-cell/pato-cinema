import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { Ico } from './icons.jsx';
import { Reproductor } from './Guardados.jsx';
import { duracion } from '../lib/guardados.js';

// «Malcolm el de en medio · T3 E7 · El nombre» → { t: 3, e: 7, nombre }
export const capDe = (title = '') => { const m = title.match(/·\s*T(\d+)\s*E(\d+)(?:\s*·\s*(.+))?/); return m ? { t: +m[1], e: +m[2], nombre: m[3] || '' } : null; };
export const nombreSerie = (ch) => ch.name.replace(/\s*\(serie completa\)\s*$/i, '');
const item = (i) => (Array.isArray(i) ? { yt: i[0], title: i[1], dur: i[2] } : i);

// La serie entera de un canal: temporadas, capítulos con su miniatura y un reproductor para verlos cuando uno quiera
export default function SerieCompleta({ ch, dentro, abrir, onAbierto, onClose }) {
  const caps = useMemo(() => ch.items.map(item).map((i) => ({ ...i, ...capDe(i.title) })).filter((i) => i.t), [ch.key]);
  const temps = [...new Set(caps.map((c) => c.t))];
  const [t, setT] = useState(temps[0]); const [ver, setVer] = useState(null);
  const serie = nombreSerie(ch);
  // el celular eligió un capítulo
  useEffect(() => { if (abrir == null) return; const c = caps[abrir]; if (c) { setT(c.t); setVer(c); } onAbierto?.(); }, [abrir]);
  useEffect(() => { const k = (e) => { if (e.key === 'Escape' || e.key === 'Backspace' || e.key === 'BrowserBack') { e.preventDefault(); e.stopImmediatePropagation(); ver ? setVer(null) : onClose(); } }; addEventListener('keydown', k, true); return () => removeEventListener('keydown', k, true); }, [ver]);
  const g = ver && { ...(ver.yt ? { yt: ver.yt } : { url: ver.url }), title: `${serie} · Temporada ${ver.t}, capítulo ${ver.e}${ver.nombre ? ' · ' + ver.nombre : ''}`, dur: ver.dur, ch: serie };
  const lista = caps.filter((c) => c.t === t);
  return createPortal(
    <div className="gd-fondo" role="dialog" aria-label={`${serie}: todas las temporadas`} onClick={(e) => e.stopPropagation()} onDoubleClick={(e) => e.stopPropagation()}>
      {g ? <Reproductor g={g} onClose={() => setVer(null)} /> : <>
        <header className="gd-cab"><b><Ico name="Tv" size={22} /> {serie}</b><span>{caps.length} capítulos · {temps.length} {temps.length === 1 ? 'temporada' : 'temporadas'}</span><button className="gd-x" onClick={onClose} aria-label="Cerrar"><Ico name="X" size={22} /></button></header>
        {temps.length > 1 && <div className="sc-temps" role="tablist">{temps.map((x) => <button key={x} role="tab" aria-selected={x === t} className={x === t ? 'on' : ''} onClick={() => setT(x)}>Temporada {x}</button>)}</div>}
        <div className="gd-grilla">{lista.map((c) => { const f = c.img && !/services\/img/.test(c.img) ? c.img : c.yt ? `https://i.ytimg.com/vi/${c.yt}/mqdefault.jpg` : c.img; return (
          <div key={c.t + '-' + c.e} className="gd-it">
            <button className="gd-foto" onClick={() => setVer(c)} aria-label={`Ver temporada ${c.t}, capítulo ${c.e}`}>
              {f ? <img src={f} alt="" loading="lazy" referrerPolicy="no-referrer" /> : <span className="gd-sin"><Ico name="Film" size={34} /></span>}
              <span className="sc-num">T{c.t} · E{c.e}</span>
              {c.dur > 0 && <em>{duracion(c.dur)}</em>}
            </button>
            <div className="gd-txt"><b>{c.nombre || `Capítulo ${c.e}`}</b><small>Temporada {c.t}</small></div>
          </div>); })}</div>
      </>}
    </div>, dentro || document.body);
}
