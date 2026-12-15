// Recibe los cuadros que dibuja scripts/mosca3d.html (window.filmar()) y arma public/mascot/cortina-<nombre>.mp4 y su foto .webp
import http from 'node:http'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { execFileSync } from 'node:child_process';
const D = path.join(os.tmpdir(), 'pato-cortinas');
http.createServer((q, r) => { const b = []; q.on('data', (x) => b.push(x)); q.on('end', () => {
  const [, m, n] = q.url.split('/').map((x) => x.replace(/[^a-z0-9]/g, '')); const f = path.join(D, m); fs.mkdirSync(f, { recursive: true });
  if (m === 'mosca') fs.writeFileSync('public/mascot/mosca3d-' + n + '.webp', Buffer.concat(b));
  else if (m === 'prueba') fs.writeFileSync('muestras/prueba.png', Buffer.concat(b));
  else if (n === 'fin') {
    execFileSync('ffmpeg', ['-v', 'error', '-y', '-framerate', '30', '-i', path.join(f, '%d.jpg'), '-c:v', 'libx264', '-preset', 'veryslow', '-crf', '20', '-maxrate', '4500k', '-bufsize', '6000k', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '-an', `public/mascot/cortina-${m}.mp4`]);
    execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', path.join(f, '125.jpg'), '-quality', '86', `public/mascot/cortina-${m}.webp`]); console.log('lista', m, fs.statSync(`public/mascot/cortina-${m}.mp4`).size);
  } else fs.writeFileSync(path.join(f, n + '.jpg'), Buffer.concat(b));
  r.writeHead(200, { 'Access-Control-Allow-Origin': '*' }); r.end('ok'); }); }).listen(5199, () => console.log('esperando cuadros'));
