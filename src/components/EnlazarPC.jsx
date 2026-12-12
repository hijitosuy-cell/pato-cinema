import React, { useState } from 'react';
import { copiasPC, codigoCasa, guardarCodigoCasa, limpiarCodigo } from '../lib/casa.js';

// El canal 10 cuando este aparato todavía no llega a la videoteca de la PC: dice qué falta y deja escribir el código
const QUE = {
  'sin-codigo': 'En la PC abrí Pato TV y poné el canal 10: debajo de la tele vas a ver un código de 5 letras. Escribilo acá una sola vez y queda guardado.',
  buscando: 'Buscando la PC…',
  'no-contesta': 'La PC no contesta. Fijate que esté prendida y con Pato Cinema abierto: se conecta solo, no hace falta volver a poner el código.',
  preparando: 'Conectado. La PC está preparando los videos para que se puedan ver acá. Dejá Pato Cinema abierto en la PC: van a ir apareciendo solos.',
  vacia: 'Conectado, pero ese aparato no tiene videos. ¿Es el código de la PC?',
};
export default function EnlazarPC({ estado }) {
  const [txt, setTxt] = useState(''); const cod = codigoCasa(); const c = limpiarCodigo(txt);
  const enviar = (e) => { e.preventDefault(); if (c.length < 4) return; document.activeElement?.blur(); guardarCodigoCasa(c); setTxt(''); };
  const frenar = (e) => e.stopPropagation();
  return (
    <div className="tv-enlazar" onClick={frenar} onDoubleClick={frenar} onPointerDown={frenar} onPointerUp={frenar} onTouchStart={frenar} onTouchEnd={frenar}>
      <b>Los videos de tu PC</b>
      <p className={estado === 'buscando' ? 'busca' : ''} role="status">{QUE[estado]}{estado === 'preparando' && copiasPC ? ` Ahora: «${copiasPC.nombre}», ${Math.round(copiasPC.p * 100)} % (${copiasPC.hechas + 1} de ${copiasPC.total}).` : ''}</p>
      {estado !== 'preparando' && <form onSubmit={enviar}>
        <input value={txt} onChange={(e) => setTxt(e.target.value)} placeholder={cod ? cod.toUpperCase() : 'CÓDIGO'} maxLength={8} aria-label="Código de la PC" autoCapitalize="characters" autoCorrect="off" autoComplete="off" spellCheck={false} />
        <button disabled={c.length < 4}>Conectar</button>
      </form>}
    </div>
  );
}
