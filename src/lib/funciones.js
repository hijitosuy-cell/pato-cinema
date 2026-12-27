import { useEffect, useState } from 'react';
// Funciones de la tele que se recuerdan en este aparato: canales favoritos y luz baja
const leer = (k, v) => { try { return JSON.parse(localStorage.getItem(k)) ?? v; } catch { return v; } };
export const favoritos = () => leer('patotv:fav', []);
/** Cuando dos canales se unen, los favoritos y el último visto pasan solos al que quedó */
export function mudarCanales(list) {
  const a = {}; for (const c of list) for (const k of c.antes || []) a[k] = c.key; if (!Object.keys(a).length) return;
  try {
    const f = favoritos(), n = [...new Set(f.map((k) => a[k] || k))]; if (n.join() !== f.join()) { localStorage.setItem('patotv:fav', JSON.stringify(n)); dispatchEvent(new CustomEvent('patotv:guardado', { detail: 'patotv:fav' })); }
    const u = localStorage.getItem('patotv:canal'); if (a[u]) localStorage.setItem('patotv:canal', a[u]);
  } catch {}
}
function useGuardado(k, v0) {
  const [v, set] = useState(() => leer(k, v0));
  useEffect(() => { const f = (e) => e.detail === k && set(leer(k, v0)); addEventListener('patotv:guardado', f); return () => removeEventListener('patotv:guardado', f); }, []);
  return [v, (x) => { try { localStorage.setItem(k, JSON.stringify(x)); } catch {} set(x); dispatchEvent(new CustomEvent('patotv:guardado', { detail: k })); }];
}
export const useFavoritos = () => useGuardado('patotv:fav', []);
export const useLuzBaja = () => useGuardado('patotv:luzbaja', false);
export const useImagen = () => useGuardado('patotv:imagen', 'auto');
export const useSoloFav = () => useGuardado('patotv:solofav', false);
// el canal siguiente o anterior entre los favoritos, en orden de número; null si no hay adónde ir
export const pasoFav = (channels, favs, ci, d) => { const l = channels.map((c, i) => (favs.includes(c.key) ? i : -1)).filter((i) => i >= 0 && i !== ci); if (!l.length) return null; return d > 0 ? l.find((i) => i > ci) ?? l[0] : l.findLast?.((i) => i < ci) ?? l[l.length - 1]; };
export const MINUTOS = [15, 30, 45, 60, 90, 120];
// lo que falta para que se apague, en palabras cortas
export const falta = (hasta, ahora = Date.now()) => { const s = Math.max(0, Math.round((hasta - ahora) / 1000)); return s <= 60 ? `${s} s` : s < 5400 ? `${Math.ceil(s / 60)} min` : `${Math.floor(s / 3600)} h ${Math.ceil((s % 3600) / 60)} min`; };
// avisa cada segundo mientras haya un apagado programado
export function useReloj(activo) { const [, set] = useState(0); useEffect(() => { if (!activo) return; const i = setInterval(() => set((x) => x + 1), 1000); return () => clearInterval(i); }, [!!activo]); }
// las épocas de la tele y la sala
export const STYLES = [['consola50', 'Años 50'], ['t60', 'Años 60'], ['retro', 'Años 70'], ['t80', 'Años 80'], ['t90', 'Años 90'], ['plasma', 'Años 2000'], ['moderna', 'Años 2010'], ['oled', 'Actual'], ['cine', 'Sala de cine']];
