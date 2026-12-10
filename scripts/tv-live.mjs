// Canales EN VIVO de Pato TV: solo señales oficiales y gratuitas que los propios canales públicos publican
// (nada de retransmisiones piratas). Se agregan o actualizan en public/seed/tv/channels.json.
// Uso: node scripts/tv-live.mjs
import fs from 'node:fs';
const LIVE = [
  { key: 'vivo-once', name: 'Canal Once (México) · en vivo', es: 'audio', title: 'Canal Once en vivo: cultura, documentales y programas infantiles', url: 'https://vivo.canaloncelive.tv/securepkgr3/oncemexico/playlist.m3u8' },
  { key: 'vivo-dw', name: 'DW Español · en vivo', es: 'audio', title: 'DW Español en vivo: documentales y noticias', url: 'https://dwamdstream104.akamaized.net/hls/live/2015530/dwstream104/master.m3u8' },
  { key: 'vivo-24h', name: '24 Horas RTVE · en vivo', es: 'audio', title: 'Canal 24 Horas de RTVE en vivo', url: 'https://rtvelivestream.rtve.es/rtvesec/24h/24h_main_dvr.m3u8' },
  { key: 'vivo-f24', name: 'France 24 Español · en vivo', es: 'audio', title: 'France 24 en español en vivo', url: 'https://live.france24.com/hls/live/2037220-b/F24_ES_HI_HLS/master_5000.m3u8' },
  { key: 'vivo-26', name: 'Canal 26 (Argentina) · en vivo', es: 'audio', title: 'Canal 26 en vivo desde Buenos Aires', url: 'https://stream-gtlc.telecentro.net.ar/hls/canal26hls/main.m3u8' },
  { key: 'vivo-rtn', name: 'RTN Neuquén · en vivo', es: 'audio', title: 'Radio y Televisión del Neuquén (canal público) en vivo', url: 'https://media.neuquen.gov.ar/rtn/television/media.m3u8' },
  { key: 'vivo-cgtn', name: 'CGTN Español · en vivo', es: 'audio', title: 'CGTN en español en vivo', url: 'https://espanol-liveali.cgtn.com/hls/LSveOGBaBw41Ea7ukkVAUdKQ220802LSTexu6xAuFH8VZNBLE1ZNEa220802cd/playlist.m3u8' },
  // canales oficiales y gratuitos de las propias cadenas o de plataformas FAST con licencia (con publicidad)
  {"key": "vivo-clan", "cat": "Infantil", "name": "Clan (RTVE) · dibujos", "es": "audio", "title": "Clan: dibujos animados y series infantiles de RTVE", "url": "https://rtvelivestream.rtve.es/rtvesec/clan/clan_main_dvr.m3u8"},
  {"key": "vivo-clan-int", "cat": "Infantil", "name": "Clan Internacional", "es": "audio", "title": "Clan Internacional: lo mejor de Clan para América", "url": "https://rtvelivestream-rtveplayplus.rtve.es/rtvesec/int/clan_int_main_1080.m3u8"},
  {"key": "vivo-13kids", "cat": "Infantil", "name": "13 Kids (Chile)", "es": "audio", "title": "13 Kids: dibujos y series para chicos", "url": "https://origin.dpsgo.com/ssai/event/LhHrVtyeQkKZ-Ye_xEU75g/master.m3u8"},
  {"key": "vivo-peques", "cat": "Infantil", "name": "Peques TV (Perú)", "es": "audio", "title": "Peques TV: programación infantil", "url": "https://live-evg7.tv360.bitel.com.pe/bitel/pequestv/playlist.m3u8"},
  {"key": "vivo-tvestar", "cat": "Series y clásicos", "name": "TVE Star · series", "es": "audio", "title": "TVE Star: series clásicas de Televisión Española", "url": "https://rtvelivestream-rtveplayplus.rtve.es/rtvesec/int/star_main_dvr_1080.m3u8"},
  {"key": "vivo-latclasicos", "cat": "Series y clásicos", "name": "Latina Clásicos (Perú)", "es": "audio", "title": "Latina Clásicos: series y programas de siempre", "url": "https://redirector.rudo.video/hls-video/plus226/latina2/latina2.smil/playlist.m3u8"},
  {"key": "vivo-tvn3", "cat": "Series y clásicos", "name": "TVN 3 Clásicos (Chile)", "es": "audio", "title": "TVN 3: clásicos de la televisión chilena", "url": "https://mdstrm.com/live-stream-playlist/5653641561b4eba30a7e4929.m3u8"},
  {"key": "vivo-13t", "cat": "Series y clásicos", "name": "13 Teleseries (Chile)", "es": "audio", "title": "13T: teleseries de Canal 13", "url": "https://origin.dpsgo.com/ssai/event/f4TrySe8SoiGF8Lu3EIq1g/master.m3u8"},
  {"key": "vivo-13humor", "cat": "Series y clásicos", "name": "13 Humor (Chile)", "es": "audio", "title": "13 Humor: comedia las 24 horas", "url": "https://origin.dpsgo.com/ssai/event/cKWySXKgSK-SzlJmESkOWw/master.m3u8"},
  {"key": "vivo-novelas", "cat": "Series y clásicos", "name": "Todo Novelas", "es": "audio", "title": "Todo Novelas: telenovelas en español", "url": "https://dtsszjrztq9ti.cloudfront.net/v1/master/3722c60a815c199d9c0ef36c5b73da68a62b09d1/cc-yshah5p4v45g1/ToDoNovelas_ES.m3u8"},
  {"key": "vivo-western", "cat": "Cine", "name": "Cine Western", "es": "audio", "title": "Cine Western: películas del Oeste dobladas", "url": "https://d2nq34q0i1r3la.cloudfront.net/v1/master/3722c60a815c199d9c0ef36c5b73da68a62b09d1/cc-awohw8g217ho8/CineWestern_ES.m3u8"},
  {"key": "vivo-friki", "cat": "Cine", "name": "Cine Friki", "es": "audio", "title": "Cine Friki: ciencia ficción, terror y aventuras de serie B", "url": "https://d2mr4fu91mjx9m.cloudfront.net/v1/master/3722c60a815c199d9c0ef36c5b73da68a62b09d1/cc-rb0tx75ojbc5u/CineFriki_ES.m3u8"},
  {"key": "vivo-historia", "cat": "Cultura y documentales", "name": "Historia", "es": "audio", "title": "Historia: documentales en español", "url": "https://d1k3vzh2ivy22k.cloudfront.net/Historia.m3u8"},
  {"key": "vivo-13c", "cat": "Cultura y documentales", "name": "13C Cultura (Chile)", "es": "audio", "title": "13C: cultura, viajes y documentales", "url": "https://origin.dpsgo.com/ssai/event/GI-9cp_bT8KcerLpZwkuhw/master.m3u8"},
  {"key": "vivo-cultura24", "cat": "Cultura y documentales", "name": "Cultura 24 (Perú)", "es": "audio", "title": "Cultura 24: arte, música y tradiciones", "url": "https://www.opencaster.com/resources/hls_stream/cultura24.m3u8"},
  {"key": "vivo-tyc", "cat": "Deportes", "name": "TyC Sports (Argentina)", "es": "audio", "title": "TyC Sports: fútbol, programas y resúmenes", "url": "https://amg26268-amg26268c14-freelivesports-emea-10267.playouts.now.amagi.tv/ts-us-e2-n2/playlist/amg26268-sportsstudio-tycsports-freelivesportsemea/playlist.m3u8"},
  {"key": "vivo-tdp", "cat": "Deportes", "name": "Teledeporte (RTVE)", "es": "audio", "title": "Teledeporte: deportes de RTVE", "url": "https://rtvelivestream.rtve.es/rtvesec/tdp/tdp_main.m3u8"},
  {"key": "vivo-azteca-dep", "cat": "Deportes", "name": "Azteca Deportes (México)", "es": "audio", "title": "Azteca Deportes Network", "url": "https://live-manifest.production-public.tubi.io/live/6bf131c3-d664-424c-93c9-49188a788980/playlist.m3u8"},
  {"key": "vivo-rmtv", "cat": "Deportes", "name": "Real Madrid TV", "es": "audio", "title": "Real Madrid TV: el canal oficial del club", "url": "https://rmtv.akamaized.net/hls/live/2043153/rmtv-es-web/master.m3u8"},
  {"key": "vivo-bicolor", "cat": "Deportes", "name": "Bicolor+ (Perú)", "es": "audio", "title": "Bicolor+: fútbol peruano", "url": "https://live-evg10.tv360.bitel.com.pe/bitel/bicolorfree_abr/playlist.m3u8"},
  {"key": "vivo-la1", "cat": "Noticias y canales públicos", "name": "La 1 (España)", "es": "audio", "title": "La 1 de Televisión Española", "url": "https://rtvelivestream.rtve.es/rtvesec/la1/la1_main_dvr.m3u8"},
  {"key": "vivo-la2", "cat": "Noticias y canales públicos", "name": "La 2 (España)", "es": "audio", "title": "La 2: cine clásico, documentales y cultura", "url": "https://rtvelivestream.rtve.es/rtvesec/la2/la2_main.m3u8"},
  {"key": "vivo-tvperu", "cat": "Noticias y canales públicos", "name": "TV Perú", "es": "audio", "title": "TV Perú: el canal público peruano", "url": "https://cdnhd3.iblups.net/hls/2ee85c7a0aff45d4b0f05552d81cadb07.m3u8"},
  {"key": "vivo-rpp", "cat": "Noticias y canales públicos", "name": "RPP TV (Perú)", "es": "audio", "title": "RPP TV: noticias", "url": "https://redirector.rudo.video/hls-video/567ffde3fa319fadf3419efda25619456231dfea/rpptv/rpptv.smil/playlist.m3u8"},
  {"key": "vivo-latnot", "cat": "Noticias y canales públicos", "name": "Latina Noticias (Perú)", "es": "audio", "title": "Latina Noticias las 24 horas", "url": "https://dai.google.com/linear/hls/event/oYQGDqEGTmGdHE_fz9oLlg/master.m3u8"},
  {"key": "vivo-telesur", "cat": "Noticias y canales públicos", "name": "teleSUR", "es": "audio", "title": "teleSUR: noticias de América Latina", "url": "https://mblenmain01.telesur.ultrabase.net/mblivev3/480p/playlist.m3u8"},
  {"key": "vivo-a24py", "cat": "Noticias y canales públicos", "name": "A24 (Paraguay)", "es": "audio", "title": "A24 Paraguay: noticias", "url": "https://a24-live.argosworkspace.com/a24/index.m3u8"},
  // más señales oficiales (canales gratis con publicidad de las propias cadenas y canales públicos)
  {"key": "vivo-metvtoons", "cat": "Infantil", "name": "MeTV Toons · dibujos clásicos en inglés", "es": "en", "title": "MeTV Toons: Looney Tunes, Popeye, Los Picapiedra y dibujos clásicos", "url": "https://sr-live-weigel1.akamaized.net/out/v1/0d1dbf29e64e47bc991796cc24fbeb97/index_2.m3u8"},
  {"key": "vivo-mrbean", "cat": "Infantil", "name": "Mr. Bean animado", "es": "mute", "title": "Mr. Bean, la serie animada, todo el día", "url": "https://d2t1w90tnft92.cloudfront.net/Mr_Bean_Animated.m3u8"},
  {"key": "vivo-amc", "cat": "Cine", "name": "AMC en Español", "es": "audio", "title": "AMC en Español: películas y series dobladas", "url": "https://amc-amcespanol-1-us.plex.wurl.tv/playlist.m3u8"},
  {"key": "vivo-canela", "cat": "Cine", "name": "Canela TV", "es": "audio", "title": "Canela TV: películas, series y novelas en español", "url": "https://d3cx6yargdnl7q.cloudfront.net/canelatv.m3u8"},
  {"key": "vivo-rcnmas", "cat": "Series y clásicos", "name": "RCN Más (Colombia)", "es": "audio", "title": "RCN Más: novelas y series clásicas de Colombia", "url": "https://rcntv-rcnmas-1-us.roku.wurl.tv/3000.m3u8"},
  {"key": "vivo-estrella", "cat": "Series y clásicos", "name": "Estrella TV", "es": "audio", "title": "Estrella TV: entretenimiento en español", "url": "https://d1accqs1infy2u.cloudfront.net/EstrellaTV.m3u8"},
  {"key": "vivo-imagen", "cat": "Series y clásicos", "name": "Imagen TV (México)", "es": "audio", "title": "Imagen Televisión: programas y series de México", "url": "https://igd-it-runtime.otteravision.com/igd/it/it.m3u8"},
  {"key": "vivo-argentinisima", "cat": "Cultura y documentales", "name": "Argentinísima Satelital", "es": "audio", "title": "Argentinísima: folclore y tradiciones argentinas", "url": "https://stream1.sersat.com/hls/argentinisima.m3u8"},
  {"key": "vivo-ilce", "cat": "Cultura y documentales", "name": "Canal 15 Summa Saberes (México)", "es": "audio", "title": "Summa Saberes: cultura y educación", "url": "https://live-ilce.ovp-vivaro.digital/ovp-origin-abr/ngrp:6359ef999f3fb_all/playlist.m3u8"},
  {"key": "vivo-bein", "cat": "Deportes", "name": "beIN Sports Xtra en Español", "es": "audio", "title": "beIN Sports Xtra: deportes en español", "url": "https://dc1644a9jazgj.cloudfront.net/beIN_Sports_Xtra_Espanol.m3u8"},
  {"key": "vivo-cnn", "cat": "Noticias y canales públicos", "name": "CNN en Español", "es": "audio", "title": "CNN en Español: noticias", "url": "https://amg00803-cnnfast-amg00803c3-lg-es-5477.playouts.now.amagi.tv/playlist.m3u8"},
  {"key": "vivo-euronews", "cat": "Noticias y canales públicos", "name": "Euronews en español", "es": "audio", "title": "Euronews: noticias de Europa y el mundo", "url": "https://cdn-euronews.akamaized.net/live/eds/euronews-es/25053/index.m3u8"},
  {"key": "vivo-telemax", "cat": "Noticias y canales públicos", "name": "Telemax (Argentina)", "es": "audio", "title": "Telemax: programación general", "url": "https://stream-gtlc.telecentro.net.ar/hls/telemaxhls/main.m3u8"},
  {"key": "vivo-canalsur", "cat": "Noticias y canales públicos", "name": "Canal Sur Andalucía", "es": "audio", "title": "Canal Sur: la televisión pública de Andalucía", "url": "https://dfk2a268yviz9.cloudfront.net/v1/master/3722c60a815c199d9c0ef36c5b73da68a62b09d1/cc-ddiii1m6jt6of/CanalSurAndaluciaES.m3u8"},
  {"key": "vivo-extremadura", "cat": "Noticias y canales públicos", "name": "Canal Extremadura", "es": "audio", "title": "Canal Extremadura: televisión pública", "url": "https://d2ymuyhevki1a1.cloudfront.net/wct-ddd2992e-86fc-4611-a491-7f392259e9ba/continuous/9be76611-d2cd-474d-bf19-ef702ba31b02/index.m3u8"},
  {"key": "vivo-etb2", "cat": "Noticias y canales públicos", "name": "ETB 2 (País Vasco)", "es": "audio", "title": "ETB 2: la televisión pública vasca en castellano", "url": "https://cdn1.etbon.eus/etb2/index.m3u8"},
  {"key":"vivo-squirrel","cat":"Cine","name":"Squirrel (España) · cine","es":"audio","title":"Squirrel: películas y series en español","url":"https://squirrel.cdn.plenitas.pro/squirrel-es/hls/master.m3u8"},
  {"key":"vivo-squirrel2","cat":"Series y clásicos","name":"Squirrel Series","es":"audio","title":"Squirrel 2: series en español","url":"https://squirrel.cdn.plenitas.pro/squirreldos/hls/master.m3u8"},
  {"key":"vivo-bomcine","cat":"Cine","name":"Bom Cine","es":"audio","title":"Bom Cine: películas en español","url":"https://squirrel.cdn.plenitas.pro/bomcine/hls/master.m3u8"},
  {"key":"vivo-mytime","cat":"Cine","name":"MyTime Movie Network","es":"audio","title":"MyTime: películas en español","url":"https://appletree-mytimespain-rakuten.amagi.tv/playlist.m3u8"},
  {"key":"vivo-runtime","cat":"Cine","name":"Runtime en Español","es":"audio","title":"Runtime: películas dobladas al español","url":"https://run-rt-uh-roku.otteravision.com/run/rt_uh/rt_uh.m3u8"},
  {"key":"vivo-popcorn","cat":"Cine","name":"Popcorn Central (México)","es":"audio","title":"Popcorn Central: cine en español","url":"https://oly-ftvpc.otteravision.com/oly/ftvpc/ftvpc.m3u8"},
  {"key":"vivo-bbcdrama","cat":"Series y clásicos","name":"BBC Drama en español","es":"audio","title":"BBC Drama: series británicas en español","url":"https://amg00793-amg00793c40-rakuten-es-5444.playouts.now.amagi.tv/playlist.m3u8"},
  {"key":"vivo-kanald","cat":"Series y clásicos","name":"Kanal D Drama","es":"audio","title":"Kanal D Drama: novelas turcas en español","url":"https://cdn-uw2-prod.tsv2.amagi.tv/linear/amg01602-themahqfrance-vivekanald-samsungspain/playlist.m3u8"},
  {"key":"vivo-canal22","cat":"Cultura y documentales","name":"Canal 22 (México)","es":"audio","title":"Canal 22: cultura, cine y arte de México","url":"https://5fc584f3f19c9.streamlock.net/canal22/smil:canal22.smil/playlist.m3u8"},
  {"key":"vivo-institucional","cat":"Cultura y documentales","name":"Canal Institucional (Colombia)","es":"audio","title":"Canal Institucional de RTVC","url":"https://streaming.rtvc.gov.co/TV_CanalInstitucional_live/smil:live.smil/playlist.m3u8"},
  {"key":"vivo-ucv","cat":"Cultura y documentales","name":"UCV TV (Chile)","es":"audio","title":"UCV TV: cultura desde Valparaíso","url":"https://unlimited2-cl-isp.dps.live/ucvtv2/ucvtv2.smil/playlist.m3u8"},
  {"key":"vivo-mexiquense","cat":"Cultura y documentales","name":"Mexiquense TV","es":"audio","title":"Mexiquense: televisión pública del Estado de México","url":"https://5e50264bd6766.streamlock.net/mexiquense/videomexiquense/playlist.m3u8"},
  {"key":"vivo-mega","cat":"Noticias y canales públicos","name":"Mega (Chile)","es":"audio","title":"Mega: la señal en vivo desde Chile","url":"https://pantera1-100gb-cl-movistar.dps.live/mega/mega.smil/playlist.m3u8"},
  {"key":"vivo-chv","cat":"Noticias y canales públicos","name":"Chilevisión","es":"audio","title":"Chilevisión en vivo","url":"https://redirector.dps.live/hls/chv/playlist.m3u8"},
  {"key":"vivo-azteca","cat":"Noticias y canales públicos","name":"Azteca Uno (México)","es":"audio","title":"Azteca Uno en vivo","url":"https://azt-oo.otteravision.com/out/v1/da53d7d388be437e92bf8f464018eb48/index.m3u8"},
  {"key":"vivo-latina","cat":"Noticias y canales públicos","name":"Latina (Perú)","es":"audio","title":"Latina Televisión en vivo","url":"https://redirector.rudo.video/hls-video/567ffde3fa319fadf3419efda25619456231dfea/latina/latina.smil/playlist.m3u8"},
  {"key":"vivo-ecuavisa","cat":"Noticias y canales públicos","name":"Ecuavisa (Ecuador)","es":"audio","title":"Ecuavisa en vivo","url":"https://dai.google.com/linear/hls/event/GyPkTVDZSXGhpOvxPK7m2g/master.m3u8"},
  {"key":"vivo-multimedios","cat":"Noticias y canales públicos","name":"Multimedios (México)","es":"audio","title":"Multimedios Monterrey en vivo","url":"https://mdstrm.com/live-stream-playlist/57b4dbf5dbbfc8f16bb63ce1.m3u8"},
  {"key":"vivo-milenio","cat":"Noticias y canales públicos","name":"Milenio Televisión","es":"audio","title":"Milenio: noticias de México","url":"https://mdstrm.com/live-stream-playlist/610178c7db32a4112d994650.m3u8"},
];
const F = 'public/seed/tv/channels.json';
const ch = JSON.parse(fs.readFileSync(F, 'utf8')).filter((c) => !c.live);
const ok = [];
for (const l of LIVE) {
  const r = await fetch(l.url, { signal: AbortSignal.timeout(15000) }).catch(() => null);
  if (!r?.ok) { console.log('✗', l.name, r?.status); continue; }
  ok.push({ key: l.key, name: l.name, es: l.es, live: true, cat: l.cat || 'Noticias y canales públicos', ads: Boolean(l.cat), items: [{ live: true, title: l.title, url: l.url, dur: 86400, year: null }] });
  console.log('✓', l.name);
}
// orden: en español, en vivo, sin palabras y subtitulados
const rank = (c) => (c.key.startsWith('fiesta-') ? -1 : c.es === 'audio' ? (c.live ? 2 : c.kids ? 0 : 1) : c.es === 'mute' ? (c.kids ? 3 : 4) : c.es === 'en' ? 5 : 6);
const out = [...ch, ...ok].sort((a, b) => rank(a) - rank(b)).map((c, i) => ({ ...c, n: i + 1 }));
fs.writeFileSync(F, JSON.stringify(out));
console.log(`Total: ${out.length} canales (${ok.length} en vivo)`);
