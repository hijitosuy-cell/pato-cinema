import React, { useEffect, useRef } from 'react';

// Logo de Pato TV en 3D en la esquina, como la mosca de los canales: el pato dentro de una tele que cada tanto
// se transforma en «PATO TV» y vuelve. Los cuadros ya vienen dibujados (scripts/mosca3d.html): quieto no gasta batería.
const W = 400, H = 210, N = 96, COL = 8, FPS = 30, NOMBRE = 58, CADA = 18000, QUIETO = 5000;
let hoja = null, ultima = 0;
const cargar = () => (hoja ||= new Promise((ok, mal) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => { hoja = null; mal(); }; i.src = 'mascot/mosca3d.webp?2'; }));

// en la placa entre programas: solo se transforma en el nombre y se queda
export function Logo3D() { const cv = usePato(true); return <canvas ref={cv} width={W} height={H} />; }

function usePato(placa) {
  const cv = useRef();
  useEffect(() => {
    let fin = false, t1, t2;
    cargar().then((img) => {
      const c = cv.current?.getContext('2d'); if (fin || !c) return;
      const cuadro = (n) => { c.clearRect(0, 0, W, H); c.drawImage(img, (n % COL) * W, Math.floor(n / COL) * H, W, H, 0, 0, W, H); };
      // va del cuadro a al b siguiendo el reloj (si el equipo se atrasa, saltea cuadros en vez de ir lento)
      const correr = (a, b, luego) => { clearInterval(t1); const t0 = performance.now(); t1 = setInterval(() => { const n = Math.min(b, a + Math.floor((performance.now() - t0) / 1000 * FPS)); cuadro(n % N); if (n >= b) { clearInterval(t1); luego?.(); } }, 1000 / FPS); };
      const animar = () => { ultima = Date.now(); correr(0, NOMBRE, placa ? null : () => { t2 = setTimeout(() => correr(NOMBRE, N, () => { t2 = setTimeout(animar, CADA); }), QUIETO); }); };
      cuadro(0); t2 = setTimeout(animar, placa ? 500 : Math.max(1500, ultima + CADA - Date.now()));
    }).catch(() => {});
    return () => { fin = true; clearInterval(t1); clearTimeout(t2); };
  }, []);
  return cv;
}

export default function Mosca({ vivo }) {
  const cv = usePato(false);
  return (
    <div className="mosca" aria-hidden="true">
      <canvas ref={cv} width={W} height={H} />
      {vivo && <div className="mosca-vivo"><i />EN VIVO</div>}
    </div>
  );
}
