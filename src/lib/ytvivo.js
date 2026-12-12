// ¿Este canal de YouTube está transmitiendo ahora? Se le pregunta al reproductor oficial incrustado, escondido y en silencio.
// Devuelve { id, title } si está en vivo, null si no, o undefined si no respondió.
function preguntar(canal, arrancar, ms) {
  return new Promise((ok) => {
    const f = document.createElement('iframe'); f.allow = 'autoplay'; f.tabIndex = -1; f.setAttribute('aria-hidden', 'true');
    f.style.cssText = 'position:fixed;left:0;bottom:0;width:200px;height:120px;border:0;opacity:.01;pointer-events:none;z-index:-1';
    f.src = `https://www.youtube-nocookie.com/embed/${/^UC[\w-]{22}$/.test(canal) ? `live_stream?channel=${canal}&` : `${canal}?`}mute=1&playsinline=1&enablejsapi=1&autoplay=${arrancar ? 1 : 0}&origin=${encodeURIComponent(location.origin)}`;
    let fin = false, t, espera = false; // espera: hay un directo programado que todavía no empezó
    const chau = (r) => { if (fin) return; fin = true; clearTimeout(t); removeEventListener('message', oir); f.remove(); ok(r); };
    const oir = (e) => {
      if (e.source !== f.contentWindow) return; let d; try { d = JSON.parse(e.data); } catch { return; }
      if (d.event === 'onError') return chau(null);
      const v = d.info?.videoData; if (!v?.video_id) return;
      if (v.errorCode) return chau(null);
      if (arrancar && v.isLive === false && d.info.currentTime > 0) return chau(null); // es la grabación de un directo que ya terminó
      if (arrancar && v.isLive && !v.isManifestless && !(d.info.currentTime > 0)) { espera = true; return; }
      if (v.video_id !== 'live_stream' && (arrancar ? v.isLive : v.title)) chau({ id: v.video_id, title: v.title });
    };
    addEventListener('message', oir); t = setTimeout(() => chau(espera ? null : undefined), ms);
    f.onload = () => [0, 500, 1200, 2500].forEach((x) => setTimeout(() => f.contentWindow?.postMessage(JSON.stringify({ event: 'listening', id: 'v', channel: 'widget' }), '*'), x));
    document.body.append(f);
  });
}
// primero sin reproducir (liviano); si hay algo, se confirma que ya empezó y no es un directo programado
// «canal» puede ser también un video puntual: dice si ESE directo está pasando ahora
export async function probarVivo(canal) {
  if (!/^UC[\w-]{22}$/.test(canal)) return preguntar(canal, true, 10000);
  const r = await preguntar(canal, false, 7000); if (!r) return r;
  return (await preguntar(canal, true, 9000)) || null;
}
