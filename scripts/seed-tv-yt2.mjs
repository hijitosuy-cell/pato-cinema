// Pato TV: más canales de series clásicas con capítulos completos de canales OFICIALES y verificados de YouTube
// (Popeye y Amigos, Sonic El Erizo, Transformers, Topo Gigio, Barney, Caillou, Teletubbies, Pokémon, Los Tres Chiflados en español).
// Pueden traer publicidad. Uso: node scripts/seed-tv-yt2.mjs
import fs from 'node:fs';
const UA = { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/126 Safari/537.36', 'Accept-Language': 'es-ES,es;q=0.9' };
const secs = (t) => String(t).split(':').reduce((a, x) => a * 60 + +x, 0);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const CH = [
  { key: 'ytc-popeye', name: 'Popeye, Sonic y Transformers', es: 'audio', kids: true, handles: ['popeyeyamigos-espanol1854', 'SonicElErizo-WildBrain', 'TransformersEspanolOficial'], q: ['episodio completo', 'capítulos completos', 'capítulo completo'] },
  { key: 'ytc-topo', name: 'Topo Gigio, Barney y Caillou', es: 'audio', kids: true, handles: ['TOPOGIGIOK', 'BarneyelDinosaurioenEspaño-i4v', 'CaillouEspanol', 'TeletubbiesEspañolWildBrain'], q: ['episodio completo', 'capítulos completos', 'capítulo completo'] },
  { key: 'ytc-chiflados', name: 'Los Tres Chiflados en español', es: 'audio', kids: false, handles: ['threestooges'], q: ['Los Tres Chiflados episodios completos', 'Los Tres Chiflados en español', 'THREE STOOGES EN ESPAÑOL', 'Los Tres Chiflados capítulo', 'Tres Chiflados temporada'], lang: /chiflados|español/i },
  { key: 'ytc-pokemon', name: 'Pokémon', es: 'audio', kids: true, handles: ['PokemonOficialES'], q: ['episodio completo', 'Liga Añil episodio completo', 'Johto episodio completo', 'Diamante y Perla episodio completo', 'Negro y Blanco episodio completo', 'XY episodio completo'], lang: /episodio completo|episodio \d/i },
];
const BAD = /riquelme|programa de|#shorts|podcast|detrás de cámaras|en vivo|\blive\b|tr[aá]iler|teaser|promo|karaoke|canci[oó]n|music video|juguetes|unboxing|asmr|reaction|review|unbox|toy/i;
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
    for (const u of urls) { const html = await fetch(u, { headers: UA }).then((r) => r.text()).catch(() => ''); got.push(...parse(html)); await sleep(900); }
    const seen = new Set(); const list = [];
    for (const v of got) {
      if (seen.has(v.id) || v.dur < 6 * 60 || v.dur > 3 * 3600 || BAD.test(v.title) || (c.lang && !c.lang.test(v.title))) continue; seen.add(v.id);
      const o = await embeddable(v.id); await sleep(150);
      if (!o) continue;
      list.push({ yt: v.id, title: v.title.replace(/\s*[|｜]\s*(dibujos animados|cartoons|wildbrain|canal oficial|official).*$/i, '').trim() || v.title, dur: v.dur, ch: o.author_name, es: c.es, ads: true });
      if (list.length >= 25) break;
    }
    by[h] = list; console.log(`  ${c.name} · @${h}: ${list.length}${list[0] ? ' · ej.: ' + list[0].title + ' (' + list[0].ch + ')' : ''}`);
  }
  const lists = Object.values(by); const mix = [];
  for (let i = 0; lists.some((l) => l[i]); i++) lists.forEach((l) => l[i] && mix.push(l[i]));
  console.log(`✓ ${c.name}: ${mix.length} emisiones, ${(mix.reduce((a, b) => a + b.dur, 0) / 3600).toFixed(1)} h`);
  if (mix.length >= 5) fresh.push({ key: c.key, name: c.name, es: c.es, kids: c.kids, ads: true, cat: 'Series y clásicos', items: mix });
}
const F = 'public/seed/tv/channels.json';
const cur = JSON.parse(fs.readFileSync(F, 'utf8')).filter((c) => !c.key.startsWith('ytc-'));
// los nuevos en español van justo después de los otros canales oficiales de dibujos; el de inglés, con los de inglés
const lastYt = cur.map((c) => c.key).findLastIndex((k) => k.startsWith('yt-') && !k.startsWith('yt-sin'));
const es = fresh.filter((c) => c.es === 'audio'), en = fresh.filter((c) => c.es !== 'audio');
const out = [...cur.slice(0, lastYt + 1), ...es, ...cur.slice(lastYt + 1)];
const firstEn = out.findIndex((c) => c.es === 'en'); out.splice(firstEn < 0 ? out.length : firstEn, 0, ...en);
fs.writeFileSync(F, JSON.stringify(out.map((c, i) => ({ ...c, n: i + 1 }))));
console.log(`Total: ${out.length} canales (${fresh.length} nuevos)`);
