// Prueba canales oficiales de YouTube: ¿existe el @usuario y cuántos capítulos completos (8 a 60 min) tiene?
// Uso: node scripts/yt-probe.mjs handle1 handle2 …
const UA = { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/126 Safari/537.36', 'Accept-Language': 'es-ES,es;q=0.9' };
const secs = (t) => String(t).split(':').reduce((a, x) => a * 60 + +x, 0);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
function parse(html) {
  const out = []; const seen = new Set();
  const m = html.match(/var ytInitialData = (\{.*?\});<\/script>/s); if (!m) return { out, name: null };
  const data = JSON.parse(m[1]);
  const name = data?.metadata?.channelMetadataRenderer?.title || null;
  JSON.stringify(data, (k, v) => {
    if ((k === 'videoRenderer' || k === 'gridVideoRenderer') && v?.videoId && !seen.has(v.videoId)) { seen.add(v.videoId); const len = v.lengthText?.simpleText; if (len) out.push({ id: v.videoId, title: v.title?.runs?.map((r) => r.text).join('') || '', dur: secs(len) }); }
    if (k === 'lockupViewModel' && v?.contentId && v.contentType === 'LOCKUP_CONTENT_TYPE_VIDEO' && !seen.has(v.contentId)) {
      const js = JSON.stringify(v); const len = (js.match(/"text":"(\d{1,2}(?::\d{2}){1,2})"/) || [])[1];
      if (len) { seen.add(v.contentId); out.push({ id: v.contentId, title: v.metadata?.lockupMetadataViewModel?.title?.content || '', dur: secs(len) }); }
    }
    return v;
  });
  return { out, name };
}
for (const h of process.argv.slice(2)) {
  const r = await fetch(`https://www.youtube.com/@${encodeURIComponent(h)}/videos`, { headers: UA }).catch(() => null);
  if (!r?.ok) { console.log(`✗ @${h} (${r?.status})`); await sleep(500); continue; }
  const { out, name } = parse(await r.text());
  const full = out.filter((v) => v.dur >= 8 * 60 && v.dur <= 60 * 60);
  console.log(`${full.length >= 3 ? '✓' : '·'} @${h} → «${name}» · ${out.length} videos · ${full.length} de 8-60 min · ej: ${full.slice(0, 2).map((v) => v.title.slice(0, 50)).join(' / ')}`);
  await sleep(700);
}
