// Decoración 3D procedural de cada sala.
import * as THREE from 'three';
import { paint, shade } from './painters.js';

export function buildProps(ctx, list) {
  const used = new Set();
  list.forEach((name, idx) => { const fn = PROPS[name]; if (fn && !used.has(name)) { used.add(name); try { fn(ctx, idx); } catch (e) { console.warn('prop', name, e); } } });
}

const emissive = (ctx, color, i = 1) => ctx.mat({ color, emissive: color, emissiveIntensity: i, roughness: 0.4 });
const basic = (ctx, o) => { const m = new THREE.MeshBasicMaterial(o); ctx.disposables.push(m); return m; };
// Puntos de colocación útiles
const corners = (ctx) => [new THREE.Vector3(-1.7, 0, ctx.endZ + 0.5), new THREE.Vector3(1.7, 0, ctx.endZ + 0.5)];
const entrance = (ctx) => [new THREE.Vector3(-1.7, 0, ctx.startZ - 0.6), new THREE.Vector3(1.7, 0, ctx.startZ - 0.6)];
// Sobre el mostrador de la entrada (nunca delante de los letreros de las estanterías)
const tops = (ctx, n = 6) => Array.from({ length: Math.min(n, 6) }, (_, i, a) => new THREE.Vector3(ctx.W - 1.7 - 1.0 + (a.length > 1 ? (2.0 * i) / (a.length - 1) : 1.0), 1.1, ctx.startZ - 1.2 + (i % 2 ? 0.18 : -0.18)));

const PROPS = {
  monolith(ctx) {
    const m = new THREE.Mesh(ctx.geo(new THREE.BoxGeometry(0.5, 2.2, 0.12)), ctx.mat({ color: '#050505', roughness: 0.08, metalness: 0.9 }));
    m.position.set(-1.75, 1.1, ctx.endZ + 0.7); m.rotation.y = 0.5; ctx.scene.add(m);
    const glow = new THREE.PointLight('#ffffff', 2, 3); glow.position.set(-1.75, 2.4, ctx.endZ + 1); ctx.scene.add(glow);
  },
  hal(ctx) {
    const g = new THREE.Group();
    const panel = new THREE.Mesh(ctx.geo(new THREE.BoxGeometry(0.42, 0.9, 0.05)), ctx.mat({ color: '#1a1a1a', metalness: 0.8, roughness: 0.3 })); g.add(panel);
    const ring = new THREE.Mesh(ctx.geo(new THREE.CircleGeometry(0.15, 40)), ctx.mat({ color: '#222', metalness: 1, roughness: 0.2 })); ring.position.set(0, 0.12, 0.03); g.add(ring);
    const eye = new THREE.Mesh(ctx.geo(new THREE.CircleGeometry(0.1, 40)), basic(ctx, { color: '#ff1a1a' })); eye.position.set(0, 0.12, 0.035); g.add(eye);
    const dot = new THREE.Mesh(ctx.geo(new THREE.CircleGeometry(0.03, 20)), basic(ctx, { color: '#ffee66' })); dot.position.set(0, 0.12, 0.04); g.add(dot);
    g.position.set(1.75, 1.5, ctx.endZ + 0.03); ctx.scene.add(g);
    const l = new THREE.PointLight('#ff2020', 3, 2.5); l.position.set(1.75, 1.6, ctx.endZ + 0.4); ctx.scene.add(l);
    ctx.anims.push((t) => { l.intensity = 2.5 + Math.sin(t * 1.5) * 1; });
  },
  spiral(ctx) {
    const tex = ctx.tex(paint('spiral', ['#f2f2f2', '#111']), 1);
    const m = new THREE.Mesh(ctx.geo(new THREE.CircleGeometry(0.9, 64)), basic(ctx, { map: tex }));
    m.position.set(0, 1.75, ctx.endZ + 0.05); ctx.scene.add(m);
    m.position.y = 1.9; m.scale.setScalar(0.55);
    ctx.anims.push((t, dt) => { m.rotation.z -= dt * 0.8; });
  },
  sun(ctx) {
    const m = new THREE.Mesh(ctx.geo(new THREE.CircleGeometry(0.55, 48)), basic(ctx, { color: ctx.theme.accent }));
    m.position.set(1.5, 3.05, ctx.endZ + 0.05); ctx.scene.add(m);
    ctx.anims.push((t) => { m.scale.setScalar(1 + Math.sin(t * 0.7) * 0.03); });
  },
  moon(ctx) {
    const m = new THREE.Mesh(ctx.geo(new THREE.SphereGeometry(0.45, 32, 16)), ctx.mat({ color: '#f4f1de', emissive: '#f4f1de', emissiveIntensity: 0.6 }));
    m.position.set(-1.45, 3.0, ctx.endZ + 0.6); ctx.scene.add(m);
    const l = new THREE.PointLight('#dfe8ff', 2.5, 5); l.position.copy(m.position).add(new THREE.Vector3(0, -0.4, 0.6)); ctx.scene.add(l);
  },
  moonface(ctx) {
    PROPS.moon(ctx);
    const rocket = new THREE.Mesh(ctx.geo(new THREE.ConeGeometry(0.06, 0.3, 12)), ctx.mat({ color: '#ccc', metalness: 0.8 }));
    rocket.position.set(-1.2, 3.1, ctx.endZ + 0.95); rocket.rotation.z = -1.0; ctx.scene.add(rocket);
  },
  curtains(ctx) {
    const tex = ctx.tex(paint('curtain', [shade(ctx.theme.wall.c[0], -10), shade(ctx.theme.wall.c[0], 25)]), 2);
    const geo = ctx.geo(new THREE.PlaneGeometry(1.0, ctx.H, 24, 1));
    const pos = geo.attributes.position; for (let i = 0; i < pos.count; i++) pos.setZ(i, Math.sin(pos.getX(i) * 22) * 0.05); geo.computeVertexNormals();
    [-1, 1].forEach((s) => { const c = new THREE.Mesh(geo, ctx.mat({ map: tex, roughness: 0.9, side: THREE.DoubleSide })); c.position.set(s * 1.9, ctx.H / 2, ctx.endZ + 0.12); ctx.scene.add(c); });
  },
  columns(ctx) {
    const geo = ctx.geo(new THREE.CylinderGeometry(0.13, 0.15, ctx.H, 16)); const m = ctx.mat({ color: shade(ctx.theme.accent, -20), roughness: 0.35, metalness: 0.5 });
    [...corners(ctx), ...entrance(ctx)].forEach((p) => { const c = new THREE.Mesh(geo, m); c.position.set(p.x * 1.25, ctx.H / 2, p.z); ctx.scene.add(c); });
  },
  chandelier(ctx) {
    const g = new THREE.Group(); const gold = ctx.mat({ color: ctx.theme.accent, metalness: 0.9, roughness: 0.25 });
    const ring = new THREE.Mesh(ctx.geo(new THREE.TorusGeometry(0.35, 0.02, 8, 32)), gold); ring.rotation.x = Math.PI / 2; g.add(ring);
    const bulb = ctx.geo(new THREE.SphereGeometry(0.04, 8, 6)); const bm = basic(ctx, { color: '#fff3c4' });
    for (let i = 0; i < 10; i++) { const b = new THREE.Mesh(bulb, bm); const a = (i / 10) * Math.PI * 2; b.position.set(Math.cos(a) * 0.35, 0.05, Math.sin(a) * 0.35); g.add(b); }
    const rod = new THREE.Mesh(ctx.geo(new THREE.CylinderGeometry(0.01, 0.01, 0.6)), gold); rod.position.y = 0.3; g.add(rod);
    g.position.set(0, ctx.H - 0.65, (ctx.endZ) / 2); ctx.scene.add(g);
    const l = new THREE.PointLight('#ffe2a8', 4, 5); l.position.copy(g.position); ctx.scene.add(l);
    ctx.anims.push((t) => { g.rotation.y = Math.sin(t * 0.3) * 0.15; });
  },
  spotlights(ctx) {
    const coneMat = basic(ctx, { color: ctx.theme.light, transparent: true, opacity: 0.07, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending });
    const geo = ctx.geo(new THREE.ConeGeometry(0.7, ctx.H, 24, 1, true));
    const cones = [];
    [-0.9, 0.9].forEach((x, i) => { const c = new THREE.Mesh(geo, coneMat); c.position.set(x, ctx.H / 2, ctx.endZ + 1); ctx.scene.add(c); cones.push(c); });
    ctx.anims.push((t) => { cones.forEach((c, i) => { c.rotation.z = Math.sin(t * 0.6 + i * 2) * 0.25; }); });
  },
  neon(ctx) {
    const cols = [ctx.theme.neon, ctx.theme.accent];
    [-1, 1].forEach((s, i) => {
      const tube = new THREE.Mesh(ctx.geo(new THREE.BoxGeometry(0.03, 0.03, ctx.L + 1)), basic(ctx, { color: cols[i % 2] }));
      tube.position.set(s * 2.4, 2.75, -ctx.L / 2); ctx.scene.add(tube);
      const tube2 = tube.clone(); tube2.position.y = 3.35; ctx.scene.add(tube2);
    });
    const sign = ctx.neonSign('OPEN', ctx.theme.accent, 'Monoton', 0.35); sign.position.set(-1.6, 1.9, ctx.endZ + 0.05); ctx.scene.add(sign);
    ctx.anims.push((t) => { sign.material.opacity = Math.random() > 0.985 ? 0.2 : 1; });
  },
  tvs(ctx) {
    const c = document.createElement('canvas'); c.width = 64; c.height = 48; const x = c.getContext('2d');
    const t = new THREE.CanvasTexture(c); ctx.disposables.push(t);
    const scr = basic(ctx, { map: t }); const body = ctx.mat({ color: '#2a2a2a', roughness: 0.6 });
    const g = new THREE.Group();
    [[0, 0], [0.62, 0], [0.31, 0.5]].forEach(([dx, dy]) => {
      const b = new THREE.Mesh(ctx.geo(new THREE.BoxGeometry(0.58, 0.46, 0.45)), body); b.position.set(dx, dy + 0.23, 0); g.add(b);
      const s = new THREE.Mesh(ctx.geo(new THREE.PlaneGeometry(0.46, 0.34)), scr); s.position.set(dx, dy + 0.24, 0.226); g.add(s);
    });
    g.position.set(1.05, 0.0, ctx.endZ + 0.4); g.rotation.y = -0.35; ctx.scene.add(g);
    let last = 0;
    ctx.anims.push((tt) => { if (tt - last < 0.08) return; last = tt; const im = x.createImageData(64, 48); for (let i = 0; i < im.data.length; i += 4) { const v = Math.random() * 255; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 255; } x.putImageData(im, 0, 0); t.needsUpdate = true; });
  },
  projector(ctx) {
    const g = new THREE.Group(); const m = ctx.mat({ color: '#333', metalness: 0.7, roughness: 0.4 });
    const body = new THREE.Mesh(ctx.geo(new THREE.BoxGeometry(0.3, 0.25, 0.45)), m); g.add(body);
    const reelGeo = ctx.geo(new THREE.CylinderGeometry(0.17, 0.17, 0.04, 24)); const reels = [];
    [-0.12, 0.14].forEach((z) => { const r = new THREE.Mesh(reelGeo, m); r.rotation.z = Math.PI / 2; r.position.set(0, 0.3, z); g.add(r); reels.push(r); });
    const lens = new THREE.Mesh(ctx.geo(new THREE.CylinderGeometry(0.05, 0.06, 0.12, 16)), basic(ctx, { color: '#fff8e0' })); lens.rotation.x = Math.PI / 2; lens.position.z = -0.28; g.add(lens);
    const beam = new THREE.Mesh(ctx.geo(new THREE.ConeGeometry(0.9, 6, 24, 1, true)), basic(ctx, { color: '#fff4d0', transparent: true, opacity: 0.05, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
    beam.rotation.x = Math.PI / 2; beam.position.z = -3.3; g.add(beam);
    g.position.set(0, 3.0, ctx.startZ - 0.5); g.rotation.x = 0.04; ctx.scene.add(g);
    ctx.anims.push((t, dt) => { reels.forEach((r) => { r.rotation.x += dt * 3; }); beam.material.opacity = 0.045 + Math.random() * 0.015; });
  },
  discoball(ctx) {
    const b = new THREE.Mesh(ctx.geo(new THREE.IcosahedronGeometry(0.3, 2)), ctx.mat({ color: '#ddd', metalness: 1, roughness: 0.1, flatShading: true }));
    b.position.set(0, ctx.H - 0.55, ctx.endZ / 2); ctx.scene.add(b);
    const lights = ['#ff4fd8', '#4fd8ff', '#ffe14f'].map((c, i) => { const l = new THREE.PointLight(c, 3, 4); ctx.scene.add(l); return l; });
    ctx.anims.push((t, dt) => { b.rotation.y += dt * 0.6; lights.forEach((l, i) => l.position.set(Math.cos(t + i * 2) * 1.6, 1.2, ctx.endZ / 2 + Math.sin(t + i * 2) * 2)); });
  },
  plants(ctx) {
    const pot = ctx.mat({ color: '#8d5524', roughness: 0.8 }); const leaf = ctx.mat({ color: '#2d6a4f', roughness: 0.7, side: THREE.DoubleSide });
    [...corners(ctx), ...entrance(ctx)].forEach((p, k) => {
      const g = new THREE.Group();
      const pt = new THREE.Mesh(ctx.geo(new THREE.CylinderGeometry(0.2, 0.15, 0.4, 12)), pot); pt.position.y = 0.2; g.add(pt);
      for (let i = 0; i < 9; i++) { const l = new THREE.Mesh(ctx.geo(new THREE.ConeGeometry(0.07, 0.8, 4)), leaf); l.position.y = 0.7; l.rotation.set(Math.cos(i) * 0.6, i, Math.sin(i * 2) * 0.6); g.add(l); }
      g.position.set(p.x * 1.15, 0, p.z); ctx.scene.add(g);
    });
  },
  cactus(ctx) {
    const m = ctx.mat({ color: '#3a7d44', roughness: 0.8 });
    corners(ctx).forEach((p) => {
      const g = new THREE.Group();
      const t = new THREE.Mesh(ctx.geo(new THREE.CapsuleGeometry(0.12, 1.1, 4, 10)), m); t.position.y = 0.65; g.add(t);
      const a1 = new THREE.Mesh(ctx.geo(new THREE.CapsuleGeometry(0.07, 0.35, 4, 8)), m); a1.position.set(0.2, 0.9, 0); g.add(a1);
      const a2 = a1.clone(); a2.position.set(-0.2, 0.7, 0); g.add(a2);
      g.position.set(p.x * 1.1, 0, p.z); ctx.scene.add(g);
    });
  },
  candles(ctx) {
    const wax = ctx.mat({ color: '#f1e3c6', roughness: 0.9 }); const flameM = basic(ctx, { color: '#ffb347' });
    const flames = [];
    tops(ctx, ctx.low ? 4 : 8).forEach((p, i) => {
      const c = new THREE.Mesh(ctx.geo(new THREE.CylinderGeometry(0.03, 0.03, 0.18 + (i % 3) * 0.06, 8)), wax); c.position.copy(p).add(new THREE.Vector3(0, 0.1, 0)); ctx.scene.add(c);
      const f = new THREE.Mesh(ctx.geo(new THREE.ConeGeometry(0.018, 0.06, 6)), flameM); f.position.copy(c.position).add(new THREE.Vector3(0, 0.12 + (i % 3) * 0.03, 0)); ctx.scene.add(f); flames.push(f);
    });
    const l = new THREE.PointLight('#ff9a3c', 2.5, 4); l.position.set(0, 2.6, -ctx.L / 2); ctx.scene.add(l);
    ctx.anims.push((t) => { flames.forEach((f, i) => { f.scale.y = 1 + Math.sin(t * 12 + i) * 0.25; }); l.intensity = 2.2 + Math.random() * 0.6; });
  },
  trophy(ctx) {
    const gold = ctx.mat({ color: '#d4af37', metalness: 1, roughness: 0.2 });
    const g = new THREE.Group();
    const base = new THREE.Mesh(ctx.geo(new THREE.CylinderGeometry(0.12, 0.14, 0.12, 20)), ctx.mat({ color: '#111', roughness: 0.3 })); g.add(base);
    const body = new THREE.Mesh(ctx.geo(new THREE.CapsuleGeometry(0.06, 0.4, 4, 12)), gold); body.position.y = 0.36; g.add(body);
    const head = new THREE.Mesh(ctx.geo(new THREE.SphereGeometry(0.06, 12, 8)), gold); head.position.y = 0.68; g.add(head);
    g.position.set(1.75, 0, ctx.endZ + 0.6); g.scale.setScalar(2.2); ctx.scene.add(g);
    const g2 = g.clone(); g2.position.x = -1.75; ctx.scene.add(g2);
    ctx.anims.push((t) => { g.rotation.y = t * 0.5; g2.rotation.y = -t * 0.5; });
  },
  lavalamps(ctx) {
    const glass = ctx.mat({ color: ctx.theme.accent, emissive: ctx.theme.accent, emissiveIntensity: 0.7, transparent: true, opacity: 0.85 });
    const blobs = [];
    tops(ctx, 4).forEach((p) => {
      const l = new THREE.Mesh(ctx.geo(new THREE.CylinderGeometry(0.05, 0.08, 0.36, 12)), glass); l.position.copy(p).add(new THREE.Vector3(0, 0.2, 0)); ctx.scene.add(l);
      const b = new THREE.Mesh(ctx.geo(new THREE.SphereGeometry(0.035, 10, 8)), basic(ctx, { color: ctx.theme.neon })); b.position.copy(l.position); ctx.scene.add(b); blobs.push({ b, y: l.position.y });
    });
    ctx.anims.push((t) => blobs.forEach(({ b, y }, i) => { b.position.y = y + Math.sin(t * 0.8 + i) * 0.12; }));
  },
  planet(ctx) {
    const g = new THREE.Group();
    const p = new THREE.Mesh(ctx.geo(new THREE.SphereGeometry(0.4, 32, 16)), ctx.mat({ color: ctx.theme.accent, roughness: 0.6, emissive: ctx.theme.accent, emissiveIntensity: 0.25 })); g.add(p);
    const ring = new THREE.Mesh(ctx.geo(new THREE.RingGeometry(0.55, 0.75, 48)), basic(ctx, { color: ctx.theme.neon, side: THREE.DoubleSide, transparent: true, opacity: 0.6 })); ring.rotation.x = 1.2; g.add(ring);
    g.position.set(1.4, 3.0, ctx.endZ + 0.9); ctx.scene.add(g);
    ctx.anims.push((t) => { g.rotation.y = t * 0.2; g.position.y = 3.0 + Math.sin(t * 0.6) * 0.06; });
  },
  holo(ctx) {
    const m = new THREE.Mesh(ctx.geo(new THREE.IcosahedronGeometry(0.35, 1)), basic(ctx, { color: ctx.theme.neon, wireframe: true, transparent: true, opacity: 0.8 }));
    m.position.set(-1.5, 2.9, ctx.endZ + 0.9); ctx.scene.add(m);
    ctx.anims.push((t) => { m.rotation.y = t * 0.5; m.rotation.x = t * 0.3; });
  },
  jukebox(ctx) {
    const g = new THREE.Group();
    const body = new THREE.Mesh(ctx.geo(new THREE.BoxGeometry(0.7, 1.3, 0.45)), ctx.mat({ color: '#7a1f1f', roughness: 0.4, metalness: 0.3 })); body.position.y = 0.65; g.add(body);
    const arch = new THREE.Mesh(ctx.geo(new THREE.TorusGeometry(0.33, 0.05, 8, 24, Math.PI)), emissive(ctx, ctx.theme.neon, 1.2)); arch.position.set(0, 1.3, 0.2); g.add(arch);
    const win = new THREE.Mesh(ctx.geo(new THREE.PlaneGeometry(0.5, 0.35)), emissive(ctx, ctx.theme.accent, 0.8)); win.position.set(0, 0.95, 0.23); g.add(win);
    g.position.set(-1.7, 0, ctx.endZ + 0.45); g.rotation.y = 0.35; ctx.scene.add(g);
    ctx.anims.push((t) => { arch.material.emissiveIntensity = 0.8 + Math.sin(t * 3) * 0.4; });
  },
  arcade(ctx) {
    const g = new THREE.Group();
    const body = new THREE.Mesh(ctx.geo(new THREE.BoxGeometry(0.6, 1.7, 0.6)), ctx.mat({ color: '#1b1b3a', roughness: 0.5 })); body.position.y = 0.85; g.add(body);
    const scr = new THREE.Mesh(ctx.geo(new THREE.PlaneGeometry(0.46, 0.36)), emissive(ctx, ctx.theme.accent, 1)); scr.position.set(0, 1.25, 0.305); g.add(scr);
    const mq = new THREE.Mesh(ctx.geo(new THREE.PlaneGeometry(0.56, 0.14)), emissive(ctx, ctx.theme.neon, 1.4)); mq.position.set(0, 1.6, 0.305); g.add(mq);
    g.position.set(1.75, 0, ctx.endZ + 0.6); g.rotation.y = -0.4; ctx.scene.add(g);
    ctx.anims.push((t) => { scr.material.emissiveIntensity = 0.7 + Math.sin(t * 7) * 0.3; });
  },
  clouds(ctx) {
    const m = ctx.mat({ color: '#ffffff', roughness: 1, emissive: '#ffffff', emissiveIntensity: 0.25 });
    const cl = [];
    for (let i = 0; i < (ctx.low ? 4 : 7); i++) {
      const g = new THREE.Group();
      for (let k = 0; k < 5; k++) { const s = new THREE.Mesh(ctx.geo(new THREE.SphereGeometry(0.18 + Math.random() * 0.12, 12, 8)), m); s.position.set(k * 0.2 - 0.4, Math.random() * 0.1, Math.random() * 0.15); g.add(s); }
      g.position.set((Math.random() - 0.5) * 3, ctx.H - 0.5, 1 - Math.random() * (ctx.L + 2)); ctx.scene.add(g); cl.push(g);
    }
    ctx.anims.push((t, dt) => cl.forEach((g, i) => { g.position.x += Math.sin(t * 0.1 + i) * dt * 0.05; }));
  },
  birch(ctx) {
    const tex = (() => { const c = document.createElement('canvas'); c.width = 64; c.height = 256; const x = c.getContext('2d'); x.fillStyle = '#eee'; x.fillRect(0, 0, 64, 256); x.fillStyle = '#222'; for (let i = 0; i < 30; i++) x.fillRect(Math.random() * 64, Math.random() * 256, 10 + Math.random() * 20, 3); return ctx.tex(c, 1); })();
    const m = ctx.mat({ map: tex, roughness: 0.9 });
    [...corners(ctx), ...entrance(ctx)].forEach((p, i) => { const t = new THREE.Mesh(ctx.geo(new THREE.CylinderGeometry(0.07, 0.09, ctx.H, 10)), m); t.position.set(p.x * 1.2 + (i % 2) * 0.2, ctx.H / 2, p.z); ctx.scene.add(t); });
  },
  clock(ctx) {
    const g = new THREE.Group();
    const face = new THREE.Mesh(ctx.geo(new THREE.CircleGeometry(0.35, 48)), basic(ctx, { color: '#f5f0e1' })); g.add(face);
    const rim = new THREE.Mesh(ctx.geo(new THREE.TorusGeometry(0.35, 0.03, 8, 48)), ctx.mat({ color: ctx.theme.accent, metalness: 0.8 })); g.add(rim);
    const handM = basic(ctx, { color: '#111' });
    const hh = new THREE.Mesh(ctx.geo(new THREE.BoxGeometry(0.02, 0.18, 0.01)), handM); hh.geometry.translate(0, 0.09, 0); hh.position.z = 0.01; g.add(hh);
    const mh = new THREE.Mesh(ctx.geo(new THREE.BoxGeometry(0.012, 0.28, 0.01)), handM); mh.geometry.translate(0, 0.14, 0); mh.position.z = 0.015; g.add(mh);
    g.position.set(1.5, 1.95, ctx.endZ + 0.04); ctx.scene.add(g);
    ctx.anims.push((t) => { mh.rotation.z = -t * 0.6; hh.rotation.z = -t * 0.05; });
  },
  chess(ctx) {
    const tex = ctx.tex(paint('checker', ['#111', '#eee']), 1);
    const b = new THREE.Mesh(ctx.geo(new THREE.BoxGeometry(0.6, 0.06, 0.6)), ctx.mat({ map: tex })); b.position.set(-1.5, 0.8, ctx.endZ + 0.6); ctx.scene.add(b);
    const leg = new THREE.Mesh(ctx.geo(new THREE.CylinderGeometry(0.05, 0.1, 0.77)), ctx.mat({ color: '#222' })); leg.position.set(-1.5, 0.38, ctx.endZ + 0.6); ctx.scene.add(leg);
    const pm = ctx.mat({ color: '#111' }); const pw = ctx.mat({ color: '#eee' });
    for (let i = 0; i < 6; i++) { const p = new THREE.Mesh(ctx.geo(new THREE.CylinderGeometry(0.02, 0.03, 0.08, 8)), i % 2 ? pm : pw); p.position.set(-1.7 + (i % 3) * 0.15, 0.87, ctx.endZ + 0.45 + Math.floor(i / 3) * 0.3); ctx.scene.add(p); }
  },
  lamps(ctx) {
    const shadeM = ctx.mat({ color: ctx.theme.accent, emissive: ctx.theme.light, emissiveIntensity: 0.6, side: THREE.DoubleSide });
    const cord = ctx.mat({ color: '#111' });
    const n = ctx.low ? 2 : 3;
    for (let i = 0; i < n; i++) {
      const z = -0.5 - (i * ctx.L) / n;
      const s = new THREE.Mesh(ctx.geo(new THREE.ConeGeometry(0.22, 0.2, 20, 1, true)), shadeM); s.position.set(0, ctx.H - 0.9, z); ctx.scene.add(s);
      const c = new THREE.Mesh(ctx.geo(new THREE.CylinderGeometry(0.005, 0.005, 0.8)), cord); c.position.set(0, ctx.H - 0.4, z); ctx.scene.add(c);
      ctx.anims.push((t) => { s.rotation.z = Math.sin(t * 0.8 + i) * 0.04; });
    }
  },
  fan(ctx) {
    const g = new THREE.Group(); const m = ctx.mat({ color: '#3a2a1a', roughness: 0.6 });
    for (let i = 0; i < 4; i++) { const b = new THREE.Mesh(ctx.geo(new THREE.BoxGeometry(0.8, 0.01, 0.12)), m); b.position.x = 0.4; const p = new THREE.Group(); p.add(b); p.rotation.y = (i * Math.PI) / 2; g.add(p); }
    g.position.set(0, ctx.H - 0.3, -ctx.L / 2); ctx.scene.add(g);
    ctx.anims.push((t, dt) => { g.rotation.y += dt * 2.2; });
  },
  standees(ctx) {
    const items = ctx.items.filter((x) => x.poster).slice(0, 2);
    items.forEach((it, i) => {
      const m = new THREE.Mesh(ctx.geo(new THREE.PlaneGeometry(0.9, 1.35)), basic(ctx, { color: '#555' }));
      m.position.set(i ? 1.65 : -1.65, 0.7, ctx.startZ - 1.3); m.rotation.y = i ? -0.6 : 0.6; ctx.scene.add(m);
      ctx.loadTexture(it, (t) => { m.material = basic(ctx, { map: t }); });
    });
  },
  screens(ctx) {
    const items = ctx.items.filter((x) => x.poster).slice(0, 2);
    items.forEach((it, i) => {
      const g = new THREE.Group();
      const frame = new THREE.Mesh(ctx.geo(new THREE.BoxGeometry(1.3, 0.78, 0.05)), ctx.mat({ color: '#111', metalness: 0.6 })); g.add(frame);
      const s = new THREE.Mesh(ctx.geo(new THREE.PlaneGeometry(1.22, 0.7)), basic(ctx, { color: '#222' })); s.position.z = 0.03; g.add(s);
      g.position.set(i ? 1.45 : -1.45, 1.95, ctx.endZ + 0.05); ctx.scene.add(g);
      ctx.loadTexture(it, (t) => { const tt = t.clone(); tt.needsUpdate = true; tt.repeat.set(1, 0.48); tt.offset.set(0, 0.3); ctx.disposables.push(tt); s.material = basic(ctx, { map: tt }); });
    });
  },
  spintop(ctx) {
    const top = new THREE.Mesh(ctx.geo(new THREE.ConeGeometry(0.1, 0.18, 24)), ctx.mat({ color: '#aaa', metalness: 1, roughness: 0.2 }));
    top.rotation.x = Math.PI; top.position.set(0, 0.86, ctx.endZ + 0.75); ctx.scene.add(top);
    ctx.anims.push((t, dt) => { top.rotation.y += dt * 18; top.rotation.z = Math.PI + Math.sin(t * 2) * 0.05; });
  },
  birds() {},
  // ——— Fiestas y creencias ———
  xmastree(ctx) {
    const green = ctx.mat({ color: '#1f6f3a', roughness: 0.8 });
    const balls = ['#e63946', '#ffd166', '#4cc9f0', '#f1faee'];
    const bulbs = [];
    [-1, 1].forEach((s) => {
      const g = new THREE.Group();
      const trunk = new THREE.Mesh(ctx.geo(new THREE.CylinderGeometry(0.1, 0.12, 0.4, 10)), ctx.mat({ color: '#5a3a1e' })); trunk.position.y = 0.2; g.add(trunk);
      [[0.95, 1.1, 0.75], [0.75, 0.95, 1.35], [0.52, 0.8, 1.9]].forEach(([r, h, y]) => { const c = new THREE.Mesh(ctx.geo(new THREE.ConeGeometry(r, h, 18)), green); c.position.y = y; g.add(c); });
      for (let i = 0; i < 22; i++) {
        const y = 0.55 + (i / 22) * 1.6, r = 0.85 * (1 - (y - 0.4) / 2.0) + 0.04, a = i * 2.4;
        const b = new THREE.Mesh(ctx.geo(new THREE.SphereGeometry(0.05, 10, 8)), basic(ctx, { color: balls[i % 4] }));
        b.position.set(Math.cos(a) * r, y, Math.sin(a) * r); g.add(b); bulbs.push(b);
      }
      const star = new THREE.Mesh(ctx.geo(new THREE.OctahedronGeometry(0.16)), basic(ctx, { color: '#ffd700' })); star.position.y = 2.45; g.add(star);
      g.position.set(s * (ctx.W - 1.3), 0, ctx.endZ + 1.2); ctx.scene.add(g);
      const l = new THREE.PointLight('#ffcf7a', 2, 4); l.position.set(s * (ctx.W - 1.3), 2, ctx.endZ + 1.8); ctx.scene.add(l);
      ctx.anims.push((t) => { star.rotation.y = t; });
    });
    ctx.anims.push((t) => { bulbs.forEach((b, i) => { b.visible = Math.sin(t * 3 + i * 1.7) > -0.6; }); });
  },
  garland(ctx) {
    const cols = ctx.theme.garland || ['#ff3b3b', '#ffd166', '#06d6a0', '#4cc9f0'];
    const pts = [];
    const H = ctx.H - 0.28, n = ctx.low ? 18 : 34;
    [-1, 1].forEach((s) => { for (let i = 0; i < n; i++) { const z = ctx.startZ - 0.5 - (i / (n - 1)) * (ctx.startZ - ctx.endZ - 1); pts.push(new THREE.Vector3(s * (ctx.W - 0.06), H - Math.abs(Math.sin(i * 0.9)) * 0.18, z)); } });
    for (let i = 0; i < n; i++) pts.push(new THREE.Vector3(-ctx.W + 0.5 + (i / (n - 1)) * (ctx.W * 2 - 1), H - 0.05 - Math.abs(Math.sin(i * 0.9)) * 0.18, ctx.endZ + 0.08));
    const geo = ctx.geo(new THREE.SphereGeometry(0.045, 8, 6));
    const groups = cols.map((c) => { const m = new THREE.InstancedMesh(geo, basic(ctx, { color: c }), Math.ceil(pts.length / cols.length)); m.count = 0; return m; });
    const mtx = new THREE.Matrix4();
    pts.forEach((p, i) => { const m = groups[i % cols.length]; mtx.setPosition(p); m.setMatrixAt(m.count++, mtx); });
    groups.forEach((m) => { m.instanceMatrix.needsUpdate = true; ctx.scene.add(m); });
    ctx.anims.push((t) => { groups.forEach((m, k) => { m.visible = Math.sin(t * 2.2 + k * 1.6) > -0.5; }); });
  },
  pumpkins(ctx) {
    const orange = ctx.mat({ color: '#f77f00', roughness: 0.6 }); const stem = ctx.mat({ color: '#3a5a1a' });
    const face = basic(ctx, { color: '#ffd166' });
    const spots = [];
    [-1, 1].forEach((s) => [0, 1, 2].forEach((k) => spots.push(new THREE.Vector3(s * (ctx.W - 0.9 - k * 0.55), 0, ctx.endZ + 0.8 + (k % 2) * 0.5))));
    spots.forEach((p, i) => {
      const g = new THREE.Group(); const sc = 0.8 + (i % 3) * 0.25;
      const body = new THREE.Mesh(ctx.geo(new THREE.SphereGeometry(0.28, 16, 12)), orange); body.scale.set(1.2, 0.85, 1.1); body.position.y = 0.24; g.add(body);
      const st = new THREE.Mesh(ctx.geo(new THREE.CylinderGeometry(0.03, 0.04, 0.12, 6)), stem); st.position.y = 0.52; g.add(st);
      [-0.1, 0.1].forEach((x) => { const e = new THREE.Mesh(ctx.geo(new THREE.CircleGeometry(0.05, 3)), face); e.position.set(x, 0.3, 0.31); g.add(e); });
      const mouth = new THREE.Mesh(ctx.geo(new THREE.PlaneGeometry(0.22, 0.05)), face); mouth.position.set(0, 0.17, 0.3); g.add(mouth);
      g.scale.setScalar(sc); g.position.copy(p); g.rotation.y = -p.x * 0.15; ctx.scene.add(g);
    });
    const l = new THREE.PointLight('#ff8c1a', 3, 5); l.position.set(0, 1, ctx.endZ + 1.5); ctx.scene.add(l);
    ctx.anims.push((t) => { l.intensity = 2.6 + Math.sin(t * 9) * 0.3 + Math.random() * 0.3; });
  },
  hearts(ctx) {
    const sh = new THREE.Shape(); sh.moveTo(0, -0.3); sh.bezierCurveTo(-0.45, 0, -0.25, 0.32, 0, 0.14); sh.bezierCurveTo(0.25, 0.32, 0.45, 0, 0, -0.3);
    const geo = ctx.geo(new THREE.ShapeGeometry(sh));
    const cols = ['#ff4d6d', '#ff8fa3', '#c9184a'];
    const hs = [];
    for (let i = 0; i < (ctx.low ? 8 : 16); i++) {
      const m = new THREE.Mesh(geo, basic(ctx, { color: cols[i % 3], side: THREE.DoubleSide, transparent: true, opacity: 0.9 }));
      const side = i % 2 ? 1 : -1;
      m.position.set(side * (ctx.W - 0.12), ctx.H - 0.75 + Math.random() * 0.35, ctx.startZ - 1 - Math.random() * (ctx.startZ - ctx.endZ - 2));
      m.rotation.y = side * -Math.PI / 2; m.scale.setScalar(0.32 + Math.random() * 0.2); ctx.scene.add(m); hs.push([m, m.position.y, Math.random() * 6]);
    }
    ctx.anims.push((t) => { hs.forEach(([m, y, o]) => { m.position.y = y + Math.sin(t + o) * 0.08; }); });
  },
  papelpicado(ctx) {
    const cols = ctx.theme.garland || ['#ff006e', '#ffbe0b', '#3a86ff', '#8338ec', '#06d6a0', '#fb5607'];
    const geo = ctx.geo(new THREE.PlaneGeometry(0.34, 0.42));
    const rows = ctx.low ? 3 : 5, per = Math.floor((ctx.W * 2 - 0.6) / 0.42);
    for (let r = 0; r < rows; r++) {
      const z = ctx.startZ - 1.5 - r * ((ctx.startZ - ctx.endZ - 2) / Math.max(1, rows - 1));
      for (let i = 0; i < per; i++) {
        const m = new THREE.Mesh(geo, basic(ctx, { color: cols[(i + r) % cols.length], side: THREE.DoubleSide, transparent: true, opacity: 0.92 }));
        m.position.set(-ctx.W + 0.5 + i * 0.42, ctx.H - 0.45 - Math.sin((i / per) * Math.PI) * 0.25, z); ctx.scene.add(m);
      }
    }
  },
  lanterns(ctx) {
    const red = ctx.mat({ color: '#d62828', emissive: '#d62828', emissiveIntensity: 0.6, roughness: 0.5 });
    const gold = ctx.mat({ color: '#ffd166', metalness: 0.6, roughness: 0.3 });
    const ls = [];
    const n = ctx.low ? 6 : 10;
    for (let i = 0; i < n; i++) {
      const g = new THREE.Group();
      const b = new THREE.Mesh(ctx.geo(new THREE.SphereGeometry(0.22, 14, 10)), red); b.scale.set(1, 0.8, 1); g.add(b);
      [-0.17, 0.17].forEach((y) => { const c = new THREE.Mesh(ctx.geo(new THREE.CylinderGeometry(0.1, 0.1, 0.05, 12)), gold); c.position.y = y; g.add(c); });
      const s = i % 2 ? 1 : -1;
      g.position.set(s * (ctx.W - 1.1), ctx.H - 0.7, ctx.startZ - 1 - Math.floor(i / 2) * ((ctx.startZ - ctx.endZ - 2) / Math.ceil(n / 2)));
      ctx.scene.add(g); ls.push(g);
    }
    ctx.anims.push((t) => { ls.forEach((g, i) => { g.rotation.z = Math.sin(t * 1.2 + i) * 0.06; }); });
  },
  stainedglass(ctx) {
    const c = document.createElement('canvas'); c.width = 256; c.height = 512; const x = c.getContext('2d');
    const cols = ctx.theme.glass || ['#1d4ed8', '#dc2626', '#facc15', '#16a34a', '#9333ea', '#0ea5e9'];
    x.fillStyle = '#111'; x.fillRect(0, 0, 256, 512);
    for (let i = 0; i < 60; i++) { x.fillStyle = cols[i % cols.length]; x.beginPath(); const px = (i * 53) % 256, py = 130 + ((i * 97) % 382); x.moveTo(px, py); x.lineTo(px + 50, py + 20); x.lineTo(px + 20, py + 60); x.closePath(); x.fill(); }
    x.fillStyle = cols[2]; x.beginPath(); x.arc(128, 130, 90, 0, Math.PI * 2); x.fill();
    x.fillStyle = cols[0]; x.beginPath(); x.arc(128, 130, 60, 0, Math.PI * 2); x.fill();
    x.strokeStyle = '#111'; x.lineWidth = 8; for (let i = 0; i < 12; i++) { x.beginPath(); x.moveTo(128, 130); x.lineTo(128 + Math.cos(i * 0.52) * 90, 130 + Math.sin(i * 0.52) * 90); x.stroke(); }
    x.globalCompositeOperation = 'destination-in'; x.beginPath(); x.moveTo(0, 512); x.lineTo(0, 128); x.arc(128, 128, 128, Math.PI, 0); x.lineTo(256, 512); x.fill();
    const tex = ctx.tex(c, 1);
    const geo = ctx.geo(new THREE.PlaneGeometry(1.1, 2.2));
    [-1, 1].forEach((s) => {
      const m = new THREE.Mesh(geo, basic(ctx, { map: tex, transparent: true })); m.position.set(s * (ctx.W - 1.4), ctx.H / 2 + 0.3, ctx.endZ + 0.06); ctx.scene.add(m);
      const l = new THREE.PointLight(cols[s > 0 ? 1 : 0], 1.6, 4); l.position.set(s * (ctx.W - 1.4), ctx.H / 2, ctx.endZ + 1); ctx.scene.add(l);
    });
  },
};
