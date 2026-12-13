// Más dibujos, series, películas y Navidad en español, armados SOLO con videos que no están en ningún otro canal (libre: 1).
// Mismo formato que tv-temas.mjs. Todas son cuentas oficiales de los estudios o de distribuidoras.
const l = (s) => s.split(' '), DI = 'Dibujos clásicos', INF = 'Infantil', CI = 'Cine';
const FAM = l('@filmplusfamilyespanol @SwenFamilyEspañol @centraldepeliculas @CDPenespañol @TheStream @MovieCentralEspanol @FilmPlusEspañol @NetMovies-PelículasEnEspañol @PeliculasCompletasEspanol @BigtimePeliculasGratis @PelisDeEstrella @CineDeAccionTotal @VIPPlusTV @milifetime');
const TODAS = [...FAM, ...l('@filmplusactionespanol @PelisParaTi @suspensochannel @lanochedepeliculas @FilmelierTVLT @SwenFilms @MoxiSpanish')];
// nada subido de tono, ni clips, ni lo que no está en español
const NP = /seduc|infiel|infidel|pecad|porno|er[oó]tic|amantes?\b|fantas[ií]as con|prostit|bailarinas|zayas|desnud|sexo|sexual|placer|tr[aá]iler|avance|sub[- ]?ita|subt[ií]tul|escena|clip\b|parte \d|episodio|cap[ií]tulo|temporada|\(T\d|telenovela|dance moms|full movie|\bthe\b.*\b(of|and|in)\b|christmas|maldici[oó]n del deseo|stripper|burdel|virgen|tentaci[oó]n|lujuria|caliente|escort|swinger/i;
const p = { libre: 1, min: 62, no: NP };
export const TEMAS3 = [
  // filósofos con canal propio
  ['tv-escohotado', 'Antonio Escohotado', 'Arte y pensamiento', 'Conferencias, entrevistas y charlas, en su cuenta oficial', ['@antonioescohotadoespinosa'], { min: 3 }],
  ['tv-gustavobueno', 'Fundación Gustavo Bueno', 'Arte y pensamiento', 'Teatro Crítico, lecciones y filosofía desde Oviedo', ['@fgbuenotv'], { min: 4 }],
  // dibujos y series
  ['tv-di-espias', 'Tres Espías, Martin Mystery y Johnny Test', DI, 'Misiones, monstruos y experimentos: capítulos enteros', l('@TresEspiasSinLimite @MartinMysteryOficial @WildBrainParquedeAdrenalina @WildBrainCasaEmbrujada'), { libre: 1, min: 18, re: /esp[ií]as|t\d+ ?ep ?\d|martin mystery|johnny test|sabrina/i, no: /navid|season 01|lego|mr\.? bean/i }],
  ['tv-di-hadas', 'Winx, LoliRock, Ever After High y Monster High', DI, 'Magia, música y amistad', l('@LoliRockOficial @newwinxclubspain @EverAfterHighLatinoamerica @MonsterHighLatinoamerica'), { libre: 1, min: 4, no: /navid|howliday|m[uú]sica video|\(clip|\bclip\b/i }],
  ['tv-di-barbie', 'Barbie: películas y series', DI, 'Películas, Barbie Dreamtopia y la casa de los sueños', l('@BarbieenCastellano @barbielatinoamericano'), { libre: 1, min: 8, no: /navid|cascanueces|armario|htm|diy/i, suelto: 1 }],
  ['tv-di-anime', 'Anime en español: Guerreras Mágicas, Beyblade y más', 'Anime', 'Capítulos de Crunchyroll, TMS y Beyblade, doblados', l('@CrunchyrollenEspañol @TMSAnimeLatino @spanishbeybladeofficial'), { libre: 1, min: 18, no: /sub ?(esp|t[ií]t)|subtitulad|en vivo/i }],
  ['tv-di-aventura', 'Hora de Aventura', 'Nick, Disney, Cartoon y Boomerang', 'Finn, Jake y la Tierra de Ooo', ['@HoradeAventuraLA'], { libre: 1, min: 4 }],
  ['tv-di-lego', 'LEGO: Ninjago, Jurassic World y más', DI, 'Ladrillos, dinosaurios y ninjas', l('@WildBrainCasaEmbrujada @WildBrainParquedeAdrenalina'), { libre: 1, min: 10, re: /lego/i }],
  ['tv-di-europa', 'Vicky, Naranjito, Teo, Sandra y Barbapapá', DI, 'Dibujos de España y Europa', l('@vickyelvikingo-espanol2645 @YestertoonsEspanol @Caricatoonz @BRBLatino @Barbapapa-CanalOficial @laabejamayaespanollatino'), { libre: 1, min: 4, no: /navid|en vivo|angus|compilation/i }],
  ['tv-di-mudos', 'Larva, Booba y Gummibär: puro humor', DI, 'Bichos, travesuras y un osito de goma', l('@LARVAenEspanol @BoobaEspanol @GummibärFriendsenEspañol'), { libre: 1, min: 5, no: /navid|santa/i }],
  ['tv-di-cuentos', 'Cuentos de hadas animados', INF, 'Princesas, lobos y castillos contados en español', l('@SpanishFairyTales @FairyTalesSpanish @T-SeriesKidsHut-CuentosenEspañ @adisebabacuentosinfantiles1292'), { libre: 1, min: 5, no: /navid|horror|terror/i }],
  ['tv-di-rescate', 'Sam el Bombero, Thomas, Bob y Robocar Poli', INF, 'Rescates, trenes y construcciones', l('@SamelBomberoLatino @ThomasFriendsLatinoamérica @BobelConstructorenEspañol @robocarpoli_es'), { libre: 1, min: 5, no: /navid|italiano|english|deutsch/i }],
  ['tv-di-motor', 'Octonautas, Chuggington, Ricky Zoom y Numberblocks', INF, 'Mar, trenes, motos y números', l('@OctonautasEspañol @chuggingtonenespanol4905 @RickyZoomEspanol @numberblocks_es'), { libre: 1, min: 5, no: /navid/i }],
  ['tv-di-jelly', 'Jelly Jamm, Cleo y Cuquín, Pocoyó y Caillou', INF, 'Episodios largos para los más chicos', l('@jellyjammlatino @cleoycuquin @pocoyolatam @CaillouEspanolCastellano'), { libre: 1, min: 6, no: /navid/i }],
  ['tv-di-sheriff', 'Sheriff Labrador, Academia Unicornio y Pororo', INF, 'Detectives, unicornios y pingüinos', l('@SheriffLabradorES @AcademiaUnicornioEspanol @pororospanish'), { libre: 1, min: 6, no: /navid/i }],
  ['tv-degrassi', 'Degrassi: la nueva generación', 'Series y clásicos', 'La serie juvenil, capítulos enteros en español', ['@DegrassiEspañol'], { libre: 1, min: 18 }],
  // películas
  ['tv-pe-animadas', 'Películas animadas en español', CI, 'Largos de dibujos y animación para toda la familia', TODAS, { ...p, min: 55, re: /animaci[oó]n|animad[ao]|dibujos|leyendas de oz|cuento de hadas/i, no: new RegExp(NP.source + '|terror|navid', 'i'), suelto: 1 }],
  ['tv-pe-clasicas', 'Cine clásico: las de antes', CI, 'Hollywood, México y Europa, de los 30 a los 60', l('@ArtflixPelículasClásicas @cineclasico @GrjngoPelículaDelOeste'), { ...p, min: 55, no: new RegExp(NP.source + '|canto c|documental|vende su cuerpo|navid|nochebuena|concierto', 'i') }],
  ['tv-pe-nuevas', 'Películas nuevas: de 2020 para acá', CI, 'Lo más reciente de cada distribuidora', TODAS, { ...p, re: /\b202[0-6]\b/, no: new RegExp(NP.source + '|navid', 'i') }],
  ['tv-pe-accion', 'Acción total: doble función', CI, 'Persecuciones, peleas y rescates', l('@CineDeAccionTotal @filmplusactionespanol @lanochedepeliculas @NetMovies-PelículasEnEspañol @MovieCentralEspanol @PelisParaTi'), { ...p, re: /acci[oó]n|mercenari|agente|hitman|venganza|polic[ií]a|francotirador|guerrer|fbi|cia\b|ataque|rescate|asesin/i, no: new RegExp(NP.source + '|navid', 'i') }],
  ['tv-pe-suspenso', 'Suspenso: noches de misterio', CI, 'Secretos, desapariciones y vecinos raros', l('@suspensochannel @lanochedepeliculas @milifetime @centraldepeliculas @PelisParaTi @FilmPlusEspañol @BigtimePeliculasGratis'), { ...p, re: /suspens|misteri|secret|thriller|caso real|desapar|vigila|peligr|oscur/i, no: new RegExp(NP.source + '|navid', 'i') }],
  ['tv-pe-tarde', 'Cine de la tarde', CI, 'Romance, familia, caballos y segundas oportunidades', FAM, { ...p, no: new RegExp(NP.source + '|navid|terror|suspens|thriller|acci[oó]n|asesin|zombi|sangr|matar|muerte|mortal|fatal|guerra|enemigo|crimen|corrup|polic|narco|borrar|secuestr', 'i') }],
];
// Navidad: [clave, nombre, cuentas, {min, max, re}]
const NV = /navid|nochebuena|pap[aá] noel|santa claus|\bsanta\b|reyes magos|villancic|cascanueces|grinch|elfo/i;
export const NAVIDAD2 = [
  ['fiesta-navidad-mas', 'Más películas de Navidad: amor y familia', [...TODAS, ...l('@RomanceChannel @CinepolisChannelLatam @Films4You @GrjngoPelículaDelOeste @BarbieenCastellano @barbielatinoamericano')], { min: 60, re: NV, no: /tr[aá]iler|terror|asesin|sangr|full movie|christmas eve/i }],
  ['fiesta-navidad-chicos', 'Navidad para los más chicos', l('@SheriffLabradorES @CaillouEspanolCastellano @pocoyolatam @cleoycuquin @KidsFirstEspanolLatino @jellyjammlatino @AcademiaUnicornioEspanol @pororospanish @robocarpoli_es @OctonautasEspañol @chuggingtonenespanol4905 @RickyZoomEspanol @numberblocks_es @SamelBomberoLatino @ThomasFriendsLatinoamérica @BobelConstructorenEspañol @BoobaEspanol @LARVAenEspanol @BebesLloronesEspanol @GummibärFriendsenEspañol @Gigantosaurus @WildBrainNinos @JunyTonyES'), { min: 4, re: NV, no: /juguetes|unboxing/i, kids: true }],
  ['fiesta-navidad-cuentos', 'Cuentos de Navidad animados', l('@SpanishFairyTales @FairyTalesSpanish @T-SeriesKidsHut-CuentosenEspañ @adisebabacuentosinfantiles1292 @JunyTonyES @Superlibrola'), { min: 4, re: NV, no: /pop[oó]/i, kids: true }],
  ['fiesta-navidad-conciertos', 'Conciertos de Navidad', l('@tvunam @CanalOnceIPN'), { min: 25, re: /navid|navideñ|cascanueces/i, no: /receta|cocina/i }],
];
