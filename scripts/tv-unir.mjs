// Arma public/seed/tv/channels.json desde scripts/canales/base.json + catálogos (scripts/canales/cat). Se puede correr las veces que haga falta.
import fs from 'node:fs';
import { DEF, FIESTAS, DEEP, RADIOS, ACTUAL, ACTUAL1, DIAS_NO, queda } from './tv-canales-def.mjs';
const { isAdult } = await import('../src/lib/archive.js');
const D = 'scripts/canales', rd = (f) => JSON.parse(fs.readFileSync(f, 'utf8')), ix = rd(D + '/cat/index.json');
let l = rd(D + '/base.json'); const nrm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g, '');
const BAD = /#shorts?\b|tr[aá]iler|teaser|sorteo|giveaway|asmr|\bgore\b|suicid|onlyfans|\+18|sexy|\bsexo\b|sexual|porn|er[oó]tic|casino|standby|desnud|n[o0]-?pors?\b|hot tub|romance hot|pecador|ficher|zayas|sudada|prostit|burdel|lujuria|vestida para matar|internado para señoritas|chicas de barrio/i;
// película hablada en español de verdad (hay distribuidoras que suben en varios idiomas)
const ESP = /pel[ií]cula|español|spanish|doblad|latino|cap[ií]tulo|[ñ¿¡]|\b(el|la|los|las|del|un|una|con|por|para|amor|navidad)\b/i, OTRO = /ganzer|deutsch|\b(und|der|das|eine?|auf|für|the|of|and|with|my|love|uma?|comédia|romântica|filme|dublado|nel|nata|storia|film completo|italiano|français|vf)\b/i;
const enEsp = (t) => ESP.test(t) && (!OTRO.test(t) || /pel[ií]cula (completa|en español)|spanish|español/i.test(t));
const cats = (src) => (ix.src[src]?.length ? ix.src[src] : src[0] === '@' ? [src] : []).map((h) => `${D}/cat/${nrm(h)}.json`).filter((f) => fs.existsSync(f)).map(rd).filter((d) => d.ok && !/^@(fifa|laliga|uefa)$/i.test(d.h));
const good = (v, o) => v[2] >= (o.min ?? 5) * 60 && v[2] <= (o.max ?? 300) * 60 && /[a-z0-9]/i.test(v[1]) && !BAD.test(v[1]) && (!o.es || enEsp(v[1])) && !isAdult(v[1]) && !(o.no && o.no.test(v[1])) && !(o.re && !o.re.test(v[1]));
const mix = (ls, cap = 320) => { const out = [], seen = new Set(); for (let i = 0; ls.some((x) => x[i]) && out.length < cap; i++) for (const x of ls) if (x[i] && !seen.has(x[i][0])) { seen.add(x[i][0]); out.push(x[i]); } return out; };
const hs = (a) => a.reduce((x, v) => x + (v.dur ?? v[2]), 0) / 3600;
const items = (a) => a.map(([yt, title, dur]) => ({ yt, title, dur }));
// los que transmiten por YouTube: al sintonizar se prueba su directo
const LIVE = { parenlamano: '@Parenlamano', tiempovideojuegos: '@TiempodeVideojuegos', matiasponce: '@matiponce', tn: '@todonoticias', c5n: '@c5n', lnmas: '@lanacion', a24ar: '@A24com', ntn24yt: '@ntn24', dwyt: '@dwespanol', neura: '@NeuraMedia', camaras: '@ExploreLiveNatureCams', lofi: '@LofiGirl', tierra: '@NASA', 412: '@programa412', azz: '@somosazz', tyc: '@tycsports', dsports: '@dsportsradio', chiringuito: '@ChiringuitoTvInside', luzu: '@luzutv', olga: '@olgaenvivo_', streaming: '@VorterixOficial', wild: 'x', lacobra: '@lacobraaa', davoo: '@DavooXeneizePlusX', picado: '@picadotvok', deportehoy: '@clarosports', uydeportes: '@Sport890ok', quemarropa: 'x', labase: 'x', enperspectiva: '@EnPerspectiva', futradio: '@TiempodeJuegoCOPE' };
const used = new Set(), made = [], rep = [], fuentes = {}; // fuentes: lo que lee scripts/tv-actual.mjs cada dos horas
for (const [k, name, cat, ss, o = {}] of DEF) {
  const seen = new Set(), src = ss.flatMap((s) => { const c = cats(s); if (c.length && s.startsWith('cr:')) used.add(s.slice(3)); return c; }).filter((d) => !seen.has(d.h) && seen.add(d.h));
  const ls = src.map((d) => [...(o.soloq && d.h !== '@MemoriasFutbol' ? [] : d.items), ...[...(o.q || []), ...(o.qx?.[d.h] || [])].flatMap((q) => d.q[q] || [])].filter((v) => good(v, o.all?.includes(d.h) ? { ...o, re: null } : o)));
  // novelas: cada una en orden de capítulos
  if (o.cap) { const ser = (t) => nrm(t.replace(/(cap[ií]tulo|episodio|temporada)\s*\d+|\d+°?\s*temporada|\d+|completo|doblad[oa].*$/gi, '')).slice(0, 10), num = (t) => (+(t.match(/(\d+)°\s*temp/i) || t.match(/temporada\s*(\d+)/i) || [])[1] || 1) * 1000 + (+(t.match(/(?:cap[ií]tulo|episodio)\s*(\d+)/i) || [])[1] || 0); ls.forEach((x) => x.sort((a, b) => ser(a[1]).localeCompare(ser(b[1])) || num(a[1]) - num(b[1]))); }
  const it = mix(ls); rep.push(`${it.length >= 8 ? '✓' : '✗'} ${name}: ${it.length} v, ${hs(it).toFixed(0)} h`);
  
  if (it.length < (ACTUAL.has(k) ? 1 : 8)) continue;
  const names = [...new Set(src.map((d) => d.name.replace(/&#39;/g, "'").replace(/&amp;/g, '&').replace(/\s*[-|(–].*$/, '').trim()))].slice(0, 5);
  const D0 = { 'Programas de fútbol': 'Programas y debates de fútbol', 'Creadores de fútbol': 'Creadores de contenido de fútbol', 'Hinchadas y clubes': 'Videos oficiales del club', Uruguay: 'Hecho en Uruguay', 'Streamers y streaming': 'Lo mejor de sus transmisiones', Youtubers: 'Sus videos, uno atrás del otro', Viajes: 'Viajes y lugares del mundo', 'Clima y naturaleza': 'El tiempo, las tormentas y la fuerza de la naturaleza', 'Juguetes y coleccionismo': 'Para coleccionistas y frikis', 'Misterio y terror': 'Misterio, enigmas y relatos', 'Ciencia e historia': 'Para aprender con ganas', Cine: 'Películas enteras en español', 'Series clásicas': 'Capítulos en español', 'Dibujos clásicos': 'Dibujos de siempre en español', Deportes: 'Deporte', Documentales: 'Documentales en español', 'Exploración y aventura': 'Recorridas y aventuras', 'Arte y pensamiento': 'Ideas, libros y arte', Cocina: 'Recetas y programas de cocina', 'Más deportes': 'Peleas, carreras y más', Videojuegos: 'Partidas, historia y novedades de los videojuegos', Novelas: 'Novelas por capítulos' }[cat] || cat;
  const act = ACTUAL.has(k) ? src : ACTUAL1.has(k) ? src.slice(0, 1) : []; const feeds = act.filter((d) => /^UC/.test(d.id || '')).slice(0, 8).map((d) => 'UULF' + d.id.slice(2));
  if (feeds.length) fuentes['tv-' + k] = { dias: ACTUAL.get(k) || 7, ...(o.re && ACTUAL.has(k) && { re: o.re.source }), ...(o.no && { no: o.no.source }), de: act.filter((d) => /^UC/.test(d.id || '')).slice(0, 14).map((d) => [d.id, d.name.replace(/\s*[-|(–].*$/, '').trim(), ...(o.all?.includes(d.h) ? [1] : [])]) };
  made.push({ key: 'tv-' + k, name, es: 'audio', kids: false, ads: true, cat, desc: names.length > 1 ? `${D0}: ${names.join(', ')}` : D0, ...(LIVE[k] && src[0] && { ytlive: (src.find((d) => d.h === LIVE[k]) || src[0]).id }), items: feeds.length ? [{ feed: feeds[0], feeds, live: true, title: `Lo último de ${names.slice(0, 2).join(' y ')}`, img: `https://i.ytimg.com/vi/${it[0][0]}/mqdefault.jpg`, dur: 86400 }] : items(it) });
}
// fiestas
for (const [k, name, months, ss, qs, re, o] of FIESTAS) {
  const seen = new Set(), src = ss.flatMap(cats).filter((d) => !seen.has(d.h) && seen.add(d.h)); const oo = { ...o, re };
  const old = l.find((c) => c.key === k), keep = (old?.items || []).filter((i) => !i.yt); const ls = src.map((d) => [...qs.flatMap((q) => d.q[q] || []), ...d.items].filter((v) => good(v, oo)));
  if (old) ls.unshift(old.items.filter((i) => i.yt).map((i) => [i.yt, i.title, i.dur]));
  const it = mix(ls); rep.push(`${it.length >= 4 ? '✓' : '✗'} [fiesta] ${name}: ${it.length} v, ${hs(it).toFixed(0)} h`); l = l.filter((c) => c.key !== k);
  if (it.length >= 4) made.push({ key: k, name, es: 'audio', kids: !!old?.kids, ads: true, months, desc: 'Especial de temporada', items: items(it) });
  // lo que estaba en inglés va a un canal propio, con subtítulos
  if (keep.length >= 4) made.push({ key: k + '-clasica', name: 'Navidad de antes · subtitulado', es: 'en', kids: false, months, desc: 'Clásicos navideños con subtítulos en español', items: keep });
}
// mezclados que ya existían
const INGLES = /madonna|@aha$|4nonblondes|nirvana|evanescence|acdc|audioslave|bonjovi|bonnietyler|hoobastank|totovevo|scorpions|systemofadown|survivor|kissvevo|thepolice|bryanadams|roxette|eltonjohn|50cent|cardib|postmalone|travisscott|futurevevo|nickiminaj|marshmello|plimplim/i;
const SALSA = /romeosantos|princeroyce|carlosvives|gentedezona|nattinatasha|marcanthony|aventura|zacarias|silvestredangond/i;
const SINVIDEO = /[([](official )?(cover )?audio( oficial)?[)\]]|\(audio|official audio|visuali[sz]er|lyric|\bepk\b|merch|\(track\)|anuncia|making|behind the|detr[aá]s de|trailer|episod|vlog|\btour\b/i;
for (const [k, o] of DEEP) { const c = l.find((x) => x.key === k); if (!c) continue; const h0 = hs(c.items);
  const ls = cats('cr:' + k).filter((d) => k === 'yt-musica-salsa' ? SALSA.test(d.h) : !/^yt-musica-(rock|pop|trap|cumbia)$/.test(k) || !INGLES.test(d.h)).map((d) => d.items.filter((v) => good(v, o) && !(k.startsWith('yt-musica') && SINVIDEO.test(v[1]))).slice(0, o.per || 200)); if (!ls.length) continue;
  const have = new Set(c.items.map((i) => i.yt)); c.items = [...c.items, ...items(mix(ls, 300).filter((v) => !have.has(v[0])))]; rep.push(`+ ${c.name}: ${h0.toFixed(0)} → ${hs(c.items).toFixed(0)} h`); }
// noticias de Uruguay: si hay un noticiero o programa al aire, entra en vivo solo; si no, lo último del día
{ const t = made.find((x) => x.key === 'tv-uyactualidad'); if (t) { t.desc = 'El noticiero que esté al aire; si no hay, lo último del día'; t.vivos = ['UCMHQqhtbpxfcnPPYpryapHA', 'UCJI9kSwvvHX2CJeF8iZ6x8Q', 'UCzj1iuImjo-Eb8JMELC1Jwg', 'UCA4VRT895OOPPHq-pc2V2CQ', 'UCimPJKAbuM6z6b6DPZz86Mw', 'UCp6X5jzfmwbOeclRArOi18g', 'UCLvbVJDsVX4-qoyladIiVaQ', 'UC3QAqpAruUVvqKuWOzmkItg', 'UCu0rrtxKLExB_fNSAJ_SU9A']; } }
// música: cada artista en su género. Se sacan los que no van y se suman los que faltaban (canales/musica-extra.json: género → artista → videos oficiales)
const MUS_NO = {
  rap: /paulo londra|\bduki\b|nicki nicole|bizarrap|asap|cazzu|khea|lit killah|maria becerra|emilia|tiago pzk|ysy a|neo pistea|bad bunny/i,
  trap: /^trueno|nicki minaj|travis scott|^future\b|^50 cent|post malone|tyga|luck ra|natanael|peso pluma|lismar|sonr[ií]ele|p[aá]del|skincare|maletas|la postal|inolvidable|pitorro|turista|noches de latinaje|laliga|maluma|karaok|ozuna|pedro cap[oó]|becky g|chino|cnco|shakira|floyy|karol g|yng lvcas|daddy yankee|wisin|fonsi|natti|reik|sebasti[aá]n yatra|camilo|greeicy|lenny tav|zion|manuel turizo|piso 21|justin quiles|j balvin|carlos vives|cartel de santa|canserbero/i,
  reggaeton: /dj premier|premio lo nuestro|premios lo nuestro|paulo londra|trueno|cazzu|karaok|pedro cap[oó]|neo pistea|\bkhea\b|cnco|chino (&|y) nacho|duki|cartel de santa|ysy a|lit killah|bizarrap|reik|carlos vives|marc anthony|dillom|\bwos\b|nicki nicole/i,
  pop: /bad bunny|ozuna|marc anthony|romeo santos|prince royce|hoobastank|scorpions|madonna|bryan adams|roxette|elton john|gente de zona|j balvin|maluma|carlos vives|drake|caf[eé] ta[cv]|becky g|daddy yankee|anuel|karol g|nicky jam|wisin|bon jovi|evanescence|karaok|soundtrack of my/i,
  rock: /melendi|lafourcade|grignani|lasso|oreja de van gogh|madonna|bon jovi|scorpions|c[oó]mo se hizo|nirvana|evanescence|ac\/?dc|hoobastank|karaok/i,
  cumbia: /rusherking|cazzu|\brei\b|tini\b|camilo|emilia|luciano pereyra|miranda|chino (&|y) nacho|jesse (&|y) joy|ozuna|grupo frontera|tiago pzk|emanero|valentino merlo|fresto|vaca lola|karol g|maria becerra|duki|karaok|perro primo|bad bunny|j balvin/i,
  salsa: /natti natasha|trueno|grado honoris|maluma|enrique iglesias|fonsi|ozuna|carlos vives|silvestre dangond|karol g|j balvin|becky g|demi lovato|karaok|daddy yankee/i,
  regional: /rosal[ií]a|yng lvcas|yuridia|foster the people|marc anthony|enrique iglesias|bad bunny|maluma|becky g|chino (&|y) nacho|karol g|shakira|karaok|ozuna|anuel/i,
  'rap-en': /karaok/i,
};
const MUS_F = D + '/musica-extra.json', MUS_MAS = fs.existsSync(MUS_F) ? rd(MUS_F) : {};
const MUS_FUERA = { rap: ['Portavoz', 'Control Machete'], pop: ['Camila', 'Axel'], rock: ['Los Rodríguez', 'Luis Alberto Spinetta'], cumbia: ['Mario Silva cumbia uruguay', 'Chocolate cumbia Uruguay'], 'rap-en': ['Method Man'] };
for (const [g, no] of Object.entries(MUS_NO)) {
  const c = l.find((x) => x.key === 'yt-musica-' + g); if (!c) continue; const antes = c.items.length;
  const art = (t) => nrm((t.split(/\s*[-–—|:]\s/)[0] || t).split(/,| x | & | ft| feat| y /i)[0]).slice(0, 18), grupos = new Map();
  for (const i of c.items) { if (no.test(i.title)) continue; const a = art(i.title); if (!grupos.has(a)) grupos.set(a, []); if (grupos.get(a).length < 12) grupos.get(a).push(i); }
  const viejos = [...grupos.values()].sort((a, b) => b.length - a.length), sueltos = viejos.filter((x) => x.length < 3).flat(), ya = viejos.filter((x) => x.length >= 3);
  const nuevos = Object.entries(MUS_MAS[g] || {}).filter(([a]) => !(MUS_FUERA[g] || []).includes(a)).map(([, x]) => x.it.filter((v) => good(v, { min: 1.8, max: 9, no: new RegExp(no.source + '|entrevista|interview|podcast|reacci|preview|teaser|avance|behind the scenes|\\bBTS\\b|promo\\b|cap[ií]tulo|saludo|speaks|doctorado|documental|backstage|sesi[oó]n de fotos|presenta|unboxing|clips?\\b|cover\\b|challenge|en vivo desde mi casa', 'i') }) && !SINVIDEO.test(v[1])).slice(0, 12).map(([yt, title, dur]) => ({ yt, title, dur }))).filter((x) => x.length >= 3);
  // intercalados: en cada vuelta un tema de cada artista, así no salen varios seguidos del mismo
  const ls = [...nuevos, ...ya].sort((a, b) => (nrm(a[0].yt) < nrm(b[0].yt) ? -1 : 1)), seen = new Set(), out = []; for (let i = 0; i < 12; i++) for (const x of ls) if (x[i] && !seen.has(x[i].yt)) { seen.add(x[i].yt); out.push(x[i]); }
  c.items = [...out, ...sueltos.filter((i) => !seen.has(i.yt))].slice(0, 620); rep.push(`♪ ${c.name}: ${antes} → ${c.items.length} (${nuevos.length} artistas nuevos)`);
}
{ const t = l.find((x) => x.key === 'yt-musica-trap'); if (t) { t.name = 'Trap: argentino y latino'; delete t.desc; } }
// los mezclados viejos que ahora tienen reemplazo
const R = { 'yt-golazos': 'golazos', 'yt-resumenes': 'resumenes', 'yt-futbol-clasicos': 'partidos', 'yt-viajes': 'viajesmundo', 'yt-viajeros': 'mochileros', 'yt-misterio': 'misterios', 'yt-misterios2': 'misterios', 'yt-terror': 'relatos', 'yt-retos': 'mrbeast', 'yt-docs': 'docs', 'yt-futbol': 'partidos' };
// goles y resúmenes: lo que ya había se suma a lo nuevo
for (const [k, m] of [['yt-golazos', 'golazos'], ['yt-resumenes', 'resumenes']]) { const viejo = l.find((c) => c.key === k), nuevo = made.find((c) => c.key === 'tv-' + m); if (viejo && nuevo) { const h = new Set(nuevo.items.map((i) => i.yt)); nuevo.items.push(...rd(D + '/base.json').find((c) => c.key === k).items.filter((i) => !h.has(i.yt) && good([i.yt, i.title, i.dur], { min: 1.5, no: /#auftv.*show|show de goles/i })).map(({ yt, title, dur }) => ({ yt, title, dur }))); } }
// repetidos, en otro idioma o retransmitidos por terceros
const FUERA = new Set(['cr-ramilladeaventura', 'cr-zoomf7cine', 'cr-veritasiumenespanol', 'cr-dwdocumental', 'vivo-n-24horas-es', 'vivo-n-cgtnspanish-cn', 'vivo-n-dw-de', 'vivo-n-france24-fr', 'vivo-n-elatinamerica-us']); l = l.filter((c) => !FUERA.has(c.key));
// canales locales de otros países que acá no aportan: quedan Uruguay, Argentina y un par de los grandes de cada lado
const LOCALES = new Set('13c cultura24 ilce canal22 institucional ucv mexiquense senalcolombia origen quinceucr tvbuap canal44 canalsur2 13festival chilechannel educatv valetv catamarca canaluniv tvperu n-guatevision-gt n-ntn24-co n-rdn-do n-t13envivo-cl n-trailers-es n-tsi-hn n-umsatvulp-bo canalsur latina ecuavisa milenio telepacifico paraguaytv wipr estrellanews tves-sv bicolor latclasicos tvn3 13t 13humor rcnmas imagen teleonce 13realities venevision 13kids peques popcorn n-betheltv-pe n-diostevekids-hn n-hopechannelinteramerica-us'.split(' ').map((x) => 'vivo-' + x)); l = l.filter((c) => !LOCALES.has(c.key));
const has = new Set(made.map((c) => c.key)); l = l.filter((c) => c.key !== 'cr-djmariio' && !(R[c.key] && has.has('tv-' + R[c.key])));
const NAMES = new Set(made.map((c) => nrm(c.name))); const FUTOLD = /espn|tyc|azz|davoo|cobra|chiringuito|412|dsports|marca|as$|copetiempo|carrusel|tiempode|fox|claro|djmario|postunited|picado|bolavip|gerard|media|punto|lacobra/;
if (process.argv.includes('final')) l = l.filter((c) => !c.key.startsWith('cr-')); else l = l.filter((c) => !c.key.startsWith('cr-') || (!used.has(c.key) && !FUTOLD.test(c.key) && !NAMES.has(nrm(c.name))));
// cine y series del Archive: se juntan los chicos para que duren
const M = [['toon-30s', 'Dibujos clásicos · en inglés', ['toon-lantz', 'toon-40s', 'toon-50s']], ['sub-d1940', 'Cine de ayer: años 30 a 60 · subtitulado', ['sub-d1930', 'sub-d1950', 'sub-d1960', 'clasicos', 'sub-dramas']], ['tv-comedia', 'Series clásicas · subtitulado', ['tv-detectives', 'tv-western', 'tv-scifi', 'tv-aventuras', 'tv-drama', 'series']], ['sub-terror-clasico', 'Terror y monstruos · subtitulado', ['terror']], ['sub-scifi-clasica', 'Ciencia ficción retro · subtitulado', ['scifi']], ['sub-noir', 'Cine negro y policiaco · subtitulado', ['noir', 'policiaco']], ['sub-comedia-clasica', 'Risas de antes · subtitulado', ['comedia']], ['sub-western-clasico', 'Lejano Oeste · subtitulado', ['western']], ['sub-guerra', 'Historias de guerra · subtitulado', ['belico']], ['sub-musicales', 'Musicales y romance · subtitulado', ['musicales', 'romance']], ['sub-aventura-clasica', 'Aventuras clásicas · subtitulado', ['aventuras']], ['cine-es', 'Cine en español', ['cine-es-2', 'romance-es', 'drama-es', 'cortos-es']], ['western-es', 'Western y aventuras en español', ['aventura-es']], ['naturaleza', 'Naturaleza, ciencia e historia', ['archivo', 'documentales']], ['cine-mudo', 'Cine mudo y dibujos sin palabras', ['dibujos-mudos']]];
for (const [k, name, o] of M) { const c = l.find((x) => x.key === k); if (!c) continue; const all = [c, ...l.filter((x) => o.includes(x.key))], seen = new Set(); c.items = []; const ls = all.map((x) => x === c ? null : x.items); ls[0] = rd(D + '/base.json').find((x) => x.key === k).items; for (let i = 0; ls.some((x) => x[i]); i++) for (const x of ls) { const it = x[i]; const id = it && (it.iaId || it.url || it.yt); if (it && !seen.has(id)) { seen.add(id); c.items.push(it); } } c.name = name; l = l.filter((x) => !o.includes(x.key)); }
const CERRADOS = new Set(['fifa', 'laliga', 'uefa'].flatMap((f) => { const x = `${D}/cat/${f}.json`; if (!fs.existsSync(x)) return []; const d = rd(x); return [...d.items, ...Object.values(d.q).flat()].map((v) => v[0]); }));
for (const c of [...made, ...l]) if (c.items?.some((i) => CERRADOS.has(i.yt))) c.items = c.items.filter((i) => !CERRADOS.has(i.yt));
// radios
const esc = (t) => t.replace(/&/g, '&amp;'); fs.mkdirSync('public/seed/tv/radios', { recursive: true });
const radios = RADIOS.map(([k, name, dial, c1, c2, que, url]) => {
  const pal = name.split(' ').reduce((a, w) => { const u = a.at(-1); if (u && (u + ' ' + w).length <= 9) a[a.length - 1] = u + ' ' + w; else a.push(w); return a; }, []); const t = Math.min(84, 470 / Math.max(...pal.map((x) => x.length)) * 1.25);
  fs.writeFileSync(`public/seed/tv/radios/${k}.svg`, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 270"><defs><linearGradient id="g" x2="1" y2="1"><stop stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient></defs><rect width="480" height="270" fill="url(#g)"/><g fill="none" stroke="#fff" stroke-opacity=".16" stroke-width="10"><circle cx="420" cy="40" r="50"/><circle cx="420" cy="40" r="90"/><circle cx="420" cy="40" r="130"/><circle cx="420" cy="40" r="170"/></g><circle cx="420" cy="40" r="20" fill="#fff" fill-opacity=".9"/><g font-family="Figtree,Arial Black,Arial,sans-serif" fill="#fff" font-weight="900">${pal.map((x, i) => `<text x="28" y="${205 - (pal.length - 1 - i) * t * .98}" font-size="${t.toFixed(0)}" letter-spacing="-1">${esc(x)}</text>`).join('')}<text x="30" y="240" font-size="22" font-weight="700" fill-opacity=".85" font-family="Figtree,Arial,sans-serif">${esc(dial)}</text></g></svg>`);
  return { key: 'radio-' + k, name, es: 'audio', live: true, ads: true, cat: 'Radios en vivo', desc: `${que} · ${dial}`, logo: `seed/tv/radios/${k}.svg`, items: [{ live: true, radio: true, url, img: `seed/tv/radios/${k}.svg`, title: `${que}, en vivo`, dur: 86400 }] };
});
for (const c of [...made, ...l]) if (!queda(c)) delete fuentes[c.key];
for (const c of l.filter(queda)) { const f = c.items?.[0]?.feed; if (f && !fuentes[c.key]) fuentes[c.key] = { dias: DIAS_NO, de: [[c.ytlive = f.replace(/^UU(LF)?/, 'UC'), c.name.replace(/:.*$/, '')]] }; }
// programas y series bajados a mano de su cuenta oficial, en orden (Mirtha, Brigada Cola, Susana, La CQ)
{ const pr = rd(D + '/propias.json'), no = fs.existsSync(D + '/cat/_no.json') ? rd(D + '/cat/_no.json') : {}; for (const c of pr) made.unshift({ ...c, es: 'audio', kids: false, ads: true, items: c.items.filter((v) => !no[v[0]]).map(([yt, title, dur]) => ({ yt, title, dur })) }); }
const { decadas } = await import('./tv-decadas.mjs'); const todo = decadas([...made, ...l].map((c) => ({ ...c })), rep, fuentes);
// ídolos del fútbol, clubes, viajes y Navidad: se arman aparte y reemplazan a los que había con la misma clave
{ const { nuevos, depuraNavidad, PROPIOS } = await import('./tv-nuevos.mjs'), ns = nuevos(todo, rep), K = new Map(ns.map((c) => [c.key, c])), ids = new Set(ns.filter((c) => c.key.startsWith('tv-id-')).flatMap((c) => c.items.map((i) => i.yt))), suyos = new Set(ns.filter((c) => PROPIOS.has(c.key)).flatMap((c) => c.items.map((i) => i.yt)));
  for (let i = todo.length - 1; i >= 0; i--) { const c = todo[i]; if (/^fiesta-navidad-(yt|risas|animada|series|tv|dibujos)$/.test(c.key) || K.has(c.key) || /^tv-(autosymotos|mascotas|penarol|nacional|celeste|id-nacional)$/.test(c.key)) { todo.splice(i, 1); continue; } depuraNavidad(c); if (!c.live && c.items?.some((v) => suyos.has(v.yt))) { const q = c.items.filter((v) => !suyos.has(v.yt)); if (q.length >= 30) c.items = q; } if (c.cat === 'Deportes' && !c.live && c.items?.[0]?.yt && !c.items[0].feed) { const q = c.items.filter((v) => !ids.has(v.yt)); if (q.length >= 60) c.items = q; } }
  todo.unshift(...ns); }
for (const k of Object.keys(fuentes)) if (!todo.some((c) => c.key === k)) delete fuentes[k];
fs.writeFileSync('scripts/tv-actual-fuentes.json', JSON.stringify(fuentes, null, 1));
// último filtro: ningún video excluido (borrado o solo para miembros) sale en ningún canal, venga de donde venga
{ const no = fs.existsSync(D + '/cat/_no.json') ? rd(D + '/cat/_no.json') : {}; for (const c of todo) if (c.items?.length) { const q = c.items.filter((i) => !no[i.yt]); if (q.length) c.items = q; } }
const out = [...todo, ...radios].filter(queda).map(({ v, n, ...c }) => ({ ...c, items: c.items.every((i) => i.yt && !i.feed && !i.cam) ? c.items.map((i) => [i.yt, i.title.slice(0, 95), i.dur]) : c.items }));
fs.writeFileSync('public/seed/tv/channels.json', JSON.stringify(out)); console.log(rep.join('\n')); console.log(out.length, 'canales', (fs.statSync('public/seed/tv/channels.json').size / 1e6).toFixed(2), 'MB');
