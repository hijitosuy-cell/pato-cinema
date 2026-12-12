import React, { useEffect, useState } from 'react';
import { DEPORTES } from '../lib/deportes.js';
import { agendaDeportes } from '../lib/tvcanales.js';
import { probarVivo } from '../lib/ytvivo.js';

// Canal «Partidos en directo»: qué se está jugando ahora y qué viene, con la transmisión oficial y gratuita de cada uno
const DE = new Map(DEPORTES.map(([id, , n, q, rel]) => [id, { n, q, rel }]));
const limpiar = (t) => t.replace(/^[^\p{L}\p{N}¡¿#]+/u, '').replace(/^(en vivo|live|watch live|ao vivo( e com imagens)?)\b\s*[🔴|:\-–]*\s*/iu, '').replace(/\s*(en vivo)?\s*🔴\s*/gu, ' ').trim();
const cuando = (m) => {
  const d = new Date(m * 60000), hoy = new Date(); const dia = Math.round((new Date(d).setHours(0, 0, 0, 0) - new Date(hoy).setHours(0, 0, 0, 0)) / 864e5);
  return `${dia === 0 ? 'Hoy' : dia === 1 ? 'Mañana' : d.toLocaleDateString('es', { weekday: 'long' }).replace(/^./, (x) => x.toUpperCase())} ${d.toLocaleTimeString('es', { hour: '2-digit', minute: '2-digit', hour12: false })}`;
};
let vistos = { t: 0, m: new Map() }; // lo que respondió cada canal, para no volver a preguntar al entrar y salir
export default function AgendaDeportes({ onVer }) {
  const [ag, setAg] = useState(null); const [vivos, setVivos] = useState(() => (Date.now() - vistos.t < 120000 ? new Map(vistos.m) : new Map())); const [buscando, setBuscando] = useState(true);
  useEffect(() => {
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
  en.sort((a, b) => !!DE.get(a.c)?.rel - !!DE.get(b.c)?.rel); // primero los que muestran el partido
  const prox = (ag || []).filter((e) => e[3] > ahora && e[3] - ahora < 2880).slice(0, 45);
  const frenar = (e) => e.stopPropagation();
  return (
    <div className="tv-agenda" onClick={frenar} onDoubleClick={frenar} onPointerDown={frenar} onPointerUp={frenar} onTouchStart={frenar} onTouchMove={frenar} onTouchEnd={frenar} onWheel={frenar}>
      <h3>Partidos y deportes en directo</h3>
      {en.length > 0 && <ul>{en.map((x) => <li key={x.id}><button onClick={() => onVer({ id: x.id, t: limpiar(x.t), canal: DE.get(x.c)?.n })}>
        <img src={`https://i.ytimg.com/vi/${x.id}/mqdefault.jpg`} alt="" /><span><em>● En directo</em><b>{limpiar(x.t)}</b><small>{DE.get(x.c)?.n} · {DE.get(x.c)?.q}</small></span></button></li>)}</ul>}
      {!en.length && <p role="status">{buscando || !ag ? 'Buscando qué se está jugando ahora…' : 'Ahora no hay ninguna transmisión gratuita. Esto es lo que viene:'}</p>}
      {prox.length > 0 && <><h4>Lo que viene</h4><p className="nota">«Relato» es la transmisión que cuenta el partido: se ve a los relatores, no la cancha.</p><ul className="prox">{prox.map(([id, t, c, ini]) => <li key={id}><time>{cuando(ini)}</time><span><b>{limpiar(t)}</b><small>{DE.get(c)?.n} · {DE.get(c)?.q}</small></span></li>)}</ul></>}
    </div>
  );
}
