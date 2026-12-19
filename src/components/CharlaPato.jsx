import React, { useEffect, useRef, useState } from 'react';
import PATO_MINI from '../lib/pato-fab.js';
import { Ico } from './icons.jsx';
import { RAPIDAS, saludo } from '../lib/charla.js';

// Charlar con Pato desde el control: como una llamada (hablás y te contesta en voz alta, sin tocar nada),
// como un audio de WhatsApp (mantené apretado el micrófono) o escribiendo. Lo que propone aparece también en la tele.
const SR = typeof window !== 'undefined' && (window.SpeechRecognition || window.webkitSpeechRecognition);
const vibrar = (n = 12) => { try { navigator.vibrate?.(n); } catch {} };
let vozElegida = null;
const voz = () => {
  if (vozElegida) return vozElegida; const l = speechSynthesis.getVoices?.() || [];
  vozElegida = ['es-UY', 'es-AR', 'es-419', 'es-US', 'es-MX', 'es-CO', 'es-CL', 'es-ES'].map((x) => l.find((v) => v.lang?.replace('_', '-') === x)).find(Boolean) || l.find((v) => /^es/i.test(v.lang)) || null;
  return vozElegida;
};
// la voz no lee los números de canal como «uno, dos…» raros ni los símbolos
const paraDecir = (t) => t.replace(/[«»"*_#]/g, '').replace(/·/g, ',');

export default function CharlaPato({ mandar, respuesta, onCerrar }) {
  const [msgs, setMsgs] = useState(() => [{ de: 'pato', t: saludo() }]);
  const [sug, setSug] = useState([]);
  const [rapidas, setRapidas] = useState(true);
  const [txt, setTxt] = useState('');
  const [llamada, setLlamada] = useState(false);
  const [oyendo, setOyendo] = useState(false);
  const [parcial, setParcial] = useState('');
  const [pensando, setPensando] = useState(false);
  const [hablando, setHablando] = useState(false);
  const [ia, setIa] = useState(null);
  const rec = useRef(null), llamR = useRef(false), ultimo = useRef(0), silencios = useRef(0), lista = useRef(), nueva = useRef(true), apretado = useRef(false), dicho = useRef('');

  useEffect(() => () => { llamR.current = false; try { rec.current?.abort(); } catch {} try { speechSynthesis.cancel(); } catch {} mandar({ c: 'charla-cerrar' }); }, []);
  useEffect(() => { try { speechSynthesis.getVoices(); speechSynthesis.onvoiceschanged = () => { vozElegida = null; }; } catch {} }, []);
  useEffect(() => { lista.current?.scrollTo({ top: 1e6, behavior: 'smooth' }); }, [msgs, pensando, parcial]);

  const decir = (t, luego) => {
    try {
      speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(paraDecir(t)); const v = voz(); if (v) u.voice = v; u.lang = v?.lang || 'es-419'; u.rate = 1.03;
      u.onstart = () => setHablando(true); u.onend = u.onerror = () => { setHablando(false); luego?.(); };
      speechSynthesis.speak(u);
    } catch { luego?.(); }
  };

  // lo que contesta la tele
  const recibir = (r) => {
    if (!r || r.id === ultimo.current && !r.pensando) return;
    if (r.pensando) { setPensando(true); return; }
    ultimo.current = r.id; setPensando(false); setIa(r.ia);
    setMsgs((m) => [...m, { de: 'pato', t: r.corto || r.dice }]); setSug(r.sug || []); setRapidas(!!r.rapidas);
    if (r.ir) vibrar([20, 40, 20]);
    const sigue = llamR.current && !r.fin;
    decir(r.dice, () => { if (r.fin) colgar(); else if (sigue && llamR.current) escuchar(); });
  };
  useEffect(() => { recibir(respuesta); }, [respuesta]);
  useEffect(() => { const f = (e) => recibir(e.detail); addEventListener('pato-charla', f); return () => removeEventListener('pato-charla', f); }, []);

  const enviar = (t) => {
    t = String(t || '').trim(); if (!t) return;
    setMsgs((m) => [...m, { de: 'yo', t }]); setTxt(''); setParcial(''); setRapidas(false); setPensando(true);
    mandar({ c: 'charla', t, nueva: nueva.current }); nueva.current = false;
  };

  // escuchar una frase (en la llamada, Pato vuelve a escuchar solo después de contestar)
  const escuchar = (mantener) => {
    if (!SR) return;
    try { rec.current?.abort(); } catch {}
    try { speechSynthesis.cancel(); } catch {}
    const r = new SR(); rec.current = r; dicho.current = '';
    r.lang = 'es-UY'; r.interimResults = true; r.continuous = !!mantener; r.maxAlternatives = 1;
    r.onstart = () => { setOyendo(true); vibrar(); };
    r.onresult = (e) => { let fin = '', medio = ''; for (let i = 0; i < e.results.length; i++) { const x = e.results[i][0].transcript; if (e.results[i].isFinal) fin += x + ' '; else medio += x; } dicho.current = (fin + medio).trim(); setParcial(dicho.current); };
    r.onerror = (e) => { if (e.error === 'not-allowed' || e.error === 'service-not-allowed') { llamR.current = false; setLlamada(false); setMsgs((m) => [...m, { de: 'pato', t: 'No me dejaron usar el micrófono. Tocá el candado de la barra de direcciones y permití el micrófono, o escribime.' }]); } };
    r.onend = () => {
      setOyendo(false); if (rec.current !== r) return; rec.current = null;
      if (mantener && apretado.current) return; // se soltó antes de tiempo: lo maneja soltar()
      const t = dicho.current; setParcial('');
      if (t) { silencios.current = 0; enviar(t); }
      else if (llamR.current) { silencios.current++; if (silencios.current >= 3) { decir('Te dejo tranquilo. Cuando quieras, me llamás de nuevo.', colgar); } else if (silencios.current === 2) decir('¿Seguís ahí? Decime qué querés ver.', () => llamR.current && escuchar()); else escuchar(); }
    };
    try { r.start(); } catch { setOyendo(false); }
  };

  const llamar = () => { if (!SR) return; vibrar(25); llamR.current = true; setLlamada(true); silencios.current = 0; const t = msgs.length > 1 ? '¡Acá estoy! ¿Qué querés ver?' : msgs[0].t; if (msgs.length > 1) setMsgs((m) => [...m, { de: 'pato', t }]); decir(t, () => llamR.current && escuchar()); };
  function colgar() { llamR.current = false; setLlamada(false); setOyendo(false); setHablando(false); try { rec.current?.abort(); } catch {} rec.current = null; try { speechSynthesis.cancel(); } catch {} }

  // audio tipo WhatsApp: mientras está apretado escucha; al soltar, lo manda
  const apretar = (e) => { e.preventDefault(); if (!SR || llamR.current) return; apretado.current = true; escuchar(true); };
  const soltar = () => { if (!apretado.current) return; apretado.current = false; const r = rec.current; if (!r) return; try { r.stop(); } catch {} setTimeout(() => { if (rec.current === r) { rec.current = null; setOyendo(false); } const t = dicho.current; setParcial(''); if (t) enviar(t); }, 450); };

  return (
    <div className="mando-lista charla-pato" role="dialog" aria-label="Charlar con Pato">
      <header>
        <img src={PATO_MINI} alt="" className="charla-cara" />
        <span className="charla-quien"><b>Pato</b><small>{llamada ? oyendo ? 'Te escucho…' : hablando ? 'Hablando…' : pensando ? 'Pensando…' : 'En llamada' : ia ? 'Con inteligencia artificial' : 'Te ayuda a elegir qué mirar'}</small></span>
        <button onClick={() => { colgar(); onCerrar(); }} aria-label="Cerrar la charla"><Ico name="X" size={20} /></button>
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
      {rapidas && !llamada && <nav className="charla-rapidas" aria-label="Ideas para decirle">{RAPIDAS.map((x) => <button key={x} onClick={() => enviar(x)}>{x}</button>)}</nav>}
      {llamada ? <div className="charla-llamada">
          <span className={'onda' + (oyendo ? ' oye' : hablando ? ' habla' : '')}><img src={PATO_MINI} alt="" /></span>
          <button className="colgar" onClick={colgar} aria-label="Cortar la llamada"><Ico name="PhoneOff" size={26} /></button>
        </div>
        : <form className="charla-abajo" onSubmit={(e) => { e.preventDefault(); enviar(txt); }}>
          {SR && <button type="button" className="llamar" onClick={llamar} aria-label="Llamar a Pato y hablarle"><Ico name="Phone" size={22} /></button>}
          <input value={txt} onChange={(e) => setTxt(e.target.value)} placeholder={oyendo ? 'Te escucho…' : 'Decile qué querés ver…'} enterKeyHint="send" aria-label="Escribile a Pato" />
          {txt.trim() || !SR ? <button type="submit" className="enviar" aria-label="Mandar"><Ico name="Send" size={22} /></button>
            : <button type="button" className={'micro' + (oyendo ? ' on' : '')} onPointerDown={apretar} onPointerUp={soltar} onPointerLeave={soltar} onPointerCancel={soltar} onContextMenu={(e) => e.preventDefault()} aria-label="Mantené apretado para hablarle a Pato"><Ico name="Mic" size={24} /></button>}
        </form>}
      {!llamada && SR && <p className="charla-ayuda">Tocá <Ico name="Phone" size={13} /> para hablarle como en una llamada, o mantené apretado <Ico name="Mic" size={13} /> para mandarle un audio.</p>}
    </div>
  );
}
