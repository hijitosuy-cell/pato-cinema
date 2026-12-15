// Servidor local de Pato Cinema (sirve la carpeta dist/). Uso: node scripts/server.mjs [puerto]
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';
import { audio, copia } from './audio.mjs';
import { pantalla, cerrar } from './pantalla.mjs';
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'dist');
const port = +process.argv[2] || 4321;
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.webp': 'image/webp', '.ico': 'image/x-icon', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const servidor = http.createServer(async (req, res) => {
  const U = new URL(req.url, 'http://x');
  // Direcciones de este PC en la red de casa, para abrir la app en el celular con un QR
  if (U.pathname === '/lan') {
    const ips = Object.values(os.networkInterfaces()).flat().filter((n) => n && n.family === 'IPv4' && !n.internal && /^(192\.168|10\.|172\.(1[6-9]|2\d|3[01]))/.test(n.address)).map((n) => `http://${n.address}:${port}/`);
    res.writeHead(200, { 'Content-Type': 'application/json' }); return res.end(JSON.stringify(ips));
  }
  // Arreglar el sonido Dolby/DTS de los videos de la videoteca (solo desde esta PC)
  if (U.pathname === '/audio') return audio(req, res);
  // F11 en la ventana de la app, pedido desde el control del celular (solo desde esta PC)
  if (U.pathname === '/pantalla') return pantalla(req, res);
  if (U.pathname === '/cerrar') return cerrar(req, res);
  // el código del control de esta PC, para que el portero sepa a quién escuchar (solo desde esta PC)
  if (U.pathname === '/portero' && req.method === 'POST' && req.headers['x-pato'] === '1' && /^(::1|(::ffff:)?127\.0\.0\.1)$/.test(req.socket.remoteAddress || '')) {
    let b = ''; req.on('data', (x) => { b += x; if (b.length > 40) req.destroy(); }); req.on('end', () => { b = b.trim(); if (/^[a-z0-9]{4,12}$/.test(b)) fs.writeFileSync(path.join(root, '..', '.mando-codigo'), b); res.writeHead(204); res.end(); }); return;
  }
  if (U.pathname === '/copia') return copia(req, res, U);
  // Subtítulos del Internet Archive (su servidor no permite leerlos desde el navegador)
  if (U.pathname === '/sub') {
    try {
      const t = new URL(U.searchParams.get('u'));
      if (!/(^|\.)archive\.org$/.test(t.hostname) || !/\.(srt|vtt)$/i.test(t.pathname)) { res.writeHead(400); return res.end(); }
      const r = await fetch(t, { redirect: 'follow' });
      res.writeHead(r.ok ? 200 : r.status, { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, max-age=86400' });
      return res.end(r.ok ? await r.text() : '');
    } catch { res.writeHead(502); return res.end(); }
  }
  let p = decodeURIComponent(U.pathname);
  if (p === '/') p = '/index.html';
  const f = path.join(root, path.normalize(p));
  if (!f.startsWith(root)) { res.writeHead(403); return res.end(); }
  fs.stat(f, (err, st) => {
    const file = !err && st.isFile() ? f : path.join(root, 'index.html');
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream', 'Cache-Control': /.(html|json|webmanifest)$|sw.js$/.test(file) ? 'no-cache' : 'public, max-age=3600' });
    fs.createReadStream(file).pipe(res);
  });
});
servidor.requestTimeout = 0; // los videos grandes tardan en pasar
servidor.listen(port, '0.0.0.0', () => console.log(`Pato Cinema en http://localhost:${port}`));
