// «Pato Control»: el control remoto como app aparte en la pantalla de inicio del celular
import React from 'react';
import { createRoot } from 'react-dom/client';
import './styles.css';
import './styles-v2.css';
import Mando from './pages/Mando.jsx';

addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); window.__patoInstall = e; dispatchEvent(new Event('pato-installable')); });
const deLaDireccion = (new URLSearchParams(location.search).get('t') || '').match(/^[a-z0-9]{4,8}$/i)?.[0] || (location.hash.match(/^#\/(?:mando\/)?([a-z0-9]{4,8})$/i) || [])[1] || '';
const instalada = navigator.standalone || matchMedia('(display-mode: standalone)').matches;
// ya instalada manda el último aparato que se usó; desde un código recién escaneado, ese código
const guardado = (() => { try { return localStorage.getItem('patotv:mando-tele'); } catch { return null; } })();
createRoot(document.getElementById('root')).render(<Mando id={instalada && guardado ? '' : deLaDireccion} app />);
if ('serviceWorker' in navigator && import.meta.env.PROD) addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}));
