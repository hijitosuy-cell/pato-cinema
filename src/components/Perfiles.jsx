import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Ico } from './icons.jsx';
import { useFlechas } from '../lib/flechas.js';
import { COLORES, MODOS, actual, borrarPerfil, cambiarPerfil, claveBien, perfiles, ponerClave, ponerPerfil } from '../lib/perfiles.js';

const B = import.meta.env.BASE_URL, TVM = 'https://static.tvmaze.com/uploads/images/medium_portrait/';
// la foto del perfil: «pato:…» (de la casa), «tvm:…» (personaje de una serie) o la foto propia, achicada y guardada en este aparato
const ruta = (f) => (f.startsWith('l:') ? `${B}seed/caras/${f.slice(2)}.webp?2` : f.startsWith('pato:') ? B + f.slice(5) : f.startsWith('tvm:') ? TVM + f.slice(4) : f);
const PATOS = [['Pato', 'icons/pato.webp'], ['En casa', 'mascot/pato-casa.webp'], ['En el sillón', 'mascot/pato-sillon.webp'], ['Taquillero', 'mascot/pato-taquillero.webp']];
// fondos de color para los personajes recortados
export const FONDOS = ['#e6007e', '#e0a526', '#1467e0', '#2bb673', '#1f5f72', '#e01b24', '#7a1fe0'];
function Fila({ t, children }) {
  const r = useRef(); const [l, setL] = useState([false, false]); const ver = () => { const e = r.current; if (e) setL([e.scrollLeft > 8, e.scrollLeft < e.scrollWidth - e.clientWidth - 8]); };
  useEffect(() => { ver(); const o = new ResizeObserver(ver); o.observe(r.current); return () => o.disconnect(); }, []);
  const mover = (d) => r.current.scrollBy({ left: d * r.current.clientWidth * .8, behavior: 'smooth' });
  return <section><h4>{t}</h4><div className={'gal-f' + (l[0] ? ' izq' : '') + (l[1] ? ' der' : '')}><div ref={r} onScroll={ver}>{children}</div>{l[0] && <button className="gal-n a" tabIndex={-1} onClick={() => mover(-1)} aria-label="Anteriores"><Ico name="ChevronLeft" size={22} /></button>}{l[1] && <button className="gal-n b" tabIndex={-1} onClick={() => mover(1)} aria-label="Más"><Ico name="ChevronRight" size={22} /></button>}</div></section>;
}
export function Cara({ p, size = 34 }) {
  const [mal, setMal] = useState(false); useEffect(() => setMal(false), [p.f]);
  return <span className="cara" style={{ '--c': p.f && p.k && !mal ? p.k : p.c, '--t': size + 'px' }}>{p.f && !mal ? <img className={p.f.startsWith('pato:') ? 'de-pato' : p.f.startsWith('l:') ? 'de-l' : /#b$/.test(p.f) ? 'baja' : ''} src={ruta(p.f)} alt="" draggable="false" onError={() => setMal(true)} /> : (p.n || '?').trim()[0]?.toUpperCase()}{p.m !== 'todo' && <i><Ico name={p.m === 'chicos' ? 'Baby' : 'Shield'} size={Math.round(size * .28)} /></i>}</span>;
}
const achicar = (a) => new Promise((ok, no) => { const u = URL.createObjectURL(a), i = new Image(); i.onerror = no; i.onload = () => { const c = document.createElement('canvas'), l = Math.min(i.width, i.height); c.width = c.height = 240; c.getContext('2d').drawImage(i, (i.width - l) / 2, (i.height - l) / 2.6, l, l, 0, 0, 240, 240); URL.revokeObjectURL(u); ok(c.toDataURL('image/jpeg', .85)); }; i.src = u; });
// la galería de fotos: filas por serie, como en las plataformas; el perfil de chicos ve solo dibujos
function Galeria({ x, onElegir }) {
  const [g, setG] = useState(null); const [cual, setCual] = useState(0); const [mal, setMal] = useState(''); const sube = useRef(), lista = useRef();
  useEffect(() => { fetch(B + 'seed/caras.json').then((r) => r.json()).then(setG).catch(() => setG([])); }, []);
  useEffect(() => { if (lista.current) lista.current.scrollTop = 0; }, [cual]);
  const grupos = [{ g: 'Pato', f: [{ t: 'De la casa', c: PATOS.map(([n, f]) => [n, 'pato:' + f]) }] }, ...(g || []).filter((y) => x.m !== 'chicos' || y.k)];
  return <>
    <div className="gal-t" role="group" aria-label="Tipo de foto">{grupos.map((y, i) => <button key={y.g} className={i === cual ? 'on' : ''} aria-pressed={i === cual} onClick={() => setCual(i)}>{y.g}</button>)}<button onClick={() => sube.current.click()}><Ico name="Camera" size={17} /> Mi foto</button></div>
    <input ref={sube} type="file" accept="image/*" hidden onChange={(e) => { const a = e.target.files?.[0]; e.target.value = ''; if (a) achicar(a).then((f) => onElegir(f), () => setMal('No se pudo abrir esa foto. Probá con otra')); }} />
    {mal && <p className="perf-n">{mal}</p>}
    <div className="gal" ref={lista}>{(grupos[cual] || grupos[0]).f.map((s, j) => <Fila key={s.t} t={s.t}>{s.c.map(([n, f], i) => { const v = /^(pato|l):/.test(f) ? f : 'tvm:' + f, k = FONDOS[(i + j) % FONDOS.length]; return <button key={f} className={v === x.f ? 'on' : ''} title={n} aria-label={n} aria-pressed={v === x.f} style={{ '--c': k }} onClick={() => onElegir(v, k)}><img className={f.startsWith('pato:') ? 'de-pato' : f.startsWith('l:') ? 'de-l' : /#b$/.test(f) ? 'baja' : ''} src={ruta(v)} alt="" loading="lazy" draggable="false" onError={(e) => { e.currentTarget.parentNode.style.display = 'none'; }} /></button>; })}</Fila>)}</div>
  </>;
}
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
  const caja = useRef(); const [ver, setVer] = useState('lista'); const atras = useRef(); atras.current = () => (ver === 'lista' ? onClose() : setVer(ver === 'foto' ? 'editar' : 'lista')); useFlechas(caja, () => atras.current());
  const [, pinta] = useState(0); const [x, setX] = useState(null); const [mal, setMal] = useState(''); const sigue = useRef(null); const abierto = useRef(false);
  const p = perfiles(), yo = actual(); const orden = { todo: 0, suave: 1, chicos: 2 };
  // con clave puesta, salir de un perfil limitado o tocar los perfiles la pide una vez
  const conClave = (f) => { if (!p.clave || abierto.current) return f(); sigue.current = f; setMal(''); setVer('clave'); };
  const cambiar = (q) => { if (q.id === yo.id) return onClose(); const f = () => { cambiarPerfil(q.id); onCambio(); onClose(); }; if (orden[q.m] < orden[yo.m]) conClave(f); else f(); };
  const guardar = () => { const q = { ...x, n: x.n.trim() || 'Sin nombre' }; const antes = p.l.find((y) => y.id === q.id); ponerPerfil(q); setX(null); if (q.id === yo.id) onCambio(); if (q.m !== 'todo' && !perfiles().clave) setVer('nueva'); else setVer('lista'); };
  const nuevo = () => { setX({ id: Math.random().toString(36).slice(2, 8), n: '', c: COLORES[p.l.length % COLORES.length], m: 'todo' }); setVer('editar'); };
  return createPortal(
    <div className="fun-fondo perf-fondo" onClick={(e) => { e.stopPropagation(); if (e.target === e.currentTarget) onClose(); }} onDoubleClick={(e) => e.stopPropagation()}>
      <div className={'fun perf' + (ver === 'foto' ? ' perf-gal' : '')} ref={caja} role="dialog" aria-label="Perfiles">
        <header><b>{ver === 'foto' ? 'Elegí tu foto' : ver === 'editar' ? (p.l.some((y) => y.id === x.id) ? 'Cambiar perfil' : 'Perfil nuevo') : ver === 'lista' ? '¿Quién está mirando?' : 'Clave'}</b><button className="fun-x" onClick={() => atras.current()} aria-label={ver === 'lista' ? 'Cerrar' : 'Volver'}><Ico name={ver === 'lista' ? 'X' : 'ArrowLeft'} size={20} /></button></header>
        {ver === 'lista' && <>
          <div className="perf-l">{p.l.map((q) => <div key={q.id} className={q.id === yo.id ? 'on' : ''}><button className="perf-q" onClick={() => cambiar(q)}><Cara p={q} size={92} /><b>{q.n}</b><small>{q.id === yo.id ? 'Mirando ahora' : MODOS.find(([k]) => k === q.m)?.[1]}</small></button><button className="perf-e" onClick={() => conClave(() => { setX(q); setVer('editar'); })} aria-label={`Cambiar el perfil ${q.n}`}><Ico name="PenLine" size={16} /></button></div>)}
            {p.l.length < 6 && <div><button className="perf-q" onClick={() => conClave(nuevo)}><span className="cara mas" style={{ '--t': '92px' }}><Ico name="Plus" size={38} /></span><b>Agregar</b><small>Otra persona</small></button></div>}</div>
          <p className="perf-n">Cada perfil tiene sus favoritos, su último canal y su estilo de tele.</p>
          <div className="fun-dos"><button onClick={() => conClave(() => setVer('nueva'))}><Ico name="KeyRound" size={17} /> {p.clave ? 'Cambiar la clave' : 'Poner una clave'}</button>{p.clave && <button onClick={() => conClave(() => { ponerClave(null); setVer('lista'); pinta((n) => n + 1); })}>Sacar la clave</button>}</div>
        </>}
        {ver === 'editar' && <>
          <div className="perf-ed"><button className="perf-foto" onClick={() => setVer('foto')} aria-label="Elegir la foto del perfil"><Cara p={{ ...x, m: 'todo' }} size={92} /><span><Ico name="PenLine" size={15} /> Foto</span></button><input value={x.n} maxLength={14} onChange={(e) => setX({ ...x, n: e.target.value })} placeholder="Nombre" aria-label="Nombre del perfil" autoComplete="off" /></div>
          {(!x.f || !x.k) && <div className="perf-c" role="group" aria-label="Color">{COLORES.map((c) => <button key={c} style={{ '--c': c }} className={c === x.c ? 'on' : ''} onClick={() => setX({ ...x, c })} aria-label="Elegir este color" aria-pressed={c === x.c} />)}</div>}
          <div className="perf-m" role="group" aria-label="Qué puede ver">{MODOS.map(([k, t, d]) => <button key={k} className={k === x.m ? 'on' : ''} aria-pressed={k === x.m} onClick={() => setX({ ...x, m: k })}><b>{t}</b><small>{d}</small></button>)}</div>
          <div className="fun-dos"><button className="on" onClick={guardar}>Guardar</button>{x.id !== yo.id && p.l.length > 1 && p.l.some((y) => y.id === x.id) && <button className="rojo" onClick={() => { borrarPerfil(x.id); setVer('lista'); }}>Borrar perfil</button>}</div>
        </>}
        {ver === 'foto' && <Galeria x={x} onElegir={(f, k) => { setX({ ...x, f, k }); setVer('editar'); }} />}
        {ver === 'clave' && <Clave titulo="Clave de los grandes" nota="Los cuatro números que elegiste" mal={mal} onVolver={() => setVer('lista')} onListo={(n) => { if (claveBien(n)) { abierto.current = true; setVer('lista'); sigue.current?.(); } else setMal('Esa no es. Probá de nuevo'); }} />}
        {ver === 'nueva' && <Clave titulo="Elegí una clave de cuatro números" nota="Se pide para salir de un perfil limitado. Anotala: queda solo en este aparato" onVolver={() => setVer('lista')} onListo={(n) => { ponerClave(n); abierto.current = true; setVer('lista'); pinta((k) => k + 1); }} />}
      </div>
    </div>, dentro || document.body);
}
