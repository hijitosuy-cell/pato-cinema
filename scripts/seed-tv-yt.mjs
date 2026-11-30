// Pato TV: canales de dibujos animados con capítulos completos de canales OFICIALES de YouTube
// (WB Kids Latino, Los Pitufos, Garfield, El Pájaro Loco, La Pantera Rosa, David el Gnomo, Heidi…). Pueden traer publicidad.
// Uso: node scripts/seed-tv-yt.mjs
import fs from 'node:fs';
const UA = { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/126 Safari/537.36', 'Accept-Language': 'es-ES,es;q=0.9' };
const secs = (t) => String(t).split(':').reduce((a, x) => a * 60 + +x, 0);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const CH = [
  { key: 'yt-clasicos', name: 'Looney Tunes, Tom y Jerry y Scooby', es: 'audio', handles: ['WBKidsLatino'], q: ['caricaturas clásicas', 'Tom y Jerry', 'Looney Tunes', 'Scooby-Doo', 'Los Picapiedra'] },
  { key: 'yt-80s', name: 'Pitufos, David el Gnomo y Heidi', es: 'audio', handles: ['LosPitufosLATAM', 'DavidElGnomoOficial', 'HeidiEspanol'], q: ['capítulos completos', 'compilación'] },
  { key: 'yt-garfield', name: 'Garfield y El Pájaro Loco', es: 'audio', handles: ['GarfieldShowEspanol', 'ElPajaroLoco'], q: ['episodio completo', 'capítulos completos'] },
  { key: 'yt-sin-palabras', name: 'Pantera Rosa, Oggy y Mr. Bean', es: 'mute', handles: ['PinkPanther', 'Oggy', 'MrBean'], q: ['compilation', 'episodios completos'] },
  { key: 'yt-peques', name: 'Plaza Sésamo y los más chicos', es: 'audio', handles: ['PlazaSesamo', 'WildBrainNinos', 'pocoyolatam', 'PeppaPigEspanolLatinoOficial'], q: ['episodio completo', 'capítulos completos'] },
];
const BAD = /#shorts|podcast|doblaje|detrás de cámaras|en vivo|\blive\b|tr[aá]iler|teaser|promo|karaoke|canci[oó]n|music video|juguetes|unboxing|asmr|cottagecore|estética/i;
function parse(html) {
  const m = html.match(/var ytInitialData = (\{.*?\});<\/script>/s); if (!m) return [];
  const out = []; const seen = new Set();
  JSON.stringify(JSON.parse(m[1]), (k, v) => {
    if ((k === 'videoRenderer' || k === 'gridVideoRenderer') && v?.videoId && !seen.has(v.videoId)) { seen.add(v.videoId); const len = v.lengthText?.simpleText; if (len) out.push({ id: v.videoId, title: v.title?.runs?.map((r) => r.text).join('') || v.title?.simpleText || '', dur: secs(len) }); }
    if (k === 'lockupViewModel' && v?.contentId && v.contentType === 'LOCKUP_CONTENT_TYPE_VIDEO' && !seen.has(v.contentId)) {
      const js = JSON.stringify(v); const len = (js.match(/"text":"(\d{1,2}(?::\d{2}){1,2})"/) || [])[1];
      if (len) { seen.add(v.contentId); out.push({ id: v.contentId, title: v.metadata?.lockupMetadataViewModel?.title?.content || '', dur: secs(len) }); }
    }
    return v;
  });
  return out;
}
// ¿se puede ver incrustado fuera de YouTube?
async function embeddable(id) {
  const r = await fetch(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent('https://www.youtube.com/watch?v=' + id)}`).catch(() => null);
  return r?.ok ? r.json().catch(() => null) : null;
}
const fresh = [];
for (const c of CH) {
  const by = {};
  for (const h of c.handles) {
    const got = [];
    const urls = [`https://www.youtube.com/@${encodeURIComponent(h)}/videos`, ...c.q.map((q) => `https://www.youtube.com/@${encodeURIComponent(h)}/search?query=${encodeURIComponent(q)}`)];
    for (const u of urls) { const html = await fetch(u, { headers: UA }).then((r) => r.text()).catch(() => ''); got.push(...parse(html)); await sleep(700); }
    const seen = new Set(); const list = [];
    for (const v of got) {
      if (seen.has(v.id) || v.dur < 6 * 60 || v.dur > 3 * 3600 || BAD.test(v.title)) continue; seen.add(v.id);
      const o = await embeddable(v.id); await sleep(150);
      if (!o) continue;
      list.push({ yt: v.id, title: v.title.replace(/\s*[|｜]\s*(dibujos animados|cartoons|wb kids|canal oficial).*$/i, '').trim() || v.title, dur: v.dur, ch: o.author_name, es: c.es, ads: true });
      if (list.length >= 25) break;
    }
    by[h] = list; console.log(`  ${c.name} · @${h}: ${list.length}`);
  }
  // intercalar los canales (no 10 capítulos seguidos del mismo)
  const lists = Object.values(by); const mix = [];
  for (let i = 0; lists.some((l) => l[i]); i++) lists.forEach((l) => l[i] && mix.push(l[i]));
  console.log(`✓ ${c.name}: ${mix.length} emisiones, ${(mix.reduce((a, b) => a + b.dur, 0) / 3600).toFixed(1)} h`);
  if (mix.length >= 5) fresh.push({ key: c.key, name: c.name, es: c.es, kids: true, ads: true, items: mix });
}
const F = 'public/seed/tv/channels.json';
const cur = JSON.parse(fs.readFileSync(F, 'utf8')).filter((c) => !c.key.startsWith('yt-'));
// orden: dibujos en español primero (los oficiales de YouTube encabezan), en vivo, sin palabras, en inglés, subtitulados
const rank = (c) => (c.es === 'audio' ? (c.kids && c.ads ? 0 : c.live ? 3 : c.kids ? 1 : 2) : c.es === 'mute' ? (c.kids ? 4 : 5) : c.es === 'en' ? 6 : 7);
const out = [...cur, ...fresh].sort((a, b) => rank(a) - rank(b)).map((c, i) => ({ ...c, n: i + 1 }));
fs.writeFileSync(F, JSON.stringify(out));
console.log(`Total: ${out.length} canales (${fresh.length} de dibujos oficiales nuevos)`);
