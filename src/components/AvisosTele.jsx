import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Ico } from './icons.jsx';
import { corto } from './Continuacion.jsx';
import { queToca, quitarAviso, useAvisos } from '../lib/avisos.js';

// El cartel «Ya empieza»: aparece en cualquier parte de la app (también en pantalla completa) y lleva derecho al canal
export default function AvisosTele() {
  const lista = useAvisos(); const [a, setA] = useState(null); const [, pinta] = useState(0);
  useEffect(() => {
    const ver = () => setA((x) => {
      if (x) return x; const t = queToca(); if (!t) return null;
      if (document.hidden) try { if (window.Notification?.permission === 'granted') { const n = new Notification(`Ya empieza: ${t.t}`, { body: `En Pato TV · ${t.c}`, icon: 'icons/icon-192.png', tag: t.id }); n.onclick = () => { window.focus(); n.close(); }; } } catch {}
      return t;
    });
    ver(); const i = setInterval(ver, 10000), f = () => pinta((x) => x + 1); document.addEventListener('fullscreenchange', f); return () => { clearInterval(i); document.removeEventListener('fullscreenchange', f); };
  }, [lista]);
  if (!a) return null;
  const listo = () => { quitarAviso(a.id); setA(null); };
  const ir = () => {
    listo(); try { sessionStorage.setItem('patotv:ir', JSON.stringify(a)); localStorage.setItem('patotv:canal', a.key); } catch {}
    if (/^#\/tv/.test(location.hash)) dispatchEvent(new CustomEvent('patotv:ir')); else location.hash = '#/tv';
  };
  const falta = Math.round((a.ini - Date.now()) / 60000);
  return createPortal(<div className="aviso-ya" role="alert" onClick={(e) => e.stopPropagation()} onDoubleClick={(e) => e.stopPropagation()}>
    <span className="aviso-i"><Ico name="BellRing" size={22} /></span>
    <span className="aviso-t"><small>{falta >= 0 ? 'Ya empieza' : `Empezó hace ${-falta} min`} · {a.c}</small><b>{corto(a.t)}</b></span>
    <button className="aviso-ver" onClick={ir}>Ver</button><button className="aviso-x" onClick={listo} aria-label="Cerrar el aviso"><Ico name="X" size={18} /></button>
  </div>, document.fullscreenElement || document.body);
}
