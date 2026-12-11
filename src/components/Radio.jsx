import React from 'react';

// Pantalla de las radios: su portada y un ecualizador que se mueve mientras suena
export default function Radio({ ch, it }) {
  return (
    <div className="tv-radio">
      <div className="tv-radio-fondo" style={{ backgroundImage: `url("${it.img}")` }} />
      <img src={it.img} alt={ch.name} />
      <div className="tv-radio-eq" aria-hidden="true">{Array.from({ length: 28 }, (_, i) => <i key={i} style={{ animationDuration: `${0.7 + (i * 7 % 10) / 14}s`, animationDelay: `-${(i * 13 % 20) / 10}s` }} />)}</div>
    </div>
  );
}
