import React from 'react';

// Logo de Pato TV en 3D en la esquina, como la mosca de los canales: el pato dentro de una tele que cada tanto
// se transforma en «PATO TV» y vuelve. Es una imagen animada (scripts/mosca3d.html → window.animar): la mueve el
// navegador por su cuenta, sin depender de la página, así no se traba aunque el video esté ocupando la máquina.
// Cada bloque y algunos programas tienen la suya (src/lib/temas.js).
export default function Mosca({ vivo, tema = '', logo = '' }) {
  return (
    <div className={'mosca' + (tema ? ' tema-' + tema : '')} aria-hidden="true">
      <div className="mosca-pato"><img src={`mascot/mosca-anim-${logo || 'base'}.webp`} alt="" draggable="false" /></div>
      {vivo && <div className="mosca-vivo"><i />{tema === 'mudo' ? 'EN FUNCIÓN' : 'EN VIVO'}</div>}
    </div>
  );
}
