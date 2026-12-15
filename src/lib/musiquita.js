// La musiquita de la cortina («Pato TV»). Va por Web Audio y no por <audio>: así en el celular no le corta el sonido al canal.
// Cuatro grabaciones que se turnan: hombre, mujer, hombre, mujer (1 y 3 él, 2 y 4 ella)
let ctx, disco, nodo, ultima = 0, turno = (() => { try { return +localStorage.getItem('patotv:cortina') % 4 || 0; } catch { return 0; } })();
export const prepararMusica = () => { disco ??= fetch(`mascot/cortina-${turno + 1}.mp3`).then((r) => (r.ok ? r.arrayBuffer() : Promise.reject())).catch(() => { disco = null; }); };
/** Suena una vez. Al cambiar de canal, como mucho una cada tres minutos, para que no canse. Devuelve si sonó */
export async function sonarMusica(vol, estilo = {}) {
  if (!vol || Date.now() - ultima < 180000) return false; ultima = Date.now();
  try {
    ctx ??= new (window.AudioContext || window.webkitAudioContext)(); if (ctx.state !== 'running') await Promise.race([ctx.resume(), new Promise((r) => setTimeout(r, 400))]);
    if (ctx.state !== 'running') { ultima = 0; return false; }
    prepararMusica(); let d = await disco; if (!d) { ultima = 0; return false; } if (d instanceof ArrayBuffer) { d = await ctx.decodeAudioData(d); disco = Promise.resolve(d); }
    if (Date.now() - ultima > 1500) { ultima = 0; return false; } // llegó tarde: ya se está viendo el programa
    const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = d; g.gain.value = vol * .6; g.connect(ctx.destination); vestir(s, g, estilo.tema, estilo.navidad, vol); s.start(ctx.currentTime + (DEMORA[estilo.tema] || 0)); nodo = { s, g }; turno = (turno + 1) % 4; disco = null; try { localStorage.setItem('patotv:cortina', turno); } catch {} setTimeout(prepararMusica, 6000); return true;
  } catch { return false; }
}
/** Se va apagando de a poco */
export function callarMusica(seg = 1.3) { if (!nodo) return; const { s, g } = nodo; nodo = null; try { g.gain.setTargetAtTime(0, ctx.currentTime, seg / 3); s.stop(ctx.currentTime + seg * 1.5); } catch {} }

// --- El «Pato TV» con el estilo del bloque: la misma voz, pasada por otro «aparato», y un fondo hecho acá mismo ---
const DEMORA = { futbol: .55, dibujos: .35, noticias: .5 };
const nota = (f, t, dur, vol, tipo = 'triangle', dest) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = tipo; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .012); g.gain.exponentialRampToValueAtTime(.0008, t + dur); o.connect(g).connect(dest); o.start(t); o.stop(t + dur + .05); };
const ruido = (seg) => { const b = ctx.createBuffer(1, ctx.sampleRate * seg, ctx.sampleRate), x = b.getChannelData(0); for (let i = 0; i < x.length; i++) x[i] = Math.random() * 2 - 1; return b; };
const conRuido = (t, seg, vol, filtro, frec, q = 1, dest, sube = .02) => { const n = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); n.buffer = ruido(seg); f.type = filtro; f.frequency.value = frec; f.Q.value = q; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + sube); g.gain.exponentialRampToValueAtTime(.0008, t + seg); n.connect(f).connect(g).connect(dest); n.start(t); n.stop(t + seg); };
const hz = (m) => 440 * 2 ** ((m - 69) / 12);
function vestir(voz, salida, tema, navidad, vol) {
  const t = ctx.currentTime + .02, fondo = ctx.createGain(); fondo.gain.value = vol * .35; fondo.connect(ctx.destination); let ent = salida;
  if (tema === 'mudo') { // disco de pasta: sin graves ni agudos, con chasquidos y un piano de bar
    const a = ctx.createBiquadFilter(), b = ctx.createBiquadFilter(); a.type = 'highpass'; a.frequency.value = 450; b.type = 'lowpass'; b.frequency.value = 2600; a.connect(b).connect(salida); ent = a;
    for (let i = 0; i < 40; i++) conRuido(t + Math.random() * 3, .01, .5, 'highpass', 3000, 1, fondo, .001);
    conRuido(t, 3.2, .05, 'bandpass', 1200, .7, fondo, .3);
    [72, 76, 79, 76, 77, 74, 71, 72].forEach((m, i) => { nota(hz(m), t + .9 + i * .16, .35, .22, 'triangle', fondo); nota(hz(m) * 1.004, t + .9 + i * .16, .35, .1, 'square', fondo); });
    [48, 55, 52, 55].forEach((m, i) => nota(hz(m), t + .9 + i * .32, .3, .2, 'triangle', fondo));
  } else if (tema === 'futbol') { // silbato del árbitro y la tribuna que se levanta
    [0, .22].forEach((d) => { const o = ctx.createOscillator(), l = ctx.createOscillator(), lg = ctx.createGain(), g = ctx.createGain(); o.frequency.value = 2900; l.frequency.value = 38; lg.gain.value = 140; l.connect(lg).connect(o.frequency); g.gain.setValueAtTime(0, t + d); g.gain.linearRampToValueAtTime(.12, t + d + .02); g.gain.setValueAtTime(.12, t + d + .14); g.gain.linearRampToValueAtTime(0, t + d + .18); o.connect(g).connect(fondo); o.start(t + d); l.start(t + d); o.stop(t + d + .2); l.stop(t + d + .2); });
    conRuido(t + .4, 3.4, .5, 'bandpass', 900, .5, fondo, 1.2);
  } else if (tema === 'dibujos') { // un resorte que sube y la voz más aguda
    voz.playbackRate.value = 1.12; const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(220, t); o.frequency.exponentialRampToValueAtTime(880, t + .3); g.gain.setValueAtTime(.25, t); g.gain.exponentialRampToValueAtTime(.001, t + .35); o.connect(g).connect(fondo); o.start(t); o.stop(t + .4);
    [79, 84].forEach((m, i) => nota(hz(m), t + 1.5 + i * .12, .3, .2, 'square', fondo));
  } else if (tema === 'terror') { // más lenta, con eco y un zumbido grave
    voz.playbackRate.value = .86; const e = ctx.createDelay(), r = ctx.createGain(); e.delayTime.value = .33; r.gain.value = .45; salida.connect(e).connect(r).connect(e); r.connect(ctx.destination);
    nota(hz(31), t, 3.5, .5, 'sawtooth', fondo); nota(hz(31) * 1.01, t, 3.5, .4, 'sawtooth', fondo);
  } else if (tema === 'musica') { // con eco de estudio y un bombo
    const e = ctx.createDelay(), r = ctx.createGain(); e.delayTime.value = .25; r.gain.value = .3; salida.connect(e).connect(r).connect(e); r.connect(ctx.destination);
    for (let i = 0; i < 6; i++) { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.setValueAtTime(120, t + i * .48); o.frequency.exponentialRampToValueAtTime(45, t + i * .48 + .15); g.gain.setValueAtTime(.6, t + i * .48); g.gain.exponentialRampToValueAtTime(.001, t + i * .48 + .25); o.connect(g).connect(fondo); o.start(t + i * .48); o.stop(t + i * .48 + .3); }
  } else if (tema === 'noticias') { // la cortinita del noticiero
    [81, 81, 88].forEach((m, i) => nota(hz(m), t + i * .14, .4, .18, 'sine', fondo)); nota(hz(57), t, 2.2, .25, 'sawtooth', fondo);
  } else if (tema === 'cine') { // redoble y acorde de estreno
    for (let i = 0; i < 18; i++) conRuido(t + i * .045, .05, .35 * (i / 18), 'bandpass', 1800, 1, fondo, .003);
    [60, 64, 67, 72].forEach((m) => nota(hz(m), t + .85, 1.8, .12, 'sawtooth', fondo));
  } else if (tema === 'coleccion') { // cajita de música
    [84, 88, 91, 96, 91, 88].forEach((m, i) => nota(hz(m), t + .6 + i * .2, .6, .14, 'sine', fondo));
  } else if (tema === 'docu') { // un colchón de cuerdas
    [50, 57, 62, 66].forEach((m) => nota(hz(m), t, 3, .08, 'sawtooth', fondo));
  } else if (Math.random() < .35) { // a veces, como cantadito: unas notas arriba de la voz
    [72, 76, 79, 84].forEach((m, i) => nota(hz(m), t + .3 + i * .22, .5, .1, 'sine', fondo));
  }
  if (navidad && tema !== 'mudo' && tema !== 'terror') { // cascabeles y campanita
    for (let i = 0; i < 16; i++) conRuido(t + i * .18 + (i % 2) * .05, .12, .35, 'highpass', 6500, 1, fondo, .003);
    [83, 81, 79, 81, 83].forEach((m, i) => { nota(hz(m), t + 1.4 + i * .2, 1, .1, 'sine', fondo); nota(hz(m) * 2.76, t + 1.4 + i * .2, .4, .03, 'sine', fondo); });
  }
  voz.connect(ent);
}
