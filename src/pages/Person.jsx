import { toSpanish } from '../lib/subs.js';
import { Ico } from '../components/icons.jsx';
import React, { useMemo, useState } from 'react';
import { getPerson } from '../lib/catalog.js';
import { Icon, Loader, Tape, useAsync } from '../components/ui.jsx';
import { back } from '../lib/router.js';
import { roomPath, DIRECTORS } from '../data/rooms.js';
import { useStore } from '../lib/store.js';

export default function Person({ id }) {
  const { data: p, loading, error } = useAsync(() => getPerson(id), [id]);
  const [role, setRole] = useState('all'); const [sort, setSort] = useState('year');
  const [bioOpen, setBioOpen] = useState(false);
  // biografía en inglés: se traduce al español
  const looksEn = (t) => (String(t || '').match(/\b(the|and|was|is|his|her|who|with|film|born)\b/gi) || []).length > 6;
  const bioEs = useAsync(() => (p?.bio && looksEn(p.bio) ? toSpanish(p.bio.slice(0, 4000)) : Promise.resolve(null)), [p?.bio]);
  const lib = useStore((s) => s.library);
  const roles = useMemo(() => {
    if (!p) return [];
    const m = new Map(); p.works.forEach((w) => (w.roles || [w.job]).forEach((r) => r && m.set(r, (m.get(r) || 0) + 1)));
    return [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, 7);
  }, [p]);
  const works = useMemo(() => {
    if (!p) return [];
    let l = p.works.filter((w) => role === 'all' || (w.roles || []).includes(role));
    if (sort === 'year') l = [...l].sort((a, b) => (b.year || 0) - (a.year || 0));
    if (sort === 'old') l = [...l].sort((a, b) => (a.year || 9999) - (b.year || 9999));
    if (sort === 'rating') l = [...l].sort((a, b) => (b.rating || 0) - (a.rating || 0));
    if (sort === 'pop') l = [...l].sort((a, b) => (b.votes || b.links || 0) - (a.votes || a.links || 0));
    return l;
  }, [p, role, sort]);
  if (loading) return <div style={{ display: 'grid', placeItems: 'center', minHeight: '70vh' }}><Loader text="Buscando su filmografía…" /></div>;
  if (error || !p) return <div className="empty"><div className="big"><Ico name="Drama" size={48} /></div><h2 className="h2">No encontré a esta persona</h2><button className="btn" onClick={() => back()}>Volver</button></div>;
  const seen = p.works.filter((w) => lib[w.id]?.watched?.length).length;
  const isDirector = (p.dept === 'Directing') || roles[0]?.[0] === 'Dirección' || DIRECTORS.some((d) => d.name === p.name);
  const age = p.birth ? Math.floor(((p.death ? new Date(p.death) : new Date()) - new Date(p.birth)) / 3.15576e10) : null;
  return (
    <div className="fade-in">
      <button className="btn icon glass" onClick={() => back()} aria-label="Volver" style={{ marginBottom: 16 }}><Icon.back /></button>
      <div className="work-grid" style={{ alignItems: 'start', gridTemplateColumns: 'minmax(0, 260px) 1fr' }}>
        <div className="posterbox" style={{ aspectRatio: '3/4' }}>{p.photo ? <img src={p.photo} alt={p.name} /> : <div style={{ height: '100%', display: 'grid', placeItems: 'center', fontSize: 80 }} className="display">{p.name.split(' ').map((x) => x[0]).slice(0, 2).join('')}</div>}</div>
        <div>
          <div className="faint" style={{ fontWeight: 700, letterSpacing: 1.3, fontSize: 12 }}>{(p.occupations?.slice(0, 3).join(' · ') || (isDirector ? 'DIRECCIÓN' : 'INTERPRETACIÓN')).toUpperCase()}</div>
          <h1 className="h1">{p.name}</h1>
          <div className="row muted" style={{ fontSize: 14.5, margin: '6px 0 14px' }}>
            {p.birth && <span><Ico name="Cake" size={20} className="inl" /> {new Date(p.birth + 'T12:00:00').toLocaleDateString('es', { year: 'numeric', month: 'long', day: 'numeric' })}{age ? ` (${p.death ? 'murió a los ' : ''}${age} años)` : ''}</span>}
            {p.death && <span><Ico name="Cross" size={20} className="inl" /> {new Date(p.death + 'T12:00:00').toLocaleDateString('es')}</span>}
            {p.birthplace && <span><Ico name="MapPin" size={20} className="inl" /> {p.birthplace}</span>}
          </div>
          <div className="row" style={{ marginBottom: 16 }}>
            <a className="btn primary" href={roomPath(isDirector ? 'director' : 'actor', p.name)}><Icon.cube /> Entrar a su sala</a>
            {p.wikiUrl && <a className="btn" href={p.wikiUrl} target="_blank" rel="noreferrer">Wikipedia ↗</a>}
            {p.imdbId && <a className="btn" href={`https://www.imdb.com/name/${p.imdbId}`} target="_blank" rel="noreferrer">IMDb ↗</a>}
          </div>
          <div className="stats" style={{ marginBottom: 16 }}>
            <div className="stat glass"><div className="n">{p.works.length}</div><div className="l">obras</div></div>
            <div className="stat glass"><div className="n">{seen}</div><div className="l">vistas por ti</div></div>
            <div className="stat glass"><div className="n">{p.works.length ? Math.round((seen / p.works.length) * 100) : 0}%</div><div className="l">completado</div><div className="bar"><i style={{ width: `${p.works.length ? (seen / p.works.length) * 100 : 0}%` }} /></div></div>
          </div>
          {p.bio && <div className="glass panel"><p style={{ margin: 0, whiteSpace: 'pre-line', ...(bioOpen ? {} : { display: '-webkit-box', WebkitLineClamp: 6, WebkitBoxOrient: 'vertical', overflow: 'hidden' }) }}>{bioEs.data || p.bio}</p>{p.bio.length > 500 && <button className="link" onClick={() => setBioOpen(!bioOpen)} style={{ marginTop: 8 }}>{bioOpen ? 'Menos' : 'Leer biografía completa'}</button>}</div>}
          {p.awards?.length > 0 && <div className="glass panel" style={{ marginTop: 14 }}><div className="faint" style={{ fontSize: 12, fontWeight: 700, letterSpacing: 1.2, marginBottom: 8 }}><Ico name="Trophy" size={20} className="inl" /> PREMIOS</div><div className="row" style={{ gap: 6 }}>{p.awards.slice(0, 24).map((a) => <span key={a} className="chip" style={{ fontSize: 12 }}>{a}</span>)}</div></div>}
        </div>
      </div>
      <section className="section">
        <div className="section-head" style={{ flexWrap: 'wrap' }}>
          <h2 className="h2">Filmografía</h2>
          <div className="row">
            <select className="input" style={{ width: 'auto' }} value={sort} onChange={(e) => setSort(e.target.value)}>
              <option value="year">Más recientes</option><option value="old">Cronológico</option><option value="pop">Más populares</option><option value="rating">Mejor puntuadas</option>
            </select>
          </div>
        </div>
        <div className="row" style={{ marginBottom: 16 }}>
          <button className={'chip' + (role === 'all' ? ' on' : '')} onClick={() => setRole('all')}>Todo ({p.works.length})</button>
          {roles.map(([r, n]) => <button key={r} className={'chip' + (role === r ? ' on' : '')} onClick={() => setRole(r)}>{r} ({n})</button>)}
        </div>
        <div className="grid-posters">{works.map((w) => <Tape key={w.id} item={w} />)}</div>
      </section>
    </div>
  );
}
