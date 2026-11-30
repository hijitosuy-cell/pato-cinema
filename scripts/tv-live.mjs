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
];
const F = 'public/seed/tv/channels.json';
const ch = JSON.parse(fs.readFileSync(F, 'utf8')).filter((c) => !c.live);
const ok = [];
for (const l of LIVE) {
  const r = await fetch(l.url, { signal: AbortSignal.timeout(15000) }).catch(() => null);
  if (!r?.ok) { console.log('✗', l.name, r?.status); continue; }
  ok.push({ key: l.key, name: l.name, es: l.es, live: true, items: [{ live: true, title: l.title, url: l.url, dur: 86400, year: null }] });
  console.log('✓', l.name);
}
// orden: en español, en vivo, sin palabras y subtitulados
const rank = (c) => (c.es === 'audio' ? (c.live ? 2 : c.kids ? 0 : 1) : c.es === 'mute' ? (c.kids ? 3 : 4) : 5);
const out = [...ch, ...ok].sort((a, b) => rank(a) - rank(b)).map((c, i) => ({ ...c, n: i + 1 }));
fs.writeFileSync(F, JSON.stringify(out));
console.log(`Total: ${out.length} canales (${ok.length} en vivo)`);
