import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Ico } from '../components/icons.jsx';
import { Loader, useAsync, toast, SubLines } from '../components/ui.jsx';
import { workPath } from '../lib/router.js';
import { iaFiles } from '../lib/archive.js';
import { fetchSub, subLang, isAsr, toVtt, vttUrl, canTranslate, translateVtt, castVideo, seedSpanish, twoLines } from '../lib/subs.js';

// Pato TV: canales que emiten «en vivo» películas y series completas de dominio público.
// La programación es la misma para todos: depende de la hora, como la tele de verdad.
const EPOCH = Date.UTC(2026, 0, 1);
const pad = (n) => String(n).padStart(2, '0');
const hm = (d) => `${pad(d.getHours())}:${pad(d.getMinutes())}`;

function onAir(ch, now = Date.now()) {
  const total = ch.items.reduce((a, b) => a + b.dur, 0);
  if (!total) return null;
  let t = ((now - EPOCH) / 1000 + ch.n * 7919) % total; // cada canal va desfasado
  for (let i = 0; i < ch.items.length; i++) {
    const it = ch.items[i];
    if (t < it.dur) {
      const n1 = ch.items[(i + 1) % ch.items.length], n2 = ch.items[(i + 2) % ch.items.length];
      const endsAt = new Date(now + (it.dur - t) * 1000);
      return { i, it, offset: t, startedAt: new Date(now - t * 1000), endsAt, next: n1, nextAt: endsAt, after: n2, afterAt: new Date(endsAt.getTime() + n1.dur * 1000) };
    }
    t -= it.dur;
  }
  return null;
}

export default function Tv() {
  const { data: channels, loading, error } = useAsync(() => fetch('seed/tv/channels.json').then((r) => { if (!r.ok) throw new Error('Sin programación'); return r.json(); }).then((l) => l.filter((c) => c.items.length)), []);
  if (loading) return <div className="ptv"><div className="ptv-center"><Loader text="Encendiendo la tele…" /></div></div>;
  if (error || !channels?.length) return <div className="ptv"><div className="ptv-center"><Ico name="Tv" size={44} /><p>No hay programación disponible ahora.</p><a className="btn" href="#/">Volver</a></div></div>;
  return <TvSet channels={channels} />;
}

const STYLES = [['retro', 'Retro de madera'], ['moderna', 'Pantalla plana'], ['plasma', 'Plateada 2000'], ['cine', 'Cine sin marco']];
function TvSet({ channels }) {
  const [look, setLook] = useState(() => { try { return localStorage.getItem('patotv:look') || 'retro'; } catch { return 'retro'; } });
  const nextLook = () => { const i = STYLES.findIndex(([k]) => k === look); const n = STYLES[(i + 1) % STYLES.length]; setLook(n[0]); try { localStorage.setItem('patotv:look', n[0]); } catch {} toast(`Tele: ${n[1]}`, 'Tv'); };
  const [ci, setCi] = useState(() => { const s = +sessionStorage.getItem('patotv:ch'); return s >= 0 && s < channels.length ? s : 0; });
  const ch = channels[ci];
  const [air, setAir] = useState(() => onAir(ch));
  const [staticOn, setStatic] = useState(true);
  const [osd, setOsd] = useState(true);
  const [muted, setMuted] = useState(false);
  const [vol, setVol] = useState(0.9);
  const [needTap, setNeedTap] = useState(false);
  const [fs, setFs] = useState(false);
  const [digits, setDigits] = useState('');
  const [cc, setCc] = useState(() => { try { return localStorage.getItem('patotv:cc') !== '0'; } catch { return true; } });
  const [sub, setSub] = useState(null); // { url, label }
  const [ccMsg, setCcMsg] = useState(null);
  const [, tick] = useState(0);
  const vref = useRef(); const swipe = useRef(null); const screenRef = useRef(); const noiseRef = useRef(); const osdT = useRef(); const digT = useRef();

  const showOsd = () => { setOsd(true); clearTimeout(osdT.current); osdT.current = setTimeout(() => setOsd(false), 3500); };
  const autoMuted = useRef(false);
  const tune = useCallback((k) => { const n = (k + channels.length) % channels.length; if (autoMuted.current) { autoMuted.current = false; setMuted(false); setNeedTap(false); } setCi(n); try { sessionStorage.setItem('patotv:ch', String(n)); } catch {} }, [channels.length]);
  const tuneNum = (num) => { const j = channels.findIndex((c) => c.n === num); if (j >= 0) tune(j); else toast(`El canal ${num} no existe`, 'Tv'); };
  const press = (d) => {
    const s = (digits + d).slice(-2); setDigits(s); showOsd(); clearTimeout(digT.current);
    digT.current = setTimeout(() => { tuneNum(+s); setDigits(''); }, s.length >= 2 ? 300 : 1300);
  };

  // Sintonizar: estática, buscar lo que se está emitiendo y saltar al minuto exacto
  const [prog, setProg] = useState(0); // avanza al siguiente programa
  const [yt, setYt] = useState(null);  // programa de un canal oficial de YouTube
  const ytRef = useRef(); const skipRef = useRef(0); const shift = useRef({ ci: -1, ms: 0 });
  const now2 = () => Date.now() + (shift.current.ci === ci ? shift.current.ms : 0);
  useEffect(() => {
    if (shift.current.ci !== ci) shift.current = { ci, ms: 0 };
    const a = onAir(ch, now2()); setAir(a); setStatic(true); showOsd(); setSub(null);
    const v = vref.current; if (!v || !a) return;
    if (a.it.yt) {
      // YouTube: se incrusta en la pantalla y arranca en el minuto que se está «emitiendo»
      v.pause(); v.removeAttribute('src'); v.load();
      setYt({ id: a.it.yt, start: Math.floor(a.offset), k: Date.now() });
      // los celulares no dejan arrancar con sonido: arranca sin sonido y con un toque se activa
      if (!window.__ptvGesture) setNeedTap(true);
      const s = setTimeout(() => setStatic(false), 1100);
      const end = setTimeout(() => setProg((x) => x + 1), Math.max(1000, (a.it.dur - a.offset) * 1000 + 800));
      return () => { clearTimeout(s); clearTimeout(end); };
    }
    setYt(null);
    let hls = null;
    if (a.it.live) {
      // señal en vivo (HLS): Safari/iPhone la reproduce directo; el resto con hls.js
      const go = () => v.play().then(() => setNeedTap(false)).catch(() => { autoMuted.current = true; v.muted = true; setMuted(true); v.play().catch(() => {}); setNeedTap(true); });
      if (v.canPlayType('application/vnd.apple.mpegurl')) { v.src = a.it.url; v.load(); v.addEventListener('loadedmetadata', go, { once: true }); }
      else import('hls.js').then(({ default: Hls }) => { if (vref.current !== v) return; hls = new Hls({ enableWorker: true, lowLatencyMode: false }); hls.loadSource(a.it.url); hls.attachMedia(v); hls.on(Hls.Events.MANIFEST_PARSED, go); hls.on(Hls.Events.ERROR, (_, d) => { if (d.fatal) { toast('Esta señal en vivo no está disponible ahora. Cambiando…', 'Tv'); setTimeout(() => tune(ci + 1), 1500); } }); });
      const onPlayingL = () => setStatic(false);
      v.addEventListener('playing', onPlayingL);
      const stallL = setTimeout(() => { if (v.readyState < 2) { toast('Esta señal en vivo tarda en cargar. Cambiando…', 'Tv'); tune(ci + 1); } }, 20000);
      return () => { clearTimeout(stallL); v.removeEventListener('playing', onPlayingL); hls?.destroy(); v.removeAttribute('src'); v.load(); };
    }
    v.src = `${a.it.url}#t=${Math.floor(a.offset)}`; v.load();
    const onMeta = () => { const cur = onAir(ch, now2()); v.currentTime = Math.min(cur?.offset || a.offset, (v.duration || a.it.dur) - 5); v.play().then(() => setNeedTap(false)).catch(() => { autoMuted.current = true; v.muted = true; setMuted(true); v.play().catch(() => {}); setNeedTap(true); }); };
    const onPlaying = () => { setStatic(false); skipRef.current = 0; };
    const onEnded = () => setProg((x) => x + 1);
    const onErr = () => { setStatic(true); skipRef.current += 1; if (skipRef.current <= 3) { shift.current.ms += Math.max(1, a.it.dur - a.offset + 1) * 1000; setTimeout(() => setProg((x) => x + 1), 900); return; } skipRef.current = 0; setTimeout(() => toast('Este canal tiene problemas de señal. Cambiando…', 'Tv'), 300); setTimeout(() => tune(ci + 1), 2000); };
    v.addEventListener('loadedmetadata', onMeta); v.addEventListener('playing', onPlaying); v.addEventListener('ended', onEnded); v.addEventListener('error', onErr);
    // si en 12 s no arrancó (servidor lento), se pasa al siguiente programa como si fuera un error
    const stall = setTimeout(() => { if (v.readyState < 2) onErr(); }, 12000);
    return () => { clearTimeout(stall); v.removeEventListener('loadedmetadata', onMeta); v.removeEventListener('playing', onPlaying); v.removeEventListener('ended', onEnded); v.removeEventListener('error', onErr); };
  }, [ci, prog]);
  // Precarga de los canales vecinos (anterior y siguiente): al cambiar, la imagen aparece casi al instante
  const pre = useRef([]);
  useEffect(() => {
    const t = setTimeout(() => {
      pre.current.forEach((v) => { v.removeAttribute('src'); v.load(); }); pre.current = [];
      for (const k of [ci + 1, ci - 1]) {
        const c2 = channels[(k + channels.length) % channels.length]; const a2 = onAir(c2, Date.now() + 4000);
        if (!a2 || a2.it.live || a2.it.yt || !a2.it.url) continue;
        const v = document.createElement('video'); v.muted = true; v.preload = 'auto'; v.src = `${a2.it.url}#t=${Math.floor(a2.offset)}`; v.load(); pre.current.push(v);
      }
    }, 2500);
    return () => clearTimeout(t);
  }, [ci]);
  useEffect(() => () => pre.current.forEach((v) => { v.removeAttribute('src'); v.load(); }), []);
  // sonido del reproductor de YouTube (silencio, volumen) por la API de mensajes
  const ytCmd = (func, args = []) => ytRef.current?.contentWindow?.postMessage(JSON.stringify({ event: 'command', func, args }), '*');
  useEffect(() => { if (!yt) return; const t = setTimeout(() => { ytCmd(muted || !window.__ptvGesture ? 'mute' : 'unMute'); ytCmd('playVideo'); ytCmd('setVolume', [Math.round(vol * 100)]); }, 1500); return () => clearTimeout(t); }, [yt, muted, vol]);
  useEffect(() => { const v = vref.current; if (v) { v.muted = muted; v.volume = vol; } }, [muted, vol]);
  useEffect(() => { const t = setInterval(() => { setAir(onAir(ch, now2())); tick((x) => x + 1); }, 20000); return () => clearInterval(t); }, [ci]);

  // Subtítulos en español: los del Archive en español, o los ingleses traducidos por Chrome en el propio equipo
  useEffect(() => {
    try { localStorage.setItem('patotv:cc', cc ? '1' : '0'); } catch {}
    if (!cc || !air) { setSub(null); setCcMsg(null); return; }
    if (air.it.yt || air.it.live || air.it.es === 'audio' && !air.it.iaId) { setSub(null); setCcMsg(air.it.yt ? 'Este programa ya está en español' : null); return; }
    let off = false;
    (async () => {
      const pre = await seedSpanish(air.it.iaId); if (off) return;
      if (pre) { setSub(pre); setCcMsg(null); return; }
      if (air.it.es === 'audio') { setCcMsg('Este programa ya está en español'); return; }
      const f = await iaFiles(air.it.iaId).catch(() => null); if (off) return;
      const list = (f?.subs || []); const real = list.filter((s) => !isAsr(s.name));
      if (!list.length) { setCcMsg('Este programa no trae subtítulos'); return; }
      const pick = real.find((s) => subLang(s.name) === 'es') || real[0] || list[0];
      const txt = await fetchSub(pick.url); if (off) return;
      if (!txt) { setCcMsg('Subtítulos no disponibles en esta versión web'); return; }
      const vtt = toVtt(pick.name, txt); const lang = subLang(pick.name);
      if (lang === 'es') { setSub({ url: vttUrl(vtt), label: 'Español' }); setCcMsg(null); return; }
      const can = await canTranslate(lang); if (off) return;
      if (can === 'no') { setSub({ url: vttUrl(vtt), label: 'Inglés' }); setCcMsg('Tu navegador no traduce: subtítulos en inglés'); return; }
      setCcMsg('Traduciendo subtítulos al español…');
      try { const es = await translateVtt(vtt, lang); if (!off) { setSub({ url: vttUrl(es), label: isAsr(pick.name) ? 'Español (aprox.)' : 'Español' }); setCcMsg(null); } }
      catch { if (!off) { setSub({ url: vttUrl(vtt), label: 'Inglés' }); setCcMsg(null); } }
    })();
    return () => { off = true; };
  }, [cc, air?.it.iaId]);
  // Subtítulos dibujados por la app (centrados y siempre dentro de la pantalla curva)
  const [cue, setCue] = useState('');
  useEffect(() => {
    const v = vref.current; if (!v) return; setCue('');
    const tt = v.textTracks; const t = tt[0]; if (!t) return;
    t.mode = sub ? 'hidden' : 'disabled'; if (!sub) return;
    const on = () => setCue(Array.from(t.activeCues || []).map((c) => c.text).join(' '));
    t.addEventListener('cuechange', on); return () => t.removeEventListener('cuechange', on);
  }, [sub]);

  // Ruido de estática dibujado en un canvas pequeño (barato)
  useEffect(() => {
    if (!staticOn) return;
    const c = noiseRef.current; if (!c) return; const x = c.getContext('2d'); const img = x.createImageData(c.width, c.height); let raf;
    const draw = () => { const d = img.data; for (let i = 0; i < d.length; i += 4) { const g = Math.random() * 255; d[i] = d[i + 1] = d[i + 2] = g; d[i + 3] = 255; } x.putImageData(img, 0, 0); raf = requestAnimationFrame(draw); };
    draw(); return () => cancelAnimationFrame(raf);
  }, [staticOn]);

  // Teclado: flechas para canal, números, M silencio, F pantalla completa, C subtítulos
  useEffect(() => {
    const k = (e) => {
      if (e.target.tagName === 'INPUT') return;
      if (e.key === 'ArrowUp' || e.key === 'PageUp') tune(ci + 1); else if (e.key === 'ArrowDown' || e.key === 'PageDown') tune(ci - 1);
      else if (e.key === 'm') setMuted((m) => !m); else if (e.key === 'f') full(); else if (e.key === 'c') setCc((c) => !c);
      else if (/^[0-9]$/.test(e.key)) press(e.key);
    };
    addEventListener('keydown', k); return () => removeEventListener('keydown', k);
  }, [ci, digits]);
  useEffect(() => { const f = () => setFs(!!document.fullscreenElement); document.addEventListener('fullscreenchange', f); return () => document.removeEventListener('fullscreenchange', f); }, []);
  const full = async () => {
    if (document.fullscreenElement) { document.exitFullscreen?.(); return; }
    const el = screenRef.current;
    if (el?.requestFullscreen) { try { await el.requestFullscreen(); await screen.orientation?.lock?.('landscape').catch(() => {}); return; } catch {} }
    vref.current?.webkitEnterFullscreen?.(); // iPhone: pantalla completa nativa del vídeo
  };
  const unmute = () => { window.__ptvGesture = true; setMuted(false); setNeedTap(false); if (yt) { ytCmd('unMute'); ytCmd('playVideo'); } else vref.current?.play().catch(() => {}); };
  const volBy = (d) => { setVol((v) => Math.min(1, Math.max(0, +(v + d).toFixed(2)))); if (muted) unmute(); showOsd(); };

  const mins = air ? Math.floor(air.offset / 60) : 0;
  const pct = air ? (air.offset / air.it.dur) * 100 : 0;
  const now = Date.now();

  return (
    <div className={`ptv look-${look}`}>
      <div className="ptv-room" aria-hidden="true"><i className="ptv-paper" /><i className="ptv-shelf" /><i className="ptv-lamp" /><i className="ptv-floor" /></div>
      <header className="ptv-top">
        <a className="pe-ib" href="#/" aria-label="Volver al vestíbulo"><Ico name="ChevronLeft" size={20} /></a>
        <div className="ptv-brand"><b>Pato TV</b><span className="ptv-live"><i /> EN VIVO</span></div>
        <span className="ptv-clock">{hm(new Date(now))}</span>
      </header>

      <div className="ptv-main">
        <section className="ptv-set">
          <div className="crt">
            <span className="crt-antenna l" /><span className="crt-antenna r" />
            <div className="crt-body">
              <div className={'crt-screen' + (fs ? ' fs' : '')} ref={screenRef} onClick={() => { if (needTap) unmute(); else showOsd(); }} onDoubleClick={full}
                onTouchStart={(e) => { const t = e.touches[0]; swipe.current = { x: t.clientX, y: t.clientY }; }}
                onTouchEnd={(e) => { const s0 = swipe.current; if (!s0) return; const t = e.changedTouches[0]; const dx = t.clientX - s0.x, dy = t.clientY - s0.y; swipe.current = null; if (Math.max(Math.abs(dx), Math.abs(dy)) > 50) tune(ci + ((Math.abs(dx) > Math.abs(dy) ? dx < 0 : dy < 0) ? 1 : -1)); }}>
                {yt && <iframe key={yt.k} ref={ytRef} className="crt-yt" title={air?.it.title || 'Pato TV'} allow="autoplay; encrypted-media"
                  src={`https://www.youtube-nocookie.com/embed/${yt.id}?autoplay=1&start=${yt.start}&controls=0&disablekb=1&rel=0&modestbranding=1&playsinline=1&iv_load_policy=3&fs=0&hl=es&enablejsapi=1&mute=1&origin=${encodeURIComponent(location.origin)}`} />}
                <video ref={vref} playsInline preload="auto" style={yt ? { visibility: 'hidden' } : undefined}>{sub && <track key={sub.url} kind="subtitles" src={sub.url} srcLang="es" label={sub.label} default />}</video>
                <canvas ref={noiseRef} width={160} height={120} className={'crt-noise' + (staticOn ? ' on' : '')} />
                <div className="crt-lines" /><div className="crt-glare" />
                {sub && cue && <SubLines className="crt-sub" lines={twoLines(cue)} />}
                {osd && air && <div className="crt-osd"><span className="ch">{digits ? digits.padEnd(2, '-') : `CH ${pad(ch.n)}`}</span><span>{ch.name.toUpperCase()}</span>{!muted && <span className="vol">VOL {'▮'.repeat(Math.round(vol * 10))}</span>}</div>}
                {osd && air && <div className="crt-info"><b>{air.it.title}{air.it.year ? ` (${air.it.year})` : ''}</b><small>{air.it.live ? '● EN VIVO · señal oficial' : `${hm(air.startedAt)} – ${hm(air.endsAt)} · minuto ${mins}`}{sub ? ` · Subtítulos: ${sub.label}` : ''}</small><i style={{ width: `${pct}%` }} /></div>}
                {needTap && <button className="crt-tap" onClick={(e) => { e.stopPropagation(); unmute(); }}><Ico name="Volume2" size={18} /> Toca para activar el sonido</button>}
                {fs && <div className="crt-fsbar" onClick={(e) => e.stopPropagation()}>
                  <button onClick={() => tune(ci - 1)} aria-label="Canal anterior"><Ico name="ChevronDown" size={20} /></button>
                  <span>CH {pad(ch.n)} · {ch.name}</span>
                  <button onClick={() => tune(ci + 1)} aria-label="Canal siguiente"><Ico name="ChevronUp" size={20} /></button>
                  <button onClick={() => setCc((c) => !c)} aria-label="Subtítulos" className={cc ? 'on' : ''}><Ico name="Subtitles" size={19} /></button>
                  <button onClick={full} aria-label="Salir de pantalla completa"><Ico name="Minimize" size={20} /></button>
                </div>}
              </div>
              <div className="crt-panel">
                <div className="crt-led">{pad(ch.n)}</div>
                <button className="crt-knob" onClick={() => tune(ci + 1)} aria-label="Canal siguiente" title="Canal +" style={{ transform: `rotate(${ci * 40}deg)` }}><i /></button>
                <button className="crt-knob sm" onClick={() => setMuted((m) => !m)} aria-label={muted ? 'Activar sonido' : 'Silenciar'} title="Volumen" style={{ transform: `rotate(${muted ? -120 : vol * 240 - 120}deg)` }}><i /></button>
                <div className="crt-grill" />
                <span className="crt-brand">PATO</span>
              </div>
            </div>
            <div className="crt-feet"><i /><i /></div>
          </div>
          <div className="ptv-quick" role="group" aria-label="Cambiar de canal">
            <button className="rk" onClick={() => tune(ci - 1)} aria-label="Canal anterior"><Ico name="ChevronLeft" size={22} /></button>
            <span className="ptv-qch"><b>{pad(ch.n)}</b><small>{ch.name}</small></span>
            <button className="rk" onClick={() => tune(ci + 1)} aria-label="Canal siguiente"><Ico name="ChevronRight" size={22} /></button>
            <button className={'rk' + (cc ? ' on' : '')} onClick={() => setCc((c) => !c)} aria-label="Subtítulos en español"><b>CC</b></button>
            <button className="rk" onClick={() => castVideo(vref.current, toast)} aria-label="Ver en la tele"><Ico name="Cast" size={18} /></button>
            <button className="rk" onClick={nextLook} aria-label="Cambiar el estilo de la tele" title="Estilo de la tele"><Ico name="Monitor" size={18} /></button>
            <button className="rk gold" onClick={full} aria-label="Pantalla completa"><Ico name="Maximize" size={18} /></button>
          </div>
          <div className="ptv-console" aria-hidden="true"><span className="vcr"><i>{hm(new Date(now))}</i></span><span className="ptv-tapes"><i /><i /><i /><i /></span></div>
        </section>

        <aside className="ptv-side">
          {air && (
            <div className="ptv-now">
              <small className="ptv-kicker">Ahora en el {pad(ch.n)} · {ch.name}</small>
              <b>{air.it.title}</b>
              {air.it.live ? <span className="muted">● En vivo · señal oficial y gratuita del canal</span> : <>
              <span className="muted">{air.it.year ? `${air.it.year} · ` : ''}{hm(air.startedAt)} – {hm(air.endsAt)}</span>
              <div className="ptv-bar"><i style={{ width: `${pct}%` }} /></div>
              <span className="faint">Luego, a las {hm(air.nextAt)}: {air.next.title}</span></>}
              {ch.ads && <span className="ptv-ads"><Ico name="Tv" size={14} /> Canal oficial de YouTube · puede tener publicidad</span>}
              {ccMsg && <span className="ptv-ccmsg"><Ico name="Subtitles" size={14} /> {ccMsg}</span>}
              {air.it.iaId && <a className="btn sm" href={workPath(`ia-${air.it.iaId}`)}><Ico name="Play" size={15} /> Verla desde el principio</a>}
            </div>
          )}

          <div className="remote" role="group" aria-label="Mando a distancia">
            <div className="rm-ir" aria-hidden="true" />
            <div className="rm-row">
              <button className={'rk red' + (muted ? ' on' : '')} onClick={() => (muted ? unmute() : setMuted(true))} aria-label={muted ? 'Activar sonido' : 'Silenciar'}><Ico name={muted ? 'VolumeX' : 'Volume2'} size={18} /></button>
              <button className={'rk' + (cc ? ' on' : '')} onClick={() => setCc((c) => !c)} aria-label="Subtítulos en español" title="Subtítulos en español"><b>CC</b><small>ES</small></button>
              <button className="rk" onClick={() => castVideo(vref.current, toast)} aria-label="Ver en la tele" title="Ver en la tele (Chromecast, Smart TV, AirPlay)"><Ico name="Cast" size={17} /></button>
              <button className="rk gold" onClick={full} aria-label="Pantalla completa"><Ico name="Maximize" size={17} /></button>
            </div>
            <div className="rm-looks" role="group" aria-label="Estilo de la tele">{STYLES.map(([k, l]) => <button key={k} className={'rm-look' + (look === k ? ' on' : '')} onClick={() => { setLook(k); try { localStorage.setItem('patotv:look', k); } catch {} }}>{l}</button>)}</div>
            <div className="rm-pad">
              {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => <button key={n} className="rk num" onClick={() => press(String(n))}>{n}</button>)}
              <button className="rk num" onClick={() => document.querySelector('.ptv-guide')?.scrollIntoView({ behavior: 'smooth' })} aria-label="Guía"><Ico name="LayoutGrid" size={16} /></button>
              <button className="rk num" onClick={() => press('0')}>0</button>
              <button className="rk num" onClick={() => tune(ci)} aria-label="Volver a sintonizar"><Ico name="RotateCcw" size={16} /></button>
            </div>
            <div className="rm-rockers">
              <div className="rocker"><button onClick={() => volBy(0.1)} aria-label="Subir volumen"><Ico name="Plus" size={18} /></button><span>VOL</span><button onClick={() => volBy(-0.1)} aria-label="Bajar volumen"><Ico name="Minus" size={18} /></button></div>
              <div className="rocker"><button onClick={() => tune(ci + 1)} aria-label="Canal siguiente"><Ico name="ChevronUp" size={20} /></button><span>CH</span><button onClick={() => tune(ci - 1)} aria-label="Canal anterior"><Ico name="ChevronDown" size={20} /></button></div>
            </div>
            <span className="rm-logo">PATO</span>
          </div>
        </aside>
      </div>

      <section className="ptv-guide" aria-label="Guía de canales">
        <div className="ptv-more">
          <span className="ptv-more-t"><b>¿Dibujos, series retro y películas dobladas al español?</b><small>Los dibujos con dueño (Hanna-Barbera, Warner, MGM…) solo se pueden ver gratis y legal en sus canales oficiales, que traen publicidad; se abren en su app o web.</small></span>
          <a className="btn sm" href="https://pluto.tv/latam/live-tv" target="_blank" rel="noreferrer"><Ico name="Tv" size={16} /> Pluto TV en español</a>
          <a className="btn sm" href="https://vix.com/es-es" target="_blank" rel="noreferrer"><Ico name="Languages" size={16} /> ViX gratis</a>
        </div>
        <h2 className="ptv-gh"><Ico name="CalendarClock" size={20} /> Guía de programación</h2>
        {[['En español', (c) => c.es === 'audio' && !c.live], ['En vivo · señales oficiales', (c) => c.live], ['Sin palabras: cine mudo, dibujos y archivo', (c) => c.es === 'mute'], ['Dibujos animados clásicos (en inglés, muy visuales)', (c) => c.es === 'en'], ['Subtitulados al español', (c) => c.es === 'sub' || !c.es]].map(([h, test]) => channels.some(test) && (
          <div key={h} className="ptv-gblock">
            <h3 className="tvg-h">{h}</h3>
            <div className="ptv-gcols" aria-hidden="true"><span>Canal</span><span>Ahora</span><span>Luego</span><span>Después</span></div>
            {channels.map((c, k) => { if (!test(c)) return null; const a = onAir(c, now); if (!a) return null; const p = (a.offset / a.it.dur) * 100; if (c.live) return (
              <button key={c.key} className={'ptv-grow' + (k === ci ? ' on' : '')} onClick={() => { tune(k); window.scrollTo({ top: 0, behavior: 'smooth' }); }}>
                <span className="g-ch"><b>{pad(c.n)}</b><small>{c.name}</small></span>
                <span className="g-now"><b>{a.it.title}</b><small>● En vivo</small></span>
                <span className="g-next"><b>Programación del canal</b><small>las 24 h</small></span>
                <span className="g-after"><b>Señal oficial</b><small>gratis</small></span>
              </button>
            ); return (
              <button key={c.key} className={'ptv-grow' + (k === ci ? ' on' : '')} onClick={() => { tune(k); window.scrollTo({ top: 0, behavior: 'smooth' }); }}>
                <span className="g-ch"><b>{pad(c.n)}</b><small>{c.name}</small></span>
                <span className="g-now"><b>{a.it.title}</b><small>{hm(a.startedAt)} – {hm(a.endsAt)}</small><i style={{ width: `${p}%` }} /></span>
                <span className="g-next"><b>{a.next.title}</b><small>{hm(a.nextAt)}</small></span>
                <span className="g-after"><b>{a.after.title}</b><small>{hm(a.afterAt)}</small></span>
              </button>
            ); })}
          </div>
        ))}
      </section>
    </div>
  );
}
