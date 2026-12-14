import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Ico } from './icons.jsx';
import { useFlechas } from '../lib/flechas.js';
import { COLORES, MODOS, actual, borrarPerfil, cambiarPerfil, claveBien, perfiles, ponerClave, ponerPerfil } from '../lib/perfiles.js';

export function Cara({ p, size = 34 }) { return <span className="cara" style={{ '--c': p.c, '--t': size + 'px' }}>{(p.n || '?').trim()[0]?.toUpperCase()}{p.m !== 'todo' && <i><Ico name={p.m === 'chicos' ? 'Baby' : 'Shield'} size={Math.round(size * .36)} /></i>}</span>; }
// la clave de cuatro números: con el dedo, el teclado o el control de la tele
function Clave({ titulo, nota, mal, onListo, onVolver }) {
  const [n, setN] = useState(''); const poner = (d) => setN((x) => (x + d).slice(0, 4)); useEffect(() => { if (n.length < 4) return; const t = setTimeout(() => { setN(''); onListo(n); }, 160); return () => clearTimeout(t); }, [n]);
  const aca = useRef(), pr = useRef(); pr.current = poner; useEffect(() => { const el = aca.current, f = (e) => (e.detail === 'Backspace' ? setN((x) => x.slice(0, -1)) : pr.current(e.detail)); el.addEventListener('tecla', f); return () => el.removeEventListener('tecla', f); }, []);
  return <div className="clave" ref={aca}>
    <h4>{titulo}</h4><p className={mal ? 'mal' : ''}>{mal || nota}</p><div className="clave-p" aria-hidden="true">{[0, 1, 2, 3].map((i) => <i key={i} className={n.length > i ? 'on' : ''} />)}</div>
    <div className="clave-t">{[1, 2, 3, 4, 5, 6, 7, 8, 9].map((d) => <button key={d} onClick={() => poner(d)}>{d}</button>)}<button onClick={onVolver} aria-label="Volver"><Ico name="ArrowLeft" size={20} /></button><button onClick={() => poner(0)}>0</button><button onClick={() => setN((x) => x.slice(0, -1))} aria-label="Borrar">⌫</button></div>
  </div>;
}
export default function Perfiles({ dentro, onCambio, onClose }) {
  const caja = useRef(); const [ver, setVer] = useState('lista'); const atras = useRef(); atras.current = () => (ver === 'lista' ? onClose() : setVer('lista')); useFlechas(caja, () => atras.current());
  const [, pinta] = useState(0); const [x, setX] = useState(null); const [mal, setMal] = useState(''); const sigue = useRef(null); const abierto = useRef(false);
  const p = perfiles(), yo = actual(); const orden = { todo: 0, suave: 1, chicos: 2 };
  // con clave puesta, salir de un perfil limitado o tocar los perfiles la pide una vez
  const conClave = (f) => { if (!p.clave || abierto.current) return f(); sigue.current = f; setMal(''); setVer('clave'); };
  const cambiar = (q) => { if (q.id === yo.id) return onClose(); const f = () => { cambiarPerfil(q.id); onCambio(); onClose(); }; if (orden[q.m] < orden[yo.m]) conClave(f); else f(); };
  const guardar = () => { const q = { ...x, n: x.n.trim() || 'Sin nombre' }; const antes = p.l.find((y) => y.id === q.id); ponerPerfil(q); setX(null); if (q.id === yo.id && antes?.m !== q.m) onCambio(); if (q.m !== 'todo' && !perfiles().clave) setVer('nueva'); else setVer('lista'); };
  const nuevo = () => { setX({ id: Math.random().toString(36).slice(2, 8), n: '', c: COLORES[p.l.length % COLORES.length], m: 'todo' }); setVer('editar'); };
  return createPortal(
    <div className="fun-fondo perf-fondo" onClick={(e) => { e.stopPropagation(); if (e.target === e.currentTarget) onClose(); }} onDoubleClick={(e) => e.stopPropagation()}>
      <div className="fun perf" ref={caja} role="dialog" aria-label="Perfiles">
        <header><b>{ver === 'editar' ? (p.l.some((y) => y.id === x.id) ? 'Cambiar perfil' : 'Perfil nuevo') : ver === 'lista' ? '¿Quién está mirando?' : 'Clave'}</b><button className="fun-x" onClick={() => atras.current()} aria-label={ver === 'lista' ? 'Cerrar' : 'Volver'}><Ico name={ver === 'lista' ? 'X' : 'ArrowLeft'} size={20} /></button></header>
        {ver === 'lista' && <>
          <div className="perf-l">{p.l.map((q) => <div key={q.id} className={q.id === yo.id ? 'on' : ''}><button className="perf-q" onClick={() => cambiar(q)}><Cara p={q} size={56} /><b>{q.n}</b><small>{q.id === yo.id ? 'Mirando ahora' : MODOS.find(([k]) => k === q.m)?.[1]}</small></button><button className="perf-e" onClick={() => conClave(() => { setX(q); setVer('editar'); })} aria-label={`Cambiar el perfil ${q.n}`}><Ico name="PenLine" size={16} /></button></div>)}
            {p.l.length < 6 && <div><button className="perf-q" onClick={() => conClave(nuevo)}><span className="cara mas" style={{ '--t': '56px' }}><Ico name="Plus" size={26} /></span><b>Agregar</b><small>Otra persona</small></button></div>}</div>
          <p className="perf-n">Cada perfil tiene sus favoritos, su último canal y su estilo de tele.</p>
          <div className="fun-dos"><button onClick={() => conClave(() => setVer('nueva'))}><Ico name="KeyRound" size={17} /> {p.clave ? 'Cambiar la clave' : 'Poner una clave'}</button>{p.clave && <button onClick={() => conClave(() => { ponerClave(null); setVer('lista'); pinta((n) => n + 1); })}>Sacar la clave</button>}</div>
        </>}
        {ver === 'editar' && <>
          <div className="perf-ed"><Cara p={x} size={56} /><input value={x.n} maxLength={14} onChange={(e) => setX({ ...x, n: e.target.value })} placeholder="Nombre" aria-label="Nombre del perfil" autoComplete="off" /></div>
          <div className="perf-c" role="group" aria-label="Color">{COLORES.map((c) => <button key={c} style={{ '--c': c }} className={c === x.c ? 'on' : ''} onClick={() => setX({ ...x, c })} aria-label="Elegir este color" aria-pressed={c === x.c} />)}</div>
          <div className="perf-m" role="group" aria-label="Qué puede ver">{MODOS.map(([k, t, d]) => <button key={k} className={k === x.m ? 'on' : ''} aria-pressed={k === x.m} onClick={() => setX({ ...x, m: k })}><b>{t}</b><small>{d}</small></button>)}</div>
          <div className="fun-dos"><button className="on" onClick={guardar}>Guardar</button>{x.id !== yo.id && p.l.length > 1 && p.l.some((y) => y.id === x.id) && <button className="rojo" onClick={() => { borrarPerfil(x.id); setVer('lista'); }}>Borrar perfil</button>}</div>
        </>}
        {ver === 'clave' && <Clave titulo="Clave de los grandes" nota="Los cuatro números que elegiste" mal={mal} onVolver={() => setVer('lista')} onListo={(n) => { if (claveBien(n)) { abierto.current = true; setVer('lista'); sigue.current?.(); } else setMal('Esa no es. Probá de nuevo'); }} />}
        {ver === 'nueva' && <Clave titulo="Elegí una clave de cuatro números" nota="Se pide para salir de un perfil limitado. Anotala: queda solo en este aparato" onVolver={() => setVer('lista')} onListo={(n) => { ponerClave(n); abierto.current = true; setVer('lista'); pinta((k) => k + 1); }} />}
      </div>
    </div>, dentro || document.body);
}
