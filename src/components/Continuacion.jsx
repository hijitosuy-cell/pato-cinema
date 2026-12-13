import React, { useEffect, useState } from 'react';

// Los avisos de la tele: «A continuación» (abajo, mientras mirás) y la placa entre un programa y otro.
const hm = (d) => `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
export const fotoDe = (it) => it?.yt ? `https://i.ytimg.com/vi/${it.yt}/mqdefault.jpg` : it?.iaId ? `https://archive.org/services/img/${it.iaId}` : null;
// título corto, sin emojis ni lo que el canal agrega después de la barra
export const corto = (t) => {
  const x = String(t || '').replace(/[\p{Extended_Pictographic}️‍\u{1F1E6}-\u{1F1FF}]/gu, '').replace(/#\S+/g, '').replace(/\s+/g, ' ').trim();
  const a = x.split(/\s*[|•]\s*|\s\/\/\s/).map((s) => s.trim()).filter((s) => s.length > 3); return (a[0] && a[0].length >= 8 ? a[0] : a.slice(0, 2).join(' · ')) || x || 'Próximo programa';
};
function Foto({ it }) { const [mal, setMal] = useState(false); const u = fotoDe(it); useEffect(() => setMal(false), [u]); return u && !mal ? <img src={u} alt="" onError={() => setMal(true)} /> : null; }

// faltan 45 s, a los 25 s de entrar y cada 12 minutos: aparece 11 segundos
export function AContinuacion({ air, ahora, oculto }) {
  const [ver, setVer] = useState(null); // null | 'sigue' | 'luego'
  const id = `${air?.it.yt || air?.it.iaId || air?.it.title}`;
  useEffect(() => {
    setVer(null); if (!air?.next || air.it.live || air.it.feed || air.it.dur < 100) return;
    const entro = Date.now(); let hasta = 0, ult = 0;
    const t = setInterval(() => {
      const n = Date.now(), falta = (air.endsAt - ahora()) / 1000, miro = (n - entro) / 1000;
      if (n < hasta) { setVer(hasta - n < 4500 && falta > 60 ? 'luego' : 'sigue'); return; }
      setVer(null); if (n - ult < 60000 && ult && falta > 46) return;
      const fin = falta <= 45 && falta > 34, pase = falta > 90 && (miro >= 25 && !ult || ult && n - ult > 12 * 60000);
      if (fin || pase) { ult = n; hasta = n + (pase ? 11000 : 14000); setVer('sigue'); }
    }, 500);
    return () => clearInterval(t);
  }, [id, +air?.endsAt > 0]);
  if (!ver || oculto || !air?.next) return null;
  const luego = ver === 'luego' && air.after, it = luego ? air.after : air.next, falta = Math.max(0, Math.round((air.endsAt - ahora()) / 1000)), corr = ahora() - Date.now(), a = new Date((luego ? air.afterAt : air.nextAt) - corr);
  return (
    <div className="tv-sigue" key={ver} aria-live="off">
      <Foto it={it} />
      <div><em>{luego ? `Más tarde · ${hm(a)}` : falta <= 60 ? 'En instantes' : `A continuación · ${hm(a)}`}</em><b>{corto(it.title)}</b></div>
    </div>
  );
}

// «Estás viendo…»: a los 5 minutos y cada 12, sin pisar a «A continuación». En los directos y las cámaras, a los 20 segundos y cada 8 minutos
export function EstasViendo({ air, titulo, canal, vivo, sinAviso, faltan, oculto }) {
  const [ver, setVer] = useState(false); const id = `${canal}|${titulo}`;
  useEffect(() => {
    setVer(false); if (!titulo) return; const solo = vivo || sinAviso; let hasta = 0, sig = Date.now() + (solo ? 20000 : 5 * 60000);
    const t = setInterval(() => {
      const n = Date.now(); if (n < hasta) return; if (hasta) { hasta = 0; setVer(false); }
      if (n >= sig) { sig = n + (solo ? 8 : 12) * 60000; if (!solo && faltan?.() < 90) return; hasta = n + 10000; setVer(true); }
    }, 500);
    return () => clearInterval(t);
  }, [id, vivo]);
  if (!ver || oculto || !titulo) return null;
  return <div className="tv-sigue" aria-live="off"><Foto it={air?.it} /><div><em>{vivo ? 'Estás viendo en vivo' : 'Estás viendo'} · {canal}</em><b>{corto(titulo)}</b></div></div>;
}

// los primeros segundos de cada video: la foto del programa, desenfocada, con el nombre; después se va y queda solo el video
export function Presenta({ id, canal, titulo, vivo, callado }) {
  return <div className="tv-presenta" aria-hidden="true">{/^[\w-]{11}$/.test(id || '') && <img src={`https://i.ytimg.com/vi/${id}/mqdefault.jpg`} alt="" />}{!callado && <div><em>{vivo ? 'En vivo' : 'Ahora'} · {canal}</em><b>{corto(titulo)}</b></div>}</div>;
}

// placa que tapa el cambio de programa
// la cortina se baja una vez, con calma, para que arranque al instante cuando haga falta
let cortina = 'mascot/cortina.mp4', pedida = false;
export const prepararCortina = () => { if (pedida) return; pedida = true; fetch(cortina).then((r) => (r.ok ? r.blob() : Promise.reject())).then((b) => { cortina = URL.createObjectURL(b); }).catch(() => { pedida = false; }); };
const arrancar = (v) => { if (v) { v.muted = true; v.play().catch(() => { v.poster = 'mascot/cortina.webp'; }); } };
export function Placa({ air }) {
  if (!air) return null;
  return (
    <div className="tv-placa">
      {/* la cortina del canal, a pantalla completa (scripts/mosca3d.html la dibuja); si el aparato no deja arrancar videos, queda el logo quieto */}
      <video className="tv-placa-video" src={cortina} autoPlay muted playsInline preload="auto" disablePictureInPicture aria-hidden="true" ref={arrancar} />
      <div className="tv-placa-ya"><Foto it={air.it} /><div><em>Comienza ahora</em><b>{corto(air.it.title)}</b></div></div>
    </div>
  );
}
