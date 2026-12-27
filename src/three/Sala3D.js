// La sala donde está la tele: una habitación 3D por década. Se dibuja solo cuando algo cambia
// (estilo, tamaño o el mouse), así no le saca potencia al video.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

const { PI, sin, cos } = Math;
const azar = (s) => () => ((s = (s * 16807) % 2147483647) / 2147483647);

function tela(w, h, pintar, rx = 1, ry = 1) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  pintar(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 8;
  return t;
}
const mat = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.75, ...o });
const luz = (color, f = 2.2) => new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: f, roughness: 0.5 });
const metal = (color = '#c9a24a') => mat(color, { metalness: 0.6, roughness: 0.35 });

// ---- papeles y pisos ----
const liso = (a, b) => (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, a); g.addColorStop(1, b); x.fillStyle = g; x.fillRect(0, 0, w, h); };
const atomico = (x, w, h) => {
  x.fillStyle = '#9fc9bb'; x.fillRect(0, 0, w, h);
  const est = (cx, cy, r, c) => {
    x.strokeStyle = c; x.fillStyle = c; x.lineWidth = 3;
    for (let i = 0; i < 8; i++) { const a = i * PI / 4, l = i % 2 ? r * 0.6 : r; x.beginPath(); x.moveTo(cx, cy); x.lineTo(cx + cos(a) * l, cy + sin(a) * l); x.stroke(); x.beginPath(); x.arc(cx + cos(a) * l, cy + sin(a) * l, i % 2 ? 3 : 5, 0, 7); x.fill(); }
  };
  est(w * 0.25, h * 0.25, 38, '#f4ecd6'); est(w * 0.75, h * 0.75, 38, '#f4ecd6'); est(w * 0.75, h * 0.25, 20, '#cf6f52'); est(w * 0.25, h * 0.75, 20, '#4b8577');
};
const gajos = (x, w, h) => { // círculos y arcos de los 70
  x.fillStyle = '#8a4a22'; x.fillRect(0, 0, w, h);
  for (const [cx, cy] of [[0, 0], [w, 0], [0, h], [w, h], [w / 2, h / 2]]) [['#e08a2e', 0.35], ['#f3c46a', 0.28], ['#a3431c', 0.21], ['#f0d9a6', 0.13], ['#6b3212', 0.07]].forEach(([c, r]) => { x.fillStyle = c; x.beginPath(); x.arc(cx, cy, r * w, 0, 7); x.fill(); });
};
const memphis = (x, w, h) => {
  x.fillStyle = '#e9c9c4'; x.fillRect(0, 0, w, h); const r = azar(7), C = ['#2f9c95', '#e2607f', '#f2b134', '#4a5fa8'];
  for (let i = 0; i < 34; i++) {
    x.save(); x.translate(30 + r() * (w - 60), 30 + r() * (h - 60)); x.rotate(r() * 6); x.strokeStyle = x.fillStyle = C[i % 4]; x.lineWidth = 5; x.beginPath();
    if (i % 3 === 0) { x.moveTo(-18, 0); x.lineTo(-9, -10); x.lineTo(0, 0); x.lineTo(9, -10); x.lineTo(18, 0); x.stroke(); } else if (i % 3 === 1) { x.moveTo(0, -11); x.lineTo(11, 9); x.lineTo(-11, 9); x.closePath(); x.stroke(); } else { x.arc(0, 0, 6, 0, 7); x.fill(); }
    x.restore();
  }
};
const esponja = (a, b) => (x, w, h) => { x.fillStyle = a; x.fillRect(0, 0, w, h); const r = azar(11); x.fillStyle = b; for (let i = 0; i < 900; i++) { x.globalAlpha = 0.04 + r() * 0.08; x.beginPath(); x.arc(r() * w, r() * h, 4 + r() * 16, 0, 7); x.fill(); } x.globalAlpha = 1; };
const rayas = (a, b, n) => (x, w, h) => { x.fillStyle = a; x.fillRect(0, 0, w, h); x.fillStyle = b; for (let i = 0; i < n; i++) x.fillRect((i / n) * w, 0, w / n / 2, h); };
const listones = (a, b) => (x, w, h) => {
  x.fillStyle = b; x.fillRect(0, 0, w, h); const n = 16;
  for (let i = 0; i < n; i++) { const g = x.createLinearGradient((i / n) * w, 0, ((i + 0.78) / n) * w, 0); g.addColorStop(0, b); g.addColorStop(0.15, a); g.addColorStop(0.85, a); g.addColorStop(1, b); x.fillStyle = g; x.fillRect((i / n) * w, 0, (w / n) * 0.78, h); }
};
const tablas = (a, b, oscuro = 0.25) => (x, w, h) => {
  const r = azar(5), n = 8, fh = h / n;
  for (let i = 0; i < n; i++) for (let j = 0; j < 2; j++) {
    const x0 = (j * 0.5 + (i % 2) * 0.25) * w;
    for (const q of [x0, x0 - w]) { x.fillStyle = (i * 3 + j) % 4 < 2 ? a : b; x.fillRect(q, i * fh, w * 0.5, fh); x.strokeStyle = `rgba(0,0,0,${oscuro})`; x.lineWidth = 2; x.strokeRect(q, i * fh, w * 0.5, fh); x.strokeStyle = `rgba(0,0,0,${oscuro * 0.3})`; for (let k = 1; k < 4; k++) { const y = (i + k / 4) * fh; x.beginPath(); x.moveTo(q, y); x.bezierCurveTo(q + w * 0.16, y + r() * 8 - 4, q + w * 0.33, y + r() * 8 - 4, q + w * 0.5, y); x.stroke(); } }
  }
};
const tablasV = (a, b) => (x, w, h) => { // veta de madera a lo largo
  x.fillStyle = a; x.fillRect(0, 0, w, h); const r = azar(19);
  for (let i = 0; i < 90; i++) { const y = r() * h, g = 1 + r() * 5; x.strokeStyle = b; x.globalAlpha = 0.1 + r() * 0.3; x.lineWidth = g; x.beginPath(); x.moveTo(0, y); x.bezierCurveTo(w * 0.3, y + r() * 26 - 13, w * 0.7, y + r() * 26 - 13, w, y); x.stroke(); } x.globalAlpha = 1;
};
const alfombra = (a, b) => (x, w, h) => { x.fillStyle = a; x.fillRect(0, 0, w, h); const r = azar(3); x.globalAlpha = 0.35; for (let i = 0; i < 9000; i++) { x.fillStyle = r() > 0.5 ? b : 'rgba(255,255,255,.25)'; x.fillRect(r() * w, r() * h, 2, 4); } x.globalAlpha = 1; };
const cortina = (a, b) => (x, w, h) => { const n = 14; for (let i = 0; i < n; i++) { const g = x.createLinearGradient((i / n) * w, 0, ((i + 1) / n) * w, 0); g.addColorStop(0, b); g.addColorStop(0.45, a); g.addColorStop(1, b); x.fillStyle = g; x.fillRect((i / n) * w, 0, w / n + 1, h); } };
const pelo = (x, w) => { const r = azar(13); for (let i = 0; i < 5000; i++) { x.fillStyle = r() > 0.5 ? 'rgba(0,0,0,.08)' : 'rgba(255,255,255,.07)'; x.fillRect(r() * w, r() * w, 2, 5); } };

// cuadros pintados para la app
const CUADROS = {
  atomo: (x, w, h) => { x.fillStyle = '#f4ecd6'; x.fillRect(0, 0, w, h); [['#cf6f52', 0.3, 0.4, 0.2], ['#2f6b5c', 0.62, 0.55, 0.25], ['#e0b04c', 0.5, 0.25, 0.12]].forEach(([c, a, b, r]) => { x.fillStyle = c; x.globalAlpha = 0.85; x.beginPath(); x.ellipse(a * w, b * h, r * w, r * h * 0.7, 0.5, 0, 7); x.fill(); }); x.globalAlpha = 1; x.strokeStyle = '#222'; x.lineWidth = 3; x.beginPath(); x.moveTo(w * 0.1, h * 0.8); x.lineTo(w * 0.9, h * 0.15); x.stroke(); },
  op: (x, w, h) => { x.fillStyle = '#f2efe6'; x.fillRect(0, 0, w, h); ['#d9532c', '#f0a030', '#1f6f78', '#f2efe6', '#d9532c'].forEach((c, i) => { x.fillStyle = c; x.beginPath(); x.arc(w / 2, h / 2, w * (0.42 - i * 0.085), 0, 7); x.fill(); }); },
  sol: (x, w, h) => {
    const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#3b4f8f'); g.addColorStop(0.55, '#e88a6a'); g.addColorStop(0.56, '#2a6f86'); g.addColorStop(1, '#123a4a'); x.fillStyle = g; x.fillRect(0, 0, w, h);
    x.fillStyle = '#ffdf9a'; x.beginPath(); x.arc(w / 2, h * 0.55, w * 0.16, PI, 0); x.fill(); x.fillStyle = '#10202a'; x.fillRect(w * 0.77, h * 0.3, 6, h * 0.7);
    for (let i = 0; i < 6; i++) { x.save(); x.translate(w * 0.78, h * 0.3); x.rotate(i * PI / 3 + 0.3); x.beginPath(); x.ellipse(w * 0.09, 0, w * 0.1, 6, 0.2, 0, 7); x.fill(); x.restore(); }
  },
  lineas: (x, w, h) => { x.fillStyle = '#f3f1ec'; x.fillRect(0, 0, w, h); x.strokeStyle = '#2a2a2a'; x.lineWidth = 4; for (let i = 0; i < 4; i++) { x.beginPath(); x.arc(w * 0.5, h * 0.95, w * (0.14 + i * 0.09), PI, 0); x.stroke(); } x.fillStyle = '#c98b6b'; x.beginPath(); x.arc(w * 0.68, h * 0.26, w * 0.12, 0, 7); x.fill(); },
  barrio: (x, w, h) => { x.fillStyle = '#1b2436'; x.fillRect(0, 0, w, h); const r = azar(9); for (let i = 0; i < 9; i++) { const bh = h * (0.3 + r() * 0.5); x.fillStyle = ['#2d3a55', '#3c4c6b', '#24304a'][i % 3]; x.fillRect((i / 9) * w, h - bh, w / 9 + 1, bh); x.fillStyle = '#ffd98a'; for (let k = 0; k < 6; k++) if (r() > 0.4) x.fillRect((i / 9) * w + 5 + (k % 2) * 10, h - bh + 10 + (k >> 1) * 18, 5, 8); } },
};

class Sala {
  constructor(noche) { this.noche = noche; this.g = new THREE.Group(); this.izq = new THREE.Group(); this.der = new THREE.Group(); this.cen = new THREE.Group(); this.g.add(this.izq, this.der, this.cen); this.en = this.cen; }
  add(geo, m, x = 0, y = 0, z = 0, o = {}) { const k = new THREE.Mesh(geo, m); k.position.set(x, y, z); if (o.r) k.rotation.set(...o.r); if (o.s) k.scale.set(...o.s); k.castShadow = !o.sinSombra; k.receiveShadow = true; (o.en || this.en).add(k); return k; }
  caja(w, h, d, m, x, y, z, o) { return this.add(o?.rd ? new RoundedBoxGeometry(w, h, d, 4, Math.min(o.rd, w / 2.1, h / 2.1, d / 2.1)) : new THREE.BoxGeometry(w, h, d), m, x, y, z, o); }
  cil(r1, r2, h, m, x, y, z, o) { return this.add(new THREE.CylinderGeometry(r1, r2, h, 32, 1, !!o?.abierto), m, x, y, z, o); }
  bola(r, m, x, y, z, o) { return this.add(new THREE.SphereGeometry(r, 32, 24), m, x, y, z, o); }
  punto(color, f, x, y, z, d = 6) { const l = new THREE.PointLight(color, f, d, 1.8); l.position.set(x, y, z); this.en.add(l); return l; }
  tubo(pts, r, m) { return this.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), 40, r, 10), m); }
  grupo(x, z, giro, hacer) { const g = new THREE.Group(), a = this.en; g.position.set(x, 0, z); g.rotation.y = giro; a.add(g); this.en = g; hacer(); this.en = a; }

  velo(w, h, x, y, z, pintar, o = {}) { // una mancha de luz o de sombra que se apoya sobre lo demás
    const k = this.add(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tela(256, 128, pintar), transparent: true, depthWrite: false, toneMapped: false, opacity: o.op ?? 1, blending: o.suma ? THREE.AdditiveBlending : THREE.NormalBlending }), x, y, z, { r: o.r, sinSombra: 1 }); k.receiveShadow = false; k.material.map.wrapS = k.material.map.wrapT = THREE.ClampToEdgeWrapping; return k;
  }
  cuarto({ pared, rep = [5, 3], piso, repPiso = [6, 4], zocalo = '#e8dfcc', friso, brillo = 0.8 }) {
    this.add(new THREE.PlaneGeometry(18, 7), mat('#fff', { map: tela(512, 512, pared, ...rep), roughness: 0.95 }), 0, 3.5, -1.3, { sinSombra: 1 });
    this.add(new THREE.PlaneGeometry(18, 9), mat('#fff', { ...((m) => ({ map: m, bumpMap: m, bumpScale: 1.2 }))(tela(512, 512, piso, ...repPiso)), roughness: brillo }), 0, 0, 3.2, { r: [-PI / 2, 0, 0], sinSombra: 1 });
    this.caja(18, 0.14, 0.05, mat(zocalo), 0, 0.07, -1.27);
    const sube = (a) => (x, w, h) => { const g = x.createLinearGradient(0, h, 0, 0); g.addColorStop(0, `rgba(0,0,0,${a})`); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h); };
    this.velo(18, 0.9, 0, 0.59, -1.225, sube(0.34)); this.velo(18, 0.8, 0, 0.012, -0.85, sube(0.42), { r: [PI / 2, 0, 0] }).material.side = THREE.DoubleSide;
    if (friso) { this.add(new THREE.PlaneGeometry(18, 1.05), mat('#fff', { map: tela(512, 256, friso, 6, 1), roughness: 0.7 }), 0, 0.6, -1.28, { sinSombra: 1 }); this.caja(18, 0.06, 0.07, mat(zocalo), 0, 1.14, -1.26); }
  }
  cuadro(tipo, w, h, x, y, marco = '#3a2414') { this.caja(w + 0.09, h + 0.09, 0.05, mat(marco, { roughness: 0.45 }), x, y, -1.25); this.add(new THREE.PlaneGeometry(w, h), mat('#fff', { map: tela(256, Math.round(256 * h / w), CUADROS[tipo]) }), x, y, -1.22, { sinSombra: 1 }); }
  aparador(w, x, m, { alto = 0.62, patas = '#2a180c', puertas = 3, tirador = '#c9a24a', z = -0.85 } = {}) {
    const y = 0.28 + alto / 2; this.caja(w, alto, 0.5, m, x, y, z, { rd: 0.02 });
    for (let i = 0; i < puertas; i++) { const pw = (w - 0.06) / puertas, px = x - w / 2 + 0.03 + pw * i; this.caja(pw - 0.03, alto - 0.08, 0.02, m, px + pw / 2, y, z + 0.255); this.bola(0.018, metal(tirador), px + pw * 0.86, y, z + 0.28); }
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) this.cil(0.026, 0.012, 0.3, mat(patas), x + sx * (w / 2 - 0.1), 0.14, z + sz * 0.17, { r: [sz * -0.12, 0, sx * 0.16] });
    return 0.28 + alto;
  }
  sillon(x, z, color, { cuero, patas = '#3a2414', giro = 0, redondo = 0.1, almohadon = '#f0d9a6' } = {}) {
    const m = mat(color, { roughness: cuero ? 0.38 : 0.92 });
    this.grupo(x, z, giro, () => {
      this.caja(0.95, 0.26, 0.85, m, 0, 0.32, 0, { rd: redondo }); this.caja(0.95, 0.75, 0.24, m, 0, 0.72, -0.33, { rd: redondo, r: [-0.14, 0, 0] });
      for (const s of [-1, 1]) { this.caja(0.2, 0.44, 0.85, m, s * 0.5, 0.45, 0, { rd: redondo }); for (const q of [-1, 1]) this.cil(0.025, 0.014, 0.2, mat(patas), s * 0.42, 0.1, q * 0.32); }
      this.caja(0.7, 0.14, 0.66, m, 0, 0.49, 0.05, { rd: 0.06 }); this.caja(0.38, 0.38, 0.12, mat(almohadon), 0.08, 0.74, -0.12, { rd: 0.05, r: [-0.3, 0.1, 0.2] });
    });
  }
  planta(x, z, alto = 1, { maceta = '#c9775a', hojas = '#3f7d44', tipo = 'ficus' } = {}) {
    this.cil(0.17, 0.12, 0.28, mat(maceta), x, 0.14, z); const h = mat(hojas, { side: THREE.DoubleSide, roughness: 0.6 });
    if (tipo === 'cactus') {
      const m = 0.28 + alto * 0.5; this.cil(0.08, 0.09, alto, h, x, m, z); this.bola(0.08, h, x, 0.28 + alto, z);
      for (const [s, d] of [[-1, 0], [1, -0.12]]) { this.cil(0.045, 0.045, 0.2, h, x + s * 0.14, m + d, z, { r: [0, 0, PI / 2] }); this.bola(0.045, h, x + s * 0.23, m + d, z); this.cil(0.045, 0.045, 0.26, h, x + s * 0.23, m + d + 0.13, z); this.bola(0.045, h, x + s * 0.23, m + d + 0.26, z); } return;
    }
    const r = azar(Math.round(Math.abs(x) * 100 + 31)), sh = new THREE.Shape(); sh.moveTo(0, 0); sh.bezierCurveTo(0.13, 0.1, 0.12, 0.3, 0, 0.42); sh.bezierCurveTo(-0.12, 0.3, -0.13, 0.1, 0, 0);
    const geo = new THREE.ShapeGeometry(sh, 10); this.cil(0.014, 0.024, alto * 0.95, mat('#5a4326'), x, 0.26 + alto * 0.47, z);
    for (let i = 0; i < 24; i++) { const a = i * 2.4, y = 0.36 + (i / 24) * alto * 0.92, s = (tipo === 'monstera' ? 1.1 : 0.75) * (0.7 + r() * 0.5), k = this.add(geo, h, x + sin(a) * 0.03, y, z + cos(a) * 0.03, { s: [s, s, s] }); k.rotation.order = 'YXZ'; k.rotation.set(0.35 + (1 - i / 24) * 0.85, a, 0); }
  }
  lampPie(x, z, { alto = 1.65, color = '#ffd9a0', pantalla = '#f2e2bf', pie = '#3a2414', forma = 'cono', f = 5 } = {}) {
    this.cil(0.17, 0.19, 0.04, mat(pie), x, 0.02, z); this.cil(0.016, 0.016, alto, mat(pie), x, alto / 2, z);
    const m = new THREE.MeshStandardMaterial({ color: pantalla, emissive: color, emissiveIntensity: 0.75, side: THREE.DoubleSide, roughness: 0.9 });
    if (forma === 'papel') for (let i = 0; i < 3; i++) this.bola(0.2, m, x, 0.42 + i * 0.42, z, { s: [0.85, 1.1, 0.85], sinSombra: 1 });
    else this.cil(forma === 'cono' ? 0.14 : 0.24, 0.3, 0.36, m, x, alto + 0.1, z, { abierto: 1, sinSombra: 1 });
    this.punto(color, f, x, alto + (forma === 'papel' ? -0.5 : 0.05), z + 0.25);
  }
  arco(x, z, dir, pantalla, color = '#ffe2b0') {
    this.caja(0.3, 0.16, 0.3, mat('#f1efe9', { roughness: 0.3 }), x, 0.08, z); this.tubo([[x, 0.1, z], [x, 1.3, z], [x + dir * 0.25, 2.1, z], [x + dir * 0.75, 2.3, z], [x + dir * 1.05, 2.08, z]], 0.017, metal('#cfd2d6'));
    this.add(new THREE.SphereGeometry(0.22, 32, 16, 0, PI * 2, 0, PI / 2), mat(pantalla, { side: THREE.DoubleSide, roughness: 0.3, metalness: 0.3 }), x + dir * 1.05, 1.88, z); this.bola(0.08, luz(color, 3), x + dir * 1.05, 1.9, z, { sinSombra: 1 }); this.punto(color, 5, x + dir * 1.05, 1.72, z + 0.1);
  }
  // un estante que se llena de cosas; `cosas(azar, x, y)` pone una y devuelve cuánto ocupa
  estante(x, y, w, m, cosas) { this.caja(w, 0.045, 0.3, m, x, y, -1.12); const r = azar(Math.round(w * 99 + y * 37)); let p = x - w / 2 + 0.05, c; while (p < x + w / 2 - 0.09 && (c = cosas(r, p, y + 0.0225)) > 0) p += c; }
  lomos(colores, { alto = 0.2, ancho = 0.035, vario = 0.02, fondo = 0.15 }) { return (r, x, y) => { const h = alto + (r() - 0.5) * vario, w = ancho * (0.85 + r() * 0.3); this.caja(w * 0.92, h, fondo, mat(colores[Math.floor(r() * colores.length)], { roughness: 0.55 }), x + w / 2, y + h / 2, -1.06); return w; }; }
  ventana(x, y, w, h, { cielo = ['#1a2444', '#5a4a78'], persiana, marco = '#f1ece0' } = {}) {
    const dia = !this.noche; if (dia) cielo = ['#6fb4e8', '#e3f3fb'];
    const t = tela(256, 256, (c, W, H) => {
      liso(...cielo)(c, W, H); const r = azar(21); c.fillStyle = '#fff'; if (dia) { c.globalAlpha = 0.85; for (const [a, b, q] of [[0.22, 0.24, 20], [0.33, 0.21, 26], [0.43, 0.25, 18], [0.7, 0.4, 16], [0.79, 0.37, 21]]) { c.beginPath(); c.ellipse(a * W, b * H, q, q * 0.6, 0, 0, 7); c.fill(); } c.globalAlpha = 1; } else for (let i = 0; i < 30; i++) c.fillRect(r() * W, r() * H * 0.6, 1.6, 1.6);
      for (let i = 0; i < 9; i++) { const bh = H * (0.15 + r() * 0.3); c.fillStyle = dia ? ['#8fa3b5', '#a9b8c4', '#7c91a5'][i % 3] : '#12182c'; c.fillRect(i * W / 9, H - bh, W / 9 + 1, bh); c.fillStyle = dia ? '#dfe9f0' : '#ffd58a'; for (let k = 0; k < 4; k++) if (r() > 0.5) c.fillRect(i * W / 9 + 6 + (k % 2) * 9, H - bh + 8 + (k >> 1) * 14, 4, 6); }
    });
    this.add(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t }), x, y, -1.27, { sinSombra: 1 }); const m = mat(marco);
    for (const s of [-1, 1]) { this.caja(0.06, h + 0.1, 0.08, m, x + s * w / 2, y, -1.24); this.caja(w + 0.1, 0.06, 0.08, m, x, y + s * h / 2, -1.24); }
    this.caja(0.03, h, 0.05, m, x, y, -1.25);
    if (persiana) for (let i = 0; i < 12; i++) this.caja(w, 0.012, 0.06, mat(persiana), x, y + h / 2 - 0.05 - i * (h * 0.55 / 12), -1.18, { r: [0.5, 0, 0] });
  }
  lava(x, y, z, c1 = '#ff5a1f', c2 = '#ffb84a') {
    this.cil(0.05, 0.085, 0.12, metal('#b9bcc2'), x, y + 0.06, z); this.cil(0.045, 0.078, 0.3, new THREE.MeshStandardMaterial({ color: c2, emissive: c2, emissiveIntensity: 0.6, transparent: true, opacity: 0.6, roughness: 0.15 }), x, y + 0.27, z, { sinSombra: 1 });
    [[0, 0.18, 0.045], [0.012, 0.27, 0.034], [-0.01, 0.35, 0.026]].forEach(([a, b, r]) => this.bola(r, luz(c1, 1.8), x + a, y + b, z + 0.03, { sinSombra: 1, s: [1, 1.25, 1] }));
    this.cil(0.02, 0.046, 0.08, metal('#b9bcc2'), x, y + 0.46, z); this.punto(c1, 1.6, x, y + 0.3, z + 0.25, 2.5);
  }
  parlante(x, z, alto = 1.05, color = '#17171a', cono = '#3c3c42') { this.caja(0.28, alto, 0.3, mat(color, { roughness: 0.4 }), x, alto / 2, z, { rd: 0.015 }); [[0.07, 0.8], [0.1, 0.54], [0.1, 0.28]].forEach(([r, f], i) => { this.cil(r, r, 0.02, mat(cono), x, alto * f, z + 0.155, { r: [PI / 2, 0, 0] }); this.bola(r * 0.36, mat(i ? '#222' : '#c9ccd2', { metalness: 0.4 }), x, alto * f, z + 0.16); }); }
  alfombraRedonda(a, b, r = 2.1) { this.add(new THREE.CircleGeometry(r, 64), mat('#fff', { map: tela(512, 512, (x, w) => { x.fillStyle = a; x.fillRect(0, 0, w, w); for (let i = 0; i < 5; i++) { x.fillStyle = i % 2 ? a : b; x.beginPath(); x.arc(w / 2, w / 2, w * (0.5 - i * 0.09), 0, 7); x.fill(); } pelo(x, w); }), roughness: 1 }), 0, 0.012, 1, { r: [-PI / 2, 0, 0], sinSombra: 1, en: this.cen, s: [1, 0.62, 1] }); }
  alfombraRect(a, b, w = 4.4, d = 2.2) { this.add(new THREE.PlaneGeometry(w, d), mat('#fff', { map: tela(512, 256, (x, W, H) => { x.fillStyle = a; x.fillRect(0, 0, W, H); x.strokeStyle = b; x.lineWidth = 10; x.strokeRect(20, 20, W - 40, H - 40); x.lineWidth = 3; x.strokeRect(36, 36, W - 72, H - 72); pelo(x, W); }), roughness: 1 }), 0, 0.012, 1, { r: [-PI / 2, 0, 0], sinSombra: 1, en: this.cen }); }
}

const SALAS = {
  // 1950: papel atómico, reloj sol, aparador con teléfono a disco, sillón y lámpara de pie
  consola50(s) {
    s.cuarto({ pared: atomico, rep: [7, 3], piso: tablas('#8a5a32', '#7a4c28'), zocalo: '#f4ecd6', friso: rayas('#f4ecd6', '#e9dfc4', 24), brillo: 0.5 }); s.alfombraRect('#7d2f2a', '#e0b977');
    s.en = s.der; const y = s.aparador(1.25, 0, mat('#6b3a1c', { roughness: 0.4 }), { puertas: 2 }), n = mat('#101012', { roughness: 0.25 });
    s.caja(0.3, 0.1, 0.22, n, -0.2, y + 0.06, -0.8, { rd: 0.04 }); s.cil(0.075, 0.085, 0.03, metal('#d8d8da'), -0.2, y + 0.125, -0.74, { r: [0.5, 0, 0] }); s.caja(0.36, 0.05, 0.07, n, -0.2, y + 0.19, -0.85, { rd: 0.024 });
    s.cil(0.06, 0.09, 0.22, mat('#cf6f52'), 0.36, y + 0.11, -0.85); for (let i = 0; i < 9; i++) { const a = i * 2.4; s.tubo([[0.36, y + 0.2, -0.85], [0.36 + sin(a) * 0.05, y + 0.35, -0.85], [0.36 + sin(a) * 0.13, y + 0.42 + (i % 3) * 0.06, -0.85 + cos(a) * 0.08]], 0.006, mat('#4f7a3c')); s.bola(0.035, mat(i % 2 ? '#f2c14e' : '#f7f1e0'), 0.36 + sin(a) * 0.13, y + 0.43 + (i % 3) * 0.06, -0.85 + cos(a) * 0.08); }
    const c = metal('#d8a93a'); s.cil(0.15, 0.15, 0.05, mat('#f4ecd6'), 0, 2.2, -1.24, { r: [PI / 2, 0, 0] });
    for (let i = 0; i < 16; i++) { const a = i * PI / 8, l = i % 2 ? 0.16 : 0.28; s.cil(0.005, 0.014, l, c, sin(a) * (0.15 + l / 2), 2.2 + cos(a) * (0.15 + l / 2), -1.24, { r: [0, 0, -a] }); if (!(i % 2)) s.bola(0.022, c, sin(a) * 0.45, 2.2 + cos(a) * 0.45, -1.24); }
    s.caja(0.012, 0.11, 0.01, n, 0, 2.24, -1.2); s.caja(0.08, 0.012, 0.01, n, 0.035, 2.2, -1.2);
    s.en = s.izq; s.sillon(0, -0.3, '#3f8577', { giro: 0.45 }); s.lampPie(0.75, -0.9, { pantalla: '#f2c9a0', pie: '#c9a24a' }); s.cuadro('atomo', 0.8, 0.6, -0.05, 2.15); s.sol = '#fff0d8';
  },
  // 1960: teca, sillón huevo, araña sputnik, lámpara de arco y cuadro op-art
  t60(s) {
    s.cuarto({ pared: rayas('#d9a441', '#d19a36', 10), rep: [3, 1], piso: tablas('#a8713f', '#976236'), zocalo: '#8a5a30', brillo: 0.45 }); s.alfombraRedonda('#e8e0cc', '#1f6f78');
    const m = metal('#d8a93a'); s.en = s.der; const y = s.aparador(1.35, 0.05, mat('#9a5f30', { roughness: 0.4 })); s.cuadro('op', 0.75, 0.75, 0, 2.05, '#f2efe6');
    s.cil(0.09, 0.06, 0.2, mat('#1f6f78', { roughness: 0.25 }), 0.5, y + 0.1, -0.85); s.cil(0.045, 0.075, 0.34, mat('#d9532c', { roughness: 0.25 }), 0.28, y + 0.17, -0.85);
    s.caja(0.5, 0.15, 0.3, mat('#6b3f1d', { roughness: 0.4 }), -0.3, y + 0.08, -0.85); s.cil(0.13, 0.13, 0.015, mat('#111', { roughness: 0.25 }), -0.34, y + 0.165, -0.85); s.cil(0.045, 0.045, 0.018, mat('#d9532c'), -0.34, y + 0.168, -0.85);
    s.en = s.izq; s.grupo(0, -0.35, 0.35, () => { // sillón huevo
      s.cil(0.28, 0.3, 0.04, metal('#cfd2d6'), 0, 0.02, 0); s.cil(0.035, 0.035, 0.34, metal('#cfd2d6'), 0, 0.2, 0);
      const cas = (r) => new THREE.SphereGeometry(r, 40, 28, 0, PI * 2, 0, PI * 0.62); // boca del huevo mirando al frente
      s.add(cas(0.62), mat('#f4f1ea', { side: THREE.DoubleSide, roughness: 0.3 }), 0, 0.95, 0, { r: [-PI / 2 - 0.12, 0, 0] }); s.add(cas(0.58), mat('#d9532c', { side: THREE.DoubleSide }), 0, 0.95, 0.005, { r: [-PI / 2 - 0.12, 0, 0] });
      s.caja(0.72, 0.16, 0.55, mat('#d9532c'), 0, 0.64, 0.06, { rd: 0.07 }); s.caja(0.36, 0.34, 0.12, mat('#f0a030'), 0.05, 0.88, -0.1, { rd: 0.05, r: [-0.3, 0, 0.15] });
    });
    s.arco(-0.75, -0.95, 1, '#f4f1ea');
    s.en = s.cen; const [cx, cz] = [1.9, -0.4]; s.cil(0.01, 0.01, 1.4, m, cx, 3.2, cz); s.bola(0.07, m, cx, 2.5, cz);
    for (let i = 0; i < 12; i++) { const f = Math.acos(1 - 2 * (i + 0.5) / 12), a = i * 2.4, v = new THREE.Vector3(sin(f) * cos(a), cos(f), sin(f) * sin(a)); const k = s.cil(0.005, 0.005, 0.34, m, cx + v.x * 0.17, 2.5 + v.y * 0.17, cz + v.z * 0.17); k.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), v); s.bola(0.034, luz('#ffe9bd', 2), cx + v.x * 0.36, 2.5 + v.y * 0.36, cz + v.z * 0.36, { sinSombra: 1 }); }
    s.punto('#ffe0a8', 5, cx, 2.4, cz + 0.4); s.sol = '#fff2dc';
  },
  // 1970: papel de círculos, friso de madera, lámpara de lava, discos y tocadiscos, planta colgante
  retro(s) {
    s.cuarto({ pared: gajos, rep: [10, 4], piso: alfombra('#8a4a1e', '#5e2f10'), zocalo: '#4a2a14', friso: listones('#7a4826', '#3d210f'), brillo: 1 }); s.alfombraRedonda('#d9762b', '#f0d9a6');
    s.en = s.der; const w = mat('#6b3f1d', { roughness: 0.5 }), y = s.aparador(1.3, 0, w, { puertas: 2, patas: '#3a2010' });
    s.caja(0.55, 0.12, 0.38, mat('#8a5a30', { roughness: 0.35 }), -0.26, y + 0.06, -0.85); s.cil(0.15, 0.15, 0.014, mat('#0d0d0f', { roughness: 0.2 }), -0.32, y + 0.13, -0.85); s.cil(0.05, 0.05, 0.016, mat('#e08a2e'), -0.32, y + 0.132, -0.85); s.caja(0.2, 0.012, 0.014, metal('#d8d8da'), -0.12, y + 0.15, -0.8, { r: [0, 0.7, 0] }); s.lava(0.42, y, -0.82);
    s.estante(0, 1.72, 1.2, w, s.lomos(['#e08a2e', '#a3431c', '#f3c46a', '#2f6b5c', '#d9d0bb', '#6b2140'], { alto: 0.31, ancho: 0.022, vario: 0, fondo: 0.24 }));
    s.en = s.izq; s.sillon(0, -0.3, '#c8611f', { giro: 0.4, redondo: 0.13 }); s.lampPie(0.78, -0.9, { pantalla: '#f0a94a', color: '#ffb35a', forma: 'tambor', pie: '#5a3416' });
    s.cil(0.008, 0.008, 1.2, mat('#e8dcc0'), -0.25, 3.05, -0.7); s.bola(0.16, mat('#b5653a'), -0.25, 2.32, -0.7, { s: [1, 0.8, 1] });
    for (let i = 0; i < 16; i++) { const a = i * 2.4, l = 0.3 + (i % 5) * 0.12; s.tubo([[-0.25, 2.42, -0.7], [-0.25 + cos(a) * 0.2, 2.45, -0.7 + sin(a) * 0.2], [-0.25 + cos(a) * 0.27, 2.4 - l, -0.7 + sin(a) * 0.27]], 0.016, mat(i % 2 ? '#4f8a3c' : '#6fa54a')); }
    s.sol = '#ffd9a6';
  },
  // 1980: papel geométrico, persianas, radiograbador, cubo de colores, VHS y cactus
  t80(s) {
    s.cuarto({ pared: memphis, rep: [5, 2.2], piso: alfombra('#6f7fa8', '#4d5b85'), zocalo: '#f4f0ea', brillo: 1 }); s.alfombraRect('#2f9c95', '#f2b134');
    s.en = s.der; const b = mat('#f1ede6', { roughness: 0.4 }), n = mat('#1b1b1f', { roughness: 0.4 }), y = s.aparador(1.3, 0, b, { puertas: 3, patas: '#e2607f', tirador: '#e2607f' });
    s.caja(0.68, 0.3, 0.17, mat('#b9bcc2', { metalness: 0.3, roughness: 0.4 }), -0.22, y + 0.16, -0.82, { rd: 0.02 });
    for (const q of [-1, 1]) { s.cil(0.1, 0.1, 0.02, n, -0.22 + q * 0.21, y + 0.14, -0.73, { r: [PI / 2, 0, 0] }); s.bola(0.035, metal('#d8d8da'), -0.22 + q * 0.21, y + 0.14, -0.725); }
    s.caja(0.17, 0.1, 0.02, n, -0.22, y + 0.12, -0.73); s.caja(0.5, 0.03, 0.02, n, -0.22, y + 0.265, -0.73); s.tubo([[-0.5, y + 0.3, -0.82], [-0.48, y + 0.42, -0.82], [0.04, y + 0.42, -0.82], [0.06, y + 0.3, -0.82]], 0.014, n);
    const C = ['#d8262c', '#1f9c4a', '#f2b134', '#2a5fd0', '#f5f5f5', '#f07a1f'], cubo = new THREE.Group(), r = azar(4), col = () => mat(C[Math.floor(r() * 6)]); cubo.position.set(0.4, y + 0.09, -0.78); cubo.rotation.y = 0.6; s.en.add(cubo); s.caja(0.17, 0.17, 0.17, n, 0, 0, 0, { en: cubo });
    for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) { s.caja(0.048, 0.048, 0.004, col(), i * 0.055, j * 0.055, 0.086, { en: cubo }); s.caja(0.004, 0.048, 0.048, col(), -0.086, j * 0.055, i * 0.055, { en: cubo }); s.caja(0.048, 0.004, 0.048, col(), i * 0.055, 0.086, j * 0.055, { en: cubo }); }
    s.estante(0, 1.72, 1.2, b, s.lomos(['#111114', '#1c1c24', '#2a5fd0', '#d8262c', '#e8e4da', '#111114'], { alto: 0.2, ancho: 0.034, vario: 0 })); s.cuadro('sol', 0.9, 0.56, 0, 2.42, '#e2607f');
    s.en = s.izq; s.ventana(0.05, 2.0, 1.15, 1.15, { persiana: '#f4e9dc', cielo: ['#3a2a6a', '#e8836a'] }); s.sillon(0, -0.3, '#e2607f', { giro: 0.42, patas: '#1b1b1f', almohadon: '#2f9c95' }); s.planta(0.82, -0.9, 0.75, { tipo: 'cactus', maceta: '#f2b134' }); s.lampPie(-0.8, -0.95, { pantalla: '#f4f0ea', pie: '#1b1b1f' }); s.sol = '#ffe6df';
  },
  // 1990: pared esponjada, computadora beige, torre de CD, consola de juegos, puf y ventana de noche
  t90(s) {
    s.cuarto({ pared: esponja('#4f7f9c', '#86b0c4'), rep: [3, 1.5], piso: alfombra('#b9a88c', '#96866a'), zocalo: '#f1ece0', brillo: 1 }); s.alfombraRect('#23406b', '#d9b24c');
    s.en = s.der; const b = mat('#d8d0bc', { roughness: 0.55 }), p = mat('#c79a5e', { roughness: 0.5 }); s.caja(1.4, 0.05, 0.6, p, 0, 0.76, -0.9); for (const q of [-1, 1]) s.caja(0.05, 0.74, 0.56, p, q * 0.66, 0.37, -0.9);
    const escritorio = tela(256, 200, (x, w, h) => { x.fillStyle = '#157f7f'; x.fillRect(0, 0, w, h); x.fillStyle = '#c6c6c6'; x.fillRect(0, h - 18, w, 18); x.fillRect(60, 40, 130, 90); x.fillStyle = '#12308a'; x.fillRect(62, 42, 126, 14); x.fillStyle = '#fff'; x.fillRect(66, 60, 118, 64); for (let i = 0; i < 4; i++) x.fillRect(12, 14 + i * 34, 20, 18); });
    s.caja(0.5, 0.11, 0.44, b, -0.1, 0.85, -0.92, { rd: 0.01 }); s.caja(0.46, 0.4, 0.38, b, -0.1, 1.12, -0.95, { rd: 0.03 }); s.add(new THREE.PlaneGeometry(0.36, 0.28), new THREE.MeshBasicMaterial({ map: escritorio }), -0.1, 1.13, -0.755, { sinSombra: 1 }); s.caja(0.44, 0.03, 0.15, b, -0.1, 0.8, -0.67, { r: [0.08, 0, 0] }); s.caja(0.06, 0.03, 0.09, b, 0.2, 0.8, -0.67, { rd: 0.012 });
    s.caja(0.17, 0.95, 0.17, mat('#17171a'), 0.52, 1.26, -1.05); for (let i = 0; i < 20; i++) s.caja(0.145, 0.026, 0.02, mat(['#c8324a', '#e8e4da', '#2a5fd0', '#f2b134', '#1f9c6a', '#6a4aa8'][i % 6]), 0.52, 0.84 + i * 0.044, -0.96);
    s.estante(0, 2.05, 1.3, p, s.lomos(['#111114', '#1b1b22', '#f1f1f1', '#d8262c', '#2a5fd0', '#f2b134', '#1f9c4a'], { alto: 0.21, ancho: 0.036, vario: 0 }));
    s.en = s.izq; s.ventana(0, 2.05, 1.2, 1.15); const puf = mat('#1f4f9c', { roughness: 0.85 }); s.bola(0.5, puf, -0.05, 0.34, -0.2, { s: [1.05, 0.72, 1] }); s.bola(0.36, puf, -0.1, 0.66, -0.42, { s: [1.1, 0.8, 0.8] }); s.lampPie(0.75, -0.95, { alto: 1.7, pantalla: '#f1ece0', pie: '#17171a', forma: 'tambor' }); s.planta(-0.8, -0.9, 0.9, { maceta: '#f1ece0' });
    s.caja(0.36, 0.08, 0.28, mat('#9b9ba2', { roughness: 0.5 }), 0.62, 0.05, 0.1, { rd: 0.015, r: [0, 0.4, 0] }); s.cil(0.09, 0.09, 0.012, mat('#83838a'), 0.62, 0.096, 0.1); s.caja(0.17, 0.035, 0.09, mat('#6f6f78'), 0.4, 0.03, 0.4, { rd: 0.016, r: [0, 0.7, 0] }); s.tubo([[0.6, 0.04, 0.24], [0.55, 0.015, 0.35], [0.42, 0.03, 0.38]], 0.006, mat('#333')); s.sol = '#ffe9cc';
  },
  // 2000: pared terracota, piso flotante, cine en casa con parlantes altos, DVD, sillón de cuero y lámpara de papel
  plasma(s) {
    s.cuarto({ pared: esponja('#b9683f', '#c67a50'), rep: [3, 1.5], piso: tablas('#c89a64', '#bb8c57', 0.16), zocalo: '#f4efe6', brillo: 0.35 }); s.alfombraRect('#efe6d4', '#8a3f24');
    s.en = s.der; const h = mat('#d9b98c', { roughness: 0.5 }); for (const q of [-1, 1]) s.caja(0.05, 2.35, 0.32, h, q * 0.58, 1.17, -1.1); s.caja(1.2, 0.05, 0.32, h, 0, 2.35, -1.1);
    const dvd = s.lomos(['#16161a', '#24242b', '#1d3a6b', '#8a1f2a', '#e8e4da', '#3a3a42'], { alto: 0.26, ancho: 0.024, vario: 0.005 }); for (let i = 0; i < 5; i++) s.estante(0, 0.08 + i * 0.46, 1.12, h, dvd); s.parlante(-0.85, -0.6, 1.15, '#c3c7cd', '#2a2c31');
    s.en = s.izq; s.sillon(0.02, -0.25, '#3a2219', { cuero: 1, giro: 0.42, patas: '#b9bcc2' }); s.lampPie(-0.75, -0.95, { forma: 'papel', pantalla: '#fff6e2', alto: 1.35, pie: '#222' }); s.parlante(0.85, -0.75, 1.15, '#c3c7cd', '#2a2c31'); s.cuadro('lineas', 0.55, 0.75, -0.32, 2.15, '#1b1b1f'); s.cuadro('barrio', 0.55, 0.75, 0.4, 2.15, '#1b1b1f'); s.sol = '#ffedd2';
  },
  // 2010: gris nórdico, estantes flotantes, lámpara trípode, focos de filamento y monstera
  moderna(s) {
    s.cuarto({ pared: liso('#aeb6b8', '#9aa4a7'), rep: [1, 1], piso: tablas('#d6b98e', '#ccad80', 0.14), zocalo: '#fafafa', brillo: 0.4 }); s.alfombraRect('#e9e6df', '#8f999c');
    s.en = s.der; const w = mat('#c79a5e'), y = s.aparador(1.35, 0, mat('#f7f6f3', { roughness: 0.4 }), { patas: '#c79a5e', tirador: '#c79a5e' }); s.cil(0.07, 0.07, 0.17, mat('#2a2d31'), 0.42, y + 0.085, -0.85); s.cil(0.1, 0.07, 0.14, mat('#c98b6b'), -0.4, y + 0.07, -0.85);
    for (let i = 0; i < 9; i++) s.add(new THREE.ConeGeometry(0.022, 0.2, 6), mat('#5d9a63'), -0.4 + sin(i * 2.4) * 0.05, y + 0.2, -0.85 + cos(i * 2.4) * 0.05, { r: [cos(i * 2.4) * 0.5, 0, -sin(i * 2.4) * 0.5] });
    const l = s.lomos(['#e9e6df', '#2a2d31', '#c98b6b', '#5f7a80', '#d9c79a'], { alto: 0.24, ancho: 0.036, vario: 0.08 }); for (const [dx, yy] of [[-0.18, 1.5], [0.18, 1.98]]) s.estante(dx, yy, 0.95, w, (r, x, q) => (r() > 0.9 ? 0.16 : l(r, x, q)));
    for (const [dx, yy] of [[-0.35, 2.62], [0, 2.8], [0.35, 2.52]]) { s.cil(0.005, 0.005, 1.6, mat('#222'), dx, yy + 0.9, -0.5); s.cil(0.022, 0.022, 0.08, mat('#222'), dx, yy + 0.1, -0.5); s.bola(0.07, new THREE.MeshStandardMaterial({ color: '#ffcf87', emissive: '#ffb04a', emissiveIntensity: 1.8 }), dx, yy, -0.5, { sinSombra: 1, s: [1, 1.2, 1] }); }
    s.punto('#ffc37a', 4, 0, 2.5, -0.2); s.en = s.izq; s.sillon(0.05, -0.25, '#4f6a72', { giro: 0.42, patas: '#c79a5e' }); s.planta(0.85, -0.9, 1.1, { tipo: 'monstera', maceta: '#f7f6f3' });
    for (let i = 0; i < 3; i++) { const a = i * 2.1 + 0.5; s.cil(0.014, 0.018, 1.4, w, -0.8 + sin(a) * 0.17, 0.69, -0.85 + cos(a) * 0.17, { r: [-cos(a) * 0.22, 0, sin(a) * 0.22] }); }
    s.cil(0.22, 0.27, 0.34, new THREE.MeshStandardMaterial({ color: '#fbf3e2', emissive: '#ffdca6', emissiveIntensity: 0.7, side: THREE.DoubleSide }), -0.8, 1.55, -0.85, { abierto: 1, sinSombra: 1 }); s.punto('#ffdca6', 4, -0.8, 1.5, -0.55); s.cuadro('lineas', 0.6, 0.8, 0.1, 2.2, '#f7f6f3'); s.sol = '#f4f8ff';
  },
  // hoy: listones de madera oscura con tira de luz, parlante inteligente, plantas y sillón claro
  oled(s) {
    s.cuarto({ pared: listones('#6b4e38', '#1b140f'), rep: [5, 1], piso: tablas('#6f6a64', '#66615b', 0.2), zocalo: '#17110d', brillo: 0.3 }); s.alfombraRect('#3b3f46', '#59606a');
    s.caja(18, 0.03, 0.03, luz('#ffb46a', 2.6), 0, 2.95, -1.2, { sinSombra: 1 }); for (const q of [-3.6, -1.2, 1.2, 3.6]) s.punto('#ff9f4f', 3.2, q, 2.88, -1, 3.4);
    s.en = s.der; s.caja(1.35, 0.34, 0.46, mat('#1d1f23', { roughness: 0.35 }), 0, 0.5, -0.95, { rd: 0.015 }); s.caja(1.3, 0.015, 0.02, luz('#ffb46a', 2), 0, 0.315, -0.8, { sinSombra: 1 }); s.cil(0.075, 0.08, 0.17, mat('#d9dce0', { roughness: 0.95 }), 0.4, 0.755, -0.9); s.add(new THREE.TorusGeometry(0.06, 0.007, 10, 40), luz('#4fd0ff', 2.4), 0.4, 0.842, -0.9, { r: [PI / 2, 0, 0], sinSombra: 1 });
    s.cil(0.09, 0.07, 0.2, mat('#e8e4da'), -0.4, 0.77, -0.9); for (let i = 0; i < 9; i++) { const a = i * 0.7; s.tubo([[-0.4, 0.85, -0.9], [-0.4 + sin(a) * 0.08, 1.1, -0.9 + cos(a) * 0.05], [-0.4 + sin(a) * 0.22, 1.32 + (i % 3) * 0.07, -0.9 + cos(a) * 0.1]], 0.006, mat('#d9c79a')); } s.cuadro('lineas', 0.75, 1, 0.05, 2.05, '#0f0f11');
    s.en = s.izq; s.sillon(0.05, -0.25, '#cfc7ba', { giro: 0.42, patas: '#17110d', redondo: 0.12, almohadon: '#8a5a3c' }); s.planta(0.88, -0.9, 1.3, { tipo: 'monstera', maceta: '#2a2d31', hojas: '#357a4a' }); s.arco(-0.95, -0.95, 1, '#1d1f23'); s.sol = '#f0ecff'; s.f = 0.95;
  },
  // sala de cine: telón, apliques, butacas y pochoclo
  cine(s) {
    s.cuarto({ pared: cortina('#8a1526', '#2c040b'), rep: [3, 1], piso: alfombra('#2a0c14', '#14060a'), zocalo: '#14060a', brillo: 1 });
    s.caja(18, 0.5, 0.16, mat('#fff', { map: tela(512, 128, cortina('#a01a2e', '#3a0610'), 6, 1) }), 0, 3.2, -1.1); s.caja(18, 0.05, 0.18, metal('#d8a93a'), 0, 2.94, -1.1);
    const r = azar(17);
    for (const g of [s.izq, s.der]) {
      const lado = g === s.izq ? 1 : -1, x0 = lado > 0 ? 0.65 : -0.8; s.en = g;
      s.add(new THREE.ConeGeometry(0.15, 0.3, 24, 1, true), mat('#d8a93a', { side: THREE.DoubleSide, metalness: 0.5, roughness: 0.4 }), 0, 2.1, -1.1, { r: [PI, 0, 0] }); s.bola(0.07, luz('#ffd28a', 3), 0, 2.24, -1.08, { sinSombra: 1 }); s.punto('#ffb765', 6, 0, 2.45, -0.85, 4);
      s.sillon(-0.15, -0.1, '#b01a30', { giro: 0.3 * lado, patas: '#14060a', redondo: 0.12, almohadon: '#7a0f20' }); s.cil(0.13, 0.1, 0.26, mat('#fff', { map: tela(128, 64, rayas('#f4efe6', '#c8142c', 8)) }), x0, 0.13, 0.1);
      for (let i = 0; i < 18; i++) s.bola(0.035, mat(i % 3 ? '#fff3cf' : '#ffe08a'), x0 + (r() - 0.5) * 0.18, 0.27 + r() * 0.06, 0.1 + (r() - 0.5) * 0.18);
    }
    s.sol = '#ffd9ae'; s.f = 0.9;
  },
};

// ---- la tele y su rack ----
const ZT = -0.35; // plano de la pantalla: ahí se apoya el video de la página
const caoba = () => tela(512, 512, tablasV('#6b3218', '#4f220f')), teca = () => tela(512, 512, tablasV('#b06a30', '#84481c')), nogal = () => tela(512, 512, tablasV('#7a4a28', '#5a3319')), haya = () => tela(512, 512, tablasV('#d0a46a', '#bd8f55'));
// p: color o madera · r: redondeo · f: fondo · ant: antena · pie: cómo apoya
const TELES = {
  consola50: { p: caoba, r: 0.06, f: 0.5, ant: 1, pie: 'tacos', brillo: 0.35 },
  t60: { p: teca, r: 0.035, f: 0.46, ant: 1, pie: 'tacos', brillo: 0.45 },
  retro: { p: nogal, r: 0.07, f: 0.5, ant: 1, pie: 'tacos', brillo: 0.5 },
  t80: { p: '#222226', r: 0.02, f: 0.48, pie: 'tacos', brillo: 0.45, lados: nogal },
  t90: { p: '#3d3e43', r: 0.06, f: 0.55, pie: 'tacos', brillo: 0.6 },
  plasma: { p: '#c3c7cd', r: 0.035, f: 0.5, pie: 'tacos', brillo: 0.35, metal: 0.35 },
  moderna: { p: '#0b0b0d', r: 0.02, f: 0.07, pie: 'ovalo', brillo: 0.12 },
  oled: { p: '#17181b', r: 0.008, f: 0.03, pie: 'barra', brillo: 0.3, metal: 0.4 },
  cine: { p: '#0a0a0c', r: 0.01, f: 0.05, pie: 'barra', brillo: 0.4, sobra: 0.02 },
};
// c: cuerpo · t: tapa · d: puertas · tir: tirador · patas: alto y color de las patas, o zócalo
const RACKS = {
  consola50: { c: caoba, t: '#8a4a28', d: 3, tir: '#e0b64e', patas: ['#3a180a', 0.12] }, t60: { c: teca, t: '#cf9a62', d: 4, tir: '#f1e6d2', patas: ['#6b4019', 0.13] },
  retro: { c: nogal, t: '#8a5a32', d: 3, tir: '#c9a24a', zoc: '#1c0f07' }, t80: { c: '#1d1d20', t: '#34343a', d: 2, tir: '#a9acb3', vidrio: 1, ruedas: 1 }, t90: { c: haya, t: '#ddb47a', d: 2, tir: '#2c2c30', zoc: '#4d3519' },
  plasma: { cristal: 1 }, moderna: { c: '#f4f2ec', t: '#c79a5e', d: 3, tir: '#c79a5e', patas: ['#b0854c', 0.11] }, oled: { c: '#1d1f23', t: '#2d2f34', d: 4, tir: null, zoc: '#0c0c0e', tira: 1 }, cine: { c: '#3a1018', t: '#7a5a1e', d: 3, tir: '#d8a93a', zoc: '#0d0305' },
};
const pintura = (p, o) => (typeof p === 'function' ? mat('#fff', { map: p(), ...o }) : mat(p, o));

// m: medidas en metros. cuerpo [x0, x1, y0, y1], piso del televisor `alto`, rack [x0, x1], y si es ventana angosta
function armarTele(look, m) {
  const s = new Sala(), T = TELES[look] || TELES.retro, [x0, x1, y0, y1] = m.cuerpo, w = x1 - x0, h = y1 - y0, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, k = T.sobra || 0;
  const M = pintura(T.p, { roughness: T.brillo, metalness: T.metal || 0 }); if (M.map) M.map.repeat.set(1, 1);
  const prof = Math.max(T.f, T.r * 2.2); s.caja(w + k * 2, h + k * 2, prof, M, cx, cy, ZT - prof / 2, { rd: T.r });
  if (T.f > 0.2) s.caja(w * 0.7, h * 0.72, 0.28, mat('#141416'), cx, cy, ZT - prof - 0.1, { rd: 0.08 }); // la joroba del tubo
  if (T.lados) { const L = pintura(T.lados, { roughness: 0.45 }); for (const q of [-1, 1]) s.caja(0.035, h * 0.995, prof * 0.96, L, cx + q * (w / 2 - 0.004), cy, ZT - prof / 2, { rd: 0.006 }); }
  const b = m.alto, hueco = Math.max(0.012, y0 - b);
  if (T.pie === 'tacos') for (const q of [-1, 1]) s.caja(w * 0.14, hueco + 0.02, prof * 0.7, mat('#0e0c0b'), cx + q * w * 0.34, b + hueco / 2, ZT - prof / 2);
  else if (T.pie === 'ovalo') { s.cil(w * 0.15, w * 0.16, 0.014, mat('#101013', { roughness: 0.15 }), cx, b + 0.007, ZT - 0.02, { s: [1, 1, 0.42] }); s.caja(w * 0.09, hueco + 0.05, 0.03, mat('#101013', { roughness: 0.2 }), cx, b + hueco / 2, ZT - 0.05); }
  else { const A = metal(look === 'cine' ? '#8a6a2a' : '#c3c7cd'); s.caja(w * 0.3, 0.014, 0.22, A, cx, b + 0.007, ZT - 0.02, { rd: 0.006 }); s.caja(w * 0.035, hueco + 0.06, 0.02, A, cx, b + hueco / 2, ZT - 0.04); }
  if (T.ant) {
    const A = metal('#d4d6da'), y = y1 - 0.01, z = ZT - 0.2; s.add(new THREE.SphereGeometry(0.075, 32, 16, 0, PI * 2, 0, PI / 2), mat('#17171a', { roughness: 0.3 }), cx, y, z);
    for (const [q, l] of [[-1, 0.3], [1, 0.32]]) { const a = q * 0.52; s.cil(0.005, 0.007, l, A, cx + sin(a) * l / 2, y + 0.05 + cos(a) * l / 2, z, { r: [0, 0, -a] }); s.bola(0.014, A, cx + sin(a) * l, y + 0.05 + cos(a) * l, z); }
  }
  const mancha = (c) => (x, W, H) => { x.save(); x.translate(W / 2, H / 2); x.scale(W / 2, H / 2); const g = x.createRadialGradient(0, 0, 0.35, 0, 0, 1); g.addColorStop(0, c); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(-1, -1, 2, 2); x.restore(); };
  s.velo(w * 1.5, h * 1.5, cx - 0.06, cy - 0.12, -1.2, mancha('rgba(0,0,0,.95)'), { op: m.noche ? 0.4 : 0.3 });
  s.velo(w * 2.5, h * 2.6, cx, cy + 0.05, -1.19, mancha('rgba(120,165,255,1)'), { suma: 1, op: m.noche ? 0.3 : 0.1 });
  s.punto('#a9c6ff', m.noche ? 2.6 : 0.9, cx, y0 + h * 0.3, ZT + 0.75, 3);
  rackDe(s, look, m); if (m.fiesta && !m.angosta) guirnalda(s, m); return s.g;
}

// en las fiestas, el rack lleva su guirnalda con luces de colores
function guirnalda(s, m) {
  const [x0, x1] = m.rack, w = x1 - x0, z = ZT + 0.13, n = 4, y = (u) => m.alto - 0.012 - Math.abs(sin(u * n * PI)) * 0.085, N = 230, r = azar(5), o = new THREE.Object3D();
  const hojas = new THREE.InstancedMesh(new THREE.ConeGeometry(0.0075, 0.062, 5), mat('#fff', { roughness: 0.7 }), N), c = new THREE.Color();
  for (let i = 0; i < N; i++) { const u = i / (N - 1); o.position.set(x0 + 0.02 + u * (w - 0.04), y(u), z + (r() - 0.5) * 0.02); o.rotation.set((r() - 0.5) * 2.2, 0, r() * 6.3); o.updateMatrix(); hojas.setMatrixAt(i, o.matrix); hojas.setColorAt(i, c.set(['#1f5a2c', '#2f7a3a', '#174a25'][i % 3])); }
  hojas.castShadow = true; s.g.add(hojas);
  const C = ['#ff4b3e', '#ffd24a', '#4aa8ff', '#5fe07a', '#ff8ad0'].map((k) => luz(k, 1.15)), K = 25;
  for (let i = 0; i < K; i++) { const u = (i + 0.5) / K; s.bola(0.0135, C[i % 5], x0 + 0.02 + u * (w - 0.04), y(u) - 0.012, z + 0.026, { sinSombra: 1 }); }
  for (let i = 1; i < n; i++) { const x = x0 + (i / n) * w; for (const q of [-1, 1]) s.bola(0.024, mat('#c8142c', { roughness: 0.4 }), x + q * 0.026, m.alto - 0.012, z + 0.03, { s: [1.25, 0.8, 0.5] }); s.bola(0.012, mat('#e0b64e', { metalness: 0.6, roughness: 0.3 }), x, m.alto - 0.012, z + 0.042); }
}

function rackDe(s, look, m) {
  const R = RACKS[look] || RACKS.retro, [x0, x1] = m.rack, w = x1 - x0, cx = (x0 + x1) / 2, H = m.alto, prof = 0.62, zf = ZT + 0.1, zc = zf - prof / 2;
  // sombra de apoyo en el piso
  s.add(new THREE.PlaneGeometry(w * 1.16, prof * 1.9), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, map: tela(256, 128, (x, W, h) => { x.clearRect(0, 0, W, h); x.filter = 'blur(11px)'; x.fillStyle = 'rgba(0,0,0,.8)'; x.fillRect(W * 0.09, h * 0.24, W * 0.82, h * 0.5); }) }), cx, 0.016, zc + 0.06, { r: [-PI / 2, 0, 0], sinSombra: 1 }).receiveShadow = false;
  if (R.cristal) { // vidrio y caños
    const V = mat('#a9d3e2', { transparent: true, opacity: 0.55, roughness: 0.08, metalness: 0.1 }), C = metal('#e3e6ea'), n = m.angosta ? [H - 0.012, 0.06] : [H - 0.012, H * 0.52, 0.06];
    for (const y of n) { s.caja(w, 0.022, prof, V, cx, y, zc); s.caja(w, 0.022, 0.006, mat('#7fb7c9', { roughness: 0.1 }), cx, y, zf); }
    for (const q of [-1, 1]) for (const z of [zf - 0.05, zf - prof + 0.05]) { s.cil(0.02, 0.02, H - 0.03, C, cx + q * (w / 2 - 0.07), (H - 0.03) / 2, z); s.cil(0.032, 0.032, 0.018, mat('#17181b'), cx + q * (w / 2 - 0.07), 0.009, z); }
    if (m.angosta) s.caja(w * 0.9, H * 0.74, 0.02, mat('#3a4046', { roughness: 0.5 }), cx, H * 0.5, zf - 0.04); else { s.caja(w * 0.34, 0.06, 0.32, mat('#d5d9de', { metalness: 0.4, roughness: 0.35 }), cx - w * 0.14, H * 0.52 + 0.043, zc + 0.06, { rd: 0.008 }); s.caja(w * 0.12, 0.012, 0.004, luz('#4fa8ff', 1.4), cx - w * 0.14, H * 0.52 + 0.045, zc + 0.222, { sinSombra: 1 }); const l = s.lomos(['#16161a', '#1d3a6b', '#8a1f2a', '#e8e4da', '#3a3a42'], { alto: 0.13, ancho: 0.02, vario: 0.003 }), r = azar(8); for (let x = cx + w * 0.12; x < cx + w * 0.36;) { const antes = s.en.children.length; x += l(r, x, 0.072); s.en.children[antes].position.z = zc + 0.1; } }
    return;
  }
  const pie = R.patas ? R.patas[1] : R.ruedas ? 0.05 : 0.045, alto = H - pie, yc = pie + alto / 2, C = pintura(R.c, { roughness: look === 'moderna' ? 0.3 : 0.5 }), D = C, n = mat('#0b0908', { roughness: 0.9 }); if (C.map) C.map.repeat.set(2, 0.6);
  s.caja(w, alto - 0.03, prof - 0.03, C, cx, yc - 0.01, zc - 0.015); s.caja(w + 0.04, 0.032, prof + 0.02, mat(R.t, { roughness: 0.4 }), cx, H - 0.016, zc, { rd: 0.007 });
  if (R.patas) for (const q of [-1, 1]) for (const z of [-1, 1]) s.cil(0.026, 0.015, pie + 0.01, mat(R.patas[0]), cx + q * (w / 2 - 0.09), pie / 2, zc + z * (prof / 2 - 0.08), { r: [z * -0.12, 0, q * 0.2] });
  else if (R.ruedas) for (const q of [-1, 1]) for (const z of [-1, 1]) s.cil(0.025, 0.025, 0.025, mat('#0a0a0c'), cx + q * (w / 2 - 0.08), 0.025, zc + z * (prof / 2 - 0.07), { r: [0, 0, PI / 2] });
  else s.caja(w - 0.06, pie, prof - 0.08, mat(R.zoc), cx, pie / 2, zc - 0.02);
  if (R.tira) { s.caja(w - 0.08, 0.01, 0.01, luz('#ffb46a', 2.2), cx, pie + 0.004, zf - 0.05, { sinSombra: 1 }); s.punto('#ff9f4f', 1.4, cx, 0.05, zf + 0.15, 1.6); }
  if (m.angosta) return; // en el celular los botones van sobre el frente del rack
  // hueco de la videocasetera arriba, puertas abajo
  const hn = alto * 0.36, yn = H - 0.04 - hn / 2, hp = alto - hn - 0.075, yp = pie + 0.012 + hp / 2, z = zf - 0.028;
  s.caja(w - 0.07, hn, 0.012, n, cx, yn, z); const modernas = ['moderna', 'oled', 'cine'].includes(look);
  if (['retro', 't80', 't90'].includes(look)) { s.caja(w * 0.36, hn * 0.62, 0.05, mat('#26262a', { roughness: 0.4 }), cx - w * 0.16, yn - hn * 0.17, z + 0.012, { rd: 0.006 }); s.caja(w * 0.2, hn * 0.16, 0.004, mat('#08080a'), cx - w * 0.2, yn - hn * 0.1, z + 0.039); s.caja(0.05, hn * 0.14, 0.004, luz('#4dff6a', 1.1), cx - w * 0.04, yn - hn * 0.12, z + 0.039, { sinSombra: 1 }); const r = azar(6); for (let i = 0; i < 9; i++) s.caja(0.024, hn * 0.82, 0.05, mat(['#111114', '#d8262c', '#2a5fd0', '#e8e4da', '#f2b134', '#1f9c4a'][Math.floor(r() * 6)]), cx + w * 0.14 + i * 0.027, yn - hn * 0.07, z + 0.012); }
  else if (modernas) { s.caja(w * 0.3, hn * 0.3, 0.05, mat('#17181b', { roughness: 0.25 }), cx, yn - hn * 0.33, z + 0.012, { rd: 0.005 }); s.caja(0.012, 0.005, 0.004, luz('#ffffff', 2), cx + w * 0.12, yn - hn * 0.33, z + 0.039, { sinSombra: 1 }); }
  else { const r = azar(12); for (let i = 0; i < 15; i++) s.caja(0.02, hn * (0.7 + r() * 0.2), 0.05, mat(['#7d2f2a', '#2f6b5c', '#d9c79a', '#3a4a6b', '#b5653a'][i % 5]), cx - w * 0.36 + i * 0.023, yn - hn * 0.08, z + 0.012); s.cil(0.05, 0.035, hn * 0.5, mat('#cf6f52'), cx + w * 0.28, yn - hn * 0.24, z + 0.02); }
  const pw = (w - 0.07) / R.d; for (let i = 0; i < R.d; i++) { const px = cx - w / 2 + 0.035 + pw * (i + 0.5); s.caja(pw - 0.012, hp, 0.022, R.vidrio ? mat('#0c0c10', { roughness: 0.06, metalness: 0.35 }) : D, px, yp, z + 0.008); if (R.tir) s.caja(0.07, 0.011, 0.016, metal(R.tir), px, yp + hp * 0.3, z + 0.026, { rd: 0.004 }); }
}

const deNoche = (modo) => modo === 'noche' || (modo !== 'dia' && ((h) => h >= 20 || h < 7)(new Date().getHours()));
const enFiestas = (d = new Date()) => d.getMonth() === 11 && d.getDate() >= 8 || d.getMonth() === 0 && d.getDate() <= 6;
export function crearSala(canvas, look0, medidas, liviana, modo0) {
  const R = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'low-power' });
  R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; R.shadowMap.autoUpdate = false; R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.55;
  const D = 3.95, OJO = 1.32, N = 0.1, F = 40; // distancia de la cámara al plano de la pantalla y altura de los ojos
  const esc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(40, 1, N, F); cam.matrixAutoUpdate = true;
  let sala = null, tele = null, huella = '', look = look0, v = null, mx = 0, my = 0, cx = 0, cy = 0, raf = 0, vivo = true, modo = modo0, posando = false, noche = deNoche(modo0);
  let entorno = null; if (!liviana) { const P = new THREE.PMREMGenerator(R); entorno = P.fromScene(new RoomEnvironment(), 0.04).texture; P.dispose(); esc.environment = entorno; } // lo que se refleja en las maderas, los vidrios y los metales
  const base = new THREE.HemisphereLight('#fff', '#6a5442', 1), sol = new THREE.SpotLight('#fff', 60, 18, 0.85, 0.8, 1.6);
  sol.position.set(1.6, 4.4, 4.6); sol.target.position.set(0, 0.9, -0.6); sol.castShadow = true; sol.shadow.mapSize.set(liviana ? 1024 : 2048, liviana ? 1024 : 2048); sol.shadow.radius = 6; sol.shadow.bias = -0.0006; sol.shadow.normalBias = 0.02; esc.add(base, sol, sol.target);
  const pintar = () => {
    raf = 0; if (!vivo || !v) return;
    cx += (mx - cx) * 0.14; cy += (my - cy) * 0.14; const ex = cx * 0.3, ey = OJO - cy * 0.12, q = N / D;
    // la cámara se corre pero el plano de la pantalla queda quieto: el video nunca se despega de la tele
    cam.position.set(ex, ey, ZT + D); cam.updateMatrixWorld(); cam.projectionMatrix.makePerspective((v.x0 - ex) * q, (v.x1 - ex) * q, (v.y1 - ey) * q, (v.y0 - ey) * q, N, F); cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert(); R.render(esc, cam);
    if (Math.abs(mx - cx) + Math.abs(my - cy) > 0.004) pedir();
  };
  const pedir = () => { if (!raf && vivo) raf = requestAnimationFrame(pintar); };
  const tirar = (g) => g.traverse((o) => { o.geometry?.dispose(); if (o.material) { o.material.map?.dispose(); o.material.dispose(); } });
  const medir = () => {
    const d = medidas(); if (!d || !vivo) return;
    const { w, h, cuerpo: c, tele: t, rack: r, angosta } = d, nueva = JSON.stringify(d) + look + noche; if (nueva === huella) return; huella = nueva;
    R.setPixelRatio(liviana ? 1 : Math.min(devicePixelRatio || 1, 1.5)); R.setSize(w, h, false);
    const S = Math.min(h, 1100) * 0.352, alto = (r.y1 - t.y1) / S, X = (p) => (p - w / 2) / S, Y = (p) => alto + (t.y1 - p) / S; // pixeles → metros, con el rack apoyado en el piso (y = 0)
    v = { x0: X(0), x1: X(w), y0: Y(h), y1: Y(0) };
    if (tele) { esc.remove(tele); tirar(tele); } const m = { cuerpo: [X(c.x0), X(c.x1), Y(c.y1), Y(c.y0)], alto, rack: [X(r.x0), X(r.x1)], angosta, noche, fiesta: !posando && enFiestas() }; tele = armarTele(look, m); esc.add(tele);
    // los muebles se ubican alrededor del rack y contra los bordes; si no entran, no se ponen
    const menu = w > 720 ? 88 / S : 0, izq = v.x0 + menu, libreI = m.rack[0] - izq, libreD = v.x1 - m.rack[1];
    sala.izq.position.x = Math.min(izq + 0.75, m.rack[0] - 0.72); sala.der.position.x = Math.max(v.x1 - 0.8, m.rack[1] + 0.85);
    for (const [g, libre] of [[sala.izq, libreI], [sala.der, libreD]]) for (const o of g.children) if (!o.isLight) o.visible = libre > 0.45 || (o.position.y > 1.4 && o.position.z < -1.04);
    sol.position.x = (m.cuerpo[0] + m.cuerpo[1]) / 2 + 1.3; R.shadowMap.needsUpdate = true; pedir();
  };
  const poner = (l) => { look = l; if (sala) { esc.remove(sala.g); tirar(sala.g); } noche = look !== 'cine' && deNoche(modo); sala = new Sala(noche); (SALAS[look] || SALAS.retro)(sala); const f = sala.f || 1; R.toneMappingExposure = noche ? 1.12 : 1.55; sol.color.set(sala.sol); sol.intensity = (noche ? 17 : 66) * f; base.intensity = (innerWidth > 1020 ? 0.62 : 1.05) * f * (noche ? 0.42 : 1); esc.environmentIntensity = (noche ? 0.07 : 0.17) * f; if (noche) sol.color.lerp(new THREE.Color('#ffb870'), 0.5);
    if (noche) sala.g.traverse((o) => { if (o.isPointLight) o.intensity *= 1.15; }); /* de noche mandan las lámparas */ esc.add(sala.g); huella = ''; medir(); };
  const mover = (e) => { if (e.pointerType === 'touch') return; mx = (e.clientX / innerWidth) * 2 - 1; my = (e.clientY / innerHeight) * 2 - 1; pedir(); };
  poner(look0); addEventListener('resize', medir); addEventListener('pointermove', mover, { passive: true });
  const hora = setInterval(() => { if (!document.hidden && look !== 'cine' && deNoche(modo) !== noche) poner(look); }, 60000); // al caer la tarde se prenden las lámparas
  const foto = () => { posando = true; huella = ''; medir(); posando = false; // una foto de la sala con la tele prendida, para la galería
    const c = JSON.parse(huella.slice(0, huella.lastIndexOf('}') + 1)), S = Math.min(c.h, 1100) * 0.352, al = (c.rack.y1 - c.tele.y1) / S, q = document.querySelector('.crt-screen').getBoundingClientRect(), o = document.querySelector('.ptv-room').getBoundingClientRect(), X = (p) => (p - c.w / 2) / S, Y = (p) => al + (c.tele.y1 - p) / S;
    const p = new THREE.Mesh(new THREE.PlaneGeometry(q.width / S, q.height / S), new THREE.MeshBasicMaterial({ toneMapped: false, map: tela(256, 192, (x, w, h) => { const g = x.createRadialGradient(w / 2, h / 2, 5, w / 2, h / 2, w * 0.62); g.addColorStop(0, '#ffe9a0'); g.addColorStop(0.45, '#ff9d2e'); g.addColorStop(1, '#8a2412'); x.fillStyle = g; x.fillRect(0, 0, w, h); x.fillStyle = '#fff'; x.font = '900 44px Arial'; x.textAlign = 'center'; x.fillText('PATO TV', w / 2, h / 2 + 15); }) }));
    p.position.set(X(q.left - o.left + q.width / 2), Y(q.top - o.top + q.height / 2), ZT + 0.004); esc.add(p); mx = my = cx = cy = 0; pintar(); const u = canvas.toDataURL('image/png'); esc.remove(p); huella = ''; medir(); return u;
  };
  return { poner, medir, foto, luz(m) { modo = m; poner(look); }, fin() { clearInterval(hora); entorno?.dispose(); vivo = false; cancelAnimationFrame(raf); removeEventListener('resize', medir); removeEventListener('pointermove', mover); tirar(sala.g); if (tele) tirar(tele); sol.shadow.dispose(); R.dispose(); R.forceContextLoss(); } };
}
