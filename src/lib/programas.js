// Programas que se hacen en directo por YouTube en su cuenta oficial: el canal «Programas en vivo» muestra los que están al aire
// y los canales que los incluyen pasan solos al directo. [id del canal, dirección, nombre, qué es]
export const PROGRAMAS = [
  ['UCTHaNTsP7hsVgBxARZTuajw', '@luzutv', 'Luzu TV', 'Streaming · Argentina'],
  ['UC7mJ2EDXFomeDIRFu5FtEbA', '@olgaenvivo_', 'OLGA', 'Streaming · Argentina'],
  ['UCvCTWHCbBC0b9UIeLeNs8ug', '@VorterixOficial', 'Vorterix', 'Paren la Mano y más · Argentina'],
  ['UCulzKEqyE73gXCUqTimbP4A', '@Parenlamano', 'Paren la Mano', 'Streaming · Argentina'],
  ['UC6pJGaMdx5Ter_8zYbLoRgA', '@estoesblender', 'Blender', 'Streaming · Argentina'],
  ['UCWSfXECGo1qK_H7SXRaUSMg', '@somosgelatina', 'Gelatina', 'Streaming · Argentina'],
  ['UCgn6r0aGRBnEQm02tE_jzbw', '@Futurock', 'Futurock', 'Streaming · Argentina'],
  ['UC4mdhKZXjrKoq5aVG6juHEg', '@carajostream', 'Carajo', 'Streaming · Argentina'],
  ['UCYFH1ooxytwG5ICHbHJ1S6Q', '@bondilive', 'Bondi Live', 'Streaming · Argentina'],
  ['UC4u0BhsSi33PS20_1JHiC5A', '@somoslacasa', 'La Casa Streaming', 'Streaming · Argentina'],
  ['UC-40U87JsevMIMn7PMw4jPw', '@NeuraMedia', 'Neura', 'Actualidad · Argentina'],
  ['UCD2w1rGcJc99akNKluz_FDw', '@programa412', '412', 'Fútbol · Argentina'],
  ['UCgLBmUFPO8JtZ1nPIBQGMlQ', '@somosazz', 'AZZ', 'Fútbol · Argentina'],
  ['UC9ghrLcpy0FxDFssie-siwQ', '@picadotvok', 'Picado TV', 'Fútbol · Argentina'],
  ['UC0nvWiBrtyoZ0iBmYGRjJ6g', '@DavooXeneizePlusX', 'Davoo Xeneize', 'Streamer · Argentina'],
  ['UCCfPkh8osJPC2pPq283kKXg', '@lacobraaa', 'La Cobra', 'Streamer · Argentina'],
  ['UCrMWLPjcY8jQ2KT9WC6PBtw', '@losfutbolitos', 'Los Futbolitos', 'Reacciones de fútbol en directo'],
  ['UCcj2bO6OSvlBRtfkP4hURAw', '@Fabriuruguayo', 'Fabri Uruguayo', 'Debate de fútbol · Uruguay'],
  ['UCC1kfsMJko54AqxtcFECt-A', '@UrbanaPlayFM', 'Urbana Play', 'Radio con cámaras · Argentina'],
  ['UCxDteokWBemJvLI_I0VUGdA', '@RadioConVos89.9', 'Radio Con Vos', 'Radio con cámaras · Argentina'],
  ['UC5wAqJ9NF0fpGH9dVf3h6HA', '@ElDestapeTV', 'El Destape', 'Actualidad · Argentina'],
  ['UCmk9kjghfkM3k8I6jioDr3g', '@republicaZ', 'República Z', 'Streaming · Argentina'],
  ['UC9vs8KujZ2kJ2hbg01fNRVw', '@filonews', 'Filo News', 'Caja Negra y más · Argentina'],
  ['UCwxfiP2WBmLEblsrGgwWNMA', '@DelSolUy', 'DelSol 99.5', 'La Mesa, Quién te dice y más · Uruguay'],
  ['UCTeOn-GRwnb0df7BB1EU4mQ', '@trimaxmediaok', 'Trimax', 'Streaming · Uruguay'],
  ['UCimyrqdnHKYjLwlkl_brWoQ', '@MalosPensamientosOficial', 'Malos Pensamientos', 'Petinatti · Uruguay'],
  ['UCLvbVJDsVX4-qoyladIiVaQ', '@ObservaUY', 'El Observador', 'Radio con cámaras · Uruguay'],
  ['UCMHQqhtbpxfcnPPYpryapHA', '@Canal5UY', 'Canal 5 Uruguay', 'Noticias y tele pública · Uruguay'],
  ['UCA4VRT895OOPPHq-pc2V2CQ', '@VTVSitioOficial', 'VTV Uruguay', 'Noticias · Uruguay'],
  ['UCu0rrtxKLExB_fNSAJ_SU9A', '@ladiaria_', 'la diaria Radio', 'Actualidad · Uruguay'],
  ['UCimPJKAbuM6z6b6DPZz86Mw', '@Teledocecom', 'Teledoce', 'Tele abierta · Uruguay'],
  ['UCp6X5jzfmwbOeclRArOi18g', '@Canal4uy', 'Canal 4 Uruguay', 'Tele abierta · Uruguay'],
  ['UC-sBn9cfBBxFxLPz7mkSgHg', '@EPdTV', 'El Pueblo de Salto', 'Noticias de Salto · Uruguay'],
  ['UCzj1iuImjo-Eb8JMELC1Jwg', '@EnPerspectiva', 'En Perspectiva', 'Actualidad · Uruguay'],
  ['UC3QAqpAruUVvqKuWOzmkItg', '@elpaisuy', 'El País', 'En Clave País · Uruguay'],
  ['UCYfmi4AKY-kMDkt7BtvOKxg', '@970universal', '970 Universal', 'Radio con cámaras · Uruguay'],
  ['UCmk22CFuAq2QDq_5ZbxdeWQ', '@elespectador810', 'El Espectador Deportes', 'Deportes · Uruguay'],
  ['UCm7HSve9w3PA7_C0VS_OeDw', '@Sport890ok', 'Sport 890', 'Deportes · Uruguay'],
  ['UC8Ax1knAw4A1Gbwfg4chaKQ', '@CarveDeportiva1010', 'Carve Deportiva', 'Deportes · Uruguay'],
  ['UCqX-wBvNcOrF9XTNVez1NjA', '@GranHermano_UY', 'Gran Hermano Uruguay', 'Tele · Uruguay'],
  ['UC4mcxxNbLPptkVlfBCaJSHA', '@Canal4Salto', 'Canal 4 Salto', 'Tele de Salto · Uruguay'],
  ['UCsIJ5Tn46am1ZhB6fTHWg2w', '@canal5salto', 'Canal 5 y Canal 8 de Salto', 'Tele de Salto · Uruguay'],
  ['UCkCiwVZnsMscCOXLO8X7m2A', '@somosdeacapaysandu869', 'Somos de acá', 'Tele de Paysandú · Uruguay'],
  ['UCBYyJBCtCvgqA4NwtoPMwpQ', '@TheWildProject', 'The Wild Project', 'Charlas · España'],
  ['UCMecJG9i_HHfhW_MK6hX92Q', '@hispaok', 'Hispa', 'Streaming en español'],
  ['UCm0ieYUIU0FijIulbZ4ukbw', '@tiempodevideojuegos', 'Tiempo de Videojuegos', 'Videojuegos en directo'],
  ['UCQ2Fej5pr1ipVeBWTX8Sc_Q', '@CadenaSER', 'Cadena SER', 'Radio con cámaras · España'],
];
// Señales oficiales que suelen estar en directo muchas horas o todo el día. Cuáles están al aire lo averigua GitHub cada dos horas (scripts/tv-actual.mjs)
export const SENALES = [
  ['UC6NVDkuzY2exMOVFw4i9oHw', '@americaenvivo', 'América TV', 'Tele abierta · Argentina'],
  ['UCUT4NmGqjrVpKf2JyiS_bbA', '@elnueve', 'El Nueve', 'Tele abierta · Argentina'],
  ['UCT7KFGv6s2a-rh2Jq8ZdM1g', '@cronicatv', 'Crónica TV', 'Noticias · Argentina'],
  ['UC_-fqnv3Rp8k9VJ06_aDIHg', '@quieromusicatv', 'Quiero Música', 'Videoclips · Argentina'],
  ['UCtloZ7xFNO9O114pkoV9a5g', '@Mega983FM', 'Mega 98.3', 'Rock nacional · Argentina'],
  ['UCtc_WjDRwCrZSEq2WEwD7XQ', '@popradio1015', 'Pop Radio 101.5', 'Radio con cámaras · Argentina'],
  ['UC1Oa7gHuqzGHB90FPb0ssPA', '@FMVale975', 'Vale 97.5', 'Radio con cámaras · Argentina'],
  ['UCYvINPByAdCcpA0sWrF3I_w', '@Radiomitre', 'Radio Mitre', 'Radio con cámaras · Argentina'],
  ['UCs1U5lRXvUJHn0CgXI6oXAw', '@radiolared', 'Radio La Red', 'Radio con cámaras · Argentina'],
  ['UCJozD5RVug7EZdTjqkGISYQ', '@Radio10am', 'Radio 10', 'Radio con cámaras · Argentina'],
  ['UCGbofRROopWrumVob5w61OA', '@CasoCerrado', 'Caso Cerrado', 'Casos, uno atrás del otro'],
  ['UCh5MQwi8K56I453DeQ3erDw', '@elchavodel8', 'El Chavo del 8', 'Capítulos, uno atrás del otro'],
  ['UCms2rIXwmMvIpDUU69X0PoQ', '@DistritoComediaOf', 'Distrito Comedia', 'Vecinos y más · México'],
  ['UCrX6emNPo0_2jy1vNje3rxg', '@GranHermanoChileOficial', 'Gran Hermano Chile', 'Reality · Chile'],
  ['UCxpdJ_TaB2SV9dW6TMpXWkg', '@lagranjavipmx', 'La Granja VIP', 'Reality · México'],
  // Chilevisión no va: emite lo mismo que Gran Hermano Chile
  ['UCv5Oy_TJFvGKXjeNzzJE_PQ', '@canalcitytv', 'CityTv', 'Tele abierta · Colombia'],
  ['UCcpE1fmG2qBZatj28bak2ng', '@caracoltv', 'Caracol Televisión', 'Tele abierta · Colombia'],
  ['UCv2BcgqxHSrl2QQfIkjR5Eg', '@telemadrid', 'Telemadrid', 'Tele abierta · España'],
  ['UCTQrUTmzCWIfG6h4EVCdOCQ', '@TelevisionCanaria', 'Televisión Canaria', 'Tele abierta · España'],
  ['UC-e25eS3oTJMFw-eHRCol3g', '@extraanormalpodcast', 'Extra Anormal', 'Misterio y paranormal · México'],
  ['UChTXQgNabB8pVtj4o11Jqyw', '@AdultSwim_LA', 'Adult Swim', 'Animación para grandes'],
  ['UCxuhdOCPDRTN0kqNBzSzdcA', '@RickandMortyLA', 'Rick y Morty', 'Animación para grandes'],
  ['UC7HgfnXb-ATuA1Xg_VH6qNQ', '@AXN_LA', 'AXN', 'CSI y más series'],
  ['UCU9X20mRkgGlnS6orKsX6eg', '@CrimenEInvestigacion', 'Crimen e Investigación', 'Casos reales'],
  ['UCpwgp9ztEddYZ0uojKKlq1g', '@MonstruosDeRio-ITVS', 'Monstruos de Río', 'Documentales'],
  ['UCKVtMu6QLSEA528Li51ndPQ', '@NationalGeographicEspanol', 'Nat Geo en español', 'Documentales'],
  ['UCNeq3Obf4zOv5rhORI8Vz5g', '@NickEnEspañol', 'Nickelodeon', 'Dibujos y series'],
  ['UCayRpbmAiiuU50OpDPVSjwA', '@disneychannelES', 'Disney Channel', 'Dibujos y series'],
  ['UCx5qQgFaVBfJJaw5hbE_MrA', '@DisneyJuniorES', 'Disney Junior', 'Para los más chicos'],
  ['UCtW5GPO_DZon6zVAuinvwxA', '@WBKidsLatino', 'WB Kids', 'Tom y Jerry, Looney Tunes y más'],
  ['UCYvpkMpzo1S_rmcj2Axmbig', '@BlueyEspanol', 'Bluey', 'Para los más chicos'],
  ['UCJNBZaQWMIHACqvHT_k2cWw', '@PAWPatrolEspanol', 'PAW Patrol', 'Para los más chicos'],
  ['UClO_ni5PslPD9LsfZiyfcyA', '@Miraculous_Spanish', 'Miraculous: Ladybug', 'Dibujos'],
  ['UCuSo4gcgxJRf4Bzu43wwVyg', '@MashaOso', 'Masha y el Oso', 'Para los más chicos'],
  ['UCC9R-cxQeOpPhq2lAru0V8w', '@TalkingFriendsES', 'Talking Tom', 'Dibujos'],
  ['UCkAGrHCLFmlK3H2kd6isipg', '@MrBean', 'Mr Bean', 'Comedia sin palabras'],
  ['UCsXOwro8CHI2FWotcTw1U2w', '@PaseosyTurismo', 'Playas argentinas', 'Cámaras en vivo'],
  ['UC2WMV4vCYurHdHPd9pCqYSg', '@SkylineWebcams', 'Cámaras del mundo', 'Ciudades y playas en vivo'],
  ['UC6qrG3W8SMK0jior2olka3g', '@earthcam', 'EarthCam', 'Ciudades en vivo'],
  ['UC9X6gGKDv2yhMoofoeS7-Gg', '@NamibiaCam', 'Desierto de Namibia', 'Animales en vivo'],
  ['UCuoNAKa3P0QR1Lw9QdpmoVg', '@Africamvideos', 'Sabana africana', 'Animales en vivo'],
  ['UCnM5iMGiKsZg-iOlIO2ZkdQ', '@MontereyBayAquarium', 'Acuario de Monterey', 'Animales en vivo'],
  ['UC32TdiIsh_5X8tKr_9rKQyA', '@nmasunivision', 'N+ Univision', 'Noticias · EE. UU.'],
  ['UC72ZaBKI-Bo5fjmWEYonhJw', '@tycsports', 'TyC Sports en vivo', 'Fútbol y debates · Argentina'],
  ['UCWSsHdxrwVLlOSdPJ44y9sw', '@dsportsok', 'DSports', 'Fútbol · Sudamérica'],
  ['UCsQkem-z6-0uHu5-9JBHmrQ', '@DSportsRadio', 'DSports Radio', 'Radio de fútbol · Argentina'],
  ['UCFmMw7yTuLTCuMhpZD5dVsg', '@ESPNFans', 'ESPN Fans', 'F12, SportsCenter y más · Sudamérica'],
  ['UCI5RY8G0ar-hLIaUJvx58Lw', '@TNTSportsAR', 'TNT Sports', 'Fútbol · Argentina'],
  ['UCMHb51gmuIuP8dVpsHr-uEw', '@TiempodeJuegoCOPE', 'Tiempo de Juego', 'Radio de fútbol · España'],
  ['UC3w4rq4MqM3hPcbBdnxd_2A', '@partidazocope', 'El Partidazo de COPE', 'Radio de fútbol · España'],
  ['UCop57Z1sYHrtCyxCpE2z2Bg', '@marca', 'MARCA', 'Deportes · España'],
  ['UCmK2i-chUeVo-59Nfog4IDQ', '@CaracolDeportes', 'Caracol Deportes', 'Deportes · Colombia'],
  ['UCZjpA3YBPXvJv3pg4SPEjfw', '@WinSportsTV', 'Win Sports', 'Fútbol · Colombia'],
  ['UCe3Ev4a4Sm9L5aO9sJJ_WXw', '@AztecaDeportes', 'Azteca Deportes', 'Deportes · México'],
  ['UCHc3el42hXKKhjs_1vzWk9A', '@telefe', 'Telefe', 'Tele abierta · Argentina'],
  ['UC0DM_mHV2u6dj8ig51GkQwg', '@eltrece', 'eltrece', 'Tele abierta · Argentina'],
  ['UC8EdTmyUaFIfZvVttJ9lgIA', '@Chilevision', 'Chilevisión', 'Tele abierta · Chile'],
  ['UCHt100ttEKfNc4Txiwfg7Xw', '@mega', 'Mega', 'Tele abierta · Chile'],
  ['UCoyXCKYu5StYr5SNidZcXwA', '@latinatv', 'Latina', 'Tele abierta · Perú'],
  ['UCFDR6UGjEblEnrK3vp6VlPw', '@ATVpe', 'ATV', 'Tele abierta · Perú'],
  ['UCRRZRRUhSicWsEs30BXMH7g', '@AztecaUNO', 'Azteca UNO', 'Tele abierta · México'],
  ['UCrA4ReC3EvRmAkHXq3rmawg', '@Exatlon', 'Exatlón', 'Reality · México'],
  ['UCKG1Czksr7OFYvxbvrpS6Yg', '@IslaReality', 'La Isla', 'Reality · México'],
  ['UCt8yUh2HWAquv4qIUk1Xpqw', '@LaCasadelosFamosos', 'La Casa de los Famosos', 'Reality · EE. UU.'],
  ['UC_KtPD6rDqmIaW96o5rxTWg', '@TelemundoRealities', 'Telemundo Realities', 'Reality · EE. UU.'],
  ['UCcP6Vtkc2DtQ0IV9r_x6pCQ', '@DiscoveryLAT', 'Discovery', 'Maratones de documentales'],
  ['UCVvwbez-BNlWvbxtpOx0MGQ', '@HistoryLA', 'History', 'Maratones de documentales'],
  ['UCSqYORD_JipBUzH9zuTVxVQ', '@FamilyGuyLA', 'Padre de Familia', 'Animación para grandes'],
  ['UCG-Ew4c99q630nLvzx684Vw', '@SouthParkLA', 'South Park', 'Animación para grandes'],
];
export const CANAL_PROGRAMAS = 'programas-vivo';
export const EN_VIVO = new Map(PROGRAMAS.map((p) => [p[0], p]));
export const QUIEN = new Map([...PROGRAMAS, ...SENALES].map((p) => [p[0], p]));
// Quién está al aire ahora: se pregunta de a uno (de a tres si la pantalla de programas está abierta) y lo usan la lista y los canales
const alAire = new Map(), faltas = new Map(), oyentes = new Set(); let corriendo = false, rapido = 0, ultima = 0;
const avisar = () => { for (const f of oyentes) f(new Map(alAire), corriendo); };
export function oirProgramas(f) { oyentes.add(f); f(new Map(alAire), corriendo); return () => oyentes.delete(f); }
export function quitarPrograma(id) { const v = alAire.get(id); if (v) sacados.add(v.id); if (alAire.delete(id)) avisar(); }
// lo que averiguó GitHub: las señales entran directo; los programas pasan primeros a la fila, para confirmarlos enseguida
const sacados = new Set(); let pistas = [];
export function ponerDelServidor(l, t) {
  if (!l || Date.now() - t > 5 * 36e5) return; pistas = l.filter((x) => EN_VIVO.has(x[0]));
  const si = new Map(l.filter((x) => QUIEN.has(x[0]) && !EN_VIVO.has(x[0]) && !sacados.has(x[1])).map((x) => [x[0], { id: x[1], title: x[2] }]));
  for (const p of SENALES) if (si.has(p[0])) alAire.set(p[0], si.get(p[0])); else alAire.delete(p[0]); avisar();
}
export const apurar = (si) => { rapido = Math.max(0, rapido + (si ? 1 : -1)); };
export async function buscarProgramas(cada = 0) {
  if (corriendo || Date.now() - ultima < cada) return; corriendo = true; avisar();
  const { probarVivo } = await import('./ytvivo.js');
  // primero los que ya estaban al aire, para sacar enseguida a los que terminaron
  const pista = new Map(pistas.map((x) => [x[0], x[1]]));
  const cola = [...PROGRAMAS].sort((a, b) => alAire.has(b[0]) * 2 + pista.has(b[0]) - alAire.has(a[0]) * 2 - pista.has(a[0])).map((p) => p[0]);
  const obrero = async (n) => {
    while (cola.length) {
      if (document.hidden || n >= (rapido ? 3 : 1)) { await new Promise((ok) => setTimeout(ok, 1000)); continue; }
      const id = cola.shift(), v = (pista.has(id) && (await probarVivo(pista.get(id)))) || (await probarVivo(id)); if (v === undefined) continue;
      if (v) { faltas.delete(id); if (alAire.get(id)?.id !== v.id) { alAire.set(id, v); avisar(); } }
      else if (alAire.has(id)) { const f = (faltas.get(id) || 0) + 1; faltas.set(id, f); if (f > 1) { faltas.delete(id); quitarPrograma(id); } } // una sola respuesta mala no lo saca
      if (!rapido) await new Promise((ok) => setTimeout(ok, 1200));
    }
  };
  await Promise.all([0, 1, 2].map(obrero)); corriendo = false; ultima = Date.now(); avisar();
}
