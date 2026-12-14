// Canales por década (películas, series y dibujos) y por marca (Nick, Disney, Cartoon Network, Boomerang).
// Lo usa scripts/tv-unir.mjs al final: recibe todos los canales ya armados y devuelve la lista reordenada.
import fs from 'node:fs';
const D = 'scripts/canales/cat/';
const nrm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g, '');
const lee = (f) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return null; } };
const cat = (h) => { const d = lee(`${D}${nrm(h)}.json`); return d?.items ? [...new Map([...d.items, ...Object.values(d.q || {}).flat()].map((v) => [v[0], v])).values()] : []; };

// ---- idioma: acá se mira en español -------------------------------------------------------------
const ESP = /[ñ¿¡áéíóú]|\b(el|la|los|las|del|de|un|una|con|por|para|que|y|en|mi|tu|su|al|se|es|como|más|cap[ií]tulo|episodio|temporada|español|castellano|latino|pel[ií]cula|completa?|parte|navidad|navideñ[oa]s?)\b/i;
const ING = /\b(the|of|and|with|you|your|my|is|are|to|how|what|why|we|this|full episodes?|full movie|from|for|behind|best|und|der|das|mit|les|avec|christmas|halloween)\b/i;
const cuantas = (t, r) => (t.match(r) || []).length;
const PORT = /ç[aã]o|ç[oõ]es|\b(não|você|remédio|uma)\b/i; // los videos en portugués tampoco
const enIngles = (t) => /\b(ita|eng|vo) sub\b|(pel[ií]cula|completa|hd|con|y) .{0,12}subt[ií]tul(os|ada) (en|al)? ?espa|\bvose\b|^il marchese/i.test(t) || (PORT.test(t) && !/español|latino|doblad/i.test(t)) || cuantas(t, /\b(the|of|and|with|from|its|you|your|my|is|are|how|what|why|for|we|this)\b/gi) > 1 + cuantas(t, /[ñ¿¡áéíóú]|\b(el|los|las|del|de|un|una|con|por|para|que|y|en|mi|tu|su|al|es|como)\b/gi) || /\b(in english|full episodes?|english (dub|version))\b/i.test(t) && !/español|latino|castellano/i.test(t) || (!ESP.test(t) && ING.test(t));
// van al fondo de la guía, aparte: hay que leer subtítulos
const SUBT = /^(tv-tallerfriki|tv-guiasviaje|tv-looneyantes|toon-30s|vivo-metvtoons|fiesta-navidad-clasica|fiesta-halloween)$/;
// cuentas que hablan en inglés aunque YouTube muestre el título traducido. Varias tienen doblaje, pero dentro de una app
// YouTube pone siempre el audio original y no deja elegir la pista: en los canales en español no van
const CREADORES_SUB = ['@MrBeast', '@MarkRoberES', '@YesTheory', '@Niko', '@drewbinsky', '@SecretGalaxyTV', '@DoctorMike'];
const HABLAN_INGLES = [...CREADORES_SUB, '@filmixmovies', '@CultCinemaClassics', '@Babel-Movies', '@Films4You', '@MovieCentral', '@futcrunch', '@Quackity', '@LEGO', '@TheLEGOGroup', '@ReedTimmerWx', '@PecosHank', '@FreddyMcKinney', '@RyanHallYall', '@VisitJapan', '@Australia', '@Expedia', '@touropia', '@PJMasksOfficial', '@MrMagoo.Official', '@SuperWings_EN', '@Ozzyfox-musicforkids', '@NickRewind', '@spain', '@colombiatravel', '@visitperu'];
// el año que no sale bien solo: 0 = no se sabe
const AÑO_FIJO = { 'W-ELKtLB6eA': 2020, lrGDxSPu_RA: 0, hJk8BtoYh2I: 0, 'X3E756MPs58': 0, ZEI5MCIVW3M: 0, iJkwvsun4FA: 0, xcfdl2j8fPo: 0, U2ft8BHmw2k: 0 };
const INGLES_FUERA = new Set(['fiesta-navidad-alf']);

// ---- series y dibujos: de qué década es cada uno ------------------------------------------------
// [nombre, D dibujos | S serie, década del estreno, marca, dónde buscar (cuentas oficiales o canales ya armados), título, lo que no]
const WB = ['@GenWBLatino', '@WBKidsLatino', '@WBKidsEspaña', '@CartoonLA', '@DCKidsLatino', 'tv-looney', 'tv-tomyjerry', 'tv-scooby', 'yt-clasicos', 'yt-hanna', 'yt-tarde'];
const NK = ['@NickEnEspañol', '@bobesponjaespanol', '@teennick', 'yt-tarde', 'tv-tortugas', 'tv-nickseries'], DS = ['@DisneyChannelLA', '@DisneyChannelES', '@DisneyXDLA', '@disneyjrla', '@DisneyReplayOficial', 'tv-disneyseries'];
const CN = ['@CartoonLA', '@cartoonnetworkes', '@Ben10LA', '@LasChicasSuperpoderosasLA', '@WBKidsLatino', 'yt-tarde'], RT = ['@RTVEArchivo', '@RTVESeries_', 'tv-rtveseries'], TF = ['@Telefe', '@NovelasTelefe', 'tv-telefeseries'], TR = ['@eltrece', 'tv-eltreceseries'];
const CAP = /cap[ií]tulo|\bcap\b|episodio|\d+x\d+|t\d+\s*[·e/-]/i;
export const OBRAS = [
  ['Tom y Jerry', 'D', 1940, 'boom', WB, /tom (y|&|and) jerry/i, /fren[eé]s[ií] oto|locura oto|vacaciones de verano|detectives|garrapatas|gokko|hora de tom|tom and jerry show|navi|snowman|tik ?tok|aprend|adivina|juegos? para|br[uú]jula/i],
  ['El show de Tom y Jerry', 'D', 2010, 'boom', WB, /tom y jerry.*(detectives|garrapatas)|(fren[eé]s[ií] oto|locura oto|vacaciones de verano).*tom y jerry/i, /gokko/i],
  ['Looney Tunes', 'D', 1940, 'boom', WB, /looney.*cl[aá]sic|cl[aá]sic.*looney|looney.*@genwb/i, /loonatics|pel[ií]cula|temporada 20|gokko|superestrella|builders|new looney|looney tunes cartoons|looney tunes show|baby looney|navi/i],
  ['El show de los Looney Tunes', 'D', 2010, 'boom', WB, /looney tunes|bugs bunny|pato lucas|porky|silvestre|correcaminos/i, /@genwb|cl[aá]sic|gokko|superestrella|builders|looney tunes cartoons|baby looney|beb[eé]|navi/i],
  ['El Pájaro Loco', 'D', 1940, 'boom', ['tv-pajaroloco', 'yt-garfield', '@ElPajaroLoco'], /cl[aá]sic/i, /pel[ií]cula|navid/i],
  ['El nuevo show del Pájaro Loco', 'D', 1990, '', ['tv-pajaroloco', '@ElPajaroLoco'], /pájaro loco|woody|chilly willy/i, /cl[aá]sic|pel[ií]cula|navid|marat[oó]n|\b7 episodios|tr[aá]iler/i],
  ['Popeye', 'D', 1960, '', ['@popeyeyamigos-espanol1854', 'tv-popeye', 'ytc-popeye'], /popeye/i, /nuevo popeye/i],
  ['El nuevo show de Popeye', 'D', 1970, '', ['@popeyeyamigos-espanol1854', 'tv-popeye'], /nuevo popeye/i, /navid/i],
  ['Los Picapiedra', 'D', 1960, 'boom', WB, /picapiedra|pedro y vilma|vilma y betty/i],
  ['Los Supersónicos', 'D', 1960, 'boom', WB, /supers[oó]nicos|jetsons/i],
  ['Don Gato, Yogui y Jonny Quest', 'D', 1960, 'boom', WB, /don gato|oso yogui|jonny quest|autos locos|magilla|pepe p[oó]tamo/i],
  ['La Pantera Rosa', 'D', 1960, '', ['@panterarosalatino5899', 'tv-panterarosa'], /pantera rosa.*(cap[ií]tulo|latino)/i, /documental|navid/i],
  ['El Inspector', 'D', 1960, '', ['@panterarosalatino5899'], /el inspector.*cap/i],
  ['Scooby-Doo', 'D', 1960, 'boom', WB, /scooby.*d[oó]nde est[aá]s|scooby.*cl[aá]sic/i],
  ['Heidi en 3D', 'D', 2010, '', ['tv-heidi', 'tv-marcoheidi', 'yt-80s', '@HeidiEspanol', '@Studio100KidsEspanol'], /heidi/i, /navid/i],
  ['Marco', 'D', 1970, '', ['tv-marcoheidi', '@MarcoOficialES'], /\bmarco\b|sindbad|simbad|tejas verdes|bosque de tallac/i],
  ['Vicky el Vikingo', 'D', 1970, '', ['tv-vicky', 'tv-marcoheidi'], /vicky|pinocho/i],
  ['Érase una vez… el hombre', 'D', 1970, '', ['tv-erase', 'tv-dibujosclasicos'], /[ée]rase una vez.*hombre/i],
  ['Érase una vez… la vida y el espacio', 'D', 1980, '', ['tv-erase', 'tv-dibujosclasicos'], /[ée]rase una vez.*(vida|espacio)/i],
  ['Érase una vez… los inventores', 'D', 1990, '', ['tv-erase', 'tv-dibujosclasicos'], /[ée]rase una vez.*(inventor|explorador|am[eé]rica)/i],
  ['Los Pitufos', 'D', 1980, 'boom', ['tv-pitufos', 'yt-80s'], /./, /3d|nueva serie|leaf|español castellano|pitufirobot|colore|dibuja/i],
  ['David el Gnomo, Willy Fog y D’Artacán', 'D', 1980, '', ['tv-yestertoons', 'yt-80s'], /gnomo|willy fog|artac[aá]n|mosqueperros/i, /willy fog 2/i],
  ['He-Man y She-Ra', 'D', 1980, '', ['tv-heman', '@he-manenespanol4757', 'tv-animadas'], /he-?\s?man|she-?ra/i, /2021|2002/],
  ['Super Campeones', 'D', 1980, '', ['tv-supercampeones'], /./],
  ['Super Mario', 'D', 1980, '', ['tv-mario'], /./],
  ['Lucky Luke', 'D', 1980, '', ['tv-luckyluke', 'yt-tarde'], /lucky luke/i, /navidad|nuevas aventuras|rantanplan/i],
  ['Las Tortugas Ninja de 1987', 'D', 1980, '', ['tv-tortugas', '@tmnt', '@NickEnEspañol'], /1987/],
  ['Sonic', 'D', 1990, '', ['tv-sonic', 'ytc-popeye', '@SonicelErizoCastellano'], /sonic|robotnik|tails/i, /boom|prime/i],
  ['Batman y Superman, las series animadas', 'D', 1990, '', ['@DCKidsLatino', 'tv-dckids', '@WBKidsLatino'], /(batman|superman).*(la serie animada|temporadas? 1-5)|caricaturasbatman|batman del futuro/i],
  ['Animaniacs y Pinky y Cerebro', 'D', 1990, 'boom', WB, /animaniacs|pinky y cerebro|tiny toon|\btaz\b/i, /looniversity|plucky y buster/i],
  ['La Pequeña Lulú', 'D', 1990, '', ['@LaPequenaLuluWildBrain'], /./],
  ['Caillou y Franklin', 'D', 1990, '', ['ytc-topo', '@CaillouEspanol', '@TreehouseDirectLatAm'], /caillou|franklin/i],
  ['Pokémon', 'D', 1990, '', ['ytc-pokemon'], /pok[eé]mon.*(johto|liga a[ñn]il|kanto|naranja)|(johto|liga a[ñn]il|kanto|naranja).*pok[eé]mon/i, /m[uú]sica/i],
  ['Nicktoons de los 90', 'D', 1990, 'nick', NK, /rugrats|hey,? arnold|cat ?dog|thornberrys|rocko|castores|aventuras en pañales|rocket power/i, /2020|2021|demasiadas ang/i],
  ['Bob Esponja', 'D', 1990, 'nick', NK, /bob esponja/i, /kamp koral|tr[aá]iler|patricio estrella show/i],
  ['Las Chicas Superpoderosas', 'D', 2010, 'cn', CN, /superpoderosas/i],
  ['Dexter, Johnny Bravo, Coraje y más', 'D', 1990, 'cn', CN, /laboratorio de dexter|johnny bravo|vaca y (el )?poll(ito|o)|coraje.*(perro|cobarde)|agallas, el perro|ed,? edd/i],
  ['Recreo y otros clásicos de Disney', 'D', 1990, 'disney', DS, /recreo|doug|timon y pumba|aladd[ií]n.*serie|hércules.*serie/i],
  ['Oggy y las Cucarachas', 'D', 1990, '', ['yt-sin-palabras', '@OggyandhisFriends'], /oggy/i, /zig|next gen|nueva generaci/i],
  ['Jóvenes Titanes y Liga de la Justicia', 'D', 2000, 'cn', ['@DCKidsLatino', 'tv-dckids', '@CartoonLA'], /j[oó]venes titanes|liga de la justicia|static/i, /titans go|\bgo!|navid/i],
  ['Nicktoons de los 2000', 'D', 2000, 'nick', NK, /jimmy neutr[oó]n|danny phantom|padrinos m[aá]gicos|avatar|invasor zim|chalkzone|robot adolescente|el tigre|ping[uü]inos de madagascar|el tak/i, /korra|fairly oddparents.*(nueva|new wish)|nuevo deseo/i],
  ['Ben 10', 'D', 2010, 'cn', CN, /ben 10/i],
  ['Billy y Mandy, KND, Mansión Foster', 'D', 2000, 'cn', CN, /billy y mandy|\bknd\b|chicos del barrio|mansi[oó]n foster|lazlo|samurai jack|gimnasio es un zoo|flapjack|chowder/i],
  ['Phineas y Ferb, Kim Possible y más', 'D', 2000, 'disney', DS, /phineas|kim possible|jake long|lilo y stitch|los proud|manny a la obra|mickey mouse/i],
  ['Winx Club', 'D', 2000, 'nick', ['@WinxClubES'], /temporada [1-4]\b/i],
  ['Beyblade', 'D', 2000, '', ['@beyblade-official'], /es-la|español/i, /burst|beyblade x\b/i],
  ['Backyardigans y Max y Ruby', 'D', 2000, 'nick', ['@TreehouseDirectLatAm', ...NK], /backyardigans|max y ruby|dora la exploradora|go,? diego/i],
  ['Pucca', 'D', 2000, '', ['@PuccaLATAM'], /español/i],
  ['¿Qué hay de nuevo, Scooby-Doo?', 'D', 2000, 'boom', WB, /qu[eé] hay de nuevo,? scooby/i],
  ['El Show de Garfield', 'D', 2000, 'boom', ['tv-garfield', 'yt-garfield'], /garfield/i, /navidad/i],
  ['Jorge el Curioso', 'D', 2000, '', ['@JorgeElCuriosoEnEspanol', 'tv-animadas'], /jorge/i],
  ['Pocoyó y Peppa', 'D', 2000, '', ['tv-pocoyo', 'tv-peppa'], /./, /en vivo/i],
  ['Hora de Aventura, Un Show Más y Gumball', 'D', 2010, 'cn', CN, /hora de aventura|un show m[aá]s|gumball|steven universe|clarence|escandalosos|t[ií]o grandpa/i],
  ['Teen Titans Go!', 'D', 2010, 'cn', ['@DCKidsLatino', '@CartoonLA', 'tv-dckids'], /titans go/i, /navid/i],
  ['Gravity Falls, Star y PatoAventuras', 'D', 2010, 'disney', DS, /gravity falls|star contra|star vs|patoaventuras|star wars rebels|jake y los piratas|princesita sof[ií]a|doctora juguetes|amphibia|casa b[uú]ho/i],
  ['The Loud House, Korra y Tortugas 2012', 'D', 2010, 'nick', NK, /loud house|korra|2012|kung fu panda/i],
  ['Ladybug', 'D', 2010, '', ['tv-animadas', '@Miraculous_Spanish'], /miraculous|ladybug/i, /chibi|music video/i],
  ['My Little Pony: la magia de la amistad', 'D', 2010, '', ['tv-littlepony'], /./, /nueva generaci/i],
  ['Transformers Prime', 'D', 2010, '', ['tv-transformers', 'ytc-popeye', '@TransformersEspanolOficial'], /transformers prime|jack y raf|arcee/i, /optimus prime vs|cyberworld|earthspark/i],
  ['Zig y Sharko', 'D', 2010, '', ['@ZigandSharko', '@OggyandhisFriends'], /zig/i],
  ['Bluey y Masha y el Oso', 'D', 2010, '', ['tv-bluey', 'yt-tarde'], /bluey|masha/i, /en vivo/i],
  ['Scooby-Doo! Misterios S.A.', 'D', 2010, 'boom', WB, /misterios s\.?a|mystery incorporated/i],
  ['Rugrats nuevos y Patricio', 'D', 2020, 'nick', NK, /rugrats.*202\d|patricio estrella show|star trek prodigy|monster high|nuevo deseo|historias mutantes|kamp koral|transformers: earthspark/i],
  ['Spidey y sus amigos', 'D', 2020, 'disney', DS, /spidey|iron man|superkitties|firebuds/i],
  ['Tom y Jerry Gokko', 'D', 2020, 'boom', WB, /gokko/i],
  ['Looney Tunes Cartoons', 'D', 2020, 'cn', [...WB], /looney tunes cartoons|bunny builders|batwheels|looniversity/i],
  ['Los Pitufos 3D', 'D', 2020, '', ['tv-pitufos', 'yt-80s'], /3d|nueva serie|leaf|español castellano|pitufirobot/i, /colore|navid/i],
  ['Transformers Cyberworld y EarthSpark', 'D', 2020, '', ['tv-transformers', 'ytc-popeye'], /cyberworld|earthspark/i],
  ['Pokémon Horizontes', 'D', 2020, '', ['ytc-pokemon'], /horizontes.*episodio|episodio.*horizontes/i],
  // cuentas oficiales en español sumadas en diciembre de 2026
  ['Barbapapá', 'D', 1970, '', ['@Barbapapa-CanalOficial', '@BarbapapaLatino'], /barbapap/i, /navid/i],
  ['Banner y Flappy, La abeja Maya y más', 'D', 1970, '', ['@Studio100KidsEspanol'], /banner|flappy|maya|sindbad|simbad/i, /3d|cgi|navid|wissper|flipper/i],
  ['Ruy, los Gnomos y D’Artacán', 'D', 1980, '', ['@BRBLatino'], /ruy|gnomo|willy fog|artac/i, /willy fog 2|navid/i],
  ['Maratones de David el Gnomo y Willy Fog', 'D', 1980, '', ['@YestertoonsEspanol'], /gnomo|artac|willy fog|ruy/i, /willy fog 2|s[aá]bados de monitos|navid/i],
  ['Fútbol en acción con Naranjito', 'D', 1980, '', ['@YestertoonsEspanol', '@BRBLatino'], /naranjito|f[uú]tbol en acci[oó]n/i],
  ['Sandokán, Willy Fog 2 y Mortadelo', 'D', 1990, '', ['@YestertoonsEspanol', '@BRBLatino', 'tv-yestertoons'], /sandok|willy fog 2|mortadelo|banda de mozart|\bteo\b/i, /navid/i],
  ['Zipi y Zape', 'D', 2000, '', ['@BRBLatino', '@YestertoonsEspanol'], /zipi/i, /navid/i],
  ['Mr. Magoo', 'D', 2010, '', ['@MrMagoo.Official'], /magoo/i, /navid|pers[eé]cution/i],
  ['Ositos Cariñositos', 'D', 2010, '', ['@OsitosCariñositos'], /./, /navid|canci/i],
  ['Los Diminutos', 'D', 1980, '', ['@seldiminutos'], /diminutos/i],
  ['Babar', 'D', 1980, '', ['@selbabar'], /babar/i, /navid/i],
  ['Ben y Holly', 'D', 2010, '', ['@BenYHollyEspanolLatino'], /./, /navid|noel|santa/i],
  ['Kiff y Los Green en la gran ciudad', 'D', 2020, 'disney', ['@disneychannelES'], /kiff|los green/i, /navid/i],
  ['Dr. House', 'S', 2000, '', ['@Dr.HouseDiagnósticoMédico'], /./],
  ['Nils Holgersson', 'D', 1980, '', ['@elmaravillosoviajedenilsho7808'], /nils/i],
  ['Rosita Fresita clásica', 'D', 1980, '', ['@RositaFresitaWildBrain'], /cl[aá]sic|198\d|retro/i, /navid/i],
  ['Madeline', 'D', 1990, '', ['@MadelineEspañol-WildBrain'], /madeline/i, /navid/i],
  ['El autobús mágico', 'D', 1990, '', ['@ElAutobusMagicoenEspanol'], /./, /navid|vuelve a despegar/i],
  ['Babar, los Osos Berenstain y más', 'D', 1990, '', ['@TreehouseDirectLatAm'], /babar|berenstain|franklin|osito/i, /navid/i],
  ['Tres Espías sin Límite', 'D', 2000, '', ['@TresEspiasSinLimite'], /t\d+ ?ep|episodio|completo/i, /navid/i],
  ['Martin Mystery', 'D', 2000, '', ['@MartinMysteryOficial'], /español|latino|marat[oó]n/i, /navid/i],
  ['Bob el Constructor', 'D', 2010, '', ['@BobelConstructorenEspañol'], /español/i, /navid/i],
  ['Geronimo Stilton', 'D', 2000, '', ['@geronimostilton_official'], /español/i, /navid/i],
  ['Johnny Test y Sabrina', 'D', 2000, '', ['@WildBrainParquedeAdrenalina', '@WildBrainCasaEmbrujada'], /johnny test|sabrina/i, /navid/i],
  ['Lola y Virginia y Sandra', 'D', 2000, '', ['@Caricatoonz'], /lola y virginia|sandra/i, /navid/i],
  ['Thomas y sus amigos', 'D', 2010, '', ['@ThomasFriendsLatinoamérica'], /thomas/i, /all engines|bubbly|gran construcci[oó]n|navid|#\d* ?clip/i],
  ['Beyblade Metal', 'D', 2000, '', ['@spanishbeybladeofficial'], /metal (fusion|masters|fury)/i],
  ['Los Lunnis y Clan', 'D', 2000, '', ['@Clan_tve_oficial'], /lunnis|pocoy[oó]|berni|bernard/i, /navid|en vivo/i],
  ['Bernard', 'D', 2000, '', ['@BrbplayBernardbear'], /bernard/i, /navid/i],
  ['Monster High y Ever After High', 'D', 2010, '', ['@MonsterHighLatinoamérica', '@EverAfterHighLatinoamerica'], /monster high|ever after/i, /navid|howliday/i],
  ['Robocar Poli', 'D', 2010, '', ['@robocarpoli_es'], /./, /navid|canci/i],
  ['Los Octonautas', 'D', 2010, '', ['@OctonautasEspañol'], /octonaut/i, /navid/i],
  ['Chuggington', 'D', 2010, '', ['@chuggingtonenespanol4905'], /chugg/i, /navid/i],
  ['LoliRock', 'D', 2010, '', ['@LoliRockOficial'], /lolirock/i, /navid/i],
  ['Regal Academy y World of Winx', 'D', 2010, '', ['@newwinxclubspain'], /regal|world of winx|castellano/i, /navid/i],
  ['Talking Tom y sus amigos', 'D', 2010, '', ['@TalkingFriendsES'], /talking|tom/i, /navid/i],
  ['Larva', 'D', 2010, '', ['@LARVAenEspanol'], /larva/i, /navid/i],
  ['Sam el Bombero', 'D', 2010, '', ['@SamelBomberoLatino'], /sam/i, /navid/i],
  ['La abeja Maya y Vicky en 3D', 'D', 2010, '', ['@laabejamayaespanollatino', '@vickyelvikingo-espanol2645'], /maya|vicky/i, /navid/i],
  ['Alvinnn!!! y las ardillas', 'D', 2010, '', ['@ALVINNNYLASARDILLAS'], /alvin/i, /navid/i],
  ['Simón y Masha', 'D', 2010, '', ['@SimonSuperConejo'], /sim[oó]n/i, /navid/i],
  ['Barbie', 'D', 2020, '', ['@barbielatinoamericano'], /barbie/i, /navid|cascanueces|diy|m[uú]sica|baile/i],
  ['Numberblocks', 'D', 2010, '', ['@numberblocks_es'], /./, /navid/i],
  ['Ricky Zoom', 'D', 2020, '', ['@RickyZoomEspanol'], /ricky/i, /navid/i],
  ['Monchhichi', 'D', 2020, '', ['@monchhichioficialespana9112'], /./, /navid/i],
  ['Bebés Llorones', 'D', 2020, '', ['@BebesLloronesEspanol'], /./, /navid/i],
  ['Gigantosaurus', 'D', 2020, '', ['@Gigantosaurus'], /[¡¿ñáéíóú]/i, /navid/i],
  ['Booba', 'D', 2020, '', ['@BoobaEspanol'], /booba/i, /navid/i],
  ['Hot Wheels', 'D', 2020, '', ['@HotWheelsEspañol'], /[¡¿ñáéíóú]/i, /navid|juguete/i],
  ['Pororo', 'D', 2010, '', ['@pororospanish'], /pororo/i, /navid|canci/i],
  ['Transformers: EarthSpark y Cyberworld', 'D', 2020, '', ['@TransformersEspanolOficial'], /episodio|s0\d/i, /prime|jack|arcee|navid|m[uú]sica/i],
  ['Los Octonautas y Rosita Fresita nueva', 'D', 2020, '', ['@RositaFresitaWildBrain', '@WildBrainNinos'], /rosita|strawberry/i, /navid|cl[aá]sic/i],
  // series con actores
  ['Los Tres Chiflados', 'S', 1950, '', ['ytc-chiflados'], /./, /watch party|subs!|en vivo/i],
  ['Historias para no dormir y Estudio 1', 'S', 1960, '', RT, /historias para no dormir|estudio 1\b/i],
  ['El Chavo y el Chapulín', 'S', 1970, '', ['tv-chavo', '@elchavodel8', '@Chespirito'], /chavo|chapul[ií]n/i, /animado|reacci|navid/i],
  ['Curro Jiménez', 'S', 1970, '', RT, /curro jim[eé]nez.*(cap|\dx)/i],
  ['Cañas y barro, La barraca', 'S', 1970, '', RT, /(cañas y barro|la barraca|los camioneros|el p[ií]caro).*cap/i],
  ['Verano azul, Anillos de oro y más', 'S', 1980, '', RT, /(verano azul|anillos de oro|gozos y las sombras|fortunata y jacinta|teresa de jes[uú]s|muerte de un poeta|brigada central|turno de oficio|segunda enseñanza|juanita la larga|pazos de ulloa|los jinetes del alba|la forja).*cap/i, /turno de oficio ii|mejores momentos/i],
  ['Grande Pá', 'S', 1990, '', TF, /grande pá/i], ['Atreverse', 'S', 1990, '', TF, /atreverse/i],
  ['Chiquititas y Verano del 98', 'S', 1990, '', [...TF, 'tv-chiquititas'], /(chiquititas|verano del 98|amigos son los amigos|benvenuto|brigada cola|jugate conmigo|mi cuñado)/i, /200[0-9]/],
  ['Poliladron, Gasoleros y Campeones', 'S', 1990, '', TR, /poliladron|gasoleros|campeones/i],
  ['Taller mecánico, Pepa y Pepe', 'S', 1990, '', RT, /(taller mec[aá]nico|pepa y pepe|turno de oficio ii|el quijote|celia).*cap/i],
  ['Mea Culpa', 'S', 1990, '', ['tv-meaculpa', '@Teleseries_TVN'], /mea culpa/i],
  ['¿Le temes a la oscuridad?', 'S', 1990, 'nick', ['tv-temesoscuridad'], /./],
  ['Xena', 'S', 1990, '', ['tv-xena', '@XenaLaPrincesaGuerrera'], /xena|episodio/i],
  ['Escalofríos', 'S', 1990, '', ['@DisneyReplayOficial'], /escalofr[ií]os.*episodio/i],
  ['Barney', 'N', 1990, '', ['ytc-topo'], /barney/i],
  ['Kenan y Kel', 'S', 1990, 'nick', NK, /kenan y kel|sabrina|clarissa/i],
  ['Casados con Hijos', 'S', 2000, '', ['tv-casadosar', '@CasadosConHijosArg'], /./],
  ['La Niñera, Hechizada y ¿Quién es el jefe?', 'S', 2000, '', ['tv-sitcomsar'], /./],
  ['Tumberos, Los Simuladores y más', 'S', 2000, '', TF, /tumberos|simuladores|mosca y smith|hermanos y detectives|resistir[eé]|botineras|chiquititas 200/i],
  ['Son Amores, Los Roldán y Padre Coraje', 'S', 2000, '', TR, /son amores|los rold[aá]n|padre coraje|sodero de mi vida|mujeres asesinas|099/i],
  ['Rebelde Way y Casi Ángeles', 'S', 2000, '', ['@rebeldeway', 'tv-casiangeles', ...TF], /rebelde way.*cap|cap.*rebelde way|casi [aá]ngeles|floricienta/i],
  ['Vecinos y La Familia P. Luche', 'S', 2000, '', ['tv-sitcoms'], /./],
  ['Ana y los siete, Cuéntame', 'S', 2000, '', RT, /(ana y los siete|cu[eé]ntame).*\d+x\d+/i],
  ['Series de Nick de los 2000', 'S', 2000, 'nick', NK, /icarly|drake y josh|zoey|ned|unfabulous/i, /2021|reboot/i],
  ['Series de Disney de los 2000', 'S', 2000, 'disney', DS, /hannah montana|zack y cody|hechiceros de waverly|lizzie|raven|vecinos green|buena suerte,? charlie|sunny|jonas/i],
  ['LazyTown', 'S', 2000, '', ['tv-animadas', '@LazyTownEspanol'], /lazy ?town/i, /navid/i],
  ['Series de Nick de los 2010', 'S', 2010, 'nick', NK, /thunderm[aá]n|henry danger|victorious|big time rush|sam (y|&) cat|game shakers|nicky,? ricky|bulldogs|school of rock|fuerza danger/i, /navid/i],
  ['Series de Disney de los 2010', 'S', 2010, 'disney', DS, /jessie|austin y ally|liv y maddie|violetta|soy luna|bizaardvark|agente k\.?c|k\.?c\.? agente|shake it up|a todo ritmo|acampados|la casa de raven/i],
  ['Ertugrul', 'S', 2010, '', ['tv-ertugrul'], /ertugrul/i],
  ['Farsantes y El Puntero', 'S', 2010, '', TR, /farsantes|el puntero|guapas/i],
  ['Viudas e Hijos y Un año para recordar', 'S', 2010, '', TF, /viudas e hijos|año para recordar|educando a nina|graduados/i],
  ['Power Rangers', 'S', 2010, '', ['tv-powerrangers'], /megaforce|beast morphers|ninja steel|dino (charge|fury)|energems|samurai/i],
  ['S.W.A.T.', 'S', 2010, '', ['tv-swat'], /s\.?w\.?a\.?t/i],
  ['La Esclava Blanca y Comando Élite', 'S', 2010, '', ['tv-rcn'], /esclava blanca|comando [eé]lite/i],
  ['Hechiceros más allá de Waverly Place', 'S', 2020, 'disney', DS, /m[aá]s all[aá] de waverly/i],
  ['Los Thundermans: Encubiertos', 'S', 2020, 'nick', NK, /encubiertos|undercover/i],
  ['Teleseries de los 2020', 'S', 2020, '', ['@Teleseries_TVN', 'tv-meaculpa'], /celeste|alma negra|noche menos pensada/i, /lanzamiento/i],
  ['Ecomoda y Betty', 'S', 2000, '', ['tv-rcn'], /ecomoda|betty/i],
];
const UNIR = [
  ['tv-medicos', 'Médicos que explican', []], ['tv-jugones', 'Videojuegos: historia, análisis y curiosidades', []],
  ['tv-peliaccion', 'Películas de acción', ['tv-rplay']], ['tv-peliterror', 'Películas de terror', ['terror-es']], ['tv-pelioeste', 'Películas del Oeste', ['western-es']], ['tv-cinemex', 'Cine mexicano', ['mexicano-es']], ['tv-pelicomedia', 'Películas de comedia', ['comedia-es']],
  ['tv-peliculas', 'Películas variadas: de todo un poco', ['tv-estrenospelis', 'tv-peliclasicas', 'cine-es']], ['tv-familiapelis', 'Películas para ver en familia', ['tv-pelichicos']],
  ['tv-rcn', 'Series colombianas: Ecomoda, Tu Voz Estéreo y más', ['tv-tuvozestereo']], ['tv-rosaguadalupe', 'La Rosa de Guadalupe y Como dice el dicho', ['tv-dicho']],
  ['tv-heidi', 'Heidi, Marco, Vicky y la abeja Maya', ['tv-marcoheidi', 'tv-vicky']], ['tv-panterarosa', 'La Pantera Rosa y Mr. Bean', ['yt-sin-palabras']],
  ['tv-goleshist', 'Goles y momentos que hicieron historia', ['tv-momentos']], ['tv-golazos', 'Golazos, jugadas y bloopers', ['tv-jugadas', 'tv-bloopers']], ['tv-partidos', 'Partidos completos y partidazos históricos', ['tv-historicos']],
  ['tv-retos', 'Retos, inventos y desafíos', ['tv-mrbeast', 'tv-yestheory']], ['tv-sketchs', 'Sketches: Enchufe TV, Backdoor y más', ['tv-humor']], ['tv-humorar', 'Humor argentino: Midachi, Les Luthiers y más', ['tv-humorar2']], ['tv-humorco', 'Humor de Colombia y Chile', ['tv-humorcl']],
  ['tv-gta6', 'GTA 6: historia, mapa y secretos', ['tv-gta6secretos']], ['tv-partidas', 'Partidas completas: Vegetta, iTownGamePlay y más', ['tv-gamers']],
  ['tv-podarte', 'Podcasts de arte, cine e historia', ['tv-podcine']], ['tv-filosofia', 'Filosofía', ['tv-podfilo']], ['tv-podterror', 'Podcasts de terror y misterio', ['tv-leyendas']], ['tv-podlat', 'Grandes entrevistas: The Wild Project y más', ['tv-wild']],
  ['tv-ovnis', 'Ovnis y enigmas: Iker Jiménez y más', ['tv-iker']], ['tv-resumo', 'Te lo resumo y películas contadas', ['tv-teloresumo']], ['tv-resenas', 'Reseñas y análisis de cine', ['tv-analisiscine', 'tv-zepfilms']],
  ['tv-talleres', 'Taller casero: restauraciones, inventos y arreglos', ['tv-talleresobra', 'tv-electricidad']], ['tv-gym', 'Entrenar en casa: rutinas, pilates y yoga', ['tv-bienestar']], ['tv-cocina', 'Cocina rioplatense: Locos X el Asado, Paulina y más', ['tv-cocinaar', 'tv-cocinatv']],
  ['tv-historia', 'Historia y mitología', ['tv-historia2']], ['tv-docs', 'Grandes documentales: DW, ARTE y RTVE', ['tv-docsmundo', 'tv-slice']], ['tv-discovery', 'Discovery, History y National Geographic', ['tv-natgeoes']], ['tv-naturaleza', 'Naturaleza y animales', ['naturaleza']], ['tv-ciencia', 'Ciencia e ideas para curiosos', ['tv-ted']],
  ['tv-viajesmundo', 'Viajes por el mundo', ['tv-mochileros', 'tv-turismo']], ['tv-tornados', 'Tornados, volcanes y la furia de la naturaleza', ['tv-furia']], ['tv-uycultura', 'Uruguay: historias, cultura y documentales', ['tv-uydoc']],
  ['tv-musicacristiana', 'Alabanza y música cristiana', ['yt-musica-alabanza']], ['tv-turcas', 'Novelas turcas', ['tv-doctormilagro']],
  ['fiesta-navidad-yt', 'Navidad en familia: dibujos de todas las épocas', ['fiesta-navidad-dibujos', 'fiesta-navidad-animada']], ['fiesta-navidad-risas', 'Navidad con risas, youtubers y viajes', ['fiesta-navidad-tv']], ['fiesta-halloween-yt', 'Halloween y Día de Muertos', ['fiesta-muertos']],
  ['sub-noir', 'Cine negro y Hitchcock · subtitulado', ['sub-hitchcock']], ['sub-terror-clasico', 'Terror y ciencia ficción de antes · subtitulado', ['sub-scifi-clasica']], ['sub-aventura-clasica', 'Aventuras, Oeste y guerra · subtitulado', ['sub-western-clasico', 'sub-guerra']], ['tv-comedia', 'Comedias y series clásicas · subtitulado', ['sub-comedia-clasica']], ['sub-d1940', 'Cine de ayer y del mundo · subtitulado', ['espanol', 'sub-musicales']],
];
// segunda pasada: los parecidos, en un solo canal más completo
const UNIR2 = [
  ['tv-peliguerra', 'Películas de guerra, desastres y aventuras', ['tv-pelidesastre']], ['tv-cineuy', 'Cine uruguayo y argentino', ['cine-ar']], ['tv-peliculas', 'Películas variadas: de todo un poco', ['tv-diamond']],
  ['tv-telefeseries', 'Series argentinas: Telefe y eltrece', ['tv-eltreceseries']], ['tv-swat', 'Series de acción: S.W.A.T., Xena y Power Rangers', ['tv-xena', 'tv-powerrangers']],
  ['tv-rtveseries', 'La tele de antes: RTVE y Archivo Prisma', ['tv-prisma']], ['tv-rosaguadalupe', 'Casos de la vida real: La Rosa de Guadalupe y más', ['tv-casocerrado', 'tv-meaculpa']], ['tv-chavo', 'El Chavo, Vecinos y La Familia P. Luche', ['tv-sitcoms']], ['tv-turcas', 'Novelas y series turcas', ['tv-ertugrul']],
  ['ytc-pokemon', 'Anime: Pokémon, Super Campeones y más', ['tv-supercampeones', 'tv-anime']], ['tv-ositos', 'Ositos Cariñositos y My Little Pony', ['tv-littlepony']], ['tv-sonic', 'Sonic y Super Mario', ['tv-mario']], ['tv-luckyluke', 'Lucky Luke, Condorito y Topo Gigio', ['tv-condorito', 'tv-topogigio']],
  ['tv-transformers', 'Transformers, He-Man y She-Ra', ['tv-heman']], ['tv-dckids', 'Batman, Jóvenes Titanes y Tortugas Ninja', ['tv-tortugas']], ['tv-tomyjerry', 'Tom y Jerry, Looney Tunes y Scooby-Doo', ['tv-looney', 'tv-scooby']], ['tv-popeye', 'Popeye y El Pájaro Loco', ['tv-pajaroloco']], ['tv-erase', 'Érase una vez, Willy Fog y D’Artacán', ['tv-yestertoons']],
  ['tv-ben10', 'Ben 10, Superpoderosas y Winx', ['tv-superpoderosas', 'tv-winx']], ['red-boom-antes', 'Boomerang: los dibujos', ['red-boom-2000']], ['red-nick-series', 'Nickelodeon: las series', ['tv-temesoscuridad']], ['red-disney-series', 'Disney: series y dibujos', ['red-disney-2000']],
  ['tv-bluey', 'Bluey, Peppa Pig y Pocoyó', ['tv-peppa', 'tv-pocoyo']], ['tv-jorgecurioso', 'Jorge el Curioso, Caillou, Barney y LazyTown', ['tv-barneycaillou', 'tv-lazytown']],
  ['tv-tyc', 'Fútbol argentino: TyC Sports, AZZ y más', ['tv-picado', 'tv-azz']], ['tv-espn', 'ESPN y DSports: los programas', ['tv-dsports']], ['tv-futespana', 'Fútbol de España: El Chiringuito, Marca y más', ['tv-chiringuito']], ['tv-futlatino', 'Fútbol de Sudamérica y México', ['tv-futmexico']], ['tv-lacobra', 'La Cobra y Davoo Xeneize', ['tv-davoo']], ['tv-retosfut', 'Retos de fútbol: DjMaRiiO, Post United y más', ['tv-postunited']],
  ['tv-river', 'River, Racing, Independiente y San Lorenzo', ['tv-grandesarg']], ['tv-goleshist', 'Historia del fútbol: goles, ídolos y momentos', ['tv-idolos', 'tv-histfut']], ['tv-partidos', 'Partidos completos y partidazos históricos', ['tv-partidosuy']],
  ['tv-resumenes', 'Resúmenes, Libertadores y Sudamericana', ['tv-liberta']], ['tv-motores', 'Fórmula 1, motos y automovilismo', ['tv-autos']], ['tv-boxeo', 'Boxeo, UFC y lucha libre', ['tv-mma', 'tv-lucha']], ['tv-tenis', 'Tenis y rugby', ['tv-rugby']], ['tv-uydeportes', 'Fútbol y deporte uruguayo', ['tv-uyfutbol']],
  ['tv-luzu', 'Luzu TV y OLGA', ['tv-olga']], ['tv-streaming', 'Vorterix, Blender, Gelatina, Bondi y más', ['tv-streaming2']], ['tv-ibai', 'Ibai, Rubius, AuronPlay e IlloJuan', ['tv-rubius', 'tv-auronplay', 'tv-illojuan', 'tv-streamesp']], ['tv-german', 'Germán, Fede Vigevani y más youtubers', ['tv-vigevani']],
  ['tv-podlat', 'Grandes entrevistas: The Wild Project y más', ['tv-podarg']], ['tv-jugones', 'Videojuegos: historia, análisis y charlas', ['tv-podjuegos']], ['tv-vogue', 'Moda: pasarelas, Vogue y charlas', ['tv-podmoda']], ['tv-literatura', 'Libros y literatura', ['tv-podlibros']], ['tv-podmente', 'Psicología y salud mental', ['tv-mente']], ['tv-economia', 'Economía y negocios', ['tv-podnegocios']], ['tv-ciencia', 'Ciencia e ideas para curiosos', ['tv-podciencia']],
  ['tv-sketchs', 'Sketches: Enchufe TV, Backdoor y humor mexicano', ['tv-humormx']], ['tv-standup', 'Stand up: Franco Escamilla y más', ['tv-franco']], ['tv-talentos', 'Got Talent, La Voz y MasterChef', ['tv-masterchef']],
  ['tv-historia', 'Historia, imperios y mitología', ['tv-antiguedad', 'tv-guerras']], ['tv-oficios', 'Grandes obras, trenes y máquinas', ['tv-construccion']], ['tv-docs', 'Grandes documentales: DW, ARTE, RTVE y VICE', ['tv-vice']], ['tv-remates', 'Remates, tesoros y restauraciones', ['tv-restaura']],
  ['tv-geopolitica', 'Geopolítica: Umpierrez, A Quemarropa y más', ['tv-quemarropa', 'tv-visualpolitik', 'tv-coronel', 'tv-jalife']], ['tv-politicaar', 'Política: Argentina y La Base', ['tv-labase']],
  ['tv-dross', 'Dross, Magnus Mefisto y Fusgo', ['tv-magnus', 'tv-fusgo']], ['tv-misterios', 'Misterios, ovnis y enigmas', ['tv-ovnis', 'tv-historias']], ['tv-relatos', 'Relatos de terror y paranormal', ['tv-puntomuerto', 'tv-podterror']],
  ['tv-trailers', 'Tráilers, estrenos y críticas', ['tv-criticas']], ['tv-resenas', 'Reseñas, análisis y curiosidades de cine', ['tv-curiocine']], ['tv-artes', 'Arte: pintura, museos y música', ['tv-arte']], ['tv-relax', 'Para relajarse: trenes, paisajes y música', ['tv-lofi', 'tv-tierra']],
  ['tv-predicas', 'Prédicas: Dante Gebel, Itiel Arroyo y más', ['tv-gebel', 'tv-predclasicas']], ['tv-autitos', 'Autitos, maquetas y trenes a escala', ['tv-maquetas']], ['tv-cartas', 'Cartas, juegos de mesa y rol', ['tv-juegosmesa']], ['tv-figuras', 'Juguetes de antes y figuras de acción', ['tv-juguetes']],
  ['tv-exploracion', 'Exploración de lugares al límite', ['tv-calle']], ['tv-supervivencia', 'Supervivencia: 48 horas y más en la naturaleza', []], ['tv-viajesmundo', 'Viajes por el mundo', ['tv-luisito', 'tv-inmenso']], ['tv-cocina', 'Cocina: Locos X el Asado, Paulina y más', ['tv-cocinamx']], ['tv-medicos', 'Médicos que explican y clases de medicina', ['tv-medicina']],
  ['fiesta-navidad-yt', 'Navidad en familia: dibujos y series', ['fiesta-navidad-series']],
];
const DEC = { 1940: 'los 40 y 50', 1950: 'los 50 y 60', 1960: 'los 60', 1970: 'los 70', 1980: 'los 80', 1990: 'los 90', 2000: 'los 2000', 2010: 'los 2010', 2020: 'los 2020' };
const BASURA = /#shorts?\b|tr[aá]iler|teaser|en vivo|\blive\b|🔴|rueda de prensa|reacci[oó]n|\bclip oficial\b|momentos? m[aá]s (triste|tenso)|podcast|unboxing|gameplay|minecraft|roblox|porno/i;

// ---- películas: el año de cada una ---------------------------------------------------------------
const fichas = () => { const m = new Map(), f = D + '_fichas.jsonl'; if (fs.existsSync(f)) for (const x of fs.readFileSync(f, 'utf8').split('\n')) if (x) { try { const j = JSON.parse(x); m.set(j.i, j); } catch {} } return m; };
const AÑO = /\b(19[2-9]\d|20[0-2]\d)\b/;
/** año real de la película: el del título, el de la descripción o el del catálogo propio */
export function añoDe(id, t, F, EXTRA) {
  const m = t.match(new RegExp(`[(|·,]\\s*(?:[^()|]{0,40}\\s)?${AÑO.source}\\s*[)|·,]?`)) || t.match(/\b(19[2-9]\d)\b/); if (m) return +m[1];
  const f = F.get(id); if (f?.d) { const x = f.d.match(/(?:a[ñn]o|estreno|producci[oó]n|year|lanzamiento)[^\n]{0,40}?\b(19[2-9]\d|20[0-2]\d)\b/i) || f.d.slice(0, 900).match(/\(([^()\n]{0,50}\s)?(19[2-9]\d|20[0-2]\d)\)/) || f.d.slice(0, 900).match(/(?:^|\n)[^\w\n]{0,6}(19[2-9]\d|20[0-2]\d)\s*[|·/-]/); if (x) return +(x[2] || x[1]); }
  return EXTRA?.[id] || null;
}

export function decadas(lista, rep = [], fuentes = {}) {
  const por = new Map(lista.map((c) => [c.key, c])); const de = (o) => (o.startsWith('@') ? cat(o) : (por.get(o)?.items || []).map((i) => (Array.isArray(i) ? i : [i.yt, i.title, i.dur])).filter((i) => i[0]));
  const memo = new Map(), trae = (o) => memo.get(o) || (memo.set(o, de(o)), memo.get(o));
  const mal = new Set(Object.keys(lee('scripts/canales/cat/_no.json') || {})); for (const h of HABLAN_INGLES) { const l = cat(h); rep.push(`  en inglés ${h}: ${l.length}`); l.forEach((v) => mal.add(v[0])); } const F = fichas(), EXTRA = lee('scripts/canales/anios.json') || {};
  const obra = OBRAS.map(([n, tipo, dec, red, donde, re, no]) => { const s = new Set(); return { n, tipo, dec, red, v: donde.flatMap(trae).filter((v) => v[2] >= 150 && v[2] <= 6 * 3600 && re.test(v[1]) && !no?.test(v[1]) && !BASURA.test(v[1]) && !mal.has(v[0]) && !(F.get(v[0])?.asr === 'en' && !F.get(v[0]).au?.some((a) => /^es/.test(a))) && (n === 'La Pantera Rosa' || !enIngles(v[1])) && !s.has(v[0]) && s.add(v[0])) }; });
  // los capítulos enteros antes que los pedacitos
  for (const o of obra) { const largo = o.v.filter((v) => v[2] >= 600 || /episodio completo|cap[ií]tulo/i.test(v[1])); if (largo.length >= 6) o.v = largo; }
  // los de la década y los de la marca (Nick, Disney…) se reparten los episodios: no dan lo mismo
  for (const o of obra) { const parte = o.red && o.v.length >= 24; o.vd = parte ? o.v.filter((_, i) => i % 2 === 0) : o.v; o.vr = parte ? o.v.filter((_, i) => i % 2) : o.v; }
  // una de cada una, sin que la más larga tape a las demás
  const mezcla = (os, tope = 300, per = 45, de = 'vd') => { const ls = os.map((o) => o[de].slice(0, per)), out = [], s = new Set(); for (let i = 0; out.length < tope && ls.some((x) => x[i]); i++) for (const x of ls) if (x[i] && !s.has(x[i][0])) { s.add(x[i][0]); out.push(x[i]); } return out; };
  const llena = (os) => { const a = mezcla(os); return a.length < 200 ? mezcla(os, 300, 130) : a; };
  const nuevos = []; const add = (key, name, cat, v, desc, min = 8) => { const h = v.reduce((a, x) => a + x[2], 0) / 3600; rep.push(`${v.length >= min && h >= 3 ? '✓' : '✗'} ${name}: ${v.length} v, ${h.toFixed(0)} h · ${desc}`); if (v.length >= min && h >= 3) nuevos.push({ key, name, es: 'audio', kids: false, ads: true, cat, desc, items: v.map(([yt, title, dur]) => ({ yt, title, dur })) }); };
  const nombres = (os) => os.filter((o) => o.v.length).map((o) => o.n).slice(0, 6).join(', ');
  // películas
  const P = new Map(), pelis = new Map();
  for (const c of lista) if (c.cat === 'Cine' && !c.live) for (const v of trae(c.key)) pelis.set(v[0], v);
  for (const h of PELIS_DEC) for (const v of cat(h)) if (v[2] >= 3000 && v[2] <= 4 * 3600) pelis.set(v[0], pelis.get(v[0]) || v);
  for (const v of pelis.values()) { if (v[2] < 2700 || mal.has(v[0]) || NOPELI.test(v[1]) || enIngles(v[1]) || F.get(v[0])?.asr === 'en' && !F.get(v[0]).au?.some((a) => /^es/.test(a))) continue; const a = AÑO_FIJO[v[0]] ?? añoDe(v[0], v[1], F, EXTRA); if (!a) continue; const d = a < 1950 ? 1940 : Math.floor(a / 10) * 10; (P.get(d) || P.set(d, []).get(d)).push(v); }
  for (const [d, n] of [[1940, 'los 30 y 40'], [1950, 'los 50'], [1960, 'los 60'], [1970, 'los 70'], [1980, 'los 80'], [1990, 'los 90'], [2000, 'los 2000'], [2010, 'los 2010'], [2020, 'los 2020']]) add(`dec-cine-${d}`, `Películas de ${n}`, 'Cine por década', unicas(P.get(d) || []), `Películas enteras en español de ${n}`);
  // series y dibujos
  for (const [t, k, cat, n] of [['S', 'series', 'Series por década', 'Series'], ['D', 'dibujos', 'Dibujos por década', 'Dibujos']]) for (const d of Object.keys(DEC)) { const os = obra.filter((o) => o.tipo === t && (t === 'S' && +d === 1950 ? o.dec === 1950 || o.dec === 1960 : o.dec === +d)); if (t === 'S' && +d === 1960 || !os.length) continue; add(`dec-${k}-${d}`, `${n} de ${DEC[d]}`, cat, t === 'S' && +d === 1950 && os.filter((o) => o.v.length > 2).length < 2 ? [] : llena(os), nombres(os)); if (t === 'D') { const ya = new Set(llena(os).map((v) => v[0])), mas = mezcla(os.map((o) => ({ vd: o.vd.filter((v) => !ya.has(v[0])) })), 300, 60); if (ya.size >= 280 && mas.length >= 120) add(`dec-dibujos2-${d}`, `Más dibujos de ${DEC[d]}`, cat, mas, 'Otros capítulos, sin repetir los del primer canal'); } }
  // marcas
  const R = 'Nick, Disney, Cartoon y Boomerang';
  for (const [r, n] of [['nick', 'Nickelodeon'], ['disney', 'Disney'], ['cn', 'Cartoon Network'], ['boom', 'Boomerang']]) { const s = obra.filter((o) => o.red === r && o.tipo === 'S'), d = obra.filter((o) => o.red === r && o.tipo === 'D');
    if (s.length) add(`red-${r}-series`, `${n}: las series`, R, mezcla(s, 300, 60, 'vr'), nombres(s)); const A = d.filter((o) => o.dec < 2000 && o.n !== 'Bob Esponja'), dos = A.filter((o) => o.vr.length > 2).length > 1 && A.reduce((a, o) => a + o.vr.length, 0) >= 12;
    if (dos) add(`red-${r}-antes`, `${n}: los de antes`, R, mezcla(A, 300, 45, 'vr'), nombres(A)); const B = dos ? d.filter((o) => o.dec >= 2000) : d; if (B.length) add(`red-${r}-2000`, dos ? `${n}: de 2000 para acá` : `${n}: los dibujos`, R, mezcla(B, 300, 45, 'vr'), nombres(B)); }
  // los canales de cada dibujo reciben lo que estaba en los mezclados, y los mezclados se van
  const SUMA = [['tv-tomyjerry', 'Tom y Jerry'], ['tv-looney', 'Looney Tunes'], ['tv-pajaroloco', 'El Pájaro Loco'], ['tv-popeye', 'Popeye'], ['tv-heidi', 'Heidi'], ['tv-pitufos', 'Los Pitufos'], ['tv-garfield', 'El Show de Garfield'], ['tv-sonic', 'Sonic'], ['tv-heman', 'He-Man y She-Ra'], ['tv-luckyluke', 'Lucky Luke']];
  for (const [k, n] of SUMA) { const c = por.get(k), o = obra.find((x) => x.n === n); if (!c || !o) continue; const s = new Set(trae(k).map((v) => v[0])); c.items = [...c.items, ...o.v.filter((v) => !s.has(v[0])).slice(0, 200).map(([yt, title, dur]) => ({ yt, title, dur }))]; }
  const solo = (key, name, cat, ...ns) => add(key, name, cat, mezcla(obra.filter((o) => ns.includes(o.n)), 250, 250, 'v'), 'Episodios en español');
  solo('tv-ladybug', 'Miraculous: Ladybug', 'Dibujos clásicos', 'Ladybug'); solo('tv-jorgecurioso', 'Jorge el Curioso', 'Infantil', 'Jorge el Curioso'); solo('tv-lazytown', 'LazyTown', 'Infantil', 'LazyTown'); solo('tv-barneycaillou', 'Barney, Caillou y Franklin', 'Infantil', 'Barney', 'Caillou y Franklin');
  solo('tv-bobesponja', 'Bob Esponja', R, 'Bob Esponja'); solo('tv-ben10', 'Ben 10', R, 'Ben 10'); solo('tv-superpoderosas', 'Las Chicas Superpoderosas', R, 'Las Chicas Superpoderosas'); solo('tv-winx', 'Winx Club', R, 'Winx Club'); solo('tv-oggy', 'Oggy, Zig y Sharko', 'Dibujos clásicos', 'Oggy y las Cucarachas', 'Zig y Sharko');
  const FUERA = new Set(['yt-clasicos', 'yt-hanna', 'yt-80s', 'yt-garfield', 'ytc-popeye', 'ytc-topo', 'yt-tarde', 'tv-dibujosclasicos', 'tv-animadas', ...INGLES_FUERA, 'tv-nickseries', 'tv-disneyseries']);
  let sacados = 0; const out = [...nuevos, ...lista.filter((c) => !FUERA.has(c.key))];
  for (const c of out) { if (c.live || SUBT.test(c.key) || /m[uú]sica|deportes/i.test(c.cat || '') || /musica|alabanza|sin-palabras|panterarosa|^dec-|^red-/.test(c.key) || !(c.items[0]?.yt) || c.items[0]?.feed) continue; const ok = c.items.filter((i) => !enIngles(i.title) && !mal.has(i.yt)); if (ok.length < c.items.length) { sacados += c.items.length - ok.length; if (ok.length >= 4) c.items = ok; else c.items = []; } }
  const crea = CREADORES_SUB.map((h) => cat(h).filter((v) => v[2] > 300).slice(0, 60)), sb = []; for (let i = 0; i < 60; i++) for (const l of crea) if (l[i]) sb.push({ yt: l[i][0], title: l[i][1], dur: l[i][2] });
  if (sb.length) out.push({ key: 'tv-creadoresingles', name: 'MrBeast, Yes Theory y Mark Rober · subtitulado', es: 'sub', kids: false, ads: true, cat: 'Subtitulados', desc: 'En inglés, con subtítulos en español', items: sb });
  // los que daban lo mismo quedan en uno solo: [el que queda, nombre, los que se suman]
  for (const c of out) if (/^(cine-es|terror-es|western-es|comedia-es|mexicano-es)$/.test(c.key)) { const sub = c.items.filter((i) => /subtit/i.test(i.title)); c.items = c.items.filter((i) => !/subtit/i.test(i.title)); out.find((x) => x.key === 'espanol')?.items.push(...sub); }
  const K = new Map(out.map((c) => [c.key, c]));
  { // música de Navidad: canciones en español, y cada tanto un clásico; nada de charlas, entrevistas ni videos con una foto quieta
    const c = K.get('fiesta-navidad-musica'); if (c) {
      const NO = /reacci[oó]n|behind|detr[aá]s|hangout|q&a|interview|trivia|grabaci[oó]n|recording|yule|tronco|extras|sweater|premiere|remix|fans around|en vivo estadio ferro|reto|parodia|podcast|ficci[oó]n sonora|cenas|men[uú]|instrumental|talks|how george|what is|palabras|vocals|pudding|rivals|vinyl|zoetrope|film:|1 hour|concierto|daryl/i;
      const de = (hs, re, max = 5700) => { const ls = hs.map((h) => cat(h).filter((v) => re.test(v[1]) && !NO.test(v[1]) && v[2] >= 100 && v[2] <= max && !mal.has(v[0]))), o = new Map(); for (let i = 0; ls.some((x) => x[i]); i++) for (const x of ls) if (x[i]) o.set(x[i][0], x[i]); return [...o.values()]; };
      const NAV = /navid|villancic|noche de paz|tamborilero/i;
      const gente = de(['@LODVGVEVO', '@mirandaoficialvevo1224', '@LuisFonsiVEVO', '@SebastianYatraVEVO', '@rtveplay', '@LuisMiguel', '@SuPresenciaWorship', '@christinedclariomusic', '@hillsongenespanol', '@generacion12'], /villancic|noche de paz|tamborilero|feliz navidad vol|blanca navidad|navide[ñn]|canci[oó]n de navidad|navidad \((en vivo|official)/i);
      const chicos = de(['@toycantando', '@elreinoinfantil', '@BiperYSusAmigos', '@disneychannelES', '@elcanaldePlimPlim', '@Mikecrack', '@plazasesamo', '@TOPOGIGIOK', '@BabyTVSP'], /(canci[oó]n|canta|villancic|m[uú]sica|feliz navidad|dulce navidad|navidad rock).*(navid|villancic|vaca)|navid.*(canci|villancic)|villancic/i, 2400).filter((v) => NAV.test(v[1]));
      const clasicos = de(['@franksinatra', '@WhamVEVO', '@JoseFeliciano', '@MichaelBuble', '@johnlennon', '@mariahcarey', '@wham'], /official|oficial|christmas|navidad|santa|xmas/i).filter((v) => /christmas|navid|santa|xmas/i.test(v[1]));
      const l = [], sin = new Set(); for (let i = 0; i < Math.max(gente.length, Math.ceil(chicos.length / 2)); i++) for (const v of [gente[i], chicos[i * 2], clasicos[i], chicos[i * 2 + 1]]) if (v && !sin.has(v[0])) { sin.add(v[0]); l.push({ yt: v[0], title: v[1], dur: v[2] }); }
      if (l.length > 20) c.items = l; rep.push(`  Navidad, música: ${gente.length} + ${chicos.length} + ${clasicos.length}`); } }
  for (const [k, name, otros] of [...UNIR, ...UNIR2]) {
    const c = K.get(k); if (!c?.items.length) { rep.push(`  ! no está ${k}`); continue; } const van = otros.map((o) => K.get(o)).filter((x) => x?.items.length);
    const faltan = otros.filter((o) => !K.has(o)); if (faltan.length) rep.push(`  ! ${k}: no están ${faltan}`);
    if (c.items[0].feed) { // los de «lo último»: se suman las cuentas, cada una con su propio filtro
      const propio = (q) => { const f = fuentes[q]; return f ? f.de.map(([id, n, libre, re, no]) => [id, n, 0, re || (libre ? '' : f.re || ''), no || f.no || '']) : []; };
      const todos = [c, ...van].filter((x) => x.items[0].feed), de = new Map(todos.flatMap((x) => propio(x.key)).map((d) => [d[0], d]));
      fuentes[k] = { dias: Math.max(...todos.map((x) => fuentes[x.key]?.dias || 7)), de: [...de.values()] }; const fe = [...new Set(todos.flatMap((x) => x.items[0].feeds || [x.items[0].feed]))].slice(0, 14);
      c.items = [{ ...c.items[0], feeds: fe }];
    } else { const ls = [c, ...van].filter((x) => !x.live && !x.items[0].feed).map((x) => x.items), s = new Set(), it = [];
      for (let i = 0; it.length < 520 && ls.some((x) => x[i]); i++) for (const x of ls) { const v = x[i], id = v && (v.yt || v.url || v.iaId); if (v && !s.has(id)) { s.add(id); it.push(v); } } c.items = it; }
    c.name = name; c.antes = [...(c.antes || []), ...otros.flatMap((o) => [o, ...(K.get(o)?.antes || [])])];
    if (c.months) c.months = [...new Set([c, ...van].flatMap((x) => x.months || []))]; else if (otros.length) delete c.desc;
    for (const x of van) x.items = [];
  }
  rep.push(`Canales repetidos unidos: ${[...UNIR, ...UNIR2].reduce((a, u) => a + u[2].filter((o) => K.has(o)).length, 0)}`);
  // ningún canal es copia de otro: lo compartido queda en el más específico (el más chico)
  const idDe = (i) => i.yt || i.url, F1 = out.filter((c) => !c.live && c.items.length && !c.items[0].feed && !/^(dec-(series|dibujos)|red-)/.test(c.key) && c.cat !== 'Música' && c.cat !== 'Subtitulados').sort((a, b) => a.items.length - b.items.length); let quitados = 0;
  for (let i = 0; i < F1.length; i++) { const a = new Set(F1[i].items.map(idDe)); for (let j = i + 1; j < F1.length; j++) { const b = F1[j]; if (!!b.months !== !!F1[i].months || /^dec-/.test(b.key)) continue; const q = b.items.filter((x) => !a.has(idDe(x))); const n = b.items.length - q.length; if (n >= a.size * .2 && q.length >= 30) { quitados += n; b.items = q; } } }
  rep.push(`Videos repetidos entre canales, quitados: ${quitados}`);
  // los mezclados que ya no están: sus favoritos pasan al que los reemplaza
  for (const [k, v] of Object.entries({ 'tv-garfield': ['yt-garfield'], 'tv-popeye': ['ytc-popeye'], 'tv-topogigio': ['ytc-topo'], 'dec-dibujos-1980': ['yt-80s'], 'red-boom-antes': ['yt-clasicos', 'yt-hanna', 'tv-dibujosclasicos'], 'dec-dibujos-2010': ['yt-tarde', 'tv-animadas'], 'red-nick-series': ['tv-nickseries'], 'red-disney-series': ['tv-disneyseries'], 'tv-ia': ['tv-tecno2'] })) if (K.has(k)) K.get(k).antes = [...(K.get(k).antes || []), ...v];
  rep.push(`Sacados por estar en inglés u otro idioma: ${sacados}`);
  for (const c of out) if (SUBT.test(c.key)) { c.cat = 'Subtitulados'; delete c.months; }
  return out.filter((c) => c.items.length);
}
const NOPELI = /cap[ií]tulo|episodio|temporada|2 pel[ií]culas|marat[oó]n|\bvose?\b|subtitulad|español sub\b|tr[aá]iler|an[aá]lisis|resumen|\b\d{4}\s*[-–]\s*\d{4}\b/i;
/** cuentas de distribuidoras con películas de todas las épocas en español */
export const PELIS_DEC = ['@ArtflixPelículasClásicas', '@ElArchivo', '@CultCinemaClassics', '@filmixmovies', '@Babel-Movies', '@PelisParaTi', '@SwenFilms', '@CineFrikiPeliculasCompletas', '@PeliculasCompletasEspanol', '@VEspanol', '@NetMovies-PelículasEnEspañol', '@FilmPlusEspañol', '@MovieCentralEspanol', '@cinemexicanotv', '@lanochedepeliculas', '@BigtimePeliculasGratis'];
// la misma película subida por dos distribuidoras sale una sola vez
function unicas(l) { const s = new Set(); return l.filter((v) => { const k = nrm(v[1].split(/[|(/·•]| - /)[0]).slice(0, 26) || v[0]; return !s.has(k) && s.add(k); }).slice(0, 320); }
