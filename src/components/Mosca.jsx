import React from 'react';

// Logo de Pato TV en la esquina de la imagen, como la mosca de los canales de televisión
export default function Mosca({ vivo }) {
  return (
    <div className="mosca" aria-hidden="true">
      <div className="mosca-fila">
        <svg className="mosca-pato" viewBox="0 0 120 120">
          <defs>
            <linearGradient id="mo-sol" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#ffe066" /><stop offset=".55" stopColor="#ffb627" /><stop offset="1" stopColor="#ff6b1a" /></linearGradient>
            <linearGradient id="mo-lente" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#3b2a6b" /><stop offset=".5" stopColor="#0d0818" /></linearGradient>
            <clipPath id="mo-corte"><path d="M0 -20H125V62H114A54 54 0 0 1 6 62H0Z" /></clipPath>
          </defs>
          <circle cx="60" cy="62" r="54" fill="url(#mo-sol)" />
          <g clipPath="url(#mo-corte)">
            <g className="mo-cabeza">
              <path d="M16 130C14 96 24 88 27 72C29 34 46 22 62 22C84 22 94 40 92 60C90 80 84 84 88 130Z" fill="#fff" />
              <path d="M48 28C40 16 42 5 52 -1C50 7 56 10 59 16C60 7 68 3 75 6C67 11 70 20 70 28Z" fill="#fff" />
              <path className="mo-pico-b" d="M64 78C80 88 98 88 108 78C108 98 84 106 64 92Z" fill="#e5202f" stroke="#f07c12" strokeWidth="3" />
              <path d="M58 70C68 60 80 60 87 63C100 63 114 69 118 78C104 86 80 88 62 80Z" fill="#ffab2e" stroke="#f07c12" strokeWidth="2.5" strokeLinejoin="round" />
              <path d="M28 42L106 42L104 49L101 49C100 61 95 66 87 66C79 66 75 60 74 52L69 52C68 62 62 67 53 67C43 67 38 60 37 49L28 49Z" fill="url(#mo-lente)" stroke="#0d0818" strokeWidth="2" strokeLinejoin="round" />
              <path d="M44 48L52 48L45 60C43 57 42 53 42 49Z M80 48L88 48L82 59C80 56 79 53 79 49Z" fill="#fff" opacity=".55" />
            </g>
          </g>
          <circle cx="60" cy="62" r="54" fill="none" stroke="#fff" strokeWidth="5" strokeDasharray="198 400" transform="rotate(-8 60 62)" />
        </svg>
        <div className="mosca-nombre"><span>P</span><span>A</span><span>T</span><span>O</span><b>TV</b><i className="mosca-luz" /></div>
      </div>
      {vivo && <div className="mosca-vivo"><i />EN VIVO</div>}
    </div>
  );
}
