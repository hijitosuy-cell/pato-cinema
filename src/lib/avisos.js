import { useSyncExternalStore } from 'react';
// «Avisame»: partidos y programas marcados para que la app avise cuando empiezan. Se guardan en este aparato.
// aviso: { id, t: título, c: canal (nombre), ini: ms, key: clave del canal, yt: id del directo si lo tiene }
const K = 'patotv:avisos', TARDE = 25 * 60000; const subs = new Set();
const leer = () => { try { const n = Date.now(); return (JSON.parse(localStorage.getItem(K)) || []).filter((a) => a.ini > n - TARDE); } catch { return []; } };
let lista = leer();
const poner = (l) => { lista = l.sort((a, b) => a.ini - b.ini).slice(0, 60); try { localStorage.setItem(K, JSON.stringify(lista)); } catch {} subs.forEach((f) => f()); };
export const useAvisos = () => useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, () => lista);
export const avisado = (l, id) => l.some((a) => a.id === id);
/** Marca o desmarca. Devuelve true si quedó marcado */
export function alternarAviso(a) {
  if (avisado(lista, a.id)) { poner(lista.filter((x) => x.id !== a.id)); return false; }
  poner([...leer(), a]); try { if (window.Notification?.permission === 'default') Notification.requestPermission().catch(() => {}); } catch {} return true;
}
export const quitarAviso = (id) => poner(lista.filter((x) => x.id !== id));
/** El que toca avisar ahora (un minuto antes de empezar, y hasta 25 después si la app estaba cerrada) */
export const queToca = () => { const n = Date.now(); return leer().find((a) => a.ini - 60000 <= n) || null; };
