// Pato TV: canales de creadores de YouTube (viajes, humor, misterio, documentales, ciencia) y especiales de fiestas.
// Solo canales OFICIALES de cada creador, siempre en español: hablados en español o con el doblaje oficial al español
// que YouTube trae en el mismo video (MrBeast, Drew Binsky…). Solo videos en 720p o más, que dejan verse dentro de la app.
// Uso: node scripts/seed-tv-creators.mjs
import fs from 'node:fs';
const UA = { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/126 Safari/537.36', 'Accept-Language': 'es-ES,es;q=0.9' };
const secs = (t) => String(t).split(':').reduce((a, x) => a * 60 + +x, 0);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const { isAdult } = await import('../src/lib/archive.js');
const BAD = /#shorts|podcast|en vivo|\blive\b|directo|tr[aá]iler|teaser|promo|sorteo|giveaway|unboxing|asmr|reacci[oó]n|reaction|gore|asesin|cad[aá]ver|suicid|perturbador|no deber[ií]as ver|deep ?web|onlyfans|\+18/i;
// canales: handle → si habla español ('es') o trae doblaje oficial al español ('dub')
const CH = [
  { key: 'yt-fede', name: 'Fede Vigevani', cat: 'Creadores', per: 40, from: [['FedeVigevani', 'es']] },
  { key: 'yt-viajes', name: 'Viajes por el mundo', cat: 'Creadores', per: 10,
    from: [['LuisitoComunica', 'es'], ['Clavero', 'es'], ['HiClavero', 'es'], ['alanxelmundo', 'es'], ['ANTONIODEVIAJE', 'es'], ['MisiasPeroViajeras', 'es'], ['Ktraveling', 'es'], ['drewbinsky', 'dub']] },
  { key: 'yt-misterio', name: 'Misterios y enigmas', cat: 'Creadores', per: 16, from: [['DrossRotzank', 'es'], ['JasonThores', 'es'], ['MysteryWorld', 'es']] },
  { key: 'yt-retos', name: 'Retos y aventuras', cat: 'Creadores', per: 20, from: [['MrBeast', 'dub'], ['CuriosidadesconMike', 'es']] },
  { key: 'yt-docs', name: 'Documentales en español', cat: 'Cultura y documentales', per: 14, from: [['NationalGeographicEspanol', 'es'], ['DWDocumental', 'es'], ['FreeDocumentaryEspanol', 'es']] },
  { key: 'yt-ciencia', name: 'Ciencia para curiosos', cat: 'Cultura y documentales', per: 18, from: [['QuantumFracture', 'es'], ['DotCSV', 'es']] },
];
// dibujos clásicos de canales oficiales en español, con variedad de series (cada búsqueda es una serie)
const WB = 'WBKidsLatino';
const TOONS = [
  { key: 'yt-clasicos', name: 'Looney Tunes y Tom y Jerry', kids: true, per: 60, from: [[WB, 'es', ['Tom y Jerry', 'Looney Tunes', 'Bugs Bunny', 'Pato Lucas', 'Correcaminos', 'Piolín y Silvestre', 'Porky', 'Taz', 'Speedy Gonzalez', 'Tom y Jerry Show']]] },
  { key: 'yt-hanna', name: 'Picapiedra, Scooby y Don Gato', kids: true, per: 50, from: [[WB, 'es', ['Los Picapiedra', 'Scooby-Doo dónde estás', 'Los Supersónicos', 'Don Gato', 'Oso Yogui', 'Pájaros locos Hanna Barbera', 'Los Autos Locos', 'Tiro Loco McGraw', 'Johnny Bravo', 'Scooby-Doo']], ['DonGatoLATAM', 'es', ['Don Gato', 'episodio']]] },
  { key: 'yt-tarde', name: 'Caricaturas de la tarde', kids: true, per: 12, from: [['CartoonLA', 'es', ['episodio completo', 'capítulo completo', 'episodios completos']], ['NickEnEspañol', 'es', ['episodio completo', 'Bob Esponja episodio', 'capítulo completo']], ['MashaOso', 'es', ['episodios completos', 'capítulos']], ['MrMagoo.Official', 'es', ['compilación', 'episodio']], ['luckylukecastellano', 'es', ['episodio completo', 'capítulo']]] },
];
// especiales de fiestas con los mismos creadores (solo en sus meses)
const ALL = [...new Set(CH.flatMap((c) => c.from.map(([h, l]) => h + '|' + l)))].map((x) => x.split('|'));
const FIESTAS = [
  { key: 'fiesta-navidad-mundo', name: 'Navidad por el mundo', months: [12, 1], re: /navidad|navideñ|nochebuena|papá noel|santa claus|reyes magos|año nuevo|christmas/i, q: ['navidad', 'año nuevo'] },
  { key: 'fiesta-halloween-misterio', name: 'Noche de Halloween', months: [10, 11], re: /halloween|d[ií]a de muertos|embrujad|fantasma|paranormal|maldit/i, q: ['halloween', 'paranormal', 'día de muertos'] },
];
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
const page = (u) => fetch(u, { headers: UA }).then((r) => (r.ok ? r.text() : '')).catch(() => '');
// ficha del video: ¿se puede insertar?, ¿apto?, calidad máxima y pistas de audio
async function info(id) {
  const w = await page(`https://www.youtube.com/watch?v=${id}&hl=es`);
  const m = w.match(/var ytInitialPlayerResponse = (\{.*?\});(?:var|<\/script>)/s); if (!m) return null;
  let p; try { p = JSON.parse(m[1]); } catch { return null; }
  if (p.playabilityStatus?.status !== 'OK' || !p.playabilityStatus?.playableInEmbed) return null;
  const mf = p.microformat?.playerMicroformatRenderer || {};
  if (mf.isFamilySafe === false || p.videoDetails?.isLiveContent) return null;
  const f = p.streamingData?.adaptiveFormats || [];
  const h = Math.max(0, ...f.map((x) => x.height || +(x.qualityLabel || '').replace(/p.*/, '') || 0));
  const tracks = [...new Set(f.map((x) => x.audioTrack?.displayName).filter(Boolean))];
  return { h, es: tracks.some((t) => /^espa[nñ]ol/i.test(t)), author: p.videoDetails?.author || '' };
}
async function grab(handle, lang, { n, re, qs }) {
  let got = [];
  if (qs) {
    // un poco de cada búsqueda (cada serie), intercalado, para que haya variedad
    const per = []; for (const q of qs) { per.push(parse(await page(`https://www.youtube.com/@${encodeURIComponent(handle)}/search?query=${encodeURIComponent(q)}`))); await sleep(800); }
    for (let i = 0; per.some((l) => l[i]); i++) per.forEach((l) => l[i] && got.push(l[i]));
  }
  else { got.push(...parse(await page(`https://www.youtube.com/@${encodeURIComponent(handle)}/videos`))); await sleep(800); }
  const list = []; const seen = new Set(); let marat = 0;
  for (const v of got) {
    if (list.length >= n) break;
    if (/marat[oó]n|compilaci[oó]n/i.test(v.title) && v.dur > 40 * 60) { if (marat >= 2) continue; marat++; }
    if (seen.has(v.id) || v.dur < 6 * 60 || v.dur > 2.5 * 3600 || BAD.test(v.title) || isAdult(v.title) || (re && !re.test(v.title))) continue; seen.add(v.id);
    const i = await info(v.id); await sleep(300);
    if (!i || i.h < 720 || (lang === 'dub' && !i.es)) continue;
    list.push({ yt: v.id, title: v.title, dur: v.dur, ch: i.author, es: 'audio', ...(lang === 'dub' ? { dub: true } : {}), hd: i.h, ads: true });
  }
  console.log(`  @${handle}: ${list.length}${list[0] ? ' · ' + list[0].title.slice(0, 60) : ''}`);
  // mejor calidad primero: lo que está en 1080p o más va adelante
  return [...list.filter((x) => x.hd >= 1080), ...list.filter((x) => x.hd < 1080)];
}
const mix = (by) => { const out = []; for (let i = 0; by.some((l) => l[i]); i++) by.forEach((l) => l[i] && out.push(l[i])); return out; };
const made = [];
const ONLY = process.argv[2] === 'dibujos';
for (const c of ONLY ? TOONS : [...CH, ...TOONS]) {
  const by = []; for (const [h, l, qs] of c.from) by.push(await grab(h, l, { n: c.per, qs }));
  const items = mix(by);
  console.log(`✓ ${c.name}: ${items.length} videos, ${(items.reduce((a, b) => a + b.dur, 0) / 3600).toFixed(1)} h`);
  if (items.length >= 6) made.push({ key: c.key, name: c.name, es: 'audio', kids: !!c.kids, ads: true, ...(c.cat ? { cat: c.cat } : {}), items });
}
for (const f of ONLY ? [] : FIESTAS) {
  const by = []; for (const [h, l] of ALL) by.push(await grab(h, l, { n: 4, re: f.re, qs: f.q }));
  const items = mix(by);
  console.log(`✓ ${f.name}: ${items.length} especiales`);
  if (items.length >= 5) made.push({ key: f.key, name: f.name, es: 'audio', kids: false, ads: true, months: f.months, items });
}
const F = 'public/seed/tv/channels.json';
const all0 = JSON.parse(fs.readFileSync(F, 'utf8'));
const byKey = new Map(made.map((c) => [c.key, c]));
// los que ya existían quedan en su lugar; los nuevos de dibujos van tras los otros dibujos y los de creadores antes del cine
let cur = all0.map((c) => (byKey.has(c.key) ? byKey.get(c.key) : c));
const fresh = made.filter((c) => !all0.some((o) => o.key === c.key));
const put = (list, before) => { const at = cur.findIndex((c) => c.key === before); cur.splice(at < 0 ? cur.length : at, 0, ...list); };
put(fresh.filter((c) => c.kids && !c.key.startsWith('fiesta-')), 'yt-80s');
put(fresh.filter((c) => !c.kids && !c.key.startsWith('fiesta-')), 'cine-es');
cur.push(...fresh.filter((c) => c.key.startsWith('fiesta-')));
const fiestas = cur.filter((c) => c.key.startsWith('fiesta-')), rest = cur.filter((c) => !c.key.startsWith('fiesta-'));
fs.writeFileSync(F, JSON.stringify([...fiestas, ...rest].map((c, i) => ({ ...c, n: i + 1 }))));
console.log('Total canales:', fiestas.length + rest.length);
