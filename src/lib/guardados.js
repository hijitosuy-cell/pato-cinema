import { useEffect, useState } from 'react';

// «Ver más tarde»: los programas de Pato TV que se guardan para verlos después, enteros y desde el principio,
// como en YouTube. Viven en este aparato (la PC o la tele); el celular los guarda y los elige a distancia.
const CLAVE = 'patotv:guardados', EV = 'patotv:guardados';
const leer = () => { try { const l = JSON.parse(localStorage.getItem(CLAVE) || '[]'); return Array.isArray(l) ? l : []; } catch { return []; } };
const escribir = (l) => { try { localStorage.setItem(CLAVE, JSON.stringify(l.slice(0, 300))); } catch {} dispatchEvent(new Event(EV)); };

export const guardados = leer;
/** Lo que se puede guardar del programa que se está viendo: un video entero de YouTube o un archivo, nunca un directo */
export const idGuardado = (g) => g.yt || g.url;
export function guardar(g) {
  const l = leer(), id = idGuardado(g); if (!id) return false;
  if (l.some((x) => idGuardado(x) === id)) return false;
  escribir([{ ...g, at: Date.now() }, ...l]); return true;
}
export const quitarGuardado = (id) => escribir(leer().filter((x) => idGuardado(x) !== id));
/** Dónde quedó: para seguir desde ahí la próxima vez (al terminar vuelve a cero) */
export const posGuardado = (id, pos) => { const l = leer(), x = l.find((y) => idGuardado(y) === id); if (!x) return; x.pos = x.dur && pos > x.dur - 30 ? 0 : Math.floor(pos); x.visto = Date.now(); try { localStorage.setItem(CLAVE, JSON.stringify(l)); } catch {} };
export function useGuardados() {
  const [l, set] = useState(leer);
  useEffect(() => { const f = () => set(leer()); addEventListener(EV, f); addEventListener('storage', f); return () => { removeEventListener(EV, f); removeEventListener('storage', f); }; }, []);
  return l;
}
export const fotoGuardado = (g) => g.img || (g.yt ? `https://i.ytimg.com/vi/${g.yt}/mqdefault.jpg` : null);
export const duracion = (s) => { if (!s) return ''; s = Math.round(s); const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = s % 60; return h ? `${h}:${String(m).padStart(2, '0')}:${String(x).padStart(2, '0')}` : `${m}:${String(x).padStart(2, '0')}`; };
