// Videoclub 3D: tienda con estanterías de pared y góndolas centrales, carátulas de frente,
// letrero iluminado sobre cada estantería, y navegación en primera persona (arrastrar = mirar, clic = caminar).
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { paint, shade } from './painters.js';
import { buildProps } from './props.js';
import { buildFx } from './fx.js';

// Medidas (metros)
const COLS = 8, ROWS = 5;
const COLP = 0.27, ROWP = 0.4, CW = 0.235, CH = 0.34;
const UW = COLS * COLP + 0.18;          // ancho de un módulo
const ROW_Y0 = 0.5;                      // centro de la balda inferior
const UH = ROW_Y0 + (ROWS - 1) * ROWP + 0.3; // alto de la estantería
const TILT = 0.16;                       // inclinación de las carátulas
const GD = 0.62;                         // fondo de una góndola
const AISLE = 2.7;
const EYE = 1.6;

export class Store3D {
  constructor(container, opts) {
    this.o0 = arguments[1]; arguments[1]?.playable?.().then((set) => { this.playable = set; });
    if (import.meta.env.DEV) window.__s3 = this;
    this.c = container; this.o = opts;
    this.theme = opts.theme; this.units = opts.units; this.mode = opts.mode || 'store';
    const coarse = matchMedia('(pointer: coarse)').matches;
    this.low = opts.quality === 'low' || (opts.quality === 'auto' && coarse && (navigator.hardwareConcurrency || 4) <= 4);
    this.cell = this.low || coarse ? { w: 112, h: 142, cw: 96, ch: 140 } : { w: 160, h: 204, cw: 139, ch: 200 };
    this.disp = []; this.anims = []; this.loading = 0; this.queue = [];
    this.cam = { x: 0, z: 0, yaw: 0, pitch: -0.05, tx: 0, tz: 0, tyaw: 0, tpitch: -0.05 };
    this.path = [];

    const r = (this.renderer = new THREE.WebGLRenderer({ antialias: !this.low, powerPreference: 'high-performance' }));
    r.setPixelRatio(Math.min(devicePixelRatio, this.low ? 1 : opts.quality === 'high' ? 2 : 1.5));
    r.outputColorSpace = THREE.SRGBColorSpace; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.1;
    container.appendChild(r.domElement); r.domElement.style.touchAction = 'none'; r.domElement.style.display = 'block';
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(this.theme.fog);
    this.scene.fog = new THREE.Fog(this.theme.fog, 14, 46);
    this.camera = new THREE.PerspectiveCamera(65, 1, 0.05, 80); this.camera.rotation.order = 'YXZ';
    this.mode === 'lobby' ? this.buildLobby() : this.buildStore();
    // Volver de una ficha o del reproductor: misma posición y misma mirada que antes
    const rs = opts.restore; if (rs && this.mode !== 'lobby' && isFinite(rs.x)) { const [x, z] = this.clampPt(rs.x, rs.z); Object.assign(this.cam, { x, tx: x, z, tz: z, yaw: rs.yaw, tyaw: rs.yaw, pitch: rs.pitch, tpitch: rs.pitch }); this.restored = true; }
    this.resize(); this.bind();
    this.clock = new THREE.Clock(); this.loop = this.loop.bind(this); this.raf = requestAnimationFrame(this.loop);
  }

  // ——— utilidades ———
  mat(o, kind = 'lambert') { const m = kind === 'basic' ? new THREE.MeshBasicMaterial(o) : kind === 'std' ? new THREE.MeshStandardMaterial(o) : new THREE.MeshLambertMaterial(o); this.disp.push(m); return m; }
  geo(g) { this.disp.push(g); return g; }
  tex(canvas, rx = 1, ry = rx) { const t = new THREE.CanvasTexture(canvas); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 4; this.disp.push(t); return t; }

  signCanvas(title, sub, color, opts = {}) {
    const c = document.createElement('canvas'); c.width = 1024; c.height = 220; const x = c.getContext('2d');
    const g = x.createLinearGradient(0, 0, 0, 220); g.addColorStop(0, shade(color, 30)); g.addColorStop(1, shade(color, -35));
    x.fillStyle = '#111'; x.beginPath(); x.roundRect(0, 0, 1024, 220, 34); x.fill();
    x.fillStyle = g; x.beginPath(); x.roundRect(10, 10, 1004, 200, 28); x.fill();
    x.strokeStyle = 'rgba(255,255,255,.9)'; x.lineWidth = 6; x.beginPath(); x.roundRect(22, 22, 980, 176, 22); x.stroke();
    x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#fff';
    x.shadowColor = 'rgba(0,0,0,.45)'; x.shadowBlur = 0; x.shadowOffsetY = 5;
    let size = sub ? 104 : 124; const font = opts.font || 'Bebas Neue';
    const T = String(title).toUpperCase();
    x.font = `${size}px "${font}", Impact, sans-serif`;
    while (x.measureText(T).width > 920 && size > 40) { size -= 4; x.font = `${size}px "${font}", Impact, sans-serif`; }
    x.fillText(T, 512, sub ? 96 : 114);
    if (sub) { x.shadowOffsetY = 2; x.font = '600 34px Inter, sans-serif'; x.fillStyle = 'rgba(255,255,255,.88)'; x.fillText(String(sub).toUpperCase().slice(0, 48), 512, 166); }
    return c;
  }
  signMesh(title, sub, color, w = 2.0, h = 0.43, opts) {
    const t = this.tex(this.signCanvas(title, sub, color, opts)); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
    const m = new THREE.Mesh(this.geo(new THREE.PlaneGeometry(w, h)), this.mat({ map: t, toneMapped: false }, 'basic'));
    return m;
  }

  // ——— Construcción de la tienda ———
  planLayout() {
    const n = this.units.length;
    let k = Math.max(2, Math.min(5, Math.ceil(n / 6)));   // módulos por tramo de góndola
    // Siempre al menos una góndola en el centro: desde la entrada se ven estanterías a ambos lados
    let g = n >= 2 ? 1 : 0, X, backN, cap;
    if (n >= 2 && n <= 4) k = Math.ceil(n / 2);
    for (;;) {
      X = 2 * (GD / 2 + 0.05) + AISLE + g * (GD + AISLE) + 0.4;
      cap = 2 * k + g * 2 * k;
      if (cap >= n || g >= 6) { if (cap < n) { k = Math.ceil((n) / (2 + 2 * g)); } break; }
      g++;
    }
    const depth = k * UW + 2 * 2.6 + 1.2; // pasillo delantero y trasero
    return { k, g, X: Math.max(X, 9), Z: depth };
  }

  buildStore() {
    const th = this.theme, S = this.scene;
    const { k, g, X, Z } = (this.lay = this.planLayout());
    this.bounds = { x0: -X / 2 + 0.6, x1: X / 2 - 0.6, z0: -Z / 2 + 0.7, z1: Z / 2 - 0.5 };
    const H = (this.H = 3.8);
    const zFront = Z / 2 - 2.6, zBack = zFront - k * UW; // tramo con estanterías
    this.zFront = zFront; this.zBack = zBack;

    // Luz ambiental + tubos fluorescentes
    S.add(new THREE.HemisphereLight(th.light, shade(th.floor.c[0], -40), Math.max(th.ambient, 0.62) * 2.4));
    const dl = new THREE.DirectionalLight(th.light, 0.9); dl.position.set(2, 6, 4); S.add(dl);
    // Suelo, techo, paredes
    const fm = this.mat({ map: this.tex(paint(th.floor.p, th.floor.c), X / 3, Z / 3) }, 'std'); fm.roughness = /tile|water/.test(th.floor.p) ? 0.35 : 0.9;
    const floor = new THREE.Mesh(this.geo(new THREE.PlaneGeometry(X, Z)), fm); floor.rotation.x = -Math.PI / 2; floor.name = 'floor'; S.add(floor); this.floor = floor;
    const ceil = new THREE.Mesh(this.geo(new THREE.PlaneGeometry(X, Z)), this.mat({ map: this.tex(paint('tile', [shade(th.ceil, -15), shade(th.ceil, -45)]), X / 1.2, Z / 1.2) }, 'basic'));
    ceil.rotation.x = Math.PI / 2; ceil.position.y = H; S.add(ceil);
    const wallT = paint(th.wall.p, th.wall.c);
    const wm = (w) => this.mat({ map: this.tex(wallT, w / 2.4, H / 2.4) });
    const walls = [[X, 0, -Z / 2, 0], [X, 0, Z / 2, Math.PI], [Z, -X / 2, 0, Math.PI / 2], [Z, X / 2, 0, -Math.PI / 2]];
    walls.forEach(([w, x, z, ry]) => { const m = new THREE.Mesh(this.geo(new THREE.PlaneGeometry(w, H)), wm(w)); m.position.set(x, H / 2, z); m.rotation.y = ry; S.add(m); });
    // zócalo
    const trim = this.mat({ color: shade(th.shelf, -10) });
    // Tubos de luz
    const tubeG = this.geo(new THREE.BoxGeometry(0.12, 0.04, 1.6)); const tubeM = this.mat({ color: '#ffffff', toneMapped: false }, 'basic');
    const tubes = []; for (let x = -X / 2 + 1.6; x < X / 2 - 1; x += 3.1) for (let z = -Z / 2 + 1.5; z < Z / 2 - 0.5; z += 2.6) tubes.push([x, z]);
    const ti = new THREE.InstancedMesh(tubeG, tubeM, tubes.length); const d = new THREE.Object3D();
    tubes.forEach(([x, z], i) => { d.position.set(x, H - 0.03, z); d.updateMatrix(); ti.setMatrixAt(i, d.matrix); }); S.add(ti);

    // Posiciones de los módulos: pared izq, góndolas (cara A y B), pared der
    const slots = [];
    const wallX = X / 2 - 0.05;
    for (let i = 0; i < k; i++) slots.push({ x: -wallX, z: zFront - UW * (i + 0.5), ry: Math.PI / 2 }); // pared izquierda mira +x
    for (let gi = 0; gi < g; gi++) {
      const gx = -X / 2 + 0.1 + GD / 2 + AISLE + gi * (GD + AISLE) + GD / 2 - 0.0;
      for (let i = 0; i < k; i++) slots.push({ x: gx - GD / 2, z: zFront - UW * (i + 0.5), ry: -Math.PI / 2, gondola: gi });
      for (let i = k - 1; i >= 0; i--) slots.push({ x: gx + GD / 2, z: zFront - UW * (i + 0.5), ry: Math.PI / 2, gondola: gi });
    }
    for (let i = k - 1; i >= 0; i--) slots.push({ x: wallX, z: zFront - UW * (i + 0.5), ry: -Math.PI / 2 });
    this.gondolas = Array.from({ length: g }, (_, gi) => { const gx = -X / 2 + 0.1 + GD / 2 + AISLE + gi * (GD + AISLE) + GD / 2; return { x0: gx - GD / 2 - 0.45, x1: gx + GD / 2 + 0.45, z0: zBack - 0.45, z1: zFront + 0.45 }; });
    // Estructura de góndola (el "lomo" central)
    const gonM = this.mat({ color: th.shelf });
    this.gondolas.forEach((r) => {
      const gx = (r.x0 + r.x1) / 2;
      const b = new THREE.Mesh(this.geo(new THREE.BoxGeometry(0.08, UH + 0.15, k * UW)), gonM); b.position.set(gx, (UH + 0.15) / 2, (zFront + zBack) / 2); S.add(b);
      [zFront, zBack].forEach((z) => { const e = new THREE.Mesh(this.geo(new THREE.BoxGeometry(GD + 0.1, UH + 0.6, 0.06)), gonM); e.position.set(gx, (UH + 0.6) / 2, z); S.add(e); });
    });
    this.gondolas.forEach((r, gi) => {
      // letrero de pasillo en los extremos de la góndola
      const first = this.units[k + gi * 2 * k]?.title, last = this.units[Math.min(this.units.length - 1, k + gi * 2 * k + 2 * k - 1)]?.title;
      if (!first) return;
      const gx = (r.x0 + r.x1) / 2;
      const sub = first === last ? first : `${first} — ${last}`;
      [[zFront + 0.035, 0], [zBack - 0.035, Math.PI]].forEach(([z, ry]) => { const sg = this.signMesh(`PASILLO ${gi + 1}`, sub, th.accent === '#ffcc00' ? '#1d4ed8' : shade(th.accent, -30), GD + 0.05, (GD + 0.05) * 0.215 * 1.6); sg.position.set(gx, UH - 0.2, z); sg.rotation.y = ry; S.add(sg); });
    });
    // centros de los pasillos (para arrancar dentro de uno)
    this.aisles = []; { let x = -X / 2 + 0.1 + 0.32; for (const r of this.gondolas) { this.aisles.push((x + r.x0 + 0.45) / 2); x = r.x1 - 0.45; } this.aisles.push((x + X / 2 - 0.32) / 2); }

    // Geometría compartida de un módulo (marco + baldas) → InstancedMesh
    const parts = [];
    const back = new THREE.BoxGeometry(UW, UH, 0.04); back.translate(0, UH / 2, 0.02); parts.push(back);
    for (const sx of [-UW / 2 + 0.03, UW / 2 - 0.03]) { const s = new THREE.BoxGeometry(0.05, UH, 0.3); s.translate(sx, UH / 2, 0.15); parts.push(s); }
    const top = new THREE.BoxGeometry(UW, 0.05, 0.32); top.translate(0, UH, 0.16); parts.push(top);
    const kick = new THREE.BoxGeometry(UW, 0.22, 0.34); kick.translate(0, 0.11, 0.17); parts.push(kick);
    const frameGeo = this.geo(mergeGeometries(parts));
    const ledgeParts = [];
    for (let r = 0; r < ROWS; r++) { const y = ROW_Y0 + r * ROWP - CH / 2 - 0.015; const l = new THREE.BoxGeometry(UW - 0.1, 0.025, 0.2); l.translate(0, y, 0.12); ledgeParts.push(l); const lip = new THREE.BoxGeometry(UW - 0.1, 0.05, 0.012); lip.translate(0, y + 0.02, 0.225); ledgeParts.push(lip); }
    const ledgeGeo = this.geo(mergeGeometries(ledgeParts));
    const frameM = this.mat({ color: th.shelf }); const ledgeM = this.mat({ color: shade(th.shelf, 45) });
    const signBoxG = this.geo(new THREE.BoxGeometry(2.1, 0.5, 0.12));
    const n = Math.min(this.units.length, slots.length);
    this.frames = new THREE.InstancedMesh(frameGeo, frameM, n); this.ledges = new THREE.InstancedMesh(ledgeGeo, ledgeM, n); this.signBoxes = new THREE.InstancedMesh(signBoxG, this.mat({ color: '#141414' }), n);
    this.frames.name = 'frames';
    // Geometría de las caras (5 baldas inclinadas) con UV al atlas
    const faceParts = [];
    for (let r = 0; r < ROWS; r++) {
      const q = new THREE.PlaneGeometry(COLS * COLP, CH);
      const uv = q.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setY(i, uv.getY(i) === 1 ? 1 - r / ROWS : 1 - (r + 1) / ROWS);
      q.rotateX(-TILT); const y = ROW_Y0 + (ROWS - 1 - r) * ROWP; q.translate(0, y + 0.012, 0.11 + Math.sin(TILT) * CH / 2 * 0); faceParts.push(q);
    }
    this.faceGeo = this.geo(mergeGeometries(faceParts));
    this.emptyMat = this.mat({ color: shade(th.shelf, 20), transparent: true, opacity: 0 }, 'basic');
    this.unitObjs = [];
    const m4 = new THREE.Object3D();
    for (let i = 0; i < n; i++) {
      const s = slots[i]; const u = this.units[i];
      m4.position.set(s.x, 0, s.z); m4.rotation.set(0, s.ry, 0); m4.updateMatrix();
      this.frames.setMatrixAt(i, m4.matrix); this.ledges.setMatrixAt(i, m4.matrix);
      const grp = new THREE.Group(); grp.position.copy(m4.position); grp.rotation.copy(m4.rotation); S.add(grp);
      const face = new THREE.Mesh(this.faceGeo, this.emptyMat); face.userData = { unit: i }; grp.add(face);
      const sign = this.signMesh(u.title, u.subtitle, u.color || th.accent, 2.0, 0.43, { font: th.font === 'Monoton' ? 'Bebas Neue' : th.font });
      sign.position.set(0, UH + 0.36, 0.065); sign.userData = { unit: i, sign: true }; grp.add(sign);
      m4.position.set(s.x, UH + 0.36, s.z); m4.translateZ(0); m4.updateMatrix();
      const sb = new THREE.Object3D(); sb.position.copy(grp.position).add(new THREE.Vector3(0, UH + 0.36, 0)); sb.rotation.copy(grp.rotation); sb.updateMatrix(); this.signBoxes.setMatrixAt(i, sb.matrix);
      const nrm = new THREE.Vector3(0, 0, 1).applyEuler(grp.rotation);
      this.unitObjs.push({ i, unit: u, grp, face, sign, nrm, pos: grp.position.clone(), items: null, state: 'idle', atlas: null });
    }
    [this.frames, this.ledges, this.signBoxes].forEach((m) => { m.instanceMatrix.needsUpdate = true; S.add(m); });
    this.faces = this.unitObjs.map((u) => u.face); this.signs = this.unitObjs.map((u) => u.sign);

    // Pared del fondo: gran letrero y decoración del tema
    const big = this.signMesh(this.o.title, this.o.subtitle || th.name, th.accent, Math.min(7, X - 2), Math.min(7, X - 2) * 0.215, { font: 'Bebas Neue' });
    big.position.set(0, H - 1.0, -Z / 2 + 0.05); S.add(big);
    // Mostrador junto a la entrada con el logo
    const counter = new THREE.Mesh(this.geo(new THREE.BoxGeometry(2.4, 1.05, 0.7)), this.mat({ color: shade(th.shelf, 10) }));
    counter.position.set(X / 2 - 1.7, 0.52, Z / 2 - 1.2); S.add(counter);
    const ctop = new THREE.Mesh(this.geo(new THREE.BoxGeometry(2.5, 0.05, 0.8)), this.mat({ color: th.accent })); ctop.position.set(X / 2 - 1.7, 1.07, Z / 2 - 1.2); S.add(ctop);
    // Decoración temática (al fondo, delante de la pared)
    const ctx = { scene: S, theme: th, L: Z - 4, endZ: -Z / 2, startZ: Z / 2, W: X / 2, H, low: this.low, anims: this.anims, disposables: this.disp, items: [], loadTexture: () => {}, mat: (o) => this.mat(o, 'std'), geo: (g) => this.geo(g), tex: (c, r) => this.tex(c, r), neonSign: (t, col, f, sc = 1) => this.signMesh(t, '', col, 3.6 * sc, 0.8 * sc) };
    try { buildProps(ctx, (th.props || []).filter((p) => !['standees', 'screens', 'neon', 'columns', 'birch', 'plants', 'cactus'].includes(p))); } catch (e) { console.warn(e); }
    if (th.fx && th.fx !== 'none' && th.fx !== 'rain') buildFx(ctx, th.fx);

    // Marcador del suelo (hacia dónde caminarás)
    this.marker = new THREE.Mesh(this.geo(new THREE.RingGeometry(0.22, 0.3, 32)), this.mat({ color: '#ffffff', transparent: true, opacity: 0.55, depthWrite: false }, 'basic'));
    this.marker.rotation.x = -Math.PI / 2; this.marker.position.y = 0.01; this.marker.visible = false; S.add(this.marker);
    // Resaltado de carátula
    // Al pasar el ratón: solo un marco fino alrededor de la caja (no tapa la carátula)
    const fr = new THREE.Shape(); const ow = CW / 2 + 0.018, oh = CH / 2 + 0.018, iw = CW / 2 + 0.004, ih = CH / 2 + 0.004;
    fr.moveTo(-ow, -oh); fr.lineTo(ow, -oh); fr.lineTo(ow, oh); fr.lineTo(-ow, oh); fr.lineTo(-ow, -oh);
    const hole = new THREE.Path(); hole.moveTo(-iw, -ih); hole.lineTo(-iw, ih); hole.lineTo(iw, ih); hole.lineTo(iw, -ih); hole.lineTo(-iw, -ih); fr.holes.push(hole);
    this.hl = new THREE.Mesh(this.geo(new THREE.ShapeGeometry(fr)), this.mat({ color: '#ffffff', transparent: true, opacity: 0.0, toneMapped: false, depthWrite: false }, 'basic'));
    S.add(this.hl);

    // Cámara: en la entrada mirando a los pasillos
    // Puntos en el suelo (como en un videoclub virtual): tocas uno, vas ahí y miras 360°
    this.buildSpots(zFront, zBack, Z);
    // Empezar en el pasillo que tiene más estanterías llenas (y, si empatan, el más centrado)
    const per = this.aisles.map(() => 0);
    for (let i = 0; i < this.unitObjs.length; i++) { const sl = slots[i]; const a = sl.gondola == null ? (sl.x < 0 ? 0 : g) : (sl.ry < 0 ? sl.gondola : sl.gondola + 1); per[a]++; }
    const best = Math.max(...per);
    const ax = this.aisles.filter((_, i) => per[i] === best).reduce((b2, a) => (Math.abs(a) < Math.abs(b2) ? a : b2), this.aisles[per.indexOf(best)]);
    this.cam.x = this.cam.tx = ax; this.cam.z = this.cam.tz = Z / 2 - 1.0; this.cam.yaw = this.cam.tyaw = 0;
    // Sala pequeña (estanterías solo en las paredes): ir directo a la primera para no mirar una pared vacía
    if (g === 0 && this.unitObjs.length) setTimeout(() => { if (!this.dead && !this.restored && this.unitObjs?.[0]) this.walkToUnit(this.unitObjs[0]); }, 1200);
  }

  // ——— Vestíbulo: rotonda con una puerta por sala alrededor del visitante ———
  buildLobby() {
    const th = this.theme, S = this.scene; const n = this.units.length;
    const R = Math.max(6.2, (n * 2.9) / (Math.PI * 2)); const H = (this.H = 4.6); this.R = R;
    this.bounds = { x0: -R, x1: R, z0: -R, z1: R };
    S.add(new THREE.HemisphereLight('#ffffff', '#30285a', 2.2));
    const floor = new THREE.Mesh(this.geo(new THREE.CircleGeometry(R + 0.5, 64)), this.mat({ map: this.tex(paint(th.floor.p, th.floor.c), R / 1.5, R / 1.5), roughness: 0.55 }, 'std'));
    floor.rotation.x = -Math.PI / 2; floor.name = 'floor'; S.add(floor); this.floor = floor;
    const rug = new THREE.Mesh(this.geo(new THREE.CircleGeometry(2.2, 48)), this.mat({ color: '#e11d48' })); rug.rotation.x = -Math.PI / 2; rug.position.y = 0.01; S.add(rug);
    const rug2 = new THREE.Mesh(this.geo(new THREE.RingGeometry(2.2, 2.35, 48)), this.mat({ color: '#ffcc00' })); rug2.rotation.x = -Math.PI / 2; rug2.position.y = 0.012; S.add(rug2);
    const wall = new THREE.Mesh(this.geo(new THREE.CylinderGeometry(R + 0.5, R + 0.5, H, 64, 1, true)), this.mat({ map: this.tex(paint(th.wall.p, th.wall.c), 14, 2), side: THREE.BackSide }));
    wall.position.y = H / 2; S.add(wall);
    const ceil = new THREE.Mesh(this.geo(new THREE.CircleGeometry(R + 0.5, 64)), this.mat({ color: '#15132b' }, 'basic')); ceil.rotation.x = Math.PI / 2; ceil.position.y = H; S.add(ceil);
    [[2.6, '#ff3b6b'], [4.2, '#22d3ee']].forEach(([r, c]) => { const ring = new THREE.Mesh(this.geo(new THREE.TorusGeometry(r, 0.05, 8, 96)), this.mat({ color: c, toneMapped: false }, 'basic')); ring.rotation.x = Math.PI / 2; ring.position.y = H - 0.05; S.add(ring); });
    const frameM = this.mat({ color: '#1a1a22' }); const trimM = this.mat({ color: '#ffcc00' });
    this.unitObjs = [];
    this.units.forEach((u, i) => {
      const a = (i / n) * Math.PI * 2; const g = new THREE.Group();
      g.position.set(Math.sin(a) * R, 0, -Math.cos(a) * R); g.rotation.y = -a; S.add(g);
      const col = u.color || th.accent;
      [[-1.05, 1.5, 0.14, 3.0], [1.05, 1.5, 0.14, 3.0]].forEach(([x, y, w, h]) => { const m = new THREE.Mesh(this.geo(new THREE.BoxGeometry(w, h, 0.3)), frameM); m.position.set(x, y, 0.15); g.add(m); });
      const lint = new THREE.Mesh(this.geo(new THREE.BoxGeometry(2.24, 0.14, 0.3)), frameM); lint.position.set(0, 3.0, 0.15); g.add(lint);
      const sill = new THREE.Mesh(this.geo(new THREE.BoxGeometry(2.24, 0.04, 0.32)), trimM); sill.position.set(0, 0.02, 0.15); g.add(sill);
      const glowC = document.createElement('canvas'); glowC.width = 64; glowC.height = 128; const gx = glowC.getContext('2d'); const gr = gx.createLinearGradient(0, 0, 0, 128); gr.addColorStop(0, shade(col, -20)); gr.addColorStop(1, shade(col, -120)); gx.fillStyle = gr; gx.fillRect(0, 0, 64, 128);
      const inner = new THREE.Mesh(this.geo(new THREE.PlaneGeometry(1.96, 2.92)), this.mat({ map: this.tex(glowC), toneMapped: false }, 'basic')); inner.position.set(0, 1.47, 0.02); inner.userData = { unit: i, door: true }; g.add(inner);
      const show = new THREE.Mesh(this.geo(new THREE.PlaneGeometry(1.7, 1.7 * 0.95)), this.mat({ transparent: true, opacity: 0, toneMapped: false }, 'basic')); show.position.set(0, 1.5, 0.04); show.userData = { unit: i, door: true }; g.add(show);
      const sign = this.signMesh(u.title, u.subtitle, col, 2.4, 0.52); sign.position.set(0, 3.5, 0.2); sign.userData = { unit: i, door: true }; g.add(sign);
      this.unitObjs.push({ i, unit: u, grp: g, face: inner, show, sign, nrm: new THREE.Vector3(-Math.sin(a), 0, Math.cos(a)), pos: g.position.clone(), yaw: -a });
      if (u.posters?.length) this.collage(u.posters, show); else if (u.image) this.imagePanel(u, show);
    });
    this.faces = this.unitObjs.flatMap((u) => [u.face, u.show]); this.signs = this.unitObjs.map((u) => u.sign);
    this.marker = new THREE.Mesh(this.geo(new THREE.RingGeometry(0.22, 0.3, 32)), this.mat({ color: '#fff', transparent: true, opacity: 0 }, 'basic')); this.marker.visible = false; S.add(this.marker);
    this.hl = new THREE.Mesh(this.geo(new THREE.PlaneGeometry(0.1, 0.1)), this.mat({ transparent: true, opacity: 0 }, 'basic')); S.add(this.hl);
    this.cam.x = this.cam.tx = 0; this.cam.z = this.cam.tz = 0; this.cam.yaw = this.cam.tyaw = 0; this.cam.pitch = this.cam.tpitch = 0.06;
    this.intro = { t: 0, from: new THREE.Vector3(0, 9, 3) };
  }
  imagePanel(u, mesh) {
    const c = document.createElement('canvas'); c.width = 480; c.height = 456; const x = c.getContext('2d');
    const t = this.tex(c); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; mesh.material = this.mat({ map: t, transparent: true, toneMapped: false }, 'basic');
    const im = new Image(); im.crossOrigin = 'anonymous';
    im.onload = () => { x.save(); x.beginPath(); x.roundRect(70, 30, 340, 340, 44); x.clip(); x.drawImage(im, 70, 30, 340, 340); x.restore(); t.needsUpdate = true; };
    im.src = u.image;
  }
  /** Gira la cámara hacia la puerta i (vestíbulo) */
  faceDoor(i) { const n = this.units.length; const uo = this.unitObjs[((i % n) + n) % n]; if (uo) this.cam.tyaw = nearAngle(this.cam.tyaw, uo.yaw); }
  doorInFront() { const n = this.units.length; let a = (-this.cam.tyaw) % (Math.PI * 2); if (a < 0) a += Math.PI * 2; return Math.round((a / (Math.PI * 2)) * n) % n; }
  enterDoor(i) {
    const uo = this.unitObjs[i]; if (!uo || this.entering) return; this.faceDoor(i);
    const p = uo.pos.clone().multiplyScalar(0.7); this.entering = true;
    setTimeout(() => { this.path = [{ x: p.x, z: p.z }]; this.pathYaw = uo.yaw; this.onArrive = () => { this.entering = false; this.o.onDoor?.(uo.unit); }; }, 250);
  }

  collage(posters, mesh) {
    const c = document.createElement('canvas'); c.width = 480; c.height = 456; const x = c.getContext('2d'); x.fillStyle = 'rgba(0,0,0,0)'; x.fillRect(0, 0, 480, 456);
    const t = this.tex(c); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; mesh.material = this.mat({ map: t, transparent: true, toneMapped: false }, 'basic');
    posters.slice(0, 6).forEach((src, i) => {
      const im = new Image(); im.crossOrigin = 'anonymous';
      im.onload = () => { const col = i % 3, row = Math.floor(i / 3); const w = 146, h = 214; const px = 12 + col * 156, py = 10 + row * 224; x.fillStyle = '#000'; x.fillRect(px - 3, py - 3, w + 6, h + 6); x.drawImage(im, px, py, w, h); t.needsUpdate = true; };
      im.src = src;
    });
  }

  // ——— Atlas de carátulas por módulo (carga perezosa) ———
  ensureUnit(uo) {
    if (uo.state !== 'idle') return;
    uo.state = 'loading';
    Promise.resolve(uo.unit.items || this.o.loadUnit?.(uo.unit)).then((items) => {
      if (this.dead) return;
      const all = (items || []).filter((x) => x.poster);
      // en cada estantería, las películas arriba y las series abajo (cada una en sus baldas)
      const tvLast = (l) => [...l.filter((x) => x.type !== 'tv'), ...l.filter((x) => x.type === 'tv')];
      uo.items = tvLast(all.slice(0, COLS * ROWS)); uo.spare = all.slice(COLS * ROWS);
      uo.unit.count = (items || []).filter((x) => x.poster).length;
      this.o.onUnitLoaded?.(uo.i, uo.items);
      this.buildAtlas(uo); uo.state = 'ready';
    }).catch(() => { uo.state = 'error'; });
  }
  buildAtlas(uo) {
    const { w, h } = this.cell; const c = document.createElement('canvas'); c.width = COLS * w; c.height = ROWS * h;
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.generateMipmaps = true;
    const m = new THREE.MeshBasicMaterial({ map: t, transparent: true, alphaTest: 0.05, side: THREE.DoubleSide });
    uo.atlas = { c, x: c.getContext('2d'), t, m }; uo.face.material = m; uo.dirty = 0;
    // carátula provisional al instante (título y año): nunca queda un hueco vacío en la balda
    uo.items.forEach((it, k) => { this.drawCover(uo, k, null); this.queue.push({ uo, it, k }); });
    this.buildBodies(uo);
  }
  // Cuerpo de cada estuche (1,4 cm de grosor, como un DVD real): la carátula ya no es una lámina plana
  buildBodies(uo) {
    if (uo.bodies || !uo.items?.length) return;
    const { w, h, cw, ch } = this.cell; const D = 0.016;
    if (!this.bodyGeo) { const bg = new RoundedBoxGeometry(COLP * cw / w * 0.95, CH * ch / h * 0.965, D, 2, 0.006); bg.translate(0, 0, -D / 2 - 0.0012); this.bodyGeo = this.geo(bg); this.bodyMat = this.mat({ color: '#ffffff' }); }
    const im = new THREE.InstancedMesh(this.bodyGeo, this.bodyMat, COLS * ROWS); im.count = uo.items.length; im.raycast = () => {};
    uo.bodies = im; uo.grp.add(im); uo.items.forEach((it, k) => this.setBody(uo, k));
  }
  setBody(uo, k, hide = false) {
    const im = uo.bodies; if (!im) return; const o = this._bo || (this._bo = new THREE.Object3D());
    const col = k % COLS, row = Math.floor(k / COLS);
    o.position.set(-COLS * COLP / 2 + (col + 0.5) * COLP, ROW_Y0 + (ROWS - 1 - row) * ROWP + 0.012, 0.11); o.rotation.set(-TILT, 0, 0); o.scale.setScalar(hide ? 0.0001 : 1); o.updateMatrix();
    im.setMatrixAt(k, o.matrix); im.setColorAt(k, (this._bc || (this._bc = new THREE.Color())).set(this.caseKind(uo.items[k]) === '#0b0b0d' ? '#18181c' : this.caseKind(uo.items[k])));
    im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true;
  }
  drawCover(uo, k, img) {
    // Estuches de verdad: películas en caja de DVD negra; series en caja azul tipo Blu-ray; capítulos en morado
    const A = uo.atlas; if (!A) return; const { w, h, cw, ch } = this.cell;
    const col = k % COLS, row = Math.floor(k / COLS); const px = col * w + (w - cw) / 2, py = row * h + (h - ch) / 2;
    if (this.picked && this.picked.uo === uo && this.picked.k === k) return; // está en la mano
    A.x.clearRect(col * w, row * h, w, h);
    this.paintCase(A.x, px, py, cw, ch, uo.items[k], img, true);
    uo.dirty++;
  }
  paintCase(x, px, py, cw, ch, it, img, sticker) {
    const kind = it?.type === 'tv' ? (it.tag === 'episode' ? 'ep' : 'serie') : 'peli';
    const C = { peli: { box: '#0b0b0d', edge: '#2a2a30', band: '#0b0b0d', txt: '#f5f5f5', lab: 'PELÍCULA', logo: 'DVD' },
      serie: { box: '#0d4fa8', edge: '#3d8bff', band: '#0a63d6', txt: '#ffffff', lab: 'SERIE', logo: 'BLU-RAY' },
      ep: { box: '#4c1d95', edge: '#8b5cf6', band: '#6d28d9', txt: '#ffffff', lab: 'CAPÍTULO', logo: 'TV' } }[kind];
    const r = Math.max(4, cw * 0.05), sp = Math.round(cw * 0.07), bh = Math.round(ch * (kind === 'peli' ? 0.085 : 0.1));
    x.save();
    x.fillStyle = C.box; x.beginPath(); x.roundRect(px - 2, py - 2, cw + 4, ch + 4, r); x.fill();             // caja de plástico
    // lomo con nervios (el lado de la bisagra)
    x.fillStyle = C.edge; x.fillRect(px - 2, py + r, sp * 0.35, ch - r * 2);
    x.fillStyle = 'rgba(0,0,0,.35)'; for (let y = py + r + 4; y < py + ch - r; y += 7) x.fillRect(px + sp * 0.4, y, sp * 0.45, 2);
    // carátula bajo la funda transparente
    const ax = px + sp, ay = py + bh + 1, aw = cw - sp - 5, ah = ch - bh - 6; // el borde de plástico se ve alrededor
    if (!img) {
      // sin portada (todavía cargando o rota): carátula diseñada con el título, como una edición sencilla
      const hue = hashN(it?.title || it?.id || '') % 360;
      const g0 = x.createLinearGradient(ax, ay, ax, ay + ah); g0.addColorStop(0, `hsl(${hue} 45% 32%)`); g0.addColorStop(1, `hsl(${(hue + 40) % 360} 50% 12%)`);
      x.fillStyle = g0; x.fillRect(ax, ay, aw, ah);
      x.strokeStyle = 'rgba(255,255,255,.35)'; x.lineWidth = 1; x.strokeRect(ax + 4.5, ay + 4.5, aw - 9, ah - 9);
      x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'alphabetic';
      const T = String(it?.title || '').toUpperCase(); let fs = Math.round(aw * 0.17);
      x.font = `${fs}px "Bebas Neue", Impact, sans-serif`;
      const words = T.split(/\s+/); const lines = []; let cur = '';
      for (const w0 of words) { const t2 = cur ? cur + ' ' + w0 : w0; if (x.measureText(t2).width > aw - 14 && cur) { lines.push(cur); cur = w0; } else cur = t2; }
      if (cur) lines.push(cur); const L = lines.slice(0, 4);
      const y0 = ay + ah * 0.42 - (L.length - 1) * fs * 0.5; L.forEach((l, i) => x.fillText(l, ax + aw / 2, y0 + i * fs, aw - 12));
      if (it?.year) { x.font = `600 ${Math.round(fs * 0.55)}px Inter, sans-serif`; x.fillStyle = 'rgba(255,255,255,.75)'; x.fillText(String(it.year), ax + aw / 2, ay + ah - 12); }
    } else {
      const ir = img.width / img.height, tr = aw / ah;
      if (Math.abs(ir / tr - 1) < 0.09) {
        // cartel con la forma del estuche: lo llena entero (apenas se recorta un borde)
        let sx = 0, sy = 0, sw = img.width, sh = img.height;
        if (ir > tr) { sw = img.height * tr; sx = (img.width - sw) / 2; } else { sh = img.width / tr; sy = (img.height - sh) / 2; }
        x.drawImage(img, sx, sy, sw, sh, ax, ay, aw, ah);
      } else {
        // imagen con otra forma: entera, sin cortar, sobre un fondo hecho con la misma imagen
        x.save(); x.beginPath(); x.rect(ax, ay, aw, ah); x.clip();
        x.filter = 'blur(8px) brightness(.55)'; x.drawImage(img, ax - 10, ay - 10, aw + 20, ah + 20); x.filter = 'none';
        x.fillStyle = 'rgba(0,0,0,.25)'; x.fillRect(ax, ay, aw, ah);
        const k = Math.min(aw / img.width, ah / img.height), dw = img.width * k, dh = img.height * k;
        x.drawImage(img, ax + (aw - dw) / 2, ay + (ah - dh) / 2, dw, dh);
        x.restore();
      }
    }
    // franja superior con el formato, como en los estuches reales
    x.fillStyle = C.band; x.beginPath(); x.roundRect(px + sp, py + 1, cw - sp - 5, bh - 1, [r * 0.6, r * 0.6, 0, 0]); x.fill();
    x.fillStyle = C.txt; x.textBaseline = 'middle';
    x.font = `900 ${Math.round(bh * 0.56)}px Inter, sans-serif`; x.textAlign = 'left'; x.fillText(C.lab, px + sp + 5, py + bh / 2 + 1);
    x.font = `italic 900 ${Math.round(bh * 0.5)}px Inter, sans-serif`; x.textAlign = 'right'; x.globalAlpha = 0.85; x.fillText(C.logo, px + cw - 7, py + bh / 2 + 1); x.globalAlpha = 1;
    // brillo de la funda de plástico
    const g = x.createLinearGradient(px, py, px + cw, py + ch); g.addColorStop(0, 'rgba(255,255,255,.24)'); g.addColorStop(0.32, 'rgba(255,255,255,0)'); g.addColorStop(0.75, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(255,255,255,.08)');
    x.fillStyle = g; x.beginPath(); x.roundRect(px - 2, py - 2, cw + 4, ch + 4, r); x.fill();
    x.strokeStyle = 'rgba(255,255,255,.16)'; x.lineWidth = 1.5; x.stroke();
    // etiquetas en el estuche, antes de abrirlo: si se ve aquí mismo, si está en español o con subtítulos
    if (sticker && it) {
      const tags = [];
      if (this.canPlay(it)) tags.push(['▶ VER YA', '#22c55e', '#06210f']);
      if (it.es === true || it.es === 'audio' || it.lang === 'es' || it.dub) tags.push(['ESPAÑOL', '#ffcc00', '#241a00']);
      else if (it.es === 'sub' || it.subs || it.esSub) tags.push(['SUB ES', '#38bdf8', '#04202e']);
      const fh = Math.max(12, Math.round(ch * 0.075)); let ty = py + ch - 6 - fh;
      x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `900 ${Math.round(fh * 0.62)}px Inter, sans-serif`;
      for (const [t, bg, fg] of tags) {
        const tw = Math.min(cw - sp - 10, x.measureText(t).width + fh * 0.9);
        const tx = px + sp + (cw - sp - 5) / 2 - tw / 2;
        x.fillStyle = 'rgba(0,0,0,.45)'; x.beginPath(); x.roundRect(tx - 1, ty + 1, tw + 2, fh, fh / 2); x.fill();
        x.fillStyle = bg; x.beginPath(); x.roundRect(tx, ty, tw, fh, fh / 2); x.fill();
        x.fillStyle = fg; x.fillText(t, tx + tw / 2, ty + fh / 2 + 1, tw - 4);
        ty -= fh + 4;
      }
    }
    x.restore();
  }
  canPlay(it) { return !!(it.free || it.watch || it.yt || it.iaId || it.src === 'ia' || this.playable?.has(it.id)); }
  caseKind(it) { return it?.type === 'tv' ? (it.tag === 'episode' ? '#4c1d95' : '#0d4fa8') : '#0b0b0d'; }
  pump() {
    // prioriza los más cercanos a la cámara
    if (!this.queue.length || this.loading >= 8) return;
    const cx = this.cam.x, cz = this.cam.z;
    this.queue.sort((a, b) => (Math.hypot(a.uo.pos.x - cx, a.uo.pos.z - cz) - Math.hypot(b.uo.pos.x - cx, b.uo.pos.z - cz)));
    while (this.loading < 8 && this.queue.length) {
      const job = this.queue.shift(); if (!job.uo.atlas) continue;
      this.loading++;
      const im = new Image(); im.crossOrigin = 'anonymous'; im.decoding = 'async';
      const done = (ok) => {
        this.loading--; if (this.dead || !job.uo.atlas) return;
        if (ok) {
          this.drawCover(job.uo, job.k, im);
          // imagen apaisada o cuadrada (fotograma, cartel británico, logo…): se busca el cartel vertical original
          if (!job.better && im.width / im.height > 0.82 && this.o.betterPoster) {
            const it = job.it, uo = job.uo, k = job.k;
            this.o.betterPoster(it).then((u) => { if (!u || this.dead || !uo.atlas || uo.items[k] !== it) return; it.poster = u; it.posterBig = u.replace('/w342/', '/w500/'); this.queue.push({ uo, it, k, better: true, src: u }); });
          }
          return;
        }
        // portada rota: primero otra dirección de la misma carátula (miniatura del Archive, cartel más chico)
        const alt = altPoster(job.it, job.tried); if (alt) { job.tried = (job.tried || 0) + 1; job.src = alt; this.queue.unshift(job); return; }
        // después, el cartel original desde Wikipedia / TMDB
        if (!job.better && this.o.betterPoster) {
          const it = job.it, uo = job.uo, k = job.k; job.better = true;
          this.o.betterPoster(it).then((u) => { if (this.dead || !uo.atlas || uo.items[k] !== it) return; if (u && u !== it.poster) { it.poster = u; this.queue.unshift({ uo, it, k, better: true, src: u }); } else this.replaceCase(job); }).catch(() => this.replaceCase(job));
          return;
        }
        this.replaceCase(job);
      };
      im.onload = () => done(true); im.onerror = () => done(false);
      im.src = job.src || job.it.poster;
    }
  }
  // portada imposible: se cambia por otra obra de reserva (y si no hay, queda la carátula con el título)
  replaceCase(job) {
    {
      {
        const inUse = new Set(job.uo.items.map((x) => x.id));
        let rep; const pools = [job.uo.spare, this.o.spare]; for (const pl of pools) { while (pl?.length && !rep) { const c = pl.shift(); if (!inUse.has(c.id) && !this.usedSpare?.has(c.id)) rep = c; } if (rep) break; }
        if (rep) { (this.usedSpare ||= new Set()).add(rep.id); job.uo.items[job.k] = rep; this.setBody(job.uo, job.k); this.queue.push({ uo: job.uo, it: rep, k: job.k }); }
      }
    }
  }
  dropUnit(uo) {
    if (!uo.atlas) return; uo.atlas.t.dispose(); uo.atlas.m.dispose(); uo.atlas = null; uo.face.material = this.emptyMat; uo.state = uo.items ? 'cached' : 'idle';
    this.queue = this.queue.filter((q) => q.uo !== uo);
  }
  updateLazy() {
    if (this.mode === 'lobby') return;
    const cx = this.cam.x, cz = this.cam.z;
    for (const uo of this.unitObjs) {
      const d = Math.hypot(uo.pos.x - cx, uo.pos.z - cz);
      if (d < (this.low ? 11 : 15)) { if (uo.state === 'idle') this.ensureUnit(uo); else if (uo.state === 'cached') { this.buildAtlas(uo); uo.state = 'ready'; } }
      else if (d > (this.low ? 16 : 24) && uo.atlas) this.dropUnit(uo);
    }
  }

  // ——— Interacción ———
  bind() {
    const el = this.renderer.domElement; this.ray = new THREE.Raycaster(); this.ptr = new THREE.Vector2();
    let down = null, last = null; const touches = new Map();
    this.h = {
      down: (e) => { touches.set(e.pointerId, e); down = { x: e.clientX, y: e.clientY, t: performance.now() }; last = { x: e.clientX, y: e.clientY }; el.setPointerCapture?.(e.pointerId); this.o.onInteract?.(); },
      move: (e) => {
        if (down && last && !this.picked) {
          const dx = e.clientX - last.x, dy = e.clientY - last.y; last = { x: e.clientX, y: e.clientY };
          const s = e.pointerType === 'touch' ? 0.006 : 0.0042;
          this.cam.tyaw += dx * s; if (this.mode !== 'lobby') this.cam.tpitch = clamp(this.cam.tpitch + dy * s * 0.8, -0.7, 0.5);
          if (Math.hypot(e.clientX - down.x, e.clientY - down.y) > 8) { this.path = []; this.marker.visible = false; }
        } else if (e.pointerType === 'mouse') this.hover(e);
      },
      up: (e) => { touches.delete(e.pointerId); if (down && Math.hypot(e.clientX - down.x, e.clientY - down.y) < 8 && performance.now() - down.t < 600) this.click(e); else if (down && this.mode === 'lobby') this.faceDoor(this.doorInFront()); down = null; last = null; },
      wheel: (e) => { e.preventDefault(); if (this.picked) return; if (this.mode === 'lobby') { clearTimeout(this._snap); this.cam.tyaw += e.deltaY * 0.002; this._snap = setTimeout(() => this.faceDoor(this.doorInFront()), 250); return; } this.step(-e.deltaY * 0.004); },
      key: (e) => {
        if (this.picked || /input|textarea|select/i.test(document.activeElement?.tagName)) return;
        const k = e.key.toLowerCase();
        if (this.mode === 'lobby') { if (k === 'arrowleft' || k === 'a') this.faceDoor(this.doorInFront() - 1); else if (k === 'arrowright' || k === 'd') this.faceDoor(this.doorInFront() + 1); else if (k === 'enter' || k === 'arrowup' || k === 'w') this.enterDoor(this.doorInFront()); else return; e.preventDefault(); return; }
        if (k === 'w' || k === 'arrowup') this.step(0.6); else if (k === 's' || k === 'arrowdown') this.step(-0.6);
        else if (k === 'a') this.strafe(-0.5); else if (k === 'd') this.strafe(0.5);
        else if (k === 'arrowleft') this.cam.tyaw += 0.3; else if (k === 'arrowright') this.cam.tyaw -= 0.3; else return;
        e.preventDefault();
      },
      vis: () => { if (!document.hidden) this.clock.getDelta(); },
    };
    el.addEventListener('pointerdown', this.h.down); el.addEventListener('pointermove', this.h.move);
    el.addEventListener('pointerup', this.h.up); el.addEventListener('pointercancel', this.h.up);
    el.addEventListener('wheel', this.h.wheel, { passive: false }); addEventListener('keydown', this.h.key);
    document.addEventListener('visibilitychange', this.h.vis);
    this.ro = new ResizeObserver(() => this.resize()); this.ro.observe(this.c);
  }
  setRay(e) { const r = this.renderer.domElement.getBoundingClientRect(); this.ptr.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); this.ray.setFromCamera(this.ptr, this.camera); }
  hit(e) {
    this.setRay(e);
    const objs = [...this.faces, ...this.signs, this.floor]; if (this.frames) objs.push(this.frames); if (this.spots) objs.push(this.spots);
    return this.ray.intersectObjects(objs, false)[0] || null;
  }
  coverAt(h) {
    // índice de carátula a partir de la UV del atlas
    if (!h?.uv || h.object.userData.unit == null) return null;
    const uo = this.unitObjs[h.object.userData.unit]; if (!uo?.items) return null;
    const col = Math.floor(h.uv.x * COLS), row = Math.floor((1 - h.uv.y) * ROWS);
    const lx = (h.uv.x * COLS) % 1; if (lx < 0.06 || lx > 0.94) return null;
    const k = row * COLS + col; const it = uo.items[k]; return it ? { uo, k, it } : null;
  }
  coverWorld(uo, k) {
    const col = k % COLS, row = Math.floor(k / COLS);
    const local = new THREE.Vector3(-COLS * COLP / 2 + COLP * (col + 0.5), ROW_Y0 + (ROWS - 1 - row) * ROWP + 0.012, 0.115);
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(-TILT, 0, 0)).premultiply(uo.grp.quaternion);
    return { p: local.applyMatrix4(uo.grp.matrixWorld), q };
  }
  hover(e) {
    const now = performance.now(); if (now - (this._ht || 0) < 45) return; this._ht = now;
    const h = this.hit(e); let label = null; this.marker.visible = false;
    const cv = h && this.mode === 'store' ? this.coverAt(h) : null;
    if (cv) {
      const { p, q } = this.coverWorld(cv.uo, cv.k); this.hl.position.copy(p).add(cv.uo.nrm.clone().multiplyScalar(0.003)); this.hl.quaternion.copy(q); this.hl.material.opacity = 0.95; label = cv.it;
    } else this.hl.material.opacity = 0;
    if (h?.object === this.floor) { this.marker.position.set(h.point.x, 0.01, h.point.z); this.marker.visible = true; }
    const unit = h && h.object.userData.unit != null ? this.unitObjs[h.object.userData.unit] : null;
    this.renderer.domElement.style.cursor = cv || unit || h?.object === this.spots ? 'pointer' : h?.object === this.floor ? 'crosshair' : 'grab';
    this.o.onHover?.(label, unit && !cv ? unit.unit : null);
  }
  click(e) {
    if (this.picked) {
      if (this.picked.back) return;
      // tocar la caja que tienes en la mano no hace nada; tocar otra cinta la cambia; tocar fuera la devuelve
      this.setRay(e);
      if (this.ray.intersectObject(this.picked.g, true).length) return;
      const h = this.hit(e); const cv = h && this.mode === 'store' ? this.coverAt(h) : null;
      if (cv && h.distance < 3.6 && !(cv.uo === this.picked.uo && cv.k === this.picked.k)) { this.dropPicked(); this.pick(cv.uo, cv.k); return; }
      this.unpick(); this.o.onUnpick?.(); return;
    }
    const h = this.hit(e); if (!h) return;
    const ud = h.object.userData;
    if (this.mode === 'lobby') {
      if (ud.unit != null) this.enterDoor(ud.unit);
      return;
    }
    const cv = this.coverAt(h);
    if (cv) {
      const dist = h.distance;
      if (dist < 3.4) this.pick(cv.uo, cv.k); else this.walkToUnit(cv.uo, 1.75);
      return;
    }
    if (ud.unit != null) { this.walkToUnit(this.unitObjs[ud.unit], 1.85); return; }
    if (h.object === this.frames) { const uo = this.unitObjs[h.instanceId]; if (uo) this.walkToUnit(uo, 1.85); return; }
    if (h.object === this.spots) { this.goSpot(h.instanceId); return; }
    if (h.object === this.floor) { const i = this.nearSpot(h.point.x, h.point.z); if (i >= 0) this.goSpot(i); else this.walkTo(h.point.x, h.point.z); }
  }

  buildSpots(zFront, zBack, Z) {
    // un círculo justo enfrente y al centro de cada estantería: al pisarlo quedás mirándola de frente
    const pts = [];
    const hf = 2 * Math.atan(Math.tan((this.camera.fov * Math.PI) / 360) * this.camera.aspect);
    const dist = clamp(1.3 / Math.tan(hf / 2), 1.55, 2.25);
    for (const uo of this.unitObjs || []) {
      const p = uo.pos.clone().add(uo.nrm.clone().multiplyScalar(dist));
      const [x2, z2] = this.clampPt(p.x, p.z);
      if (!this.blocked(x2, z2) && !pts.some((q) => Math.hypot(q.x - x2, q.z - z2) < 0.9)) pts.push({ x: x2, z: z2, uo });
    }
    { const [x2, z2] = this.clampPt(this.aisles?.[0] ?? 0, Z / 2 - 1.0); if (!pts.some((q) => Math.hypot(q.x - x2, q.z - z2) < 1.2)) pts.push({ x: x2, z: z2 }); }
    if (!pts.length) return;
    this.spotPts = pts;
    const ring = this.geo(new THREE.RingGeometry(0.26, 0.36, 40)); ring.rotateX(-Math.PI / 2);
    const disc = this.geo(new THREE.CircleGeometry(0.26, 40)); disc.rotateX(-Math.PI / 2);
    const col = this.theme.accent || '#ffcc00';
    this.spotRing = new THREE.InstancedMesh(ring, this.mat({ color: '#ffffff', transparent: true, opacity: 0.85, depthWrite: false, toneMapped: false }, 'basic'), pts.length);
    this.spots = new THREE.InstancedMesh(disc, this.mat({ color: col, transparent: true, opacity: 0.28, depthWrite: false, toneMapped: false }, 'basic'), pts.length);
    const d = new THREE.Object3D();
    pts.forEach((p, i) => { d.position.set(p.x, 0.02, p.z); d.updateMatrix(); this.spots.setMatrixAt(i, d.matrix); this.spotRing.setMatrixAt(i, d.matrix); });
    this.spots.name = 'spots'; this.scene.add(this.spots); this.scene.add(this.spotRing);
    let hidden = -2;
    this.anims.push((t) => {
      this.spotRing.material.opacity = 0.55 + Math.sin(t * 3) * 0.3; this.spots.material.opacity = 0.2 + Math.sin(t * 3) * 0.08;
      // el punto donde estás parado no se dibuja
      const here = this.nearSpot(this.cam.x, this.cam.z, 0.8);
      if (here !== hidden) {
        hidden = here;
        pts.forEach((p, i) => { d.position.set(p.x, 0.02, p.z); d.scale.setScalar(i === here ? 0.0001 : 1); d.updateMatrix(); this.spots.setMatrixAt(i, d.matrix); this.spotRing.setMatrixAt(i, d.matrix); });
        this.spots.instanceMatrix.needsUpdate = true; this.spotRing.instanceMatrix.needsUpdate = true;
      }
    });
  }
  goSpot(i) {
    const p = this.spotPts?.[i]; if (!p) return;
    if (p.uo) { this.walkToUnit(p.uo); return; }
    this.fitUo = null; this.cam.tfov = this.baseFov;
    this.path = [{ x: p.x, z: p.z }]; this.pathYaw = null; this.glide = true; this.onArrive = null;
    this.marker.position.set(p.x, 0.01, p.z); this.marker.visible = true;
  }
  nearSpot(x, z, max = 1.4) {
    let best = -1, bd = max; (this.spotPts || []).forEach((p, i) => { const d = Math.hypot(p.x - x, p.z - z); if (d < bd) { bd = d; best = i; } }); return best;
  }
  blocked(x, z) { return (this.gondolas || []).some((r) => x > r.x0 && x < r.x1 && z > r.z0 && z < r.z1); }
  clampPt(x, z) { return [clamp(x, this.bounds.x0, this.bounds.x1), clamp(z, this.bounds.z0, this.bounds.z1)]; }
  walkTo(x, z, yaw = null, onArrive) {
    this.glide = false; this.fitUo = null; if (this.cam) this.cam.tfov = this.baseFov;
    [x, z] = this.clampPt(x, z);
    if (this.blocked(x, z)) { const r = this.gondolas.find((g) => x > g.x0 && x < g.x1 && z > g.z0 && z < g.z1); x = x - r.x0 < r.x1 - x ? r.x0 : r.x1; }
    const pts = [];
    // Si hay una góndola en medio, rodear por el pasillo delantero o trasero
    const crosses = (this.gondolas || []).some((r) => segRect(this.cam.x, this.cam.z, x, z, r));
    if (crosses) {
      const zf = this.zFront + 1.3, zb = this.zBack - 1.3;
      const useFront = Math.abs(this.cam.z - zf) + Math.abs(z - zf) <= Math.abs(this.cam.z - zb) + Math.abs(z - zb);
      const za = clamp(useFront ? zf : zb, this.bounds.z0, this.bounds.z1);
      pts.push([this.cam.x, za], [x, za]);
    }
    pts.push([x, z]);
    this.path = pts.map(([px, pz]) => ({ x: px, z: pz })); this.pathYaw = yaw; this.onArrive = onArrive;
    this.marker.position.set(x, 0.01, z); this.marker.visible = true;
  }
  // Que la estantería entera (de punta a punta y de arriba abajo) quepa en pantalla, también en el celular en vertical
  fitShelf(uo, dist) {
    this.fitUo = uo; this.fitDist = dist;
    const a = this.camera.aspect, halfW = UW / 2 + 0.14, halfH = (UH + 0.1) / 2;
    const vW = (2 * Math.atan(halfW / dist / a) * 180) / Math.PI;   // lo que hace falta a lo ancho
    const vH = (2 * Math.atan(halfH / dist) * 180) / Math.PI;       // y a lo alto
    this.cam.tfov = Math.min(112, Math.max(this.baseFov, vW, vH));
    // mirar al centro de la estantería (no a la altura de los ojos) cuando hay que abrir el ángulo
    if (this.cam.tfov > this.baseFov + 2) this.cam.tpitch = -Math.atan((EYE - UH / 2) / dist);
  }
  walkToUnit(uo, dist = 1.85, cb) {
    if (this.mode === 'store') { const hf = 2 * Math.atan(Math.tan((this.camera.fov * Math.PI) / 360) * this.camera.aspect); dist = clamp(1.3 / Math.tan(hf / 2), 1.55, 2.25); }
    const p = uo.pos.clone().add(uo.nrm.clone().multiplyScalar(dist));
    const yaw = Math.atan2(uo.nrm.x, uo.nrm.z);
    this.walkTo(p.x, p.z, yaw, cb);
    this.cam.tpitch = this.mode === 'lobby' ? 0.05 : this.camera.aspect < 0.8 ? 0.07 : -0.12;
    if (this.mode === 'store') this.fitShelf(uo, dist);
  }
  goToUnit(i) { const uo = this.unitObjs[i]; if (uo) this.walkToUnit(uo, 1.85); }
  // Pato te lleva a una cinta: camina hasta su estantería y la saca
  findItem(id) {
    for (const uo of this.unitObjs) { const k = (uo.items || uo.unit.items || []).findIndex((x) => x.id === id); if (k >= 0) return { uo, k }; }
    return null;
  }
  showItem(id) {
    const f = this.findItem(id); if (!f) return false;
    if (this.picked) this.dropPicked();
    this.walkToUnit(f.uo, 1.7, () => { const wait = () => { if (this.dead) return; if (f.uo.state === 'ready') { const k = f.uo.items.findIndex((x) => x.id === id); if (k >= 0) this.pick(f.uo, k); } else setTimeout(wait, 250); }; wait(); });
    return true;
  }
  allItems() { const out = []; this.unitObjs.forEach((uo, i) => (uo.items || uo.unit.items || []).forEach((it) => out.push({ it, unit: i, title: uo.unit.title }))); return out; }
  step(d) { const nx = this.cam.tx - Math.sin(this.cam.tyaw) * d, nz = this.cam.tz - Math.cos(this.cam.tyaw) * d; this.tryMove(nx, nz); }
  strafe(d) { const nx = this.cam.tx + Math.cos(this.cam.tyaw) * d, nz = this.cam.tz - Math.sin(this.cam.tyaw) * d; this.tryMove(nx, nz); }
  tryMove(x, z) { this.path = []; [x, z] = this.clampPt(x, z); if (!this.blocked(x, z)) { this.cam.tx = x; this.cam.tz = z; } }
  turn(d) { this.cam.tyaw += d; }

  // ——— Sacar una cinta ———
  pick(uo, k) {
    const it = uo.items[k]; const { p, q } = this.coverWorld(uo, k);
    const g = new THREE.Group();
    const caseM = this.mat({ color: this.caseKind(it) }, 'std'); caseM.roughness = 0.35;
    // caja de plástico con esquinas redondeadas (como la carátula), 1,4 cm de grosor
    g.add(new THREE.Mesh(this.geo(new RoundedBoxGeometry(CW * 0.965, CH * 0.972, 0.04, 4, 0.011)), caseM));
    // lomo con nervios del lado de la bisagra
    const spine = new THREE.Mesh(this.geo(new THREE.PlaneGeometry(0.034, CH * 0.9)), this.mat({ color: shade(this.caseKind(it), 25) }, 'std')); spine.position.set(-CW * 0.4825 - 0.0003, 0, 0); spine.rotation.y = -Math.PI / 2; g.add(spine);
    const fc = document.createElement('canvas'); fc.width = 420; fc.height = 600; const fx = fc.getContext('2d'); this.paintCase(fx, 6, 6, 408, 588, it, null, false);
    const fT = this.tex(fc); fT.wrapS = fT.wrapT = THREE.ClampToEdgeWrapping;
    // las esquinas de la carátula son transparentes: así no asoma ningún rectángulo negro
    const front = new THREE.Mesh(this.geo(new THREE.PlaneGeometry(CW * 0.99, CH * 0.99)), this.mat({ map: fT, transparent: true, alphaTest: 0.04 }, 'basic')); front.position.z = 0.0202; g.add(front);
    const backP = new THREE.Mesh(this.geo(new THREE.PlaneGeometry(CW * 0.93, CH * 0.95)), this.mat({ map: this.tex(this.backCover(it)) }, 'basic')); backP.position.z = -0.0202; backP.rotation.y = Math.PI; g.add(backP);
    const im = new Image(); im.crossOrigin = 'anonymous';
    im.onload = () => {
      if (this.dead) return; fx.clearRect(0, 0, 420, 600); this.paintCase(fx, 6, 6, 408, 588, it, im, false); fT.needsUpdate = true;
      if (im.width / im.height > 0.82 && !im.dataset.better && this.o.betterPoster) this.o.betterPoster(it).then((u) => { if (u && !this.dead) { it.poster = u; it.posterBig = u.replace('/w342/', '/w500/'); im.dataset.better = '1'; im.src = it.posterBig; } });
    };
    im.src = it.posterBig || it.poster;
    g.position.copy(p); g.quaternion.copy(q); this.scene.add(g);
    // ocultar la carátula en el atlas
    const { w, h } = this.cell; const col = k % COLS, row = Math.floor(k / COLS);
    const save = uo.atlas?.x.getImageData(col * w, row * h, w, h); uo.atlas?.x.clearRect(col * w, row * h, w, h); if (uo.atlas) uo.atlas.t.needsUpdate = true; this.setBody(uo, k, true);
    this.picked = { g, t: 0, from: { p: p.clone(), q: q.clone() }, uo, k, save };
    this.hl.material.opacity = 0; this.o.onHover?.(null, null);
    setTimeout(() => this.o.onPick?.(it), 350);
  }
  flip() { if (this.picked) this.picked.flipT = this.picked.flipT ? 0 : Math.PI; }
  unpick() { if (this.picked) { this.picked.back = true; this.picked.t = 0; } }
  dropPicked() {
    const P = this.picked; if (!P) return;
    this.scene.remove(P.g); const { w, h } = this.cell;
    if (P.save && P.uo.atlas) { P.uo.atlas.x.putImageData(P.save, (P.k % COLS) * w, Math.floor(P.k / COLS) * h); P.uo.atlas.t.needsUpdate = true; } this.setBody(P.uo, P.k);
    this.picked = null;
  }
  backCover(it) {
    const th = this.theme; const c = document.createElement('canvas'); c.width = 340; c.height = 492; const x = c.getContext('2d');
    x.fillStyle = '#111'; x.fillRect(0, 0, 340, 492); x.fillStyle = th.accent; x.fillRect(0, 0, 340, 10); x.fillRect(0, 482, 340, 10);
    x.fillStyle = '#fff'; x.font = '700 30px "Bebas Neue", Impact'; wrap(x, (it.title || '').toUpperCase(), 18, 52, 304, 30, 3);
    x.font = '600 15px Inter'; x.fillStyle = th.accent; x.fillText([it.year, it.rating ? `${it.rating}/10` : '', it.type === 'tv' ? 'SERIE' : 'PELÍCULA'].filter(Boolean).join('  ·  '), 18, 150);
    x.font = '400 14px Inter'; x.fillStyle = 'rgba(255,255,255,.85)'; wrap(x, it.overview || 'Abre la ficha para ver la sinopsis, el reparto, los premios y dónde verla.', 18, 182, 304, 20, 12);
    x.fillStyle = '#fff'; x.fillRect(18, 430, 130, 40); x.fillStyle = '#000'; for (let i = 0; i < 38; i++) x.fillRect(22 + i * 3.3, 434, hashN(it.id + i) % 2 ? 2 : 1, 32);
    x.fillStyle = th.accent; x.font = '700 13px Inter'; x.fillText('PATO CINEMA', 196, 455);
    return c;
  }

  resize() {
    const w = this.c.clientWidth || innerWidth, h = this.c.clientHeight || innerHeight;
    this.renderer.setSize(w, h, false); this.renderer.domElement.style.width = '100%'; this.renderer.domElement.style.height = '100%';
    this.camera.aspect = w / h; this.baseFov = w / h < 0.75 ? 78 : w / h < 1.2 ? 70 : 62;
    if (this.cam && this.fitUo) this.fitShelf(this.fitUo, this.fitDist); else if (this.cam) this.cam.tfov = this.baseFov;
    this.camera.fov = this.cam?.tfov || this.baseFov; this.camera.updateProjectionMatrix();
  }

  loop() {
    this.raf = requestAnimationFrame(this.loop); if (document.hidden) return;
    const dt = Math.min(this.clock.getDelta(), 0.15), t = this.clock.elapsedTime, c = this.cam;
    if (c.tfov && Math.abs(this.camera.fov - c.tfov) > 0.05) { this.camera.fov += (c.tfov - this.camera.fov) * Math.min(1, dt * 4); this.camera.updateProjectionMatrix(); }
    // Calidad adaptativa: si va lento, baja la resolución para que no se trabe
    this._fc = (this._fc || 0) + 1; this._ft = (this._ft || 0) + dt;
    if (this._ft > 2.5) { const fps = this._fc / this._ft; this._fc = 0; this._ft = 0; const pr = this.renderer.getPixelRatio(); if (fps < 28 && pr > 0.75) { this.renderer.setPixelRatio(Math.max(0.75, pr - 0.25)); } }
    // caminar por la ruta
    if (this.path.length) {
      const p = this.path[0]; const dx = p.x - c.tx, dz = p.z - c.tz; const d = Math.hypot(dx, dz); const sp = (this.glide ? 7 : 4.2) * dt;
      if (d <= sp) { c.tx = p.x; c.tz = p.z; this.path.shift(); if (!this.path.length) { this.marker.visible = false; this.glide = false; if (this.pathYaw != null) { c.tyaw = nearAngle(c.tyaw, this.pathYaw); } const cb = this.onArrive; this.onArrive = null; cb?.(); } }
      else { c.tx += (dx / d) * sp; c.tz += (dz / d) * sp; if (this.glide) {} else if (this.pathYaw == null || this.path.length > 1) c.tyaw = nearAngle(c.tyaw, Math.atan2(-dx, -dz)); else if (d < 1.6) c.tyaw = nearAngle(c.tyaw, this.pathYaw); }
    }
    const k = 1 - Math.pow(0.002, dt);
    c.x += (c.tx - c.x) * k; c.z += (c.tz - c.z) * k; c.yaw += (c.tyaw - c.yaw) * k * 0.9; c.pitch += (c.tpitch - c.pitch) * k;
    const moving = Math.hypot(c.tx - c.x, c.tz - c.z) > 0.03 || this.path.length;
    const eye = EYE + (moving ? Math.sin(t * 10) * 0.012 : 0);
    if (this.intro && this.intro.t < 1) {
      this.intro.t = Math.min(1, this.intro.t + dt * 0.38); const e = ease(this.intro.t);
      this.camera.position.set(this.intro.from.x + (c.x - this.intro.from.x) * e, this.intro.from.y + (eye - this.intro.from.y) * e, this.intro.from.z + (c.z - this.intro.from.z) * e);
      this.camera.rotation.set(-1.1 + (1.1 + c.pitch) * e, c.yaw, 0);
    } else { this.camera.position.set(c.x, eye, c.z); this.camera.rotation.set(c.pitch, c.yaw, 0); }

    // cinta elegida
    const P = this.picked;
    if (P) {
      P.t = Math.min(1, P.t + dt * 2.6); const e = ease(P.t);
      const dir = new THREE.Vector3(0, 0, -1).applyQuaternion(this.camera.quaternion), right = new THREE.Vector3(1, 0, 0).applyQuaternion(this.camera.quaternion);
      const wide = this.camera.aspect > 1.1;
      const tp = this.camera.position.clone().addScaledVector(dir, 0.55).addScaledVector(right, wide ? -0.13 * Math.min(this.camera.aspect, 1.8) : 0).add(new THREE.Vector3(0, wide ? -0.01 : 0.09, 0));
      P.flip = (P.flip || 0) + (((P.flipT || 0) + 0.32 + Math.sin(t * 0.8) * 0.08) - (P.flip || 0)) * Math.min(1, dt * 6);
      const tq = this.camera.quaternion.clone().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0.06, P.flip, -0.02)));
      if (!P.back) { P.g.position.lerpVectors(P.from.p, tp, e); P.g.quaternion.slerpQuaternions(P.from.q, tq, e); }
      else { P.g.position.lerpVectors(tp, P.from.p, e); P.g.quaternion.slerpQuaternions(tq, P.from.q, e);
        if (P.t >= 1) { this.scene.remove(P.g); const { w, h } = this.cell; if (P.save && P.uo.atlas) { P.uo.atlas.x.putImageData(P.save, (P.k % COLS) * w, Math.floor(P.k / COLS) * h); P.uo.atlas.t.needsUpdate = true; } this.setBody(P.uo, P.k); this.picked = null; } }
    }
    if ((this._lz || 0) + 0.3 < t) { this._lz = t; this.updateLazy(); this.o.onMove?.(c.x, c.z, c.yaw); }
    if (this.mode === 'lobby') { const d = this.doorInFront(); if (d !== this._door) { this._door = d; this.o.onFocus?.(d); } }
    this.pump();
    for (const uo of this.unitObjs) if (uo.dirty && uo.atlas) { uo.atlas.t.needsUpdate = true; uo.dirty = 0; }
    if (this.marker.visible) this.marker.material.opacity = 0.35 + Math.sin(t * 6) * 0.2;
    for (const a of this.anims) a(t, dt, this.camera);
    this.renderer.render(this.scene, this.camera);
  }

  minimap() { return { bounds: this.bounds, gondolas: this.gondolas || [], units: this.unitObjs.map((u) => ({ x: u.pos.x, z: u.pos.z, title: u.unit.title })) }; }

  dispose() {
    this.dead = true; cancelAnimationFrame(this.raf);
    const el = this.renderer.domElement;
    el.removeEventListener('pointerdown', this.h.down); el.removeEventListener('pointermove', this.h.move); el.removeEventListener('pointerup', this.h.up);
    el.removeEventListener('pointercancel', this.h.up); el.removeEventListener('wheel', this.h.wheel); removeEventListener('keydown', this.h.key);
    document.removeEventListener('visibilitychange', this.h.vis); this.ro?.disconnect();
    this.unitObjs?.forEach((u) => this.dropUnit(u));
    this.scene.traverse((o) => { o.geometry?.dispose?.(); });
    this.disp.forEach((d) => d.dispose?.());
    this.renderer.dispose(); this.renderer.forceContextLoss?.(); el.remove();
  }
}

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
function nearAngle(cur, target) { let d = target - cur; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return cur + d; }
function altPoster(it, tried = 0) {
  const p = it?.poster || ''; if (tried >= 2) return null;
  const ia = /archive\.org\/services\/img\/([^/?#]+)/.exec(p)?.[1] || (it.iaId && tried === 0 && !p.includes('__ia_thumb') ? it.iaId : null);
  if (ia && tried === 0) return `https://archive.org/download/${ia}/__ia_thumb.jpg`;
  if (/upload\.wikimedia\.org\/.*\/thumb\//.test(p) && tried <= 1) return p.replace(/\/\d+px-/, '/250px-');
  if (/image\.tmdb\.org\/t\/p\/w\d+/.test(p) && tried <= 1) return p.replace(/\/t\/p\/w\d+/, '/t/p/w185');
  return null;
}
function hashN(s) { let h = 0; s = String(s); for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return Math.abs(h); }
function segRect(x1, z1, x2, z2, r) {
  for (let i = 0; i <= 20; i++) { const t = i / 20; const x = x1 + (x2 - x1) * t, z = z1 + (z2 - z1) * t; if (x > r.x0 && x < r.x1 && z > r.z0 && z < r.z1) return true; }
  return false;
}
function wrap(ctx, text, x, y, maxW, lh, maxLines) {
  const words = String(text).split(/\s+/); let line = '', n = 0;
  for (const w of words) { const test = line ? line + ' ' + w : w; if (ctx.measureText(test).width > maxW && line) { ctx.fillText(n === maxLines - 1 ? line + '…' : line, x, y); line = w; y += lh; if (++n >= maxLines) return; } else line = test; }
  if (line) ctx.fillText(line, x, y);
}
export const STORE = { COLS, ROWS };
