import PATO_MINI from '../lib/pato-fab.js';
import React, { useEffect, useRef, useState } from 'react';
import { Ico } from './icons.jsx';
import { go, itemWork } from '../lib/router.js';

// Pato, el asistente: siempre a mano (botón flotante). Se le habla o se le escribe, como a Siri,
// y te lleva a lo que buscás: una película, una serie, un estado de ánimo, la tele, tu casa…
const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[¿?¡!.,]/g, ' ').replace(/\s+/g, ' ').trim();
const MOODS = [[/rei|risa|comedia|divert|gracios/, 'reir', 'Algo para reírnos'], [/llor|emocion|triste/, 'emocionarme', 'Para emocionarte'], [/miedo|terror|susto/, 'miedo', 'Para pasar miedo'], [/accion|adrenalina/, 'adrenalina', 'Adrenalina pura'],
  [/romant|amor|pareja/, 'romance', 'Algo romántico'], [/pensar|reflexion/, 'pensar', 'Para pensar'], [/relaj|tranqui|dormir/, 'relajarme', 'Para relajarte'], [/nostalgi|infancia|antes/, 'nostalgia', 'Nostalgia'], [/misterio|suspenso|tension/, 'tension', 'Tensión y misterio'], [/sonar|fantasia|magia/, 'sonar', 'Para soñar despierto']];
const PLACES = [[/\b(tele|tv|canal|canales|en vivo)\b/, '#/tv', 'Prendo Pato TV'], [/\b(mi casa|alquiler|alquileres|mis cintas|descargas)\b/, '#/club', 'Vamos a Mi Casa'], [/\b(top|ranking|mejores)\b/, '#/buscar?k=top&v=peliculas', 'Las 100 mejores películas'],
  [/\b(dibujos|animacion|animadas|caricaturas)\b/, '#/buscar?k=anim', 'Toda la animación'], [/\b(documental|documentales)\b/, '#/buscar?k=genre&v=documentary', 'Documentales'], [/\b(gratis|libre|dominio publico)\b/, '#/buscar?k=free&v=espanol', 'Gratis y en español'],
  [/\b(ruleta|al azar|sorprendeme|cualquiera)\b/, '#/ruleta', 'Giro la ruleta'], [/\b(recomenda|recomienda|que veo|elegi|elige)\b/, '#/pato', 'Te elijo algo'], [/\b(series)\b/, '#/buscar?k=series', 'Todas las series'], [/\b(ajustes|configuracion)\b/, '#/ajustes', 'Ajustes']];

function say(text) {
  try { const u = new SpeechSynthesisUtterance(text); u.lang = 'es-ES'; u.rate = 1.05; speechSynthesis.cancel(); speechSynthesis.speak(u); } catch {}
}

export default function PatoAssistant() {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const [msg, setMsg] = useState('¡Hola! Soy Pato. Pedime lo que quieras: «quiero ver Toy Story», «algo para reírme», «poné la tele», «las mejores series»…');
  const [res, setRes] = useState([]);
  const [busy, setBusy] = useState(false);
  const [listening, setListening] = useState(false);
  const rec = useRef(null);
  const SR = typeof window !== 'undefined' && (window.SpeechRecognition || window.webkitSpeechRecognition);

  useEffect(() => { const h = () => setOpen(false); addEventListener('hashchange', h); return () => removeEventListener('hashchange', h); }, []);
  useEffect(() => { if (!open) return; const k = (e) => e.key === 'Escape' && setOpen(false); addEventListener('keydown', k); return () => removeEventListener('keydown', k); }, [open]);

  const answer = async (text, voice) => {
    const t = norm(text); setRes([]); if (!t) return;
    const reply = (m) => { setMsg(m); if (voice) say(m); };
    for (const [re, key, label] of MOODS) if (re.test(t) && !/\bver\b .{3,}/.test(t.replace(/algo para .*/, ''))) { reply(`${label}: acá tenés una selección.`); go(`#/buscar?k=mood&v=${key}`); setOpen(false); return; }
    for (const [re, href, label] of PLACES) if (re.test(t) && t.split(' ').length <= 6) { reply(`${label}.`); go(href); setOpen(false); return; }
    // «estilo Jim Carrey», «como Volver al futuro», «parecida a Shrek», «algo de Tarantino»
    const like = t.match(/\b(?:estilo|tipo|como|parecid[ao]s?\s+a|similar(?:es)?\s+a|onda|al estilo de|del estilo de|de|con)\s+(.{3,})$/);
    if (like && /(estilo|tipo|como|parecid|similar|onda|algo de|alguna de|algo con|alguna con|peliculas? de|peliculas? con|series? de|series? con)/.test(t)) {
      const who = like[1].replace(/\b(el|la|los|las|un|una|por favor|pato)\b/g, ' ').replace(/\s+/g, ' ').trim();
      setBusy(true); reply(`Busco cosas al estilo de «${who}»…`);
      try {
        const { search } = await import('../lib/catalog.js');
        const r = (await search(who)) || [];
        const person = r.find((x) => x.kind === 'person' && norm(x.name).includes(norm(who).split(' ').slice(-1)[0]));
        const work = r.find((x) => x.kind !== 'person');
        if (person) {
          const role = person.dept === 'Directing' ? 'director' : 'actor';
          reply(`¡Buena elección! Te armé todo lo de ${person.name}: sus películas y series, ordenadas por popularidad. Si querés algo parecido, abrí cualquiera y mirá «Si te gustó esta…».`);
          setRes([{ href: `#/buscar?k=${role}&v=${encodeURIComponent(person.name)}`, label: `Todo de ${person.name}`, sub: role === 'director' ? 'Su filmografía como director' : 'Sus películas y series', img: person.photo },
            { href: `#/persona/${encodeURIComponent(person.id)}`, label: `Quién es ${person.name}`, sub: 'Biografía, premios y fotos', img: person.photo },
            ...r.filter((x) => x.kind !== 'person').slice(0, 4).map((w) => ({ href: itemWork(w), label: w.title, sub: [w.type === 'tv' ? 'Serie' : 'Película', w.year].filter(Boolean).join(' · '), img: w.poster }))]);
          return;
        }
        if (work) {
          reply(`Si te gustó «${work.title}», en su ficha tenés «Si te gustó esta…» con las más parecidas, y su saga si tiene.`);
          setRes([{ href: itemWork(work), label: `Parecidas a ${work.title}`, sub: 'Abrir la ficha y ver recomendaciones', img: work.poster }]);
          return;
        }
      } finally { setBusy(false); }
    }
    const words = t.replace(/\b(quiero|ver|mirar|pone|poneme|pon|busca|buscame|buscar|la|el|los|las|de|una|un|pelicula|serie|corto|por favor|pato)\b/g, ' ').replace(/\s+/g, ' ').trim() || t;
    setBusy(true); reply(`Busco «${words}»…`);
    try {
      const { search } = await import('../lib/catalog.js');
      const r = (await search(words)) || [];
      const works = r.filter((x) => x.kind !== 'person').slice(0, 6); const people = r.filter((x) => x.kind === 'person').slice(0, 3);
      if (!works.length && !people.length) { reply(`No encontré «${words}». Probá con el título original.`); setRes([{ href: `#/buscar?q=${encodeURIComponent(words)}`, label: `Buscar «${words}» en Buscar` }]); return; }
      const top = works[0];
      reply(top ? `Encontré «${top.title}»${top.year ? ` (${top.year})` : ''}.${works.length > 1 ? ' También hay otras opciones.' : ''}` : `Encontré a ${people[0].name}.`);
      setRes([...works.map((w) => ({ href: itemWork(w), label: w.title, sub: [w.type === 'tv' ? 'Serie' : 'Película', w.year].filter(Boolean).join(' · '), img: w.poster })),
        ...people.map((p) => ({ href: `#/persona/${encodeURIComponent(p.id)}`, label: p.name, sub: 'Persona', img: p.photo }))]);
    } finally { setBusy(false); }
  };

  // desde otras pantallas (Pato elige, Buscar): «pato:ask» abre a Pato con lo que escribiste
  useEffect(() => { const h = (e) => { const t = String(e.detail || ''); if (!t) return; setOpen(true); setQ(t); answer(t); }; addEventListener('pato:ask', h); return () => removeEventListener('pato:ask', h); });
  const listen = () => {
    if (!SR) { setMsg('Tu navegador no me deja escucharte; escribime abajo.'); return; }
    if (listening) { rec.current?.stop(); return; }
    const r = new SR(); rec.current = r; r.lang = 'es-ES'; r.interimResults = true; r.maxAlternatives = 1;
    r.onresult = (e) => { const txt = Array.from(e.results).map((x) => x[0].transcript).join(' '); setQ(txt); if (e.results[e.results.length - 1].isFinal) answer(txt, true); };
    r.onend = () => setListening(false); r.onerror = () => setListening(false);
    setListening(true); setMsg('Te escucho…'); r.start();
  };

  return (
    <>
      <button className={'pa-fab' + (open ? ' on' : '')} onClick={() => setOpen((o) => !o)} aria-label="Pregúntale a Pato" title="Pregúntale a Pato">
        <img src={PATO_MINI} alt="" />
      </button>
      {open && (
        <div className="pa-sheet" role="dialog" aria-label="Pato, tu asistente">
          <div className="pa-head"><img src={PATO_MINI} alt="" /><div className="grow"><b>Pato</b><small>Tu asistente de cine</small></div><button className="btn icon" onClick={() => setOpen(false)} aria-label="Cerrar"><Ico name="X" size={18} /></button></div>
          <p className="pa-msg">{msg}</p>
          {res.length > 0 && <div className="pa-res">{res.map((x) => <a key={x.href} href={x.href} onClick={() => setOpen(false)} className="pa-it">{x.img ? <img src={x.img} alt="" loading="lazy" /> : <span className="pa-ph"><Ico name="Film" size={16} /></span>}<span><b>{x.label}</b>{x.sub && <small>{x.sub}</small>}</span></a>)}</div>}
          <div className="pa-chips">{['Algo para reírme', 'Poné la tele', 'Las mejores series', 'Dibujos animados', 'Sorprendeme'].map((c) => <button key={c} onClick={() => { setQ(c); answer(c); }}>{c}</button>)}</div>
          <form className="pa-in" onSubmit={(e) => { e.preventDefault(); answer(q); }}>
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Escribile a Pato…" autoFocus />
            {SR && <button type="button" className={'pa-mic' + (listening ? ' on' : '')} onClick={listen} aria-label="Hablarle a Pato"><Ico name="Mic2" size={18} /></button>}
            <button type="submit" className="pa-send" disabled={busy} aria-label="Enviar"><Ico name="ChevronRight" size={18} /></button>
          </form>
        </div>
      )}
    </>
  );
}
