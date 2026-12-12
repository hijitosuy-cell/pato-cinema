// Arregla el sonido de los videos de la videoteca: pasa el audio Dolby/DTS (que el navegador no sabe reproducir) a AAC.
// La imagen se copia tal cual, sin perder calidad. Usa el FFmpeg instalado en esta PC. Solo atiende a esta misma PC.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn, execFileSync } from 'node:child_process';
import { pipeline } from 'node:stream/promises';

let dir; // carpeta de ffmpeg ('' si está en el PATH, null si no hay)
function buscar() {
  if (dir !== undefined) return dir;
  const prueba = (d) => { try { execFileSync(path.join(d, 'ffmpeg'), ['-version'], { stdio: 'ignore', windowsHide: true }); return true; } catch { return false; } };
  if (prueba('')) return (dir = '');
  const wg = path.join(process.env.LOCALAPPDATA || '', 'Microsoft', 'WinGet', 'Packages');
  try {
    for (const p of fs.readdirSync(wg).filter((f) => /ffmpeg/i.test(f))) for (const s of fs.readdirSync(path.join(wg, p))) {
      const b = path.join(wg, p, s, 'bin'); if (fs.existsSync(b) && prueba(b)) return (dir = b);
    }
  } catch {}
  return (dir = null);
}
const correr = (cmd, args, alCerrar) => new Promise((ok, mal) => {
  const p = spawn(path.join(dir, cmd), args, { windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] }); let out = '', err = '';
  p.stdout.on('data', (d) => { out += d; }); p.stderr.on('data', (d) => { err = (err + d).slice(-2000); });
  p.on('error', mal); p.on('close', (c) => (c === 0 ? ok(out) : mal(new Error(err || 'ffmpeg ' + c)))); alCerrar(() => p.kill());
});

export async function audio(req, res) {
  const json = (n, o) => { res.writeHead(n, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }); res.end(JSON.stringify(o)); };
  const origen = req.headers.origin;
  if (!/^(::1|127\.|::ffff:127\.)/.test(req.socket.remoteAddress || '') || !/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(req.headers.host || '') || (origen && origen !== 'http://' + req.headers.host)) return json(403, { error: 'solo esta PC' });
  const hay = buscar() !== null;
  if (req.method === 'GET') return json(200, { audio: 1, ffmpeg: hay });
  if (req.method !== 'POST' || !hay) return json(hay ? 405 : 501, { error: 'sin ffmpeg' });
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'pato-audio-')); const ent = path.join(tmp, 'entra'), sal = path.join(tmp, 'sale.mp4');
  let matar = () => {}; res.on('close', () => matar());
  try {
    await pipeline(req, fs.createWriteStream(ent));
    const pistas = JSON.parse(await correr('ffprobe', ['-v', 'error', '-select_streams', 'a', '-show_entries', 'stream=index:stream_tags=language', '-of', 'json', ent], (k) => { matar = k; })).streams || [];
    if (!pistas.length) return json(422, { error: 'sin audio' });
    // el navegador reproduce la primera pista: si hay una en español, va primera
    const es = pistas.filter((s) => /^(spa|es|esp|lat)/i.test(s.tags?.language || '')); const orden = [...es, ...pistas.filter((s) => !es.includes(s))];
    const vcodec = (await correr('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=codec_name', '-of', 'csv=p=0', ent], (k) => { matar = k; })).trim();
    await correr('ffmpeg', ['-v', 'error', '-y', '-i', ent, '-map', '0:v:0', ...orden.flatMap((s) => ['-map', '0:' + s.index]), '-map_chapters', '-1', '-c:v', 'copy', ...(/hevc/.test(vcodec) ? ['-tag:v', 'hvc1'] : []), '-c:a', 'aac', '-ac', '2', '-b:a', '192k', '-disposition:a', '0', '-disposition:a:0', 'default', '-movflags', '+faststart', sal], (k) => { matar = k; });
    fs.rmSync(ent, { force: true });
    res.writeHead(200, { 'Content-Type': 'video/mp4', 'Content-Length': fs.statSync(sal).size });
    await pipeline(fs.createReadStream(sal), res);
  } catch (e) { if (!res.headersSent) json(500, { error: String(e.message || e).slice(0, 300) }); else res.destroy(); }
  finally { fs.rm(tmp, { recursive: true, force: true, maxRetries: 5, retryDelay: 400 }, () => {}); }
}
