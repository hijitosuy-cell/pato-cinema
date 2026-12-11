import React, { useEffect, useRef } from 'react';

// Logo de Pato TV en 3D en la esquina de la imagen, como la mosca de los canales de televisión.
// Los cuadros ya vienen dibujados (scripts/mosca3d.html): no gasta batería mientras está quieto.
const W = 420, H = 180, N = 72, COL = 8, CADA = 20000;
let hoja = null, ultima = 0;
const cargar = () => (hoja ||= new Promise((ok, mal) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => { hoja = null; mal(); }; i.src = 'mascot/mosca3d.webp'; }));

export function Logo3D() { const cv = usePato(true); return <canvas ref={cv} width={W} height={H} />; }

function usePato(ya) {
  const cv = useRef();
  useEffect(() => {
    let fin = false, t1, t2;
    cargar().then((img) => {
      const c = cv.current?.getContext('2d'); if (fin || !c) return;
      const cuadro = (n) => { c.clearRect(0, 0, W, H); c.drawImage(img, (n % COL) * W, Math.floor(n / COL) * H, W, H, 0, 0, W, H); };
      const animar = () => { ultima = Date.now(); let n = 0; clearInterval(t1); t1 = setInterval(() => { n++; cuadro(n % N); if (n >= N) { clearInterval(t1); t2 = setTimeout(animar, CADA); } }, 1000 / 26); };
      cuadro(0); t2 = setTimeout(animar, ya ? 150 : Math.max(700, ultima + CADA - Date.now()));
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
