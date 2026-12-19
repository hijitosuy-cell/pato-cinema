// Las películas de Pato TV también en Pato Cinema: arma un índice liviano (título limpio, año, video, canal)
// para que aparezcan en Buscar y para que las fichas de las salas que coinciden muestren «Ver».
// Uso: node scripts/tv-a-cine.mjs   (escribe public/seed/tv-pelis.json y, en esta PC, public/seed/tv/solo-pc-pelis.json)
import fs from 'node:fs';

const PELI = (c) => /^(Cine|Cine por década|Cine por persona|Sagas)$/.test(c.cat || '') || /pel[ií]cula/i.test(c.name || '') || /^pc-(saga-)?/.test(c.key) && /cine|saga|director|actor/i.test((c.cat || '') + (c.desc || ''));
const SERIE = (c) => !c.live && /serie|novela|dibujo|anim|sitcom|infantil|nick|disney|cartoon/i.test((c.cat || '') + ' ' + (c.name || ''));
const RUIDO = /\b(pel[ií]culas?|completas?|doblad[ao]|en espa[ñn]ol|latino|castellano|full hd|hd|4k|1080p?|720p?|estreno|cine cl[aá]sico|film plus|netmovies|cin[eé]polis|cinelatino|filmelier|subtitulad[ao])\b/gi;

export function limpiar(t0) {
  let t = String(t0 || '').replace(/[\u{1F000}-\u{1FFFF}\u{2600}-\u{27BF}\u{FE0F}]/gu, ' ').replace(/\[[^\]]*\]/g, ' ');
  const ym = t.match(/[(\[|·]\s*((?:19[0-9]|20[0-2])\d)\s*[)\]|·]?/) || t.match(/\b((?:19[2-9]|20[0-2])\d)\b/);
  const year = ym ? +ym[1] : 0;
  t = t.split(/\s(?:\||I(?=\s)|\/\/|\\\\|·|–|—)\s|\s-\s(?=pel|film|comedia|drama|acci|terror|thriller|document)/i)[0];
  t = t.replace(/\s(?:de|del)\s(?:acci[oó]n|comedia|terror|suspenso|romance|drama|guerra|aventuras?|navidad\s+completas?)\b.*$/i, ' ').replace(/\b(?:Romance|Comedy|Action)\s+Channel\b.*$/i, ' ').replace(/\(\s*(?:19|20)\d\d\s*\)/g, ' ').replace(/\b(?:con|starring)\s+[A-ZÁÉÍÓÚÑ][A-ZÁÉÍÓÚÑ\s.]+$/u, ' ').replace(RUIDO, ' ').replace(/\s{2,}/g, ' ').replace(/^[\s\-:|.,]+|[\s\-:|.,]+$/g, '');
  // títulos todo en mayúsculas → tipo oración
  if (t.length > 3 && t === t.toUpperCase()) t = t.charAt(0) + t.slice(1).toLowerCase();
  return { t, year };
}

function indice(channels) {
  const pelis = [], vistos = new Set(), chs = {};
  for (const c of channels) {
    if (c.live) continue;
    const esPeli = PELI(c);
    if (esPeli || SERIE(c)) chs[c.key] = [c.name, esPeli ? 'p' : 's'];
    if (!esPeli) continue;
    for (const it of c.items || []) {
      if (Array.isArray(it)) {
        if (it[2] < 3600 || vistos.has(it[0])) continue; vistos.add(it[0]);
        const { t, year } = limpiar(it[1]); if (t.length < 2 || /spoiler|rese[ñn]a|an[aá]lisis|resumen|explicad|colecci[oó]n|unboxing/i.test(it[1])) continue;
        pelis.push([it[0], t, year, c.key, Math.round(it[2] / 60)]);
      } else if (it.iaId && (it.dur || 0) >= 3000 && !vistos.has(it.iaId)) {
        vistos.add(it.iaId); const { t, year } = limpiar(it.title);
        pelis.push(['ia:' + it.iaId, t, it.year || year, c.key, Math.round(it.dur / 60)]);
      }
    }
  }
  return { pelis, chs };
}

const pub = indice(JSON.parse(fs.readFileSync('public/seed/tv/channels.json', 'utf8')));
fs.writeFileSync('public/seed/tv-pelis.json', JSON.stringify(pub));
console.log('públicas:', pub.pelis.length, 'películas,', Object.keys(pub.chs).length, 'canales');
if (fs.existsSync('public/seed/tv/solo-pc.json')) {
  const pc = indice(JSON.parse(fs.readFileSync('public/seed/tv/solo-pc.json', 'utf8')));
  fs.writeFileSync('public/seed/tv/solo-pc-pelis.json', JSON.stringify(pc));
  console.log('solo en esta PC:', pc.pelis.length, 'películas,', Object.keys(pc.chs).length, 'canales');
}
