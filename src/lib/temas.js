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
  'Streamers y youtubers': 'streamer', 'Humor y concursos': 'streamer', 'Podcasts y charlas': 'streamer', 'Tribus urbanas y modas': 'streamer',
  'Videojuegos y colecciones': 'coleccion',
  'Documentales y ciencia': 'docu', 'Viajes y aventura': 'docu', 'Animales': 'docu', 'Ciudades del mundo': 'docu', 'Cámaras en vivo': 'docu',
  'Épocas de la historia': 'docu', 'Cultura y pensamiento': 'docu', 'Oficios y profesiones': 'docu', 'Autos, motos y máquinas': 'docu', 'Cocina, hogar y salud': 'docu',
  'Misterio y terror': 'terror', 'Conspiraciones y ovnis': 'terror',
  'Cristianos': 'fe',
};

const MUDO = /cine mudo|chaplin|charlot|buster keaton|harold lloyd/i;

export const esEpocaNavidad = (d = new Date()) => d.getMonth() === 11 || d.getMonth() === 0 && d.getDate() <= 6;

/** El estilo de un canal: { tema, navidad } — tema es uno de los bloques de arriba, 'mudo', 'navidad' o '' (el de siempre) */
export function temaDe(ch, bloque) {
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
  const logo = tema || (navidad ? 'navidad' : '');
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
