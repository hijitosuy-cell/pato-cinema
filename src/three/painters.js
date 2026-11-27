// Texturas procedurales (canvas) para paredes y suelos de cada sala.
const S = 512;

export function canvas(w = S, h = S) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; return c;
}

function noise(ctx, w, h, a = 0.06) {
  const img = ctx.getImageData(0, 0, w, h); const d = img.data;
  for (let i = 0; i < d.length; i += 4) { const n = (Math.random() - 0.5) * 255 * a; d[i] += n; d[i + 1] += n; d[i + 2] += n; }
  ctx.putImageData(img, 0, 0);
}

export const PAINTERS = {
  plain(ctx, w, h, [a]) { ctx.fillStyle = a; ctx.fillRect(0, 0, w, h); noise(ctx, w, h, 0.04); },
  stripes(ctx, w, h, [a, b]) { ctx.fillStyle = a; ctx.fillRect(0, 0, w, h); ctx.fillStyle = b; for (let x = 0; x < w; x += w / 8) ctx.fillRect(x, 0, w / 16, h); noise(ctx, w, h, 0.03); },
  hstripes(ctx, w, h, [a, b]) { ctx.fillStyle = a; ctx.fillRect(0, 0, w, h); ctx.fillStyle = b; for (let y = 0; y < h; y += h / 6) ctx.fillRect(0, y, w, h / 12); },
  checker(ctx, w, h, [a, b]) { const n = 8, s = w / n; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { ctx.fillStyle = (x + y) % 2 ? a : b; ctx.fillRect(x * s, y * s, s, s); } noise(ctx, w, h, 0.03); },
  diamond(ctx, w, h, [a, b]) { ctx.fillStyle = a; ctx.fillRect(0, 0, w, h); ctx.fillStyle = b; const s = w / 4; for (let y = 0; y < 5; y++) for (let x = 0; x < 5; x++) { ctx.beginPath(); const cx = x * s, cy = y * s; ctx.moveTo(cx, cy - s / 2); ctx.lineTo(cx + s / 2, cy); ctx.lineTo(cx, cy + s / 2); ctx.lineTo(cx - s / 2, cy); ctx.fill(); } },
  // Alfombra hexagonal tipo hotel de montaña
  hexcarpet(ctx, w, h, [a, b, c]) {
    ctx.fillStyle = a; ctx.fillRect(0, 0, w, h);
    const r = w / 8; const hh = Math.sqrt(3) * r;
    ctx.lineWidth = r * 0.28;
    for (let row = -1; row < 6; row++) for (let col = -1; col < 6; col++) {
      const cx = col * r * 3 + (row % 2 ? r * 1.5 : 0); const cy = row * hh / 2 * 2;
      ctx.strokeStyle = b; hex(ctx, cx, cy, r); ctx.stroke();
      ctx.strokeStyle = c; hex(ctx, cx, cy, r * 0.45); ctx.stroke();
    }
    noise(ctx, w, h, 0.05);
  },
  zigzag(ctx, w, h, [a, b]) { ctx.fillStyle = a; ctx.fillRect(0, 0, w, h); ctx.fillStyle = b; const n = 8, s = w / n; for (let y = 0; y < n; y++) { ctx.beginPath(); for (let x = 0; x <= n; x++) { ctx.lineTo(x * s, y * s + (x % 2 ? s / 2 : 0)); } for (let x = n; x >= 0; x--) { ctx.lineTo(x * s, y * s + s / 2 + (x % 2 ? s / 2 : 0)); } ctx.fill(); } },
  deco(ctx, w, h, [a, b]) { ctx.fillStyle = a; ctx.fillRect(0, 0, w, h); ctx.strokeStyle = b; ctx.lineWidth = 3; const s = w / 4; for (let y = 0; y <= 4; y++) for (let x = 0; x <= 4; x++) { const cx = x * s + (y % 2 ? s / 2 : 0), cy = y * s * 0.75; for (let k = 1; k <= 4; k++) { ctx.beginPath(); ctx.arc(cx, cy, (s / 2) * (k / 4), Math.PI, 0); ctx.stroke(); } } },
  velvet(ctx, w, h, [a, b]) { const g = ctx.createLinearGradient(0, 0, w, 0); for (let i = 0; i <= 8; i++) g.addColorStop(i / 8, i % 2 ? a : b); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h); noise(ctx, w, h, 0.05); },
  blinds(ctx, w, h, [a, b]) { ctx.fillStyle = a; ctx.fillRect(0, 0, w, h); ctx.fillStyle = b; ctx.save(); ctx.translate(w / 2, h / 2); ctx.rotate(-0.35); for (let y = -h; y < h; y += h / 10) ctx.fillRect(-w, y, w * 2, h / 22); ctx.restore(); noise(ctx, w, h, 0.05); },
  wood(ctx, w, h, [a, b]) { ctx.fillStyle = a; ctx.fillRect(0, 0, w, h); for (let x = 0; x < w; x += w / 6) { ctx.fillStyle = b; ctx.fillRect(x, 0, 3, h); for (let i = 0; i < 18; i++) { ctx.strokeStyle = `rgba(0,0,0,${Math.random() * 0.15})`; ctx.beginPath(); const xx = x + Math.random() * w / 6; ctx.moveTo(xx, 0); ctx.bezierCurveTo(xx + 8, h / 3, xx - 8, h / 1.5, xx, h); ctx.stroke(); } } noise(ctx, w, h, 0.05); },
  brick(ctx, w, h, [a, b]) { ctx.fillStyle = b; ctx.fillRect(0, 0, w, h); const bh = h / 12, bw = w / 4; for (let y = 0; y < 12; y++) for (let x = -1; x < 5; x++) { ctx.fillStyle = shade(a, (Math.random() - 0.5) * 30); ctx.fillRect(x * bw + (y % 2 ? bw / 2 : 0) + 3, y * bh + 3, bw - 6, bh - 6); } noise(ctx, w, h, 0.06); },
  tatami(ctx, w, h, [a, b]) { ctx.fillStyle = a; ctx.fillRect(0, 0, w, h); ctx.strokeStyle = 'rgba(0,0,0,.08)'; for (let y = 0; y < h; y += 4) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); } ctx.fillStyle = b; ctx.fillRect(0, 0, w, 14); ctx.fillRect(0, h / 2, w, 14); ctx.fillRect(w / 2, 0, 14, h / 2); },
  shoji(ctx, w, h, [a, b]) { ctx.fillStyle = a; ctx.fillRect(0, 0, w, h); ctx.fillStyle = b; for (let i = 0; i <= 4; i++) { ctx.fillRect(i * w / 4 - 4, 0, 8, h); ctx.fillRect(0, i * h / 4 - 4, w, 8); } noise(ctx, w, h, 0.03); },
  grid(ctx, w, h, [a, b]) { ctx.fillStyle = a; ctx.fillRect(0, 0, w, h); ctx.strokeStyle = b; ctx.lineWidth = 3; ctx.shadowColor = b; ctx.shadowBlur = 10; for (let i = 0; i <= 8; i++) { ctx.beginPath(); ctx.moveTo(i * w / 8, 0); ctx.lineTo(i * w / 8, h); ctx.stroke(); ctx.beginPath(); ctx.moveTo(0, i * h / 8); ctx.lineTo(w, i * h / 8); ctx.stroke(); } },
  memphis(ctx, w, h, [a, b, c]) { ctx.fillStyle = a; ctx.fillRect(0, 0, w, h); for (let i = 0; i < 60; i++) { ctx.fillStyle = [b, c, '#fff'][i % 3]; ctx.save(); ctx.translate(Math.random() * w, Math.random() * h); ctx.rotate(Math.random() * 6); if (i % 4 === 0) ctx.fillRect(-10, -3, 20, 6); else if (i % 4 === 1) { ctx.beginPath(); ctx.arc(0, 0, 5, 0, 7); ctx.fill(); } else if (i % 4 === 2) { ctx.beginPath(); ctx.moveTo(0, -8); ctx.lineTo(8, 6); ctx.lineTo(-8, 6); ctx.fill(); } else { ctx.strokeStyle = b; ctx.lineWidth = 3; ctx.beginPath(); for (let k = 0; k < 4; k++) ctx.lineTo(k * 6, k % 2 ? 5 : -5); ctx.stroke(); } ctx.restore(); } },
  circles(ctx, w, h, [a, b, c]) { ctx.fillStyle = a; ctx.fillRect(0, 0, w, h); const s = w / 4; for (let y = 0; y < 5; y++) for (let x = 0; x < 5; x++) for (let k = 4; k > 0; k--) { ctx.fillStyle = k % 2 ? b : c; ctx.beginPath(); ctx.arc(x * s, y * s, (s / 2) * (k / 4), 0, 7); ctx.fill(); } },
  shag(ctx, w, h, [a, b]) { ctx.fillStyle = a; ctx.fillRect(0, 0, w, h); for (let i = 0; i < 4000; i++) { ctx.fillStyle = Math.random() > 0.5 ? b : shade(a, 25); ctx.fillRect(Math.random() * w, Math.random() * h, 2, 5); } },
  tile(ctx, w, h, [a, b]) { ctx.fillStyle = b; ctx.fillRect(0, 0, w, h); const n = 4, s = w / n; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { ctx.fillStyle = shade(a, (Math.random() - 0.5) * 12); ctx.fillRect(x * s + 2, y * s + 2, s - 4, s - 4); } },
  concrete(ctx, w, h, [a]) { ctx.fillStyle = a; ctx.fillRect(0, 0, w, h); noise(ctx, w, h, 0.12); ctx.strokeStyle = 'rgba(0,0,0,.25)'; ctx.strokeRect(0, 0, w, h); ctx.beginPath(); ctx.arc(w * 0.1, h * 0.1, 4, 0, 7); ctx.arc(w * 0.9, h * 0.9, 4, 0, 7); ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.fill(); },
  stars(ctx, w, h, [a, b]) { const g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, a); g.addColorStop(1, shade(a, 20)); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h); for (let i = 0; i < 160; i++) { ctx.fillStyle = b; ctx.globalAlpha = Math.random(); ctx.fillRect(Math.random() * w, Math.random() * h, 2, 2); } ctx.globalAlpha = 1; },
  clouds(ctx, w, h, [a, b]) { ctx.fillStyle = a; ctx.fillRect(0, 0, w, h); ctx.fillStyle = b; for (let i = 0; i < 14; i++) { const x = Math.random() * w, y = Math.random() * h; for (let k = 0; k < 5; k++) { ctx.beginPath(); ctx.arc(x + k * 18, y + Math.sin(k) * 8, 20 + Math.random() * 14, 0, 7); ctx.fill(); } } },
  grass(ctx, w, h, [a, b]) { ctx.fillStyle = a; ctx.fillRect(0, 0, w, h); for (let i = 0; i < 3000; i++) { ctx.fillStyle = Math.random() > 0.5 ? b : shade(a, 20); ctx.fillRect(Math.random() * w, Math.random() * h, 2, 6); } },
  sand(ctx, w, h, [a]) { ctx.fillStyle = a; ctx.fillRect(0, 0, w, h); noise(ctx, w, h, 0.15); },
  water(ctx, w, h, [a, b]) { ctx.fillStyle = a; ctx.fillRect(0, 0, w, h); ctx.strokeStyle = b; ctx.lineWidth = 2; for (let i = 0; i < 40; i++) { ctx.globalAlpha = Math.random() * 0.4; ctx.beginPath(); ctx.ellipse(Math.random() * w, Math.random() * h, 20 + Math.random() * 40, 6 + Math.random() * 10, 0, 0, 7); ctx.stroke(); } ctx.globalAlpha = 1; },
  newsprint(ctx, w, h, [a, b]) { ctx.fillStyle = a; ctx.fillRect(0, 0, w, h); ctx.fillStyle = b; for (let col = 0; col < 4; col++) { ctx.fillRect(col * w / 4 + 10, 14, w / 4 - 20, 18); for (let y = 44; y < h - 10; y += 9) ctx.fillRect(col * w / 4 + 10, y, (w / 4 - 20) * (0.6 + Math.random() * 0.4), 4); } noise(ctx, w, h, 0.05); },
  stone(ctx, w, h, [a, b]) { ctx.fillStyle = b; ctx.fillRect(0, 0, w, h); for (let y = 0; y < 6; y++) for (let x = -1; x < 4; x++) { ctx.fillStyle = shade(a, (Math.random() - 0.5) * 40); ctx.beginPath(); ctx.roundRect(x * w / 3 + (y % 2 ? w / 6 : 0) + 4, y * h / 6 + 4, w / 3 - 8, h / 6 - 8, 10); ctx.fill(); } noise(ctx, w, h, 0.08); },
  camo(ctx, w, h, [a, b, c]) { ctx.fillStyle = a; ctx.fillRect(0, 0, w, h); for (let i = 0; i < 40; i++) { ctx.fillStyle = i % 2 ? b : c; ctx.beginPath(); ctx.ellipse(Math.random() * w, Math.random() * h, 20 + Math.random() * 50, 10 + Math.random() * 30, Math.random() * 3, 0, 7); ctx.fill(); } },
  marquee(ctx, w, h, [a, b]) { ctx.fillStyle = a; ctx.fillRect(0, 0, w, h); ctx.fillStyle = b; ctx.shadowColor = b; ctx.shadowBlur = 12; for (let y = 32; y < h; y += 64) for (let x = 32; x < w; x += 64) { ctx.beginPath(); ctx.arc(x, y, 7, 0, 7); ctx.fill(); } },
  redcarpet(ctx, w, h, [a, b]) { ctx.fillStyle = a; ctx.fillRect(0, 0, w, h); noise(ctx, w, h, 0.08); ctx.fillStyle = b; ctx.fillRect(0, 0, w * 0.04, h); ctx.fillRect(w * 0.96, 0, w * 0.04, h); },
  damask(ctx, w, h, [a, b]) { ctx.fillStyle = a; ctx.fillRect(0, 0, w, h); ctx.fillStyle = b; const s = w / 3; for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { const cx = x * s + (y % 2 ? s / 2 : 0), cy = y * s; ctx.save(); ctx.translate(cx, cy); for (let k = 0; k < 4; k++) { ctx.rotate(Math.PI / 2); ctx.beginPath(); ctx.ellipse(0, s * 0.18, s * 0.07, s * 0.18, 0, 0, 7); ctx.fill(); } ctx.restore(); } noise(ctx, w, h, 0.04); },
  pop(ctx, w, h, [a, b, c]) { ctx.fillStyle = a; ctx.fillRect(0, 0, w, h); const s = w / 6; for (let y = 0; y < 7; y++) for (let x = 0; x < 7; x++) { ctx.fillStyle = (x + y) % 3 === 0 ? b : (x + y) % 3 === 1 ? c : a; ctx.beginPath(); ctx.arc(x * s + s / 2, y * s + s / 2, s * 0.35, 0, 7); ctx.fill(); } },
  spiral(ctx, w, h, [a, b]) { ctx.fillStyle = a; ctx.fillRect(0, 0, w, h); ctx.strokeStyle = b; ctx.lineWidth = 10; ctx.beginPath(); for (let t = 0; t < 40; t += 0.05) { const r = t * 6.5; ctx.lineTo(w / 2 + Math.cos(t) * r, h / 2 + Math.sin(t) * r); } ctx.stroke(); },
  gradient(ctx, w, h, [a, b, c]) { const g = ctx.createLinearGradient(0, 0, w, h); g.addColorStop(0, a); g.addColorStop(0.5, b); g.addColorStop(1, c || a); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h); },
  flag(ctx, w, h, cols) { const n = cols.length; cols.forEach((c, i) => { ctx.fillStyle = c; ctx.fillRect(0, (i * h) / n, w, h / n + 1); }); noise(ctx, w, h, 0.04); },
  vflag(ctx, w, h, cols) { const n = cols.length; cols.forEach((c, i) => { ctx.fillStyle = c; ctx.fillRect((i * w) / n, 0, w / n + 1, h); }); noise(ctx, w, h, 0.04); },
  curtain(ctx, w, h, [a, b]) { const g = ctx.createLinearGradient(0, 0, w, 0); for (let i = 0; i <= 12; i++) g.addColorStop(i / 12, i % 2 ? a : b); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h); },
};

function hex(ctx, cx, cy, r) { ctx.beginPath(); for (let i = 0; i < 6; i++) { const a = (Math.PI / 3) * i; ctx.lineTo(cx + r * Math.cos(a), cy + r * Math.sin(a)); } ctx.closePath(); }

export function shade(hex, amt) {
  const c = hex.replace('#', ''); const n = parseInt(c.length === 3 ? c.split('').map((x) => x + x).join('') : c, 16);
  const r = Math.max(0, Math.min(255, (n >> 16) + amt)), g = Math.max(0, Math.min(255, ((n >> 8) & 255) + amt)), b = Math.max(0, Math.min(255, (n & 255) + amt));
  return '#' + ((r << 16) | (g << 8) | b).toString(16).padStart(6, '0');
}

export function paint(name, colors, size = S) {
  const c = canvas(size, size); const ctx = c.getContext('2d', { willReadFrequently: true });
  (PAINTERS[name] || PAINTERS.plain)(ctx, size, size, colors);
  return c;
}

/** Portada generada cuando no hay póster: estilo carátula de VHS */
export function generatedCover(title, year, colors = ['#2b1055', '#ff3d7f', '#ffd166'], sub = '') {
  const w = 342, h = 513; const c = canvas(w, h); const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, w, h); g.addColorStop(0, colors[0]); g.addColorStop(1, shade(colors[0], -40)); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = colors[1]; ctx.globalAlpha = 0.85; for (let i = 0; i < 5; i++) ctx.fillRect(0, h * 0.62 + i * 14, w, 6); ctx.globalAlpha = 1;
  ctx.beginPath(); ctx.arc(w * 0.5, h * 0.35, w * 0.3, 0, 7); const sg = ctx.createRadialGradient(w * 0.5, h * 0.3, 10, w * 0.5, h * 0.35, w * 0.3); sg.addColorStop(0, colors[2]); sg.addColorStop(1, colors[1]); ctx.fillStyle = sg; ctx.fill();
  ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.shadowColor = 'rgba(0,0,0,.6)'; ctx.shadowBlur = 8;
  const words = String(title || '').toUpperCase().split(/\s+/); const lines = []; let cur = '';
  ctx.font = '700 38px "Bebas Neue", Impact, sans-serif';
  words.forEach((wd) => { const t = cur ? cur + ' ' + wd : wd; if (ctx.measureText(t).width > w - 40) { if (cur) lines.push(cur); cur = wd; } else cur = t; }); if (cur) lines.push(cur);
  lines.slice(0, 4).forEach((l, i) => ctx.fillText(l, w / 2, h * 0.78 + i * 36 - (Math.min(lines.length, 4) - 1) * 18));
  ctx.font = '500 20px Inter, sans-serif'; ctx.fillStyle = colors[2]; if (year) ctx.fillText(String(year), w / 2, h - 22);
  if (sub) { ctx.font = '600 14px Inter, sans-serif'; ctx.fillStyle = 'rgba(255,255,255,.8)'; ctx.fillText(sub.toUpperCase(), w / 2, 30); }
  return c;
}
