import React, { useEffect, useState } from 'react';
import { Ico } from './icons.jsx';

// Aviso para instalar Pato Cinema como app (PC, Android, iPhone). Aparece solo en el navegador,
// nunca dentro de la app ya instalada, y se puede cerrar.
const standalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const ios = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const local = () => /^(localhost|127\.0\.0\.1)$/.test(location.hostname);

export default function InstallBar() {
  const [can, setCan] = useState(!!window.__patoInstall);
  const [hide, setHide] = useState(() => { try { return standalone() || local() || +localStorage.getItem('pc:install-hide') > Date.now(); } catch { return standalone(); } });
  const [help, setHelp] = useState(false);
  useEffect(() => { const f = () => setCan(true); addEventListener('pato-installable', f); const g = () => setHide(true); addEventListener('appinstalled', g); return () => { removeEventListener('pato-installable', f); removeEventListener('appinstalled', g); }; }, []);
  if (hide) return null;
  const close = () => { setHide(true); try { localStorage.setItem('pc:install-hide', String(Date.now() + 7 * 864e5)); } catch {} };
  const install = async () => {
    const e = window.__patoInstall;
    if (!e) { setHelp(true); return; }
    e.prompt(); const r = await e.userChoice.catch(() => null); window.__patoInstall = null;
    if (r?.outcome === 'accepted') setHide(true); else setCan(false);
  };
  const isIos = ios();
  return (
    <div className="install-bar" role="region" aria-label="Instalar Pato Cinema">
      <img src="icons/icon-192.png" alt="" />
      <div className="grow">
        <b>Instalá Pato Cinema</b>
        {!help ? <small>{isIos ? 'Tocá Compartir y luego «Agregar a inicio».' : 'Queda como una app, con su ícono, y se actualiza sola.'}</small>
          : <small>{isIos ? 'En Safari: botón Compartir (cuadrado con flecha) → «Agregar a inicio».' : 'En Chrome o Edge: menú ⋮ → «Instalar Pato Cinema» o el ícono de instalar en la barra de direcciones. En Android: menú ⋮ → «Instalar app».'}</small>}
      </div>
      {!isIos && <button className="btn primary sm" onClick={install}><Ico name="Download" size={16} /> {can ? 'Instalar' : 'Cómo instalar'}</button>}
      <button className="btn icon sm" onClick={close} aria-label="Ahora no"><Ico name="X" size={18} /></button>
    </div>
  );
}
