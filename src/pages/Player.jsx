import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Ico } from '../components/icons.jsx';
import { getWork, freeMatches, seasonsFor, seasonEpisodes, watchFor, embedUrl, EMBED_NAME } from '../lib/catalog.js';
import { iaFiles, iaFindEpisode } from '../lib/archive.js';
import { jfSource, jfConfigured } from '../lib/jellyfin.js';
import { useStore, getState, saveProgress, markWatched, addSource, setSetting } from '../lib/store.js';
import { Loader, useAsync, fmtTime, toast, LegalLinks, SubLines } from '../components/ui.jsx';
import { back, workPath, playPath, go } from '../lib/router.js';
import { castVideo, seedSpanish, twoLines, iaIdFromUrl, fetchSub, subLang, isAsr, toVtt, vttUrl, canTranslate, translateVtt, LANG_NAME } from '../lib/subs.js';
import { download, offlineBlobUrl, saveFile, srtToVtt, isDownloaded, findDownload, offlineWork, workSnapshot, activeFor, onDownloads } from '../lib/offline.js';

const NONE = [];
export default function Player({ id, query }) {
  const ep = query.s ? { s: +query.s, e: +query.e } : null;
  // Sin internet: se usa la ficha guardada al «llevarla a casa»
  const { data: work, loading, error } = useAsync(async () => {
    const saved = offlineWork(id);
    if (saved && !navigator.onLine) return saved;
    try { return await getWork(id); } catch (e) { if (saved) return saved; throw e; }
  }, [id]);
  if (loading) return <div className="player"><Loader text="Cargando la cinta en el reproductor…" /></div>;
  if (error || !work) return <div className="player"><div className="glass strong panel" style={{ textAlign: 'center' }}><h3 className="h2">No pude cargar el vídeo</h3><button className="btn" onClick={() => back()}>Volver</button></div></div>;
  return <PlayerView key={id + (ep ? `-${ep.s}-${ep.e}` : '')} work={work} ep={ep} forId={query.para} take={!!query.llevar} />;
}

const isTouch = () => matchMedia('(pointer: coarse)').matches;

function PlayerView({ work, ep, forId, take }) {
  const itemId = ep ? `${work.id}-s${ep.s}e${ep.e}` : work.id;
  const epLabel = ep ? `T${ep.s} · E${ep.e}` : null;
  const item = useMemo(() => ({ ...work, id: itemId, title: ep ? `${work.title} · ${epLabel}` : work.title }), [work, itemId]);
  const userSources = useStore((s) => s.sources[itemId] || (ep ? null : s.sources[work.id]) || NONE);
  const tvPref = useStore((s) => s.settings.tvMode);

  // Fuentes: copia libre completa (Internet Archive), tu Jellyfin, tus enlaces y archivos
  const auto = useAsync(async () => {
    const out = { ia: null, jf: null };
    if (work.src === 'ia') out.ia = await iaFiles(work.iaId);
    else if (!ep) {
      const m = await freeMatches(work).catch(() => []);
      for (const c of m.slice(0, 3)) {
        const f = await iaFiles(c.iaId).catch(() => null);
        const mins = parseInt(String(f?.runtime || '').split(':')[0], 10);
        if (f?.videos?.length && ((mins && mins >= 40) || f.videos[0].size > 250e6)) { out.ia = f; break; }
      }
    }
    else if (ep && work.type === 'tv') {
      // Series clásicas de dominio público: el capítulo completo en el Internet Archive
      const list = await seasonEpisodes(work, ep.s).catch(() => []);
      const cur = list.find((x) => x.n === ep.e);
      const id = cur?.title ? await iaFindEpisode(work.originalTitle || work.title, cur.title).catch(() => null) : null;
      if (id) { const f = await iaFiles(id).catch(() => null); if (f?.videos?.length) out.ia = f; }
    }
    // Sin copia en el Archive: Wikimedia Commons / Library of Congress (nuestro reproductor) o un reproductor
    // incrustado (canal oficial de YouTube, Vimeo, NFB, Dailymotion)
    if (!ep) {
      const w = await watchFor(work).catch(() => null);
      if (w?.pd && !out.ia) {
        const p = w.pd; const key = p.kind === 'commons' ? 'commons-' + p.file : null;
        const tt = (lang) => `https://commons.wikimedia.org/w/api.php?action=timedtext&title=${encodeURIComponent('File:' + p.file)}&lang=${lang}&trackformat=vtt&origin=*`;
        out.ia = { videos: [{ url: p.url, name: (p.file || p.url.split('/').pop()), size: 0, height: p.h || 0, format: p.kind === 'loc' ? 'Library of Congress' : 'Wikimedia Commons' }],
          subs: key ? [p.es ? { name: 'commons.es.vtt', url: tt('es') } : null, p.enSub ? { name: 'commons.en.vtt', url: tt('en') } : null].filter(Boolean) : [], key, mute: p.mute };
      }
      out.embed = w?.embed || null;
    }
    if (jfConfigured()) out.jf = await jfSource(work, ep).catch(() => null);
    return out;
  }, [itemId]);
  const [homeV, setHomeV] = useState(0);
  const home = useMemo(() => findDownload(itemId), [itemId, homeV]);
  const sources = useMemo(() => {
    const l = [];
    if (home) l.push({ url: home.url, label: 'En casa · sin conexión', kind: 'home' });
    if (auto.data?.jf) l.push(auto.data.jf);
    (auto.data?.ia?.videos || []).forEach((v) => l.push({ url: v.url, label: `Copia libre · ${v.format && /Commons|Library/.test(v.format) ? v.format + ' · ' : ''}${v.height ? v.height + 'p' : v.format || 'MP4'} · ${v.size ? ` · ${(v.size / 1048576).toFixed(0)} MB` : ''}`, kind: 'ia', name: v.name, size: v.size }));
    userSources.forEach((s) => l.push({ ...s, kind: 'user' }));
    return l;
  }, [auto.data, userSources, home]);
  const subsIA = auto.data?.ia?.subs || [];
  const emb = auto.data?.embed || null;

  // Capítulos (series): lista de la temporada y siguiente capítulo
  const eps = useAsync(async () => {
    if (!ep) return null;
    const seasons = await seasonsFor(work).catch(() => []);
    const list = await seasonEpisodes(work, ep.s).catch(() => []);
    let next = list.find((x) => x.n === ep.e + 1) ? { s: ep.s, e: ep.e + 1 } : null;
    if (!next && seasons.some((x) => x.n === ep.s + 1)) next = { s: ep.s + 1, e: 1 };
    return { seasons, list, next, cur: list.find((x) => x.n === ep.e) };
  }, [itemId]);

  const [srcIdx, setSrcIdx] = useState(0);
  const [localFile, setLocalFile] = useState(null);
  const src = localFile ? { url: localFile.url, label: localFile.name, kind: 'local' } : sources[srcIdx];

  const wrap = useRef(); const vref = useRef(); const hlsRef = useRef(); const screenRef = useRef(); const normalRef = useRef();
  const [playing, setPlaying] = useState(false); const [t, setT] = useState(0); const [d, setD] = useState(0); const [buf, setBuf] = useState(0);
  const [vol, setVol] = useState(1); const [muted, setMuted] = useState(false); const [rate, setRate] = useState(1);
  const [ui, setUi] = useState(true); const [panel, setPanel] = useState(null); const [tv, setTv] = useState(tvPref);
  const [tracks, setTracks] = useState([]); const [trackIdx, setTrackIdx] = useState(-1);
  const [audio, setAudio] = useState([]); const [audioIdx, setAudioIdx] = useState(0);
  const [levels, setLevels] = useState([]); const [levelIdx, setLevelIdx] = useState(-1);
  const [dl, setDl] = useState(null); const [offline, setOffline] = useState(false);
  const [errMsg, setErrMsg] = useState(null); const [seekFx, setSeekFx] = useState(null); const [fs, setFs] = useState(false);
  const resumed = useRef(false);
  const [waiting, setWaiting] = useState(true);
  const [cueText, setCueText] = useState('');

  // ——— Carga de la fuente ———
  useEffect(() => {
    const v = vref.current; if (!v || !src) return;
    let blobUrl; let cancelled = false; setErrMsg(null); resumed.current = false;
    hlsRef.current?.destroy(); hlsRef.current = null; setAudio([]); setLevels([]);
    (async () => {
      const off = src.kind === 'home' || src.kind === 'ia' || src.kind === 'user' ? await offlineBlobUrl(src.url).catch(() => null) : null;
      if (cancelled) return;
      setOffline(!!off || !!home);
      if (off) { blobUrl = off; v.src = off; }
      else if (/\.m3u8(\?|$)/i.test(src.url) && !v.canPlayType('application/vnd.apple.mpegurl')) {
        const { default: Hls } = await import('hls.js'); if (cancelled) return;
        if (Hls.isSupported()) {
          const h = new Hls({ enableWorker: true }); hlsRef.current = h; h.loadSource(src.url); h.attachMedia(v);
          h.on(Hls.Events.MANIFEST_PARSED, () => setLevels(h.levels.map((l, i) => ({ i, label: l.height ? `${l.height}p` : `${Math.round(l.bitrate / 1000)} kbps` }))));
          h.on(Hls.Events.AUDIO_TRACKS_UPDATED, () => { setAudio(h.audioTracks.map((a, i) => ({ i, label: a.name || a.lang || `Pista ${i + 1}` }))); setAudioIdx(h.audioTrack); });
          h.on(Hls.Events.SUBTITLE_TRACKS_UPDATED, () => setTracks((tr) => [...tr.filter((x) => !x.hls), ...h.subtitleTracks.map((s, i) => ({ label: s.name || s.lang, hls: true, i }))]));
          h.on(Hls.Events.ERROR, (_, e) => { if (e.fatal) setErrMsg('No se pudo reproducir este flujo.'); });
        } else v.src = src.url;
      } else v.src = src.url;
      v.play().catch(() => {});
    })();
    return () => { cancelled = true; if (blobUrl) URL.revokeObjectURL(blobUrl); };
  }, [src?.url]);

  // Subtítulos de la copia libre: primero en español; si solo hay en otro idioma, Pato los traduce en el equipo
  const [trMsg, setTrMsg] = useState(null);
  const iaSrcId = work.iaId || auto.data?.ia?.key || iaIdFromUrl(auto.data?.ia?.videos?.[0]?.url);
  const subsKey = useRef(null);
  useEffect(() => {
    if (!iaSrcId || !auto.data) return;
    if (subsKey.current === iaSrcId) return; subsKey.current = iaSrcId;
    let off = false;
    (async () => {
      // 1) subtítulos en español ya traducidos para la app (van en cualquier dispositivo)
      const pre = await seedSpanish(iaSrcId); if (off) return;
      if (pre) { setTracks((tr) => { const n = [pre, ...tr]; setTimeout(() => setTrackIdx(0), 60); return n; }); return; }
      if (!subsIA.length) return;
      // Primero los subtítulos hechos por personas; los automáticos (.asr) solo si no hay otros
      const real = subsIA.filter((s) => !isAsr(s.name)); const asr = !real.length;
      const good = (asr ? subsIA : real).slice(0, 6);
      const got = (await Promise.all(good.map(async (s) => { const txt = await fetchSub(s.url); if (!txt) return null; const lang = subLang(s.name); const vtt = toVtt(s.name, txt); return { lang, vtt, label: (LANG_NAME[lang] || s.name) + (asr ? ' (automáticos)' : '') }; }))).filter(Boolean);
      if (off || !got.length) return;
      const seen = {}; const list = got.map((g) => { seen[g.lang] = (seen[g.lang] || 0) + 1; return { label: g.label + (seen[g.lang] > 1 ? ` ${seen[g.lang]}` : ''), url: vttUrl(g.vtt), lang: g.lang, vtt: g.vtt }; });
      const es = list.find((x) => x.lang === 'es');
      const srcSub = !es && (list.find((x) => x.lang === 'en') || list[0]);
      const can = srcSub ? await canTranslate(srcSub.lang) : 'no';
      if (off) return;
      const extra = srcSub && can !== 'no' ? [{ label: asr ? 'Español (traducción aproximada)' : 'Español (traducción automática)', lang: 'es', pending: true, from: srcSub.lang, vtt: srcSub.vtt }] : [];
      setTracks((tr) => {
        const n = [...tr, ...extra, ...list];
        const want = es ? n.indexOf(es) : extra.length && can !== 'downloadable' ? n.indexOf(extra[0]) : -1; // quien habla español los ve en español sin tocar nada
        if (want >= 0) setTimeout(() => pickTrack(want, n), 60);
        return n;
      });
    })();
    return () => { off = true; };
  }, [iaSrcId, auto.data]);
  const pickTrack = async (i, list = tracks) => {
    const cur = list[i];
    if (!cur?.pending) { setTrackIdx(i); return; }
    setTrMsg('Pato está traduciendo los subtítulos al español…');
    try {
      const es = await translateVtt(cur.vtt, cur.from, (p) => setTrMsg(`Traduciendo subtítulos al español… ${Math.round(p * 100)}%`));
      const url = vttUrl(es);
      setTracks((tr) => tr.map((x) => (x === cur ? { label: 'Español (traducido)', lang: 'es', url } : x)));
      setTrackIdx(i); setTrMsg(null);
    } catch { setTrMsg(null); toast('No se pudieron traducir los subtítulos en este navegador', 'Subtitles'); }
  };
  useEffect(() => {
    const v = vref.current; if (!v) return;
    const tt = v.textTracks; for (let i = 0; i < tt.length; i++) tt[i].mode = 'disabled';
    const cur = tracks[trackIdx];
    if (cur?.hls && hlsRef.current) { hlsRef.current.subtitleTrack = cur.i; return; }
    if (hlsRef.current) hlsRef.current.subtitleTrack = -1;
    // la app dibuja el subtítulo (siempre entero, encima de los controles y dentro de la tele)
    const k = tracks.filter((x) => !x.hls && !x.pending).indexOf(cur); setCueText('');
    if (k >= 0 && tt[k]) {
      const t = tt[k]; t.mode = 'hidden';
      const on = () => setCueText(Array.from(t.activeCues || []).map((c) => c.text.replace(/<[^>]+>/g, '')).join(' '));
      t.addEventListener('cuechange', on); return () => t.removeEventListener('cuechange', on);
    }
  }, [trackIdx, tracks]);

  // ——— Progreso ———
  const persist = useCallback(() => {
    const v = vref.current; if (!v || !v.duration || !isFinite(v.duration) || v.currentTime < 5) return;
    saveProgress(item, v.currentTime, v.duration);
    if (ep) saveProgress(work, v.currentTime, v.duration, { s: ep.s, e: ep.e });
    if (forId) { const st = getState().library[forId]; if (st?.item) saveProgress({ ...st.item, id: forId }, v.currentTime, v.duration, { via: work.id }); }
    if (v.currentTime / v.duration > 0.93 && !getState().library[item.id]?.watched?.length) { markWatched(item, true); toast(ep ? 'Capítulo visto' : '¡Terminada! Marcada como vista', 'CheckCircle2'); }
  }, [item, work, ep, forId]);
  useEffect(() => { const i = setInterval(persist, 5000); const u = () => persist(); addEventListener('pagehide', u); return () => { clearInterval(i); removeEventListener('pagehide', u); persist(); }; }, [persist]);
  // ——— Vigilante de cortes: si el vídeo se queda cargando, se reconecta solo y, si sigue igual,
  // cambia a otra copia (más ligera) en el mismo segundo. Nunca deja la pantalla trancada.
  const resumeAt = useRef(null); const lastT = useRef(0); const stall = useRef({ secs: 0, tries: 0 }); const [fixing, setFixing] = useState(null);
  useEffect(() => { stall.current = { secs: 0, tries: 0 }; setFixing(null); }, [src?.url]);
  const nextSource = useCallback(() => {
    const v = vref.current; if (!v || !src) return false;
    const alt = sources.findIndex((x, i) => i !== srcIdx && x.kind === src.kind && (x.size || 0) <= (src.size || Infinity));
    const any = alt >= 0 ? alt : sources.findIndex((x, i) => i > srcIdx);
    if (any < 0) return false;
    resumeAt.current = Math.max(v.currentTime || 0, lastT.current || 0) || resumeAt.current; setSrcIdx(any); return true;
  }, [sources, srcIdx, src]);
  useEffect(() => {
    const i = setInterval(() => {
      const v = vref.current; if (!v || !src || localFile || src.kind === 'home') return;
      if (v.readyState >= 3 && v.currentTime > 1) lastT.current = v.currentTime;
      const stuck = !v.paused && !v.ended && (v.readyState < 3 || waiting);
      if (!stuck) { if (stall.current.secs) { stall.current.secs = 0; setFixing(null); } return; }
      stall.current.secs++;
      if (stall.current.secs === 10 && stall.current.tries === 0) {
        stall.current.tries = 1; setFixing('La conexión va lenta: reconectando…');
        const t = v.currentTime; resumeAt.current = t; const u = v.src; v.src = u; v.load(); v.play().catch(() => {});
      } else if (stall.current.secs === 22) {
        setFixing('Cambiando a una copia más ligera…');
        if (!nextSource()) { stall.current.secs = 0; stall.current.tries = 0; const t = v.currentTime; resumeAt.current = t; const u = v.src; v.src = u; v.load(); v.play().catch(() => {}); }
      }
    }, 1000);
    return () => clearInterval(i);
  }, [src?.url, waiting, localFile, nextSource]);
  const onMeta = () => {
    const v = vref.current; setD(v.duration);
    if (resumeAt.current != null) { v.currentTime = resumeAt.current; resumeAt.current = null; resumed.current = true; v.play().catch(() => {}); }
    const pr = getState().library[item.id]?.progress;
    if (!resumed.current && pr && pr.t > 20 && pr.t / pr.d < 0.95) { v.currentTime = pr.t; toast(`Retomando en ${fmtTime(pr.t)}`, 'Play'); }
    resumed.current = true;
    if (v.audioTracks && v.audioTracks.length > 1) setAudio(Array.from(v.audioTracks).map((a, i) => ({ i, label: a.label || a.language || `Pista ${i + 1}` })));
  };

  // ——— Controles que se ocultan solos ———
  const hideT = useRef();
  const wake = useCallback(() => { setUi(true); clearTimeout(hideT.current); hideT.current = setTimeout(() => { if (!vref.current?.paused && !panel) setUi(false); }, 3000); }, [panel]);
  useEffect(() => { wake(); return () => clearTimeout(hideT.current); }, [playing, panel]);

  // Modo TV: el <video> se mueve dentro de la tele
  useEffect(() => {
    const v = vref.current; const target = tv ? screenRef.current : normalRef.current;
    if (v && target && v.parentElement !== target) { const was = !v.paused; target.appendChild(v); if (was) v.play().catch(() => {}); }
    setSetting('tvMode', tv);
  }, [tv]);

  const toggle = () => { const v = vref.current; if (!v) return; v.paused ? v.play() : v.pause(); };
  const seekBy = (s) => { const v = vref.current; if (!v?.duration) return; v.currentTime = Math.max(0, Math.min(v.duration, v.currentTime + s)); setSeekFx({ dir: s > 0 ? 'r' : 'l', k: Math.random() }); };
  // Pantalla completa + horizontal en el móvil
  const full = async () => {
    const el = wrap.current;
    try {
      if (document.fullscreenElement || document.webkitFullscreenElement) { await (document.exitFullscreen || document.webkitExitFullscreen).call(document); screen.orientation?.unlock?.(); return; }
      if (el.requestFullscreen) { await el.requestFullscreen({ navigationUI: 'hide' }); await screen.orientation?.lock?.('landscape').catch(() => {}); }
      else if (el.webkitRequestFullscreen) el.webkitRequestFullscreen();
      else vref.current?.webkitEnterFullscreen?.();
    } catch { vref.current?.webkitEnterFullscreen?.(); }
  };
  useEffect(() => { const f = () => setFs(!!(document.fullscreenElement || document.webkitFullscreenElement)); document.addEventListener('fullscreenchange', f); document.addEventListener('webkitfullscreenchange', f); return () => { document.removeEventListener('fullscreenchange', f); document.removeEventListener('webkitfullscreenchange', f); }; }, []);
  // Al girar el móvil a horizontal mientras se reproduce, pasar a pantalla completa
  useEffect(() => {
    const mq = matchMedia('(orientation: landscape) and (pointer: coarse)');
    const f = () => { if (mq.matches && playing && !document.fullscreenElement) wrap.current?.requestFullscreen?.().catch(() => {}); };
    mq.addEventListener?.('change', f); return () => mq.removeEventListener?.('change', f);
  }, [playing]);
  const pip = async () => { try { if (document.pictureInPictureElement) await document.exitPictureInPicture(); else await vref.current.requestPictureInPicture(); } catch { toast('Imagen en imagen no disponible aquí', 'AlertTriangle'); } };
  const goEp = (e) => go(playPath(work.id, `?s=${e.s}&e=${e.e}`));

  useEffect(() => {
    const k = (e) => {
      if (/input|textarea|select/i.test(e.target.tagName)) return;
      const key = e.key.toLowerCase(); wake();
      if (key === ' ' || key === 'k') { e.preventDefault(); toggle(); }
      else if (key === 'arrowright' || key === 'l') seekBy(10);
      else if (key === 'arrowleft' || key === 'j') seekBy(-10);
      else if (key === 'arrowup') { e.preventDefault(); vref.current.volume = Math.min(1, vref.current.volume + 0.1); }
      else if (key === 'arrowdown') { e.preventDefault(); vref.current.volume = Math.max(0, vref.current.volume - 0.1); }
      else if (key === 'f') full(); else if (key === 'm') vref.current.muted = !vref.current.muted;
      else if (key === 't') setTv((x) => !x); else if (key === 'n' && eps.data?.next) goEp(eps.data.next);
      else if (key === 'escape' && !document.fullscreenElement) { if (panel) setPanel(null); else back(workPath(work.id)); }
    };
    addEventListener('keydown', k); return () => removeEventListener('keydown', k);
  });

  // Toques: un toque muestra/oculta controles; doble toque a los lados = ±10 s (como Netflix)
  const lastTap = useRef({ t: 0, x: 0 });
  const onSurface = (e) => {
    if (panel) { setPanel(null); return; }
    if (!isTouch()) { toggle(); wake(); return; }
    const now = performance.now(); const r = wrap.current.getBoundingClientRect(); const x = (e.clientX - r.left) / r.width;
    if (now - lastTap.current.t < 300) { if (x < 0.4) seekBy(-10); else if (x > 0.6) seekBy(10); else toggle(); lastTap.current.t = 0; return; }
    lastTap.current = { t: now, x };
    setTimeout(() => { if (lastTap.current.t === now) { if (ui) setUi(false); else wake(); } }, 280);
  };

  const seekRef = useRef();
  const seekAt = (cx) => { const r = seekRef.current.getBoundingClientRect(); return Math.max(0, Math.min(1, (cx - r.left) / r.width)); };
  const [hoverX, setHoverX] = useState(null);
  const seekDrag = (e) => {
    e.preventDefault(); e.stopPropagation(); const v = vref.current; if (!v.duration) return;
    const mv = (ev) => { v.currentTime = seekAt(ev.clientX) * v.duration; setT(v.currentTime); wake(); };
    mv(e); const up = () => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); }; addEventListener('pointermove', mv); addEventListener('pointerup', up);
  };
  const loadSubFile = (f) => { const r = new FileReader(); r.onload = () => { const txt = String(r.result); const vtt = /\.srt$/i.test(f.name) ? srtToVtt(txt) : txt; const url = URL.createObjectURL(new Blob([vtt], { type: 'text/vtt' })); setTracks((tr) => { const n = [...tr, { label: f.name, url }]; setTimeout(() => setTrackIdx(n.length - 1), 50); return n; }); toast('Subtítulos cargados', 'Subtitles'); }; r.readAsText(f); };
  const pickLocal = (f) => { if (f) setLocalFile({ url: URL.createObjectURL(f), name: f.name }); };
  // «Llevar a casa»: la copia libre, tu enlace o tu Jellyfin (en MP4) se guardan con su ficha
  const takeable = sources.find((s) => s.kind === 'ia' || s.kind === 'user' || (s.kind === 'jellyfin' && s.dl));
  const dlSrc = src && (src.kind === 'ia' || src.kind === 'user' || (src.kind === 'jellyfin' && src.dl)) ? src : takeable;
  useEffect(() => onDownloads(() => { const a = activeFor(itemId); setDl(a ? a.p : null); setHomeV((x) => x + 1); }), [itemId]);
  const doDownload = async () => {
    if (home) { toast('Ya la tienes en casa', 'CheckCircle2'); return; }
    if (!dlSrc) { toast('Esta no se puede llevar: solo se guardan películas libres o tus propios vídeos', 'Info'); return; }
    try {
      setDl(0); toast('Llevándola a casa… puedes seguir usando la app', 'HardDriveDownload');
      // los subtítulos en español también se quedan guardados para verla sin internet
      if (iaSrcId) fetch(`seed/subs/${encodeURIComponent(iaSrcId)}.vtt`).catch(() => {});
      await download(dlSrc.dl || dlSrc.url, { id: itemId, workId: work.id, ep, title: item.title, poster: work.poster, work: workSnapshot(work) }, (p) => setDl(p));
      setDl(null); setOffline(true); toast('¡Ya está en casa! La puedes ver sin internet', 'CheckCircle2');
    } catch (e) { setDl(null); toast('No se pudo guardar: ' + e.message, 'AlertTriangle'); }
  };
  const tookRef = useRef(false);
  useEffect(() => { if (take && !tookRef.current && !auto.loading) { tookRef.current = true; doDownload(); } }, [take, auto.loading]);

  const pct = d ? (t / d) * 100 : 0;
  const noSource = !src && !auto.loading;
  const nearEnd = d && t > d - 45 && eps.data?.next;
  const touch = isTouch();

  return (
    <div ref={wrap} className={'player nf' + (ui ? '' : ' idle') + (tv ? ' tvmode' : '')} onPointerMove={() => !touch && wake()}>
      {/* Escena de TV retro */}
      <div className="tvroom" style={{ display: tv ? 'block' : 'none' }}>
        <div className="wallp" /><div className="floor" /><div className="lamp" />
        <div className="tvset">
          <div className="tvbody"><div className="tvscreenwrap" ref={screenRef} onClick={onSurface}>{cueText && tv && <SubLines className="nf-sub intv" lines={twoLines(cueText)} />}</div><div className="tvpanel"><div className="knob2" /><div className="knob2" /><div className="grille" /></div></div>
          <div className="tvlegs"><i /><i /></div>
          <div className="dvd"><span className="led" /><span className="tray" /><span className="lcd">{playing ? '▶' : '❚❚'} {fmtTime(t)}</span></div>
        </div>
      </div>
      <div ref={normalRef} className="nf-surface" style={{ display: tv ? 'none' : 'block' }} onClick={onSurface}>
        <video ref={vref} playsInline preload="metadata" poster={work.backdrop || undefined}
          onWaiting={() => setWaiting(true)} onPlaying={() => setWaiting(false)} onCanPlay={() => setWaiting(false)} onLoadStart={() => setWaiting(true)}
          onPlay={() => setPlaying(true)} onPause={() => { setPlaying(false); persist(); setUi(true); }} onTimeUpdate={(e) => setT(e.target.currentTime)}
          onLoadedMetadata={onMeta} onDurationChange={(e) => setD(e.target.duration)} onVolumeChange={(e) => { setVol(e.target.volume); setMuted(e.target.muted); }}
          onProgress={(e) => { const v = e.target; if (v.buffered.length && v.duration) setBuf(v.buffered.end(v.buffered.length - 1) / v.duration); }}
          onError={() => { if (!src || !vref.current?.getAttribute('src')) return; if (!nextSource()) setErrMsg('Esta copia no se puede reproducir ahora. Prueba más tarde o elige otra fuente.'); }}
          onEnded={() => { persist(); markWatched(item, true); if (eps.data?.next) goEp(eps.data.next); }}>
          {tracks.filter((x) => !x.hls && !x.pending).map((tr) => <track key={tr.url} kind="subtitles" src={tr.url} label={tr.label} srcLang={tr.lang || 'es'} />)}
        </video>
      </div>
      {cueText && !tv && <SubLines className={'nf-sub' + (ui ? ' up' : '')} lines={twoLines(cueText)} />}
      {seekFx && <div key={seekFx.k} className={'nf-seekfx ' + seekFx.dir}><Ico name={seekFx.dir === 'r' ? 'RotateCw' : 'RotateCcw'} size={34} /><b>10 s</b></div>}

      {noSource && emb && (
        <div className="ytwrap">
          <iframe src={embedUrl(emb)} allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen title={work.title} />
          <div className="yt-badge"><Ico name="MonitorPlay" size={16} /> Completa y gratis desde {EMBED_NAME[emb.kind]}{emb.ch ? <> · <b>{emb.ch}</b></> : null}{emb.es ? ' · en español' : emb.mute ? ' · sin diálogos' : ' · subtítulos en español (botón CC)'}</div>
        </div>
      )}
      {noSource && !emb && (
        <div className="nosrc">
          {work.videos?.length > 0 && <div className="nosrc-trailer"><iframe src={`https://www.youtube-nocookie.com/embed/${work.videos[0].key}?autoplay=1&rel=0&modestbranding=1`} allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen title="Tráiler" /></div>}
          <div className="nosrc-panel">
            <div className="row" style={{ gap: 12, flexWrap: 'nowrap', alignItems: 'flex-start' }}>
              <div className="bigico"><Ico name={work.videos?.length ? 'Film' : 'Video'} size={28} /></div>
              <div><h3 className="h2" style={{ fontSize: 26 }}>{work.videos?.length ? 'Tráiler' : 'Elige de dónde verla'}</h3>
                <p className="muted" style={{ margin: '2px 0 0', fontSize: 14 }}>No hay una copia libre de esta obra{jfConfigured() ? ' ni está en tu Jellyfin' : ''}. Mírala gratis en un servicio legal o reprodúcela aquí completa desde tu servidor, un archivo o un enlace tuyo.</p></div>
            </div>
            <h5 className="nosrc-h">Verla doblada al español, gratis y legal</h5>
            <LegalLinks work={work} compact />
            <h5 className="nosrc-h">O desde lo tuyo</h5>
            <div className="nosrc-actions">
              <label className="btn primary"><Ico name="FolderOpen" /> Abrir archivo<input type="file" accept="video/*,.mkv,.m3u8" hidden onChange={(e) => pickLocal(e.target.files[0])} /></label>
              {!jfConfigured() && <a className="btn solid" href="#/ajustes"><Ico name="Monitor" /> Mis propios vídeos</a>}
            </div>
            <form className="nosrc-url" onSubmit={(e) => { e.preventDefault(); const u = e.target.u.value.trim(); if (u) addSource(itemId, { url: u, label: new URL(u, location.href).hostname }); }}>
              <input name="u" className="input" placeholder="Enlace de vídeo (.mp4, .m3u8…)" /><button className="btn solid" aria-label="Usar enlace"><Ico name="Link2" /></button>
            </form>
          </div>
        </div>
      )}
      {auto.loading && !src && <div className="nf-center"><div className="spinner" /></div>}
      {errMsg && <div className="nf-error"><b><Ico name="AlertTriangle" className="inl" /> {errMsg}</b><div className="row" style={{ justifyContent: 'center', marginTop: 10 }}>{sources.length > 1 && <button className="btn sm primary" onClick={() => { setErrMsg(null); setSrcIdx((srcIdx + 1) % sources.length); }}>Probar otra fuente</button>}<button className="btn sm solid" onClick={() => setErrMsg(null)}>Cerrar</button></div></div>}

      {src && waiting && !errMsg && <div className="nf-wait" aria-live="polite"><span className="nf-spin" /><small>{fixing || 'Cargando la cinta…'}</small></div>}
      {/* Capa de controles */}
      <div className="nf-ui">
        <div className="nf-top">
          <button className="nf-btn" onClick={(e) => { e.stopPropagation(); persist(); if (document.fullscreenElement) document.exitFullscreen(); back(workPath(work.id)); }} aria-label="Salir"><Ico name="ArrowLeft" size={26} /></button>
          <div className="nf-title"><b>{work.title}</b>{ep && <span>{work.year ? `${work.year} · ` : ''}{epLabel}{eps.data?.cur?.title ? ` · ${eps.data.cur.title}` : ''}</span>}{!ep && <span>{[work.year, work.type === 'tv' ? 'Serie' : (work.runtime && work.runtime < 45) || work.short ? 'Corto' : 'Película', work.runtime ? `${work.runtime} min` : null, work.directors?.[0]?.name ? `de ${work.directors[0].name}` : null, src?.label, offline ? 'sin conexión' : null].filter(Boolean).join(' · ')}</span>}</div>
          {(dlSrc || home) && <button className={'nf-btn' + (home ? ' on' : '')} title={home ? 'Ya está en casa: se ve sin internet' : 'Llevar a casa (ver sin internet)'} aria-label="Llevar a casa" onClick={(e) => { e.stopPropagation(); doDownload(); }}><Ico name={home ? 'CheckCircle2' : 'HardDriveDownload'} size={22} /></button>}
          <label className="nf-btn" title="Abrir un archivo" onClick={(e) => e.stopPropagation()}><Ico name="FolderOpen" size={22} /><input type="file" accept="video/*,.mkv" hidden onChange={(e) => pickLocal(e.target.files[0])} /></label>
        </div>
        {src && touch && (
          <div className="nf-mid" onClick={(e) => e.stopPropagation()}>
            <button className="nf-btn big" onClick={() => { seekBy(-10); wake(); }} aria-label="Atrás 10 segundos"><Ico name="RotateCcw" size={34} /></button>
            <button className="nf-btn huge" onClick={() => { toggle(); wake(); }} aria-label={playing ? 'Pausa' : 'Reproducir'}><Ico name={playing ? 'Pause' : 'Play'} size={44} /></button>
            <button className="nf-btn big" onClick={() => { seekBy(10); wake(); }} aria-label="Adelante 10 segundos"><Ico name="RotateCw" size={34} /></button>
          </div>
        )}
        {src && !touch && !playing && <button className="nf-bigplay" onClick={(e) => { e.stopPropagation(); toggle(); }} aria-label="Reproducir"><Ico name="Play" size={46} /></button>}
        {src && (
          <div className="nf-bottom" onClick={(e) => e.stopPropagation()}>
            <div className="nf-seekrow">
              <div className="seek" ref={seekRef} onPointerDown={seekDrag} onPointerMove={(e) => setHoverX(seekAt(e.clientX))} onPointerLeave={() => setHoverX(null)}>
                <div className="rail2"><div className="buf" style={{ width: `${buf * 100}%` }} /><div className="fill" style={{ width: `${pct}%` }} /></div>
                <div className="knob" style={{ left: `${pct}%` }} />
                {hoverX != null && d > 0 && <div className="tip" style={{ left: `${hoverX * 100}%` }}>{fmtTime(hoverX * d)}</div>}
              </div>
              <span className="nf-time">{fmtTime(d - t)}</span>
            </div>
            <div className="nf-row">
              {!touch && <>
                <button className="nf-btn" onClick={toggle} aria-label={playing ? 'Pausa' : 'Reproducir'}><Ico name={playing ? 'Pause' : 'Play'} size={26} /></button>
                <button className="nf-btn" onClick={() => seekBy(-10)} aria-label="Atrás 10 s"><Ico name="RotateCcw" size={24} /></button>
                <button className="nf-btn" onClick={() => seekBy(10)} aria-label="Adelante 10 s"><Ico name="RotateCw" size={24} /></button>
                <button className="nf-btn" onClick={() => { vref.current.muted = !muted; }} aria-label="Silenciar"><Ico name={muted || vol === 0 ? 'VolumeX' : 'Volume2'} size={24} /></button>
                <input className="nf-vol" type="range" min="0" max="1" step="0.05" value={muted ? 0 : vol} onChange={(e) => { vref.current.volume = +e.target.value; vref.current.muted = false; }} aria-label="Volumen" />
              </>}
              <span className="nf-label">{ep ? `${work.title} · ${epLabel}` : work.title}</span>
              {eps.data?.next && <button className="nf-btn txt" onClick={() => goEp(eps.data.next)}><Ico name="ChevronRight" size={22} /><span>Siguiente</span></button>}
              {ep && eps.data?.list?.length > 0 && <button className="nf-btn" onClick={() => setPanel(panel === 'eps' ? null : 'eps')} aria-label="Capítulos"><Ico name="ListChecks" size={24} /></button>}
              <button className="nf-btn" onClick={() => setPanel(panel === 'cc' ? null : 'cc')} aria-label="Audio y subtítulos" style={trackIdx >= 0 ? { color: 'var(--beak)' } : undefined}><Ico name="Subtitles" size={24} /></button>
              <button className="nf-btn" onClick={() => setPanel(panel === 'set' ? null : 'set')} aria-label="Ajustes"><Ico name="SlidersHorizontal" size={24} /></button>
              <button className="nf-btn" onClick={() => setTv(!tv)} aria-label="Modo TV retro" style={tv ? { color: 'var(--beak)' } : undefined}><Ico name="Tv" size={24} /></button>
              {!touch && <button className="nf-btn" onClick={pip} aria-label="Imagen en imagen"><Ico name="PictureInPicture2" size={24} /></button>}
              <button className="nf-btn" onClick={() => castVideo(vref.current, toast)} aria-label="Ver en la tele" title="Ver en la tele (Chromecast, Smart TV, AirPlay)"><Ico name="Cast" size={23} /></button>
              <button className="nf-btn" onClick={full} aria-label="Pantalla completa"><Ico name="Maximize" size={24} /></button>
            </div>
          </div>
        )}
      </div>
      {nearEnd && <button className="nf-next" onClick={() => goEp(eps.data.next)}><Ico name="Play" size={18} /> Siguiente capítulo</button>}

      {/* Paneles laterales: capítulos, audio/subtítulos, ajustes */}
      {panel && (
        <div className="nf-panel" onClick={(e) => e.stopPropagation()}>
          <div className="between"><h3>{panel === 'eps' ? `Temporada ${ep?.s}` : panel === 'cc' ? 'Audio y subtítulos' : 'Ajustes'}</h3><button className="nf-btn" onClick={() => setPanel(null)} aria-label="Cerrar"><Ico name="X" size={22} /></button></div>
          {panel === 'eps' && (
            <>
              {eps.data?.seasons?.length > 1 && <select className="input" value={ep.s} onChange={(e) => goEp({ s: +e.target.value, e: 1 })}>{eps.data.seasons.map((s) => <option key={s.n} value={s.n}>{s.name}</option>)}</select>}
              <div className="nf-eps">
                {eps.data.list.map((x) => (
                  <button key={x.n} className={'nf-ep' + (x.n === ep.e ? ' on' : '')} onClick={() => goEp({ s: ep.s, e: x.n })}>
                    {x.still ? <img src={x.still} alt="" loading="lazy" /> : <div className="noimg" />}
                    <div><b>{x.n}. {x.title}</b><small>{x.runtime ? `${x.runtime} min` : ''}</small></div>
                  </button>
                ))}
              </div>
            </>
          )}
          {panel === 'cc' && (
            <div className="nf-opts">
              <h5>Subtítulos</h5>
              <button className={trackIdx === -1 ? 'on' : ''} onClick={() => setTrackIdx(-1)}>Desactivados</button>
              {tracks.map((tr, i) => <button key={i} className={trackIdx === i ? 'on' : ''} onClick={() => pickTrack(i)}>{tr.label}</button>)}
              {trMsg && <p className="muted">{trMsg}</p>}
              <label>Cargar archivo .srt / .vtt<input type="file" accept=".srt,.vtt" hidden onChange={(e) => e.target.files[0] && loadSubFile(e.target.files[0])} /></label>
              {audio.length > 1 && <><h5>Idioma de audio</h5>{audio.map((a) => <button key={a.i} className={audioIdx === a.i ? 'on' : ''} onClick={() => { setAudioIdx(a.i); if (hlsRef.current) hlsRef.current.audioTrack = a.i; else if (vref.current.audioTracks) Array.from(vref.current.audioTracks).forEach((x, j) => { x.enabled = j === a.i; }); }}>{a.label}</button>)}</>}
              {audio.length <= 1 && <p className="muted" style={{ fontSize: 13, margin: '8px 12px' }}>Este vídeo tiene una sola pista de audio. Los archivos con varios idiomas (MKV/HLS de tu Jellyfin) mostrarán aquí sus pistas.</p>}
            </div>
          )}
          {panel === 'set' && (
            <div className="nf-opts">
              <h5>Velocidad</h5>
              <div className="nf-chips">{[0.75, 1, 1.25, 1.5, 2].map((r) => <button key={r} className={rate === r ? 'on' : ''} onClick={() => { vref.current.playbackRate = r; setRate(r); }}>{r === 1 ? 'Normal' : `${r}×`}</button>)}</div>
              {(sources.length > 1 || levels.length > 1) && <h5>Fuente y calidad</h5>}
              {sources.length > 1 && sources.map((s, i) => <button key={s.url} className={!localFile && srcIdx === i ? 'on' : ''} onClick={() => { setLocalFile(null); setSrcIdx(i); }}>{s.label}</button>)}
              {levels.length > 1 && <><button className={levelIdx === -1 ? 'on' : ''} onClick={() => { hlsRef.current.currentLevel = -1; setLevelIdx(-1); }}>Automática</button>{levels.map((l) => <button key={l.i} className={levelIdx === l.i ? 'on' : ''} onClick={() => { hlsRef.current.currentLevel = l.i; setLevelIdx(l.i); }}>{l.label}</button>)}</>}
              {(dlSrc || home) && <><h5>Llevar a casa</h5>
                <button onClick={doDownload} disabled={dl != null || !!home}>{home ? 'Ya está en casa (sin internet)' : dl != null ? `Llevándola… ${Math.round(dl * 100)}%` : 'Llevar a casa para ver sin internet'}</button>
                {src?.kind === 'ia' && <button onClick={() => saveFile(src.url, src.name)}>Descargar archivo ({(src.size / 1048576).toFixed(0)} MB)</button>}</>}
            </div>
          )}
        </div>
      )}
      {dl != null && <RentalDelivery p={dl} title={work.title} poster={work.poster} />}
      {src && !tv && <DvdOsd playing={playing} waiting={waiting} t={t} title={work.title} onResume={toggle} />}
    </div>
  );
}

// ——— Detalles de la época del DVD ———
// Al pausar: el rótulo verde de «PAUSA» del reproductor y, si la pausa sigue, el logo rebotando por la pantalla
// (cambia de color en cada choque contra un borde, como el salvapantallas de los reproductores de antes).
function DvdOsd({ playing, waiting, t, title, onResume }) {
  const [osd, setOsd] = useState(null); const [saver, setSaver] = useState(false);
  const first = useRef(true);
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    setOsd(playing ? 'play' : 'pause'); setSaver(false);
    const a = setTimeout(() => setOsd(playing ? null : 'pause'), 2200);
    const b = !playing ? setTimeout(() => setSaver(true), 12000) : null;
    return () => { clearTimeout(a); clearTimeout(b); };
  }, [playing]);
  const p2 = (n) => String(n).padStart(2, '0');
  const hms = (x) => { x = Math.max(0, Math.floor(x || 0)); return `${Math.floor(x / 3600)}:${p2(Math.floor(x / 60) % 60)}:${p2(x % 60)}`; };
  const chap = Math.floor((t || 0) / 600) + 1; // capítulos del disco: uno cada 10 minutos
  return (
    <>
      {waiting && !saver && <div className="dvd-osd" aria-hidden="true"><span className="dvd-disc" />LOADING</div>}
      {!waiting && osd && <div className="dvd-osd" aria-hidden="true"><span className={'dvd-ic ' + osd} />{osd === 'pause' ? 'PAUSA' : 'PLAY'}</div>}
      {!waiting && !playing && !saver && osd && <div className="dvd-info" aria-hidden="true"><span>TÍTULO <b>01</b></span><span>CAPÍTULO <b>{p2(chap)}</b></span><span className="dvd-time">{hms(t)}</span></div>}
      {saver && !playing && <DvdSaver label={title} onWake={() => { setSaver(false); onResume?.(); }} />}
    </>
  );
}
function DvdSaver({ label, onWake }) {
  const box = useRef(); const logo = useRef(); const [hue, setHue] = useState(200);
  useEffect(() => {
    let x = 30, y = 30, vx = 1.15, vy = 0.95, raf;
    const tick = () => {
      const B = box.current, L = logo.current; if (!B || !L) return;
      const r = L.getBoundingClientRect(); const W = B.clientWidth - r.width, H = B.clientHeight - r.height;
      x += vx; y += vy; let hit = false;
      if (x <= 0 || x >= W) { vx = -vx; x = Math.max(0, Math.min(W, x)); hit = true; }
      if (y <= 0 || y >= H) { vy = -vy; y = Math.max(0, Math.min(H, y)); hit = true; }
      if (hit) setHue((h) => (h + 47 + Math.floor(Math.random() * 90)) % 360);
      L.style.transform = `translate(${x}px, ${y}px)`; raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick); return () => cancelAnimationFrame(raf);
  }, []);
  return (
    <div className="dvd-saver" ref={box} onClick={(e) => { e.stopPropagation(); onWake(); }} title="Seguir viendo">
      <svg className="dvd-logo" ref={logo} viewBox="0 0 200 110" style={{ color: `hsl(${hue} 95% 58%)` }} aria-label={label}>
        <text x="100" y="54" textAnchor="middle" fontFamily="'Arial Black', 'Arial', sans-serif" fontWeight="900" fontStyle="italic" fontSize="58" fill="currentColor" letterSpacing="-3" transform="skewX(-8)">PATO</text>
        <ellipse cx="100" cy="84" rx="78" ry="17" fill="currentColor" />
        <ellipse cx="100" cy="84" rx="13" ry="4.2" fill="#000" />
        <text x="54" y="89" textAnchor="middle" fontFamily="Arial, sans-serif" fontWeight="900" fontSize="13" fill="#000" letterSpacing="1">CINE</text>
        <text x="146" y="89" textAnchor="middle" fontFamily="Arial, sans-serif" fontWeight="900" fontSize="13" fill="#000" letterSpacing="1">MA</text>
      </svg>
    </div>
  );
}

// «Llevar a casa» como un alquiler a domicilio: el pedido se prepara, sale en la moto del videoclub y llega
function RentalDelivery({ p, title, poster }) {
  const pc = Math.round((p || 0) * 100);
  const stage = pc < 8 ? ['Preparando tu pedido', 'Buscando la cinta en el estante y rebobinándola'] : pc < 92 ? ['Tu alquiler va en camino', 'El repartidor del videoclub ya salió con tu estuche'] : ['¡Está llegando!', 'Tocando el timbre…'];
  return (
    <div className="rent-card" role="status" aria-live="polite">
      <div className="rent-top">
        {poster && <img src={poster} alt="" />}
        <div className="grow"><small>PEDIDO A DOMICILIO</small><b>{stage[0]}</b><span>{title}</span></div>
        <em>{pc}%</em>
      </div>
      <div className="rent-road"><div className="rent-shop">🏪</div><div className="rent-bike" style={{ left: `calc(${Math.min(pc, 100)}% * .86)` }}>🛵</div><div className="rent-home">🏠</div><i style={{ width: `${pc}%` }} /></div>
      <p>{stage[1]} · puedes seguir usando la app</p>
    </div>
  );
}
