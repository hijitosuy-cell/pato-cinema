import { Ico } from '../components/icons.jsx';
import React, { useState } from 'react';
import { CATEGORIES, roomPath } from '../data/rooms.js';
import { THEMES } from '../three/themes.js';
import { Door, Icon } from '../components/ui.jsx';
import { useStore } from '../lib/store.js';
import { IA_COLLECTIONS } from '../lib/archive.js';

const doorCss = (cat, d) => (d.themeObj || THEMES[d.theme] || THEMES.auteur).css;
const label = (cat, d) => cat === 'decade' ? d.title : d.name;
const kick = (cat, d) => cat === 'decade' ? `${d.from}–${d.to}` : cat === 'genre' ? 'Género' : cat === 'country' ? 'Cine de' : cat === 'language' ? 'En versión original' : cat === 'award' ? 'Ganadoras' : cat === 'studio' ? 'Productora' : cat === 'actor' ? 'Filmografía' : 'Sala de autor';

export default function Rooms({ cat }) {
  const visited = useStore((s) => s.rooms);
  const [custom, setCustom] = useState('');
  const cats = cat ? CATEGORIES.filter((c) => c.key === cat) : CATEGORIES;
  return (
    <div className="fade-in">
      <div className="between" style={{ marginTop: 10, flexWrap: 'wrap' }}>
        <div>
          <h1 className="h1">{cat ? cats[0]?.name : 'Las salas'}</h1>
          <p className="muted" style={{ marginTop: 4 }}>{cat ? cats[0]?.desc : 'Elige un pasillo. Cada sala tiene su propia decoración, luz y ambiente.'}</p>
        </div>
        {cat && <a className="btn" href="#/salas"><Icon.back /> Todas</a>}
      </div>
      {!cat && (
        <div className="row" style={{ margin: '18px 0 4px' }}>
          {CATEGORIES.map((c) => <a key={c.key} className="chip" href={`#/salas/${c.key}`}><Ico name={c.icon} size={16} /> {c.name}</a>)}
          <a className="chip" href="#/libre"><Ico name="Film" size={20} className="inl" /> Cinemateca libre</a>
        </div>
      )}
      {(cat === 'director' || cat === 'actor' || !cat) && (
        <form className="glass searchbar" style={{ margin: '20px 0', maxWidth: 620 }} onSubmit={(e) => { e.preventDefault(); if (custom.trim()) location.hash = roomPath(cat === 'actor' ? 'actor' : 'director', custom.trim()); }}>
          <Icon.film />
          <input value={custom} onChange={(e) => setCustom(e.target.value)} placeholder={cat === 'actor' ? 'Abre la sala de cualquier actor o actriz…' : 'Abre la sala de cualquier director…'} />
          <button className="btn primary sm">Abrir sala</button>
        </form>
      )}
      {cats.map((c) => (
        <section key={c.key} className="section">
          <div className="section-head">
            <div><h2 className="h2 row" style={{ gap: 10 }}><Ico name={c.icon} size={26} /> {c.name}</h2><p>{c.desc}</p></div>
            {!cat && <a className="btn sm" href={`#/salas/${c.key}`}>Ver {c.list.length}</a>}
          </div>
          <div className="doors">
            {(cat ? c.list : c.list.slice(0, 8)).map((d) => (
              <div key={d.key} style={{ position: 'relative' }}>
                <Door href={roomPath(c.key, d.key)} kicker={kick(c.key, d)} name={label(c.key, d)} css={doorCss(c.key, d)} icon={d.icon} peek={[c.key, d.key]} />
                {visited[`${c.key}:${d.key}`] ? <span className="badge" style={{ top: 10, left: 10 }}>✓ visitada</span> : null}
              </div>
            ))}
          </div>
        </section>
      ))}
      {!cat && (
        <section className="section">
          <div className="section-head"><div><h2 className="h2"><Ico name="Film" size={20} className="inl" /> Cinemateca libre</h2><p>Cine de dominio público para ver y descargar ya mismo.</p></div></div>
          <div className="doors">{IA_COLLECTIONS.map((c) => <Door key={c.key} href={roomPath('free', c.key)} kicker="Gratis y legal" name={c.name} css={THEMES.free.css} />)}</div>
        </section>
      )}
    </div>
  );
}
