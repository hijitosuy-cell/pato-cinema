// El fondo de Pato TV: la sala 3D de la década de la tele elegida. Si el aparato no puede con 3D queda un fondo liso del color de la época.
import { useEffect, useRef, useState } from 'react';

// los navegadores de las teles tienen poca memoria: ahí la sala va en calidad liviana
const ES_TELE = /Tizen|Web0S|WebOS|SMART-?TV|HbbTV|BRAVIA|AFT[A-Z]|Android TV|GoogleTV|CrKey/i.test(navigator.userAgent);

// dónde está la tele en la página: la sala arma ahí el televisor y su rack en 3D, y el video de la página queda en su pantalla
const medidas = () => {
  const q = (x) => document.querySelector(x)?.getBoundingClientRect(), o = q('.ptv-room'), c = q('.ptv-set .crt-body'), t = q('.ptv-set .crt'), angosta = innerWidth <= 1020 || document.documentElement.classList.contains('tel-h'), r = q(angosta ? '.ptv-quick' : '.ptv-console');
  if (!o?.width || !c?.width || !r?.height || document.fullscreenElement || document.documentElement.classList.contains('pf-on')) return null;
  const n = Math.round, aire = angosta ? Math.min(26, (o.width - t.width) / 2 - 2) : 0, ancho = angosta ? Math.max(r.width + 28, t.width + aire * 2) / 2 : r.width / 2, m = (r.left + r.right) / 2 - o.left;
  return { w: n(o.width), h: n(o.height), angosta, cuerpo: { x0: n(c.left - o.left), x1: n(c.right - o.left), y0: n(c.top - o.top), y1: n(c.bottom - o.top) }, tele: { y1: n(t.bottom - o.top) }, rack: { x0: n(Math.max(4, m - ancho)), x1: n(Math.min(o.width - 4, m + ancho)), y1: n(r.bottom - o.top + (angosta ? 22 : 16)) } };
};

export default function SalaTele({ look, luz, onLista }) {
  const caja = useRef(null), sala = useRef(null), actual = useRef(look), laLuz = useRef(luz); const [lista, setLista] = useState(false);
  actual.current = look; laLuz.current = luz;
  useEffect(() => {
    let fuera = false; const ver = window.ResizeObserver && new ResizeObserver(() => sala.current?.medir()); const c = document.createElement('canvas');
    const sin = () => { if (fuera) return; onLista?.(false); c.remove(); }; c.addEventListener('webglcontextlost', sin); const tarde = setTimeout(() => !sala.current && onLista?.(false), 6000);
    const t = setTimeout(() => import('../three/Sala3D.js').then((m) => {
      if (fuera) return; caja.current?.append(c); sala.current = m.crearSala(c, actual.current, medidas, ES_TELE, laLuz.current); if (import.meta.env.DEV || /^4330$/.test(location.port)) window.__sala = sala.current; ver?.observe(document.querySelector('.ptv-set')); requestAnimationFrame(() => !fuera && (setLista(true), onLista?.(true)));
    }).catch(sin), 0);
    return () => { fuera = true; clearTimeout(t); clearTimeout(tarde); c.removeEventListener('webglcontextlost', sin); ver?.disconnect(); sala.current?.fin(); sala.current = null; c.remove(); };
  }, []); // eslint-disable-line
  useEffect(() => { try { sala.current?.poner(look); } catch {} }, [look]);
  useEffect(() => { try { sala.current?.luz(luz); } catch {} }, [luz]);
  useEffect(() => { const t = setTimeout(() => sala.current?.medir(), lista ? 60 : 0); return () => clearTimeout(t); }, [lista]);
  return (
    <div className="ptv-room" aria-hidden="true">
      <div className={'ptv-sala' + (lista ? ' on' : '')} ref={caja} />
    </div>
  );
}
