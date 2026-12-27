// Estilo de cada bloque de canales, como hacen las productoras: la mosca de Pato TV, la cortina y el «Estás viendo»
// se visten según lo que estás mirando. Un estilo por bloque (no por canal), y dos especiales: cine mudo y Navidad.
// En diciembre y hasta Reyes, además, los canales comunes llevan su toque navideño.

const POR_BLOQUE = {
  'Películas': 'cine', 'Películas por década': 'cine', 'Cine por dentro': 'cine', 'Novelas': 'cine',
  'Series': 'series', 'Tele y música por década': 'series', 'Series por década': 'series',
  'Dibujos animados': 'dibujos', 'Infantil': 'dibujos', 'Nick, Disney, Cartoon y Boomerang': 'dibujos', 'Anime': 'dibujos',
  'Fútbol': 'futbol', 'Ídolos del fútbol': 'futbol', 'Deportes': 'futbol',
  'Música y relax': 'musica', 'Radios en vivo': 'musica', 'Música por década': 'musica',
  'Noticias del mundo': 'noticias', 'Uruguay': 'noticias', 'Canales de América y España': 'noticias', 'Política y geopolítica': 'noticias',
  'Streamers y youtubers': 'streamer', 'Humor y comedia': 'streamer', 'Realities y concursos': 'streamer', 'Homenajes': 'series', 'Tecnología e inteligencia artificial': 'docu', 'Negocios y dinero': 'docu', 'Podcasts y charlas': 'streamer', 'Tribus urbanas y modas': 'streamer',
  'Videojuegos y colecciones': 'coleccion',
  'Documentales y ciencia': 'docu', 'Viajes y aventura': 'docu', 'Animales': 'docu', 'Ciudades del mundo': 'docu', 'Cámaras en vivo': 'docu',
  'Épocas de la historia': 'docu', 'Cultura y pensamiento': 'docu', 'Oficios y profesiones': 'docu', 'Autos, motos y máquinas': 'docu', 'Cocina, hogar y salud': 'docu',
  'Misterio y terror': 'terror', 'Crímenes y casos reales': 'terror', 'Conspiraciones y ovnis': 'terror',
  'Cristianos': 'fe',
};

const MUDO = /cine mudo|chaplin|charlot|buster keaton|harold lloyd/i;

// Estilos propios de algunos programas: la mosca y la cortina llevan sus cosas (la tele hecha barril en el Chavo,
// ruedas de locomotora con Keaton, el reloj de Harold Lloyd…). Se mira el nombre del canal y lo que está pasando ahora,
// así en un canal de varias series cambia según la serie que toca.
const PROGRAMAS = [
  ['caquitos', /caquitos|ch[oó]mpiras|botija/i], ['chapatin', /chapat[ií]n/i], ['chapulin', /chapul[ií]n/i], ['chavo', /\bchavo\b/i],
  ['malcolm', /\bmalcolm\b/i], ['casados', /casados con hijos|los argento|al bundy/i], ['breaking', /breaking bad/i], ['ninera', /la ni[ñn]era/i],
  ['simuladores', /simuladores/i], ['floricienta', /floricienta/i],
  ['chaplin', /chaplin|charlot/i], ['keaton', /\bkeaton\b/i], ['lloyd', /harold lloyd/i], ['monster', /familia monster|\bmunsters?\b/i],
  ['alf', /\balf\b/i], ['house', /\bdr\.? ?house\b/i], ['addams', /\baddams\b/i],
  // dibujos animados
  ['picapiedra', /picapiedra|flintstones/i], ['pantera', /pantera rosa/i], ['popeye', /popeye/i], ['pajaroloco', /p[aá]jaro loco/i], ['dongato', /don gato/i],
  ['supersonicos', /supers[oó]nicos|jetsons/i], ['heman', /he-?man/i], ['thundercats', /thundercats|felinos c[oó]smicos/i], ['mazinger', /mazinger/i],
  ['garfield', /garfield/i], ['pitufos', /pitufos|smurfs/i], ['bobesponja', /bob esponja|spongebob/i], ['scooby', /scooby/i],
  ['tomyjerry', /tom y jerry|tom (&|and) jerry/i], ['looney', /looney|bugs bunny|pato lucas|correcaminos/i], ['snoopy', /snoopy|charlie brown/i],
  ['autoslocos', /autos locos|pierre nodoyuna/i],
];
// las camisetas: clubes, selecciones y sus ídolos (solo en los canales de fútbol)
// los ídolos: la camiseta con su número
const JUGADORES = [
  ['futuruguay9', /su[aá]rez/i], ['futuruguay10', /forl[aá]n/i], ['futuruguay21', /cavani/i], ['futargentina10', /messi|maradona/i],
  ['futbrasil9', /fen[oó]meno|ronaldo: el|tv-id-ronaldo\b/i], ['futbrasil10', /pel[eé]\b|ronaldinho|neymar/i], ['futportugal7', /cristiano|\bcr7\b/i],
  ['futfrancia10', /zidane/i], ['futboca9', /palermo/i], ['futboca10', /riquelme/i], ['futpenarol8', /pacheco/i],
];
const CAMISETAS = [
  ['futintermiami', /inter ?miami/i], ['futpenarol', /pe[ñn]arol|pacheco/i], ['futnacional', /\bnacional\b/i], ['futboca', /\bboca\b|palermo|riquelme/i],
  ['futportugal', /cristiano|\bcr7\b|portugal/i], ['futbarca', /bar[cç]a|barcelona/i], ['futmadrid', /real ?madrid/i],
  ['futbrasil', /brasil|pel[eé]\b|ronaldinho|\bronaldo\b|neymar/i], ['futfrancia', /francia|zidane/i], ['futespana', /espa[ñn]a|laliga|la liga/i],
  ['futperu', /\bper[uú](?![a-z])/i], ['futuruguay', /uruguay|celeste|su[aá]rez|forl[aá]n|cavani/i], ['futargentina', /argentin|messi|maradona/i],
];
const NAVIDADES = ['navidad', 'navrenos', 'navnieve', 'navregalos', 'navarbol', 'navbastones'];
const CHAVOS = ['chavo', 'chavoflores', 'chavopelota'];
const hash = (t) => [...(t || '')].reduce((h, c) => (h * 31 + c.charCodeAt(0)) | 0, 7) >>> 0;
// y por género, solo en los canales de películas y series (por el nombre del canal)
const GENEROS = [['accion', /acci[oó]n/i], ['western', /\boeste\b|western/i], ['scifi', /ciencia ficci|sci-?fi/i], ['romance', /rom[aá]ntic|\bromance\b/i]];
const DE_PELIS = /^(Películas|Películas por década|Series|Series por década|Cine)$/;
const unoDe = (l, t) => l.find(([, re]) => re.test(t))?.[0] || '';

export const esEpocaNavidad = (d = new Date()) => d.getMonth() === 11 || d.getMonth() === 0 && d.getDate() <= 6;

/** El estilo de un canal: { tema, navidad } — tema es uno de los bloques de arriba, 'mudo', 'navidad' o '' (el de siempre) */
export function temaDe(ch, bloque, titulo = '') {
  if (!ch) return { tema: '', navidad: false, logo: '' };
  const fiesta = !!ch.months || /navidad|navideñ/i.test(ch.name || '');
  let tema = MUDO.test(ch.name || '') || /mudo/.test(ch.key || '') ? 'mudo'
    : fiesta && /navidad|navideñ/i.test(ch.name || '') ? 'navidad'
    : fiesta && /halloween|terror|miedo/i.test(ch.name || '') ? 'terror'
    : POR_BLOQUE[bloque] || '';
  if (/^pc-s-/.test(ch.key || '')) tema = /dibujo|animad/i.test(ch.cat || '') ? 'dibujos' : 'series';
  // el toque navideño de la época va en todos, menos donde no pega (el cine mudo es en blanco y negro, el terror es terror)
  const navidad = tema === 'navidad' || esEpocaNavidad() && !['mudo', 'terror'].includes(tema);
  // el logo 3D y la cortina: los del bloque; en los canales comunes, en diciembre, los de Navidad
  // lo que está pasando manda; en un canal de una sola serie alcanza con el nombre. Los canales de varias (por década) solo por lo que pasa
  const varios = /,| y más/.test(ch.name || '');
  const prog = unoDe(PROGRAMAS, titulo || '') || (varios ? '' : unoDe(PROGRAMAS, ch.name || '')) || (/chespirito/i.test(ch.name || '') ? 'chavo' : '');
  const gen = DE_PELIS.test(bloque || '') || /^(Cine|Series)/.test(ch.cat || '') ? unoDe(GENEROS, ch.name || '') : '';
  const futbolero = tema === 'futbol' || /f[uú]tbol|clubes|deportes/i.test(ch.cat || '');
  const quien = (ch.name || '') + ' ' + (ch.key || '');
  const cami = futbolero ? (/^tv-id-/.test(ch.key || '') && unoDe(JUGADORES, quien)) || unoDe(CAMISETAS, quien) : '';
  let logo = (tema === 'navidad' ? '' : prog || gen || cami) || tema || (navidad ? 'navidad' : '');
  // el Chavo cambia de cosas según el capítulo; Navidad tiene seis versiones, una por canal
  if (logo === 'chavo') logo = CHAVOS[hash(titulo || ch.key) % CHAVOS.length];
  if (logo === 'navidad') logo = NAVIDADES[hash(ch.key) % NAVIDADES.length];
  return { tema, navidad, logo };
}

// cómo lo dice cada bloque: el «Estás viendo» y la placa de la cortina
const FRASES = {
  mudo: { viendo: 'Usted está viendo', vivo: 'Usted está viendo', ahora: 'Comienza la función', sigue: 'Comienza la función' },
  navidad: { viendo: 'Especial de Navidad', vivo: 'Navidad en vivo', ahora: 'Ahora en Navidad', sigue: 'Comienza ahora' },
  cine: { viendo: 'En pantalla', vivo: 'En pantalla', ahora: 'Función de hoy', sigue: 'Comienza la función' },
  series: { viendo: 'Estás viendo', vivo: 'Estás viendo en vivo', ahora: 'Ahora', sigue: 'Sigue la serie' },
  dibujos: { viendo: '¡Estás viendo!', vivo: '¡En vivo!', ahora: '¡Ya empieza!', sigue: '¡Ya empieza!' },
  futbol: { viendo: 'En juego', vivo: 'En vivo', ahora: 'Sale a la cancha', sigue: 'Sale a la cancha' },
  musica: { viendo: 'Está sonando', vivo: 'Sonando en vivo', ahora: 'Ahora suena', sigue: 'Ahora suena' },
  noticias: { viendo: 'Estás viendo', vivo: 'Última hora · En vivo', ahora: 'Ahora', sigue: 'Comienza ahora' },
  streamer: { viendo: 'Estás viendo', vivo: 'En directo', ahora: 'Ahora', sigue: 'Arranca ahora' },
  coleccion: { viendo: 'En exhibición', vivo: 'En exhibición · En vivo', ahora: 'Nueva pieza', sigue: 'Nueva pieza' },
  docu: { viendo: 'Estás viendo', vivo: 'En vivo', ahora: 'Ahora', sigue: 'Comienza el viaje' },
  terror: { viendo: 'Estás viendo…', vivo: 'En vivo…', ahora: 'Si te animás…', sigue: 'Si te animás…' },
  fe: { viendo: 'Estás viendo', vivo: 'En vivo', ahora: 'Ahora', sigue: 'Comienza ahora' },
};
export const frase = (tema, k, normal) => FRASES[tema]?.[k] || normal;
