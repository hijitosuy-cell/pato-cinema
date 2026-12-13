// Baja la lista de videos de cada cuenta (y búsquedas dentro de la cuenta) a scripts/canales/cat. Se puede cortar y retomar.
// Uso: node scripts/tv-bajar.mjs   · lo que hay que bajar está en scripts/canales/bajar.json: [[cuenta, [búsquedas]], …]
import fs from 'node:fs';
const D = 'scripts/canales/cat/', UA = { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/126 Safari/537.36', 'Accept-Language': 'es-ES,es;q=0.9' };
export const nrm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g, '');
const secs = (t) => t.split(':').reduce((a, x) => a * 60 + +x, 0), sleep = (n) => new Promise((r) => setTimeout(r, n)); let freno = false;
async function page(u) { await sleep(1800); const r = await fetch(u, { headers: UA, signal: AbortSignal.timeout(25000) }).catch(() => null); if (r && (r.status === 429 || /google\.com\/sorry/.test(r.url))) { freno = true; return ''; } return r?.ok ? r.text().catch(() => '') : ''; }
function videos(h) { const m = h.match(/var ytInitialData = (\{.*?\});<\/script>/s), o = new Map(); if (!m) return []; let j; try { j = JSON.parse(m[1]); } catch { return []; }
  const add = (id, t, l, js) => { if (id && l && !o.has(id) && !/solo para miembros|members only|"miembros"/i.test(js)) o.set(id, [id, t, secs(l)]); };
  JSON.stringify(j, (k, v) => { if ((k === 'videoRenderer' || k === 'gridVideoRenderer' || k === 'playlistVideoRenderer') && v?.videoId) add(v.videoId, v.title?.runs?.map((r) => r.text).join('') || v.title?.simpleText || '', v.lengthText?.simpleText, JSON.stringify(v.badges || '')); if (k === 'lockupViewModel' && v?.contentType === 'LOCKUP_CONTENT_TYPE_VIDEO') { const js = JSON.stringify(v); add(v.contentId, v.metadata?.lockupMetadataViewModel?.title?.content || '', (js.match(/"text":"(\d{1,2}(?::\d{2}){1,2})"/) || [])[1], js); } return v; }); return [...o.values()]; }
const cola = JSON.parse(fs.readFileSync(process.argv[2] || 'scripts/canales/bajar.json', 'utf8')); let n = 0;
async function una([h, qs = []]) {
  const f = D + nrm(h) + '.json', B = 'https://www.youtube.com/' + encodeURI(h); let d = fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : null;
  if (!d?.id) { const p = await page(B + '/videos'); if (freno) return; const id = (p.match(/"externalId":"(UC[\w-]{22})"/) || [])[1], name = (p.match(/<meta property="og:title" content="([^"]*)"/) || [])[1] || h; const l = id ? videos(await page('https://www.youtube.com/playlist?list=UULF' + id.slice(2))) : []; if (freno) return;
    const items = [...new Map([...videos(p), ...l].map((v) => [v[0], v])).values()]; d = { h, id, name, ok: items.length > 0, items, q: {} }; fs.writeFileSync(f, JSON.stringify(d)); console.log(`${d.ok ? '✓' : '✗'} ${h} (${name}) ${items.length} · ${(items.reduce((a, b) => a + b[2], 0) / 3600).toFixed(0)} h`); }
  d.q ??= {}; for (const q of qs) if (!d.q[q] && d.id) { const l = videos(await page(`${B}/search?query=${encodeURIComponent(q)}`)); if (freno) return; d.q[q] = l; fs.writeFileSync(f, JSON.stringify(d)); n++; }
}
await Promise.all([0, 1, 2].map(async () => { while (cola.length && !freno) await una(cola.shift()); }));
console.log(freno ? 'YouTube pidió frenar: volver a correr más tarde' : 'FIN', n, 'búsquedas');
