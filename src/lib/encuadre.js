import { useEffect, useState } from 'react';
// Encuadre: muchos videos viejos vienen con franjas negras pegadas en la imagen (o con el cuadro achicado) y en la tele quedan chiquitos.
// Se miran tres fotogramas del propio video, se mide dónde está la imagen de verdad y se agranda hasta que llene la pantalla sin cortar nada.
const memo = new Map();
const foto = (u) => new Promise((ok) => { const i = new Image(); i.crossOrigin = 'anonymous'; i.onload = () => ok(i); i.onerror = () => ok(null); i.src = u; });
const W = 96, H = 72, NEGRO = 26;
function bordes(img) {
  const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0, W, H);
  let d; try { d = x.getImageData(0, 0, W, H).data; } catch { return null; }
  const luz = (px, py) => { const i = (py * W + px) * 4; return Math.max(d[i], d[i + 1], d[i + 2]); };
  const col = (px) => { let n = 0; for (let y = 0; y < H; y++) if (luz(px, y) > NEGRO) n++; return n > 2; }, fil = (py) => { let n = 0; for (let k = 0; k < W; k++) if (luz(k, py) > NEGRO) n++; return n > 2; };
  let l = 0, r = W - 1, t = 0, b = H - 1; while (l < r && !col(l)) l++; while (r > l && !col(r)) r--; while (t < b && !fil(t)) t++; while (b > t && !fil(b)) b--;
  return r - l < W * 0.3 || b - t < H * 0.3 ? null : [l, r + 1, t, b + 1]; // un fotograma casi todo oscuro no sirve para medir
}
/** Dónde está la imagen dentro del video: { a: forma del video, w, h: qué parte ocupa } o null si no se puede saber */
export function medir(id) {
  if (!memo.has(id)) memo.set(id, (async () => {
    const m = (await Promise.all([1, 2, 3].map((n) => foto(`https://i.ytimg.com/vi/${id}/hq${n}.jpg`)))).filter(Boolean).map(bordes).filter(Boolean); if (m.length < 2) return null;
    // el recuadro más grande de los tres: así una escena oscura no hace cortar la imagen
    const l = Math.min(...m.map((x) => x[0])), r = Math.max(...m.map((x) => x[1])), t = Math.min(...m.map((x) => x[2])), b = Math.max(...m.map((x) => x[3]));
    if (Math.abs(l - (W - r)) > 4 || Math.abs(t - (H - b)) > 4) return null; // franjas disparejas: mejor no tocar
    const w = (r - l) / W, h = (b - t) / H; if (h <= 0.78) return { a: 16 / 9, w, h: Math.min(1, h / 0.75) }; // miniatura 4:3 con un video apaisado adentro
    return h > 0.96 ? { a: (4 / 3) * w, w: 1, h: 1 } : null; // video cuadrado o 4:3 de verdad: YouTube ya lo muestra entero
  })().catch(() => null));
  return memo.get(id);
}
export const IMAGEN = [['auto', 'Automática'], ['original', 'Original'], ['llenar', 'Llenar']];
/** Cuánto agrandar el video para esta pantalla. En «auto» no se corta nada; en «llenar» se tapa todo el negro */
export function escala(m, modo, sw, sh) {
  if (modo === 'original' || !sw || !sh) return 1; const e = m || { a: 16 / 9, w: 1, h: 1 };
  const vw = Math.min(sw, sh * e.a), vh = vw / e.a, x = sw / (vw * e.w), y = sh / (vh * e.h);
  const s = modo === 'llenar' ? Math.max(x, y) : m ? Math.min(x, y) : 1; return s < 1.03 ? 1 : Math.min(s, 2);
}
export function useEncuadre(id, modo, ref) {
  const [m, setM] = useState(null), [t, setT] = useState([0, 0]);
  useEffect(() => { let si = true; setM(null); if (id) medir(id).then((x) => si && setM(x)); return () => { si = false; }; }, [id]);
  useEffect(() => { const e = ref.current; if (!e) return; const o = new ResizeObserver(([r]) => setT([r.contentRect.width, r.contentRect.height])); o.observe(e); return () => o.disconnect(); }, []);
  return escala(m, modo, ...t);
}
