import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import './styles.css';
import './styles-v2.css';

// Guardar el aviso de instalación para el botón «Instalar» de Ajustes
addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); window.__patoInstall = e; dispatchEvent(new Event('pato-installable')); });

import { startCloud } from './lib/cloud.js';
import { startFit } from './lib/fit.js';
startCloud();

createRoot(document.getElementById('root')).render(<App />);
startFit();

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}));
}
