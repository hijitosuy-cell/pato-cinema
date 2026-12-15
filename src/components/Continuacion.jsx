import React, { useEffect, useRef, useState } from 'react';
import { frase } from '../lib/temas.js';

// Los avisos de la tele: «A continuación» (abajo, mientras mirás) y la placa entre un programa y otro.
const hm = (d) => `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
export const fotoDe = (it) => it?.yt ? `https://i.ytimg.com/vi/${it.yt}/mqdefault.jpg` : it?.iaId ? `https://archive.org/services/img/${it.iaId}` : null;
// título corto, sin emojis ni lo que el canal agrega después de la barra
export const corto = (t) => {
  const x = String(t || '').replace(/[\p{Extended_Pictographic}️‍\u{1F1E6}-\u{1F1FF}]/gu, '').replace(/#\S+/g, '').replace(/\s+/g, ' ').trim();
  const a = x.split(/\s*[|•]\s*|\s\/\/\s/).map((s) => s.trim()).filter((s) => s.length > 3); return (a[0] && a[0].length >= 8 ? a[0] : a.slice(0, 2).join(' · ')) || x || 'Próximo programa';
};
function Foto({ it }) { const [mal, setMal] = useState(false); const u = fotoDe(it); useEffect(() => setMal(false), [u]); return u && !mal ? <img src={u} alt="" onError={() => setMal(true)} /> : null; }

// faltan 45 s, a los 25 s de entrar y cada 12 minutos: aparece 11 segundos
export function AContinuacion({ air, ahora, oculto }) {
  const [ver, setVer] = useState(null); // null | 'sigue' | 'luego'
  const id = `${air?.it.yt || air?.it.iaId || air?.it.title}`;
  useEffect(() => {
    setVer(null); if (!air?.next || air.it.live || air.it.feed || air.it.dur < 100) return;
    const entro = Date.now(); let hasta = 0, ult = 0;
    const t = setInterval(() => {
      const n = Date.now(), falta = (air.endsAt - ahora()) / 1000, miro = (n - entro) / 1000;
      if (n < hasta) { setVer(hasta - n < 4500 && falta > 60 ? 'luego' : 'sigue'); return; }
      setVer(null); if (n - ult < 60000 && ult && falta > 46) return;
      const fin = falta <= 45 && falta > 34, pase = falta > 90 && (miro >= 25 && !ult || ult && n - ult > 12 * 60000);
      if (fin || pase) { ult = n; hasta = n + (pase ? 11000 : 14000); setVer('sigue'); }
    }, 500);
    return () => clearInterval(t);
  }, [id, +air?.endsAt > 0]);
  if (!ver || oculto || !air?.next) return null;
  const luego = ver === 'luego' && air.after, it = luego ? air.after : air.next, falta = Math.max(0, Math.round((air.endsAt - ahora()) / 1000)), corr = ahora() - Date.now(), a = new Date((luego ? air.afterAt : air.nextAt) - corr);
  return (
    <div className="tv-sigue" key={ver} aria-live="off">
      <Foto it={it} />
      <div><em>{luego ? `Más tarde · ${hm(a)}` : falta <= 60 ? 'En instantes' : `A continuación · ${hm(a)}`}</em><b>{corto(it.title)}</b></div>
    </div>
  );
}

// «Estás viendo…»: a los 5 minutos y cada 12, sin pisar a «A continuación». En los directos y las cámaras, a los 20 segundos y cada 8 minutos
export function EstasViendo({ air, titulo, canal, vivo, sinAviso, faltan, oculto, tema = '' }) {
  const [ver, setVer] = useState(false); const id = `${canal}|${titulo}`;
  useEffect(() => {
    setVer(false); if (!titulo) return; const solo = vivo || sinAviso; let hasta = 0, sig = Date.now() + (solo ? 20000 : 5 * 60000);
    const t = setInterval(() => {
      const n = Date.now(); if (n < hasta) return; if (hasta) { hasta = 0; setVer(false); }
      if (n >= sig) { sig = n + (solo ? 8 : 12) * 60000; if (!solo && faltan?.() < 90) return; hasta = n + 10000; setVer(true); }
    }, 500);
    return () => clearInterval(t);
  }, [id, vivo]);
  if (!ver || oculto || !titulo) return null;
  return <div className={'tv-sigue' + (tema ? ' tema-' + tema : '')} aria-live="off"><Foto it={air?.it} /><div><em>{vivo ? frase(tema, 'vivo', 'Estás viendo en vivo') : frase(tema, 'viendo', 'Estás viendo')} · {canal}</em><b>{corto(titulo)}</b></div></div>;
}

// los primeros segundos de cada video: la foto del programa, desenfocada, con el nombre; después se va y queda solo el video

// placa que tapa el cambio de programa
// La misma cortina con seis fondos que se turnan (la dibuja scripts/mosca3d.html). La próxima se baja con calma, para que arranque al instante cuando haga falta
const ESTILOS = ['azul', 'violeta', 'verde', 'dorada', 'turquesa', 'noche']; const listas = new Map();
let turno = (() => { try { return (+localStorage.getItem('patotv:telon') || 0) % ESTILOS.length; } catch { return 0; } })();
export const prepararCortina = () => { const m = ESTILOS[turno]; if (listas.has(m)) return; listas.set(m, null); fetch(`mascot/cortina-${m}.mp4`).then((r) => (r.ok ? r.blob() : Promise.reject())).then((b) => listas.set(m, URL.createObjectURL(b))).catch(() => listas.delete(m)); };
const otraCortina = () => { const m = ESTILOS[turno]; turno = (turno + 1) % ESTILOS.length; try { localStorage.setItem('patotv:telon', turno); } catch {} setTimeout(prepararCortina, 6000); return { m, src: listas.get(m) || `mascot/cortina-${m}.mp4` }; };
const arrancar = (v) => { if (v) { v.muted = true; v.play().catch(() => { v.poster = v.dataset.foto; }); } };
// La cortina del canal. Tapa el paso de un programa a otro y también los primeros segundos de cada video de YouTube,
// cuando su reproductor muestra el título y los botones. `abierta` la baja; al soltarla se cierra sola.
export function Cortina({ abierta, cargando, air, titulo, vivo, callado, quieta, promo, tema = '', navidad = false }) {
  const [esta, setEsta] = useState(abierta); const de = useRef(null);
  useEffect(() => { if (abierta) { setEsta(true); return; } const t = setTimeout(() => setEsta(false), 480); return () => clearTimeout(t); }, [abierta]);
  if (abierta && !esta || !de.current) de.current = { cargando, ...otraCortina() }; if (abierta) Object.assign(de.current, { it: air?.it, titulo, vivo, promo, tema, navidad });
  const x = de.current; if (!abierta && !esta) { de.current = null; return null; }
  return (
    <div className={'tv-placa' + (x.cargando ? ' ya' : '') + (abierta ? '' : ' sale') + (x.tema ? ' tema-' + x.tema : '') + (x.navidad ? ' con-nieve' : '')} aria-hidden="true">
      {/* En las teles queda el logo quieto: muchas no pueden pasar dos videos a la vez */}
      {quieta ? <img className="tv-placa-video" src={`mascot/cortina-${x.m}.webp`} alt="" /> : <video className="tv-placa-video" src={x.src} data-foto={`mascot/cortina-${x.m}.webp`} autoPlay muted playsInline preload="auto" disablePictureInPicture ref={arrancar} />}
      <div className="tema-capa" />{x.navidad && <div className="tema-nieve"><i /><i /><i /></div>}
      {x.promo ? (
        <div className="tv-promo">
          <h3><em>{x.promo.sobre}</em>{x.promo.titulo}</h3>
          <div className="tv-promo-l">{x.promo.filas.map((f, i) => <div className="tv-promo-f" key={f.n} style={{ animationDelay: `${1.4 + i * .35}s` }}><Foto it={f.it} /><div><em><i>{f.n}</i>{f.hora} · {f.canal}</em><b>{corto(f.titulo)}</b></div></div>)}</div>
        </div>
      ) : !(x.cargando && callado) && x.it && <div className="tv-placa-ya"><Foto it={x.it} /><div><em>{x.vivo ? frase(x.tema, 'vivo', 'En vivo') : x.cargando ? frase(x.tema, 'ahora', 'Ahora') : frase(x.tema, 'sigue', 'Comienza ahora')}</em><b>{corto(x.titulo)}</b></div></div>}
    </div>
  );
}
