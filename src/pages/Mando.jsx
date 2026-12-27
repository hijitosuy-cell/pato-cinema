import React, { useEffect, useRef, useState } from 'react';
import { Ico } from '../components/icons.jsx';
import { conectarCelular, avisarPC } from '../lib/mando.js';
import { familia, olvidar } from '../lib/familia.js';
import { useNumero } from '../lib/numero.js';
import GuiaMando from '../components/GuiaMando.jsx';
import CharlaPato from '../components/CharlaPato.jsx';
import PATO_MINI from '../lib/pato-fab.js';
import FuncionesTele from '../components/FuncionesTele.jsx';
import { falta, STYLES, useReloj } from '../lib/funciones.js';

// El celular como control remoto de la tele (Pato TV abierto en la tele o en la compu)
const CLAVE = 'patotv:mando-tele', ESTILO = 'patotv:mando-estilo';
const pad = (n) => String(n).padStart(2, '0');
const vibrar = () => { try { navigator.vibrate?.(12); } catch {} };

// «local»: el mismo control, adentro de Pato TV y sin cortar lo que se ve
// «app»: abierto como Pato Control, la app aparte
export default function Mando({ id: id0, local, app }) {
  const [id, setId] = useState(() => { if (local) return 'local'; const x = (id0 || '').toLowerCase(); if (x === 'nuevo') return ''; if (x) return x; try { return localStorage.getItem(CLAVE) || familia()[0]?.id || ''; } catch { return ''; } });
  const [codigo, setCodigo] = useState('');
  const [st, setSt] = useState(local ? 'listo' : 'conectando');
  const [tele0, setTele] = useState({}); const tele = local?.tele || tele0;
  const [prog, setProg] = useState({}); // lo que da cada canal: lo manda la tele cuando se abre la guía
  const masProg = (l) => setProg((p) => ({ ...p, ...Object.fromEntries(l.map((x) => [x[0], x])) }));
  const pedirProg = () => { if (local) masProg(local.programas()); else cx.current?.mandar({ c: 'programas' }); };
  const [fam, setFam] = useState(familia);
  const [charla, setCharla] = useState(false);
  useEffect(() => { const f = () => setFam(familia()); addEventListener('patotv:familia', f); return () => removeEventListener('patotv:familia', f); }, []);
  const ir = (x) => { if (x === id) return; setTele({}); setSt('conectando'); setId(x); };
  // si este aparato no está prendido y hay otro de casa que sí, se prueba con ese
  useEffect(() => { if (st !== 'no-esta' || pcOff) return; const i = fam.findIndex((x) => x.id === id), otro = fam[(i + 1) % fam.length]; if (!otro || otro.id === id) return; const t = setTimeout(() => ir(otro.id), 3000); return () => clearTimeout(t); }, [st, id, fam]);
  const quitar = () => { olvidar(id); const l = familia().filter((x) => x.id !== id); setFam(l); setTele({}); setId(l[0]?.id || ''); };
  const instalada = navigator.standalone || matchMedia('(display-mode: standalone)').matches;
  // en la app aparte, la dirección lleva siempre el código: así el ícono del iPhone ya sabe qué tele controlar
  useEffect(() => { if (app && id) history.replaceState(null, '', location.pathname + location.search + '#/mando/' + id); }, [app, id]);
  const enSafari = /iP(hone|ad|od)/.test(navigator.userAgent) && !navigator.standalone;
  const [lista, setLista] = useState(false);
  const [fun, setFun] = useState(false); const [sala, setSala] = useState(false); useReloj(tele.dormir);
  const [estilo, setEstilo] = useState(() => { try { return localStorage.getItem(ESTILO) || 'real'; } catch { return 'real'; } });
  const [led, setLed] = useState(false); const ledT = useRef(), repT = useRef();
  const cx = useRef(null);
  useEffect(() => {
    if (!id || local) return; try { localStorage.setItem(CLAVE, id); } catch {}
    let vivo = true, h = null;
    conectarCelular(id, { onEstado: (d) => { if (!vivo) return; if (d.prog) masProg(d.prog); else setTele((t) => ({ ...t, ...d })); }, onCambio: (s) => vivo && setSt(s) }).then((x) => { if (vivo) { h = x; cx.current = x; } else x.cerrar(); }).catch(() => setSt('sin-red'));
    return () => { vivo = false; h?.cerrar(); cx.current = null; };
  }, [id]);
  // la PC como una tele: Prender la abre (si estaba cerrada) y Apagar la cierra, gracias al portero de la PC
  const [pcAviso, setPcAviso] = useState(''); const [pcOff, setPcOff] = useState(false);
  useEffect(() => { if (tele.full != null) try { localStorage.setItem('patotv:abrir-completa', tele.full ? '1' : ''); } catch {} }, [tele.full]);
  useEffect(() => { if (st === 'listo') { setPcOff(false); setPcAviso(''); } }, [st]);
  // mientras la tele está cerrada el celular reintenta solo: el cartel no cambia en cada intento,
  // y «Olvidar este aparato» aparece recién si no contesta por más de un minuto y medio
  const [ausente, setAusente] = useState(false); const [lejos, setLejos] = useState(false);
  useEffect(() => { if (st === 'no-esta' || st === 'sin-red') setAusente(true); }, [st]);
  useEffect(() => { if (st === 'listo') { setAusente(false); setLejos(false); return; } const t = setTimeout(() => setLejos(true), 90000); return () => clearTimeout(t); }, [st === 'listo']);
  const prenderPC = async () => { vibrar(); setPcAviso('Prendiendo la tele…'); let comp = false; try { comp = !!localStorage.getItem('patotv:abrir-completa'); } catch {}
    const r = await avisarPC(id, 'prender', { completa: comp }); if (r === false) setPcAviso('La PC no contesta: ¿está prendida y con internet?'); else if (r === null) setPcAviso('Sin conexión a internet'); else setTimeout(() => setPcAviso((x) => (x === 'Prendiendo la tele…' ? 'La PC no abrió Pato TV: probá Prender otra vez' : x)), 45000); };
  const apagarTodo = () => { m({ c: 'apagar' }); setPcOff(true); setTimeout(() => avisarPC(id, 'apagar'), 1200); };
  const m = (d) => { vibrar(); setLed(true); clearTimeout(ledT.current); ledT.current = setTimeout(() => setLed(false), 140); if (local) return local.mandar(d); if (!cx.current?.mandar(d)) setSt((s) => (s === 'listo' ? 'perdido' : s)); };
  // el volumen se repite mientras se mantiene apretado, como un control de verdad
  const soltar = () => { clearTimeout(repT.current); clearInterval(repT.current); };
  const rep = (d) => ({ onPointerDown: (e) => { e.preventDefault(); m(d); soltar(); const r = d.c === 'vol'; repT.current = setTimeout(() => { repT.current = setInterval(() => m(d), r ? 70 : 180); }, r ? 350 : 180); }, onPointerUp: soltar, onPointerLeave: soltar, onPointerCancel: soltar, onContextMenu: (e) => e.preventDefault() });
  useEffect(() => soltar, []);
  const { num, marcar } = useNumero(tele.lista?.at(-1)?.[0], (n) => m({ c: 'num', n }));
  const tecla = (d) => { marcar(d); vibrar(); };
  const destino = num && tele.lista?.find((c) => c[0] === +num)?.[1];

  const [opc, setOpc] = useState(false); const [cpc, setCpc] = useState('');
  // al entrar a un canal con lista (programas o partidos en vivo) la lista se abre sola en el celular
  const abierta = useRef(null); useEffect(() => { setOpc(false); }, [tele.key]);
  useEffect(() => { if (local || !tele.elegir?.length || tele.enLista || abierta.current === tele.key) return; abierta.current = tele.key; setOpc(true); }, [tele.key, tele.elegir, tele.enLista]);
  useEffect(() => { if (tele.key && abierta.current !== tele.key) abierta.current = null; }, [tele.key]);

  if (!id) return (
    <div className="mando">
      <div className="mando-hola">
        <Ico name="Smartphone" size={40} />
        <h1>Usá el celular como control</h1>
        <p>En la tele o la compu, abrí Pato TV y tocá <b>Control con el celular</b>. Escaneá el código QR con la cámara o escribí acá las letras que aparecen.</p>
        <form onSubmit={(e) => { e.preventDefault(); const c = codigo.trim().toLowerCase().replace(/[^a-z0-9]/g, ''); if (c.length >= 4) setId(c); }}>
          <input value={codigo} onChange={(e) => setCodigo(e.target.value)} placeholder="Código de la tele" autoCapitalize="none" autoCorrect="off" spellCheck={false} maxLength={8} />
          <button type="submit">Conectar</button>
        </form>
        {!app && <a className="mando-volver" href="#/tv">Volver a Pato TV</a>}
      </div>
    </div>
  );
  const estadoTxt = { conectando: ausente ? 'La tele está apagada o cerrada' : 'Conectando con la tele…', listo: null, perdido: pcOff || ausente ? 'La tele está apagada o cerrada' : 'Se cortó: reconectando…', 'no-esta': pcOff ? 'La tele está apagada' : 'La tele está apagada o cerrada', 'sin-red': 'Sin conexión a internet' }[st];
  const zf = tele.soloFav && (tele.favs || []).length > 1; // zapping solo entre favoritos
  // canales con opciones (partidos, programas en vivo, la PC de casa): se elige desde acá
  const queElegir = num || tele.apagada ? null : tele.pideCod ? 'Escribir el código de la PC' : tele.enLista ? 'Volver a la lista' : tele.elegir?.length ? `Elegir qué ver · ${tele.elegir.length}` : null;
  const abrirOpc = () => { if (tele.enLista && !tele.elegir?.length) m({ c: 'lista' }); else vibrar(); setOpc(true); };
  const cambiarEstilo = () => { const e = estilo === 'real' ? 'digital' : 'real'; setEstilo(e); try { localStorage.setItem(ESTILO, e); } catch {} };
  return (
    <div className={'mando estilo-' + estilo + (local ? ' embebido' + (local.lado ? ' lado' : '') : '')}>
      {!local && <header className={'mando-top' + (app ? ' de-app' : '')}>
        {!app && <a href="#/tv" aria-label="Volver a Pato TV"><Ico name="ChevronLeft" size={22} /></a>}
        <button className="mando-estilo" onClick={cambiarEstilo} aria-label="Cambiar el estilo del control"><span className={estilo === 'digital' ? 'on' : ''}>Digital</span><span className={estilo === 'real' ? 'on' : ''}>Realista</span></button>
        {app ? !instalada && <InstalarControl id={id} /> : <span className="mando-der">{/Android/.test(navigator.userAgent) && instalada ? <a href={enNavegador(id)} aria-label="Tener el control como app aparte"><Ico name="Download" size={18} /></a> : !instalada && <a href={`mando.html#/mando/${id}`} aria-label="Tener el control como app aparte"><Ico name="Download" size={18} /></a>}{instalada && <a href="#/tv" aria-label="Cerrar el control"><Ico name="X" size={18} /></a>}</span>}
      </header>}
      {!local && fam.length > 1 && <nav className="mando-fam" aria-label="Qué aparato controlar">{fam.map((x, i) => <button key={x.id} className={x.id === id ? 'on' : ''} onClick={() => ir(x.id)}>{x.n}{fam.filter((y) => y.n === x.n).length > 1 ? ` ${i + 1}` : ''}</button>)}</nav>}
      <div className="mando-cuerpo">
        <div className="mando-ir" aria-hidden="true"><i className={led ? 'on' : ''} /></div>
        <div className="mando-pantalla" role="status">
          {estadoTxt ? <span className="mando-estado"><i />{pcAviso || estadoTxt}{!local && (ausente || pcOff) && !pcAviso && <small> · tocá Prender</small>}</span> : <>
            <b>{num ? num.padEnd(3, '-') : tele.n ? `CH ${pad(tele.n)}` : 'CH --'}{zf && !num && <i className="sf"><Ico name="Heart" size={12} /> Favoritos</i>}</b>
            <span><strong>{num ? destino || 'Seguí marcando…' : tele.apagada ? 'La tele está apagada' : tele.name || ''}</strong><small>{num ? '' : tele.apagada ? 'Tocá cualquier botón para prenderla' : tele.title || ''}</small></span>
          </>}
          {!estadoTxt && queElegir && <button className="mando-elegir" onClick={abrirOpc}><Ico name="ListChecks" size={17} /> {queElegir}</button>}
          {local && <button className="mando-cerrar" onClick={local.cerrar} aria-label="Cerrar el control"><Ico name="X" size={18} /></button>}
        </div>
        <div className={'mando-fun' + (local ? ' cinco' : ' seis')}>
          <button className="pato" disabled={!local && st !== 'listo'} onClick={() => { vibrar(); setCharla(true); }} aria-label="Pato te ayuda a elegir qué mirar: hablale o escribile"><img src={PATO_MINI} alt="" /><span>¿Qué veo?</span></button>
          <button onClick={() => m({ c: 'atras' })} aria-label="Volver al último canal"><Ico name="Undo2" size={18} /><span>Volver</span></button>
          <button onClick={() => { vibrar(); setFun('fav'); }} aria-label="Guardar para ver más tarde y mis canales favoritos"><Ico name="Bookmark" size={18} /><span>Guardar</span></button>
          <button className={tele.dormir ? 'on' : ''} onClick={() => { vibrar(); setFun('timer'); }} aria-label="Temporizador: apagar sola la tele"><Ico name="Timer" size={18} /><span>{tele.dormir ? falta(tele.dormir) : 'Dormir'}</span></button>
          {!local && <button className={tele.full ? 'on' : ''} onClick={() => m({ c: 'full' })} aria-label={tele.full ? 'Sacar la pantalla completa' : 'Poner pantalla completa'}><Ico name={tele.full ? 'Minimize' : 'Maximize'} size={18} /><span>{tele.full ? 'Achicar' : 'Pantalla'}</span></button>}
          {!local && st !== 'listo' ? <button className="rojo" onClick={prenderPC}><Ico name="Power" size={18} /><span>Prender</span></button>
            : <button className="rojo" onClick={() => (tele.apagada ? m({ c: 'prender' }) : local ? m({ c: 'apagar' }) : apagarTodo())}><Ico name="Power" size={18} /><span>{tele.apagada ? 'Prender' : 'Apagar'}</span></button>}
        </div>
        <div className="mando-rockers">
          <div className="mando-rocker"><button {...rep({ c: 'vol', d: 0.01 })} aria-label="Subir volumen"><Ico name="Plus" size={26} /></button><span>VOL{tele.vol != null && !tele.muted ? ` ${tele.vol}` : ''}</span><button {...rep({ c: 'vol', d: -0.01 })} aria-label="Bajar volumen"><Ico name="Minus" size={26} /></button></div>
          <div className="mando-centro">
            <button className={'mando-mute' + (tele.muted ? ' on' : '')} onClick={() => m({ c: 'mute' })} aria-label={tele.muted ? 'Activar sonido' : 'Silenciar'}><Ico name={tele.muted ? 'VolumeX' : 'Volume2'} size={26} /></button>
            <button className="mando-chico" onClick={() => m({ c: 'cc' })} aria-label="Subtítulos"><b>CC</b></button>
            <button className="mando-chico mando-sala" onClick={() => { vibrar(); setSala(true); }} aria-label="Cambiar el estilo de la tele y la sala"><Ico name="Tv" size={17} /><small>Sala</small></button>
          </div>
          <div className={'mando-rocker ch' + (zf ? ' con-fav' : '')}><button onClick={() => m({ c: 'ch', d: 1 })} aria-label="Canal siguiente"><Ico name="ChevronUp" size={30} /></button><span>{zf ? <Ico name="Heart" size={20} /> : 'CH'}</span><button onClick={() => m({ c: 'ch', d: -1 })} aria-label="Canal anterior"><Ico name="ChevronDown" size={30} /></button></div>
        </div>
        <div className="mando-numeros">{[1, 2, 3, 4, 5, 6, 7, 8, 9].map((d) => <button key={d} onClick={() => tecla(String(d))}>{d}</button>)}<button className="mando-guia" onClick={() => { vibrar(); setLista('guia'); }}><Ico name="Rows3" size={20} /><small>Canales</small></button><button onClick={() => tecla('0')}>0</button>{local ? <button className="mando-guia" onClick={local.pantalla}><Ico name="Maximize" size={20} /><small>Pantalla</small></button> : <button className="mando-guia" onClick={() => { vibrar(); setLista('canales'); }}><Ico name="LayoutGrid" size={20} /><small>Guía</small></button>}</div>
        <span className="mando-marca">PATO<b>TV</b></span>
      </div>
      {st === 'listo' && enSafari && id0 && !app && <p className="mando-nota">¿Usás Pato Cinema desde el ícono de la pantalla de inicio? Abrila ahí, tocá <b>A la tele</b> y escribí <b>{id.toUpperCase()}</b>. Es una sola vez.</p>}
      {lejos && st !== 'listo' && <button className="mando-olvidar" onClick={quitar}>Olvidar este aparato y enlazar otro</button>}
      {fun && <FuncionesTele solo={fun} ch={{ key: tele.key, n: tele.n || '', name: tele.name || 'canal' }} channels={(tele.lista || []).map((c) => ({ n: c[0], name: c[1], key: c[3] }))} ant={tele.ant && { n: tele.ant[0] }} hasta={tele.dormir} finProg={tele.fin} favs={tele.favs || []} suave={tele.suave} soloFav={tele.soloFav} onSoloFav={() => m({ c: 'solofav' })}
        onDormir={(x) => { m({ c: 'dormir', m: x }); setFun(false); }} onFav={() => m({ c: 'fav' })} onSuave={() => m({ c: 'suave' })} onIr={(n) => { m({ c: 'num', n }); setFun(false); }} onApagar={() => { m({ c: 'apagar' }); setFun(false); }} onClose={() => setFun(false)} serie={tele.serie && { ...tele.serie, onVer: () => { vibrar(); m({ c: 'serie' }); setFun(false); }, onAbrir: (i) => { vibrar(); m({ c: 'serieep', i }); setFun(false); } }} guardar={tele.gd && { ...tele.gd, onGuardar: () => { vibrar(); m({ c: 'guardar' }); }, onVer: () => { m({ c: 'guardados' }); setFun(false); }, onAbrir: (id) => { m({ c: 'gdver', id }); setFun(false); } }} />}
      {sala && <div className="fun-fondo" onClick={(e) => { if (e.target === e.currentTarget) setSala(false); }}>
        <div className="fun" role="dialog" aria-label="Estilo de la tele y la sala">
          <header><b>Estilo de la tele y la sala</b><button className="fun-x" onClick={() => setSala(false)} aria-label="Cerrar"><Ico name="X" size={20} /></button></header>
          <section><div className="mando-looks">{STYLES.map(([k, n]) => <button key={k} className={tele.look === k ? 'on' : ''} aria-pressed={tele.look === k} onClick={() => { m({ c: 'look', k }); setTele((t) => ({ ...t, look: k })); }}><img src={`mascot/sala-${k}.webp`} alt="" /><span>{n}</span></button>)}</div></section>
        </div>
      </div>}
      {opc && (tele.pideCod || !tele.enLista || tele.elegir) && <div className="mando-lista mando-opc">
        <header><b>{tele.pideCod ? 'Código de la PC' : 'Elegí qué ver en la tele'}</b><button onClick={() => setOpc(false)} aria-label="Cerrar"><Ico name="X" size={20} /></button></header>
        {tele.pideCod ? <form onSubmit={(e) => { e.preventDefault(); const c = cpc.trim().toLowerCase().replace(/[^a-z0-9]/g, ''); if (c.length < 4) return; m({ c: 'codigopc', v: c }); setCpc(''); setOpc(false); }}><input value={cpc} onChange={(e) => setCpc(e.target.value)} placeholder="CÓDIGO" maxLength={8} autoCapitalize="characters" autoCorrect="off" autoComplete="off" spellCheck={false} aria-label="Código de la PC" /><button>Conectar</button></form>
          : tele.elegir?.length ? <ul>{tele.elegir.map(([v, t, c]) => <li key={v}><button onClick={() => { m({ c: 'ver', id: v }); setOpc(false); }}><img src={`https://i.ytimg.com/vi/${v}/mqdefault.jpg`} alt="" /><span><b>{t}</b><small>{c}</small></span></button></li>)}</ul>
            : <p>Buscando qué está en vivo…</p>}
      </div>}
      {charla && <CharlaPato mandar={m} respuesta={tele.charla} onCerrar={() => setCharla(false)} />}
      {lista && <GuiaMando modo={lista} prog={prog} pedir={pedirProg} tele={tele} onPick={(k) => { m({ c: 'pick', key: k }); setLista(false); }} onClose={() => setLista(false)} />}
    </div>
  );
}

// Cómo tener el control como una app más del celular. Desde adentro de Pato Cinema ya instalada, Android abre la página en una
// ventanita que no deja instalar nada: por eso este enlace la abre en Chrome de verdad, que sí puede
const enNavegador = (id) => { const u = new URL('mando.html', location.href); return `intent://${u.host}${u.pathname}?t=${id || ''}#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url=${encodeURIComponent(u.origin + u.pathname + '?t=' + (id || ''))};end`; };
function InstalarControl({ id }) {
  const ua = navigator.userAgent, ios = /iP(hone|ad|od)/.test(ua), sam = /SamsungBrowser/.test(ua), andr = /Android/.test(ua);
  const [ab, setAb] = useState(false); const [listo, setListo] = useState(false); const [, tic] = useState(0);
  useEffect(() => { const f = () => tic((x) => x + 1), g = () => { setListo(true); setAb(true); }; addEventListener('pato-installable', f); addEventListener('appinstalled', g); return () => { removeEventListener('pato-installable', f); removeEventListener('appinstalled', g); }; }, []);
  const ir = async () => { const p = window.__patoInstall; if (!p) return setAb(true); p.prompt(); const r = await p.userChoice.catch(() => null); window.__patoInstall = null; if (r?.outcome === 'accepted') { setListo(true); setAb(true); } tic((x) => x + 1); };
  const pasos = ios ? ['Tocá el botón Compartir de Safari (el cuadrado con la flecha hacia arriba).', 'Elegí «Agregar a inicio» y tocá «Agregar».', 'Abrila desde el ícono: ya queda conectada a tu tele.']
    : sam ? ['Tocá las tres rayitas de abajo a la derecha.', 'Elegí «Agregar página a» y después «Pantalla de inicio» (o «Pantalla de aplicaciones»).', 'Tocá «Agregar». Queda el ícono del control.']
      : ['Tocá los tres puntos de arriba a la derecha.', 'Elegí «Agregar a la pantalla principal» y después «Instalar».', 'Abrila desde el ícono «Pato Control»: ya queda conectada a tu tele.'];
  return <>
    <button className="mando-instalar" onClick={ir}><Ico name="Download" size={17} /> Instalar</button>
    {ab && <div className="fun-fondo" onClick={(e) => { if (e.target === e.currentTarget) setAb(false); }}><div className="fun" role="dialog" aria-label="Tener el control como app">
      <header><b>{listo ? 'Pato Control ya está instalada' : 'Pato Control como app aparte'}</b><button className="fun-x" onClick={() => setAb(false)} aria-label="Cerrar"><Ico name="X" size={20} /></button></header>
      {listo ? <p className="mando-pasos-nota">En unos segundos aparece el ícono <b>Pato Control</b>. En los Samsung suele quedar en la lista de todas las apps (deslizá hacia arriba): mantenelo apretado y elegí «Añadir a Inicio».</p> : <>
        <ol className="mando-pasos">{pasos.map((x) => <li key={x}>{x}</li>)}</ol>
        {andr && <p className="mando-pasos-nota">¿No ves el ícono? En los Samsung queda en la lista de todas las apps: deslizá hacia arriba y buscá «Pato Control».</p>}
        {andr && <a className="mando-chrome" href={enNavegador(id)}><Ico name="Globe" size={18} /> {sam ? 'Abrir en Chrome para instalarla' : 'No aparece: abrir de nuevo en Chrome'}</a>}</>}
    </div></div>}
  </>;
}
