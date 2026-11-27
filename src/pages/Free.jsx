import React, { useState } from 'react';
import { IA_COLLECTIONS, iaList } from '../lib/archive.js';
import { Tape, Loader, useAsync, Icon } from '../components/ui.jsx';
import { roomPath } from '../data/rooms.js';

export default function Free() {
  const [col, setCol] = useState('feature_films'); const [q, setQ] = useState(''); const [query, setQuery] = useState(''); const [page, setPage] = useState(1);
  const [sort, setSort] = useState('downloads desc');
  const r = useAsync(() => iaList({ collection: col, q: query ? `title:(${query.replace(/[^\p{L}\p{N} ]/gu, ' ')})` : '', rows: 60, page, sort }), [col, query, page, sort]);
  return (
    <div className="fade-in">
      <h1 className="h1" style={{ marginTop: 10 }}>Cinemateca <span className="grad-text">libre</span></h1>
      <p className="muted" style={{ maxWidth: 760 }}>Miles de películas, cortos, dibujos y series clásicas de dominio público o con licencia libre, alojadas en el Internet Archive. Puedes verlas aquí, guardarlas para ver sin conexión o descargar el archivo. Todo legal.</p>
      <div className="row" style={{ margin: '16px 0' }}>{IA_COLLECTIONS.map((c) => <button key={c.key} className={'chip' + (col === c.key ? ' on' : '')} onClick={() => { setCol(c.key); setPage(1); }}>{c.name}</button>)}</div>
      <div className="row" style={{ marginBottom: 20 }}>
        <form className="glass searchbar grow" style={{ maxWidth: 520 }} onSubmit={(e) => { e.preventDefault(); setQuery(q); setPage(1); }}><Icon.search /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar en esta colección…" /><button className="btn sm primary">Buscar</button></form>
        <select className="input" style={{ width: 'auto' }} value={sort} onChange={(e) => { setSort(e.target.value); setPage(1); }}><option value="downloads desc">Más vistas</option><option value="year asc">Más antiguas</option><option value="year desc">Más recientes</option><option value="titleSorter asc">A–Z</option></select>
        <a className="btn" href={roomPath('free', col)}><Icon.cube /> Recorrer en 3D</a>
      </div>
      {r.loading ? <Loader /> : <div className="grid-posters">{(r.data || []).map((it) => <Tape key={it.id} item={it} />)}</div>}
      <div className="row" style={{ justifyContent: 'center', marginTop: 24 }}>
        <button className="btn" disabled={page <= 1} onClick={() => setPage(page - 1)}>Anterior</button><span className="muted">Página {page}</span><button className="btn" disabled={(r.data || []).length < 60} onClick={() => setPage(page + 1)}>Siguiente</button>
      </div>
    </div>
  );
}
