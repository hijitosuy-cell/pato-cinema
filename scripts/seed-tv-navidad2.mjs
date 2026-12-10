// Pato TV: más Navidad.
//  · Canal 1 «Navidad en familia»: especiales navideños de muchas más series, siempre desde su canal OFICIAL en español.
//  · Canal 2 «Películas de Navidad»: películas navideñas completas en español, solo de canales VERIFICADOS de distribuidoras
//    (con la insignia oficial de YouTube y nombre de canal de cine). Las candidatas se guardan en scripts/navidad-pelis.json
//    para revisarlas a mano antes de sumarlas (node scripts/seed-tv-navidad2.mjs --pelis-ok).
import fs from 'node:fs';
const UA = { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/126 Safari/537.36', 'Accept-Language': 'es-ES,es;q=0.9' };
const secs = (t) => String(t).split(':').reduce((a, x) => a * 60 + +x, 0);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const nrm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]/g, '');
const XMAS = /navidad|navideñ|nochebuena|pap[aá] noel|santa claus|reyes magos|año nuevo|christmas|xmas|\bsanta\b|duende|reno|trineo|regalos de|[aá]rbol de navidad|esp[ií]ritu navide/i;
const BAD = /#shorts|podcast|en vivo|\blive\b|tr[aá]iler|teaser|promo|karaoke|canci[oó]n|villancico|music video|juguetes|unboxing|asmr|reacci[oó]n|reaction|review|\btoy|\+18|sexy|terror|horror/i;
const F = 'public/seed/tv/channels.json';
const page = (u) => fetch(u, { headers: UA }).then((r) => (r.ok ? r.text() : '')).catch(() => '');
const data = (html) => { const m = html.match(/var ytInitialData = (\{.*?\});<\/script>/s); try { return m ? JSON.parse(m[1]) : null; } catch { return null; } };
function videos(html) {
  const d = data(html); if (!d) return []; const out = []; const seen = new Set();
  JSON.stringify(d, (k, v) => {
    if ((k === 'videoRenderer' || k === 'gridVideoRenderer') && v?.videoId && !seen.has(v.videoId)) { seen.add(v.videoId); const len = v.lengthText?.simpleText; if (len) out.push({ id: v.videoId, title: v.title?.runs?.map((r) => r.text).join('') || v.title?.simpleText || '', dur: secs(len), owner: v.ownerText?.runs?.[0]?.text || '', badges: JSON.stringify(v.ownerBadges || []) }); }
    if (k === 'lockupViewModel' && v?.contentId && v.contentType === 'LOCKUP_CONTENT_TYPE_VIDEO' && !seen.has(v.contentId)) { const js = JSON.stringify(v); const len = (js.match(/"text":"(\d{1,2}(?::\d{2}){1,2})"/) || [])[1]; if (len) { seen.add(v.contentId); out.push({ id: v.contentId, title: v.metadata?.lockupMetadataViewModel?.title?.content || '', dur: secs(len) }); } }
    return v;
  });
  return out;
}
async function resolve(name) {
  const d = data(await page(`https://www.youtube.com/results?search_query=${encodeURIComponent(name)}&sp=EgIQAg%253D%253D`)); if (!d) return null;
  const found = []; JSON.stringify(d, (k, v) => { if (k === 'channelRenderer' && v?.channelId) found.push({ title: v.title?.simpleText || '', url: v.navigationEndpoint?.browseEndpoint?.canonicalBaseUrl || '' }); return v; });
  const n = nrm(name);
  return found.find((c) => nrm(c.title) === n) || found.find((c) => nrm(c.title).includes(n) || (n.length > 5 && n.includes(nrm(c.title)))) || null;
}
async function info(id) {
  for (let t = 0; t < 2; t++) {
    const w = await page(`https://www.youtube.com/watch?v=${id}&hl=es`);
    const m = w.match(/var ytInitialPlayerResponse = (\{.*?\});(?:var|<\/script>)/s); if (!m) { await sleep(3000); continue; }
    let p; try { p = JSON.parse(m[1]); } catch { return null; }
    if (p.playabilityStatus?.status !== 'OK' || !p.playabilityStatus?.playableInEmbed) return null;
    if (p.microformat?.playerMicroformatRenderer?.isFamilySafe === false || p.videoDetails?.isLiveContent) return null;
    const f = p.streamingData?.adaptiveFormats || [];
    const h = Math.max(0, ...f.map((x) => x.height || +(x.qualityLabel || '').replace(/p.*/, '') || 0));
    const lang = (w.match(/"defaultAudioLanguage":"([a-z-]+)/i) || [])[1] || '';
    const tracks = [...new Set(f.map((x) => x.audioTrack?.displayName).filter(Boolean))];
    return { h, lang, es: tracks.some((x) => /^espa[nñ]ol/i.test(x)), author: p.videoDetails?.author || '' };
  }
  return null;
}
// canales oficiales en español con especiales navideños (se buscan por nombre)
const SERIES = ['El Chavo Animado', 'Bob Esponja en Español', 'Nick Jr. en Español', 'Masha y el Oso', 'Miraculous Ladybug Español', 'PJ Masks Español Latino', 'PAW Patrol en Español', 'Bluey Español Latino', 'Pingu en Español', 'Oggy y las Cucarachas', 'Zig y Sharko', 'Los Pitufos', 'Garfield', 'Pocoyó', 'Peppa Pig Español Latino', 'Plaza Sésamo', 'Caillou en Español', 'Barney en Español', 'Simón Super Conejo', 'Teletubbies en Español', 'Mr. Magoo Español', 'Lucky Luke', 'Dora la Exploradora', 'Cartoon Network LA', 'WB Kids Latino', 'Rugrats en Español', 'Los Thornberrys', 'Clifford en Español', 'Super Wings Español', 'Robocar Poli Español', 'Ben y Holly', 'Pinky Dinky Doo', 'Tom y Jerry en Español', 'Little Baby Bum'];
async function series() {
  const by = [];
  for (const name of SERIES) {
    const ch = await resolve(name); await sleep(900);
    if (!ch?.url) { console.log(`  ✗ ${name}`); continue; }
    const got = []; for (const q of ['especial de navidad', 'navidad', 'navideño', 'papá noel']) { got.push(...videos(await page(`https://www.youtube.com${ch.url}/search?query=${encodeURIComponent(q)}`))); await sleep(800); }
    const seen = new Set(); const list = [];
    for (const v of got) {
      if (list.length >= 12) break;
      if (seen.has(v.id) || v.dur < 5 * 60 || v.dur > 3 * 3600 || BAD.test(v.title) || !XMAS.test(v.title)) continue; seen.add(v.id);
      const i = await info(v.id); await sleep(300);
      if (!i || i.h < 480 || (i.lang && !/^es/.test(i.lang) && !i.es)) continue;
      list.push({ yt: v.id, title: v.title, dur: v.dur, ch: i.author || ch.title, es: 'audio', hd: i.h, ads: true });
    }
    console.log(`  ${name} → ${ch.title}: ${list.length}${list[0] ? ' · ' + list[0].title.slice(0, 50) : ''}`);
    by.push(list);
  }
  const mix = []; for (let i = 0; by.some((l) => l[i]); i++) by.forEach((l) => l[i] && mix.push(l[i]));
  return mix;
}
// películas: búsqueda ordenada por vistas, solo de canales verificados de cine/distribuidoras
const OFFICIAL = /pel[ií]cula|movie|cine|film|kids|familia|family|tv\b|channel|studio|entertainment/i;
async function pelis() {
  const qs = ['película navideña completa en español', 'película de navidad completa en español latino', 'película navidad familiar completa español', 'christmas movie full movie spanish', 'película de navidad completa doblada', 'película navideña animada completa en español'];
  const got = []; for (const q of qs) { got.push(...videos(await page(`https://www.youtube.com/results?search_query=${encodeURIComponent(q)}&sp=CAMSAhAB`))); await sleep(1200); }
  const seen = new Set(); const list = [];
  for (const v of got) {
    if (seen.has(v.id) || v.dur < 60 * 60 || v.dur > 3 * 3600 || BAD.test(v.title) || !XMAS.test(v.title)) continue; seen.add(v.id);
    if (!/VERIFIED/.test(v.badges || '') || !OFFICIAL.test(v.owner || '')) continue;
    const i = await info(v.id); await sleep(400);
    if (!i || i.h < 720 || (i.lang && !/^es/.test(i.lang) && !i.es)) continue;
    list.push({ yt: v.id, title: v.title, dur: v.dur, ch: i.author || v.owner, es: 'audio', hd: i.h, ads: true });
    console.log(`  peli: ${v.title.slice(0, 70)} · ${v.owner} · ${i.h}p · ${Math.round(v.dur / 60)} min`);
  }
  return list;
}
const all = JSON.parse(fs.readFileSync(F, 'utf8'));
const ch1 = all.find((c) => c.key === 'fiesta-navidad-yt'), ch2 = all.find((c) => c.key === 'fiesta-navidad');
if (process.argv.includes('--pelis-ok')) {
  const ok = JSON.parse(fs.readFileSync('scripts/navidad-pelis.json', 'utf8'));
  const have = new Set(ch2.items.map((x) => x.yt).filter(Boolean));
  const add = ok.filter((x) => !have.has(x.yt));
  // en español primero; las clásicas con subtítulos se intercalan después
  const mixed = []; let j = 0; add.forEach((x, i) => { mixed.push(x); if (i % 2 === 1 && ch2.items[j]) mixed.push(ch2.items[j++]); }); mixed.push(...ch2.items.slice(j));
  ch2.items = mixed; fs.writeFileSync(F, JSON.stringify(all)); console.log('Películas de Navidad:', ch2.items.length);
} else {
  const s = await series();
  const have = new Set(ch1.items.map((x) => x.yt));
  const add = s.filter((x) => !have.has(x.yt));
  const merged = []; const a = [...ch1.items]; let i = 0, j = 0;
  while (i < a.length || j < add.length) { if (j < add.length) merged.push(add[j++]); if (j < add.length) merged.push(add[j++]); if (i < a.length) merged.push(a[i++]); }
  ch1.items = merged;
  console.log(`✓ Navidad en familia: ${ch1.items.length} especiales (${add.length} nuevos), ${(ch1.items.reduce((x, y) => x + y.dur, 0) / 3600).toFixed(1)} h`);
  const p = await pelis();
  fs.writeFileSync('scripts/navidad-pelis.json', JSON.stringify(p, null, 1));
  console.log(`✓ Películas candidatas para revisar: ${p.length}`);
  // se vuelve a leer por si otro script escribió mientras tanto
  const now = JSON.parse(fs.readFileSync(F, 'utf8')); const k = now.findIndex((c) => c.key === 'fiesta-navidad-yt'); now[k] = ch1;
  fs.writeFileSync(F, JSON.stringify(now));
}
