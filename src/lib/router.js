import { useSyncExternalStore } from 'react';

const sub = (f) => { addEventListener('hashchange', f); return () => removeEventListener('hashchange', f); };
export function useRoute() {
  const hash = useSyncExternalStore(sub, () => location.hash || '#/');
  const [path, qs] = hash.slice(1).split('?');
  const parts = path.split('/').filter(Boolean).map(decodeURIComponent);
  return { path, parts, query: Object.fromEntries(new URLSearchParams(qs || '')), hash };
}
export function go(to) { if (location.hash !== to) location.hash = to; }
let inApp = 0; addEventListener('hashchange', () => { inApp++; });
// Cambia de ruta sin dejar un paso en el historial (redirecciones): así «Volver» no rebota a la misma ficha
export function replace(to) { if (location.hash === to) return; inApp--; location.replace(location.href.split('#')[0] + to); }
export function back(fallback = '#/') { if (inApp > 0) { inApp -= 2; history.back(); } else go(fallback); }

export const workPath = (id) => `#/obra/${encodeURIComponent(id)}`;
export const personPath = (id) => `#/persona/${encodeURIComponent(id)}`;
export const playPath = (id, extra = '') => `#/ver/${encodeURIComponent(id)}${extra}`;
// Un capítulo suelto (p. ej. el especial de Navidad de una serie) abre su serie en ese capítulo
export const itemWork = (it) => workPath(it?.series || it?.id);
export const itemPlay = (it) => (it?.series ? playPath(it.series, it.ep ? `?s=${it.ep.s}&e=${it.ep.e}` : '') : playPath(it?.id));
export const itemTitle = (it) => (it?.series && it.show ? `${it.show}: ${it.title}` : it?.title);
