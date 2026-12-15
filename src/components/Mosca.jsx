import React from 'react';

// Logo de Pato TV en 3D en la esquina, como la mosca de los canales: el pato dentro de una tele que cada tanto
// se transforma en «PATO TV» y vuelve. Los cuadros ya vienen dibujados (scripts/mosca3d.html, una hoja de 8 × 12).
// La animación la mueve la placa de video por su cuenta (CSS con transform): no se traba aunque la página esté ocupada.
const COL = 8, FILAS = 12, N = 96, FPS = 30, NOMBRE = 58, QUIETO = 5, CADA = 18;
const T = NOMBRE / FPS + QUIETO + (N - NOMBRE) / FPS + CADA; // segundos de una vuelta entera
const pos = (n) => { n %= N; return `translate(${(-(n % COL) / COL * 100).toFixed(4)}%, ${(-Math.floor(n / COL) / FILAS * 100).toFixed(4)}%)`; };
const css = (() => {
  const k = []; const pone = (t, n) => k.push(`${(t / T * 100).toFixed(4)}%{transform:${pos(n)}}`);
  for (let n = 0; n <= NOMBRE; n++) pone(n / FPS, n); // el pato se vuelve «PATO TV»
  const t1 = NOMBRE / FPS + QUIETO; // queda el nombre un rato
  for (let n = NOMBRE; n <= N; n++) pone(t1 + (n - NOMBRE) / FPS, n); // y vuelve a ser el pato
  k.push(`100%{transform:${pos(0)}}`);
  return `@keyframes mosca-pato{${k.join('')}}`;
})();
let puesto = false;
const ponerCss = () => { if (puesto || typeof document === 'undefined') return; puesto = true; const s = document.createElement('style'); s.textContent = css; document.head.appendChild(s); };

export default function Mosca({ vivo, tema = '', navidad = false }) {
  ponerCss();
  // todas las moscas van con el mismo reloj: al volver a aparecer sigue donde iba, no arranca de cero
  const demora = `-${((Date.now() / 1000) % T).toFixed(2)}s`;
  return (
    <div className={'mosca' + (tema ? ' tema-' + tema : '') + (navidad ? ' con-gorro' : '')} aria-hidden="true">
      {navidad && <svg className="mosca-gorro" viewBox="0 0 100 80"><path d="M8 66 C20 30 52 6 86 18 C70 26 64 40 66 62 Z" fill="#d4202f" /><path d="M14 60 C34 52 56 52 74 58" stroke="#c11a28" strokeWidth="4" fill="none" opacity=".5" /><rect x="2" y="58" width="76" height="16" rx="8" fill="#fff" /><circle cx="88" cy="20" r="9" fill="#fff" /></svg>}
      <div className="mosca-pato"><img src="mascot/mosca3d.webp?5" alt="" draggable="false" style={{ animation: `mosca-pato ${T.toFixed(3)}s step-end ${demora} infinite` }} /></div>
      {vivo && <div className="mosca-vivo"><i />{tema === 'mudo' ? 'EN FUNCIÓN' : 'EN VIVO'}</div>}
    </div>
  );
}
