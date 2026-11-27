// Partículas ambientales: polvo de proyector, lluvia, nieve, luciérnagas, pétalos, confeti, burbujas, estrellas, niebla, pájaros.
import * as THREE from 'three';

function dotTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
  const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.4, 'rgba(255,255,255,.5)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c);
}

const CFG = {
  dust: { n: 260, size: 0.025, color: '#fff3d6', opacity: 0.55, vy: [-0.02, 0.02], drift: 0.03 },
  rain: { n: 900, size: 0.02, color: '#a8c8ff', opacity: 0.5, vy: [-6, -4], streak: true },
  snow: { n: 500, size: 0.04, color: '#ffffff', opacity: 0.85, vy: [-0.4, -0.2], drift: 0.25 },
  fireflies: { n: 90, size: 0.06, color: '#d4ff6a', opacity: 0.9, vy: [-0.05, 0.05], drift: 0.2, blink: true },
  petals: { n: 160, size: 0.05, color: '#ffb7c5', opacity: 0.9, vy: [-0.35, -0.15], drift: 0.35 },
  confetti: { n: 260, size: 0.045, colors: ['#ff006e', '#ffbe0b', '#3a86ff', '#8338ec', '#06d6a0'], opacity: 0.95, vy: [-0.5, -0.25], drift: 0.3 },
  bubbles: { n: 140, size: 0.07, color: '#bde0fe', opacity: 0.5, vy: [0.15, 0.35], drift: 0.12 },
  stars: { n: 400, size: 0.03, color: '#ffffff', opacity: 0.9, vy: [0, 0], blink: true, ceiling: true },
  fog: { n: 40, size: 1.8, color: '#9aa0a6', opacity: 0.08, vy: [-0.01, 0.01], drift: 0.08, low: true },
  birds: { n: 18, size: 0.12, color: '#0a0a0a', opacity: 0.95, vy: [-0.05, 0.05], drift: 1.2, birds: true },
};

export function buildFx(ctx, name) {
  const c = CFG[name]; if (!c) return;
  const n = Math.round(c.n * (ctx.low ? 0.4 : 1));
  const W = ctx.W - 0.3, z0 = ctx.startZ, z1 = ctx.endZ;
  const pos = new Float32Array(n * 3); const vel = new Float32Array(n * 3); const col = new Float32Array(n * 3); const phase = new Float32Array(n);
  const tmp = new THREE.Color();
  for (let i = 0; i < n; i++) {
    pos[i * 3] = (Math.random() * 2 - 1) * W;
    pos[i * 3 + 1] = c.ceiling ? ctx.H - 0.05 - Math.random() * 0.1 : c.low ? 0.2 + Math.random() * 0.9 : Math.random() * ctx.H;
    pos[i * 3 + 2] = z1 + Math.random() * (z0 - z1);
    vel[i * 3 + 1] = c.vy[0] + Math.random() * (c.vy[1] - c.vy[0]);
    vel[i * 3] = (Math.random() - 0.5) * (c.drift || 0); vel[i * 3 + 2] = (Math.random() - 0.5) * (c.drift || 0);
    tmp.set(c.colors ? c.colors[i % c.colors.length] : c.color); col.set([tmp.r, tmp.g, tmp.b], i * 3); phase[i] = Math.random() * 10;
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const tex = dotTexture(); ctx.disposables.push(tex, geo);
  if (c.ceiling) {
    // cielo estrellado: el techo se vuelve noche
    ctx.scene.children.filter((o) => o.isMesh && o.position.y === ctx.H && o.rotation.x > 0).forEach((o) => { o.material.color.set('#05050f'); });
  }
  const mat = new THREE.PointsMaterial({ size: c.streak ? c.size * 2.5 : c.size, map: tex, vertexColors: true, transparent: true, opacity: c.opacity, depthWrite: false, blending: c.birds || name === 'fog' ? THREE.NormalBlending : THREE.AdditiveBlending, sizeAttenuation: true });
  if (c.birds) { mat.blending = THREE.NormalBlending; mat.map = birdTexture(); }
  ctx.disposables.push(mat);
  const pts = new THREE.Points(geo, mat); pts.frustumCulled = false; ctx.scene.add(pts);
  ctx.anims.push((t, dt) => {
    for (let i = 0; i < n; i++) {
      const k = i * 3;
      pos[k] += vel[k] * dt + (c.drift ? Math.sin(t * 0.7 + phase[i]) * dt * c.drift * 0.3 : 0);
      pos[k + 1] += vel[k + 1] * dt; pos[k + 2] += vel[k + 2] * dt;
      if (c.birds) { pos[k] = Math.sin(t * 0.4 + phase[i]) * W * 0.8; pos[k + 1] = ctx.H - 0.6 + Math.sin(t + phase[i]) * 0.3; pos[k + 2] = z1 + ((phase[i] * 3 + t * 0.8) % (z0 - z1)); }
      if (pos[k + 1] < 0) pos[k + 1] = ctx.H; if (pos[k + 1] > ctx.H) pos[k + 1] = 0;
      if (pos[k] < -W || pos[k] > W) vel[k] *= -1;
      if (pos[k + 2] < z1 || pos[k + 2] > z0) vel[k + 2] *= -1;
    }
    geo.attributes.position.needsUpdate = true;
    if (c.blink) mat.opacity = c.opacity * (0.75 + Math.sin(t * 2) * 0.25);
  });
}

function birdTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
  x.strokeStyle = '#000'; x.lineWidth = 5; x.beginPath(); x.moveTo(6, 26); x.quadraticCurveTo(20, 14, 32, 32); x.quadraticCurveTo(44, 14, 58, 26); x.stroke();
  return new THREE.CanvasTexture(c);
}
