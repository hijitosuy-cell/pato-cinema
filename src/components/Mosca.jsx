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

export default function Mosca({ vivo, tema = '', logo = '' }) {
  ponerCss();
  // todas las moscas van con el mismo reloj: al volver a aparecer sigue donde iba, no arranca de cero
  const demora = `-${((Date.now() / 1000) % T).toFixed(2)}s`;
  return (
    <div className={'mosca' + (tema ? ' tema-' + tema : '') + ''} aria-hidden="true">
      <div className="mosca-pato"><img src={logo ? `mascot/mosca3d-${logo}.webp?1` : 'mascot/mosca3d.webp?5'} alt="" draggable="false" style={{ animation: `mosca-pato ${T.toFixed(3)}s step-end ${demora} infinite` }} /></div>
      {vivo && <div className="mosca-vivo"><i />{tema === 'mudo' ? 'EN FUNCIÓN' : 'EN VIVO'}</div>}
    </div>
  );
}
