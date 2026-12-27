import React, { useEffect, useRef } from 'react';
import { Ico } from './icons.jsx';
import { boton } from '../lib/tvcanales.js';
import { IMAGEN } from '../lib/encuadre.js';
import { MINUTOS, falta, useReloj } from '../lib/funciones.js';

// Las funciones de la tele, todas juntas: apagado programado, favoritos, luz baja y apagar
export default function FuncionesTele({ ch, channels, ant, hasta, finProg, favs, suave, soloFav, onSoloFav, onDormir, onFav, onSuave, onIr, onApagar, onClose, solo, onPerfiles, yo, imagen, onImagen, onMala, guardar, serie }) {
  const caja = useRef(); useReloj(hasta);
  useEffect(() => {
    caja.current?.querySelector('button.on, button')?.focus({ preventScroll: true });
    // con el control de la tele: las flechas pasan de botón en botón
    const k = (e) => {
      const b = boton(e); if (b === 'volver') { e.preventDefault(); e.stopImmediatePropagation(); onClose(); return; }
      if (!/^(arriba|abajo|izq|der|ok)$/.test(b || '')) return; e.stopImmediatePropagation(); if (b === 'ok') return;
      e.preventDefault(); const l = [...caja.current.querySelectorAll('button')], a = document.activeElement?.getBoundingClientRect(); if (!a || !caja.current.contains(document.activeElement)) { l[0]?.focus(); return; }
      const cx = (r) => r.left + r.width / 2, cy = (r) => r.top + r.height / 2, v = b === 'arriba' || b === 'abajo', s = b === 'abajo' || b === 'der' ? 1 : -1;
      const m = l.map((x) => [x, x.getBoundingClientRect()]).map(([x, r]) => [x, (v ? cy(r) - cy(a) : cx(r) - cx(a)) * s, Math.abs(v ? cx(r) - cx(a) : cy(r) - cy(a))]).filter(([, d]) => d > 8).sort((p, q) => p[1] + p[2] * 2 - q[1] - q[2] * 2)[0];
      m?.[0].focus();
    };
    addEventListener('keydown', k, true); return () => removeEventListener('keydown', k, true);
  }, []);
  const lista = favs.map((k) => channels.find((c) => c.key === k)).filter(Boolean); const es = favs.includes(ch.key);
  return (
    <div className="fun-fondo" onClick={(e) => { e.stopPropagation(); if (e.target === e.currentTarget) onClose(); }} onDoubleClick={(e) => e.stopPropagation()}>
      <div className="fun" ref={caja} role="dialog" aria-label="Funciones de la tele">
        <header><b>{solo === 'fav' ? (guardar ? 'Favoritos y guardados' : 'Mis canales favoritos') : solo === 'timer' ? 'Temporizador' : 'Temporizador y más'}</b><button className="fun-x" onClick={onClose} aria-label="Cerrar"><Ico name="X" size={20} /></button></header>
        {solo !== 'fav' && <section>
          <h4><Ico name="Timer" size={17} /> Apagar la tele sola en… {hasta ? <em>faltan {falta(hasta)}</em> : null}</h4>
          <div className="fun-min">{MINUTOS.map((m) => <button key={m} onClick={() => onDormir(m)}>{m < 60 ? `${m} min` : m === 90 ? '1 h 30' : `${m / 60} h`}</button>)}</div>
          <div className="fun-dos">
            {finProg && <button onClick={() => onDormir('fin')}>Cuando termine este programa</button>}
            {hasta && <button className="on" onClick={() => onDormir(0)}>No apagar</button>}
          </div>
          {onImagen && <><h4 className="fun-otro"><Ico name="Maximize" size={17} /> Imagen</h4>
            <div className="fun-min">{IMAGEN.map(([k, n]) => <button key={k} className={imagen === k ? 'on' : ''} aria-pressed={imagen === k} onClick={() => onImagen(k)}>{n}</button>)}</div>
            {onMala && <button className="fun-fav fun-mala" onClick={onMala}><Ico name="AlertTriangle" size={16} /> Se ve o se escucha mal: pasar al próximo y no mostrarlo más</button>}</>}
        </section>}
        {solo !== 'timer' && serie && <section className="fun-gd">
          <h4><Ico name="Tv" size={17} /> {serie.nombre}: la serie completa</h4>
          <button className="fun-fav" onClick={serie.onVer}><Ico name="LayoutGrid" size={16} /> Elegir temporada y capítulo</button>
          {serie.lista?.length > 0 && <div className="fun-l fun-sc">{serie.lista.map((t, i) => t && <button key={i} onClick={() => serie.onAbrir(i)}><b>{t.split(' · ')[0]}</b><span>{t.split(' · ').slice(1).join(' · ') || 'Capítulo'}</span></button>)}</div>}
        </section>}
        {solo !== 'timer' && guardar && <section className="fun-gd">
          <h4><Ico name="Bookmark" size={17} /> Ver más tarde</h4>
          {guardar.puede ? <button className={'fun-fav' + (guardar.ya ? ' on' : '')} onClick={guardar.onGuardar} disabled={guardar.ya}><Ico name={guardar.ya ? 'BookmarkCheck' : 'Bookmark'} size={16} /> {guardar.ya ? 'Ya está guardado' : 'Guardar para ver más tarde'}: {guardar.titulo}</button>
            : <p className="fun-nota">Lo que está en directo no se puede guardar: probá con un programa grabado</p>}
          <button className="fun-fav" onClick={guardar.onVer}><Ico name="LayoutGrid" size={16} /> Ver mis guardados{guardar.n ? ` (${guardar.n})` : ''}</button>
          {guardar.lista?.length > 0 && <div className="fun-l fun-gl">{guardar.lista.map(([id, t, f]) => <button key={id} onClick={() => guardar.onAbrir(id)}>{f ? <img src={f} alt="" loading="lazy" referrerPolicy="no-referrer" /> : <b><Ico name="Film" size={16} /></b>}<span>{t}</span></button>)}</div>}
        </section>}
        {solo !== 'timer' && <section>
          {!solo && <h4><Ico name="Heart" size={17} /> Mis favoritos</h4>}
          <button className={'fun-fav' + (es ? ' on' : '')} onClick={onFav}>{es ? 'Quitar' : 'Agregar'} el {ch.n} · {ch.name}</button>
          {lista.length > 1 && <button className={'fun-fav fun-solo' + (soloFav ? ' on' : '')} role="switch" aria-checked={!!soloFav} onClick={onSoloFav}><span>Zapping solo en favoritos</span><i /></button>}
          {lista.length > 0 && <div className="fun-l">{lista.map((c) => <button key={c.key} className={c.key === ch.key ? 'on' : ''} onClick={() => onIr(c.n)}><b>{c.n}</b><span>{c.name}</span></button>)}</div>}
        </section>}
        {onPerfiles && <div className="fun-dos fun-mas"><button onClick={onPerfiles}><Ico name="User" size={18} /><span>Perfil: {yo}</span></button></div>}
        {solo !== 'fav' && <footer>
          {ant && <button onClick={() => onIr(ant.n)}><Ico name="Undo2" size={18} /><span>Volver</span></button>}
          <button className={suave ? 'on' : ''} onClick={onSuave}><Ico name="Moon" size={18} /><span>Luz baja</span></button>
          <button className="rojo" onClick={onApagar}><Ico name="Power" size={18} /><span>Apagar</span></button>
        </footer>}
      </div>
    </div>
  );
}
