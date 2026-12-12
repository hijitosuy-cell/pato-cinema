// Programación del día: para los canales donde importa la actualidad (noticias, política, geopolítica, deportes, streaming…)
// lee la lista pública con fecha de cada canal de YouTube y guarda solo lo de los últimos días en public/seed/tv/actual.json.
// Lo corre GitHub cada dos horas (.github/workflows/deploy.yml). Uso: node scripts/tv-actual.mjs
import fs from 'node:fs';
const PUB = 'https://hijitosuy-cell.github.io/pato-cinema/seed/tv/actual.json', OUT = 'public/seed/tv/actual.json';
const fuentes = JSON.parse(fs.readFileSync('scripts/tv-actual-fuentes.json', 'utf8'));
const BAD = /#shorts?\b|sorteo|giveaway|onlyfans|\+18|sexy|\bsexo\b|sexual|porn|er[oó]tic|casino|desnud|hot tub|prostit|exclusivo (para )?miembros|solo (para )?miembros/i;
const ent = (s) => s.replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
const DIA = 864e5, espera = (n) => new Promise((r) => setTimeout(r, n));
const ids = [...new Set(Object.values(fuentes).flatMap((f) => f.de.map((d) => d[0])))]; const rss = new Map(); let mal = 0;
async function leer(id) {
  for (let i = 0; i < 3; i++) {
    const r = await fetch(`https://www.youtube.com/feeds/videos.xml?playlist_id=UULF${id.slice(2)}`, { signal: AbortSignal.timeout(15000) }).catch(() => null);
    if (r?.ok) { const x = await r.text(); rss.set(id, x.split('<entry>').slice(1).map((e) => [(e.match(/<yt:videoId>([^<]+)/) || [])[1], ent((e.match(/<title>([^<]*)/) || [])[1] || ''), Date.parse((e.match(/<published>([^<]+)/) || [])[1])]).filter((v) => v[0] && v[2])); return; }
    await espera(800 * (i + 1));
  }
  mal++;
}
const cola = [...ids]; await Promise.all([...Array(4)].map(async () => { while (cola.length) { await leer(cola.shift()); await espera(120); } }));
console.log(`${rss.size} fuentes leídas, ${mal} sin respuesta`);
// si YouTube no contestó casi nada, se deja lo último que se publicó
let antes = null; if (rss.size < ids.length * 0.6) { antes = await fetch(PUB).then((r) => (r.ok ? r.json() : null)).catch(() => null); if (antes) { fs.writeFileSync(OUT, JSON.stringify(antes)); console.log('YouTube no respondió: queda la programación anterior'); process.exit(0); } }
const ya = Date.now(), c = {};
for (const [k, f] of Object.entries(fuentes)) {
  const no = f.no && new RegExp(f.no, 'i'), re = f.re && new RegExp(f.re, 'i');
  const todo = f.de.map(([id, nombre, libre]) => (rss.get(id) || []).filter((v) => v[2] <= ya && !BAD.test(v[1]) && !no?.test(v[1]) && (!re || libre || re.test(v[1]))).map((v) => [...v, nombre]));
  // primero lo de estos días; si hay poco se estira, pero nunca más allá de cuatro veces el plazo
  let l = []; for (const m of [1, 2, 4]) { l = todo.flatMap((x) => x.filter((v) => ya - v[2] < f.dias * m * DIA)); if (l.length >= 6) break; }
  l.sort((a, b) => b[2] - a[2]);
  // que no salgan muchos seguidos de la misma fuente
  const out = []; while (l.length && out.length < 60) { const u = out.slice(-2).map((v) => v[3]); const i = u.length === 2 && u[0] === u[1] ? l.slice(0, 12).findIndex((v) => v[3] !== u[0]) : 0; out.push(l.splice(Math.max(0, i), 1)[0]); }
  c[k] = out.map((v) => [v[0], v[1].slice(0, 110), Math.round(v[2] / 60000), v[3]]);
}
fs.writeFileSync(OUT, JSON.stringify({ t: ya, c }));
for (const [k, l] of Object.entries(c)) console.log(`${l.length >= 3 ? '✓' : '✗'} ${k}: ${l.length}${l[0] ? ` · lo último hace ${((ya - l[0][2] * 60000) / 36e5).toFixed(0)} h, lo más viejo ${((ya - Math.min(...l.map((v) => v[2])) * 60000) / DIA).toFixed(0)} días` : ''}`);
