import { useEffect, useRef, useState } from 'react';
// Marcar el número de un canal con calma: se espera mientras el número todavía pueda seguir (1 → 10 → 100)
// y se va enseguida cuando ya no puede ser otro. Con OK o IR se va en el momento.
export function useNumero(max, ir) {
  const [num, setNum] = useState(''); const n = useRef(''), t = useRef(); const irR = useRef(); irR.current = ir;
  const maxR = useRef(); maxR.current = max || 999;
  const poner = (x) => { n.current = x; setNum(x); };
  const borrar = () => { clearTimeout(t.current); poner(''); };
  const ya = () => { const v = n.current; borrar(); if (+v) irR.current(+v); };
  const marcar = (d) => {
    clearTimeout(t.current); const s = (n.current.length >= 3 ? '' : n.current) + d; poner(s);
    const listo = s.length >= 3 || (+s > 0 && +s * 10 > maxR.current);
    t.current = setTimeout(ya, listo ? 700 : 3500);
  };
  useEffect(() => () => clearTimeout(t.current), []);
  return { num, marcar, borrar, ya, hay: () => !!n.current };
}
