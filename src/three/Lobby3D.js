// Vestíbulo de Pato Cinema: vista desde arriba de una galería de "tiendas", una por sala,
// cada una con su fachada y puerta temática. Se ven todas a la vez en PC y en móvil.
import * as THREE from 'three';
import { paint, shade } from './painters.js';

export class Lobby3D {
  constructor(container, opts) {
    this.c = container; this.o = opts; this.units = opts.units; this.disp = [];
    const r = (this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' }));
    r.setPixelRatio(Math.min(devicePixelRatio, 1.5)); r.outputColorSpace = THREE.SRGBColorSpace;
    r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.05;
    container.appendChild(r.domElement); r.domElement.style.display = 'block'; r.domElement.style.touchAction = 'none';
    this.scene = new THREE.Scene(); this.scene.background = new THREE.Color('#0d0a1f');
    this.camera = new THREE.PerspectiveCamera(40, 1, 0.1, 200);
    this.ray = new THREE.Raycaster(); this.ptr = new THREE.Vector2();
    this.resize(); this.bind();
    this.clock = new THREE.Clock(); this.loop = this.loop.bind(this); this.raf = requestAnimationFrame(this.loop);
  }
  mat(o, kind = 'lambert') { const m = kind === 'points' ? new THREE.PointsMaterial(o) : kind === 'basic' ? new THREE.MeshBasicMaterial(o) : kind === 'std' ? new THREE.MeshStandardMaterial(o) : new THREE.MeshLambertMaterial(o); this.disp.push(m); return m; }
  geo(g) { this.disp.push(g); return g; }
  tex(c) { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; this.disp.push(t); return t; }

  // Rotonda 360°: la cámara mira desde el techo; las puertas forman un anillo y se ven todas a la vez.
  // Rotonda 360° a la altura de los ojos: estás en el centro y las puertas te rodean.
  // Vestíbulo de cine 360°: pared roja curva, suelo de damero, puertas acolchadas con marquesina,
  // cordones de terciopelo, pósters enmarcados, taquilla (Mis alquileres) y mostrador de palomitas (Pato elige).
  build() {
    if (this.root) return;
    const root = (this.root = new THREE.Group()); this.scene.add(root);
    const n = this.units.length; const DW = 2.2, GAP = 1.5;
    const R = (this.R = Math.max(6, (n * (DW + GAP)) / (Math.PI * 2))); const H = 5.2;
    this.scene.background = new THREE.Color('#1a0508');
    root.add(new THREE.HemisphereLight('#fff1e0', '#5a1a14', 1.7));
    const key = new THREE.PointLight('#ffe2b8', 30, R * 2.2, 1.6); key.position.set(0, H - 0.5, 0); root.add(key);
    // suelo de damero brillante
    const chk = document.createElement('canvas'); chk.width = chk.height = 256; const cx = chk.getContext('2d');
    for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { cx.fillStyle = (x + y) % 2 ? '#f3d9c4' : '#8a2a2e'; cx.fillRect(x * 64, y * 64, 64, 64); }
    const ft = this.tex(chk); ft.wrapS = ft.wrapT = THREE.RepeatWrapping; ft.repeat.set(R * 0.9, R * 0.9);
    const floor = new THREE.Mesh(this.geo(new THREE.CircleGeometry(R + 1, 96)), this.mat({ map: ft, roughness: 0.18, metalness: 0.1 }, 'std')); floor.rotation.x = -Math.PI / 2; root.add(floor);
    // pared curva roja con zócalo
    const wc = paint('damask', ['#9e1b2b', '#b32436'], 512); const wt = this.tex(wc); wt.wrapS = wt.wrapT = THREE.RepeatWrapping; wt.repeat.set(Math.round(R * 2.2), 2);
    const wall = new THREE.Mesh(this.geo(new THREE.CylinderGeometry(R + 0.4, R + 0.4, H, 128, 1, true)), this.mat({ map: wt, side: THREE.BackSide })); wall.position.y = H / 2; root.add(wall);
    const skirt = new THREE.Mesh(this.geo(new THREE.CylinderGeometry(R + 0.38, R + 0.38, 0.45, 128, 1, true)), this.mat({ color: '#5a0f17', side: THREE.BackSide })); skirt.position.y = 0.22; root.add(skirt);
    const molding = new THREE.Mesh(this.geo(new THREE.TorusGeometry(R + 0.36, 0.05, 6, 128)), this.mat({ color: '#d9a640', metalness: 0.8, roughness: 0.3 }, 'std')); molding.rotation.x = Math.PI / 2; molding.position.y = H - 0.7; root.add(molding);
    // techo con paneles de luz y focos
    const ceil = new THREE.Mesh(this.geo(new THREE.CircleGeometry(R + 0.5, 96)), this.mat({ color: '#2b2f4a' }, 'basic')); ceil.rotation.x = Math.PI / 2; ceil.position.y = H; root.add(ceil);
    const panelM = this.mat({ color: '#fff7e6', toneMapped: false }, 'basic');
    for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; const pnl = new THREE.Mesh(this.geo(new THREE.PlaneGeometry(2.2, 0.9)), panelM); pnl.rotation.x = Math.PI / 2; pnl.rotation.z = a; pnl.position.set(Math.sin(a) * R * 0.45, H - 0.02, -Math.cos(a) * R * 0.45); root.add(pnl); }
    const dotG = this.geo(new THREE.CircleGeometry(0.07, 12));
    for (let i = 0; i < 40; i++) { const a = (i / 40) * Math.PI * 2; const d = new THREE.Mesh(dotG, panelM); d.rotation.x = Math.PI / 2; d.position.set(Math.sin(a) * (R - 0.6), H - 0.02, -Math.cos(a) * (R - 0.6)); root.add(d); }
    // materiales compartidos
    const gold = this.mat({ color: '#d9a640', metalness: 0.85, roughness: 0.28 }, 'std');
    const velvet = this.mat({ color: '#7a0f1c', roughness: 0.9 }, 'std');
    const postG = this.geo(new THREE.CylinderGeometry(0.035, 0.05, 0.95, 12)); const ballG = this.geo(new THREE.SphereGeometry(0.06, 12, 8)); const baseG = this.geo(new THREE.CylinderGeometry(0.16, 0.18, 0.04, 20));
    const stanchion = (g, x, z) => { const p = new THREE.Mesh(postG, gold); p.position.set(x, 0.5, z); const bl = new THREE.Mesh(ballG, gold); bl.position.set(x, 0.99, z); const bs = new THREE.Mesh(baseG, gold); bs.position.set(x, 0.02, z); g.add(p, bl, bs); };
    const rope = (g, x0, x1, z) => { const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(x0, 0.9, z), new THREE.Vector3((x0 + x1) / 2, 0.62, z), new THREE.Vector3(x1, 0.9, z)); g.add(new THREE.Mesh(this.geo(new THREE.TubeGeometry(curve, 20, 0.025, 8)), velvet)); };
    this.booths = [];
    this.units.forEach((u, i) => {
      const a = (i / n) * Math.PI * 2; const g = new THREE.Group();
      g.position.set(Math.sin(a) * R, 0, -Math.cos(a) * R); g.rotation.y = -a; root.add(g);
      let hitMeshes;
      if (u.kind === 'mine') hitMeshes = this.ticketBooth(g, u, gold);
      else if (u.kind === 'pato') hitMeshes = this.popcornCounter(g, u, gold);
      else hitMeshes = this.cinemaDoor(g, u, gold, DW);
      if (u.kind !== 'pato' && u.kind !== 'mine') { stanchion(g, -1.55, 0.9); stanchion(g, 1.55, 0.9); rope(g, -1.55, -0.75, 0.9); rope(g, 0.75, 1.55, 0.9); stanchion(g, -0.75, 0.9); stanchion(g, 0.75, 0.9); }
      hitMeshes.forEach((m) => { m.userData = { i }; });
      // póster enmarcado entre esta puerta y la siguiente
      if (u.poster) this.posterFrame(root, (a + Math.PI / n), R, u.poster, gold);
      this.booths.push({ i, u, g, hits: hitMeshes, yaw: -a, hover: 0, base: g.position.clone() });
    });
    this.yaw = Math.PI * 0.5; this.yawT = 0;   // pequeño giro de presentación al abrir
  }

  marqueeSign(u, w) {
    const c = document.createElement('canvas'); c.width = 1024; c.height = 300; const x = c.getContext('2d');
    x.fillStyle = '#c99a3b'; x.beginPath(); x.roundRect(0, 0, 1024, 300, 26); x.fill();
    x.fillStyle = '#fff6e6'; x.beginPath(); x.roundRect(20, 20, 984, 260, 18); x.fill();
    for (let k = 0; k < 22; k++) { x.fillStyle = '#ffd966'; x.beginPath(); x.arc(46 + k * 44.5, 10, 7, 0, 7); x.fill(); x.beginPath(); x.arc(46 + k * 44.5, 290, 7, 0, 7); x.fill(); }
    x.fillStyle = u.color; x.fillRect(20, 228, 984, 52);
    x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#7a0f1c';
    let size = 150; const T = u.title.toUpperCase(); x.font = `${size}px "Bebas Neue", Impact`;
    while (x.measureText(T).width > 920 && size > 60) { size -= 6; x.font = `${size}px "Bebas Neue", Impact`; }
    x.fillText(T, 512, 128);
    const ST = String(u.subtitle || '').toUpperCase(); let ss = 34; x.fillStyle = '#fff'; x.font = `600 ${ss}px Inter, sans-serif`;
    while (x.measureText(ST).width > 940 && ss > 18) { ss -= 2; x.font = `600 ${ss}px Inter, sans-serif`; }
    x.fillText(ST, 512, 255);
    const m = new THREE.Mesh(this.geo(new THREE.PlaneGeometry(w, w * 0.293)), this.mat({ map: this.tex(c), toneMapped: false }, 'basic'));
    return m;
  }
  insideTex(u) {
    const c = document.createElement('canvas'); c.width = 256; c.height = 512; const x = c.getContext('2d');
    const bg = x.createLinearGradient(0, 0, 0, 512); bg.addColorStop(0, '#120608'); bg.addColorStop(1, '#2a0a10'); x.fillStyle = bg; x.fillRect(0, 0, 256, 512);
    // pantalla iluminada al fondo
    const sc = x.createRadialGradient(128, 150, 10, 128, 150, 150); sc.addColorStop(0, '#fff6dc'); sc.addColorStop(0.35, '#ffd48a'); sc.addColorStop(1, 'rgba(255,170,60,0)');
    x.fillStyle = sc; x.fillRect(0, 0, 256, 360); x.fillStyle = '#fffaf0'; x.fillRect(58, 120, 140, 66);
    // pasillo con alfombra y filas de butacas que se achican hacia la pantalla
    x.fillStyle = '#7a1020'; x.beginPath(); x.moveTo(110, 200); x.lineTo(146, 200); x.lineTo(220, 512); x.lineTo(36, 512); x.closePath(); x.fill();
    for (let r = 0; r < 9; r++) {
      const t = r / 8, y = 215 + t * t * 270, h = 6 + t * 22, inset = 116 - t * 92;
      x.fillStyle = `rgba(20,4,8,${0.85})`;
      x.fillRect(0, y, inset, h); x.fillRect(256 - inset, y, inset, h);
      x.fillStyle = 'rgba(255,200,120,.12)'; x.fillRect(0, y, inset, 2); x.fillRect(256 - inset, y, inset, 2);
    }
    // luces del pasillo
    for (let r = 0; r < 7; r++) { const t = r / 6, y = 220 + t * t * 280; x.fillStyle = '#ffcf6a'; x.beginPath(); x.arc(118 - t * 70, y, 1.5 + t * 2.5, 0, 7); x.arc(138 + t * 70, y, 1.5 + t * 2.5, 0, 7); x.fill(); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  }
  doorLeaf(u, side) {
    const c = document.createElement('canvas'); c.width = 256; c.height = 640; const x = c.getContext('2d');
    const g = x.createLinearGradient(0, 0, 256, 0); g.addColorStop(0, '#5b2a12'); g.addColorStop(0.5, '#8a4520'); g.addColorStop(1, '#5b2a12');
    x.fillStyle = g; x.fillRect(0, 0, 256, 640);
    // acolchado (botones en rombo)
    x.strokeStyle = 'rgba(0,0,0,.25)'; x.lineWidth = 2;
    for (let yy = 0; yy < 12; yy++) for (let xx = 0; xx < 5; xx++) { const px = 26 + xx * 52 + (yy % 2) * 26, py = 250 + yy * 34; if (py > 620) continue; x.fillStyle = 'rgba(0,0,0,.35)'; x.beginPath(); x.arc(px, py, 4, 0, 7); x.fill(); x.beginPath(); x.moveTo(px, py); x.lineTo(px + 26, py + 34); x.stroke(); x.beginPath(); x.moveTo(px, py); x.lineTo(px - 26, py + 34); x.stroke(); }
    // ventana redonda
    const wx = side < 0 ? 150 : 106; x.fillStyle = '#d9a640'; x.beginPath(); x.arc(wx, 140, 74, 0, 7); x.fill();
    const wg = x.createRadialGradient(wx - 20, 120, 10, wx, 140, 64); wg.addColorStop(0, shade(u.color, 40)); wg.addColorStop(1, shade(u.color, -70));
    x.fillStyle = wg; x.beginPath(); x.arc(wx, 140, 64, 0, 7); x.fill();
    // tirador dorado
    x.fillStyle = '#e8c15a'; x.fillRect(side < 0 ? 220 : 16, 300, 20, 150);
    x.strokeStyle = '#3a1a08'; x.lineWidth = 6; x.strokeRect(3, 3, 250, 634);
    const t = this.tex(c);
    if (u.svg) { const im = new Image(); im.onload = () => { x.globalAlpha = 0.95; x.drawImage(im, wx - 40, 100, 80, 80); t.needsUpdate = true; }; im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(u.svg); }
    return t;
  }
  cinemaDoor(g, u, gold, DW) {
    const DH = 2.75;
    const frame = new THREE.Mesh(this.geo(new THREE.BoxGeometry(DW + 0.34, DH + 0.2, 0.3)), gold); frame.position.set(0, (DH + 0.2) / 2, -0.12); g.add(frame);
    const step = new THREE.Mesh(this.geo(new THREE.BoxGeometry(DW + 1.2, 0.1, 0.9)), this.mat({ color: '#5a0f17' }, 'std')); step.position.set(0, 0.05, 0.3); g.add(step);
    // Hojas con bisagra en los lados para poder abrirlas al entrar; detrás, la luz de la sala
    const glow = new THREE.Mesh(this.geo(new THREE.PlaneGeometry(DW - 0.04, DH)), this.mat({ map: this.insideTex(u), toneMapped: false }, 'basic')); glow.position.set(0, DH / 2, 0.035); g.add(glow);
    const leaves = [], pivots = [];
    const edgeM = this.mat({ color: '#3a0a10', roughness: 0.6 }, 'std'); const barM = this.mat({ color: '#d9d9d9', metalness: 0.9, roughness: 0.25 }, 'std');
    [-1, 1].forEach((sd) => {
      const pv = new THREE.Group(); pv.position.set(sd * (DW / 2), 0, 0.1); g.add(pv);
      const lw = DW / 2 - 0.02, face = this.mat({ map: this.doorLeaf(u, sd) }, 'std');
      // caja con grosor: frente y dorso con la hoja pintada, cantos oscuros
      const m = new THREE.Mesh(this.geo(new THREE.BoxGeometry(lw, DH, 0.07)), [edgeM, edgeM, edgeM, edgeM, face, face]); m.position.set(-sd * (lw / 2 + 0.01), DH / 2, 0); pv.add(m);
      const bar = new THREE.Mesh(this.geo(new THREE.CylinderGeometry(0.025, 0.025, lw * 0.7, 12)), barM); bar.rotation.z = Math.PI / 2; bar.position.set(-sd * (lw / 2 + 0.01), 1.05, 0.08); pv.add(bar);
      [0.15, 0.85].forEach((f) => { const st = new THREE.Mesh(this.geo(new THREE.BoxGeometry(0.04, 0.04, 0.08)), barM); st.position.set(-sd * (lw * f + 0.01), 1.05, 0.05); pv.add(st); });
      leaves.push(m); pivots.push({ pv, sd });
    });
    g.userData.pivots = pivots; g.userData.glow = glow;
    const back = new THREE.PointLight('#ffcf8a', 0, 6, 1.6); back.position.set(0, DH * 0.55, -0.6); g.add(back); g.userData.back = back;
    // polvo flotando en el haz de luz (aparece al abrir)
    const pg = new THREE.BufferGeometry(); const pts = new Float32Array(90 * 3);
    for (let i = 0; i < 90; i++) { pts[i * 3] = (Math.random() - 0.5) * DW * 1.1; pts[i * 3 + 1] = Math.random() * DH; pts[i * 3 + 2] = 0.1 + Math.random() * 1.6; }
    pg.setAttribute('position', new THREE.BufferAttribute(pts, 3)); this.geo(pg);
    const dust = new THREE.Points(pg, this.mat({ color: '#ffe2b0', size: 0.025, transparent: true, opacity: 0, depthWrite: false }, 'points')); g.add(dust); g.userData.dust = dust;
    const sign = this.marqueeSign(u, DW + 0.9); sign.position.set(0, DH + 0.62, 0.12); g.add(sign);
    const box = new THREE.Mesh(this.geo(new THREE.BoxGeometry(DW + 0.95, (DW + 0.9) * 0.293 + 0.06, 0.2)), gold); box.position.set(0, DH + 0.62, 0.0); g.add(box);
    const lamp = new THREE.PointLight('#ffd9a0', 6, 4, 2); lamp.position.set(0, DH + 0.3, 1.0); g.add(lamp);
    return [...leaves, sign];
  }
  ticketBooth(g, u, gold) {
    const red = this.mat({ color: '#b3122a', roughness: 0.5 }, 'std');
    const body = new THREE.Mesh(this.geo(new THREE.BoxGeometry(1.9, 2.4, 1.3)), red); body.position.set(0, 1.2, 0.2); g.add(body);
    const roof = new THREE.Mesh(this.geo(new THREE.BoxGeometry(2.2, 0.18, 1.6)), gold); roof.position.set(0, 2.5, 0.2); g.add(roof);
    const win = document.createElement('canvas'); win.width = 512; win.height = 420; const x = win.getContext('2d');
    x.fillStyle = '#e9c46a'; x.fillRect(0, 0, 512, 420); x.fillStyle = '#2b0d12'; x.fillRect(30, 30, 452, 300);
    x.fillStyle = 'rgba(255,255,255,.15)'; x.beginPath(); x.moveTo(30, 30); x.lineTo(240, 30); x.lineTo(30, 240); x.fill();
    x.fillStyle = '#7a0f1c'; x.font = '700 46px Inter'; x.textAlign = 'center'; x.fillText('ALQUILERES', 256, 385);
    const t = this.tex(win);
    const glass = new THREE.Mesh(this.geo(new THREE.PlaneGeometry(1.5, 1.23)), this.mat({ map: t }, 'basic')); glass.position.set(0, 1.45, 0.86); g.add(glass);
    if (u.svg) { const im = new Image(); im.onload = () => { x.drawImage(im, 196, 110, 120, 120); t.needsUpdate = true; }; im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(u.svg.replace(/#ffffff/g, '#ffd966')); }
    const sign = this.marqueeSign({ ...u, title: 'Taquilla', subtitle: u.title }, 2.3); sign.position.set(0, 3.05, 0.6); g.add(sign);
    return [body, glass, sign];
  }
  popcornCounter(g, u, gold) {
    const std = (o) => this.mat(o, 'std');
    // Panel trasero: menú iluminado
    const mc = document.createElement('canvas'); mc.width = 1024; mc.height = 420; const mx = mc.getContext('2d');
    const mg = mx.createLinearGradient(0, 0, 0, 420); mg.addColorStop(0, '#2a0a12'); mg.addColorStop(1, '#14040a'); mx.fillStyle = mg; mx.fillRect(0, 0, 1024, 420);
    mx.strokeStyle = '#ffd966'; mx.lineWidth = 10; mx.strokeRect(14, 14, 996, 392);
    mx.textAlign = 'center'; mx.fillStyle = '#ffd966'; let ms = 96; mx.font = `${ms}px "Bebas Neue", Impact`; while (mx.measureText('BAR DE PALOMITAS').width > 900 && ms > 50) { ms -= 4; mx.font = `${ms}px "Bebas Neue", Impact`; } mx.fillText('BAR DE PALOMITAS', 512, 120);
    mx.font = '600 40px Inter, sans-serif'; mx.fillStyle = '#fff3d6';
    [['Palomitas', 'Grande · Mediana'], ['Refrescos', 'Cola · Naranja · Limón'], ['Recomendaciones', 'Gratis, de Pato']].forEach(([a1, b1], k) => { mx.font = '600 40px Inter, sans-serif'; mx.textAlign = 'left'; mx.fillText(a1, 70, 210 + k * 70); mx.textAlign = 'right'; mx.fillStyle = '#ff8fa3'; let bs = 40; while (mx.measureText(b1).width > 470 && bs > 24) { bs -= 2; mx.font = `600 ${bs}px Inter, sans-serif`; } mx.fillText(b1, 954, 210 + k * 70); mx.fillStyle = '#fff3d6'; });
    const menu = new THREE.Mesh(this.geo(new THREE.PlaneGeometry(2.6, 1.07)), this.mat({ map: this.tex(mc), toneMapped: false }, 'basic')); menu.position.set(0, 3.38, -0.32); g.add(menu);
    const menuFr = new THREE.Mesh(this.geo(new THREE.BoxGeometry(2.72, 1.18, 0.05)), gold); menuFr.position.set(0, 3.38, -0.36); g.add(menuFr);

    // Mostrador: frente a rayas con bombillas y letrero
    const fc = document.createElement('canvas'); fc.width = 1024; fc.height = 440; const x = fc.getContext('2d');
    for (let k = 0; k < 16; k++) { x.fillStyle = k % 2 ? '#f4ead2' : '#c81e3a'; x.fillRect(k * 64, 0, 64, 440); }
    x.fillStyle = 'rgba(0,0,0,.18)'; x.fillRect(0, 380, 1024, 60);
    x.fillStyle = '#7a0f1c'; x.beginPath(); x.roundRect(212, 110, 600, 170, 30); x.fill();
    x.strokeStyle = '#ffd966'; x.lineWidth = 8; x.stroke();
    for (let k = 0; k < 18; k++) { x.fillStyle = '#ffe9a8'; x.beginPath(); x.arc(230 + k * 33.5, 98, 7, 0, 7); x.fill(); x.beginPath(); x.arc(230 + k * 33.5, 292, 7, 0, 7); x.fill(); }
    x.fillStyle = '#fff6e6'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '128px "Bebas Neue", Impact'; x.fillText('PATO ELIGE', 512, 200);
    const front = new THREE.Mesh(this.geo(new THREE.PlaneGeometry(2.8, 1.2)), this.mat({ map: this.tex(fc) }, 'basic')); front.position.set(0, 0.6, 0.955); g.add(front);
    const body = new THREE.Mesh(this.geo(new THREE.BoxGeometry(2.8, 1.2, 0.9)), std({ color: '#7a0f1c', roughness: 0.5 })); body.position.set(0, 0.6, 0.5); g.add(body);
    const top = new THREE.Mesh(this.geo(new THREE.BoxGeometry(2.95, 0.07, 1.0)), gold); top.position.set(0, 1.235, 0.5); g.add(top);
    const kick = new THREE.Mesh(this.geo(new THREE.BoxGeometry(2.85, 0.12, 0.95)), std({ color: '#2a0a10' })); kick.position.set(0, 0.06, 0.5); g.add(kick);

    // Vitrina de golosinas (cristal) sobre el mostrador
    const glass = std({ color: '#cfe8ff', transparent: true, opacity: 0.22, roughness: 0.05, metalness: 0.1 });
    const vit = new THREE.Mesh(this.geo(new THREE.BoxGeometry(0.5, 0.34, 0.5)), glass); vit.position.set(-1.12, 1.44, 0.66); g.add(vit);
    const candyCols = ['#ff4f8b', '#ffd23f', '#3a86ff', '#06d6a0', '#ff7b00', '#9d4edd'];
    for (let k = 0; k < 6; k++) { const c = new THREE.Mesh(this.geo(new THREE.BoxGeometry(0.11, 0.14, 0.05)), std({ color: candyCols[k % 6], roughness: 0.4 })); c.position.set(-1.27 + (k % 3) * 0.15, 1.35 + Math.floor(k / 3) * 0.15, 0.66 + (k % 2 ? 0.1 : -0.08)); c.rotation.y = (k % 3 - 1) * 0.3; g.add(c); }

    // Máquina de palomitas: base roja, vitrina llena de palomitas y techo con luz
    const mx0 = 0.95;
    const base = new THREE.Mesh(this.geo(new THREE.BoxGeometry(0.66, 0.18, 0.52)), std({ color: '#c81e3a', roughness: 0.4 })); base.position.set(mx0, 1.36, 0.5); g.add(base);
    const box = new THREE.Mesh(this.geo(new THREE.BoxGeometry(0.62, 0.62, 0.48)), glass); box.position.set(mx0, 1.76, 0.5); g.add(box);
    const kern = new THREE.InstancedMesh(this.geo(new THREE.IcosahedronGeometry(0.034, 0)), std({ color: '#ffe9a8', roughness: 0.8 }), 140);
    const d = new THREE.Object3D();
    for (let k = 0; k < 140; k++) { d.position.set(mx0 - 0.27 + Math.random() * 0.54, 1.47 + Math.pow(Math.random(), 1.8) * 0.3, 0.3 + Math.random() * 0.4); d.rotation.set(Math.random() * 3, Math.random() * 3, 0); d.updateMatrix(); kern.setMatrixAt(k, d.matrix); }
    g.add(kern);
    const kettle = new THREE.Mesh(this.geo(new THREE.CylinderGeometry(0.1, 0.08, 0.1, 16)), std({ color: '#c0c0c0', metalness: 0.9, roughness: 0.25 })); kettle.position.set(mx0, 1.95, 0.5); g.add(kettle);
    const roof = new THREE.Mesh(this.geo(new THREE.BoxGeometry(0.7, 0.14, 0.56)), std({ color: '#c81e3a', roughness: 0.4 })); roof.position.set(mx0, 2.14, 0.5); g.add(roof);
    const rc = document.createElement('canvas'); rc.width = 256; rc.height = 56; const rx = rc.getContext('2d'); rx.fillStyle = '#c81e3a'; rx.fillRect(0, 0, 256, 56); rx.fillStyle = '#ffd966'; rx.font = '44px "Bebas Neue", Impact'; rx.textAlign = 'center'; rx.textBaseline = 'middle'; rx.fillText('POPCORN', 128, 30);
    const rl = new THREE.Mesh(this.geo(new THREE.PlaneGeometry(0.68, 0.14)), this.mat({ map: this.tex(rc), toneMapped: false }, 'basic')); rl.position.set(mx0, 2.14, 0.785); g.add(rl);
    const warm = new THREE.PointLight('#ffcf6a', 2.2, 1.6, 2); warm.position.set(mx0, 1.9, 0.6); g.add(warm);
    this.anims = this.anims || []; this.anims.push((t) => { warm.intensity = 2 + Math.sin(t * 7) * 0.25; });

    // Dispensador de refrescos
    const sodaG = new THREE.Group(); sodaG.position.set(0.42, 1.27, 0.3); g.add(sodaG);
    const sb = new THREE.Mesh(this.geo(new THREE.BoxGeometry(0.5, 0.5, 0.28)), std({ color: '#1b1b22', metalness: 0.4, roughness: 0.35 })); sb.position.y = 0.25; sodaG.add(sb);
    ['#d62828', '#ff8c1a', '#a3e635'].forEach((c, k) => { const lab = new THREE.Mesh(this.geo(new THREE.PlaneGeometry(0.12, 0.16)), this.mat({ color: c, toneMapped: false }, 'basic')); lab.position.set(-0.15 + k * 0.15, 0.34, 0.141); sodaG.add(lab); });

    // Cubos de palomitas a rayas sobre el mostrador
    const tub = document.createElement('canvas'); tub.width = 128; tub.height = 128; const tx = tub.getContext('2d'); for (let k = 0; k < 8; k++) { tx.fillStyle = k % 2 ? '#fff' : '#d62839'; tx.fillRect(k * 16, 0, 16, 128); }
    const tubT = this.tex(tub); const pop = std({ color: '#ffe8a3', roughness: 0.8 });
    [[0.2, 0.86], [-0.02, 0.9]].forEach(([xx, zz], k) => { const c = new THREE.Mesh(this.geo(new THREE.CylinderGeometry(0.12, 0.09, 0.28, 16)), std({ map: tubT })); c.position.set(xx, 1.41, zz); g.add(c); const t = new THREE.Mesh(this.geo(new THREE.SphereGeometry(0.12, 12, 8)), pop); t.scale.y = 0.65; t.position.set(xx, 1.57, zz); g.add(t); });

    // Pato, el taquillero, detrás del mostrador (le tapa hasta la cintura)
    const duckT = new THREE.TextureLoader().load(u.image || 'mascot/pato-taquillero.webp', (t) => { t.colorSpace = THREE.SRGBColorSpace; });
    this.disp.push(duckT);
    const duck = new THREE.Mesh(this.geo(new THREE.PlaneGeometry(1.25, 1.88)), this.mat({ map: duckT, transparent: true, alphaTest: 0.05 }, 'basic'));
    duck.position.set(-0.4, 1.58, 0.05); g.add(duck); this.duck = duck;
    const sign = this.marqueeSign({ ...u, title: 'Palomitas', subtitle: u.title }, 2.4); sign.position.set(0, 4.35, -0.2); g.add(sign);
    const lamp = new THREE.PointLight('#ffd9a0', 6, 4, 2); lamp.position.set(0, 2.6, 1.4); g.add(lamp);
    return [body, front, duck, sign, menu];
  }
  posterFrame(root, a, R, src, gold) {
    const g = new THREE.Group(); g.position.set(Math.sin(a) * (R + 0.3), 1.9, -Math.cos(a) * (R + 0.3)); g.rotation.y = -a; root.add(g);
    const fr = new THREE.Mesh(this.geo(new THREE.BoxGeometry(0.98, 1.38, 0.06)), gold); g.add(fr);
    const c = document.createElement('canvas'); c.width = 300; c.height = 444; const x = c.getContext('2d'); x.fillStyle = '#111'; x.fillRect(0, 0, 300, 444); const t = this.tex(c);
    const pm = new THREE.Mesh(this.geo(new THREE.PlaneGeometry(0.86, 1.26)), this.mat({ map: t }, 'basic')); pm.position.z = 0.035; g.add(pm);
    g.visible = false; const im = new Image(); im.crossOrigin = 'anonymous'; im.onload = () => { x.drawImage(im, 0, 0, 300, 444); t.needsUpdate = true; g.visible = true; }; im.src = src;
    const lamp = new THREE.Mesh(this.geo(new THREE.CylinderGeometry(0.05, 0.09, 0.16, 12)), gold); lamp.rotation.x = 0.9; lamp.position.set(0, 0.85, 0.16); g.add(lamp);
  }
  faceDoor(i) { const n = this.booths.length; const b = this.booths[((i % n) + n) % n]; let d = b.yaw - this.yawT; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; this.yawT += d; }
  doorInFront() { const n = this.booths.length; let a = (-this.yawT) % (Math.PI * 2); if (a < 0) a += Math.PI * 2; return Math.round((a / (Math.PI * 2)) * n) % n; }

  medallion() {
    const c = document.createElement('canvas'); c.width = c.height = 1024; const x = c.getContext('2d');
    const g = x.createRadialGradient(512, 512, 60, 512, 512, 512); g.addColorStop(0, 'rgba(124,58,237,.55)'); g.addColorStop(1, 'rgba(124,58,237,0)');
    x.fillStyle = g; x.beginPath(); x.arc(512, 512, 512, 0, 7); x.fill();
    x.fillStyle = '#16112e'; x.beginPath(); x.arc(512, 512, 300, 0, 7); x.fill();
    x.strokeStyle = '#ffcc00'; x.lineWidth = 14; x.beginPath(); x.arc(512, 512, 300, 0, 7); x.stroke();
    for (let i = 0; i < 36; i++) { const a = (i / 36) * Math.PI * 2; x.fillStyle = i % 2 ? '#ffd23f' : '#fff7d6'; x.beginPath(); x.arc(512 + Math.cos(a) * 330, 512 + Math.sin(a) * 330, 9, 0, 7); x.fill(); }
    x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#fff'; x.shadowColor = '#ff3b6b'; x.shadowBlur = 30;
    x.font = '120px "Bebas Neue", Impact'; x.fillText('PATO CINEMA', 512, 700);
    x.shadowBlur = 0; x.fillStyle = '#ffd23f'; x.font = '600 34px Inter'; x.fillText('ELIGE UNA SALA', 512, 770);
    if (this.o.logo) { const im = new Image(); im.onload = () => { x.save(); x.beginPath(); x.arc(512, 420, 170, 0, 7); x.clip(); x.drawImage(im, 342, 250, 340, 340); x.restore(); if (this.med) this.med.material.map.needsUpdate = true; }; im.src = this.o.logo; }
    return c;
  }

  marquee() {
    const c = document.createElement('canvas'); c.width = 2048; c.height = 360; const x = c.getContext('2d');
    x.fillStyle = '#16112e'; x.beginPath(); x.roundRect(0, 0, 2048, 360, 60); x.fill();
    for (let i = 0; i < 46; i++) { x.fillStyle = i % 2 ? '#ffd23f' : '#fff7d6'; x.beginPath(); x.arc(60 + i * 42.6, 26, 9, 0, 7); x.fill(); x.beginPath(); x.arc(60 + i * 42.6, 334, 9, 0, 7); x.fill(); }
    x.textAlign = 'center'; x.textBaseline = 'middle';
    x.shadowColor = '#ff3b6b'; x.shadowBlur = 40; x.fillStyle = '#fff'; x.font = '190px "Bebas Neue", Impact'; x.fillText('PATO CINEMA', 1024, 170);
    x.shadowBlur = 0; x.fillStyle = '#ffd23f'; x.font = '600 40px Inter'; x.fillText('ELIGE UNA SALA', 1024, 290);
    const m = new THREE.Mesh(this.geo(new THREE.PlaneGeometry(8, 1.4)), this.mat({ map: this.tex(c), toneMapped: false }, 'basic'));
    if (this.o.logo) { const im = new Image(); im.onload = () => { x.save(); x.beginPath(); x.roundRect(90, 70, 220, 220, 40); x.clip(); x.drawImage(im, 90, 70, 220, 220); x.restore(); x.save(); x.beginPath(); x.roundRect(1738, 70, 220, 220, 40); x.clip(); x.drawImage(im, 1738, 70, 220, 220); x.restore(); m.material.map.needsUpdate = true; }; im.src = this.o.logo; }
    return m;
  }

  signCanvas(u) {
    const c = document.createElement('canvas'); c.width = 1024; c.height = 430; const x = c.getContext('2d');
    x.fillStyle = 'rgba(8,8,14,.92)'; x.beginPath(); x.roundRect(0, 0, 1024, 430, 60); x.fill();
    const g = x.createLinearGradient(0, 0, 0, 430); g.addColorStop(0, shade(u.color, 25)); g.addColorStop(1, shade(u.color, -40));
    x.fillStyle = g; x.beginPath(); x.roundRect(14, 14, 996, 402, 50); x.fill();
    x.strokeStyle = 'rgba(255,255,255,.95)'; x.lineWidth = 10; x.beginPath(); x.roundRect(34, 34, 956, 362, 38); x.stroke();
    x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#fff'; x.shadowColor = 'rgba(0,0,0,.5)'; x.shadowOffsetY = 6;
    const words = u.title.toUpperCase().split(' '); let lines = [words.join(' ')];
    x.font = '170px "Bebas Neue", Impact';
    if (x.measureText(lines[0]).width > 900 && words.length > 1) { const h = Math.ceil(words.length / 2); lines = [words.slice(0, h).join(' '), words.slice(h).join(' ')]; }
    let size = lines.length > 1 ? 150 : 200; x.font = `${size}px "Bebas Neue", Impact`;
    while (Math.max(...lines.map((l) => x.measureText(l).width)) > 900 && size > 70) { size -= 6; x.font = `${size}px "Bebas Neue", Impact`; }
    lines.forEach((l, k) => x.fillText(l, 512, 222 + (k - (lines.length - 1) / 2) * size * 0.95));
    return c;
  }

  /** Fachada pintada: pared + puerta con el estilo de cada sala + icono grande */
  facade(u) {
    const S = u.style; const w = 640, h = 800; const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d');
    // pared
    const wall = paint(S.pattern || 'brick', S.patternColors || [S.wall, shade(S.wall, -30)], 512);
    x.drawImage(wall, 0, 0, w, h);
    x.fillStyle = 'rgba(0,0,0,.18)'; x.fillRect(0, 0, w, h);
    // toldo a rayas
    for (let i = 0; i < 10; i++) { x.fillStyle = i % 2 ? '#ffffff' : u.color; x.fillRect(i * 64, 0, 64, 70); }
    x.fillStyle = 'rgba(0,0,0,.25)'; x.fillRect(0, 70, w, 10);
    // escaparates laterales con brillo
    [[40, 150], [470, 150]].forEach(([px, py]) => { const gg = x.createLinearGradient(px, py, px + 130, py + 420); gg.addColorStop(0, shade(u.color, 60)); gg.addColorStop(1, shade(u.color, -60)); x.fillStyle = '#111'; x.fillRect(px - 8, py - 8, 146, 436); x.fillStyle = gg; x.fillRect(px, py, 130, 420); x.fillStyle = 'rgba(255,255,255,.25)'; x.beginPath(); x.moveTo(px, py); x.lineTo(px + 60, py); x.lineTo(px, py + 160); x.fill(); });
    // puerta
    const dx = 190, dy = 160, dw = 260, dh = 600;
    x.fillStyle = '#111'; x.fillRect(dx - 14, dy - 14, dw + 28, dh + 14);
    const dg = x.createLinearGradient(dx, dy, dx + dw, dy + dh); dg.addColorStop(0, S.door); dg.addColorStop(1, shade(S.door, -50));
    x.fillStyle = dg; x.fillRect(dx, dy, dw, dh);
    this.doorDecor(x, S.decor, dx, dy, dw, dh, u.color);
    // ventana circular con el icono
    x.fillStyle = 'rgba(255,255,255,.92)'; x.beginPath(); x.arc(dx + dw / 2, dy + 170, 96, 0, 7); x.fill();
    x.fillStyle = u.color; x.beginPath(); x.arc(dx + dw / 2, dy + 170, 84, 0, 7); x.fill();
    // pomo
    x.fillStyle = '#ffd23f'; x.beginPath(); x.arc(dx + dw - 34, dy + 360, 13, 0, 7); x.fill();
    // felpudo
    x.fillStyle = '#3a2a1a'; x.fillRect(dx - 10, h - 34, dw + 20, 34);
    const t = c;
    if (u.svg) { const im = new Image(); im.onload = () => { x.drawImage(im, dx + dw / 2 - 58, dy + 170 - 58, 116, 116); if (c._tex) c._tex.needsUpdate = true; }; im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(u.svg); }
    if (u.image) { const im = new Image(); im.onload = () => { x.save(); x.beginPath(); x.arc(dx + dw / 2, dy + 170, 84, 0, 7); x.clip(); x.drawImage(im, dx + dw / 2 - 84, dy + 170 - 84, 168, 168); x.restore(); if (c._tex) c._tex.needsUpdate = true; }; im.src = u.image; }
    return t;
  }
  doorDecor(x, decor, dx, dy, dw, dh, col) {
    x.save();
    if (decor === 'clapper') { for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? '#fff' : '#111'; x.beginPath(); x.moveTo(dx + i * 36, dy + 300); x.lineTo(dx + i * 36 + 36, dy + 300); x.lineTo(dx + i * 36 + 18, dy + 340); x.lineTo(dx + i * 36 - 18, dy + 340); x.fill(); } }
    else if (decor === 'curtain') { for (let i = 0; i < 9; i++) { const g = x.createLinearGradient(dx + i * 29, 0, dx + i * 29 + 29, 0); g.addColorStop(0, '#5c0612'); g.addColorStop(0.5, '#b3122a'); g.addColorStop(1, '#5c0612'); x.fillStyle = g; x.fillRect(dx + i * 29, dy + 290, 29, dh - 290); } }
    else if (decor === 'star') { x.fillStyle = '#ffd23f'; star(x, dx + dw / 2, dy + 420, 70, 30); }
    else if (decor === 'gold') { x.strokeStyle = '#7a5a00'; x.lineWidth = 6; x.strokeRect(dx + 26, dy + 300, dw - 52, 120); x.strokeRect(dx + 26, dy + 440, dw - 52, 130); }
    else if (decor === 'neon') { x.strokeStyle = '#22d3ee'; x.shadowColor = '#22d3ee'; x.shadowBlur = 18; x.lineWidth = 8; x.strokeRect(dx + 20, dy + 20, dw - 40, dh - 40); x.strokeStyle = '#ff3b6b'; x.shadowColor = '#ff3b6b'; x.strokeRect(dx + 40, dy + 300, dw - 80, 240); }
    else if (decor === 'calendar') { x.fillStyle = '#fff'; x.fillRect(dx + 40, dy + 300, dw - 80, 230); x.fillStyle = '#e11d2e'; x.fillRect(dx + 40, dy + 300, dw - 80, 50); x.fillStyle = '#999'; for (let r = 0; r < 4; r++) for (let k = 0; k < 5; k++) x.fillRect(dx + 56 + k * 34, dy + 370 + r * 38, 24, 22); }
    else if (decor === 'globe') { x.strokeStyle = 'rgba(255,255,255,.55)'; x.lineWidth = 5; x.beginPath(); x.arc(dx + dw / 2, dy + 420, 80, 0, 7); x.stroke(); x.beginPath(); x.ellipse(dx + dw / 2, dy + 420, 36, 80, 0, 0, 7); x.stroke(); x.beginPath(); x.moveTo(dx + dw / 2 - 80, dy + 420); x.lineTo(dx + dw / 2 + 80, dy + 420); x.stroke(); }
    else if (decor === 'film') { x.fillStyle = '#111'; x.fillRect(dx + 30, dy + 290, dw - 60, 280); x.fillStyle = '#eee'; for (let i = 0; i < 7; i++) { x.fillRect(dx + 40, dy + 302 + i * 38, 16, 22); x.fillRect(dx + dw - 56, dy + 302 + i * 38, 16, 22); } x.fillStyle = '#5ee6a0'; x.fillRect(dx + 70, dy + 310, dw - 140, 240); }
    else if (decor === 'ticket') { x.fillStyle = '#fff3c4'; x.beginPath(); x.roundRect(dx + 30, dy + 320, dw - 60, 160, 14); x.fill(); x.fillStyle = '#e0a400'; x.font = '700 34px "VT323", monospace'; x.textAlign = 'center'; x.fillText('ADMIT ONE', dx + dw / 2, dy + 410); }
    else if (decor === 'studio') { x.fillStyle = 'rgba(0,0,0,.35)'; for (let i = 0; i < 8; i++) x.fillRect(dx + 10, dy + 300 + i * 36, dw - 20, 14); }
    else if (decor === 'speech') { x.fillStyle = '#fff'; x.beginPath(); x.roundRect(dx + 30, dy + 320, 140, 90, 22); x.fill(); x.beginPath(); x.roundRect(dx + 90, dy + 430, 140, 90, 22); x.fill(); }
    else { x.strokeStyle = 'rgba(255,255,255,.25)'; x.lineWidth = 5; x.strokeRect(dx + 26, dy + 300, dw - 52, 120); x.strokeRect(dx + 26, dy + 440, dw - 52, 130); }
    x.restore();
  }

  bind() {
    const el = this.renderer.domElement; let down = null, last = null;
    this.h = {
      down: (e) => { down = { x: e.clientX, y: e.clientY, t: performance.now() }; last = { x: e.clientX }; this.v = 0; el.setPointerCapture?.(e.pointerId); this.o.onInteract?.(); },
      move: (e) => {
        if (down && last) { const dx = e.clientX - last.x; last = { x: e.clientX }; const d = dx * (e.pointerType === 'touch' ? 0.006 : 0.004); this.yawT += d; this.v = d; return; }
        if (e.pointerType !== 'mouse') return;
        const b = this.pickAt(e); if (b !== this.hovered) { this.hovered = b; el.style.cursor = b ? 'pointer' : 'grab'; this.o.onHover?.(b ? b.u : null); }
      },
      up: (e) => {
        const d = down; down = null; last = null;
        if (d && Math.hypot(e.clientX - d.x, e.clientY - d.y) < 10) { const b = this.pickAt(e); if (b) this.enter(b); }
        else { this.yawT += (this.v || 0) * 12; this.faceDoor(this.doorInFront()); }
      },
      leave: () => { down = null; last = null; },
      wheel: (e) => { e.preventDefault(); clearTimeout(this._snap); this.yawT += (e.deltaY || e.deltaX) * 0.0016; this._snap = setTimeout(() => this.faceDoor(this.doorInFront()), 220); },
      key: (e) => { if (e.key === 'ArrowLeft') this.faceDoor(this.doorInFront() - 1); else if (e.key === 'ArrowRight') this.faceDoor(this.doorInFront() + 1); else if (e.key === 'Enter') this.enter(this.booths[this.doorInFront()]); },
    };
    el.addEventListener('pointerdown', this.h.down); el.addEventListener('pointermove', this.h.move); el.addEventListener('pointerup', this.h.up); el.addEventListener('pointerleave', this.h.leave);
    el.addEventListener('wheel', this.h.wheel, { passive: false }); addEventListener('keydown', this.h.key);
    this.ro = new ResizeObserver(() => this.resize()); this.ro.observe(this.c);
  }
  prev() { this.faceDoor(this.doorInFront() - 1); }
  next() { this.faceDoor(this.doorInFront() + 1); }
  pickAt(e) {
    const r = this.renderer.domElement.getBoundingClientRect(); this.ptr.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    this.ray.setFromCamera(this.ptr, this.camera);
    const hit = this.ray.intersectObjects(this.booths.flatMap((b) => b.hits), false)[0];
    return hit ? this.booths[hit.object.userData.i] : null;
  }
  enter(b) {
    if (!b || this.entering) return; this.faceDoor(b.i); this.entering = { b, t: 0 }; this.hovered = b;
    // fundido cálido al cruzar la puerta
    const f = document.createElement('div'); f.className = 'lobby-fade'; this.c.appendChild(f); requestAnimationFrame(() => f.classList.add('on')); this._fade = f;
    setTimeout(() => this.o.onDoor?.(b.u), 1500);
  }
  resize() {
    const w = this.c.clientWidth || innerWidth, h = this.c.clientHeight || innerHeight;
    this.renderer.setSize(w, h, false); this.renderer.domElement.style.width = '100%'; this.renderer.domElement.style.height = '100%';
    const asp = w / h; this.camera.aspect = asp;
    // en vertical se abre el campo de visión para que la puerta entera quepa
    this.camera.fov = asp < 0.6 ? 84 : asp < 0.9 ? 76 : asp < 1.3 ? 68 : 60; this.camera.updateProjectionMatrix();
    this.build();
  }
  loop() {
    this.raf = requestAnimationFrame(this.loop); if (document.hidden) return;
    const dt = Math.min(this.clock.getDelta(), 0.05), t = this.clock.elapsedTime;
    this._fc = (this._fc || 0) + 1; this._ft = (this._ft || 0) + dt;
    if (this._ft > 2.5) { const fps = this._fc / this._ft; this._fc = 0; this._ft = 0; const pr = this.renderer.getPixelRatio(); if (fps < 28 && pr > 0.75) { this.renderer.setPixelRatio(Math.max(0.75, pr - 0.25)); } }
    const rdt = Math.min(this.clock.elapsedTime - (this.lastT ?? this.clock.elapsedTime), 0.25); this.lastT = this.clock.elapsedTime;
    const k = 1 - Math.pow(this.yaw > 0.3 + this.yawT ? 0.12 : 0.002, Math.max(dt, rdt));
    (this.anims || []).forEach((f) => f(t));
    this.yaw += (this.yawT - this.yaw) * k;
    // la rotonda gira; la cámara queda fija (más atrás en pantallas anchas para ver más puertas)
    this.root.rotation.y = -this.yaw;
    const back = this.camera.aspect > 1.2 ? this.R * 0.55 : this.camera.aspect > 0.8 ? this.R * 0.3 : 0;
    let pos = new THREE.Vector3(0, back ? 1.9 : 1.65, back);
    let fovK = 0;
    if (this.entering) {
      const E = this.entering, gd = E.b.g.userData; E.t = Math.min(1, E.t + dt * 0.72);
      const cl = (v) => Math.max(0, Math.min(1, v)), sm = (v) => v * v * (3 - 2 * v);
      // 1) el picaporte cede (un empujoncito), 2) las hojas se abren con un leve rebote, 3) la luz de adentro envuelve todo
      const op = cl((E.t - 0.1) / 0.5), c1 = 1.25, c3 = c1 + 1, back = op ? 1 + c3 * (op - 1) ** 3 + c1 * (op - 1) ** 2 : 0;
      const nudge = E.t < 0.1 ? Math.sin((E.t / 0.1) * Math.PI) * 0.05 : 0;
      (gd.pivots || []).forEach(({ pv, sd }) => { pv.rotation.y = -sd * (back * 1.62 + nudge); });
      if (gd.glow) gd.glow.material.color.setScalar(1 + 1.8 * sm(op));
      if (gd.back) gd.back.intensity = 16 * sm(op);
      if (gd.dust) { gd.dust.material.opacity = 0.85 * sm(op); gd.dust.rotation.y = t * 0.05; gd.dust.position.y = Math.sin(t * 0.8) * 0.03; }
      // sin zoom: la cámara apenas se acerca (sin pixelar la puerta) y la luz de la sala llena la pantalla
      const e = sm(cl((E.t - 0.3) / 0.7));
      const wp = E.b.g.getWorldPosition(new THREE.Vector3()); pos = pos.lerp(wp.setY(pos.y), e * 0.12);
    }
    if (this._fov0 == null || !this.entering) this._fov0 = this.camera.fov;
    const fv = this._fov0 - fovK * 12; if (Math.abs(this.camera.fov - fv) > 0.01) { this.camera.fov = fv; this.camera.updateProjectionMatrix(); }
    this.camera.position.copy(pos); this.camera.rotation.set(back ? -0.03 : 0.05, 0, 0, 'YXZ');
    for (const b of this.booths) { const target = b === this.hovered ? 1 : 0; b.hover += (target - b.hover) * Math.min(1, dt * 10); b.g.position.copy(b.base).addScaledVector(b.base.clone().normalize(), -b.hover * 0.25); }
    const d = this.doorInFront(); if (d !== this._door) { this._door = d; this.o.onFocus?.(d); }
    this.renderer.render(this.scene, this.camera);
  }
  dispose() {
    cancelAnimationFrame(this.raf); const el = this.renderer.domElement;
    el.removeEventListener('pointerdown', this.h.down); el.removeEventListener('pointermove', this.h.move); el.removeEventListener('pointerup', this.h.up); el.removeEventListener('pointerleave', this.h.leave); el.removeEventListener('wheel', this.h.wheel); removeEventListener('keydown', this.h.key);
    this.ro?.disconnect(); this.disp.forEach((d) => d.dispose?.()); this.renderer.dispose(); this.renderer.forceContextLoss?.(); el.remove();
  }
}

function star(x, cx, cy, R, r) { x.beginPath(); for (let i = 0; i < 10; i++) { const a = (Math.PI / 5) * i - Math.PI / 2; const rr = i % 2 ? r : R; x.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); } x.closePath(); x.fill(); }
