// Mi videoteca: subí tus películas, series y cortos y miralos en este dispositivo cuando quieras, sin internet,
// como los DVD de antes. Detecta series por el nombre del archivo (S01E02), saca una portada del propio vídeo y recuerda por dónde ibas.
import { familia } from '../lib/familia.js';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Ico } from '../components/icons.jsx';
import { toast } from '../components/ui.jsx';
import { toVtt } from '../lib/subs.js';
import { listVideos, getVideo, onVideoteca, removeVideo, updateVideo, videoUrl, saveProgress, usage, fmtSize, newCover, enqueueUploads, onUploads, pauseUpload, resumeUpload, cancelUpload, findWorks, linkToWork, unlinkWork } from '../lib/videoteca.js';
import { workPath } from '../lib/router.js';
import { Tape } from '../components/ui.jsx';

const KINDS = [['pelicula', 'Película', 'Film'], ['serie', 'Serie', 'Tv'], ['corto', 'Corto', 'Clapperboard']];
const fmtDur = (s) => { const m = Math.round((s || 0) / 60); if (!m) return ''; return m >= 60 ? `${Math.floor(m / 60)} h ${m % 60} min` : `${m} min`; };
const epLabel = (v) => (v.season != null && v.episode != null ? `T${v.season} · E${v.episode}` : '');

export default function Videoteca() {
  const [list, setList] = useState(null);
  const [space, setSpace] = useState(null);
  const [queue, setQueue] = useState([]); // cargas: { id, name, p, state, err }
  const [playing, setPlaying] = useState(null);
  const [editing, setEditing] = useState(null);
  const [openSeries, setOpenSeries] = useState(null);
  const [drag, setDrag] = useState(false);
  const refresh = () => { listVideos().then(setList).catch(() => setList([])); usage().then(setSpace); };
  // lo que subiste antes y todavía no tiene ficha: se busca su obra una vez, en segundo plano
  useEffect(() => { if (!list) return; const todo = list.filter((v) => !v.workId && !v.linkTried); if (!todo.length) return; let off = false;
    (async () => { const done = new Set(); for (const v of todo) { if (off) return; const k = v.series || v.title; if (done.has(k)) continue; done.add(k); await linkToWork(v).catch(() => null); await updateVideo(v.id, { linkTried: true }); } })();
    return () => { off = true; }; }, [list?.length]);
  useEffect(() => { refresh(); const a = onVideoteca(refresh); const b = onUploads(setQueue); return () => { a(); b(); }; }, []);

  const upload = (files) => {
    const vids = [...files].filter((f) => /^video\//.test(f.type) || /\.(mp4|m4v|webm|mkv|mov|ogv)$/i.test(f.name));
    if (!vids.length) { toast('Elegí archivos de vídeo (MP4, WebM…)', 'AlertTriangle'); return; }
    enqueueUploads(vids);
    toast(vids.length > 1 ? `Subiendo ${vids.length} vídeos (de a dos a la vez)` : `Subiendo «${vids[0].name}»`, 'Upload');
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
          <small>Tus películas y series en este dispositivo, con su ficha y sin internet{space?.quota > 0 ? ` · libre ${fmtSize(Math.max(0, space.quota - space.used))}` : ''}</small>
          {space?.quota > 0 && <div className="vt-bar"><i style={{ width: `${Math.min(100, (space.used / space.quota) * 100)}%` }} /></div>}
        </div>
        <label className="btn primary" title="También podés arrastrar los archivos acá. Las series se ordenan solas si el archivo dice, por ejemplo, «Serie S01E02»."><Ico name="Upload" size={18} /> Subir vídeos<input type="file" accept="video/*,.mkv,.m4v,.mov" multiple hidden onChange={(e) => { upload(e.target.files); e.target.value = ''; }} /></label>
      </section>
      <DeLaPC />

      {queue.length > 0 && (
        <section className="vt-queue">
          <div className="vt-qhead"><b><Ico name="Upload" size={16} /> Cargas</b>
            {queue.some((q) => q.state === 'running' || q.state === 'queued') ? <button className="btn sm" onClick={() => queue.forEach((q) => pauseUpload(q.id))}><Ico name="Pause" size={14} /> Pausar todo</button>
              : queue.some((q) => q.state === 'paused' || q.state === 'held') ? <button className="btn sm" onClick={() => queue.forEach((q) => resumeUpload(q.id))}><Ico name="Play" size={14} /> Reanudar todo</button> : null}</div>
          {queue.map((q) => (
            <div key={q.id} className={'vt-q ' + q.state}>
              <Ico name={q.state === 'error' ? 'AlertTriangle' : q.state === 'done' ? 'CheckCircle2' : q.state === 'paused' || q.state === 'held' ? 'Pause' : 'HardDriveDownload'} size={18} />
              <div className="grow"><b>{q.state === 'done' ? q.title || q.name : q.name}</b>
                {q.state === 'error' ? <small>{q.err}</small> : <div className="vt-bar"><i style={{ width: `${Math.round(q.p * 100)}%` }} /></div>}
                <small>{q.state === 'queued' ? 'En espera' : q.state === 'held' ? 'Pausada (en espera)' : q.state === 'paused' ? `Pausada · ${Math.round(q.p * 100)}%` : q.state === 'done' ? 'Guardada y asociada a su ficha' : q.state === 'running' ? `${Math.round(q.p * 100)}% · ${fmtSize(q.size)}` : ''}</small></div>
              {(q.state === 'running' || q.state === 'queued') && <button className="btn icon sm" onClick={() => pauseUpload(q.id)} aria-label="Pausar"><Ico name="Pause" size={16} /></button>}
              {(q.state === 'paused' || q.state === 'held') && <button className="btn icon sm" onClick={() => resumeUpload(q.id)} aria-label="Reanudar"><Ico name="Play" size={16} /></button>}
              {q.state !== 'done' && <button className="btn icon sm" onClick={() => cancelUpload(q.id)} aria-label={q.state === 'error' ? 'Quitar' : 'Cancelar'}><Ico name="X" size={16} /></button>}
            </div>
          ))}
          <small className="vt-qnote"><Ico name="Info" size={13} /> Las cargas siguen aunque cambies de pantalla dentro de la app; no cierres la pestaña hasta que terminen.</small>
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
      {groups.pelicula.length > 0 && <Shelf title="Películas" icon="Film" tapes>{groups.pelicula.map((v) => v.workId ? <MyTape key={v.id} v={v} onEdit={() => setEditing(v)} /> : <Card key={v.id} v={v} onPlay={() => play(v)} onEdit={() => setEditing(v)} />)}</Shelf>}
      {groups.serie.length > 0 && (
        <Shelf title="Series" icon="Tv" tapes>
          {groups.serie.map(([name, eps]) => eps[0].workId ? <MyTape key={name} v={eps[0]} n={eps.length} onEdit={() => setOpenSeries(openSeries === name ? null : name)} /> : (
            <button key={name} className={'vt-card series' + (openSeries === name ? ' on' : '')} onClick={() => setOpenSeries(openSeries === name ? null : name)}>
              <span className="vt-cover">{eps[0].poster || eps[0].thumb ? <img src={eps[0].poster || eps[0].thumb} alt="" className={eps[0].poster ? 'poster' : ''} /> : <Ico name="Tv" size={30} />}<em>{eps.length} cap.</em></span>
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

function Shelf({ title, icon, children, tapes }) {
  return <section className="vt-shelf"><h3><Ico name={icon} size={18} /> {title}</h3><div className={tapes ? 'grid-posters vt-grid' : 'vt-row'}>{children}</div></section>;
}
// con ficha: igual que en los estantes del videoclub (afiche, puntaje, «Se ve aquí»); al abrirla, «Ver tu copia»
function MyTape({ v, n, onEdit }) {
  const item = { id: v.workId, title: (v.kind === 'serie' ? v.series : null) || v.workTitle || v.title, poster: v.poster, year: v.year, wdId: v.wdId, type: v.kind === 'serie' ? 'tv' : 'movie' };
  return (
    <div className="vt-tapewrap">
      <Tape item={item} sub={n ? `Tu copia · ${n} cap.` : `Tu copia · ${fmtDur(v.dur)}`} />
      <button className="vt-tape-edit" onClick={onEdit} aria-label={n ? 'Ver capítulos' : 'Editar'} title={n ? 'Capítulos' : 'Editar'}><Ico name={n ? 'ListChecks' : 'PenLine'} size={15} /></button>
    </div>
  );
}
function Card({ v, onPlay, onEdit }) {
  const pct = v.prog?.d ? (v.prog.t / v.prog.d) * 100 : 0;
  return (
    <div className="vt-card">
      <button className="vt-cover" onClick={onPlay} aria-label={`Ver ${v.title}`}>
        {v.poster || v.thumb ? <img src={v.poster || v.thumb} alt="" className={v.poster ? 'poster' : ''} /> : <Ico name="Film" size={30} />}
        <span className="vt-play"><Ico name="Play" size={22} /></span>
        {v.dur ? <em>{fmtDur(v.dur)}</em> : null}
        {pct > 1 && <i style={{ width: `${pct}%` }} />}
      </button>
      <div className="vt-card-t"><span><b>{v.series ? `${v.series} ${epLabel(v)}` : v.title}</b><small>{v.workId ? <a href={workPath(v.workId)}>Ver ficha</a> : 'Sin ficha'}{[v.year, fmtSize(v.size)].filter(Boolean).map((x) => ` · ${x}`).join('')}</small></span>
        <button className="btn icon sm" onClick={onEdit} aria-label="Editar"><Ico name="PenLine" size={15} /></button></div>
    </div>
  );
}

// Obra de la app asociada: portada, ficha y «Se ve aquí» en estantes y búsquedas
function WorkLink({ v, q, year, kind }) {
  const [res, setRes] = useState(null); const [busy, setBusy] = useState(false); const [term, setTerm] = useState(q);
  const look = async () => { setBusy(true); setRes(await findWorks(term, { year: +year || null, type: kind === 'serie' ? 'tv' : kind === 'pelicula' ? 'movie' : null }).catch(() => [])); setBusy(false); };
  return (
    <div className="vt-link">
      {v.workId ? <div className="vt-linked">{v.poster && <img src={v.poster} alt="" />}<span className="grow"><small>Asociada a</small><b>{v.workTitle}</b><a href={workPath(v.workId)}>Abrir la ficha</a></span><button className="btn sm ghost" onClick={() => unlinkWork(v.id)}>Quitar</button></div>
        : <small className="faint">Todavía no está asociada a ninguna obra de la app.</small>}
      <div className="row" style={{ gap: 6 }}><input className="input grow" value={term} onChange={(e) => setTerm(e.target.value)} placeholder="Buscar la película o serie" onKeyDown={(e) => e.key === 'Enter' && look()} /><button className="btn sm" onClick={look} disabled={busy}><Ico name="Search" size={15} /> {v.workId ? 'Cambiar' : 'Buscar'}</button></div>
      {res && (res.length ? <div className="vt-results">{res.slice(0, 6).map((w) => (
        <button key={w.id} onClick={async () => { await linkToWork(v, w); setRes(null); toast(`Asociada a «${w.title}»`, 'CheckCircle2'); }}>
          {w.poster ? <img src={w.poster} alt="" /> : <i />}<span><b>{w.title}</b><small>{[w.year, w.type === 'tv' ? 'Serie' : 'Película'].filter(Boolean).join(' · ')}</small></span>
        </button>))}</div> : <small className="faint">No encontré nada con ese nombre.</small>)}
    </div>
  );
}

function Editor({ v: v0, onClose }) {
  const [v, setV] = useState(v0);
  useEffect(() => onVideoteca(() => getVideo(v0.id).then((x) => x && setV(x))), [v0.id]);
  const [f, setF] = useState({ title: v.title || '', kind: v.kind, series: v.series || '', season: v.season ?? '', episode: v.episode ?? '', year: v.year ?? '' });
  const [busy, setBusy] = useState(false); const [ask, setAsk] = useState(false);
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }));
  const save = async () => {
    const n = (x) => (x === '' || x == null ? null : +x);
    await updateVideo(v.id, { titleSet: (f.title.trim() || v.title) !== v.title || v.titleSet, title: f.title.trim() || v.title, kind: f.kind, series: f.kind === 'serie' ? (f.series.trim() || f.title.trim()) : null, season: f.kind === 'serie' ? n(f.season) ?? 1 : null, episode: f.kind === 'serie' ? n(f.episode) : null, year: n(f.year) });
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
        <WorkLink v={v} q={f.kind === 'serie' ? f.series || f.title : f.title} year={f.year} kind={f.kind} />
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

export function VtPlayer({ start, queue, onClose }) {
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

// ver en este aparato la videoteca de la PC de casa (misma casa, sin subir nada a internet) y guardarla para cuando esté apagada
function DeLaPC() {
  const [cod, setCod] = useState(() => familia()[0]?.id || '');
  const [txt, setTxt] = useState(''); const [l, setL] = useState(undefined); const [prep, setPrep] = useState(null);
  const [bajando, setBajando] = useState([]); const [aca, setAca] = useState(new Set());
  const esPC = /^localhost$/.test(location.hostname); const sec = useRef();
  useEffect(() => { if (sessionStorage.getItem('patotv:ir-pc')) { sessionStorage.removeItem('patotv:ir-pc'); setTimeout(() => sec.current?.scrollIntoView({ block: 'start' }), 500); } }, []);
  useEffect(() => {
    if (!cod || esPC) return; let v = true, t; setL(undefined);
    const ver = () => import('../lib/casa.js').then(async (m) => { const x = await m.listaDeLaPC().catch(() => null); if (!v) return; setL(x); setPrep(m.copiasPC); if (x) import('../lib/guardar.js').then((g) => g.retomar(x)); if (!x || x.some((i) => i.prep)) t = setTimeout(ver, 15000); });
    ver(); return () => { v = false; clearTimeout(t); };
  }, [cod]);
  useEffect(() => {
    let v = true, a, b; const ver = () => listVideos().then((x) => v && setAca(new Set(x.map((i) => i.casa).filter(Boolean)))); ver(); a = onVideoteca(ver);
    import('../lib/guardar.js').then((g) => { if (v) b = g.onGuardar(setBajando); }); return () => { v = false; a(); b?.(); };
  }, []);
  const guardar = (items) => import('../lib/guardar.js').then((g) => g.guardar(items)), cancelar = (id) => import('../lib/guardar.js').then((g) => g.cancelar(id));
  const enviar = (e) => { e.preventDefault(); const c = txt.trim().toLowerCase().replace(/[^a-z0-9]/g, ''); if (c.length < 4) return; try { localStorage.setItem('patotv:casa', c); } catch {} setCod(c); setTxt(''); };
  if (esPC) return null;
  const base = (id) => id.split('~')[0], job = (i) => bajando.find((b) => b.id === 'c-' + base(i.id));
  const libres = (l || []).filter((i) => !i.prep && !aca.has(base(i.id)) && (!job(i) || job(i).estado === 'error'));
  return (
    <section className="vt-casa" ref={sec}>
      <Ico name="Monitor" size={22} />
      <div>
        <b>La videoteca de la PC de casa</b>
        {cod ? <small>{l === undefined ? 'Buscando la PC…' : l === null ? 'La PC no contesta. Lo que guardaste en este aparato lo podés ver igual.' : !l.length ? 'Conectado, pero la PC todavía no tiene videos' : 'Se ven en el canal 10 de Pato TV. Guardalos acá para verlos también con la PC apagada.'}</small>
          : <small>En la PC abrí Pato TV y poné el canal 10: debajo de la tele está el código. Escribilo acá una sola vez y vas a ver sus videos en el canal 10.</small>}
      </div>
      {libres.length > 1 ? <button className="btn primary" onClick={() => guardar(libres)}><Ico name="HardDriveDownload" size={16} /> Guardar todo · {fmtSize(libres.reduce((a, i) => a + i.size, 0))}</button>
        : !l?.length && <form onSubmit={enviar}><input value={txt} onChange={(e) => setTxt(e.target.value)} placeholder={cod ? cod.toUpperCase() : 'Código de la PC'} maxLength={8} autoCapitalize="none" spellCheck={false} /><button className="btn">{cod ? 'Cambiar' : 'Conectar'}</button></form>}
      {l?.length > 0 && <ul className="vt-pc">{l.map((i) => { const b = job(i), ya = aca.has(base(i.id)); return (
        <li key={i.id}>
          {i.img ? <img src={i.img} alt="" /> : <span className="vt-pc-i"><Ico name="Film" size={20} /></span>}
          <span className="grow"><b>{i.series ? `${i.series} ${epLabel(i)}` : i.title}</b>
            <small>{ya ? 'Guardada en este aparato' : i.prep ? (prep?.nombre === i.title ? `La PC la está preparando: ${Math.round(prep.p * 100)} %` : 'La PC todavía la tiene que preparar') : b ? (b.estado === 'error' ? b.err : b.estado === 'baja' ? `Guardando: ${Math.round(b.p * 100)} %. No cierres la app.` : 'En espera') : [fmtDur(i.dur), fmtSize(i.size)].filter(Boolean).join(' · ')}</small>
            {b?.estado === 'baja' && <span className="vt-bar"><i style={{ width: `${b.p * 100}%` }} /></span>}</span>
          {ya ? <Ico name="CheckCircle2" size={20} /> : i.prep ? null : b && b.estado !== 'error' ? <button className="btn icon sm" onClick={() => cancelar(b.id)} aria-label="Cancelar"><Ico name="X" size={16} /></button>
            : <button className="btn icon sm" onClick={() => guardar([i])} aria-label={`Guardar ${i.title}`}><Ico name="Download" size={16} /></button>}
        </li>); })}</ul>}
    </section>
  );
}
