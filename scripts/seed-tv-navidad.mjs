// Pato TV: «Navidad en familia», especiales navideños completos de series y dibujos, solo de canales OFICIALES de YouTube.
// Se emite en noviembre, diciembre y enero. Uso: node scripts/seed-tv-navidad.mjs
import fs from 'node:fs';
const UA = { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/126 Safari/537.36', 'Accept-Language': 'es-ES,es;q=0.9' };
const secs = (t) => String(t).split(':').reduce((a, x) => a * 60 + +x, 0);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
// canales oficiales en español (los mismos que ya usa Pato TV) y los sin palabras
const ES = ['WBKidsLatino', 'LosPitufosLATAM', 'GarfieldShowEspanol', 'ElPajaroLoco', 'PlazaSesamo', 'pocoyolatam', 'PeppaPigEspanolLatinoOficial', 'popeyeyamigos-espanol1854', 'SonicElErizo-WildBrain', 'BarneyelDinosaurioenEspaño-i4v', 'CaillouEspanol', 'TeletubbiesEspañolWildBrain', 'threestooges', 'PokemonOficialES', 'HeidiEspanol', 'DavidElGnomoOficial', 'TOPOGIGIOK', 'WildBrainNinos'];
const MUTE = ['PinkPanther', 'MrBean', 'Oggy'];
const XMAS = /navidad|navideñ|nochebuena|papá noel|santa claus|reyes magos|año nuevo|christmas|xmas|santa\b|holiday/i;
const BAD = /#shorts|podcast|en vivo|\blive\b|tr[aá]iler|teaser|promo|karaoke|canci[oó]n|villancico|music video|juguetes|unboxing|asmr|reacci[oó]n|reaction|review|toy/i;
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
async function grab(handles, qs, es) {
  const by = [];
  for (const h of handles) {
    const got = [];
    for (const q of qs) { const html = await fetch(`https://www.youtube.com/@${encodeURIComponent(h)}/search?query=${encodeURIComponent(q)}`, { headers: UA }).then((r) => r.text()).catch(() => ''); got.push(...parse(html)); await sleep(900); }
    const seen = new Set(); const list = [];
    for (const v of got) {
      if (seen.has(v.id) || v.dur < 5 * 60 || v.dur > 3 * 3600 || BAD.test(v.title) || !XMAS.test(v.title)) continue; seen.add(v.id);
      const o = await embeddable(v.id); await sleep(150); if (!o) continue;
      list.push({ yt: v.id, title: v.title, dur: v.dur, ch: o.author_name, es, ads: true });
      if (list.length >= 8) break;
    }
    console.log(`  @${h}: ${list.length}${list[0] ? ' · ' + list[0].title : ''}`);
    by.push(list);
  }
  const mix = []; for (let i = 0; by.some((l) => l[i]); i++) by.forEach((l) => l[i] && mix.push(l[i]));
  return mix;
}
const es = await grab(ES, ['navidad', 'especial de navidad', 'navideño'], 'audio');
const mute = await grab(MUTE, ['christmas', 'navidad'], 'mute');
// intercalar: cada tanto un corto sin palabras entre los capítulos en español
const items = []; let j = 0;
es.forEach((it, i) => { items.push(it); if (i % 3 === 2 && mute[j]) items.push(mute[j++]); });
items.push(...mute.slice(j));
console.log(`✓ Navidad en familia: ${items.length} especiales, ${(items.reduce((a, b) => a + b.dur, 0) / 3600).toFixed(1)} h`);
const F = 'public/seed/tv/channels.json';
const cur = JSON.parse(fs.readFileSync(F, 'utf8')).filter((c) => c.key !== 'fiesta-navidad-yt');
const chan = { key: 'fiesta-navidad-yt', name: 'Navidad en familia', es: 'audio', kids: true, ads: true, months: [11, 12, 1], items };
// va primero en la tele, justo antes de las películas navideñas
const at = cur.findIndex((c) => c.key === 'fiesta-navidad');
cur.splice(at < 0 ? 0 : at, 0, chan);
const nav = cur.find((c) => c.key === 'fiesta-navidad'); if (nav) nav.name = 'Películas de Navidad';
// las fiestas arriba de todo
const fiestas = cur.filter((c) => c.key.startsWith('fiesta-')), rest = cur.filter((c) => !c.key.startsWith('fiesta-'));
fs.writeFileSync(F, JSON.stringify([...fiestas, ...rest].map((c, i) => ({ ...c, n: i + 1 }))));
console.log('Total canales:', fiestas.length + rest.length);

// al final, repaso: solo programas que nombran la fiesta
await import('./tv-fiestas-clean.mjs');
