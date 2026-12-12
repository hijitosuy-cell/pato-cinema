// Los aparatos de casa (tele, PC) que este aparato ya conoce. Se enlaza una sola vez: al conectarse,
// los aparatos se cuentan entre ellos los códigos que conocen, así que con enlazar uno aparecen todos.
import { ES_TV } from './tvcanales.js';
const CLAVE = 'patotv:familia';
const bien = (x) => x && typeof x.id === 'string' && x.id !== 'null' && /^[a-z0-9]{4,8}$/.test(x.id) && typeof x.n === 'string';
const leer = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
const guardados = () => { try { return JSON.parse(leer(CLAVE) || '[]').filter(bien); } catch { return []; } };
export function familia() {
  const l = guardados();
  // los códigos guardados por versiones anteriores siguen sirviendo
  for (const [k, n] of [['patotv:casa', 'PC'], ['patotv:mando-tele', 'Tele']]) { const id = leer(k); if (bien({ id, n }) && !l.some((x) => x.id === id)) l.push({ id, n }); }
  const yo = leer('patotv:mando-id'); return l.filter((x) => x.id !== yo);
}
export function aprender(nuevos) {
  if (!Array.isArray(nuevos)) return;
  const l = guardados(), yo = leer('patotv:mando-id'); let cambio = false;
  for (const x of nuevos.slice(0, 8)) {
    if (!bien(x) || x.id === yo) continue; const ya = l.find((y) => y.id === x.id);
    if (!ya) { l.unshift({ id: x.id, n: x.n.slice(0, 12) }); cambio = true; } else if (x.yo && ya.n !== x.n) ya.n = x.n.slice(0, 12);
  }
  try { localStorage.setItem(CLAVE, JSON.stringify(l.slice(0, 8))); navigator.storage?.persist?.().catch(() => {}); } catch {}
  if (cambio) dispatchEvent(new Event('patotv:familia'));
}
export function olvidar(id) {
  const l = guardados().filter((x) => x.id !== id);
  try { localStorage.setItem(CLAVE, JSON.stringify(l)); for (const k of ['patotv:casa', 'patotv:mando-tele']) if (leer(k) === id) localStorage.removeItem(k); } catch {}
}
export const soy = () => (ES_TV ? 'Tele' : 'PC');
// lo que este aparato le cuenta a otro: a quiénes conoce y, si recibe conexiones, quién es
export const presentarse = (id) => ({ fam: [...(id ? [{ id, n: soy(), yo: true }] : []), ...familia()] });
