import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import './styles.css';
import './styles-v2.css';

// Guardar el aviso de instalación para el botón «Instalar» de Ajustes
addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); window.__patoInstall = e; dispatchEvent(new Event('pato-installable')); });

import { startCloud } from './lib/cloud.js';
import { startFit } from './lib/fit.js';
import { ES_TV } from './lib/tvcanales.js';
import { startArrows } from './lib/arrows.js';
import { loadSagas } from './data/rooms.js';
// al abrir la app, lo primero es Pato TV
if (!location.hash) history.replaceState(null, '', location.pathname + location.search + '#/tv');
startCloud();

createRoot(document.getElementById('root')).render(<App />);
startFit(); startArrows(); loadSagas();
// Si se publicó una versión nueva mientras la app estaba abierta, recargar en vez de mostrar un error
addEventListener('vite:preloadError', (e) => { e.preventDefault?.(); try { if (sessionStorage.getItem('pc:reloaded') !== location.hash) { sessionStorage.setItem('pc:reloaded', location.hash); location.reload(); } } catch { location.reload(); } });

// Celular acostado: se ve como en la computadora (menú al costado, tele y mando lado a lado), a escala
{
  const meta = document.querySelector('meta[name="viewport"]'), normal = meta?.content;
  const acostado = matchMedia('(orientation: landscape)');
  const aplicar = () => {
    const prueba = /[?&]acostado=1/.test(location.search);
    const cel = prueba || (matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) <= 500);
    const h = cel && (prueba || acostado.matches);
    document.documentElement.classList.toggle('tel-h', h);
    if (meta) meta.content = h && !prueba ? 'width=1100, viewport-fit=cover' : normal;
    setTimeout(() => dispatchEvent(new Event('resize')), 250);
  };
  aplicar(); acostado.addEventListener('change', aplicar); addEventListener('orientationchange', () => setTimeout(aplicar, 120));
}
if ('serviceWorker' in navigator && import.meta.env.PROD) {
  addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}));
}
// la PC comparte su videoteca con los aparatos de casa mientras Pato Cinema esté abierto, en cualquier pantalla (no solo en Pato TV)
if (ES_TV || /^(localhost|127\.0\.0\.1)$/.test(location.hostname)) setTimeout(async () => {
  const [m, v] = await Promise.all([import('./lib/mando.js'), import('./lib/videoteca.js').then((x) => x.listVideos())]);
  if (v.length || m.codigoGuardado()) m.abrirTele().catch(() => {});
  if (v.length && !ES_TV) import('./lib/sonido.js').then((x) => x.revisarSonido());
}, 4000);
if (import.meta.env.PROD) import('./lib/version.js').then((m) => m.vigilarVersion()).catch(() => {});
