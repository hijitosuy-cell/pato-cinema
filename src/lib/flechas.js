import { useEffect, useRef } from 'react';
import { boton } from './tvcanales.js';
/** Con el control de la tele: las flechas pasan de botón en botón dentro de un cartel, y «volver» lo cierra */
export function useFlechas(caja, onClose) {
  const cerrar = useRef(onClose); cerrar.current = onClose;
  useEffect(() => {
    caja.current?.querySelector('button.on, button')?.focus({ preventScroll: true });
    const k = (e) => {
      if (caja.current?.querySelector('.clave') && /^(\d|Backspace)$/.test(e.key)) { e.preventDefault(); e.stopImmediatePropagation(); caja.current.querySelector('.clave').dispatchEvent(new CustomEvent('tecla', { detail: e.key })); return; }
      if (e.target.tagName === 'INPUT' && e.key !== 'Escape' && e.key !== 'ArrowDown' && e.key !== 'ArrowUp') { e.stopImmediatePropagation(); return; }
      const b = boton(e); if (b === 'volver' || e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); cerrar.current(); return; }
      if (!/^(arriba|abajo|izq|der|ok)$/.test(b || '')) { e.stopImmediatePropagation(); return; } e.stopImmediatePropagation(); if (b === 'ok') return;
      e.preventDefault(); const l = [...(caja.current?.querySelectorAll('button:not(:disabled, .gal-n)') || [])], a = document.activeElement?.getBoundingClientRect(); if (!a || !caja.current?.contains(document.activeElement)) { l[0]?.focus(); return; }
      const cx = (r) => r.left + r.width / 2, cy = (r) => r.top + r.height / 2, v = b === 'arriba' || b === 'abajo', s = b === 'abajo' || b === 'der' ? 1 : -1;
      const m = l.map((x) => [x, x.getBoundingClientRect()]).map(([x, r]) => [x, (v ? cy(r) - cy(a) : cx(r) - cx(a)) * s, Math.abs(v ? cx(r) - cx(a) : cy(r) - cy(a))]).filter(([, d]) => d > 8).sort((p, q) => p[1] + p[2] * 2 - q[1] - q[2] * 2)[0];
      m?.[0].focus();
    };
    addEventListener('keydown', k, true); return () => removeEventListener('keydown', k, true);
  }, []);
}
