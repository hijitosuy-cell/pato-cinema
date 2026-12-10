// Mi videoteca: subí tus películas, series y cortos y miralos en este dispositivo cuando quieras, sin internet,
// como los DVD de antes. Detecta series por el nombre del archivo (S01E02), saca una portada del propio vídeo y recuerda por dónde ibas.
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Ico } from '../components/icons.jsx';
import { toast } from '../components/ui.jsx';
import { toVtt } from '../lib/subs.js';
import { listVideos, onVideoteca, addVideo, removeVideo, updateVideo, videoUrl, saveProgress, usage, fmtSize, newCover } from '../lib/videoteca.js';

const KINDS = [['pelicula', 'Película', 'Film'], ['serie', 'Serie', 'Tv'], ['corto', 'Corto', 'Clapperboard']];
const fmtDur = (s) => { const m = Math.round((s || 0) / 60); if (!m) return ''; return m >= 60 ? `${Math.floor(m / 60)} h ${m % 60} min` : `${m} min`; };
const epLabel = (v) => (v.season != null && v.episode != null ? `T${v.season} · E${v.episode}` : '');

export default function Videoteca() {
  const [list, setList] = useState(null);
  const [space, setSpace] = useState(null);
  const [queue, setQueue] = useState([]); // { name, p, err }
  const [playing, setPlaying] = useState(null);
  const [editing, setEditing] = useState(null);
  const [openSeries, setOpenSeries] = useState(null);
  const [drag, setDrag] = useState(false);
  const refresh = () => { listVideos().then(setList).catch(() => setList([])); usage().then(setSpace); };
  useEffect(() => { refresh(); return onVideoteca(refresh); }, []);

  const upload = async (files) => {
    const vids = [...files].filter((f) => /^video\//.test(f.type) || /\.(mp4|m4v|webm|mkv|mov|ogv)$/i.test(f.name));
    if (!vids.length) { toast('Elegí archivos de vídeo (MP4, WebM…)', 'AlertTriangle'); return; }
    setQueue((q) => [...q, ...vids.map((f) => ({ name: f.name, p: 0 }))]);
    for (const f of vids) {
      try {
        const v = await addVideo(f, (p) => setQueue((q) => q.map((x) => (x.name === f.name ? { ...x, p } : x))));
        setQueue((q) => q.filter((x) => x.name !== f.name));
        toast(`«${v.series ? `${v.series} ${epLabel(v)}` : v.title}» guardada en tu videoteca`, 'CheckCircle2');
      } catch (e) { setQueue((q) => q.map((x) => (x.name === f.name ? { ...x, err: e.message } : x))); }
    }
  };

  const groups = useMemo(() => {
    const l = list || [];
    const series = new Map();
    for (const v of l.filter((x) => x.kind === 'serie')) { const k = v.series || v.title; if (!series.has(k)) series.set(k, []); series.get(k).push(v); }
    for (const eps of series.values()) eps.sort((a, b) => (a.season ?? 0) - (b.season ?? 0) || (a.episode ?? 0) - (b.episode ?? 0) || a.added - b.added);
    return { pelicula: l.filter((x) => x.kind === 'pelicula'), serie: [...series], corto: l.filter((x) => x.kind === 'corto') };
  }, [list]);
  const keepWatching = (list || []).filter((v) => v.prog && v.prog.t > 30 && v.prog.t < v.prog.d - 60).sort((a, b) => b.prog.at - a.prog.at).slice(0, 8);
  const play = (v) => setPlaying({ v, queue: v.kind === 'serie' ? groups.serie.find(([k]) => k === (v.series || v.title))?.[1] || [v] : [v] });

  return (
    <div className={'vt' + (drag ? ' drag' : '')} onDragOver={(e) => { e.preventDefault(); setDrag(true); }} onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setDrag(false); }} onDrop={(e) => { e.preventDefault(); setDrag(false); upload(e.dataTransfer.files); }}>
      <section className="vt-hero">
        <div className="vt-disc" aria-hidden="true"><i /></div>
        <div className="vt-hero-t">
          <h2>Mi videoteca</h2>
          <p>Subí tus películas, series y cortos y miralos acá cuando quieras, incluso sin internet, como tus DVD de antes. Se guardan solo en este dispositivo.</p>
          <div className="row" style={{ gap: 10, flexWrap: 'wrap' }}>
            <label className="btn primary"><Ico name="Upload" size={18} /> Subir vídeos<input type="file" accept="video/*,.mkv,.m4v,.mov" multiple hidden onChange={(e) => { upload(e.target.files); e.target.value = ''; }} /></label>
            <span className="vt-tip"><Ico name="Info" size={14} /> En la PC también podés arrastrar los archivos acá. Las series se ordenan solas si el archivo se llama, por ejemplo, «Serie S01E02».</span>
          </div>
          {space?.quota > 0 && <div className="vt-space"><div className="vt-bar"><i style={{ width: `${Math.min(100, (space.used / space.quota) * 100)}%` }} /></div><small>Lugar libre para tus vídeos: <b>{fmtSize(Math.max(0, space.quota - space.used))}</b> · ocupados {fmtSize(space.used)}</small></div>}
        </div>
      </section>

      {queue.length > 0 && (
        <section className="vt-queue">
          {queue.map((q) => (
            <div key={q.name} className={'vt-q' + (q.err ? ' err' : '')}>
              <Ico name={q.err ? 'AlertTriangle' : 'HardDriveDownload'} size={18} />
              <div className="grow"><b>{q.name}</b>{q.err ? <small>{q.err}</small> : <div className="vt-bar"><i style={{ width: `${Math.round(q.p * 100)}%` }} /></div>}</div>
              {q.err ? <button className="btn icon sm" onClick={() => setQueue((x) => x.filter((y) => y.name !== q.name))} aria-label="Cerrar"><Ico name="X" size={16} /></button> : <small>{Math.round(q.p * 100)}%</small>}
            </div>
          ))}
        </section>
      )}

      {list && !list.length && !queue.length && (
        <label className="vt-empty">
          <Ico name="Disc3" size={46} />
          <b>Tu videoteca está vacía</b>
          <span>Tocá acá para elegir vídeos de tu {matchMedia('(pointer: coarse)').matches ? 'celular' : 'computadora'}: películas caseras, cortos que hiciste, tus series… Los formatos que mejor andan son MP4 y WebM.</span>
          <input type="file" accept="video/*,.mkv,.m4v,.mov" multiple hidden onChange={(e) => { upload(e.target.files); e.target.value = ''; }} />
        </label>
      )}

      {keepWatching.length > 0 && <Shelf title="Seguir viendo" icon="RotateCcw">{keepWatching.map((v) => <Card key={v.id} v={v} onPlay={() => play(v)} onEdit={() => setEditing(v)} />)}</Shelf>}
      {groups.pelicula.length > 0 && <Shelf title="Películas" icon="Film">{groups.pelicula.map((v) => <Card key={v.id} v={v} onPlay={() => play(v)} onEdit={() => setEditing(v)} />)}</Shelf>}
      {groups.serie.length > 0 && (
        <Shelf title="Series" icon="Tv">
          {groups.serie.map(([name, eps]) => (
            <button key={name} className={'vt-card series' + (openSeries === name ? ' on' : '')} onClick={() => setOpenSeries(openSeries === name ? null : name)}>
              <span className="vt-cover">{eps[0].thumb ? <img src={eps[0].thumb} alt="" /> : <Ico name="Tv" size={30} />}<em>{eps.length} cap.</em></span>
              <b>{name}</b><small>{[...new Set(eps.map((e) => e.season).filter((x) => x != null))].length > 1 ? `${new Set(eps.map((e) => e.season)).size} temporadas` : 'Ver capítulos'}</small>
            </button>
          ))}
        </Shelf>
      )}
      {openSeries && groups.serie.find(([k]) => k === openSeries) && (
        <section className="vt-eps">
          <h3><Ico name="Tv" size={18} /> {openSeries}</h3>
          {groups.serie.find(([k]) => k === openSeries)[1].map((v) => (
            <div key={v.id} className="vt-ep">
              <button className="vt-ep-main" onClick={() => play(v)}>
                <span className="vt-ep-img">{v.thumb ? <img src={v.thumb} alt="" /> : null}<Ico name="Play" size={18} />{v.prog?.d ? <i style={{ width: `${(v.prog.t / v.prog.d) * 100}%` }} /> : null}</span>
                <span className="grow"><b>{epLabel(v) && <em>{epLabel(v)}</em>} {v.title}</b><small>{fmtDur(v.dur)}</small></span>
              </button>
              <button className="btn icon sm" onClick={() => setEditing(v)} aria-label="Editar"><Ico name="PenLine" size={16} /></button>
            </div>
          ))}
        </section>
      )}
      {groups.corto.length > 0 && <Shelf title="Cortos" icon="Clapperboard">{groups.corto.map((v) => <Card key={v.id} v={v} onPlay={() => play(v)} onEdit={() => setEditing(v)} />)}</Shelf>}

      {list?.length > 0 && <p className="vt-note"><Ico name="Info" size={14} /> Tus vídeos quedan guardados en este dispositivo y en este navegador. Si borrás los datos del navegador, se borran también.</p>}

      {editing && createPortal(<Editor v={editing} onClose={() => setEditing(null)} />, document.body)}
      {playing && createPortal(<VtPlayer start={playing.v} queue={playing.queue} onClose={() => { setPlaying(null); refresh(); }} />, document.body)}
    </div>
  );
}

function Shelf({ title, icon, children }) {
  return <section className="vt-shelf"><h3><Ico name={icon} size={18} /> {title}</h3><div className="vt-row">{children}</div></section>;
}
function Card({ v, onPlay, onEdit }) {
  const pct = v.prog?.d ? (v.prog.t / v.prog.d) * 100 : 0;
  return (
    <div className="vt-card">
      <button className="vt-cover" onClick={onPlay} aria-label={`Ver ${v.title}`}>
        {v.thumb ? <img src={v.thumb} alt="" /> : <Ico name="Film" size={30} />}
        <span className="vt-play"><Ico name="Play" size={22} /></span>
        {v.dur ? <em>{fmtDur(v.dur)}</em> : null}
        {pct > 1 && <i style={{ width: `${pct}%` }} />}
      </button>
      <div className="vt-card-t"><span><b>{v.series ? `${v.series} ${epLabel(v)}` : v.title}</b><small>{[v.year, fmtSize(v.size)].filter(Boolean).join(' · ')}</small></span>
        <button className="btn icon sm" onClick={onEdit} aria-label="Editar"><Ico name="PenLine" size={15} /></button></div>
    </div>
  );
}

function Editor({ v, onClose }) {
  const [f, setF] = useState({ title: v.title || '', kind: v.kind, series: v.series || '', season: v.season ?? '', episode: v.episode ?? '', year: v.year ?? '' });
  const [busy, setBusy] = useState(false); const [ask, setAsk] = useState(false);
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }));
  const save = async () => {
    const n = (x) => (x === '' || x == null ? null : +x);
    await updateVideo(v.id, { title: f.title.trim() || v.title, kind: f.kind, series: f.kind === 'serie' ? (f.series.trim() || f.title.trim()) : null, season: f.kind === 'serie' ? n(f.season) ?? 1 : null, episode: f.kind === 'serie' ? n(f.episode) : null, year: n(f.year) });
    toast('Cambios guardados', 'CheckCircle2'); onClose();
  };
  const subs = (file) => { const r = new FileReader(); r.onload = async () => { await updateVideo(v.id, { subs: { name: file.name, vtt: toVtt(file.name, String(r.result)) } }); toast('Subtítulos agregados', 'Subtitles'); }; r.readAsText(file); };
  return (
    <div className="vt-modal" onClick={onClose}>
      <div className="vt-sheet" onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Editar vídeo">
        <div className="between"><h3>Editar</h3><button className="btn icon sm" onClick={onClose} aria-label="Cerrar"><Ico name="X" size={18} /></button></div>
        <div className="vt-kinds">{KINDS.map(([k, l, ic]) => <button key={k} className={f.kind === k ? 'on' : ''} onClick={() => setF((x) => ({ ...x, kind: k }))}><Ico name={ic} size={16} /> {l}</button>)}</div>
        <label>Título<input className="input" value={f.title} onChange={set('title')} /></label>
        {f.kind === 'serie' && <div className="vt-3"><label>Serie<input className="input" value={f.series} onChange={set('series')} placeholder="Nombre de la serie" /></label><label>Temporada<input className="input" inputMode="numeric" value={f.season} onChange={set('season')} /></label><label>Capítulo<input className="input" inputMode="numeric" value={f.episode} onChange={set('episode')} /></label></div>}
        <label>Año<input className="input" inputMode="numeric" value={f.year} onChange={set('year')} placeholder="Opcional" /></label>
        <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
          <label className="btn sm"><Ico name="Subtitles" size={15} /> {v.subs ? 'Cambiar subtítulos' : 'Agregar subtítulos (.srt)'}<input type="file" accept=".srt,.vtt" hidden onChange={(e) => e.target.files[0] && subs(e.target.files[0])} /></label>
          <button className="btn sm" disabled={busy} onClick={async () => { setBusy(true); await newCover(v, { t: Math.random() * (v.dur || 60) * 0.8 + (v.dur || 60) * 0.05 }); setBusy(false); toast('Portada nueva', 'ImagePlus'); }}><Ico name="Shuffle" size={15} /> Otra portada</button>
          <label className="btn sm"><Ico name="ImagePlus" size={15} /> Portada desde una imagen<input type="file" accept="image/*" hidden onChange={async (e) => { if (e.target.files[0]) { await newCover(v, { image: e.target.files[0] }); toast('Portada nueva', 'ImagePlus'); } }} /></label>
        </div>
        <div className="between" style={{ marginTop: 6 }}>
          {ask ? <span className="row" style={{ gap: 6 }}><small>¿Borrar del dispositivo? No se puede deshacer.</small><button className="btn sm danger" onClick={async () => { await removeVideo(v.id); toast('Vídeo borrado', 'Trash2'); onClose(); }}>Sí, borrar</button><button className="btn sm" onClick={() => setAsk(false)}>No</button></span>
            : <button className="btn sm ghost" onClick={() => setAsk(true)}><Ico name="Trash2" size={15} /> Borrar</button>}
          <button className="btn primary" onClick={save}>Guardar</button>
        </div>
      </div>
    </div>
  );
}

function VtPlayer({ start, queue, onClose }) {
  const [cur, setCur] = useState(start);
  const [url, setUrl] = useState(null); const [sub, setSub] = useState(null); const [err, setErr] = useState(null);
  const [nextIn, setNextIn] = useState(null);
  const vref = useRef(); const wrap = useRef();
  const idx = queue.findIndex((x) => x.id === cur.id); const next = idx >= 0 ? queue[idx + 1] : null;
  useEffect(() => {
    let u = null, s = null, off = false; setUrl(null); setErr(null); setNextIn(null);
    videoUrl(cur).then((x) => { if (off) URL.revokeObjectURL(x); else { u = x; setUrl(x); } }).catch((e) => setErr(e.message));
    if (cur.subs?.vtt) { s = URL.createObjectURL(new Blob([cur.subs.vtt], { type: 'text/vtt' })); setSub(s); } else setSub(null);
    return () => { off = true; if (u) URL.revokeObjectURL(u); if (s) URL.revokeObjectURL(s); };
  }, [cur.id]);
  // guardar por dónde vas cada pocos segundos (y al salir)
  useEffect(() => {
    const v = vref.current; if (!v || !url) return;
    const onMeta = () => { const p = cur.prog; if (p?.t > 20 && p.t < (v.duration || p.d) - 30) v.currentTime = p.t; v.play().catch(() => {}); };
    let last = 0; const onTime = () => { if (Math.abs(v.currentTime - last) > 5) { last = v.currentTime; saveProgress(cur.id, v.currentTime, v.duration || cur.dur); } };
    const onEnd = () => { saveProgress(cur.id, v.duration, v.duration); if (next) setNextIn(8); };
    v.addEventListener('loadedmetadata', onMeta); v.addEventListener('timeupdate', onTime); v.addEventListener('ended', onEnd);
    return () => { saveProgress(cur.id, v.currentTime, v.duration || cur.dur); v.removeEventListener('loadedmetadata', onMeta); v.removeEventListener('timeupdate', onTime); v.removeEventListener('ended', onEnd); };
  }, [url]);
  // cuenta regresiva para el capítulo siguiente
  useEffect(() => { if (nextIn == null) return; if (nextIn <= 0) { setCur(next); return; } const t = setTimeout(() => setNextIn((x) => x - 1), 1000); return () => clearTimeout(t); }, [nextIn]);
  useEffect(() => { const k = (e) => { if (e.key === 'Escape' && !document.fullscreenElement) onClose(); }; addEventListener('keydown', k); return () => removeEventListener('keydown', k); }, []);
  const full = () => { const el = wrap.current; if (document.fullscreenElement) document.exitFullscreen?.(); else if (el?.requestFullscreen) el.requestFullscreen().then(() => screen.orientation?.lock?.('landscape').catch(() => {})).catch(() => vref.current?.webkitEnterFullscreen?.()); else vref.current?.webkitEnterFullscreen?.(); };
  const title = cur.series ? `${cur.series} · ${epLabel(cur)} ${cur.title}` : cur.title;
  return (
    <div className="vt-player" ref={wrap}>
      <header><button className="btn icon glass" onClick={onClose} aria-label="Volver"><Ico name="ChevronLeft" size={20} /></button><b>{title}</b>
        {next && <button className="btn sm glass" onClick={() => setCur(next)}>Siguiente <Ico name="ChevronRight" size={15} /></button>}
        <button className="btn icon glass" onClick={full} aria-label="Pantalla completa"><Ico name="Maximize" size={18} /></button></header>
      {err ? <div className="vt-err"><Ico name="AlertTriangle" size={30} /><p>{err}</p></div>
        : url && <video ref={vref} src={url} controls playsInline autoPlay>{sub && <track kind="subtitles" src={sub} srcLang="es" label="Español" default />}</video>}
      {nextIn != null && next && <div className="vt-next"><span>Sigue «{next.title}» en {nextIn}…</span><button className="btn primary sm" onClick={() => setCur(next)}>Ver ahora</button><button className="btn sm" onClick={() => setNextIn(null)}>Cancelar</button></div>}
    </div>
  );
}
