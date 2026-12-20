import React, { useEffect, useRef, useState } from 'react';
import PATO_MINI from '../lib/pato-fab.js';
import { Ico } from './icons.jsx';
import { RAPIDAS, saludo } from '../lib/charla.js';

// Charlar con Pato desde el control: como una llamada (hablás y te contesta en voz alta, sin tocar nada),
// como un audio de WhatsApp (tocá el micrófono y después «Enviar», o mantenelo apretado y soltá) o escribiendo.
// Lo que propone aparece también en la tele.
const elSR = () => (typeof window !== 'undefined' && (window.SpeechRecognition || window.webkitSpeechRecognition)) || null;
const vibrar = (n = 12) => { try { navigator.vibrate?.(n); } catch {} };
let vozElegida = null;
const voz = () => {
  if (vozElegida) return vozElegida; let l = []; try { l = speechSynthesis.getVoices() || []; } catch {}
  vozElegida = ['es-UY', 'es-AR', 'es-419', 'es-US', 'es-MX', 'es-CO', 'es-CL', 'es-ES'].map((x) => l.find((v) => v.lang?.replace('_', '-') === x)).find(Boolean) || l.find((v) => /^es/i.test(v.lang)) || null;
  return vozElegida;
};
const paraDecir = (t) => String(t || '').replace(/[«»"*_#]/g, '').replace(/·/g, ',');
const ERR_VOZ = { network: 'No tengo conexión para entenderte la voz. Probá de nuevo o escribime.', 'audio-capture': 'No encuentro el micrófono del celular.', 'language-not-supported': 'Este celular no entiende la voz en español. Escribime.' };

export default function CharlaPato({ mandar, respuesta, onCerrar }) {
  const SR = elSR();
  const [msgs, setMsgs] = useState(() => [{ de: 'pato', t: saludo() }]);
  const [sug, setSug] = useState([]);
  const [rapidas, setRapidas] = useState(true);
  const [txt, setTxt] = useState('');
  const [llamada, setLlamada] = useState(false);
  const [modo, setModo] = useState(''); // '' | 'oye' (llamada escuchando) | 'graba' (audio) | 'habla'
  const [parcial, setParcial] = useState('');
  const [pensando, setPensando] = useState(false);
  const [ia, setIa] = useState(null);
  const [segs, setSegs] = useState(0);
  const R = useRef({ rec: null, llam: false, graba: false, acum: '', ses: '', silencios: 0, ultimo: 0, nueva: true, apretadoEn: 0, espera: null, perro: null, reloj: null }).current;
  const lista = useRef();
  const pato = (t) => setMsgs((m) => [...m, { de: 'pato', t }]);

  useEffect(() => () => { R.llam = false; R.graba = false; try { R.rec?.abort(); } catch {} try { speechSynthesis.cancel(); } catch {} clearTimeout(R.espera); clearTimeout(R.perro); clearInterval(R.reloj); mandar({ c: 'charla-cerrar' }); }, []);
  useEffect(() => { try { speechSynthesis.getVoices(); speechSynthesis.onvoiceschanged = () => { vozElegida = null; }; } catch {} }, []);
  useEffect(() => { lista.current?.scrollTo({ top: 1e6, behavior: 'smooth' }); }, [msgs, pensando, parcial, sug]);

  // hablar en voz alta; si el celular no avisa que terminó (pasa en Android), se sigue igual al rato
  const decir = (t, luego) => {
    clearTimeout(R.perro); let listo = false; const fin = () => { if (listo) return; listo = true; clearTimeout(R.perro); setModo((m) => (m === 'habla' ? '' : m)); luego && setTimeout(luego, 350); };
    try {
      speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(paraDecir(t)); const v = voz(); if (v) u.voice = v; u.lang = v?.lang || 'es-ES'; u.rate = 1.03;
      u.onstart = () => setModo('habla'); u.onend = fin; u.onerror = fin;
      speechSynthesis.speak(u); R.perro = setTimeout(fin, Math.max(3000, paraDecir(t).length * 85) + 3000);
    } catch { fin(); }
  };

  // lo que contesta la tele
  const recibir = (r) => {
    if (!r) return;
    if (r.pensando) { setPensando(true); return; }
    if (r.id === R.ultimo) return;
    R.ultimo = r.id; clearTimeout(R.espera); setPensando(false); setIa(r.ia);
    pato(r.corto || r.dice); setSug(r.sug || []); setRapidas(!!r.rapidas);
    if (r.ir) vibrar([20, 40, 20]);
    if (R.llam) decir(r.dice, () => { if (r.fin) colgar(); else if (R.llam) escuchar(); });
  };
  const recibirR = useRef(recibir); recibirR.current = recibir;
  useEffect(() => { recibir(respuesta); }, [respuesta]);
  useEffect(() => { const f = (e) => recibirR.current(e.detail); addEventListener('pato-charla', f); return () => removeEventListener('pato-charla', f); }, []);

  const enviar = (t) => {
    t = String(t || '').replace(/\s+/g, ' ').trim(); if (!t) return;
    setMsgs((m) => [...m, { de: 'yo', t }]); setTxt(''); setParcial(''); setRapidas(false); setPensando(true);
    mandar({ c: 'charla', t, nueva: R.nueva }); R.nueva = false;
    clearTimeout(R.espera);
    R.espera = setTimeout(() => { setPensando(false); const a = 'La tele no me contesta. Fijate que esté prendida y con Pato TV abierto.'; pato(a); if (R.llam) decir(a, () => R.llam && escuchar()); }, 40000);
  };

  // una sesión de reconocimiento; el celular la corta solo cuando hacés silencio, así que al grabar se vuelve a abrir
  const abrir = () => {
    try { R.rec?.abort(); } catch {}
    const r = new (elSR())(); R.rec = r; R.ses = '';
    r.lang = 'es-UY'; r.interimResults = true; r.continuous = false; r.maxAlternatives = 1;
    r.onresult = (e) => { let x = ''; for (let i = 0; i < e.results.length; i++) x += e.results[i][0].transcript + ' '; R.ses = x.trim(); setParcial((R.acum + ' ' + R.ses).trim()); };
    r.onerror = (e) => {
      if (e.error === 'not-allowed' || e.error === 'service-not-allowed') { R.llam = false; R.graba = false; setLlamada(false); setModo(''); clearInterval(R.reloj); pato('No me dejaron usar el micrófono. Tocá el candado de arriba, permití el micrófono y probá de nuevo, o escribime.'); }
      else if (ERR_VOZ[e.error]) { R.graba = false; setModo(''); clearInterval(R.reloj); pato(ERR_VOZ[e.error]); }
    };
    r.onend = () => {
      if (R.rec !== r) return;
      R.acum = (R.acum + ' ' + R.ses).trim(); R.ses = '';
      if (R.graba) { setTimeout(() => { if (R.graba && R.rec === r) abrir(); }, 120); return; } // sigue grabando
      R.rec = null; const t = R.acum; R.acum = ''; setParcial('');
      if (modoR.current === 'graba-enviar') { setModo(''); if (t) enviar(t); else pato('No te escuché nada. Probá de nuevo, más cerca del celular.'); return; }
      if (!R.llam) { setModo(''); return; }
      if (t) { R.silencios = 0; setModo(''); enviar(t); return; }
      R.silencios++;
      if (R.silencios >= 3) decir('Te dejo tranquilo. Cuando quieras, me llamás de nuevo.', colgar);
      else if (R.silencios === 2) decir('¿Seguís ahí? Decime qué querés ver.', () => R.llam && escuchar());
      else escuchar();
    };
    try { r.start(); } catch { setTimeout(() => { if (R.rec === r) try { r.start(); } catch {} }, 300); }
  };
  const modoR = useRef(''); const ponerModo = (m) => { modoR.current = m; setModo(m === 'graba-enviar' ? 'graba' : m); };

  // llamada: Pato habla, después escucha una frase, la manda y espera la respuesta
  const escuchar = () => { if (!SR || !R.llam) return; try { speechSynthesis.cancel(); } catch {} R.graba = false; R.acum = ''; ponerModo('oye'); vibrar(); abrir(); };
  const llamar = () => {
    if (!SR) return; vibrar(25); cancelarAudio(); R.llam = true; R.silencios = 0; setLlamada(true);
    const t = msgs.length > 1 ? '¡Acá estoy! ¿Qué querés ver?' : msgs[0].t; if (msgs.length > 1) pato(t);
    decir(t, () => R.llam && escuchar());
  };
  function colgar() { R.llam = false; setLlamada(false); ponerModo(''); setParcial(''); clearTimeout(R.perro); try { R.rec?.abort(); } catch {} R.rec = null; R.acum = ''; try { speechSynthesis.cancel(); } catch {} }

  // audio tipo WhatsApp
  const grabar = () => {
    if (!SR || R.llam || R.graba) return; try { speechSynthesis.cancel(); } catch {}
    R.graba = true; R.acum = ''; setParcial(''); ponerModo('graba'); vibrar(20); setSegs(0);
    clearInterval(R.reloj); const t0 = Date.now(); R.reloj = setInterval(() => { const s = Math.floor((Date.now() - t0) / 1000); setSegs(s); if (s >= 60) mandarAudio(); }, 250);
    abrir();
  };
  function mandarAudio() {
    if (!R.graba) return; R.graba = false; clearInterval(R.reloj); vibrar(15); ponerModo('graba-enviar');
    const r = R.rec; if (r) { try { r.stop(); } catch {} setTimeout(() => { if (R.rec === r) { r.onend?.(); } }, 1500); } else { const t = R.acum; R.acum = ''; setParcial(''); setModo(''); if (t) enviar(t); }
  }
  function cancelarAudio() { if (!R.graba && modoR.current !== 'graba-enviar') return; R.graba = false; clearInterval(R.reloj); ponerModo(''); const r = R.rec; R.rec = null; try { r?.abort(); } catch {} R.acum = ''; setParcial(''); }
  // tocar y soltar rápido: queda grabando hasta «Enviar»; mantener apretado y soltar: se manda al soltar
  const microAbajo = (e) => { e.preventDefault(); R.apretadoEn = Date.now(); addEventListener('pointerup', microArriba, { once: true }); addEventListener('pointercancel', microArriba, { once: true }); grabar(); };
  function microArriba() { if (!R.apretadoEn) return; const largo = Date.now() - R.apretadoEn > 700; R.apretadoEn = 0; if (largo) mandarAudio(); }

  const grabando = modo === 'graba';
  const estado = llamada ? (modo === 'oye' ? 'Te escucho…' : modo === 'habla' ? 'Hablando…' : pensando ? 'Pensando…' : 'En llamada') : grabando ? 'Grabando tu audio…' : ia ? 'Con inteligencia artificial' : 'Te ayuda a elegir qué mirar';
  return (
    <div className="mando-lista charla-pato" role="dialog" aria-label="Charlar con Pato">
      <header>
        <img src={PATO_MINI} alt="" className="charla-cara" />
        <span className="charla-quien"><b>Pato</b><small>{estado}</small></span>
        <button onClick={() => { colgar(); cancelarAudio(); onCerrar(); }} aria-label="Cerrar la charla"><Ico name="X" size={20} /></button>
      </header>
      <ul ref={lista} className="charla-msgs">
        {msgs.map((m, i) => <li key={i} className={m.de}>{m.t}</li>)}
        {parcial && <li className="yo parcial">{parcial}</li>}
        {pensando && <li className="pato pensando"><i /><i /><i /></li>}
        {!!sug.length && <li className="charla-sug">{sug.map(([k, n, name, foto, ahora], i) => (
          <button key={k} onClick={() => { vibrar(); mandar({ c: 'pick', key: k }); setMsgs((m) => [...m, { de: 'yo', t: `Poné el ${n}` }]); }}>
            <span className="foto">{foto ? <img src={foto} alt="" loading="lazy" /> : <Ico name="Tv" size={20} />}<i>{i + 1}</i></span>
            <span className="txt"><b>{n}</b> {name}{ahora && <small>{ahora}</small>}</span>
          </button>))}</li>}
      </ul>
      {rapidas && !llamada && !grabando && <nav className="charla-rapidas" aria-label="Ideas para decirle">{RAPIDAS.map((x) => <button key={x} onClick={() => enviar(x)}>{x}</button>)}</nav>}
      {llamada ? <div className="charla-llamada">
          <span className={'onda' + (modo === 'oye' ? ' oye' : modo === 'habla' ? ' habla' : '')}><img src={PATO_MINI} alt="" /></span>
          <small>{modo === 'oye' ? 'Hablá ahora' : modo === 'habla' ? 'Pato está hablando' : pensando ? 'Pato está pensando' : ''}</small>
          <button className="colgar" onClick={colgar} aria-label="Cortar la llamada"><Ico name="PhoneOff" size={26} /></button>
        </div>
        : grabando ? <div className="charla-grabando">
          <button type="button" className="cancelar" onClick={cancelarAudio} aria-label="Borrar el audio"><Ico name="Trash2" size={22} /></button>
          <span className="tiempo"><i />{Math.floor(segs / 60)}:{String(segs % 60).padStart(2, '0')}</span>
          <button type="button" className="enviar" onClick={mandarAudio} aria-label="Enviar el audio"><Ico name="Send" size={22} /><span>Enviar</span></button>
        </div>
        : <form className="charla-abajo" onSubmit={(e) => { e.preventDefault(); enviar(txt); }}>
          {SR && <button type="button" className="llamar" onClick={llamar} aria-label="Llamar a Pato y hablarle"><Ico name="Phone" size={22} /></button>}
          <input value={txt} onChange={(e) => setTxt(e.target.value)} placeholder="Decile qué querés ver…" enterKeyHint="send" aria-label="Escribile a Pato" />
          {txt.trim() || !SR ? <button type="submit" className="enviar" aria-label="Mandar"><Ico name="Send" size={22} /></button>
            : <button type="button" className="micro" onPointerDown={microAbajo} onContextMenu={(e) => e.preventDefault()} aria-label="Mandarle un audio a Pato"><Ico name="Mic" size={24} /></button>}
        </form>}
      {!llamada && !grabando && SR && <p className="charla-ayuda">Tocá <Ico name="Phone" size={13} /> para hablarle como en una llamada, o <Ico name="Mic" size={13} /> para mandarle un audio.</p>}
      {!SR && <p className="charla-ayuda">Este navegador no entiende la voz: escribile a Pato. En Chrome sí podés hablarle.</p>}
    </div>
  );
}
