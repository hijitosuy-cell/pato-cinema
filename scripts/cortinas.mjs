// Recibe los cuadros que dibuja scripts/mosca3d.html (window.filmar()) y arma public/mascot/cortina-<nombre>.mp4 y su foto .webp
import http from 'node:http'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { execFileSync } from 'node:child_process';
const D = path.join(os.tmpdir(), 'pato-cortinas');
http.createServer((q, r) => { const b = []; q.on('data', (x) => b.push(x)); q.on('end', () => {
  const [, m, n, o] = q.url.split('/').map((x) => x.replace(/[^a-z0-9]/g, '')); const f = path.join(D, m); fs.mkdirSync(f, { recursive: true });
  // la mosca animada (window.animar): ida, 5 s en «PATO TV», vuelta lenta y 18 s con el pato → public/mascot/mosca-anim-<tema>.webp
  if (m === 'anim') { const g = path.join(D, 'anim-' + n); fs.mkdirSync(g, { recursive: true });
    if (o !== 'fin') fs.writeFileSync(path.join(g, String(o).padStart(4, '0') + '.png'), Buffer.concat(b));
    else { const t = fs.readdirSync(g).filter((x) => /^\d{4}\.png$/.test(x)).length; for (const k of [t, t + 1]) fs.copyFileSync(path.join(g, '0000.png'), path.join(g, String(k).padStart(4, '0') + '.png'));
      execFileSync('ffmpeg', ['-v', 'error', '-y', '-framerate', '30', '-i', path.join(g, '%04d.png'), '-frames:v', String(t + 2), '-vf', `settb=1/1000,setpts='round(N*1000/30-gte(N\\,73)*(N-73)*1000*(1/30-1100/84000))+5000*gte(N\\,73)+18000*gte(N\\,${t + 1})'`, '-fps_mode', 'passthrough', '-enc_time_base', '1/1000', '-c:v', 'libwebp_anim', '-lossless', '0', '-q:v', '78', '-compression_level', '6', '-pix_fmt', 'yuva420p', '-loop', '0', `public/mascot/mosca-anim-${n}.webp`]);
      fs.rmSync(g, { recursive: true, force: true }); console.log('mosca lista', n); } }
  else if (m === 'mosca') fs.writeFileSync('public/mascot/mosca3d-' + n + '.webp', Buffer.concat(b));
  else if (m === 'prueba') fs.writeFileSync('muestras/prueba' + (n ? '-' + n : '') + '.png', Buffer.concat(b));
  else if (n === 'fin') {
    execFileSync('ffmpeg', ['-v', 'error', '-y', '-framerate', '30', '-i', path.join(f, '%d.jpg'), '-c:v', 'libx264', '-preset', 'veryslow', '-crf', '20', '-maxrate', '4500k', '-bufsize', '6000k', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '-an', `public/mascot/cortina-${m}.mp4`]);
    execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', path.join(f, '125.jpg'), '-quality', '86', `public/mascot/cortina-${m}.webp`]); console.log('lista', m, fs.statSync(`public/mascot/cortina-${m}.mp4`).size);
  } else fs.writeFileSync(path.join(f, n + '.jpg'), Buffer.concat(b));
  r.writeHead(200, { 'Access-Control-Allow-Origin': '*' }); r.end('ok'); }); }).listen(5199, () => console.log('esperando cuadros'));
