// Escenas 3D pequeñas para fondos: «counter» (el mostrador de Pato elige) y «home» (el living de Mi Casa).
// Livianas: pocas mallas, texturas pintadas en canvas, luz cálida y una cámara que se mueve apenas con el puntero.
import * as THREE from 'three';

const cv = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); return c; };

const VHS_T = ['Casablanca', 'Metrópolis', 'Nosferatu', 'Tiempos modernos', 'El chico', 'King Kong', 'Drácula', 'Frankenstein', 'La diligencia', 'El maquinista', 'Luces de la ciudad', 'El gran dictador', 'Psicosis', 'Vértigo', 'Rebecca', 'Laura', 'Gilda', 'Sabrina', 'Charada', 'El halcón maltés', 'Fantasía', 'Pinocho', 'Dumbo', 'Bambi'];

export class Room3D {
  constructor(el, { kind = 'counter', duck, posters = [], frame } = {}) {
    this.el = el; this.kind = kind; this.frame = frame; this.disp = []; this.anims = [];
    const r = (this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' }));
    r.setPixelRatio(Math.min(devicePixelRatio, 1.75)); r.outputColorSpace = THREE.SRGBColorSpace; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.15;
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
    el.appendChild(r.domElement); r.domElement.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block';
    this.scene = new THREE.Scene(); this.camera = new THREE.PerspectiveCamera(42, 1, 0.1, 60);
    this.ptr = { x: 0, y: 0 };
    this.onMove = (e) => { const b = el.getBoundingClientRect(); this.ptr.x = ((e.clientX - b.left) / b.width - 0.5) * 2; this.ptr.y = ((e.clientY - b.top) / b.height - 0.5) * 2; };
    addEventListener('pointermove', this.onMove);
    if (kind === 'counter') this.counter(duck); else this.home(posters, duck);
    this.ro = new ResizeObserver(() => this.resize()); this.ro.observe(el); this.resize();
    this.clock = new THREE.Clock(); this.loop = this.loop.bind(this); this.raf = requestAnimationFrame(this.loop);
  }
  tex(c, rep) { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); } this.disp.push(t); return t; }
  mat(o, k = 'std') { const m = k === 'basic' ? new THREE.MeshBasicMaterial(o) : k === 'phys' ? new THREE.MeshPhysicalMaterial(o) : new THREE.MeshStandardMaterial(o); this.disp.push(m); return m; }
  mesh(geo, mat, x = 0, y = 0, z = 0, parent = this.scene) { this.disp.push(geo); const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; parent.add(m); return m; }
  stripes(a, b, n = 8, vertical = true) { return this.tex(cv(256, 256, (x, w, h) => { for (let i = 0; i < n; i++) { x.fillStyle = i % 2 ? b : a; vertical ? x.fillRect((i * w) / n, 0, w / n + 1, h) : x.fillRect(0, (i * h) / n, w, h / n + 1); } })); }
  popcorn(parent, x, y, z, rw, n = 26) {
    const g = new THREE.IcosahedronGeometry(0.045, 0); this.disp.push(g);
    const m = this.mat({ color: '#fff1c8', roughness: 0.9 }); const inst = new THREE.InstancedMesh(g, m, n); const o = new THREE.Object3D();
    for (let i = 0; i < n; i++) { const a = Math.random() * Math.PI * 2, rr = Math.random() * rw; o.position.set(x + Math.cos(a) * rr, y + Math.random() * 0.1 + (rw - rr) * 0.5, z + Math.sin(a) * rr); o.rotation.set(Math.random() * 3, Math.random() * 3, 0); o.scale.setScalar(0.8 + Math.random() * 0.6); o.updateMatrix(); inst.setMatrixAt(i, o.matrix); }
    inst.castShadow = true; parent.add(inst); return inst;
  }
  floorChecker(a, b, rep) { return this.tex(cv(256, 256, (x, w, h) => { x.fillStyle = a; x.fillRect(0, 0, w, h); x.fillStyle = b; x.fillRect(0, 0, w / 2, h / 2); x.fillRect(w / 2, h / 2, w / 2, h / 2); }), rep); }

  // ——— Mostrador de cine con Pato detrás ———
  counter(duck) {
    const S = this.scene; S.fog = new THREE.Fog('#1a0509', 7, 16);
    this.camera.position.set(0, 1.75, 5.2); this.look = new THREE.Vector3(0, 1.45, 0);
    // piso damero y pared con pana roja
    this.mesh(new THREE.PlaneGeometry(30, 20), this.mat({ map: this.floorChecker('#e9dcc0', '#7a0d1b', [14, 10]), roughness: 0.35, metalness: 0.1 }), 0, 0, 0).rotation.x = -Math.PI / 2;
    const wall = this.tex(cv(512, 512, (x, w, h) => { const g = x.createLinearGradient(0, 0, w, 0); for (let i = 0; i <= 16; i++) g.addColorStop(i / 16, i % 2 ? '#5c0a16' : '#86142a'); x.fillStyle = g; x.fillRect(0, 0, w, h); }), [4, 1]);
    this.mesh(new THREE.PlaneGeometry(30, 8), this.mat({ map: wall, roughness: 0.8 }), 0, 4, -2.6);
    // telones a los lados (cilindros ondulados)
    [-1, 1].forEach((sd) => { const c = this.mesh(new THREE.CylinderGeometry(0.9, 1.1, 7, 40, 1, true, 0, Math.PI), this.mat({ map: this.stripes('#9b0f24', '#5a0612', 20), side: THREE.DoubleSide, roughness: 0.7 }), sd * 4.3, 3.5, -1.6); c.rotation.y = sd > 0 ? Math.PI / 2 : -Math.PI / 2; });
    // menú luminoso de fondo
    const menu = this.tex(cv(1024, 360, (x, w, h) => { x.fillStyle = '#16060a'; x.fillRect(0, 0, w, h); x.strokeStyle = '#ffd25a'; x.lineWidth = 10; x.strokeRect(12, 12, w - 24, h - 24); x.fillStyle = '#ffd25a'; x.font = '700 110px "Bebas Neue", Impact, sans-serif'; x.textAlign = 'center'; x.fillText('PATO ELIGE', w / 2, 150); x.font = '600 44px Inter, sans-serif'; x.fillStyle = '#ffe9c4'; x.fillText('Pochoclo · Refrescos · Recomendaciones', w / 2, 240); x.fillStyle = '#ff8fa3'; x.fillText('¡Gratis, de Pato!', w / 2, 305); }));
    this.mesh(new THREE.BoxGeometry(3.3, 1.16, 0.08), this.mat({ color: '#b8892d', metalness: 0.8, roughness: 0.3 }), 0, 3.55, -2.5);
    this.mesh(new THREE.PlaneGeometry(3.16, 1.05), this.mat({ map: menu, toneMapped: false }, 'basic'), 0, 3.55, -2.45);
    // bombitas alrededor del cartel que titilan
    const bulbG = new THREE.SphereGeometry(0.045, 10, 8); this.disp.push(bulbG); const bulbs = [];
    for (let i = 0; i < 34; i++) { const t = i / 34; const per = 2 * (3.3 + 1.16); let d = t * per, px, py; if (d < 3.3) { px = -1.65 + d; py = 4.13; } else if ((d -= 3.3) < 1.16) { px = 1.65; py = 4.13 - d; } else if ((d -= 1.16) < 3.3) { px = 1.65 - d; py = 2.97; } else { d -= 3.3; px = -1.65; py = 2.97 + d; } const b = new THREE.Mesh(bulbG, this.mat({ color: '#fff2b0', emissive: '#ffcc55', emissiveIntensity: 2 })); b.position.set(px, py, -2.42); S.add(b); bulbs.push(b); }
    this.anims.push((t) => bulbs.forEach((b, i) => { b.material.emissiveIntensity = ((i + Math.floor(t * 4)) % 2) ? 2.6 : 0.4; }));
    // Pato detrás del mostrador (imagen recortada sobre un plano)
    if (duck) new THREE.TextureLoader().load(duck, (t) => { t.colorSpace = THREE.SRGBColorSpace; this.disp.push(t); const a = t.image.width / t.image.height, H = 2.3; const m = this.mesh(new THREE.PlaneGeometry(H * a, H), this.mat({ map: t, transparent: true, alphaTest: 0.05, roughness: 1 }), -0.55, H / 2 + 0.35, -0.75); m.castShadow = false; this.duck = m; });
    // mostrador: frente a rayas, tapa de madera, vitrina de vidrio con golosinas
    const front = this.tex(cv(512, 256, (x, w, h) => { for (let i = 0; i < 16; i++) { x.fillStyle = i % 2 ? '#f4ead2' : '#b3122a'; x.fillRect((i * w) / 16, 0, w / 16 + 1, h); } x.fillStyle = 'rgba(0,0,0,.25)'; x.fillRect(0, h - 26, w, 26); x.fillStyle = '#ffd25a'; x.fillRect(0, 0, w, 10); }));
    this.mesh(new THREE.BoxGeometry(4.6, 1.05, 1.0), [this.mat({ color: '#7a0d1b' }), this.mat({ color: '#7a0d1b' }), this.mat({ color: '#7a0d1b' }), this.mat({ color: '#7a0d1b' }), this.mat({ map: front, roughness: 0.6 }), this.mat({ color: '#7a0d1b' })], 0, 0.525, 0);
    this.mesh(new THREE.BoxGeometry(4.8, 0.09, 1.15), this.mat({ color: '#b07a3e', roughness: 0.35, metalness: 0.05 }), 0, 1.09, 0);
    const glass = this.mat({ color: '#ffffff', transmission: 0.9, roughness: 0.05, thickness: 0.2, transparent: true, opacity: 0.35 }, 'phys');
    this.mesh(new THREE.BoxGeometry(1.9, 0.55, 0.7), glass, 0.9, 1.41, 0);
    // golosinas de cine: cajitas con nombre, de frente, en dos estantes de la vitrina
    const CANDY = [['GOMITAS', '#e8336a', '#ffe14d'], ['CHOCOLATE', '#5a2d14', '#ffd9a0'], ['MANÍ', '#ffb627', '#7a1a0a'], ['CARAMELOS', '#2a8bd8', '#ffffff'], ['MENTA', '#1fa36a', '#eaffef'], ['REGALIZ', '#b3122a', '#ffffff'], ['TURRÓN', '#f2e6c8', '#8a3a12'], ['CHICLES', '#c050d8', '#ffffff']];
    const box = (nm, bg, fg) => this.tex(cv(128, 176, (x, w, h) => { x.fillStyle = bg; x.fillRect(0, 0, w, h); x.fillStyle = 'rgba(255,255,255,.25)'; x.fillRect(0, 0, w, 18); x.fillRect(0, h - 18, w, 18); x.save(); x.translate(w / 2, h / 2); x.rotate(-Math.PI / 2); x.fillStyle = fg; let fs = 40; x.font = `800 ${fs}px Inter, sans-serif`; while (x.measureText(nm).width > h - 30 && fs > 16) { fs -= 2; x.font = `800 ${fs}px Inter, sans-serif`; } x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(nm, 0, 0); x.restore(); }));
    for (let r = 0; r < 2; r++) for (let i = 0; i < 6; i++) { const [nm, bg, fg] = CANDY[(i + r * 3) % CANDY.length]; const side = this.mat({ color: bg, roughness: 0.4 }); const c = this.mesh(new THREE.BoxGeometry(0.2, 0.27, 0.06), [side, side, side, side, this.mat({ map: box(nm, bg, fg), roughness: 0.35 }), side], 0.32 + i * 0.235, 1.28 + r * 0.25, 0.12 - r * 0.18); c.rotation.y = (Math.random() - 0.5) * 0.15; }
    const tag = this.tex(cv(512, 96, (x, w, h) => { x.fillStyle = '#16060a'; x.fillRect(0, 0, w, h); x.fillStyle = '#ffd25a'; x.font = '700 64px "Bebas Neue", Impact, sans-serif'; x.textAlign = 'center'; x.fillText('GOLOSINAS', w / 2, 72); }));
    this.mesh(new THREE.PlaneGeometry(0.9, 0.17), this.mat({ map: tag, toneMapped: false }, 'basic'), 0.9, 1.78, 0.36);
    const vl = new THREE.PointLight('#ffd9a0', 2.2, 2.2, 2); vl.position.set(0.9, 1.55, 0); S.add(vl);
    // baldes de pochoclo y vaso
    const stripesT = this.stripes('#ffffff', '#e3122d', 12);
    [[-1.65, 0.24, 1], [-1.2, 0.18, 0.8]].forEach(([x, rw, s]) => { const b = this.mesh(new THREE.CylinderGeometry(rw, rw * 0.75, 0.55 * s, 24, 1, true), this.mat({ map: stripesT, side: THREE.DoubleSide }), x, 1.14 + 0.275 * s, 0.15); this.popcorn(this.scene, x, 1.14 + 0.55 * s, 0.15, rw * 0.95, 40); b.rotation.y = 0.3; });
    this.mesh(new THREE.CylinderGeometry(0.12, 0.1, 0.38, 20), this.mat({ color: '#1d6fe0', roughness: 0.3 }), -0.75, 1.33, 0.3);
    this.mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.35, 8), this.mat({ color: '#ffffff' }), -0.72, 1.6, 0.3).rotation.z = 0.2;
    // máquina de pochoclo con luz
    const mg = new THREE.Group(); mg.position.set(2.05, 1.14, -0.15); S.add(mg);
    this.mesh(new THREE.BoxGeometry(0.75, 0.12, 0.6), this.mat({ color: '#b3122a' }), 0, 0.06, 0, mg);
    this.mesh(new THREE.BoxGeometry(0.75, 0.85, 0.6), glass, 0, 0.55, 0, mg);
    this.mesh(new THREE.BoxGeometry(0.8, 0.16, 0.65), this.mat({ color: '#b3122a' }), 0, 1.04, 0, mg);
    this.popcorn(mg, 0, 0.14, 0, 0.3, 80);
    const ml = new THREE.PointLight('#ffcf6b', 2.5, 2, 2); ml.position.set(0, 0.8, 0); mg.add(ml);
    this.anims.push((t) => { ml.intensity = 2.2 + Math.sin(t * 7) * 0.4; });
    // luces
    S.add(new THREE.HemisphereLight('#ffd9b0', '#2a0610', 0.55));
    const key = new THREE.SpotLight('#ffe2b0', 60, 14, 0.55, 0.5, 1.4); key.position.set(0.5, 6, 3.2); key.target.position.set(0, 1, 0); key.castShadow = true; key.shadow.mapSize.set(1024, 1024); S.add(key, key.target);
    const rim = new THREE.PointLight('#ff6a8a', 6, 8, 2); rim.position.set(-3, 2.5, -1.5); S.add(rim);
    this.anims.push((t) => { if (this.duck) { this.duck.position.y = 1.5 + Math.sin(t * 2.2) * 0.025; this.duck.rotation.z = Math.sin(t * 1.3) * 0.02; } });
  }

  // ——— Living de Mi Casa: sofá, tele prendida, estante con cintas, lámpara y ventana de noche ———
  home(posters, duck) {
    const S = this.scene; S.fog = new THREE.Fog('#120a10', 8, 18);
    this.camera.position.set(0, 1.7, 5.6); this.look = new THREE.Vector3(0, 1.4, 0);
    const wood = this.tex(cv(512, 512, (x, w, h) => { for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? '#6b4426' : '#7a4e2c'; x.fillRect(0, (i * h) / 8, w, h / 8); x.fillStyle = 'rgba(0,0,0,.18)'; x.fillRect(0, (i * h) / 8, w, 2); } }), [6, 6]);
    this.mesh(new THREE.PlaneGeometry(24, 18), this.mat({ map: wood, roughness: 0.55 }), 0, 0, 0).rotation.x = -Math.PI / 2;
    const paper = this.tex(cv(256, 256, (x, w, h) => { x.fillStyle = '#3c2a3c'; x.fillRect(0, 0, w, h); x.fillStyle = 'rgba(255,220,180,.06)'; for (let i = 0; i < 8; i++) x.fillRect(i * 32, 0, 14, h); }), [8, 3]);
    this.mesh(new THREE.PlaneGeometry(24, 8), this.mat({ map: paper, roughness: 0.9 }), 0, 4, -3);
    // cuadros de cine en la pared (en lugar de ventana)
    [[-3.2, '#b3122a', 'CINE'], [-1.9, '#1d4fa8', 'PATO']].forEach(([x, c, t]) => { const tx = this.tex(cv(256, 340, (g, w, h) => { g.fillStyle = c; g.fillRect(0, 0, w, h); g.fillStyle = '#ffd25a'; g.font = '700 84px "Bebas Neue", Impact, sans-serif'; g.textAlign = 'center'; g.fillText(t, w / 2, h / 2 + 30); g.strokeStyle = '#ffd25a'; g.lineWidth = 8; g.strokeRect(16, 16, w - 32, h - 32); })); this.mesh(new THREE.BoxGeometry(1.0, 1.32, 0.05), this.mat({ color: '#2a1a10' }), x, 2.7, -2.96); this.mesh(new THREE.PlaneGeometry(0.88, 1.2), this.mat({ map: tx, roughness: 0.6 }), x, 2.7, -2.93); });
    // estante con cintas (portadas reales si hay)
    const shelfM = this.mat({ color: '#5a3a22', roughness: 0.6 });
    this.mesh(new THREE.BoxGeometry(3.6, 0.08, 0.4), shelfM, 1.3, 2.3, -2.8); this.mesh(new THREE.BoxGeometry(3.6, 0.08, 0.4), shelfM, 1.3, 3.1, -2.8);
    const cols = ['#b3122a', '#1d4fa8', '#1a7a3a', '#7a1aa8', '#d97a12', '#222'];
    const loader = new THREE.TextureLoader(); loader.setCrossOrigin('anonymous');
    for (let r = 0; r < 2; r++) for (let i = 0; i < 12; i++) {
      const p = posters[r * 12 + i];
      // sin portada: lomo de VHS negro con etiqueta y título, como en un videoclub
      const nm = VHS_T[(r * 12 + i) % VHS_T.length], lc = cols[(i + r) % 6];
      const m = this.mat({ map: this.tex(cv(64, 112, (x, w, h) => { x.fillStyle = '#111'; x.fillRect(0, 0, w, h); x.fillStyle = lc; x.fillRect(6, 10, w - 12, h - 20); x.fillStyle = '#fff'; x.fillRect(6, 10, w - 12, 12); x.fillStyle = '#111'; x.font = '700 9px Inter, sans-serif'; x.textAlign = 'center'; x.fillText('VHS', w / 2, 20); x.save(); x.translate(w / 2 + 4, h / 2 + 8); x.rotate(-Math.PI / 2); x.fillStyle = '#fff'; let fs = 14; x.font = `700 ${fs}px Inter, sans-serif`; while (x.measureText(nm).width > h - 40 && fs > 7) { fs--; x.font = `700 ${fs}px Inter, sans-serif`; } x.fillText(nm, 0, 0); x.restore(); })), roughness: 0.5 });
      if (p) loader.load(p, (t) => { t.colorSpace = THREE.SRGBColorSpace; this.disp.push(t); m.map = t; m.color.set('#fff'); m.needsUpdate = true; }, undefined, () => {});
      this.mesh(new THREE.BoxGeometry(0.22, 0.36, 0.06), m, -0.2 + i * 0.26, 2.52 + r * 0.8, -2.68).rotation.y = (Math.random() - 0.5) * 0.08;
    }
    // Pato en su sillón de cine, apoyado en el piso (con sombra), en vez de flotar
    const sh = this.tex(cv(128, 64, (x, w, h) => { const g = x.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, w / 2); g.addColorStop(0, 'rgba(0,0,0,.65)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h); }));
    const shadow = this.mesh(new THREE.PlaneGeometry(2.2, 0.9), this.mat({ map: sh, transparent: true, depthWrite: false }, 'basic'), 0.2, 0.02, 0.9); shadow.rotation.x = -Math.PI / 2; shadow.castShadow = false;
    if (duck) new THREE.TextureLoader().load(duck, (t) => { t.colorSpace = THREE.SRGBColorSpace; this.disp.push(t); const img = t.image; const a = img.width / img.height, H = 2.0; const m = this.mesh(new THREE.PlaneGeometry(H * a, H), this.mat({ map: t, transparent: true, alphaTest: 0.05, roughness: 1 }), 0.2, H / 2 - 0.02, 0.9); m.castShadow = false; this.duck = m; });
    this.anims.push((t) => { if (this.duck) this.duck.rotation.y = Math.sin(t * 0.4) * 0.04; });
    // alfombra
    this.mesh(new THREE.CircleGeometry(2.3, 40), this.mat({ map: this.stripes('#5a1a3a', '#7a2a4a', 10, false), roughness: 1 }), 0.3, 0.01, 0.2).rotation.x = -Math.PI / 2;
    // tele retro prendida con estática suave
    const tv = new THREE.Group(); tv.position.set(2.4, 0, -1.6); tv.rotation.y = -0.5; S.add(tv);
    this.mesh(new THREE.BoxGeometry(1.4, 0.5, 0.7), this.mat({ color: '#4a2e1a' }), 0, 0.25, 0, tv);
    this.mesh(new THREE.BoxGeometry(1.3, 1.0, 0.9), this.mat({ color: '#6b4426', roughness: 0.5 }), 0, 1.0, 0, tv);
    const sc = document.createElement('canvas'); sc.width = 128; sc.height = 96; const sx = sc.getContext('2d'); const st = this.tex(sc);
    this.mesh(new THREE.PlaneGeometry(0.95, 0.72), this.mat({ map: st, toneMapped: false }, 'basic'), -0.1, 1.02, 0.46, tv);
    const tvl = new THREE.PointLight('#8ab4ff', 3, 4, 2); tvl.position.set(0, 1, 0.9); tv.add(tvl);
    let lastS = 0; this.anims.push((t) => { if (t - lastS < 0.08) return; lastS = t; const g = sx.createLinearGradient(0, 0, 128, 96); const hu = (t * 20) % 360; g.addColorStop(0, `hsl(${hu},60%,45%)`); g.addColorStop(1, `hsl(${(hu + 80) % 360},60%,30%)`); sx.fillStyle = g; sx.fillRect(0, 0, 128, 96); sx.fillStyle = 'rgba(0,0,0,.18)'; for (let y = 0; y < 96; y += 3) sx.fillRect(0, y, 128, 1); st.needsUpdate = true; tvl.intensity = 2.5 + Math.random() * 0.8; });
    // lámpara de pie
    this.mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.8, 8), this.mat({ color: '#c9a24a', metalness: 0.8, roughness: 0.3 }), -2.2, 0.9, 0.6);
    this.mesh(new THREE.CylinderGeometry(0.22, 0.35, 0.4, 24, 1, true), this.mat({ color: '#ffe2b0', emissive: '#ffb060', emissiveIntensity: 0.8, side: THREE.DoubleSide }), -2.2, 1.9, 0.6);
    const lamp = new THREE.PointLight('#ffc27a', 9, 7, 1.8); lamp.position.set(-2.2, 1.85, 0.6); lamp.castShadow = true; S.add(lamp);
    // mesa ratona con balde de pochoclo
    this.mesh(new THREE.BoxGeometry(1.2, 0.08, 0.6), this.mat({ color: '#4a2e1a' }), 0.3, 0.42, -0.2);
    [[-0.5, -0.4], [0.5, -0.4], [-0.5, 0], [0.5, 0]].forEach(([x, z]) => this.mesh(new THREE.BoxGeometry(0.06, 0.4, 0.06), this.mat({ color: '#3a2214' }), 0.3 + x, 0.2, -0.2 + z + 0.2));
    this.mesh(new THREE.CylinderGeometry(0.16, 0.12, 0.3, 20, 1, true), this.mat({ map: this.stripes('#fff', '#e3122d', 10), side: THREE.DoubleSide }), 0.1, 0.61, -0.2);
    this.popcorn(S, 0.1, 0.76, -0.2, 0.15, 28);
    S.add(new THREE.HemisphereLight('#d8c4ff', '#4a2a14', 1.1)); const fill = new THREE.SpotLight('#ffd9b0', 40, 14, 0.7, 0.6, 1.4); fill.position.set(1, 5, 4); fill.target.position.set(0.5, 1.5, -1); S.add(fill, fill.target);
  }
  // Encuadre: la escena entera (sin cortes) en la parte de la pantalla que le toca.
  // frame = { pc: [fx, fy], phone: [fx, fy] } → dónde queda el centro de la escena (0..1 del ancho y del alto).
  resize() {
    const w = this.el.clientWidth || 1, h = this.el.clientHeight || 1; this.renderer.setSize(w, h, false);
    const phone = w / h < 1.05; const [fx, fy] = (this.frame && (phone ? this.frame.phone : this.frame.pc)) || [0.5, 0.5];
    const F = this.kind === 'counter' ? { x: 0.15, y: 2.05, hw: 2.75, hh: 2.25 } : { x: 0.75, y: 1.55, hw: 2.45, hh: 1.75 };
    // imagen virtual más grande, con el centro de la escena donde queremos; mostramos solo nuestro recorte
    const fullW = 2 * Math.max(fx, 1 - fx) * w, fullH = 2 * Math.max(fy, 1 - fy) * h;
    const offX = fullW / 2 - fx * w, offY = fullH / 2 - fy * h;
    const fov = 40, t = Math.tan((fov * Math.PI) / 360);
    // distancia para que entre todo: el lado más corto disponible alrededor del centro manda
    const pxW = Math.min(fx, 1 - fx) * w * 0.94, pxH = Math.min(fy, 1 - fy) * h * 0.94;
    const dist = Math.max(4.6, (F.hw * fullH) / (2 * t * pxW), (F.hh * fullH) / (2 * t * pxH));
    this.camera.fov = fov; this.camera.aspect = fullW / fullH; this.camera.setViewOffset(fullW, fullH, offX, offY, w, h); this.camera.updateProjectionMatrix();
    this.look = new THREE.Vector3(F.x, F.y, 0); this.base = new THREE.Vector3(F.x, F.y + dist * 0.08, dist);
    this.amp = dist * 0.06; if (this.scene.fog) { this.scene.fog.near = dist + 3; this.scene.fog.far = dist + 14; }
  }
  loop() {
    this.raf = requestAnimationFrame(this.loop); if (document.hidden) return;
    const t = this.clock.getElapsedTime();
    this.anims.forEach((f) => f(t));
    const b = this.base; const A = this.amp || 0.3; this.camera.position.x += (b.x + this.ptr.x * A + Math.sin(t * 0.25) * A * 0.3 - this.camera.position.x) * 0.04; this.camera.position.y += (b.y - this.ptr.y * A * 0.4 - this.camera.position.y) * 0.04; this.camera.position.z = b.z;
    this.camera.lookAt(this.look); this.renderer.render(this.scene, this.camera);
  }
  dispose() { cancelAnimationFrame(this.raf); removeEventListener('pointermove', this.onMove); this.ro.disconnect(); this.disp.forEach((d) => d.dispose?.()); this.renderer.dispose(); this.renderer.forceContextLoss?.(); this.renderer.domElement.remove(); }
}
