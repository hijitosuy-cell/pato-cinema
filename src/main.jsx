import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import './styles.css';
import './styles-v2.css';

// Guardar el aviso de instalación para el botón «Instalar» de Ajustes
addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); window.__patoInstall = e; dispatchEvent(new Event('pato-installable')); });

import { startCloud } from './lib/cloud.js';
import { startFit } from './lib/fit.js';
import { startArrows } from './lib/arrows.js';
import { loadSagas } from './data/rooms.js';
startCloud();

createRoot(document.getElementById('root')).render(<App />);
startFit(); startArrows(); loadSagas();
// Si se publicó una versión nueva mientras la app estaba abierta, recargar en vez de mostrar un error
addEventListener('vite:preloadError', (e) => { e.preventDefault?.(); try { if (sessionStorage.getItem('pc:reloaded') !== location.hash) { sessionStorage.setItem('pc:reloaded', location.hash); location.reload(); } } catch { location.reload(); } });

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}));
}
