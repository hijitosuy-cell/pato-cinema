// La musiquita de la cortina («Pato TV»). Va por Web Audio y no por <audio>: así en el celular no le corta el sonido al canal.
// Cuatro grabaciones que se turnan: hombre, mujer, hombre, mujer (1 y 3 él, 2 y 4 ella)
let ctx, disco, nodo, ultima = 0, turno = (() => { try { return +localStorage.getItem('patotv:cortina') % 4 || 0; } catch { return 0; } })();
export const prepararMusica = () => { disco ??= fetch(`mascot/cortina-${turno + 1}.mp3`).then((r) => (r.ok ? r.arrayBuffer() : Promise.reject())).catch(() => { disco = null; }); };
/** Suena una vez. Al cambiar de canal, como mucho una cada tres minutos, para que no canse. Devuelve si sonó */
export async function sonarMusica(vol) {
  if (!vol || Date.now() - ultima < 180000) return false; ultima = Date.now();
  try {
    ctx ??= new (window.AudioContext || window.webkitAudioContext)(); if (ctx.state !== 'running') await Promise.race([ctx.resume(), new Promise((r) => setTimeout(r, 400))]);
    if (ctx.state !== 'running') { ultima = 0; return false; }
    prepararMusica(); let d = await disco; if (!d) { ultima = 0; return false; } if (d instanceof ArrayBuffer) { d = await ctx.decodeAudioData(d); disco = Promise.resolve(d); }
    if (Date.now() - ultima > 1500) { ultima = 0; return false; } // llegó tarde: ya se está viendo el programa
    const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = d; g.gain.value = vol * .6; s.connect(g).connect(ctx.destination); s.start(); nodo = { s, g }; turno = (turno + 1) % 4; disco = null; try { localStorage.setItem('patotv:cortina', turno); } catch {} setTimeout(prepararMusica, 6000); return true;
  } catch { return false; }
}
/** Se va apagando de a poco */
export function callarMusica(seg = 1.3) { if (!nodo) return; const { s, g } = nodo; nodo = null; try { g.gain.setTargetAtTime(0, ctx.currentTime, seg / 3); s.stop(ctx.currentTime + seg * 1.5); } catch {} }
