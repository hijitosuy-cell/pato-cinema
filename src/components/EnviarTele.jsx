import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Ico } from './icons.jsx';
import { conectarCelular } from '../lib/mando.js';
import { familia } from '../lib/familia.js';
import { castVideo } from '../lib/subs.js';

const WEB = 'hijitosuy-cell.github.io/pato-cinema';
// «Ver en la tele»: si hay una tele (o PC) enlazada con Pato TV abierto, se le pasa el canal entero, sea de YouTube, Kick, radio o
// la videoteca. Si no, Chromecast o AirPlay cuando el canal es un video directo, o la app de YouTube, que sabe transmitir.
export default function EnviarTele({ ch, video, yt, seg, cel, toast, onListo, onClose, onControl }) {
  const [fam] = useState(familia); const [st, setSt] = useState({}); const [va, setVa] = useState(null); const cx = useRef({}); const t = useRef();
  useEffect(() => {
    let vivo = true;
    fam.forEach((x) => conectarCelular(x.id, { onCambio: (s) => vivo && (s !== 'conectando') && setSt((m) => ({ ...m, [x.id]: { ...m[x.id], s } })), onEstado: (d) => vivo && setSt((m) => ({ ...m, [x.id]: { ...m[x.id], ...d } })) })
      .then((h) => { if (vivo) cx.current[x.id] = h; else h.cerrar(); }).catch(() => {}));
    const k = (e) => { if (e.key === 'Escape') onClose(); }; addEventListener('keydown', k);
    return () => { vivo = false; clearTimeout(t.current); removeEventListener('keydown', k); Object.values(cx.current).forEach((h) => h.cerrar()); };
  }, []);
  // la tele avisa qué canal puso: recién ahí se da por enviado
  useEffect(() => { if (va && st[va.id]?.key === ch.key) { clearTimeout(t.current); const x = fam.find((y) => y.id === va.id); onListo(x); } }, [st, va]);
  const mandar = (x) => {
    if (!cx.current[x.id]?.mandar({ c: 'pick', key: ch.key, n: ch.n, name: ch.name })) return;
    setVa({ id: x.id }); clearTimeout(t.current); t.current = setTimeout(() => setVa({ id: x.id, mal: 1 }), 9000);
  };
  const ios = !!video?.webkitShowPlaybackTargetPicker, src = video?.currentSrc || '';
  const directo = !yt && src && (ios || (video.remote && !src.startsWith('blob:')));
  const enYt = yt && !yt.tw && yt.id, enTw = yt?.tw;
  const estado = (x) => { const s = st[x.id]?.s; return va?.id === x.id ? (va.mal ? 'No pudo poner ese canal. Probá de nuevo' : 'Enviando…') : s === 'listo' ? 'Lista: tocá para verlo ahí' : s === 'no-esta' || s === 'perdido' ? 'Abrí Pato TV ahí y se conecta sola' : s === 'sin-red' ? 'Sin conexión a internet' : 'Buscándola…'; };
  return createPortal(<div className="enviar" onClick={onClose}><div role="dialog" aria-label="Ver en la tele" onClick={(e) => e.stopPropagation()}>
    <header><h2>Ver en la tele</h2><button onClick={onClose} aria-label="Cerrar"><Ico name="X" size={18} /></button></header>
    <p className="enviar-que">Canal {ch.n} · {ch.name}</p>
    {fam.map((x) => <button key={x.id} className="enviar-op fuerte" disabled={st[x.id]?.s !== 'listo' || (va && !va.mal)} onClick={() => mandar(x)}><Ico name="Tv" size={24} /><span><b>{x.n === 'Tele' ? 'Mi tele' : 'La PC'}</b><small role="status">{estado(x)}</small></span></button>)}
    {fam.filter((x) => st[x.id]?.s === 'listo' && st[x.id]?.key && !st[x.id]?.apagada).map((x) => <button key={'no' + x.id} className="enviar-op" onClick={() => { cx.current[x.id]?.mandar({ c: 'apagar' }); toast(`Listo: se apagó en ${x.n === 'Tele' ? 'la tele' : 'la PC'}`, 'Tv'); }}><Ico name="Power" size={22} /><span><b>Dejar de ver en {x.n === 'Tele' ? 'la tele' : 'la PC'}</b><small>Apaga Pato TV ahí</small></span></button>)}
    {(video?.webkitCurrentPlaybackTargetIsWireless || video?.remote?.state === 'connected') && <button className="enviar-op" onClick={() => castVideo(video, toast)}><Ico name="Power" size={22} /><span><b>Dejar de transmitir</b><small>{ios ? 'Elegí «iPhone» en la lista y vuelve acá' : 'Elegí desconectar y vuelve acá'}</small></span></button>}
    {!fam.some((x) => x.n === 'Tele') && <div className="enviar-nota"><b>Enlazá tu tele una sola vez</b><span>En el navegador de la tele abrí <i>{WEB}</i> y entrá a «Control con el celular». Te muestra un código.</span><a href="#/mando/nuevo" onClick={onClose}>Escribir el código</a></div>}
    {directo && <button className="enviar-op" onClick={() => castVideo(video, toast)}><Ico name="Cast" size={22} /><span><b>{ios ? 'AirPlay' : 'Chromecast o Smart TV'}</b><small>Manda este video a una tele de tu Wi-Fi</small></span></button>}
    {enYt && <a className="enviar-op" target="_blank" rel="noreferrer" href={`https://www.youtube.com/watch?v=${yt.id}${seg > 5 ? `&t=${Math.floor(seg)}s` : ''}`}><Ico name="Cast" size={22} /><span><b>Con la app de YouTube</b><small>Se abre en este minuto: ahí tocá el ícono de transmitir</small></span></a>}
    {enTw && <a className="enviar-op" target="_blank" rel="noreferrer" href={`https://${yt.kick ? 'kick.com' : 'www.twitch.tv'}/${yt.tw}`}><Ico name="Cast" size={22} /><span><b>Con la app de {yt.kick ? 'Kick' : 'Twitch'}</b><small>Abrila y tocá el ícono de transmitir</small></span></a>}
    {cel && onControl && <button className="enviar-op" onClick={onControl}><Ico name="Smartphone" size={22} /><span><b>Control mientras transmitís</b><small>Se abre acá mismo, sin cortar el video</small></span></button>}
    {cel && fam.length > 0 && <a className="enviar-op" href="#/mando"><Ico name="Tv" size={22} /><span><b>Controlar {fam.length > 1 ? 'la tele o la PC' : fam[0].n === 'Tele' ? 'la tele' : 'la PC'}</b><small>Cuando Pato TV está abierto ahí</small></span></a>}
    {!cel && <p className="enviar-pie">Con Chromecast también podés transmitir toda la pestaña: en Chrome, menú ⋮ y «Transmitir».</p>}
  </div></div>, document.fullscreenElement || document.body);
}
