// Canales que quedan SOLO en esta PC (public/seed/tv/solo-pc.json no se sube a internet: está en .gitignore).
// 1) Pluto TV (gratis y legal): se ve con el reproductor oficial de pluto.tv, con sus publicidades.
// 2) scripts/canales/solo-pc-yt.json (si existe): canales de videos de YouTube para ver acá.
// Uso: node scripts/solo-pc.mjs
import fs from 'node:fs'; import crypto from 'node:crypto';
const q = new URLSearchParams({ appName: 'web', appVersion: '9.0.0', deviceVersion: '120.0.0', deviceModel: 'web', deviceMake: 'chrome', deviceType: 'web', clientID: crypto.randomUUID(), clientModelNumber: '1.0.0', serverSideAds: 'false' });
const boot = await (await fetch('https://boot.pluto.tv/v4/start?' + q)).json();
const H = { Authorization: 'Bearer ' + boot.sessionToken };
const chs = (await (await fetch(boot.servers.channels + '/v2/guide/channels?channelIds=&offset=0&limit=1000&sort=number%3Aasc', { headers: H })).json()).data;
const cats = (await (await fetch(boot.servers.channels + '/v2/guide/categories', { headers: H })).json()).data; const catDe = {};
for (const k of cats) for (const id of k.channelIDs || []) catDe[id] = k.name;
const CAT = { 'Películas': 'Cine', Series: 'Series y clásicos', Retro: 'Series y clásicos', Comedia: 'Series y clásicos', 'South Park': 'Series y clásicos', Teen: 'Series y clásicos', Novelas: 'Novelas', Kids: 'Infantil', 'Anime & Gaming': 'Anime', Curiosidad: 'Cultura y documentales', 'Investigación': 'Cultura y documentales', 'Zona Paranormal': 'Cultura y documentales', Deportes: 'Más deportes', Noticias: 'Noticias del mundo', 'Música': 'Música', Reality: 'Entretenimiento', Competencia: 'Entretenimiento', Entretenimiento: 'Entretenimiento', 'Estilo de Vida': 'Entretenimiento' };
// en inglés, subidos de tono o repetidos con canales que Pato TV ya tiene
const NO = /^(MTV (Drag|Pluto TV|Reality|Con Mi Ex|Teen Mom|Catfish|Ink Master|Ridiculousness)|Acapulco Shore|Pluto TV Amor y Mentiras|CBS News|NFL Channel|I Shouldn't Be Alive|Untold Stories|FIFA\+|Red Bull TV|Milenio|Euronews|RCN Más|Sin Tetas|TikTok Radio)/i;
const ya = new Set(JSON.parse(fs.readFileSync('public/seed/tv/channels.json', 'utf8')).map((c) => c.name.toLowerCase()));
const pluto = chs.filter((c) => catDe[c.id] && !NO.test(c.name) && !ya.has(c.name.toLowerCase())).map((c) => {
  const logo = (c.images || []).find((i) => i.type === 'colorLogoPNG')?.url;
  return { key: 'pl-' + c.slug, name: /pluto/i.test(c.name) ? c.name.replace(/\s+/g, ' ') : c.name + ' · Pluto TV', es: 'audio', live: true, ads: true, cat: CAT[catDe[c.id]] || 'Entretenimiento', desc: (c.summary || '').slice(0, 160), solopc: true, items: [{ live: true, pluto: c.slug, title: c.name, dur: 86400 }], ...(logo ? { logo } : {}) };
});
const YT = 'scripts/canales/solo-pc-yt.json'; const yt = fs.existsSync(YT) ? JSON.parse(fs.readFileSync(YT, 'utf8')) : [];
// 3) scripts/canales/solo-pc-dm.json (si existe): capítulos de Dailymotion y Archive.org, sumados a esos mismos canales
const DM = 'scripts/canales/solo-pc-dm.json'; const dm = fs.existsSync(DM) ? JSON.parse(fs.readFileSync(DM, 'utf8')) : {};
for (const [k, g] of Object.entries(dm)) {
  let c = yt.find((x) => x.key === k); if (!c) { if (g.items.length < 8) continue; c = { key: k, name: g.name, es: 'audio', cat: g.cat, solopc: true, desc: 'Solo en esta PC', items: [] }; yt.push(c); }
  // se intercalan con los de YouTube para que no queden todos juntos al final
  const a = c.items, b = g.items, l = []; const paso = Math.max(1, Math.round(a.length / Math.max(1, b.length)));
  for (let i = 0, j = 0; i < a.length || j < b.length;) { for (let n = 0; n < paso && i < a.length; n++) l.push(a[i++]); if (j < b.length) l.push(b[j++]); }
  c.items = l;
}
// 4) scripts/canales/solo-pc-completas.json (si existe): un canal por serie completa, con los capítulos en orden
const SC = 'scripts/canales/solo-pc-completas.json'; const completas = fs.existsSync(SC) ? JSON.parse(fs.readFileSync(SC, 'utf8')) : [];
// nombres en español, como se conocieron en Latinoamérica
const ES = { 'Flapjack': 'Las maravillosas desventuras de Flapjack', 'SilverHawks': 'Halcones Galácticos', 'ThunderCats': 'Los Felinos Cósmicos (ThunderCats)', 'He-Man': 'He-Man y los Amos del Universo', 'X-Men Evolution': 'X-Men: Evolución', 'Héroes serie': 'Héroes', 'Kung Fu serie': 'Kung Fu', 'Perdidos': 'Perdidos (Lost)' };
for (const c of completas) { const n = c.name.replace(' (serie completa)', ''); if (ES[n]) { c.name = ES[n] + ' (serie completa)'; for (const i of c.items) { const k = Array.isArray(i) ? 1 : 'title'; if (typeof i[k] === 'string' && i[k].startsWith(n + ' ·')) i[k] = ES[n] + i[k].slice(n.length); } } }
// lo que ya tiene su canal completo no se repite en los canales de cada década
const enCompleta = new Set(completas.flatMap((c) => c.items.map((i) => i.url)));
for (const c of yt) c.items = c.items.filter((i) => !i.url || !enCompleta.has(i.url));
// 5) scripts/canales/solo-pc-pelis.json (si existe): canales de películas
const SP = 'scripts/canales/solo-pc-pelis.json'; let pelis = fs.existsSync(SP) ? JSON.parse(fs.readFileSync(SP, 'utf8')) : [];
// los que se parecen a un canal que ya existe se suman a ese, para no repetir canales
const JUNTAR = { 'pc-cine-ar': /cine argentino y uruguayo/i, 'pc-cine-familia2': /80 y 90 en familia/i };
const idDe = (i) => (Array.isArray(i) ? i[0] : i.url);
pelis = pelis.filter((c) => { const re = JUNTAR[c.key]; const dest = re && yt.find((x) => re.test(x.name)); if (!dest) return true; const ya = new Set(dest.items.map(idDe)); dest.items.push(...c.items.filter((i) => !ya.has(idDe(i)))); return false; }).filter((c) => c.items.length >= 5);
// que ningún programa quede sin foto: los de Archive.org sin miniatura llevan la del video
for (const c of [...completas, ...yt, ...pelis]) for (const i of c.items) { if (Array.isArray(i) || i.img || !i.url) continue; const m = i.url.match(/archive\.org\/download\/([^/]+)\//); if (m) i.img = 'https://archive.org/services/img/' + m[1]; }
// fotos que en Archive.org son su logo genérico: se cambian por la de otro capítulo de la misma serie (la lista la arma fotos-gen)
{ let cambio = {}; try { cambio = JSON.parse(fs.readFileSync('scripts/canales/solo-pc-fotos.json', 'utf8')); } catch {} for (const c of [...completas, ...yt, ...pelis]) for (const i of c.items) { const a = !Array.isArray(i) && cambio[c.key + '|' + i.url]; if (a) i.img = a; } }
fs.writeFileSync('public/seed/tv/solo-pc.json', JSON.stringify([...completas, ...yt, ...pelis, ...pluto]));
console.log(`solo PC: ${pluto.length} de Pluto TV y ${yt.length} de YouTube`);
