// Cortos y películas hechos con IA, publicados por sus canales oficiales (festivales y concursos de cine con IA):
// Runway (AI Film Festival), Curious Refuge (AI Film Competition), Higgsfield (concursos), Project Odyssey…
// Solo vídeos de 1:30 a 40 min cuyo título indica que es una obra (no tutoriales ni anuncios), que se puedan incrustar.
// Resultado: public/seed/ai.json      Uso: node scripts/seed-ai.mjs [--list]
import fs from 'node:fs';
const UA = { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/126 Safari/537.36', 'Accept-Language': 'es-ES,es;q=0.9,en;q=0.5' };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const CHANNELS = [
  { h: 'RunwayML', name: 'Runway · AI Film Festival', q: ['AIFF', 'film festival', 'winner', 'short film', 'Gen:48'] },
  { h: 'CuriousRefuge', name: 'Curious Refuge', q: ['AI film', 'winner', 'short film', 'competition'] },
  { h: 'higgsfieldai', name: 'Higgsfield AI', q: ['contest', 'winner', 'short film', 'film'] },
  { h: 'ProjectOdysseyAI', name: 'Project Odyssey', q: ['winner', 'film'] },
];
const WORK = /film|short|festival|winner|ganador|cortometraje|story|award|finalist|AIFF|Gen:48|episode|trailer/i;
const NOT = /c[oó]mo |flujo|gu[ií]a|cre[eé] |as[ií] es como|conversation|panel|fireside|chat|make an|shortlist|in claude|google maps|best ai|tutorial|how to|introducing|course|podcast|live|webinar|update|feature|release|interview|reacts?|review|tips|workflow|masterclass|q&a|announc|launch|pricing|promo|vs\.?|comparison|trailer|camino a cannes|drop a script/i;
const secs = (t) => t.split(':').reduce((a, x) => a * 60 + +x, 0);

function parse(html) {
  const m = html.match(/var ytInitialData = (\{.*?\});<\/script>/s); if (!m) return [];
  const out = []; const seen = new Set();
  JSON.stringify(JSON.parse(m[1]), (k, v) => {
    if (k === 'videoRenderer' && v?.videoId && !seen.has(v.videoId)) {
      seen.add(v.videoId);
      const title = v.title?.runs?.map((r) => r.text).join('') || v.title?.simpleText || '';
      const len = v.lengthText?.simpleText || null;
      out.push({ id: v.videoId, title, len, s: len ? secs(len) : 0, thumb: v.thumbnail?.thumbnails?.slice(-1)[0]?.url });
    }
    return v;
  });
  return out;
}
const all = new Map();
for (const c of CHANNELS) {
  const pages = [`https://www.youtube.com/@${c.h}/videos`, ...c.q.map((q) => `https://www.youtube.com/@${c.h}/search?query=${encodeURIComponent(q)}`)];
  for (const u of pages) {
    const html = await fetch(u, { headers: UA }).then((r) => r.text()).catch(() => '');
    for (const v of parse(html)) if (!all.has(v.id)) all.set(v.id, { ...v, ch: c.name });
    await sleep(700);
  }
}
let list = [...all.values()].filter((v) => v.s >= 90 && v.s <= 40 * 60 && WORK.test(v.title) && !NOT.test(v.title));
if (process.argv.includes('--list')) { list.forEach((v) => console.log(v.ch.padEnd(26), v.len.padStart(6), v.id, v.title.slice(0, 90))); process.exit(0); }
// incrustables + subtítulos
const out = [];
for (const v of list) {
  const o = await fetch(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent('https://www.youtube.com/watch?v=' + v.id)}`).then((r) => (r.ok ? r.json() : null)).catch(() => null);
  if (!o) continue;
  const h = await fetch(`https://www.youtube.com/watch?v=${v.id}&hl=es`, { headers: UA }).then((r) => r.text()).catch(() => '');
  const cm = h.match(/"captionTracks":(\[.*?\])/); let subEs = false, anySub = false;
  if (cm) { try { const t = JSON.parse(cm[1]); anySub = t.length > 0; subEs = t.some((x) => /^es/.test(x.languageCode)); } catch {} }
  const es = /[áéíóúñ¿¡]|\b(el|la|los|las|una|cortometraje)\b/i.test(v.title);
  out.push({ id: `yt-${v.id}`, src: 'yt', type: 'movie', ai: true, short: true, title: v.title.replace(/\s*[|｜-]\s*(Runway|Curious Refuge|Higgsfield.*|AIFF.*)$/i, '').trim(), year: null,
    poster: `https://i.ytimg.com/vi/${v.id}/hqdefault.jpg`, wide: true, min: Math.round(v.s / 60), links: 0,
    watch: [{ kind: 'yt', id: v.id, ch: v.ch, es, subEs, anySub }] });
  await sleep(400);
}
fs.writeFileSync('public/seed/ai.json', JSON.stringify(out));
console.log(`Hecho: ${out.length} obras con IA (${out.filter((x) => x.watch[0].subEs || x.watch[0].es).length} en español o con subtítulos en español)`);
