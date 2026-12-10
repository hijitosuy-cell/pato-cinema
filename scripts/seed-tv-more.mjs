// Pato TV: más canales de creadores OFICIALES de YouTube, buscando cada canal por su nombre (se muestra cuál encontró).
// Streamers (Ibai…), charla de fútbol (AZZ, Davo, La Cobra…), resúmenes y partidos completos de las ligas oficiales,
// otros deportes, youtubers con buen contenido, viajeros y misterios menos conocidos. Siempre en español,
// en 720p o más, aptos y que dejen verse dentro de la app.
// Uso: node scripts/seed-tv-more.mjs [clave …]
import fs from 'node:fs';
const UA = { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/126 Safari/537.36', 'Accept-Language': 'es-ES,es;q=0.9' };
const secs = (t) => String(t).split(':').reduce((a, x) => a * 60 + +x, 0);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const { isAdult } = await import('../src/lib/archive.js');
const BAD = /#shorts|podcast|en vivo|\blive\b|directo|tr[aá]iler|teaser|sorteo|giveaway|asmr|gore|cad[aá]ver|suicid|perturbador|deep ?web|onlyfans|\+18|sexy|casino|apuesta/i;
const nrm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]/g, '');
// [nombre a buscar, búsquedas dentro del canal (opcional)]
const CH = [
  { key: 'yt-streamers', name: 'Ibai y streamers', cat: 'Creadores', per: 12, min: 6, from: [['Ibai'], ['TheGrefg'], ['Spreen'], ['Coscu'], ['DjMaRiiO'], ['Rivers'], ['Juan Guarnizo'], ['Quackity']] },
  { key: 'yt-futbol-charla', name: 'Fútbol: charla y análisis', cat: 'Deportes', per: 12, min: 6, from: [['AZZ'], ['Davo Xeneize'], ['La Cobra'], ['Gerard Romero'], ['El Chiringuito TV'], ['Mister Chip'], ['Fútbol Total']] },
  { key: 'yt-resumenes', name: 'Resúmenes de fútbol', cat: 'Deportes', per: 16, min: 2, max: 20, re: /resumen|highlights|goles/i, from: [['LALIGA EA SPORTS', ['resumen']], ['CONMEBOL Libertadores', ['resumen', 'goles']], ['CONMEBOL Sudamericana', ['resumen']], ['AUFTV', ['resumen', 'goles']], ['Liga Profesional de Fútbol', ['resumen']], ['Liga BBVA MX', ['resumen']], ['ESPN Fans', ['resumen']]] },
  { key: 'yt-futbol-clasicos', name: 'Partidos históricos completos', cat: 'Deportes', per: 12, min: 80, max: 200, re: /partido completo|completo|full match/i, from: [['CONMEBOL', ['partido completo']], ['CONMEBOL Libertadores', ['partido completo']], ['FIFA', ['partido completo', 'en español']], ['Selección Argentina', ['partido completo']], ['LALIGA EA SPORTS', ['partido completo']]] },
  { key: 'yt-deportes', name: 'Más deportes', cat: 'Deportes', per: 12, min: 3, max: 120, from: [['NBA en Español'], ['Liga Endesa', ['resumen']], ['Red Bull España'], ['Teledeporte'], ['Roland Garros en español']] },
  { key: 'yt-buenos', name: 'Youtubers con buen contenido', cat: 'Creadores', per: 8, min: 6, from: [['Jaime Altozano'], ['Ter'], ['Date un Vlog'], ['Bully Magnets'], ['Pero eso es otra historia'], ['Memorias de Pez'], ['CdeCiencia'], ['En Pocas Palabras Kurzgesagt'], ['QuantumFracture'], ['Academia Play'], ['Nate Gentile']] },
  { key: 'yt-viajeros', name: 'Viajeros por descubrir', cat: 'Creadores', per: 8, min: 8, from: [['Jabiertzo'], ['Diario de un Mochilero'], ['Salvador Raya'], ['Mochileros TV'], ['Viajando con Mirko'], ['Los Viajes de Ali'], ['Expedición Mundo'], ['Un Mundo Inmenso']] },
  { key: 'yt-misterios2', name: 'Misterios e historias ocultas', cat: 'Creadores', per: 8, min: 8, from: [['Lord Draugr'], ['Tenebris'], ['El Abismo'], ['Archivo Oscuro'], ['Misterios del Mundo'], ['Detrás de la Leyenda'], ['Proyecto Ñ'], ['Hilo Negro']] },
  { key: 'yt-golazos', name: 'Golazos, jugadas y bloopers', cat: 'Deportes', per: 14, min: 2, max: 30, re: /gol|jugad|blooper|mejores|atajad|regate|skills|lujos|tapad|errores|insólit|curios/i, from: [['LALIGA EA SPORTS', ['mejores goles', 'golazos', 'mejores jugadas', 'bloopers', 'mejores paradas']], ['CONMEBOL Libertadores', ['golazos', 'mejores goles', 'atajadas']], ['CONMEBOL Sudamericana', ['golazos', 'mejores goles']], ['FIFA', ['mejores goles', 'golazos', 'en español']], ['ESPN Fans', ['golazos', 'jugadas', 'bloopers', 'insólito']], ['AUFTV', ['golazos', 'mejores goles']], ['Liga BBVA MX', ['golazos', 'mejores goles']]] },
  { key: 'yt-biblia', name: 'Superlibro y la Biblia', cat: 'Cultura y documentales', per: 30, min: 5, from: [['Superlibro', ['episodio completo', 'Superlibro']], ['BibleProject Español']] },
];
const page = (u) => fetch(u, { headers: UA }).then((r) => (r.ok ? r.text() : '')).catch(() => '');
const data = (html) => { const m = html.match(/var ytInitialData = (\{.*?\});<\/script>/s); try { return m ? JSON.parse(m[1]) : null; } catch { return null; } };
async function resolve(name) {
  const d = data(await page(`https://www.youtube.com/results?search_query=${encodeURIComponent(name)}&sp=EgIQAg%253D%253D`)); if (!d) return null;
  const found = []; JSON.stringify(d, (k, v) => { if (k === 'channelRenderer' && v?.channelId) found.push({ title: v.title?.simpleText || '', url: v.navigationEndpoint?.browseEndpoint?.canonicalBaseUrl || '', subs: v.videoCountText?.simpleText || v.subscriberCountText?.simpleText || '' }); return v; });
  const n = nrm(name);
  return found.find((c) => nrm(c.title) === n) || found.find((c) => nrm(c.title).includes(n) || (n.length > 5 && n.includes(nrm(c.title)))) || null;
}
function videos(html) {
  const d = data(html); if (!d) return []; const out = []; const seen = new Set();
  JSON.stringify(d, (k, v) => {
    if ((k === 'videoRenderer' || k === 'gridVideoRenderer') && v?.videoId && !seen.has(v.videoId)) { seen.add(v.videoId); const len = v.lengthText?.simpleText; if (len) out.push({ id: v.videoId, title: v.title?.runs?.map((r) => r.text).join('') || v.title?.simpleText || '', dur: secs(len) }); }
    if (k === 'lockupViewModel' && v?.contentId && v.contentType === 'LOCKUP_CONTENT_TYPE_VIDEO' && !seen.has(v.contentId)) { const js = JSON.stringify(v); const len = (js.match(/"text":"(\d{1,2}(?::\d{2}){1,2})"/) || [])[1]; if (len) { seen.add(v.contentId); out.push({ id: v.contentId, title: v.metadata?.lockupMetadataViewModel?.title?.content || '', dur: secs(len) }); } }
    return v;
  });
  return out;
}
async function info(id) {
  for (let t = 0; t < 2; t++) {
    const w = await page(`https://www.youtube.com/watch?v=${id}&hl=es`);
    const m = w.match(/var ytInitialPlayerResponse = (\{.*?\});(?:var|<\/script>)/s); if (!m) { await sleep(3000); continue; }
    let p; try { p = JSON.parse(m[1]); } catch { return null; }
    if (p.playabilityStatus?.status !== 'OK' || !p.playabilityStatus?.playableInEmbed) return null;
    const mf = p.microformat?.playerMicroformatRenderer || {};
    if (mf.isFamilySafe === false || p.videoDetails?.isLiveContent) return null;
    const f = p.streamingData?.adaptiveFormats || [];
    const h = Math.max(0, ...f.map((x) => x.height || +(x.qualityLabel || '').replace(/p.*/, '') || 0));
    const tracks = [...new Set(f.map((x) => x.audioTrack?.displayName).filter(Boolean))];
    // idioma: el del video (o una pista doblada al español)
    const lang = (w.match(/"defaultAudioLanguage":"([a-z-]+)/i) || [])[1] || '';
    return { h, es: tracks.some((x) => /^espa[nñ]ol/i.test(x)), lang, author: p.videoDetails?.author || '' };
  }
  return null;
}
async function grab(c, [name, qs]) {
  const ch = await resolve(name); await sleep(900);
  if (!ch?.url) { console.log(`  ✗ ${name}: no encontrado`); return []; }
  let got = [];
  if (qs) { const per = []; for (const q of qs) { per.push(videos(await page(`https://www.youtube.com${ch.url}/search?query=${encodeURIComponent(q)}`))); await sleep(800); } for (let i = 0; per.some((l) => l[i]); i++) per.forEach((l) => l[i] && got.push(l[i])); }
  else { got = videos(await page(`https://www.youtube.com${ch.url}/videos`)); await sleep(800); }
  const list = []; const seen = new Set();
  for (const v of got) {
    if (list.length >= c.per) break;
    if (seen.has(v.id)) continue; seen.add(v.id);
    if (v.dur < (c.min || 6) * 60 || v.dur > (c.max || 150) * 60 || BAD.test(v.title) || isAdult(v.title) || (c.re && !c.re.test(v.title))) continue;
    const i = await info(v.id); await sleep(350);
    if (!i || i.h < 720) continue;
    if (i.lang && !/^es/.test(i.lang) && !i.es) continue; // solo en español (o con doblaje oficial)
    list.push({ yt: v.id, title: v.title, dur: v.dur, ch: i.author || ch.title, es: 'audio', ...(i.lang && !/^es/.test(i.lang) ? { dub: true } : {}), hd: i.h, ads: true });
  }
  console.log(`  ${name} → ${ch.title} (${ch.url}): ${list.length}${list[0] ? ' · ' + list[0].title.slice(0, 55) : ''}`);
  // mejor calidad primero: lo que está en 1080p o más va adelante
  return [...list.filter((x) => x.hd >= 1080), ...list.filter((x) => x.hd < 1080)];
}
const mix = (by) => { const out = []; for (let i = 0; by.some((l) => l[i]); i++) by.forEach((l) => l[i] && out.push(l[i])); return out; };
const only = process.argv.slice(2); const made = [];
for (const c of CH.filter((x) => !only.length || only.includes(x.key))) {
  const by = []; for (const s of c.from) by.push(await grab(c, s));
  const items = mix(by);
  console.log(`✓ ${c.name}: ${items.length} videos, ${(items.reduce((a, b) => a + b.dur, 0) / 3600).toFixed(1)} h`);
  if (items.length >= 6) made.push({ key: c.key, name: c.name, es: 'audio', kids: false, ads: true, cat: c.cat, items });
}
const F = 'public/seed/tv/channels.json';
const all0 = JSON.parse(fs.readFileSync(F, 'utf8'));
const byKey = new Map(made.map((c) => [c.key, c]));
const cur = all0.map((c) => (byKey.has(c.key) ? byKey.get(c.key) : c));
const fresh = made.filter((c) => !all0.some((o) => o.key === c.key));
const at = cur.findIndex((c) => c.key === 'cine-es'); cur.splice(at < 0 ? cur.length : at, 0, ...fresh);
fs.writeFileSync(F, JSON.stringify(cur.map((c, i) => ({ ...c, n: i + 1 }))));
console.log('Total canales:', cur.length);
