// Programación del día: para los canales donde importa la actualidad (noticias, política, geopolítica, deportes, streaming…)
// lee la lista pública con fecha de cada canal de YouTube y guarda solo lo de los últimos días en public/seed/tv/actual.json.
// Lo corre GitHub cada dos horas (.github/workflows/deploy.yml). Uso: node scripts/tv-actual.mjs
import fs from 'node:fs';
const PUB = 'https://hijitosuy-cell.github.io/pato-cinema/seed/tv/actual.json', OUT = 'public/seed/tv/actual.json';
const fuentes = JSON.parse(fs.readFileSync('scripts/tv-actual-fuentes.json', 'utf8'));
const BAD = /#shorts?\b|sorteo|giveaway|onlyfans|\+18|sexy|\bsexo\b|sexual|porn|er[oó]tic|casino|desnud|hot tub|prostit|exclusivo (para )?miembros|solo (para )?miembros/i;
const ent = (s) => s.replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
const DIA = 864e5, espera = (n) => new Promise((r) => setTimeout(r, n));
// noticias y deportes tienen que ser de ahora: nada de estirar el plazo a semanas cuando suben poco. [días, hasta cuánto se puede estirar]
const CAT = Object.fromEntries(JSON.parse(fs.readFileSync('public/seed/tv/channels.json', 'utf8')).map((c) => [c.key, c.cat]));
const NOTICIAS = /^Noticias/, DEP_CAT = /^(Deportes|Más deportes|Programas de fútbol|Creadores de fútbol)$/;
const plazo = (k, d) => (NOTICIAS.test(CAT[k] || '') || /^no-/.test(k) ? [Math.min(d, 2), 1.5] : DEP_CAT.test(CAT[k] || '') || k === 'tv-uydeportes' ? [Math.min(d, 3), 5 / 3] : [d, 4]);
// hay cuentas que hacen todo en directo: de esas se leen también las grabaciones de los directos (los programados, sin vistas, no)
const { PROGRAMAS: PRG } = await import('../src/lib/programas.js'); const CON_VIVOS = new Set([...PRG.map((p) => p[0]), 'UCWC7WU0c4fFKqOEMLCnYaKA', 'UCSlUxzqTuLnnvhicqMurTdg', 'UCA4VRT895OOPPHq-pc2V2CQ']);
for (const f of Object.values(fuentes)) f.de = f.de.flatMap((d) => (CON_VIVOS.has(d[0]) ? [d, ['LV' + d[0].slice(2), ...d.slice(1)]] : [d]));
const ids = [...new Set(Object.values(fuentes).flatMap((f) => f.de.map((d) => d[0])))]; const rss = new Map(); let mal = 0;
async function leer(id) {
  const vivo = id.startsWith('LV');   for (let i = 0; i < 3; i++) {
    const r = await fetch(`https://www.youtube.com/feeds/videos.xml?playlist_id=UU${vivo ? 'LV' : 'LF'}${id.slice(2)}`, { signal: AbortSignal.timeout(15000) }).catch(() => null);
    if (r?.ok) { const x = await r.text(); rss.set(id, x.split('<entry>').slice(1).map((e) => [(e.match(/<yt:videoId>([^<]+)/) || [])[1], ent((e.match(/<title>([^<]*)/) || [])[1] || ''), Date.parse((e.match(/<published>([^<]+)/) || [])[1]), +(e.match(/views="(\d+)/) || [])[1] || 0]).filter((v) => v[0] && v[2] && (vivo ? v[3] > 30 : v[3] > 0)).map((v) => v.slice(0, 3))); return; } // sin vistas = estreno programado que todavía no salió (YouTube muestra «Se estrena…»)
    await espera(800 * (i + 1));
  }
  mal++;
}
const cola = [...ids]; await Promise.all([...Array(4)].map(async () => { while (cola.length) { await leer(cola.shift()); await espera(120); } }));
console.log(`${rss.size} fuentes leídas, ${mal} sin respuesta`);
// si YouTube no contestó casi nada, queda la programación más nueva que haya: la publicada o la que vino con los cambios
const local = (() => { try { return JSON.parse(fs.readFileSync(OUT, 'utf8')); } catch { return null; } })();
const web = await fetch(PUB, { signal: AbortSignal.timeout(15000) }).then((r) => (r.ok ? r.json() : null)).catch(() => null);
const previas = [web, local].filter((x) => x?.t && x.c).sort((a, b) => b.t - a.t); const antes = rss.size < ids.length * 0.6 ? previas[0] : null;
const ya = Date.now(), c = antes ? antes.c : {}; if (antes) console.log('YouTube no respondió: queda la programación anterior');
for (const [k, f] of antes ? [] : Object.entries(fuentes)) {
  const no = f.no && new RegExp(f.no, 'i'), re = f.re && new RegExp(f.re, 'i');
  const todo = f.de.map(([id, nombre, libre, reP, noP]) => (rss.get(id) || []).filter((v) => v[2] <= ya && !BAD.test(v[1]) && !no?.test(v[1]) && (!re || libre || re.test(v[1])) && (!reP || new RegExp(reP, 'i').test(v[1])) && !(noP && new RegExp(noP, 'i').test(v[1]))).map((v) => [...v, nombre]));
  // primero lo de estos días; si hay poco se estira, pero nunca más allá de cuatro veces el plazo
  const [dias, tope] = plazo(k, f.dias); let l = []; for (const m of [1, 2, 4].map((m) => Math.min(m, tope))) { l = todo.flatMap((x) => x.filter((v) => ya - v[2] < dias * m * DIA)); if (l.length >= 6) break; }
  l.sort((a, b) => b[2] - a[2]); { const ya = new Set(); l = l.filter((v) => { const k = v[3] + '|' + v[1]; if (ya.has(k)) return false; ya.add(k); return true; }); } // transmisiones de todos los días con el mismo título: solo la última
  // que no salgan muchos seguidos de la misma fuente
  const out = []; while (l.length && out.length < 60) { const u = out.slice(-2).map((v) => v[3]); const i = u.length === 2 && u[0] === u[1] ? l.slice(0, 12).findIndex((v) => v[3] !== u[0]) : 0; out.push(l.splice(Math.max(0, i), 1)[0]); }
  c[k] = out.map((v) => [v[0], v[1].slice(0, 110), Math.round(v[2] / 60000), v[3]]);
}
// agenda: transmisiones deportivas que están en directo o programadas. [video, título, canal, minuto en que empieza]
const { DEPORTES } = await import('../src/lib/deportes.js'); const UA = { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/126 Safari/537.36', 'Accept-Language': 'es-ES,es;q=0.9' };
const pag = async (u) => { await espera(900); const r = await fetch(u, { headers: UA, signal: AbortSignal.timeout(20000) }).catch(() => null); return r?.ok ? r.text() : ''; };
const d = [], leidos = new Set();
for (const [canal, dir, , , relato] of DEPORTES) {
  const m = (await pag(`https://www.youtube.com/${dir}/streams`)).match(/var ytInitialData = (\{.*?\});<\/script>/s); if (!m) continue; const l = []; let mal = 0;
  JSON.stringify(JSON.parse(m[1]), (k, v) => {
    if (k === 'lockupViewModel' && v?.contentId) { const x = JSON.stringify(v.metadata || ''), t = v.metadata?.lockupMetadataViewModel?.title?.content || ''; const insignia = JSON.stringify(v.contentImage || '');
      if ((/Programado para|Scheduled for/i.test(x) || /BADGE_STYLE_LIVE/.test(insignia)) && !BAD.test(t) && !(/paulistao|nsports/.test(dir) ? /coletiva|sorteio|#shorts/i : /ao vivo|sorteo|official draw|e-?euro|re-?air|rueda de prensa|conferencia de prensa|press conference|conferenza|matchday review|fpl |festival|watchparty|training session|gala |#shorts/i).test(t)) l.push([v.contentId, t]); }
    return v; });
  for (const [id, t] of l.filter((x) => !relato || /\bvs?\b|relat|fecha|final|\d\s*-\s*\d|en vivo/i.test(x[1])).slice(0, relato ? 7 : 12)) {
    const h = await pag('https://www.youtube.com/watch?v=' + id); if (!h) mal++; const ini = Date.parse((h.match(/"startTimestamp":"([^"]+)"/) || [])[1]);
    if (ini && ini - ya < 3 * DIA && ya - ini < 12 * 36e5) d.push([id, t.slice(0, 110), canal, Math.round(ini / 60000)]); else if (!ini) mal++;
  }
  if (!mal) leidos.add(canal);
}
// lo que ya se sabía y todavía no pasó no se pierde si algún canal no contestó
for (const e of previas.flatMap((x) => x.d || [])) if (e[3] * 60000 > ya - 4 * 36e5 && !leidos.has(e[2]) && !d.some((x) => x[0] === e[0])) d.push(e);
d.sort((a, b) => a[3] - b[3]); console.log(`agenda deportiva: ${d.length}`); for (const e of d) console.log(`   ${new Date(e[3] * 60000).toISOString().slice(5, 16)} ${e[1]}`);
// programas y señales que están en directo ahora: [cuenta, video, título]. Solo los que se dejan ver dentro de otras páginas
const { PROGRAMAS, SENALES } = await import('../src/lib/programas.js'); let p = [], sinResp = 0;
for (const [id, dir, nombre] of [...PROGRAMAS, ...SENALES]) {
  const h = await pag(`https://www.youtube.com/${encodeURIComponent(dir)}/streams`), m = h.match(/var ytInitialData = (\{.*?\});<\/script>/s); if (!m) { sinResp++; continue; } const l = [];
  JSON.stringify(JSON.parse(m[1]), (k, v) => { if (k === 'lockupViewModel' && v?.contentId && /BADGE_STYLE_LIVE/.test(JSON.stringify(v.contentImage || ''))) l.push([v.contentId, v.metadata?.lockupMetadataViewModel?.title?.content || nombre]); return v; });
  for (const [v, t] of l.filter((x) => !BAD.test(x[1]) && !p.some((y) => y[2] === x[1].slice(0, 110))).slice(0, 3)) { await espera(300); const o = await fetch(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent('https://www.youtube.com/watch?v=' + v)}`, { signal: AbortSignal.timeout(10000) }).catch(() => null); if (o?.ok) { p.push([id, v, t.slice(0, 110)]); break; } }
}
// cámaras en vivo (animales, ciudades, trenes…): las que están transmitiendo ahora y se dejan ver en otras páginas
const { camaras } = await import('./tv-camaras.mjs'); Object.assign(c, await camaras(pag, (k) => previas.map((x) => x.c[k]).find((x) => x?.length), BAD));
if (sinResp > 40) p = previas[0]?.p || []; console.log(`en directo ahora: ${p.length} (${sinResp} sin respuesta)`); for (const x of p) console.log(`   ${[...PROGRAMAS, ...SENALES].find((y) => y[0] === x[0])[2]}: ${x[2]}`);
// youtubers: los videos que suben se suman adelante de su canal (lo anterior queda). La duración se lee una sola vez por video
{ const canales = JSON.parse(fs.readFileSync('public/seed/tv/channels.json', 'utf8')).filter((x) => x.ytcanal); const sabidas = new Map();
  for (const x of previas) for (const [k, l] of Object.entries(x.c || {})) if (k.startsWith('n:')) for (const v of l) if (v[2]) sabidas.set(v[0], v[2]);
  const dur = async (id) => { if (sabidas.has(id)) return sabidas.get(id); const h = await pag('https://www.youtube.com/watch?v=' + id); const s = +(h.match(/"lengthSeconds":"(\d+)"/) || [])[1] || 0; if (s) sabidas.set(id, s); return s; };
  let nuevos = 0;
  for (const ch of canales) {
    const ya2 = new Set(ch.items.map((v) => v[0])), no = ch.ytno && new RegExp(ch.ytno, 'i'), l = [];
    for (const cid of ch.ytcanal) { if (!rss.has(cid)) await leer(cid); for (const v of rss.get(cid) || []) if (!ya2.has(v[0]) && ya - v[2] < 45 * DIA && !BAD.test(v[1]) && !no?.test(v[1])) l.push(v); }
    l.sort((a, b) => b[2] - a[2]); const out = [];
    for (const v of l.slice(0, 15)) { const s = await dur(v[0]); if (s >= (ch.ytmin || 120) && s <= (ch.ytmax || 3 * 3600)) out.push([v[0], v[1].slice(0, 110), s]); }
    if (out.length) { c['n:' + ch.key] = out; nuevos += out.length; } else { const vieja = previas.map((x) => x.c?.['n:' + ch.key]).find((x) => x?.length); if (vieja) c['n:' + ch.key] = vieja; }
  }
  console.log(`youtubers: ${nuevos} videos nuevos en ${canales.length} canales`); }
// títulos sin emojis, etiquetas ni GRITOS
const { prolijo } = await import('./limpia-titulos.mjs'); for (const l of Object.values(c)) for (const v of l) if (typeof v[1] === 'string') v[1] = prolijo(v[1]); for (const e of d) e[1] = prolijo(e[1]); for (const x of p) x[2] = prolijo(x[2]);
fs.writeFileSync(OUT, JSON.stringify({ t: antes ? antes.t : ya, t2: ya, c, d, p }));
for (const [k, l] of Object.entries(c)) if (!k.startsWith('cam-')) console.log(`${l.length >= 3 ? '✓' : '✗'} ${k}: ${l.length}${l[0] ? ` · lo último hace ${((ya - l[0][2] * 60000) / 36e5).toFixed(0)} h, lo más viejo ${((ya - Math.min(...l.map((v) => v[2])) * 60000) / DIA).toFixed(0)} días` : ''}`);
