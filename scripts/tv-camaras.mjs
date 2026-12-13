// Cámaras en vivo del mundo: mira qué está transmitiendo ahora cada cuenta y arma la lista de cada canal.
// La usa scripts/tv-actual.mjs (cada dos horas). Suelto, «node scripts/tv-camaras.mjs» guarda la lista de reserva en scripts/canales/camaras.json
import fs from 'node:fs';
// [cuenta, cuántas como mucho, nombre en español ('' = queda el título), solo con estas palabras, sin estas]
export const CAMARAS = {
  'cam-cachorros': ['Perritos, gatitos y granjas en vivo', 'Refugios y granjas de verdad, ahora mismo', [
    ['@ExploreDogs', 6, 'Cachorros'], ['channel/UCMWAvusUV2eeVVHZDKiMKrw', 5, 'Granja'], ['@TinyKittens', 2, 'Gatitos rescatados'], ['@KittenAcademy', 1, 'Academia de gatitos'], ['@FurballFarmCatSanctuary', 2, 'Granja de gatos'], ['@FOFRescueCenter', 2, 'Refugio de gatos'], ['@KitkatPlayroom', 1, 'Sala de juegos de gatitos'], ['@ExploreLiveNatureCams', 3, 'Refugio de animales', 'kitten|cat |puppy|dog|farm|goat|cow|horse|donkey'], ['@Woodysveiligehaven', 1, 'Refugio de gatos en Holanda']]],
  'cam-safari': ['África salvaje en vivo', 'Elefantes, leones y jirafas en los bebederos', [['@Africamvideos', 10, 'África'], ['@NamibiaCam', 3, 'Namibia'], ['@nwr-namibia', 1, 'Namibia'], ['@djumacam', 1, 'Sudáfrica'], ['@BirdWatchingHQ', 2, 'Sudáfrica', 'south africa']]],
  'cam-bosque': ['Osos, ciervos, águilas y pájaros en vivo', 'El bosque y los comederos, ahora mismo', [['@ExploreLiveNatureCams', 5, 'Naturaleza', 'bear|eagle|bird|owl|osprey|wolf|salmon|puffin|falcon'], ['@DeerStreamsLive', 1, 'Ciervos en Canadá'], ['@CritterVision', 2, 'Animales del bosque'], ['@CornellBirdCams', 4, 'Pájaros'], ['@ExploreHummingbirds', 2, 'Colibríes y aves'], ['@BirdWatchingHQ', 2, 'Comedero de pájaros', null, 'south africa'], ['@BrownvillesFoodPantryForDeer', 2, 'Ciervos en la nieve'], ['@gettysburglivecam9188', 1, 'Comedero de pájaros'], ['@NashvilleBirdCamExtra', 1, 'Comedero de pájaros'], ['@wcq-crittercove', 1, 'Ciervos y pájaros']]],
  'cam-mar': ['Acuarios y zoológicos en vivo', 'Medusas, nutrias, pingüinos, pandas y arrecifes', [['@MontereyBayAquarium', 6, 'Acuario de Monterrey'], ['@VancouverAquarium', 2, 'Nutrias marinas de Vancouver'], ['@seattleaquarium', 2, 'Acuario de Seattle'], ['@TheMoodyGardens', 1, 'Pingüinos'], ['@CoralMorphologic', 1, 'Arrecife de coral en Miami'], ['@ExploreOceans', 3, 'Bajo el mar'], ['@ExplorePandasandPolarBears', 3, 'Pandas y osos polares'], ['@cincinnatizoo', 3, 'Zoológico de Cincinnati'], ['@ozolio_live', 1, 'Pingüinos africanos', 'penguin'], ['@houstonzoo', 3, 'Zoológico de Houston'], ['@SanDiegoZoo', 3, 'Zoológico de San Diego']]],
  'cam-ciudades': ['Ciudades del mundo en vivo', 'Nueva York, Venecia, Tokio, Sídney y más, ahora mismo', [['@earthcam', 8, ''], ['@iloveyouvenice', 4, 'Venecia'], ['@SkylineWebcams', 5, ''], ['@FNNnewsCH', 1, 'Tokio: el cruce de Shibuya', 'shibuya'], ['@kabukicho-1', 1, 'Tokio: Kabukicho de noche'], ['@Tokyo_Views', 1, 'La bahía de Tokio'], ['@earthTV', 2, 'El mundo en vivo'], ['@webcamsydney', 1, 'El puerto de Sídney'], ['@BryantParkNYC', 1, 'Nueva York: pista de patinaje de Bryant Park'], ['@fox5ny', 1, 'Nueva York: Times Square y más', 'live cam'], ['@Mt.ofOlivesPrayerBridge', 2, 'Jerusalén']]],
  'cam-argentina': ['Argentina en vivo: playas, Bariloche y la Patagonia', 'Cámaras de la costa, la montaña y las rutas', [['@PaseosyTurismo', 5, ''], ['@CLIMABARILOCHE', 3, ''], ['@SISEArgentina', 2, ''], ['@necocheaenvivo', 3, 'Necochea']]],
  'cam-playas': ['Playas del mundo en vivo', 'El mar ahora mismo: Caribe, México, Brasil, Mallorca y Hawái', [['@webcamsdemexico', 5, ''], ['@Teleport.camera', 3, ''], ['@mallorca-webcam', 2, 'Mallorca'], ['@cabofrio-rj', 2, 'Cabo Frío, Brasil'], ['@SHOWMECaribbean', 3, 'Caribe'], ['@TheRealSamuiWebcam', 2, 'Tailandia'], ['@HollywoodFLCH78', 1, 'Hollywood Beach, Florida'], ['@Surfline', 1, 'Surf en vivo'], ['@ozolio_live', 3, 'Hawái', 'maui|hawaii|oahu|beach'], ['@elboroom', 1, 'Fort Lauderdale, Florida']]],
  'cam-transporte': ['Trenes, aviones y barcos en vivo', 'Vías, aeropuertos y puertos del mundo', [['@VirtualRailfan', 7, 'Trenes'], ['@AirlineVideosLivePlus', 2, 'Aeropuerto de Los Ángeles'], ['@Flightradar24DotCom', 4, 'Aeropuerto'], ['@BigJetTV', 1, 'Aeropuerto de Londres'], ['@SolentShips', 3, 'Puerto de Southampton'], ['@PTZtv', 2, 'Miami'], ['@DuluthHarborCam1', 1, 'Barcos en Duluth'], ['@SlowTVLive', 2, 'Praga'], ['@steelhighwayrailcams', 3, 'Trenes'], ['@StreamTimeLive', 2, 'Barcos']]],
  'cam-tierra': ['Volcanes, auroras y la Tierra desde el espacio', 'La Estación Espacial y volcanes en erupción, ahora mismo', [['@Sen', 1, 'La Tierra desde el espacio en 4K'], ['@NASA', 2, 'Desde la Estación Espacial', 'space station|high-definition'], ['@afartv', 9, ''], ['@BostonAndMaineLive', 1, 'Estrellas y auroras desde Maine', 'aurora|star'], ['@volcoholics', 1, 'Volcanes del mundo', 'volcano'], ['@MonitoreoCésarCabrera', 1, 'Volcanes de México']]],
};
const NO = /asmr|lo-?fi|music for|countdown|replay|parade|sleep|relaxing|quake|virgen|bas[ií]lica|giraffe|200 top/i;
const limpio = (t) => t.replace(/[\u3040-\u30ff]+|venice italy - (of )?/gi, '').replace(/[\p{Extended_Pictographic}️‍\u{1F1E6}-\u{1F1FF}]/gu, '').replace(/powered by.*$|®|™/i, '').split(/\s[|•·–—]\s|\|/).map((x) => x.replace(/earthcam|skylinewebcams/gi, '').replace(/\b(live now|en directo|en vivo|live ?stream(ing)?|live ?cam(era)?s?|rail ?cams?|webcams?|live|24\/7(\/365)?|4k|full hd|uhd|official|original version)\b/gi, '').replace(/\(\s*\)|\[\s*\]/g, '').replace(/^[\s:,\-–]+|[\s:,\-–]+$/g, '').replace(/\s+/g, ' ')).find((x) => x.length > 4) || '';
export async function camaras(pag, viejas = () => null, BAD = /(?!)/) {
  const out = {}; const espera = (n) => new Promise((r) => setTimeout(r, n));
  for (const [k, [, , cuentas]] of Object.entries(CAMARAS)) {
    const l = [];
    for (const [dir, max, nombre, re, no] of cuentas) {
      const m = (await pag(`https://www.youtube.com/${encodeURI(dir)}/streams`)).match(/var ytInitialData = (\{.*?\});<\/script>/s); if (!m) continue; const x = []; let n = 0;
      JSON.stringify(JSON.parse(m[1]), (_, v) => { if (v?.contentId && v.metadata && /BADGE_STYLE_LIVE/.test(JSON.stringify(v.contentImage || ''))) x.push([v.contentId, v.metadata?.lockupMetadataViewModel?.title?.content || '']); return v; });
      for (const [id, t] of x) {
        if (n >= max) break; if (BAD.test(t) || (NO.test(t) && nombre === '') || (re && !new RegExp(re, 'i').test(t)) || (no && new RegExp(no, 'i').test(t)) || l.some((y) => y[0] === id)) continue;
        await espera(250); const o = await fetch(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent('https://www.youtube.com/watch?v=' + id)}`, { signal: AbortSignal.timeout(10000) }).catch(() => null); if (!o?.ok) continue;
        const c = limpio(t).replace(nombre ? new RegExp('^' + nombre.replace(/[^\p{L}\d ]/gu, '.') + '\\s*[:,-]?\\s*', 'i') : /(?!)/, '').replace(/^(video |high-definition views )?(safari )?(from|in|at|of) (the )?/i, '').replace(/ (in|of|from)$/i, '').replace(/\(? ?NASA Stream\)?/i, '').trim(); l.push([id, (nombre && c && max > 1 ? `${nombre}: ${c}` : nombre || c || 'Cámara en vivo').slice(0, 100), dir]); n++;
      }
    }
    // intercaladas: que no salgan seguidas todas las de una misma cuenta
    const por = new Map(); for (const v of l) por.set(v[2], [...(por.get(v[2]) || []), v]); const g = [...por.values()], mix = []; while (g.some((x) => x.length)) for (const x of g) if (x.length) mix.push(x.shift().slice(0, 2));
    const v = viejas(k); out[k] = mix.length > 2 || !v?.length ? mix : v; console.log(`cámaras ${k}: ${mix.length}`);
  }
  return out;
}
if (process.argv[1]?.endsWith('tv-camaras.mjs')) {
  const UA = { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/126 Safari/537.36', 'Accept-Language': 'es-ES,es;q=0.9' };
  const r = await camaras(async (u) => { await new Promise((ok) => setTimeout(ok, 900)); const r = await fetch(u, { headers: UA, signal: AbortSignal.timeout(20000) }).catch(() => null); return r?.ok ? r.text() : ''; });
  fs.writeFileSync('scripts/canales/camaras.json', JSON.stringify(r)); for (const [k, l] of Object.entries(r)) console.log('##', k, '\n   ' + l.map((x) => x[1]).join('\n   '));
}
