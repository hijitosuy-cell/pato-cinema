import { Ico } from '../components/icons.jsx';
import React, { useEffect, useMemo, useState } from 'react';
import qrcode from 'qrcode-generator';
import { useStore, setSetting, exportData, importData } from '../lib/store.js';
import { PLATFORMS, REGIONS } from '../lib/platforms.js';
import { clearCache } from '../lib/cache.js';
import { Icon, toast } from '../components/ui.jsx';
import { jfTest } from '../lib/jellyfin.js';
import { providerLogos } from '../lib/tmdb.js';
import { clientId, cloudStatus, onCloud, signIn, signOut, syncNow } from '../lib/cloud.js';
import { claveIA, guardarClaveIA, probarClaveIA } from '../lib/charla-ia.js';

export default function Settings() {
  const st = useStore((s) => s.settings);
  const [logos, setLogos] = useState({});
  useEffect(() => { providerLogos(st.region || 'ES').then(setLogos).catch(() => {}); }, [st.region, st.tmdbKey]);
  const logoFor = (p) => { const names = Object.keys(logos); const k = names.find((n) => p.match.test(n) && !/kids|amazon channel|apple tv channel|with ads|basic/i.test(n)); return k ? logos[k] : null; };
  const [key, setKey] = useState(st.tmdbKey); const [testing, setTesting] = useState(false);
  const togglePlat = (k) => setSetting('platforms', st.platforms.includes(k) ? st.platforms.filter((x) => x !== k) : [...st.platforms, k]);
  const test = async () => {
    setTesting(true);
    try {
      const k = key.trim(); const bearer = k.length > 60;
      const r = await fetch(`https://api.themoviedb.org/3/configuration${bearer ? '' : `?api_key=${k}`}`, bearer ? { headers: { Authorization: `Bearer ${k}` } } : {});
      if (!r.ok) throw new Error('Clave no válida'); setSetting('tmdbKey', k); clearCache(); toast('¡Clave correcta! Catálogo TMDB activado', 'CheckCircle2');
    } catch (e) { toast(e.message, 'AlertTriangle'); }
    setTesting(false);
  };
  return (
    <div className="fade-in stack" style={{ maxWidth: 900 }}>
      <h1 className="h1" style={{ marginTop: 10 }}>Ajustes</h1>

      <div className="glass panel stack">
        <h2 className="h2" style={{ fontSize: 26 }}><Ico name="Library" size={20} className="inl" /> Catálogo</h2>
        <p className="muted" style={{ margin: 0 }}>Pato Cinema ya funciona sin nada: usa el catálogo abierto de <b>Wikidata/Wikipedia</b> (cientos de miles de películas con portadas, reparto, premios) y el <b>Internet Archive</b> para cine libre. Si añades una clave gratuita de <b>TMDB</b> obtienes además series con temporadas y episodios, tráilers, fondos HD, puntuaciones, reseñas y en qué plataforma verla en tu país.</p>
        <ol className="muted" style={{ margin: 0, paddingLeft: 20, fontSize: 14 }}>
          <li>Crea una cuenta gratis en <a className="link" href="https://www.themoviedb.org/signup" target="_blank" rel="noreferrer">themoviedb.org</a>.</li>
          <li>Ve a <a className="link" href="https://www.themoviedb.org/settings/api" target="_blank" rel="noreferrer">Ajustes → API</a> y pide una clave (uso personal).</li>
          <li>Copia la «Clave de la API» (o el «Token de lectura») y pégala aquí.</li>
        </ol>
        <div className="row">
          <input className="input grow" type="password" placeholder="Clave de API de TMDB" value={key} onChange={(e) => setKey(e.target.value)} style={{ minWidth: 220 }} />
          <button className="btn primary" onClick={test} disabled={testing || !key.trim()}>{testing ? 'Probando…' : 'Guardar y probar'}</button>
          {st.tmdbKey && <button className="btn" onClick={() => { setSetting('tmdbKey', ''); setKey(''); clearCache(); toast('Usando solo el catálogo abierto', 'Library'); }}>Quitar</button>}
        </div>
        <div className="faint" style={{ fontSize: 13 }}>Estado: {st.tmdbKey ? 'TMDB activo' : 'Catálogo abierto (Wikidata)'} · La clave se guarda solo en este dispositivo.</div>
        <div className="tmdb-attr"><img src="https://www.themoviedb.org/assets/2/v4/logos/v2/blue_short-8e7b30f73a4020692ccca9c88bafe5dcb6f8a62a4c6bc55cd9ba82bb2cd95f6c.svg" alt="TMDB" height="14" /> Esta app usa datos y carteles de TMDB, pero no está avalada ni certificada por TMDB.</div>
        <div className="row">
          <label className="grow" style={{ minWidth: 200 }}><div className="faint" style={{ fontSize: 12, fontWeight: 700, marginBottom: 4 }}>IDIOMA DE LAS FICHAS</div>
            <select className="input" value={st.lang} onChange={(e) => { setSetting('lang', e.target.value); clearCache(); }}>
              <option value="es-ES">Español (España)</option><option value="es-MX">Español (Latinoamérica)</option><option value="en-US">English</option><option value="pt-BR">Português</option>
            </select></label>
          <label className="grow" style={{ minWidth: 200 }}><div className="faint" style={{ fontSize: 12, fontWeight: 700, marginBottom: 4 }}>PAÍS (PARA PLATAFORMAS)</div>
            <select className="input" value={st.region} onChange={(e) => setSetting('region', e.target.value)}>
              {REGIONS.map(([k, n]) => <option key={k} value={k}>{n}</option>)}{!REGIONS.some(([k]) => k === st.region) && <option value={st.region}>{st.region}</option>}
            </select></label>
        </div>
      </div>

      <CloudPanel />
      <SharePanel />
      <JellyfinPanel />

      <div className="glass panel stack">
        <h2 className="h2" style={{ fontSize: 26 }}><Ico name="Tv" size={20} className="inl" /> Mis plataformas</h2>
        <p className="muted" style={{ margin: 0 }}>Marca las que usas. No hace falta conectar ninguna cuenta ni poner contraseñas: Pato las resaltará en cada ficha, abrirá la búsqueda directa en esa plataforma y podrás filtrar recomendaciones a «solo lo que puedo ver». Si no tienes ninguna, la app funciona igual.</p>
        <div className="plat-grid">
          {PLATFORMS.map((p) => { const on = st.platforms.includes(p.key); const logo = logoFor(p); return (
            <button key={p.key} className={'plat-tile' + (on ? ' on' : '')} onClick={() => togglePlat(p.key)} aria-pressed={on}>
              <span className="pt-logo" style={{ background: logo ? '#fff' : p.color }}>{logo ? <img src={logo} alt="" loading="lazy" /> : p.name[0]}</span>
              <span className="pt-name">{p.name}</span>
              <span className="pt-check" aria-hidden="true">{on && <Ico name="Check" size={14} />}</span>
            </button>); })}
        </div>
      </div>

      <div className="glass panel stack">
        <h2 className="h2" style={{ fontSize: 26 }}><Ico name="SlidersHorizontal" size={20} className="inl" /> Experiencia</h2>
        <label><div className="faint" style={{ fontSize: 12, fontWeight: 700, marginBottom: 4 }}>CALIDAD DE LAS SALAS 3D</div>
          <select className="input" value={st.quality} onChange={(e) => setSetting('quality', e.target.value)}>
            <option value="auto">Automática (recomendada)</option><option value="high">Alta (PC potente)</option><option value="low">Ligera (móviles antiguos)</option><option value="2d">Sin 3D (estanterías planas)</option>
          </select></label>
        <label className="row" style={{ gap: 8 }}><input type="checkbox" checked={st.tvMode} onChange={(e) => setSetting('tvMode', e.target.checked)} /> Abrir el reproductor en modo TV retro por defecto</label>
        <label className="row" style={{ gap: 8 }}><input type="checkbox" checked={st.dvdMenus !== false} onChange={(e) => setSetting('dvdMenus', e.target.checked)} /> Mostrar el botón «Menú DVD» en series y sagas</label>
      </div>

      <PatoIA />

      <div className="glass panel stack">
        <h2 className="h2" style={{ fontSize: 26 }}><Ico name="Download" size={20} className="inl" /> Tus datos</h2>
        <p className="muted" style={{ margin: 0 }}>Todo (pendientes, notas, reseñas, progreso, listas) se guarda en este dispositivo. Exporta una copia para pasarla a otro dispositivo.</p>
        <div className="row">
          <button className="btn" onClick={() => { const b = new Blob([exportData()], { type: 'application/json' }); const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = `pato-cinema-${new Date().toISOString().slice(0, 10)}.json`; a.click(); }}><Icon.dl /> Exportar copia</button>
          <label className="btn">Importar copia<input type="file" accept="application/json" hidden onChange={(e) => { const f = e.target.files[0]; if (!f) return; f.text().then((t) => { try { importData(t); toast('Datos importados', 'CheckCircle2'); } catch { toast('Archivo no válido', 'AlertTriangle'); } }); }} /></label>
          <button className="btn" onClick={() => { clearCache(); toast('Caché del catálogo vaciada', 'RotateCcw'); }}>Vaciar caché</button>
        </div>
      </div>

      <div className="glass panel">
        <h2 className="h2" style={{ fontSize: 26 }}><Ico name="Smartphone" size={20} className="inl" /> Instalar como app</h2>
        <ul className="muted" style={{ paddingLeft: 20, fontSize: 14, marginBottom: 0 }}>
          <li><b>PC (Chrome/Edge):</b> icono de instalar en la barra de direcciones.</li>
          <li><b>Android:</b> menú ⋮ → «Instalar app» / «Añadir a pantalla de inicio».</li>
          <li><b>iPhone/iPad:</b> Safari → Compartir → «Añadir a pantalla de inicio».</li>
        </ul>
        <p className="faint" style={{ fontSize: 12.5, marginBottom: 0 }}>Datos de películas: Wikidata, Wikipedia (CC BY-SA), TMDB (este producto usa la API de TMDB pero no está avalado ni certificado por TMDB) e Internet Archive.</p>
      </div>
    </div>
  );
}


function JellyfinPanel() {
  const cur = useStore((s) => s.settings.jellyfin) || {};
  const [url, setUrl] = useState(cur.url || ''); const [key, setKey] = useState(cur.key || ''); const [busy, setBusy] = useState(false);
  const test = async () => {
    setBusy(true);
    try { const r = await jfTest(url.trim(), key.trim()); setUrl(r.url); setSetting('jellyfin', { url: r.url, key: key.trim(), name: r.name }); toast(`Conectado a ${r.name}`, 'CheckCircle2'); }
    catch (e) { toast(e.message, 'AlertTriangle'); }
    setBusy(false);
  };
  return (
    <details className="glass panel stack jf-panel" open={!!cur.url}>
      <summary className="h2" style={{ fontSize: 22, cursor: 'pointer' }}><Ico name="Monitor" size={20} className="inl" /> Tus propios vídeos (opcional, avanzado)</summary>
      <p className="muted" style={{ margin: '10px 0 0' }}><b>No necesitas esto para usar Pato Cinema.</b> Es solo para quien ya guarda películas o series propias en su ordenador.</p>
      <p className="muted" style={{ margin: 0 }}>Jellyfin es un programa gratuito que se instala en un ordenador y convierte esa carpeta de vídeos en tu «Netflix de casa». Si lo tienes, conéctalo aquí y Pato Cinema reproducirá esos archivos dentro de la app, con su ficha, tu progreso y pantalla completa. Si no sabes qué es, puedes ignorar este apartado.</p>
      <ol className="muted" style={{ margin: 0, paddingLeft: 20, fontSize: 14 }}>
        <li>En Jellyfin: Panel de control → Claves de API → <b>+</b> (ponle de nombre «Pato Cinema»).</li>
        <li>Pega aquí la dirección del servidor (por ejemplo <code>http://192.168.1.20:8096</code>) y la clave.</li>
      </ol>
      <div className="row">
        <input className="input grow" placeholder="http://tu-servidor:8096" value={url} onChange={(e) => setUrl(e.target.value)} style={{ minWidth: 220 }} />
        <input className="input grow" type="password" placeholder="Clave de API de Jellyfin" value={key} onChange={(e) => setKey(e.target.value)} style={{ minWidth: 200 }} />
      </div>
      <div className="row">
        <button className="btn primary" onClick={test} disabled={busy || !url.trim() || !key.trim()}>{busy ? 'Conectando…' : 'Conectar y probar'}</button>
        {cur.url && <button className="btn solid" onClick={() => { setSetting('jellyfin', null); setUrl(''); setKey(''); toast('Servidor desconectado', 'Info'); }}>Desconectar</button>}
      </div>
      <div className="faint" style={{ fontSize: 13 }}>Estado: {cur.url ? `Conectado a ${cur.name || cur.url}` : 'Sin servidor'} · Los datos se guardan solo en este dispositivo.</div>
    </details>
  );
}

function SharePanel() {
  const [canInstall, setCanInstall] = useState(!!window.__patoInstall);
  useEffect(() => { const f = () => setCanInstall(true); addEventListener('pato-installable', f); return () => removeEventListener('pato-installable', f); }, []);
  const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  const local = /^(localhost|127\.|192\.168\.|10\.)/.test(location.hostname);
  const link = location.origin + location.pathname.replace(/index\.html$/, '');
  const install = async () => { const e = window.__patoInstall; if (!e) return; e.prompt(); const r = await e.userChoice.catch(() => null); if (r?.outcome === 'accepted') toast('¡Instalada! Ya la tienes como app', 'CheckCircle2'); window.__patoInstall = null; setCanInstall(false); };
  const share = async () => {
    if (navigator.share) { try { await navigator.share({ title: 'Pato Cinema', text: 'Mi videoclub: Pato Cinema', url: link }); } catch {} return; }
    try { await navigator.clipboard.writeText(link); toast('Enlace copiado', 'Copy'); } catch { toast(link, 'Link2', 6000); }
  };
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
  return (
    <div className="glass panel stack">
      <h2 className="h2" style={{ fontSize: 26 }}><Ico name="Share2" size={20} className="inl" /> Instalar y compartir</h2>
      {standalone ? <p className="muted" style={{ margin: 0 }}><Ico name="CheckCircle2" size={16} className="inl" /> Estás usando Pato Cinema como app instalada.</p>
        : <p className="muted" style={{ margin: 0 }}>Instálala para abrirla como una app, a pantalla completa y desde el escritorio o la pantalla de inicio.</p>}
      <div className="row">
        {!standalone && canInstall && <button className="btn primary" onClick={install}><Ico name="Download" size={17} /> Instalar Pato Cinema</button>}
        {!local && <button className="btn" onClick={share}><Ico name="Share2" size={17} /> Compartir enlace</button>}
      </div>
      {!standalone && !canInstall && <p className="faint" style={{ margin: 0, fontSize: 13.5 }}>{ios ? 'En iPhone o iPad: botón Compartir de Safari → «Añadir a pantalla de inicio».' : 'En Android: menú ⋮ del navegador → «Instalar app». En PC: icono de instalar en la barra de direcciones.'}</p>}
      {local && <p className="faint" style={{ margin: 0, fontSize: 13.5 }}>Ahora la usas desde tu PC. Para pasársela a otra persona con Windows, compártele el archivo <b>Pato Cinema.zip</b> de la carpeta <i>compartir</i>. Para celulares, cuando esté publicada en internet tendrás aquí un enlace para compartir.</p>}
      <PhoneQr local={local} link={link} />
    </div>
  );
}

// QR para abrirla en el celular: desde la web publicada, o en casa por la misma Wi-Fi que este PC
function PhoneQr({ local, link }) {
  const [url, setUrl] = useState(local ? null : link);
  useEffect(() => { if (local) fetch('lan').then((r) => r.json()).then((l) => Array.isArray(l) && l[0] && setUrl(l[0])).catch(() => {}); }, [local]);
  const svg = useMemo(() => { if (!url) return null; const q = qrcode(0, 'M'); q.addData(url); q.make(); return q.createSvgTag({ cellSize: 5, margin: 3, scalable: true }); }, [url]);
  if (!svg) return null;
  return (
    <div className="phone-qr">
      <div className="phone-qr-code" dangerouslySetInnerHTML={{ __html: svg }} />
      <div className="stack" style={{ gap: 6 }}>
        <b>{local ? 'Úsala ya en tu celular (misma Wi-Fi)' : 'Ábrela en un celular'}</b>
        <p className="muted" style={{ margin: 0, fontSize: 14 }}>Escanea el código con la cámara del iPhone o del Android. {local ? 'El PC tiene que estar encendido con Pato Cinema abierto. Si Windows pregunta por el firewall, permite el acceso en redes privadas.' : 'Después, «Añadir a pantalla de inicio» para tenerla como app.'}</p>
        <code style={{ fontSize: 13, wordBreak: 'break-all' }}>{url}</code>
      </div>
    </div>
  );
}

function CloudPanel() {
  const [st, setSt] = useState(cloudStatus());
  useEffect(() => onCloud(setSt), []);
  const has = !!clientId();
  const go = async (f) => { try { await f(); toast('Sincronizado con tu cuenta de Google', 'CheckCircle2'); } catch (e) { toast(e.message, 'AlertTriangle'); } };
  return (
    <div className="glass panel stack">
      <h2 className="h2" style={{ fontSize: 26 }}><Ico name="User" size={20} className="inl" /> Tu cuenta: no pierdas nada</h2>
      <p className="muted" style={{ margin: 0 }}>Entra con Google y tus alquileres, vistas, notas, listas y por dónde ibas se guardan en tu Google Drive (en una carpeta privada que solo usa Pato Cinema). Al abrir la app en otro celular o PC con la misma cuenta, aparece todo.</p>
      {st.user ? (
        <div className="row" style={{ gap: 12 }}>
          {st.user.picture && <img src={st.user.picture} alt="" style={{ width: 42, height: 42, borderRadius: '50%' }} />}
          <div className="grow"><b>{st.user.name}</b><div className="faint" style={{ fontSize: 13 }}>{st.user.email}{st.last ? ` · sincronizado ${new Date(st.last).toLocaleString('es')}` : ''}</div></div>
          <button className="btn" disabled={st.busy} onClick={() => go(() => syncNow(true))}><Ico name="Repeat" size={16} /> {st.busy ? 'Sincronizando…' : 'Sincronizar'}</button>
          <button className="btn" onClick={signOut}>Salir</button>
        </div>
      ) : has ? (
        <div className="row"><button className="btn primary" disabled={st.busy} onClick={() => go(signIn)}><Ico name="User" size={17} /> {st.busy ? 'Conectando…' : 'Entrar con Google'}</button></div>
      ) : (
        <p className="faint" style={{ margin: 0, fontSize: 13.5 }}>Se activa cuando la app está publicada en internet con su permiso de Google configurado. Mientras tanto, puedes pasar tus datos a otro dispositivo con «Exportar» e «Importar» más abajo.</p>
      )}
      {st.error && <p className="faint" style={{ margin: 0, fontSize: 13, color: '#ff8fa3' }}>{st.error}</p>}
    </div>
  );
}

// Pato con inteligencia artificial: la clave de Claude de la propia persona, guardada solo en este aparato
function PatoIA() {
  const [hay, setHay] = useState(() => !!claveIA()); const [k, setK] = useState(''); const [estado, setEstado] = useState('');
  const guardar = async () => { const v = k.trim(); if (!/^sk-ant-/.test(v)) { setEstado('Esa no parece una clave de Claude: empieza con «sk-ant-».'); return; } guardarClaveIA(v); setK(''); setEstado('Probando…'); const r = await probarClaveIA(); if (r === 'ok') { setHay(true); setEstado('¡Lista! Ahora Pato charla con inteligencia artificial.'); } else { guardarClaveIA(''); setHay(false); setEstado(r === 'mala' ? 'La clave no anda: revisá que esté completa.' : r === 'sin-permiso' ? 'La clave no tiene permiso para usar Claude.' : 'No se pudo comprobar: revisá la conexión.'); } };
  return (
    <div className="glass panel stack">
      <h2 className="h2" style={{ fontSize: 26 }}><Ico name="Sparkles" size={20} className="inl" /> Pato con inteligencia artificial</h2>
      <p className="muted" style={{ margin: 0 }}>Con una clave de Claude, a Pato le hablás de lo que quieras desde el control, como a una persona, y te ayuda a elegir qué mirar. Sin clave, Pato igual te ayuda, pero entiende menos cosas.</p>
      <p className="muted" style={{ margin: 0 }}>La clave se pone en el aparato donde se ve la tele (esta PC o la tele) y queda guardada solo acá. Se consigue en <b>platform.claude.com</b>, en «API Keys»; Anthropic cobra lo que se usa: una charla cuesta unos pocos centavos de dólar.</p>
      {hay ? <div className="row" style={{ gap: 10, alignItems: 'center' }}><span><Ico name="CheckCircle2" size={16} className="inl" /> Pato ya usa inteligencia artificial en este aparato.</span><button className="btn" onClick={() => { guardarClaveIA(''); setHay(false); setEstado('Clave borrada.'); }}>Borrar la clave</button></div>
        : <form className="row" style={{ gap: 8 }} onSubmit={(e) => { e.preventDefault(); guardar(); }}><input className="input" type="password" autoComplete="off" spellCheck={false} placeholder="Pegá tu clave de Claude (sk-ant-…)" value={k} onChange={(e) => setK(e.target.value)} style={{ flex: 1, minWidth: 0 }} /><button className="btn" type="submit">Guardar</button></form>}
      {estado && <p className="faint" style={{ margin: 0 }} role="status">{estado}</p>}
    </div>
  );
}
