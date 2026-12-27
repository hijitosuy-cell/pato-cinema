// El orden de los canales: en qué categoría va cada uno y, adentro de cada categoría, en qué parte.
// Todo se decide por el nombre, así lo que se agregue después cae solo en su lugar.

const PLUTO = /pluto tv/i;
// canales que por su origen caían en una categoría que no era la suya: [categoría, nombre, ¿solo los de Pluto?]
const MUDANZAS = [
  ['Homenajes', /^(homenaje 2026|un d[ií]a como hoy)/i],
  ['Fiestas', /^pluto tv cine navidad/i],
  ['Nick, Disney, Cartoon y Boomerang', /^(johnny bravo|las sombr[ií]as aventuras|los padrinos m[aá]gicos|ben 10|megas xlr|cl[aá]sicos de cartoon|disney de antes)/i],
  ['Nick, Disney, Cartoon y Boomerang', /nickelodeon|icarly|kenan|hey arnold|rugrats|avatar|bob esponja|tortugas ninja/i, 1],
  ['Infantil', /^(lazytown|plaza s[eé]samo) \(serie/i],
  ['Dibujos animados', /^(futurama|hora de aventura|tom y jerry) \(serie|^¡?olv[ií]denlo|^animaci[oó]n para adultos/i],
  ['Dibujos animados', /south park|daria|familia del barrio|mr\. bean animated|popeye/i, 1],
  ['Realities y concursos', /realities|got talent|gran hermano|masterchef|la isla, el reality|el conquistador|exatl[oó]n|survivor|la casa de los famosos/i],
  ['Realities y concursos', /reality|competencias|hells kitchen|minuto para ganar|wipe out|desaf[ií]o super|shockwave|empe[nñ]os/i, 1],
  ['Crímenes y casos reales', /^(crimen e investigaci[oó]n|polic[ií]as en acci[oó]n|series documentales: narcos)/i],
  ['Crímenes y casos reales', /investiga|archivos del fbi|forenses|dr\. g|new detectives|sin resolver|\bcops\b|cazarrecompensas/i, 1],
  ['Misterio y terror', /pluto tv misterios|ultratumba/i, 1],
  ['Conspiraciones y ovnis', /extraterrestres/i, 1],
  ['Autos, motos y máquinas', /velocidad|por los autos|mi coche/i, 1],
  ['Animales', /encantador de perros|pet collective/i],
  ['Viajes y aventura', /pluto tv aventura|ice pilots|monstruos de r[ií]o/i, 1],
  ['Cocina, hogar y salud', /tastemade|elgourmet|hermanos a la obra|homeful|estilo de vida|misterios m[eé]dicos/i, 1],
  ['Humor y comedia', /enchufe|pluto tv humor|comedy central|failarmy|bromas gags/i, 1],
  ['Música y relax', /paisajes por stingray|jaripeo/i, 1],
  ['Documentales y ciencia', /naturaleza|naturetime|documentales|smithsonian|pluto tv historia|vida real/i, 1],
  ['Videojuegos y colecciones', /e-sports/i, 1],
  ['Negocios y dinero', /^(econom[ií]a y negocios|marketing, ventas|la historia de las grandes marcas|romuald fons|luis monge)/i],
  ['Tecnología e inteligencia artificial', /inteligencia artificial|^dot csv|^ia para|^gustavo entrala|^nate gentile|^hackers|^platzi|^tecnolog[ií]a$/i],
  ['Humor y comedia', /^caso cerrado/i],
];
const NO_MUDAR = new Set(['Uruguay', 'En directo ahora', 'Podcasts y charlas', 'Mi videoteca', 'Cine por dentro']);
const PASAN = { 'Humor y concursos': 'Humor y comedia' };
export function categoria(c, base) {
  const g = PASAN[base] || base;
  if (NO_MUDAR.has(g) || c.months && !PLUTO.test(c.name)) return /^un d[ií]a como hoy/i.test(c.name) ? 'Homenajes' : g;
  const m = MUDANZAS.find(([, r, pluto]) => (!pluto || PLUTO.test(c.name)) && r.test(c.name));
  return m ? m[0] : g;
}

const DECADA = /(?:de los|los|a[nñ]os|hits de los) (20[012]0|[2-9]0)\b/i;
// las partes de cada categoría, en orden; el primero que coincide manda
const PARTES = {
  Fiestas: [
    ['Navidad', /navid/i], ['Año Nuevo y Reyes', /a[nñ]o nuevo/i], ['Resto del año', /./],
  ],
  'Películas': [
    ['Pluto TV', PLUTO],
    ['Cine mudo y clásico', /mudo|charlot|chaplin|keaton|harold lloyd|gordo y el flaco|cine cl[aá]sico: las de antes|cine de oro/i],
    ['Sagas y héroes', /saga|trilog|hobbit|anillos|simios|marvel|superman|h[eé]roes|godzilla|monstruos cl[aá]sicos|volver al futuro|terminator|premiadas/i],
    ['Por década', /^pel[ií]culas (nuevas|de los \d)|80 y 90/i],
    ['Directores', /: su cine|woody allen/i],
    ['Actores', /: sus pel|bogart|eastwood|monty python|genios de la comedia|comedias de siempre|cantinflas/i],
    ['De acá y del mundo', /uruguay|argentin|mexican|latinoameric|asi[aá]tic/i],
    ['Por género', /suspenso|romance|acci[oó]n|adrenalina|terror|risas|comedia|aventura|drama|coraz[oó]n|thriller|duelo|oeste|western|ciencia ficci|guerra|rom[aá]ntic|familia|variadas|tarde|de todo un poco|m[aá]s pel/i],
    ['Señales de cine', /./],
  ],
  Series: [
    ['Pluto TV', PLUTO],
    ['Series completas', /serie completa/i],
    ['Por década', DECADA],
    ['Argentina y Uruguay', /argentin|uruguay|rebelde way|casi [aá]ngeles|francella|la cq|sos mi vida|rold[aá]n|casados con|sitcoms|floricienta|1-5\/18/i],
    ['España y Latinoamérica', /colombia|chespirito|rosa de|serrano|pedro el|escamoso|espa[nñ]|m[eé]xic|telemundo|decisiones/i],
    ['Señales de series', /tve|rcn|tvn|azteca|imagen|squirrel|teleonce|venevisi|latina cl|la tele de antes/i],
    ['Clásicas y de culto', /./],
  ],
  Novelas: [
    ['Pluto TV', PLUTO], ['Turcas', /turc|kara|hercai|kanal d|flores de sangre|mi dulce mentira|hu[eé]rfanas/i], ['Asiáticas', /dorama|filipin|asi[aá]t/i], ['Señales de novelas', /13 tele|bbc|todo novelas/i], ['Latinas', /./],
  ],
  'Dibujos animados': [
    ['Pluto TV', PLUTO],
    ['Series completas', /serie completa/i],
    ['Por década', /dibujos de los \d|a[nñ]os 20/i],
    ['Anime', /anim[eé]|yu-gi|pok[eé]mon|beyblade|bakugan|candy candy|astroboy|monster rancher|guerreras m[aá]gicas/i],
    ['Clásicos', /picapiedra|yogui|yogi|p[eé]pe p|huckle|nodoyuna|don gato|s[uú]per rat|correcam|fantasma|magoo|hombre ara|meteoro|pantera|popeye|tom y jerry|snoopy|garfield|pitufos|heidi|hormiga|el inspector$|simpson|lucky luke|mortadelo|willy fog|vicky|[eé]rase|inspector gadget|chavo|abeja maya/i],
    ['Acción y héroes', /batman|transformers|he-man|g\.i\.|max steel|hot wheels|ninjago|sonic|esp[ií]as|adultos/i],
    ['Más dibujos', /./],
  ],
  Infantil: [
    ['Pluto TV', PLUTO], ['Para aprender', /aprend|zamba|discovery kids|s[eé]samo|solar|jorge el|dora|daniel tigre/i], ['Youtubers para chicos', /vlad|nastya|diana|ryan|maria clara|luccas|adley/i], ['Señales infantiles', /clan|13 kids|peques|once ni/i], ['Dibujos y series', /./],
  ],
  'Realities y concursos': [
    ['Pluto TV', PLUTO], ['Gran Hermano y convivencia', /gran hermano|la isla|famosos/i], ['Aventura y competencia', /conquistador|exatl/i], ['Cocina y talentos', /./],
  ],
  'Humor y comedia': [
    ['Pluto TV', PLUTO], ['Tele de humor', /videomatch|todo x 2|capusotto|susana|mirtha|galati|midachi|chiflados|13 humor|caso cerrado/i], ['Stand up y sketches', /./],
  ],
  Homenajes: [['Un día como hoy', /un d[ií]a como hoy/i], ['Se fueron en 2026', /./]],
  'Tele y música por década': [['La tele', /tele/i], ['La música', /./]],
  'Nick, Disney, Cartoon y Boomerang': [['Pluto TV', PLUTO], ['Nickelodeon', /nick|recreo|padrinos|bob esp/i], ['Disney', /disney/i], ['Cartoon Network y Boomerang', /./]],
  'Fútbol': [
    ['Programas y charlas', /412|espn|l[ií]bero|tyc|chiringuito|radio del|mister chip|programas/i],
    ['Partidos y goles', /golazos|res[uú]menes|serie a|partidos|mls|historia del|de antes|sudam[eé]rica y/i],
    ['Clubes e hinchadas', /boca|pe[nñ]arol|bar[cç]a|c[aá]nticos/i], ['Creadores', /./],
  ],
  'Ídolos del fútbol': [['Uruguayos', /pacheco|su[aá]rez|forl[aá]n|cavani|uruguay|pe[nñ]arol/i], ['Argentinos', /messi|maradona|riquelme|palermo/i], ['Del mundo', /./]],
  Deportes: [['Pluto TV', PLUTO], ['Señales de deportes', /tyc|real madrid tv|bicolor|bein|fifa|red bull|itv/i], ['Por deporte', /./]],
  'Noticias del mundo': [['Pluto TV', PLUTO], ['Argentina y la región', /^tn|c5n|canal 26|a24|subrayado|t13|megano|cnn chile|brasil/i], ['Latinoamérica y EE. UU.', /m[eé]xico|milenio|colombia|ntn24|telesur|telemundo|estrella|cnn en/i], ['El resto del mundo', /./]],
  'Documentales y ciencia': [
    ['Pluto TV', PLUTO], ['Naturaleza y universo', /naturaleza|salvaje|universo|clima|tornado|robot de plat/i], ['Historia', /histori|imperio|segunda guerra/i],
    ['Ciencia y curiosidades', /curios|ciencia|qu[eé] pasar[ií]a|infographics|quantum|biotube|sprouts|psych|draw my|inmenso|marginal/i], ['Obras, máquinas y oficios', /obras|megacons|aviones|fabrica|remates|oficios/i], ['Grandes documentales', /./],
  ],
  'Tecnología e inteligencia artificial': [['Inteligencia artificial', /inteligencia|^ia |dot csv|entrala/i], ['Computadoras y tecnología', /./]],
  'Viajes y aventura': [
    ['Pluto TV', PLUTO], ['Por países', /^viajes por|madrile|espa[nñ]oles,|rioplatenses|uruguayos por|reportaje al/i], ['En moto, bici, auto y tren', /moto|bici|tren|4x4|auto|fusca|furgoneta|rodantes|velero|kayak/i], ['Naturaleza y supervivencia', /ant[aá]rtida|monta[nñ]as|r[ií]os|pesca|campament|supervivencia|cuevas/i], ['Lugares y exploración', /ruinas|fantasma|abandonad|exploraci|maravillas|menos visitados/i], ['Viajeros', /./],
  ],
  'Ciudades del mundo': [['Río de la Plata', /buenos aires|montevideo/i], ['América', /nueva york|miami|m[eé]xico|r[ií]o,/i], ['Europa', /par[ií]s|roma|londres|madrid/i], ['Asia y más', /./]],
  'Streamers y youtubers': [
    ['Streams y programas', /luzu|vorterix|paren la mano|neura|streamers|ibai|guarnizo|yeguas|abdala|castel/i], ['Viajes y retos', /luisito|clavero|alan por|oscar alej|retos|vigevani|polinesios/i], ['De afuera, en español', /en espa[nñ]ol/i], ['Creadores', /./],
  ],
  'Podcasts y charlas': [['Entrevistas', /creativo|wild project|decode|tengo un plan|f[oó]rmula|entrevistas|worldca|penitencia|debates|populares/i], ['Por tema', /./]],
  'Cocina, hogar y salud': [
    ['Pluto TV', PLUTO], ['Asado y parrilla', /asado|parrill|bostero|fuego/i], ['Cocina', /cocina|cociner|receta|comida|tasty|reposter|pizza|mellino|santis/i], ['Casa y huerta', /casa|huerta|plantas|decoraci|taller/i], ['Salud y ejercicio', /./],
  ],
  'Cultura y pensamiento': [['Filosofía e ideas', /filos|escohotado|bueno|armesilla|migala|engrama|blanco|gabriel|sacro|feminismo/i], ['Libros y escritores', /sabato|cort[aá]zar|poes[ií]a|libros/i], ['Arte y oficios creativos', /./]],
  'Videojuegos y colecciones': [['Pluto TV', PLUTO], ['Videojuegos', /videojuego|gta|partidas|nintendo|consolas/i], ['Colecciones', /./]],
  'Música y relax': [
    ['Pluto TV', PLUTO], ['Uruguay', /urugua/i], ['Argentina', /argentin|tango/i], ['De otros países', /brasil|chilena|mexican|colombian|peruana|cubana|venezolana|de espa[nñ]a/i],
    ['Para relajarse', /relaj|cl[aá]sica|jazz/i], ['Por estilo', /./],
  ],
  'Crímenes y casos reales': [['Pluto TV', PLUTO], ['Casos y expedientes', /./]],
  Animales: [['Mascotas', /gatos|perros|mascotas/i], ['Vida salvaje', /./]],
};
// los de Pluto TV van al final de cada categoría
const deParte = (g, c) => { const l = PARTES[g]; if (!l) return null; const i = l.findIndex(([, r]) => r.test(c.name)); return i < 0 ? null : [l[i][0], l[i][0] === 'Pluto TV' ? 99 : i]; };
// las partes en el orden en que conviene leerlas (el de arriba es el orden en que se prueban)
const LECTURA = {
  'Películas': ['Por género', 'Por década', 'Sagas y héroes', 'Directores', 'Actores', 'De acá y del mundo', 'Cine mudo y clásico', 'Señales de cine'],
  Series: ['Por década', 'Argentina y Uruguay', 'España y Latinoamérica', 'Clásicas y de culto', 'Series completas', 'Señales de series'],
  Novelas: ['Latinas', 'Turcas', 'Asiáticas', 'Señales de novelas'],
  'Dibujos animados': ['Clásicos', 'Por década', 'Anime', 'Acción y héroes', 'Más dibujos', 'Series completas'],
  Infantil: ['Dibujos y series', 'Para aprender', 'Youtubers para chicos', 'Señales infantiles'],
  'Fútbol': ['Partidos y goles', 'Programas y charlas', 'Clubes e hinchadas', 'Creadores'],
  Deportes: ['Por deporte', 'Señales de deportes'],
  'Documentales y ciencia': ['Grandes documentales', 'Naturaleza y universo', 'Historia', 'Ciencia y curiosidades', 'Obras, máquinas y oficios'],
  'Música y relax': ['Por estilo', 'Uruguay', 'Argentina', 'De otros países', 'Para relajarse'],
  'Cocina, hogar y salud': ['Cocina', 'Asado y parrilla', 'Casa y huerta', 'Salud y ejercicio'],
};
const siglo = (n) => { const m = n.match(DECADA) || n.match(/de (2020) para/); if (!m) return 9999; const d = +m[1]; return d > 1000 ? d : 1900 + d; };
// ordena los canales de una categoría y le pone a cada uno su parte (`p`)
export function ordenar(g, l) {
  if (!PARTES[g]) return l;
  const lee = LECTURA[g];
  const f = l.map((c, i) => { const [p, k] = deParte(g, c) || ['', 98]; const q = lee ? lee.indexOf(p) : -1; return { c: { ...c, p }, k: k === 99 ? 99 : q >= 0 ? q : k, d: /d[eé]cada|m[uú]sica|tele/i.test(p) ? siglo(c.name) : 0, a: p === 'Series completas' ? c.name : '', i }; });
  return f.sort((x, y) => x.k - y.k || x.d - y.d || x.a.localeCompare(y.a, 'es') || x.i - y.i).map((x) => x.c);
}
// las partes que tiene una lista de canales ya ordenada, con cuántos hay en cada una
export function partesDe(l) { const m = new Map(); for (const c of l) if (c.p) m.set(c.p, (m.get(c.p) || 0) + 1); return m.size > 1 ? [...m] : []; }
