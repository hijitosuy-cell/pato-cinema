import React, { useEffect, useRef, useState } from 'react';
import { CANAL_DEPORTES, DEPORTES } from '../lib/deportes.js';
import { toast } from './ui.jsx';
import { QUIEN, apurar, buscarProgramas, oirProgramas } from '../lib/programas.js';
import { agendaDeportes } from '../lib/tvcanales.js';
import { Ico } from './icons.jsx';
import { alternarAviso, avisado, useAvisos } from '../lib/avisos.js';
import { probarVivo } from '../lib/ytvivo.js';

// Canal «Partidos en directo»: qué se está jugando ahora y qué viene, con la transmisión oficial y gratuita de cada uno
// «Programas en vivo» usa la misma pantalla, con los programas de streaming y las radios con cámaras
const DE = new Map([...QUIEN.values(), ...DEPORTES].map(([id, , n, q, rel]) => [id, { n, q, rel }]));
const limpiar = (t) => t.replace(/^[^\p{L}\p{N}¡¿#]+/u, '').replace(/^(en vivo|live|watch live|ao vivo( e com imagens)?)\b\s*[🔴|:\-–]*\s*/iu, '').replace(/\s*(en vivo)?\s*🔴\s*/gu, ' ').trim();
const cuando = (m) => {
  const d = new Date(m * 60000), hoy = new Date(); const dia = Math.round((new Date(d).setHours(0, 0, 0, 0) - new Date(hoy).setHours(0, 0, 0, 0)) / 864e5);
  return `${dia === 0 ? 'Hoy' : dia === 1 ? 'Mañana' : d.toLocaleDateString('es', { weekday: 'long' }).replace(/^./, (x) => x.toUpperCase())} ${d.toLocaleTimeString('es', { hour: '2-digit', minute: '2-digit', hour12: false })}`;
};
let vistos = { t: 0, m: new Map() }; // lo que respondió cada canal, para no volver a preguntar al entrar y salir
export default function AgendaDeportes({ onVer, programas = false, control, onLista }) {
  const [ag, setAg] = useState(null); const [vivos, setVivos] = useState(() => (!programas && Date.now() - vistos.t < 120000 ? new Map(vistos.m) : new Map())); const [buscando, setBuscando] = useState(true);
  useEffect(() => {
    if (programas) { setAg([]); apurar(true); buscarProgramas(120000); const t = setInterval(() => document.hidden || buscarProgramas(), 240000);
      const dejar = oirProgramas((m, b) => { setVivos(new Map([...m].map(([c, r]) => [c, { ...r, c }]))); setBuscando(b); }); return () => { apurar(false); clearInterval(t); dejar(); }; }
    let v = true; const traer = () => agendaDeportes().then((l) => v && setAg(l)).catch(() => v && setAg([])); traer();
    const ver = async () => {
      setBuscando(true); const l = await agendaDeportes().catch(() => []); const n = Date.now() / 60000;
      // primero los que deberían estar transmitiendo según el horario
      const toca = new Set(l.filter((e) => e[3] <= n && n - e[3] < 360).map((e) => e[2]));
      // primero cada transmisión de la agenda que ya tendría que haber empezado (una por una) y después el resto de los canales
      const cola = [...l.filter((e) => e[3] <= n + 5 && n - e[3] < 360).map((e) => [e[0], e[2]]), ...DEPORTES.filter((x) => !toca.has(x[0])).map((x) => [x[0], x[0]])];
      await Promise.all([0, 1, 2].map(async () => { while (cola.length && v) { const [que, c] = cola.shift(); const r = await probarVivo(que); if (!v || r === undefined) continue; vistos.m.set(que, r && { ...r, c }); vistos.t = Date.now(); setVivos(new Map(vistos.m)); } }));
      if (v) setBuscando(false);
    };
    ver(); const t = setInterval(() => { if (!document.hidden) { traer(); ver(); } }, 240000); return () => { v = false; clearInterval(t); };
  }, []);
  const ahora = Date.now() / 60000; const falta = new Set((ag || []).filter((e) => e[3] > ahora + 5).map((e) => e[0])); // todavía no empezó
  // «En directo» es solo lo que el reproductor confirmó que está pasando ahora: nada de grabaciones
  const en = []; for (const [, r] of vivos) if (r && !falta.has(r.id) && !en.some((x) => x.id === r.id) && !/e-?euro|re-?air|conferenc|conferenz|coletiva/i.test(r.title || '')) en.push({ id: r.id, t: r.title || (ag || []).find((e) => e[0] === r.id)?.[1] || '', c: r.c });
  if (programas) { const o = [...QUIEN.keys()]; en.sort((a, b) => o.indexOf(a.c) - o.indexOf(b.c)); } // primero los programas, después las señales de todo el día
  else en.sort((a, b) => !!DE.get(a.c)?.rel - !!DE.get(b.c)?.rel); // primero los que muestran el partido
  const prox = (ag || []).filter((e) => e[3] > ahora && e[3] - ahora < 2880).slice(0, 45);
  // con el control: flechas para moverse y OK para ver. Al celular le llega la misma lista para elegir con el dedo
  const [sel, setSel] = useState(0); const caja = useRef(null); const elegir = (x) => x && onVer({ id: x.id, t: limpiar(x.t), canal: DE.get(x.c)?.n });
  const avs = useAvisos(); const avisar = ([id, t, c, ini]) => { const si = alternarAviso({ id, t: limpiar(t), c: DE.get(c)?.n || '', ini: ini * 60000, key: CANAL_DEPORTES, yt: id }); toast(si ? `Te aviso cuando empiece: ${cuando(ini)}` : 'Aviso quitado', 'BellRing'); };
  const tot = en.length + prox.length, va = Math.min(sel, tot - 1); // con el control se recorre todo: lo que está en directo y lo que viene
  const mio = { mover: (d) => { if (!tot) return false; setSel((i) => Math.min(tot - 1, Math.max(0, Math.min(i, tot - 1) + d))); return true; }, ok: () => { if (!tot) return false; if (va < en.length) elegir(en[va]); else avisar(prox[va - en.length]); return true; }, ver: (id) => elegir(en.find((x) => x.id === id)) };
  useEffect(() => { if (control) control.current = mio; }); // en cada cambio: al pasar de una lista a la otra, la que se va no deja al control sin dueño
  useEffect(() => { caja.current?.querySelector('.sel')?.scrollIntoView({ block: 'nearest' }); }, [sel]);
  const firma = en.map((x) => x.id).join(); useEffect(() => { onLista?.(en.slice(0, 80).map((x) => [x.id, limpiar(x.t), DE.get(x.c)?.n || ''])); }, [firma]);
  useEffect(() => () => { if (control) control.current = null; onLista?.(null); }, []);
  const frenar = (e) => e.stopPropagation();
  return (
    <div className="tv-agenda" ref={caja} onClick={frenar} onDoubleClick={frenar} onPointerDown={frenar} onPointerUp={frenar} onTouchStart={frenar} onTouchMove={frenar} onTouchEnd={frenar} onWheel={frenar}>
      <h3>{programas ? 'Programas en vivo ahora' : 'Partidos y deportes en directo'}</h3>
      {en.length > 0 && <ul>{en.map((x, i) => <li key={x.id}><button className={i === va ? 'sel' : ''} onClick={() => elegir(x)}>
        <img src={`https://i.ytimg.com/vi/${x.id}/mqdefault.jpg`} alt="" /><span><em>● En directo</em><b>{limpiar(x.t)}</b><small>{DE.get(x.c)?.n} · {DE.get(x.c)?.q}</small></span></button></li>)}</ul>}
      {!en.length && <p role="status">{buscando || !ag ? (programas ? 'Buscando quién está al aire…' : 'Buscando qué se está jugando ahora…') : programas ? 'Ahora no hay ninguno al aire. La mayoría transmite de lunes a viernes; esta lista se revisa sola cada cuatro minutos.' : 'Ahora no hay ninguna transmisión gratuita. Esto es lo que viene:'}</p>}
      {programas && en.length > 0 && buscando && <p role="status">Buscando más…</p>}
      {prox.length > 0 && <><h4>Lo que viene</h4><p className="nota">«Relato» es la transmisión que cuenta el partido: se ve a los relatores, no la cancha.</p><ul className="prox">{prox.map((e, i) => { const [id, t, c, ini] = e, si = avisado(avs, id); return <li key={id} className={en.length + i === va && en.length ? 'sel' : ''}><time>{cuando(ini)}</time><span><b>{limpiar(t)}</b><small>{DE.get(c)?.n} · {DE.get(c)?.q}</small></span><button className={'avisame' + (si ? ' on' : '')} aria-pressed={si} onClick={() => avisar(e)}><Ico name={si ? 'Check' : 'BellRing'} size={16} /> {si ? 'Te aviso' : 'Avisame'}</button></li>; })}</ul></>}
    </div>
  );
}
