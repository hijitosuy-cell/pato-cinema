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

// pistas de audio en el orden que se prefiere: español latino, cualquier español y después las demás
const ordenar = (pistas) => { const punt = (s) => { const t = `${s.tags?.language || ''} ${s.tags?.title || ''}`; return /latin|lat\b|es-(419|mx|ar)/i.test(t) ? 0 : /^(spa|es|esp)\b/i.test(t) || /espa[nñ]ol|castellano/i.test(t) ? (/castellano|espa[nñ]a|european|es-es/i.test(t) ? 2 : 1) : 3; }; return pistas.map((s, i) => [punt(s), i, s]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map((x) => x[2]); };
const SOLO_PC = (req) => { const origen = req.headers.origin; return /^(::1|127\.|::ffff:127\.)/.test(req.socket.remoteAddress || '') && /^(localhost|127\.0\.0\.1)(:\d+)?$/.test(req.headers.host || '') && (!origen || origen === 'http://' + req.headers.host); };

// Copia liviana (MP4 720p con audio AAC): es la que se ve y se guarda en el celular, la tele o la tablet.
// Se entrega el video, se consulta cómo va y al final se baja: POST → {j}, GET ?j= → {p, lista}, GET ?j=&archivo=1 → el MP4
const trabajos = new Map();
const borrar = (j) => { const t = trabajos.get(j); if (!t) return; trabajos.delete(j); t.matar(); fs.rm(t.tmp, { recursive: true, force: true, maxRetries: 5, retryDelay: 400 }, () => {}); };
setInterval(() => { for (const [j, t] of trabajos) if (Date.now() - t.visto > 600000) borrar(j); }, 60000).unref(); // nadie pregunta: se cerró la app
export async function copia(req, res, url) {
  const json = (n, o) => { res.writeHead(n, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }); res.end(JSON.stringify(o)); };
  if (!SOLO_PC(req)) return json(403, { error: 'solo esta PC' });
  if (buscar() === null) return json(501, { error: 'sin ffmpeg' });
  if (req.method === 'GET') {
    const j = url.searchParams.get('j'), t = trabajos.get(j); if (!t) return json(404, { error: 'no está' });
    t.visto = Date.now();
    if (!url.searchParams.get('archivo')) return json(200, { p: t.p, lista: t.lista, error: t.error });
    if (!t.lista) return json(409, { error: 'falta' });
    res.writeHead(200, { 'Content-Type': 'video/mp4', 'Content-Length': fs.statSync(t.sal).size });
    const sigue = setInterval(() => { t.visto = Date.now(); }, 30000);
    try { await pipeline(fs.createReadStream(t.sal), res); borrar(j); } catch { res.destroy(); } finally { clearInterval(sigue); }
    return;
  }
  if (req.method !== 'POST') return json(405, { error: 'no' });
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'pato-copia-')), j = path.basename(tmp), ent = path.join(tmp, 'entra'), sal = path.join(tmp, 'sale.mp4');
  const t = { tmp, sal, p: 0, lista: false, error: null, visto: Date.now(), matar: () => {} };
  try {
    await pipeline(req, fs.createWriteStream(ent));
    const inf = JSON.parse(await correr('ffprobe', ['-v', 'error', '-show_entries', 'format=duration:stream=index,codec_type:stream_tags=language,title', '-of', 'json', ent], () => {}));
    const dur = +inf.format?.duration || 0, a = ordenar((inf.streams || []).filter((s) => s.codec_type === 'audio'))[0];
    trabajos.set(j, t); t.visto = Date.now(); json(202, { j });
    const args = ['-v', 'error', '-nostats', '-progress', 'pipe:1', '-y', '-i', ent, '-map', '0:v:0', ...(a ? ['-map', '0:' + a.index] : []), '-map_chapters', '-1', '-map_metadata', '-1', '-sn', '-dn',
      '-vf', "scale=-2:'min(720,trunc(ih/2)*2)',format=yuv420p", '-c:v', 'libx264', '-preset', 'veryfast', '-profile:v', 'high', '-crf', '23', '-maxrate', '2200k', '-bufsize', '4400k', '-g', '96', '-c:a', 'aac', '-ac', '2', '-b:a', '128k', '-movflags', '+faststart', sal];
    const p = spawn(path.join(dir, 'ffmpeg'), args, { windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] }); let err = '';
    try { os.setPriority(p.pid, os.constants.priority.PRIORITY_BELOW_NORMAL); } catch {} // que la PC siga cómoda mientras tanto
    t.matar = () => p.kill();
    p.stdout.on('data', (d) => { const m = [...String(d).matchAll(/out_time_us=(\d+)/g)].pop(); if (m && dur) t.p = Math.min(0.99, m[1] / 1e6 / dur); });
    p.stderr.on('data', (d) => { err = (err + d).slice(-300); });
    p.on('error', (e) => { t.error = e.message; });
    p.on('close', (c) => { if (c === 0) { t.p = 1; t.lista = true; } else t.error = err || 'ffmpeg ' + c; fs.rm(ent, { force: true, maxRetries: 5, retryDelay: 400 }, () => {}); });
  } catch (e) { trabajos.delete(j); fs.rm(tmp, { recursive: true, force: true, maxRetries: 5, retryDelay: 400 }, () => {}); if (!res.headersSent) json(500, { error: String(e.message || e).slice(0, 300) }); else res.destroy(); }
}

// El video entra y se convierte a la vez (sin guardarlo antes en el disco): tarda más o menos lo que tarda en copiarse.
let va = null; // cómo va: { p: 0..1 }
export async function audio(req, res) {
  const json = (n, o) => { res.writeHead(n, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }); res.end(JSON.stringify(o)); };
  if (!SOLO_PC(req)) return json(403, { error: 'solo esta PC' });
  const hay = buscar() !== null;
  if (req.method === 'GET') return json(200, { audio: 2, copia: 1, ffmpeg: hay, va });
  if (req.method !== 'POST' || !hay) return json(hay ? 405 : 501, { error: 'sin ffmpeg' });
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'pato-audio-')); const ent = path.join(tmp, 'entra'), sal = path.join(tmp, 'sale.mp4');
  let matar = () => {}; res.on('close', () => matar()); const yo = va = { p: 0 }, total = +req.headers['content-length'] || 0;
  try {
    // el principio alcanza para saber qué pistas trae un MKV; un MP4 puede tener esa lista al final, así que se guarda entero
    const it = req[Symbol.asyncIterator](), cabeza = []; let n = 0;
    while (n < 12e6) { const x = await it.next(); if (x.done) break; cabeza.push(x.value); n += x.value.length; }
    const mkv = cabeza[0]?.readUInt32BE(0) === 0x1a45dfa3;
    const resto = async function* () { let m = n; for (const c of cabeza) yield c; for (;;) { const x = await it.next(); if (x.done) return; m += x.value.length; if (total) yo.p = Math.min(0.98, m / total); yield x.value; } };
    if (mkv) fs.writeFileSync(ent, Buffer.concat(cabeza)); else await pipeline(resto(), fs.createWriteStream(ent));
    const pistas = JSON.parse(await correr('ffprobe', ['-v', 'error', '-select_streams', 'a', '-show_entries', 'stream=index:stream_tags=language,title', '-of', 'json', ent], (k) => { matar = k; })).streams || [];
    if (!pistas.length) return json(422, { error: 'sin audio' });
    // el navegador reproduce la primera pista: si hay una en español, va primera
    const orden = ordenar(pistas);
    const vcodec = (await correr('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=codec_name', '-of', 'csv=p=0', ent], (k) => { matar = k; })).trim();
    const args = ['-v', 'error', '-y', '-i', mkv ? 'pipe:0' : ent, '-map', '0:v:0', ...orden.flatMap((s) => ['-map', '0:' + s.index]), '-map_chapters', '-1', '-c:v', 'copy', ...(/hevc/.test(vcodec) ? ['-tag:v', 'hvc1'] : []), '-c:a', 'aac', '-aac_coder', 'fast', '-ac', '2', '-b:a', '192k', '-disposition:a', '0', '-disposition:a:0', 'default', sal];
    await new Promise((ok, mal) => {
      const p = spawn(path.join(dir, 'ffmpeg'), args, { windowsHide: true, stdio: [mkv ? 'pipe' : 'ignore', 'ignore', 'pipe'] }); let err = ''; matar = () => p.kill();
      p.stderr.on('data', (d) => { err = (err + d).slice(-2000); }); p.on('error', mal); p.on('close', (c) => (c === 0 ? ok() : mal(new Error(err || 'ffmpeg ' + c))));
      if (mkv) pipeline(resto(), p.stdin).catch((e) => { if (req.destroyed && !req.complete) { p.kill(); mal(e); } });
    });
    fs.rmSync(ent, { force: true }); yo.p = 0.99;
    res.writeHead(200, { 'Content-Type': 'video/mp4', 'Content-Length': fs.statSync(sal).size });
    await pipeline(fs.createReadStream(sal), res);
  } catch (e) { if (!res.headersSent) json(500, { error: String(e.message || e).slice(0, 300) }); else res.destroy(); }
  finally { if (va === yo) va = null; fs.rm(tmp, { recursive: true, force: true, maxRetries: 5, retryDelay: 400 }, () => {}); }
}
