import React from 'react';
import PATO_MINI from '../lib/pato-fab.js';
import { Ico } from './icons.jsx';

// Lo que Pato propone mientras charlás con él: aparece en la tele, con el número del canal y lo que está dando
export default function SugerenciasPato({ s, onPick, onClose }) {
  if (!s) return null;
  return (
    <div className={'pato-sug' + (s.pensando ? ' pensando' : '')} role="dialog" aria-live="polite" aria-label="Pato te sugiere">
      <header>
        <img src={PATO_MINI} alt="" />
        <p>{s.pensando ? 'Pato está pensando…' : s.dice}</p>
        <button onClick={onClose} aria-label="Cerrar las sugerencias de Pato"><Ico name="X" size={18} /></button>
      </header>
      {!!s.l?.length && <ul>{s.l.map((c, i) => (
        <li key={c.key}><button className={c.key === s.ir ? 'on' : ''} onClick={() => onPick(c.key)}>
          <span className="pato-sug-foto">{c.foto ? <img src={c.foto} alt="" loading="lazy" /> : <Ico name="Tv" size={26} />}<i>{i + 1}</i></span>
          <span className="pato-sug-txt"><b>{c.n}</b><strong>{c.name}</strong>{c.ahora && <small>{c.ahora}</small>}</span>
        </button></li>
      ))}</ul>}
    </div>
  );
}
