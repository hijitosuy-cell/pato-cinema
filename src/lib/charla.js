// Pato, el que te ayuda a elegir qué mirar: entiende lo que le decís con tus palabras («algo para reírme mientras como»,
// «quiero aprender», «me da igual, sorprendeme», «poné los Simpson») y propone canales. Sigue la charla: «otro», «el segundo»,
// «dale, ese», «con los chicos»… Corre en la tele, que es la que sabe qué canales hay y qué está dando cada uno.
export const llano = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[¿?¡!.,;:"«»()]/g, ' ').replace(/\s+/g, ' ').trim();

// [lo que dice la persona, cómo lo nombra Pato, grupos de canales, palabras en el nombre o la descripción del canal]
const GANAS = [
  ['reir', /\b(rei(r|rme|rnos)|risa|gracios|divert|comedia|humor|chiste|boludez|pavada|me cague de risa|sketch)/, 'para reírte', ['Humor', 'Series'], /humor|comedia|chavo|sitcom|risa|parodia|sketch|stand ?up|casados con hijos|simpson|seinfeld|friends|sabados felices/],
  ['intriga', /\b(intriga|suspenso|misterio|enganch|crimen|crimenes|asesin|policial|detective|investigacion|caso|resolver)/, 'con intriga', ['Crímenes y casos reales', 'Conspiraciones y ovnis'], /crimen|misterio|investigaci|forense|caso|detective|policial|asesin|enigma|inexplicable|conspiraci/],
  ['miedo', /\b(miedo|terror|susto|asust|horror|paranormal|fantasma|espant|zombi)/, 'para pasar miedo', ['Misterio y terror'], /terror|miedo|paranormal|fantasma|horror|creepy|escalofri|embrujad|dross|leyendas? (de terror|urbana)/],
  ['docu', /\b(documental|documentales|docu|docus|reportaje)/, 'de documentales', ['Documentales y ciencia', 'Épocas de la historia', 'Animales'], /document|reportaje|timeline|discovery|dw\b/],
  ['historia', /\b(historia|historic|imperio|guerra|guerras|roma|romanos|egipto|antigu|edad media|vikingo|nazi|faraon|civilizacion)/, 'de historia', ['Épocas de la historia', 'Documentales y ciencia'], /histori|imperio|guerra|civiliz|epoca|antigu|egipto|roma|faraon|vikingo/],
  ['aprender', /\b(aprend|saber|curios|ensen|educativ|cultura|conocer|entender|explica|ciencia|historia|document)/, 'para aprender algo', ['Ciencia, historia y tecnología', 'Documentales', 'Documentales y ciencia', 'Tecnología e inteligencia artificial', 'Épocas de la historia', 'Arte y pensamiento', 'Cultura', 'Oficios y profesiones'], /ciencia|historia|document|explica|aprend|curios|universo|cerebro|tecnolog|filosof|arte/],
  ['relajar', /\b(relaj|tranqui|calma|dormir|sueno|descans|paz|chill|desenchuf|estres|cansad|suave)/, 'para relajarte', ['Para relajarse', 'Cámaras en vivo', 'Clima y naturaleza', 'Animales', 'Viajes'], /relaj|naturaleza|lluvia|paisaje|lofi|calma|chimenea|acuario|playa|bosque|camara|animales/],
  ['comer', /\b(comiendo|comer|almorz|cenar|ceno|cenando|merend|desayun|picada|mientras como|con la comida)/, 'para mirar mientras comés', ['Humor', 'Series', 'Youtubers', 'Viajes', 'Cocina', 'Concursos y realities'], /humor|sitcom|viaj|cocina|youtuber|concurso|chavo|simpson/],
  ['cocina', /\b(cocina|receta|asado|parrilla|cocinar|chef|comida)/, 'de cocina', ['Cocina'], /cocina|receta|asado|parrill|chef/],
  ['emocion', /\b(emocion|llorar|tierno|romant|amor|pareja|novia|novio|drama|lagrima)/, 'para emocionarte', ['Películas', 'Novelas', 'Series'], /romant|amor|drama|novela|emocion/],
  ['accion', /\b(accion|adrenalina|pinas|tiros|explosion|aventura|superheroe|heroe|marvel|batman)/, 'con acción', ['Películas', 'Exploración y aventura'], /accion|aventura|heroe|saga|marvel|dc|extremo|supervivencia/],
  ['peli', /\b(peli|pelicula|peliculas|cine|film)/, 'de películas', ['Películas', 'Películas por década'], /cine|pelicula|clasic|saga|premiad|director/],
  ['serie', /\b(serie|series|capitulo|capitulos|temporada)/, 'de series', ['Series', 'Series por década', 'Novelas'], /serie|capitulo|temporada/],
  ['dibujos', /\b(dibujo|dibujitos|animad|caricatura|cartoon|anime)/, 'de dibujos', ['Dibujos animados', 'Dibujos por década', 'Nick, Disney, Cartoon y Boomerang', 'Anime'], /dibujo|animad|cartoon|anime|toons/],
  ['chicos', /\b(chicos|ninos|nenes|hijos|hija|hijo|nietos|infantil|familia|peques|bebe)/, 'para ver con los chicos', ['Infantil', 'Dibujos animados', 'Nick, Disney, Cartoon y Boomerang'], /infantil|ninos|chicos|familia|dibujo/],
  ['nostalgia', /\b(nostalgi|infancia|de antes|viejo|viejos|clasico|clasicos|retro|epoca|anos (60|70|80|90)|ochenta|noventa|setenta)/, 'con nostalgia', ['Programas por década', 'Series por década', 'Dibujos por década', 'Música por década', 'Películas por década', 'Series'], /clasic|decada|anos ?[0-9]0|retro|19[0-9]0/],
  ['futbol', /\b(futbol|partido|gol|goles|penarol|nacional|libertadores|mundial|seleccion|celeste)/, 'de fútbol', ['Programas de fútbol', 'Fútbol: partidos y goles', 'Creadores de fútbol', 'Ídolos del fútbol', 'Hinchadas y clubes', 'Deportes en vivo'], /futbol|gol|partido|liga|copa|seleccion/],
  ['deporte', /\b(deporte|deportes|basquet|tenis|formula|f1|boxeo|ufc|nba|rugby|carrera|olimpic|ciclismo)/, 'de deportes', ['Más deportes', 'Deportes en vivo', 'Fútbol: partidos y goles'], /deporte|basquet|tenis|motor|boxeo|rugby|olimpic|nba|f1/],
  ['noticias', /\b(noticia|noticias|informativ|noticiero|que paso|actualidad|politica|mundo hoy|telenoche|subrayado)/, 'de noticias', ['Noticias de Uruguay', 'Noticias del mundo', 'Política y geopolítica'], /noticia|informativ|actualidad|politic/],
  ['musica', /\b(music|cancion|canciones|cantar|bailar|recital|concierto|rock|cumbia|tango|candombe|reggaeton|folklore|rap|karaoke)/, 'de música', ['Música', 'Música por década', 'Radios en vivo'], /music|rock|cumbia|tango|candombe|rap|pop|recital|hits|exitos/],
  ['vivo', /\b(en vivo|en directo|directo|ahora mismo|transmision|streaming|stream)/, 'en vivo ahora', ['En directo ahora', 'Deportes en vivo', 'Canales de América', 'Canales de España', 'Streamers y streaming'], /en vivo|directo/],
  ['animales', /\b(animal|animales|perro|gato|naturaleza|leon|tiburon|selva|oceano)/, 'de animales y naturaleza', ['Animales', 'Clima y naturaleza'], /animal|naturaleza|selva|oceano|fauna/],
  ['viajes', /\b(viaj|paises|lugares|ciudad|ciudades|turismo|recorrer|conocer el mundo)/, 'de viajes', ['Viajes', 'Ciudades del mundo', 'Exploración y aventura'], /viaj|ciudad|pais|mundo|recorr/],
  ['autos', /\b(auto|autos|motos|moto|camion|maquina|mecanic|tuning)/, 'de autos y máquinas', ['Autos, motos y máquinas'], /auto|moto|motor|maquina/],
  ['juegos', /\b(videojuego|gamer|jugar|minecraft|fortnite|play|nintendo|consola)/, 'de videojuegos', ['Videojuegos', 'Streamers y streaming'], /juego|gamer|gameplay|minecraft/],
  ['charla', /\b(podcast|charla|entrevista|conversa|debate|opinion)/, 'de charlas', ['Podcasts y charlas'], /podcast|charla|entrevista/],
  ['youtubers', /\b(youtuber|youtubers|influencer|tiktok|videos cortos|algo corto|corto)/, 'de youtubers', ['Youtubers', 'Humor'], /youtuber|vlog|retos/],
  ['concursos', /\b(concurso|reality|gran hermano|masterchef|talento|preguntas)/, 'de concursos', ['Concursos y realities'], /concurso|reality|talent/],
  ['fe', /\b(dios|biblia|cristian|misa|iglesia|rezar|alabanza|evangel)/, 'de fe', ['Cristianos'], /cristian|biblia|alabanza|iglesia/],
];
const SORPRESA = /\b(lo que sea|cualquier|me da igual|da igual|sorprend|no se|ni idea|recomenda|recomendame|elegi vos|elegi tu|vos decime|lo que quieras|algo bueno|aburrid|embol|que hay|que me recomendas|que miro|que veo)/;
const OTRO = /\b(otro|otra|otros|otras|mas opciones|algo mas|ninguno|ninguna|no me gusta|no me convence|no me copa|siguiente|cambia|distint|diferente|no,? gracias|nah)\b/;
const SI = /^(si|dale|ok|okey|listo|bueno|perfecto|ese|esa|ese mismo|esa misma|me gusta|genial|va|joya|de una|ponelo|ponela|pone|pone ese|pone esa|ese esta bien|vamos)\b/;
const CHAU = /\b(chau|gracias,? nada mas|nada mas|eso es todo|listo gracias|ya esta|cortar|colgar|adios|hasta luego|nos vemos)\b/;
const ORD = [[/\b(primer[oa]?|uno|1)\b/, 0], [/\b(segund[oa]|dos|2)\b/, 1], [/\b(tercer[oa]?|tres|3)\b/, 2], [/\b(cuart[oa]|cuatro|4)\b/, 3], [/\bultim[oa]\b/, -1]];
const NO_DICE = new Set('quiero queres quisiera algo para ver mirar tele pone poner canal canales hoy ahora estoy tengo ganas mucho poco una uno unos unas los las del que con sin por como cuando donde porque pero mas menos muy bien mal esta este esto esa ese eso aca alla bueno tambien solo sola nada vamos dale yo vos mi tu sus mis algun alguna pato hola che boludo bolu capaz'.split(' '));

const escapa = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const azar = (l) => l[Math.floor(Math.random() * l.length)];
const HOLA = ['¡Hola! ¿Qué tenés ganas de ver hoy?', '¡Buenas! Contame, ¿qué querés mirar?', '¡Hola! ¿Qué te pinta ver ahora? Decime cómo estás o qué tenés ganas.'];
export const saludo = () => azar(HOLA);
const PREGUNTA = '¿Querés reírte, aprender algo, relajarte, algo con intriga o miedo, una peli, una serie, fútbol o noticias?';
export const RAPIDAS = ['Reírme', 'Algo con intriga', 'Aprender', 'Relajarme', 'Para ver comiendo', 'Pasar miedo', 'Una película', 'Fútbol', 'Con los chicos', 'Sorprendeme'];

// lo que se sabe del canal para entender si encaja: nombre, grupo, descripción y lo que está dando ahora
const texto = (c, ahora) => llano([c.name, c.g, c.cat, c.desc, ahora].filter(Boolean).join(' · '));

/**
 * Una vuelta de la charla.
 * @param dicho lo que dijo la persona
 * @param ctx lo que viene de antes: { ganas:[claves], ofrecidos:[keys], ultimos:[keys], chicos }
 * @param channels los canales de la tele (con g, cat, desc, kids, live)
 * @param ahora (c) => título de lo que está dando el canal
 * @returns { dice, sug:[keys], ctx, ir?:key, fin? }
 */
export function pensar(dicho, ctx0, channels, ahora = () => '') {
  const ctx = { ganas: [], ofrecidos: [], ultimos: [], ...(ctx0 || {}) }; const t = llano(dicho);
  if (!t || /^(hola|buenas|buen dia|buenas noches|buenas tardes|che|ey|holis|que tal|como va|pato)( pato)?$/.test(t)) return { dice: saludo() + ' ' + PREGUNTA, sug: [], ctx, rapidas: true };
  if (CHAU.test(t) && t.split(' ').length <= 5) return { dice: azar(['¡Listo! Que lo disfrutes.', '¡Dale! Cualquier cosa me llamás.', '¡De nada! Buen programa.']), sug: [], ctx, fin: true };
  // elegir uno de los que ya propuso: «el segundo», «dale, ese», «poné el último»
  if (ctx.ultimos.length) {
    const o = ORD.find(([re]) => re.test(t)); const pide = /\b(pone|poneme|ponelo|ponela|pasa|cambia a|ir a|vamos con|quiero|elijo|ese|esa|dale)\b/.test(t) || t.split(' ').length <= 3;
    if (o && pide) { const k = ctx.ultimos.at(o[1]); const c = channels.find((x) => x.key === k); if (c) return { dice: `¡Ahí va! Te pongo ${c.name}.`, sug: [k], ctx, ir: k }; }
    if (SI.test(t) && !OTRO.test(t)) { const k = ctx.ultimos[0]; const c = channels.find((x) => x.key === k); if (c) return { dice: `¡Buenísimo! Te pongo ${c.name}.`, sug: [k], ctx, ir: k }; }
  }
  // un canal por su número: «poné el 45»
  const num = t.match(/\bcanal (\d{1,3})\b|^(?:pone|poneme|el) (\d{1,3})$/);
  if (num) { const n = +(num[1] || num[2]); const c = channels.find((x) => x.n === n); if (c) return { dice: `Te pongo el ${n}: ${c.name}.`, sug: [c.key], ctx, ir: c.key }; }

  const nuevas = GANAS.filter(([, re]) => re.test(t)).map((g) => g[0]);
  if (/\b(con los chicos|con mis hijos|con los nenes|con los ninos|con mi hij|con los nietos)\b/.test(t) || nuevas.includes('chicos')) ctx.chicos = true;
  if (/\b(solo|sola|tranquilo yo)\b/.test(t) && !nuevas.includes('chicos')) ctx.chicos = false;
  const otro = OTRO.test(t) && !nuevas.length;
  // palabras sueltas que pueden ser un nombre: «los simpson», «chespirito», «hitchcock», «peñarol»
  const sueltas = t.split(' ').filter((w) => w.length >= 4 && !NO_DICE.has(w) && !GANAS.some(([, re]) => re.test(w)));
  let porNombre = [];
  if (sueltas.length && !otro) {
    const res = sueltas.map((w) => new RegExp('\\b' + escapa(w.replace(/(es|s)$/, '')) + '(s|es)?\\b', 'i'));
    porNombre = channels.map((c) => { const n = llano(c.name), d = texto(c, ahora(c)); let p = 0; for (const r of res) { if (r.test(n)) p += 10; else if (r.test(d)) p += 3; } return [c, p]; }).filter((x) => x[1] >= Math.max(6, res.length * 3)).sort((a, b) => b[1] - a[1]).map((x) => x[0]);
  }
  if (nuevas.length) ctx.ganas = nuevas; else if (!otro && porNombre.length) ctx.ganas = [];
  if (!otro && !nuevas.length && !porNombre.length && !SORPRESA.test(t)) {
    ctx.ofrecidos = [];
    return { dice: azar(['Mmm, no te entendí del todo. ', 'Contame un poquito más. ', '¡Dale! Ayudame a afinar. ']) + PREGUNTA, sug: [], ctx, rapidas: true };
  }
  if (!otro) ctx.ofrecidos = [];
  const visto = new Set([...ctx.ofrecidos]);
  const ganas = GANAS.filter((g) => ctx.ganas.includes(g[0]));
  const ok = (c) => !visto.has(c.key) && c.g !== 'En inglés con subtítulos' && !c.flojo && (c.items?.length >= 3 || c.live || c.vivo) && (ctx.chicos ? c.kids || /Infantil|Dibujos|Nick/.test(c.g || '') : !(c.kids && !ganas.some((g) => ['dibujos', 'chicos'].includes(g[0]))));
  let elegidos;
  { 
    const puntos = channels.filter(ok).map((c) => {
      const d = texto(c, ahora(c)); let p = 0;
      for (const [, , , grupos, pal] of ganas) { const i = grupos.indexOf(c.g); if (i >= 0) p += 8 - Math.min(i, 5); else if (grupos.includes(c.cat)) p += 4; if (pal.test(d)) p += 3; }
      if (!ganas.length) p = 1 + (/Películas|Series|Humor|Documentales|Viajes|Cocina|Misterio/.test(c.g || '') ? 2 : 0);
      if (ganas.length > 1) p += ganas.filter(([, , , grupos, pal]) => grupos.includes(c.g) || pal.test(d)).length * 2; // los que cumplen con todo, primero
      return [c, p + Math.random() * 2.5];
    }).filter((x) => x[1] >= (ganas.length ? 3 : 0)).sort((a, b) => b[1] - a[1]);
    // variedad: no más de dos del mismo grupo
    const porGrupo = {}; elegidos = [];
    for (const [c] of puntos) { if ((porGrupo[c.g] = (porGrupo[c.g] || 0) + 1) > 2) continue; elegidos.push(c); if (elegidos.length >= 12) break; }
    // lo que nombró va primero; si además dijo qué ganas tiene, se completa con eso
    if (porNombre.length && !otro) { let pn = porNombre.filter(ok); if (ganas.length) pn = pn.filter((c) => { const d = texto(c, ahora(c)); return ganas.some(([, , , grupos, pal]) => grupos.includes(c.g) || pal.test(d)); }); elegidos = ganas.length ? [...new Set([...pn, ...elegidos])] : pn; }
  }
  const sug = elegidos.slice(0, 4);
  if (!sug.length) { ctx.ofrecidos = []; return { dice: otro ? 'Ya te mostré todo lo que tengo de eso. ¿Probamos con otra cosa? ' + PREGUNTA : 'De eso no encontré nada en la tele. ' + PREGUNTA, sug: [], ctx, rapidas: true }; }
  ctx.ofrecidos = [...ctx.ofrecidos, ...sug.map((c) => c.key)]; ctx.ultimos = sug.map((c) => c.key);
  const como = ganas.map((g) => g[2]); const que = como.length ? como.length > 1 ? como.slice(0, -1).join(', ') + ' y ' + como.at(-1) : como[0] : '';
  const cuenta = sug.map((c, i) => { const a = ahora(c); return `${['El primero', 'El segundo', 'El tercero', 'El cuarto'][i]}, ${c.name}${a ? `, que ahora da ${a.slice(0, 60)}` : ''}.`; }).join(' ');
  const intro = otro ? azar(['Bueno, mirá estos otros.', 'Va, otras opciones.', 'Dale, probemos con estos.']) : porNombre.length && !ganas.length ? azar(['¡Encontré esto!', 'Mirá lo que tengo.']) : que ? azar([`Para ver algo ${que}, te propongo:`, `Te tengo opciones ${que}:`, `¡Buenísimo! Algo ${que}:`]) : azar(['¡Te sorprendo! Mirá:', 'Te elijo yo:']);
  return { dice: `${intro} ${cuenta} ¿Cuál te pongo? Decime «el primero», «el segundo»… o «otro».`, corto: `${intro.replace(/:$/, ".")} ¿Cuál te pongo?`, sug: sug.map((c) => c.key), ctx };
}
