// ¿Este canal de YouTube está transmitiendo ahora? Se le pregunta al reproductor oficial incrustado, escondido y en silencio.
// Devuelve { id, title } si está en vivo, null si no, o undefined si no respondió.
// Cada pregunta abre un reproductor escondido, y en un celular varios juntos traban el canal que se está mirando:
// van de a pocos y, mientras un canal está cargando, esperan.
const CUPO = matchMedia('(pointer: coarse)').matches || (navigator.deviceMemory || 8) <= 4 ? 1 : 3;
let usados = 0, cargaHasta = 0; const fila = [];
const seguir = () => { while (fila.length && usados < CUPO) { const d = cargaHasta - Date.now(); if (d > 0) { setTimeout(seguir, d + 50); return; } usados++; fila.shift()(); } };
/** La tele avisa que está cargando un canal (y cuando ya arrancó): nunca frena las preguntas más de 12 segundos */
export function cargando(si) { cargaHasta = si ? Date.now() + 12000 : Math.min(cargaHasta, Date.now() + 1500); if (!si) setTimeout(seguir, 1600); }
const conTurno = async (f) => { await new Promise((ok) => { fila.push(ok); seguir(); }); try { return await f(); } finally { usados--; seguir(); } };
const preguntar = (...a) => conTurno(() => preguntarYa(...a));
const listaDeVivos = (...a) => conTurno(() => listaYa(...a));
function preguntarYa(canal, arrancar, ms) {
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
      if (arrancar && v.isLive === false && d.info.currentTime > 0) { if (v.video_id.length === 11) termino(v.video_id); return chau(null); } // es la grabación de un directo que ya terminó
      if (arrancar && v.isLive && !v.isManifestless && !(d.info.currentTime > 0)) { espera = true; return; }
      if (v.video_id !== 'live_stream' && (arrancar ? v.isLive : v.title)) chau({ id: v.video_id, title: v.title });
    };
    addEventListener('message', oir); t = setTimeout(() => chau(espera ? null : undefined), ms);
    f.onload = () => [0, 500, 1200, 2500].forEach((x) => setTimeout(() => f.contentWindow?.postMessage(JSON.stringify({ event: 'listening', id: 'v', channel: 'widget' }), '*'), x));
    document.body.append(f);
  });
}
// Los directos de una cuenta, del más nuevo al más viejo (arriba pueden estar los programados). Preguntar por la cuenta sola no alcanza:
// cuando tiene dos transmisiones cargadas YouTube contesta que no hay nada
function listaYa(canal, ms = 8000) {
  return new Promise((ok) => {
    const f = document.createElement('iframe'); f.tabIndex = -1; f.setAttribute('aria-hidden', 'true');
    f.style.cssText = 'position:fixed;left:0;bottom:0;width:200px;height:120px;border:0;opacity:.01;pointer-events:none;z-index:-1';
    f.src = `https://www.youtube-nocookie.com/embed/videoseries?list=UULV${canal.slice(2)}&mute=1&playsinline=1&enablejsapi=1&autoplay=0&origin=${encodeURIComponent(location.origin)}`;
    let fin = false, t; const chau = (r) => { if (fin) return; fin = true; clearTimeout(t); removeEventListener('message', oir); f.remove(); ok(r); };
    const oir = (e) => { if (e.source !== f.contentWindow) return; let d; try { d = JSON.parse(e.data); } catch { return; } if (d.event === 'onError') return chau(null); if (d.info?.playlist?.length) chau(d.info.playlist); };
    addEventListener('message', oir); t = setTimeout(() => chau(undefined), ms);
    f.onload = () => [0, 500, 1200, 2500].forEach((x) => setTimeout(() => f.contentWindow?.postMessage(JSON.stringify({ event: 'listening', id: 'v', channel: 'widget' }), '*'), x));
    document.body.append(f);
  });
}
// los directos que ya terminaron no se vuelven a preguntar nunca más en este aparato
const FIN = 'patotv:terminados'; const terminados = new Set((() => { try { return JSON.parse(localStorage.getItem(FIN) || '[]'); } catch { return []; } })());
const termino = (id) => { terminados.add(id); try { localStorage.setItem(FIN, JSON.stringify([...terminados].slice(-900))); } catch {} };
// «canal» puede ser también un video puntual: dice si ESE directo está pasando ahora
export async function probarVivo(canal) {
  if (!/^UC[\w-]{22}$/.test(canal)) return terminados.has(canal) ? null : preguntar(canal, true, 10000);
  const l = await listaDeVivos(canal); if (!l) return l === null ? null : undefined;
  let sin = false, viejos = 0;
  for (const id of l.slice(0, 6)) {
    if (viejos > 1) break; if (terminados.has(id)) { viejos++; continue; }
    const r = await preguntar(id, true, 9000); if (r) return r; if (r === undefined) sin = true; if (terminados.has(id)) viejos++;
  }
  return sin ? undefined : null;
}
