// Títulos prolijos: sin emojis, sin #etiquetas, sin «película completa en español HD» y sin GRITOS EN MAYÚSCULA.
// node scripts/limpia-titulos.mjs : repasa channels.json y los canales solo de la PC. Se puede correr las veces que haga falta.
import fs from 'node:fs';
const COM = new Set(JSON.parse(fs.readFileSync(new URL('./palabras-comunes.json', import.meta.url))));
const CHICAS = new Set('a al ante con contra da de del desde el en entre es e la las le les lo los me mi ni no o para pero por que qué se si sin sobre su sus te tu u un una unos unas y ya vs'.split(' '));
const SIGLAS = /^(TV|TVE|RTVE|DW|BBC|NASA|FBI|CIA|KGB|USA|EE|UU|EEUU|UK|ONU|OTAN|URSS|IA|AI|NBA|NFL|NHL|UFC|WWE|AEW|F1|VHS|DVD|CD|DJ|MC|VIP|SOS|OK|ADN|SWAT|CSI|NCIS|WB|HBO|MTV|CNN|FIFA|UEFA|AFA|AUF|MLB|ATP|WTA|PS\d|PC|RPG|FPS|GTA|LOL|DIY|DC|TNT|FC|CF|CSKA|PSG|AC|UD|SD|RCD|KO|ET|NBC|ABC|CBS|RCN|TVN|TVI|ESPN|JFK|LSD|VR|3D|4K|8K|2D|GPT|LEGO|BMW|SEAT|VW|KTM|GPS|LED|USB|RCP|TEA|TDAH|ABBA|AC\/DC|ACDC|BTS|EP|LP|KND|ZZ|REM|UB40|INXS|ELO|OMD|TLC|NTVG|RBD|CR7|IPA|ADAC|OVNI|OVNIS|UFO|DNI|UBA|PIB|FMI|UE|CDMX|NY|NYC|SA|GP|GT|RS|II|III|IV|VI|VII|VIII|IX|XI|XII|XIII|XIV|XV|XVI|XVII|XVIII|XIX|XX|XXI|V|X|I|T\d+|E\d+|EP\d+|S\d+E?\d*|T\d+E\d+)$/;
const RELLENO = /^(?:(?:mejores? )?(?:pel[ií]culas?|serie|cap[ií]tulos?|episodios?|cine|film|documental(?:es)?|movies?|dibujos animados|caricaturas|animados?)?\s*(?:de (?:acci[oó]n|terror|drama|comedia|suspenso|suspense|oeste|western|aventuras?|ciencia ficci[oó]n|romance|navidad|guerra))?\s*(?:totalmente |doblad[oa] )?(?:complet[oa]s?|gratis|entera)?\s*(?:doblad[oa]s?|subtitulad[oa]s?)?\s*(?:en |al |audio )?(?:espa[ñn]ol|castellano|latino)?\s*(?:latino|latinoam[eé]rica|castellano)?\s*(?:gratis)?\s*(?:full |ultra )?(?:hd|uhd|4k|1080p?|720p|hq)?)$/i;
const MARCA = /^(?:@\S+|wb kids|cartoon network(?: la)?|nickelodeon en espa[nñ]ol|disney (?:jr|junior|channel|kids) ?(?:la|latinoam[eé]rica|oficial)?|v[ií]deo oficial|official (?:music )?video|en hd|gratis en (?:hd|youtube)|pel[ií]culas? (?:completas? )?en espa[nñ]ol(?: latino)?|the archive en espa[nñ]ol|film plus(?: \w+)?(?: espa[nñ]ol)?|cine espa[nñ]ol|suscr[ií]bete.*|link en .*|full movie.*)$/i;
// participios, adverbios, verbos: palabras comunes aunque no estén en la lista
const TERMINA = /(?:ad[oa]s?|id[oa]s?|ando|iendo|mente|ci[oó]n(?:es)?|si[oó]n(?:es)?|[aei]r(?:te|se|me|la|lo|las|los|le|les|nos)?|ables?|ibles?|os[oa]s|antes?|entes?|eros?|eras?|amos|emos|imos|aron|ieron|aba|aban|[ií]as?|ales?|ismo|idad(?:es)?|ezas?)$/;
const MESES = /^(?:enero|febrero|marzo|abril|mayo|junio|julio|agosto|se(?:p)?tiembre|octubre|noviembre|diciembre|lunes|martes|mi[eé]rcoles|jueves|viernes|s[aá]bado|domingo)$/;
const comun = (m) => COM.has(m) || CHICAS.has(m) || MESES.test(m) || (m.length > 6 && TERMINA.test(m));
const may = (w) => w.replace(/^([^\p{L}]*)(\p{L})/u, (_, a, b) => a + b.toUpperCase());
function grito(seg) {
  const L = seg.replace(/[^\p{L}]/gu, ''); if (L.length < 4) return seg;
  const pal = seg.split(/(\s+)/), todo = L.replace(/[^\p{Lu}]/gu, '').length / L.length > .72; let primera = true;
  return pal.map((w, k) => {
    const n = w.replace(/[^\p{L}\d/]/gu, ''); if (!n || /^\s+$/.test(w)) return w;
    const era = primera; primera = /[.!?:]["»”)]*$/.test(w);
    if (!/\p{Lu}{2}/u.test(n) && !(todo && /^\p{Lu}$/u.test(n))) return w;
    if (n !== n.toUpperCase()) return w;
    const min = n.toLowerCase();
    if (SIGLAS.test(n) && !(todo && CHICAS.has(min))) return w;
    if (n.length <= 5 && /\./.test(w.slice(0, -1))) return w;            // E.T., EE.UU.
    if (min === 'la' && k === pal.length - 1) return w;                    // Cartoon Network LA
    if (!comun(min) && n.length <= (/[aeiouáéíóú]/.test(min) ? 3 : 5) && !todo && !/[aeiouáéíóú][^aeiouáéíóú]+[aeiouáéíóú]/.test(min)) return w; // sigla que no conozco
    const x = w.toLowerCase();
    return era || !comun(min) ? x.split('-').map(may).join('-') : x;
  }).join('');
}
export function prolijo(t0) {
  let t = String(t0 || '').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'");
  t = t.replace(/[\u{1D400}-\u{1D7FF}\u{FF01}-\u{FF5E}ᴴᴰ]+/gu, (x) => x.normalize('NFKC'));
  t = t.replace(/[\p{Extended_Pictographic}\u{1F1E6}-\u{1F1FF}\u{1F3FB}-\u{1F3FF}\uFE0E\uFE0F\u200D\u20E3\uFFFD\u{E0020}-\u{E007F}★☆♦♥♪♫✔✅►▶◀■●◆]/gu, (x) => (/[©®™\d]/.test(x) ? x : ' ')).replace(/\u200b|\u200e|\u200f/g, '');
  t = t.replace(/(^|\s)#(?!\d)[\p{L}\d_]+/gu, (m, a, i, s) => (/[|│·-]\s*$/.test(s.slice(0, i + a.length)) || i > s.length * .3 || /^\s*#\S+(\s+#\S+)*\s*[|:-]/.test(s) ? ' ' : m.replace('#', '')));
  let seg = t.split(/\s*(?:\|{1,2}|│|｜|┃|\s\/\/\s|\s•\s|\sI(?=\s(?:Pel[ií]cula|Peliculas|Oeste|Timón|HD)))\s*/i).map((x) => x.trim().replace(/\s{2,}/g, ' ')).filter(Boolean);
  if (!seg.length) return String(t0);
  const r = seg.filter((x) => !RELLENO.test(x) && !MARCA.test(x)); if (r.length) seg = r;
  seg = seg.map((x) => {
    const y = x.replace(/[\s,–-]*[([](?:pel[ií]cula )?(?:completa?|complet[oa] )?\s*(?:en )?(?:audio )?(?:espa[nñ]ol|castellano|latino|hd|full hd|1080p?|720p|hq|4k|remasteri[sz]ad[oa])(?: (?:latino|hd|castellano))*[)\]]/gi, '')
      .replace(/\s*[-–:,.]?\s*(?:pel[ií]cula|film)s? completa?s?(?: (?:en |doblada |gratis |hd|latino|al |espa[nñ]ol|castellano|de [a-zé]+$)[^|]*)?$/i, '').replace(/\s+(?:full )?(?:hd|1080p?|720p|4k)$/i, '').trim();
    return y.length > 3 ? y : x;
  }).map((x) => grito(x).replace(/\s+([,.;:!?])(?![(\w])/g, '$1').replace(/([!?])\1{1,}/g, '$1').replace(/^[\s\-–:·.,]+|[\s\-–:·,]+$/g, '').replace(/^\p{Ll}/u, (l) => l.toUpperCase())).filter(Boolean);
  let s = [...new Set(seg)].join(' · ').replace(/(\p{Ll}\)?,? )([AYOE]) (?=\p{Ll})/gu, (_, a, b) => a + b.toLowerCase() + ' ').replace(/\s{2,}/g, ' ').trim();
  // un signo que se cierra y nunca se abrió o al revés, por la limpieza
  s = s.replace(/^["“”']([^"“”']+)$/, '$1');
  return s.length >= 2 ? s : String(t0).trim();
}
// partes que son la firma del canal («Dibujos animados para niños», «Pelis de Estrella») y no dicen nada del programa
const FIRMA = /^(?:(?:mejor(?:es)? )?(?:colecci[oó]n de )?(?:los mejores )?(?:dibujos|caricaturas|canciones|videos|cuentos)(?: animad[oa]s)?(?: (?:cl[aá]sicos|infantiles|divertid[oa]s|retro|para (?:ni[nñ]os|dormir)|de 20\d\d|en espa[nñ]ol|latino))*|ni[nñ]os de dibujos animados|episode compilation|recopilaci[oó]n(?: de episodios)?|compilado|video nuevo|nuevos episodios(?: completos| en:?)?|pelis de estrella|la noche de pel[ií]culas|pel[ií]culas en espa[nñ]ol|filmelier tv|netmovies.*|.*wildbrain.*|canal oficial.*|.{2,30} en espa[nñ]ol(?: latino)?|tv azteca)$/i;
const sinFirma = (c) => {
  const veces = new Map(), l = c.items.filter(Array.isArray); for (const i of l) for (const s of new Set(i[1].split(' · ').slice(1))) veces.set(s, (veces.get(s) || 0) + 1);
  const quita = (s) => FIRMA.test(s) || ((veces.get(s) || 0) >= Math.max(12, l.length * .2) && !/temporada|cap[ií]tulo|episodio|parte|resumen/i.test(s)); let n = 0;
  for (const i of l) { const [a, ...r] = i[1].split(' · '); const x = [a, ...r.filter((s) => !quita(s))].join(' · '); if (x !== i[1]) { i[1] = x; n++; } } return n;
};
if (process.argv[1]?.endsWith('limpia-titulos.mjs')) {
  let n = 0, tot = 0;
  for (const P of ['public/seed/tv/channels.json', 'scripts/canales/solo-pc-yt.json']) {
    if (!fs.existsSync(P)) continue; const C = JSON.parse(fs.readFileSync(P));
    for (const c of C) for (const i of c.items) { const y = Array.isArray(i), t = y ? i[1] : i.title; if (!t || (!y && (i.feed || i.live))) continue; tot++; const x = prolijo(t); if (x !== t) { n++; if (process.argv.includes('--ver')) { if (n % 260 === 0) console.log(t, '\n   →', x); } if (y) i[1] = x; else i.title = x; } }
    if (!process.argv.includes('--ver')) for (const c of C) n += sinFirma(c);
    if (!process.argv.includes('--ver')) fs.writeFileSync(P, JSON.stringify(C));
  }
  console.log('títulos', tot, 'arreglados', n);
}
