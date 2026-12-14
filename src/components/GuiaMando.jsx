import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Ico } from './icons.jsx';

// Los canales y la guía, en el propio celular cuando se usa como control: portada, lo que están dando y lo que sigue.
// La tele manda la programación (es la que sabe qué da cada canal ahora); si tarda o es una versión vieja, queda la lista sola
const VIVO = 'En directo ahora', FAV = 'Mis favoritos', TODOS = 'Todos los canales';
const llano = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
const pad = (n) => String(n).padStart(2, '0'), hm = (t) => { const d = new Date(t); return `${pad(d.getHours())}:${pad(d.getMinutes())}`; };
const url = (f) => (f.startsWith('y:') ? `https://i.ytimg.com/vi/${f.slice(2)}/mqdefault.jpg` : f.startsWith('l:') ? f.slice(2) : f);
function Tapa({ p, nombre }) {
  const [n, setN] = useState(0); const l = p?.[1] || [], k = l.join(); useEffect(() => setN(0), [k]); const f = l[n], sig = () => setN((x) => x + 1);
  return <span className={'gm-tapa' + (f?.startsWith('l:') ? ' logo' : '')}>{f ? <img key={f} src={url(f)} alt="" loading="lazy" referrerPolicy="no-referrer" draggable="false" onError={sig} onLoad={(e) => { const w = e.currentTarget.naturalWidth; if (w <= 1 || (f.startsWith('y:') && w <= 120)) sig(); }} /> : <i>{nombre.replace(/^(el|la|los|las)\s/i, '')[0]?.toUpperCase()}</i>}</span>;
}
// si la tele no contesta con las portadas (versión vieja, conexión lenta), el celular las saca de su propia lista de canales
const propias = () => fetch('seed/tv/channels.json').then((r) => r.json()).then((l) => Object.fromEntries(l.map((c) => [c.key, [c.key, [...(c.items || []).slice(0, 2).map((i) => (Array.isArray(i) ? 'y:' + i[0] : i.img || (i.yt ? 'y:' + i.yt : null))), c.logo && 'l:' + c.logo].filter(Boolean)]])));
export default function GuiaMando({ tele, prog: prog0, pedir, modo, onPick, onClose }) {
  const [m, setM] = useState(modo); const [cat, setCat] = useState(modo === 'guia' ? TODOS : null); const [q, setQ] = useState(''); const [ahora, setAhora] = useState(Date.now); const cuerpo = useRef(), chips = useRef();
  const [mias, setMias] = useState(null); const hay = useRef(); hay.current = Object.keys(prog0).length; useEffect(() => { const t = setTimeout(() => { if (!hay.current) propias().then(setMias, () => {}); }, 2500); return () => clearTimeout(t); }, []);
  const prog = hay.current || !mias ? prog0 : mias;
  useEffect(() => { pedir(); const t = setInterval(() => { setAhora(Date.now()); pedir(); }, 60000); return () => clearInterval(t); }, []);
  const todos = tele.lista || [], favs = tele.favs || [];
  const grupos = useMemo(() => { const g = new Map(); const pone = (k, c) => { if (!g.has(k)) g.set(k, []); g.get(k).push(c); };
    for (const c of todos) if (favs.includes(c[3])) pone(FAV, c); for (const c of todos) if (c[4] || c[2] === VIVO) pone(VIVO, c); pone(TODOS, null); g.set(TODOS, todos); for (const c of todos) if (c[2] !== VIVO) pone(c[2], c); return [...g]; }, [todos, favs.join()]);
  const n = llano(q.trim()); const dentro = m === 'guia' || cat || n;
  const vis = useMemo(() => (!n ? grupos.find(([k]) => k === (cat || TODOS))?.[1] || todos : todos.filter((c) => (/^\d+$/.test(n) ? String(c[0]).startsWith(n) : llano(`${c[1]} ${c[2]} ${prog[c[3]]?.[2] || ''}`).includes(n)))), [grupos, cat, n, prog]);
  useEffect(() => { const c = cuerpo.current; if (!c) return; const on = !n && c.querySelector('.gm-f.on'); c.scrollTop = on ? on.offsetTop - c.offsetTop - 90 : 0; const b = chips.current?.querySelector('.on'); if (b) chips.current.scrollLeft = b.offsetLeft - 60; }, [cat, m, !!n]);
  const atras = () => { if (n) setQ(''); else if (m === 'canales' && cat) setCat(null); else onClose(); };
  // la portada de una categoría: un canal suyo con foto, sin repetir
  const tapas = useMemo(() => { const u = new Set(), r = {}; for (const [k, l] of grupos) { const c = l.find((x) => !u.has(x[3]) && prog[x[3]]?.[1]?.[0] && !prog[x[3]][1][0].startsWith('l:')) || l[0]; if (c) { u.add(c[3]); r[k] = c; } } return r; }, [grupos, prog]);
  return (
    <div className="mando-lista gm" role="dialog" aria-label={m === 'guia' ? 'Guía de programas' : 'Canales'}>
      <header><button onClick={atras} aria-label="Volver"><Ico name="ArrowLeft" size={20} /></button><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Canal, número o programa" aria-label="Buscar" /></header>
      <div className="gm-m" role="group" aria-label="Qué ver">{[['canales', 'Canales', 'Rows3'], ['guia', 'Guía', 'LayoutGrid']].map(([k, t, i]) => <button key={k} className={m === k ? 'on' : ''} aria-pressed={m === k} onClick={() => { setM(k); setCat(k === 'guia' ? cat || TODOS : null); setQ(''); }}><Ico name={i} size={17} /> {t}</button>)}</div>
      {dentro && !n && <nav ref={chips}>{grupos.map(([k, l]) => <button key={k} className={(cat || TODOS) === k ? 'on' : ''} onClick={() => setCat(k)}>{k === VIVO ? '● ' : ''}{k} · {l.length}</button>)}</nav>}
      <div className="gm-c" ref={cuerpo}>
        {!todos.length ? null : !dentro ? <div className="gm-g">{grupos.map(([k, l]) => <button key={k} className={k === VIVO ? 'vivo' : ''} onClick={() => setCat(k)}>{tapas[k] && <Tapa p={prog[tapas[k][3]]} nombre={k} />}<span><b>{k}</b><small>{l.length} {l.length === 1 ? 'canal' : 'canales'}</small></span></button>)}</div>
          : vis.map((c) => { const p = prog[c[3]], [, , t, ini, fin, t2, fin2, t3] = p || []; const vivo = c[4] || (p?.length > 2 && !fin); return (
            <button key={c[3]} className={'gm-f' + (c[3] === tele.key ? ' on' : '')} onClick={() => onPick(c[3])}>
              <Tapa p={p} nombre={c[1]} />
              <span className="gm-t"><b><u>{c[0]}</u> {c[1]}</b>{(vivo || t) && <small className={vivo ? 'vivo' : ''}>{vivo ? '● En vivo' : t}</small>}
                {fin > ahora && <em><i style={{ width: `${Math.min(100, Math.max(2, (ahora - ini) / (fin - ini) * 100))}%` }} /></em>}
                {m === 'guia' && fin && t2 && <><small className="gm-s"><time>{hm(fin)}</time> {t2}</small>{t3 && <small className="gm-s"><time>{hm(fin2)}</time> {t3}</small>}</>}</span>
            </button>); })}
        {(!todos.length || (dentro && !vis.length)) && <p className="mando-vacio">{todos.length ? 'No hay ningún canal con eso.' : 'La lista llega cuando se conecta la tele.'}</p>}
      </div>
    </div>
  );
}
