import React, { useEffect, useState } from 'react';
import { Ico } from '../components/icons.jsx';
import { Scene3D } from '../components/Scene3D.jsx';
import { recommend, hasTmdb } from '../lib/catalog.js';
import { Poster, toast } from '../components/ui.jsx';
import { useStore, getState, toggleWatchlist } from '../lib/store.js';
import { PLATFORMS } from '../lib/platforms.js';
import { workPath } from '../lib/router.js';

// Lo que Pato pregunta en el mostrador
const TYPE = [{ k: 'movie', i: 'Film', t: 'Una película', s: 'Para esta noche' }, { k: 'tv', i: 'Tv', t: 'Una serie', s: 'Para engancharme' }, { k: 'any', i: 'Popcorn', t: 'Me da igual', s: 'Sorpréndeme' }];
const WHO = [{ k: 'solo', i: 'User', t: 'Solo', s: 'Mi momento' }, { k: 'pareja', i: 'Heart', t: 'En pareja', s: 'Plan de sofá' }, { k: 'amigos', i: 'Laugh', t: 'Con amigos', s: 'Noche de pelis' }, { k: 'familia', i: 'Baby', t: 'En familia', s: 'Para todos' }];
const MOODS = [
  { k: 'risa', i: 'Laugh', t: 'Reírme', s: 'Comedia', g: [35], gk: ['comedy'] },
  { k: 'adrenalina', i: 'Zap', t: 'Adrenalina', s: 'Acción y aventura', g: [28, 12], gk: ['action', 'adventure'], any: true },
  { k: 'miedo', i: 'Ghost', t: 'Pasar miedo', s: 'Terror', g: [27], gk: ['horror'] },
  { k: 'pensar', i: 'Brain', t: 'Pensar', s: 'Drama y misterio', g: [18, 9648], gk: ['drama', 'mystery'], any: true },
  { k: 'emocion', i: 'Heart', t: 'Emocionarme', s: 'Drama y romance', g: [18, 10749], gk: ['romance', 'drama'], any: true },
  { k: 'asombro', i: 'Orbit', t: 'Asombrarme', s: 'Sci-fi y fantasía', g: [878, 14], gk: ['scifi', 'fantasy'], any: true },
  { k: 'tension', i: 'Siren', t: 'Tensión', s: 'Suspense y crimen', g: [53, 80], gk: ['thriller', 'crime'], any: true },
  { k: 'nostalgia', i: 'Video', t: 'Nostalgia', s: 'Animación y familia', g: [16, 10751], gk: ['animation', 'family'], any: true },
];
const ERAS = [{ k: 'any', i: 'InfinityIcon', t: 'Cualquiera' }, { k: 'old', i: 'Clapperboard', t: 'Clásicos', s: 'Antes de 1970', from: 1920, to: 1969 }, { k: 'vhs', i: 'Video', t: '70s a 90s', s: 'Época videoclub', from: 1970, to: 1999 }, { k: 'dvd', i: 'Disc3', t: '2000 a 2015', from: 2000, to: 2015 }, { k: 'new', i: 'Sparkles', t: 'Recientes', s: 'Desde 2016', from: 2016, to: new Date().getFullYear() }];
const LENGTH = [{ k: 'any', i: 'Popcorn', t: 'Lo que dure' }, { k: 'short', i: 'Timer', t: 'Algo corto', s: 'Menos de 100 min', max: 100 }, { k: 'mid', i: 'Film', t: 'Normal', s: '90 a 130 min', min: 90, max: 130 }, { k: 'long', i: 'Mountain', t: 'Una épica', s: 'Más de 140 min', min: 140 }];
const LANGS = [{ k: '', i: 'Globe2', t: 'Cualquiera' }, { k: 'en', i: 'Languages', t: 'Inglés' }, { k: 'es', i: 'Languages', t: 'Español' }, { k: 'fr', i: 'Languages', t: 'Francés' }, { k: 'ja', i: 'Languages', t: 'Japonés' }, { k: 'ko', i: 'Languages', t: 'Coreano' }, { k: 'it', i: 'Languages', t: 'Italiano' }, { k: 'de', i: 'Languages', t: 'Alemán' }];
const POP = [{ k: 'pop', i: 'Flame', t: 'Apuesta segura', s: 'Popular y bien valorada' }, { k: 'hidden', i: 'Gem', t: 'Joya oculta', s: 'Poco conocida, gran nota' }];

const LINES = {
  type: '¡Hola! Soy Pato y te ayudo a elegir. ¿Qué buscas hoy?',
  who: '¿Con quién la vas a ver?',
  mood: '¿Y qué te apetece sentir?',
  era: '¿De qué época?',
  len: '¿Cuánto tiempo tienes?',
  lang: '¿En qué idioma original?',
  pop: 'Última: ¿vamos a lo seguro o te saco una joya escondida?',
};

export default function Recommender() {
  const platforms = useStore((s) => s.settings.platforms);
  const [a, setA] = useState({ type: null, who: null, mood: null, era: null, len: 'any', lang: null, pop: null, mine: false });
  const [step, setStep] = useState(0);
  const [res, setRes] = useState(null); const [loading, setLoading] = useState(false);
  const tm = hasTmdb();
  const steps = [
    { key: 'type', opts: TYPE },
    { key: 'who', opts: WHO },
    { key: 'mood', opts: a.who === 'familia' ? MOODS.filter((m) => !['miedo', 'tension'].includes(m.k)) : MOODS },
    { key: 'era', opts: ERAS },
    ...(a.type === 'movie' && tm ? [{ key: 'len', opts: LENGTH }] : []),
    { key: 'lang', opts: LANGS },
    { key: 'pop', opts: POP },
  ];
  const cur = steps[step];

  const run = async (ans = a) => {
    setLoading(true); setRes(null); setStep(steps.length);
    let m = MOODS.find((x) => x.k === ans.mood);
    if (ans.who === 'familia' && m) m = { ...m, g: [...new Set([...(m.g || []), 10751])], gk: [...new Set([...(m.gk || []), 'family'])], any: true };
    const er = ERAS.find((x) => x.k === ans.era); const ln = LENGTH.find((x) => x.k === ans.len);
    const base = { genres: m?.g, genresAny: m?.any, genreKeys: m?.gk, from: er?.from, to: er?.to, maxRuntime: ln?.max, minRuntime: ln?.min, lang: ans.lang || '', hidden: ans.pop === 'hidden', random: true };
    try {
      const provIds = ans.mine && tm ? await providerIds(platforms) : [];
      const types = ans.type === 'any' ? ['movie', 'tv'] : [ans.type || 'movie'];
      const lists = await Promise.all(types.map((t) => recommend({ ...base, type: t, providers: provIds }).catch(() => [])));
      const lib = getState().library;
      const ok = (x) => x.poster && !lib[x.id]?.watched?.length;
      const pools = lists.map((l) => shuffle(l.filter(ok).slice(0, 40)));
      // Intercala película, serie, película… para que «Me da igual» traiga de los dos
      let all = [];
      for (let i = 0; i < 40; i++) pools.forEach((p) => p[i] && all.push(p[i]));
      const picks = [...new Map(all.map((x) => [x.id, x])).values()].slice(0, 3).map((x) => ({ ...x, why: reason(x, ans, m, er) }));
      setRes(picks);
    } catch (e) { toast('No pude buscar recomendaciones: ' + e.message, 'AlertTriangle'); setRes([]); }
    setLoading(false);
  };
  const choose = (key, val) => {
    const n = { ...a, [key]: val }; setA(n);
    if (step + 1 >= steps.length) run(n); else setStep(step + 1);
  };
  const restart = () => { setA({ type: null, who: null, mood: null, era: null, len: 'any', lang: null, pop: null, mine: false }); setRes(null); setStep(0); };
  const line = loading ? 'Déjame revisar las estanterías…' : res ? (res.length ? '¡Tengo justo lo que buscas! Mira lo que te dejo en el mostrador.' : 'Uy, con eso no encontré nada. ¿Probamos otra combinación?') : LINES[cur?.key];

  const total = steps.length;
  const fs = () => { const d = document; if (d.fullscreenElement) d.exitFullscreen?.(); else d.documentElement.requestFullscreen?.().catch(() => {}); };

  return (
    <div className="pe">
      <div className="pe-bg" aria-hidden="true"><i className="cur l" /><i className="cur r" /><i className="floor" /><i className="glow" /></div>
      <header className="pe-top">
        <a className="pe-ib" href="#/" aria-label="Volver al vestíbulo"><Ico name="ChevronLeft" size={20} /></a>
        <div className="pe-title"><b>El mostrador de Pato</b><small>{res ? 'Tu selección' : loading ? 'Buscando…' : `Pregunta ${Math.min(step + 1, total)} de ${total}`}</small></div>
        <a className="pe-ib" href="#/ruleta" aria-label="Ruleta" title="Ruleta al azar"><Ico name="Dice5" size={19} /></a>
        <button className="pe-ib hide-touch" onClick={fs} aria-label="Pantalla completa" title="Pantalla completa"><Ico name="Maximize" size={18} /></button>
      </header>

      <div className={'pe-body' + (res ? ' has-res' : '')}>
        <section className="pe-stage pe3d">
          <Scene3D kind="counter" duck="mascot/pato-taquillero.webp" className="pe3d-scene" frame={{ pc: [0.3, 0.52], phone: [0.5, 0.25] }} />
          <div className={'pe3d-bubble' + (loading ? ' thinking' : '')}><Bubble text={line} /></div>
        </section>

        <section className="pe-panel">
          {!res && !loading && cur && (
            <div className="pe-q" key={step}>
              <div className="pe-dots" aria-hidden="true"><span className="pe-admit">ADMIT ONE</span>{steps.map((_, i) => <i key={i} className={i < step ? 'done' : i === step ? 'on' : ''} />)}</div>
              <div className={'pe-opts n' + cur.opts.length}>
                {cur.opts.map((o) => (
                  <button key={o.k} className={'pe-opt' + (a[cur.key] === o.k ? ' on' : '')} onClick={() => choose(cur.key, o.k)}>
                    <span className="pe-oi"><Ico name={o.i} size={18} /></span>
                    <span className="pe-ot"><b>{o.t}</b>{o.s && <small>{o.s}</small>}</span>
                  </button>
                ))}
              </div>
              <form className="pe-ask" onSubmit={(e) => { e.preventDefault(); const t = e.target.q.value.trim(); if (t) dispatchEvent(new CustomEvent('pato:ask', { detail: t })); }}>
                <Ico name="MessageCircle" size={17} /><input name="q" placeholder="O escribile a Pato: «una de terror de los 80», «estilo Jim Carrey»…" autoComplete="off" /><button className="pe-btn gold sm" aria-label="Preguntarle a Pato"><Ico name="Send" size={14} /></button>
              </form>
              <div className="pe-foot">
                {step > 0 && <button className="pe-btn" onClick={() => setStep(step - 1)}><Ico name="ChevronLeft" size={16} /> Atrás</button>}
                {tm && platforms.length > 0 && <button className={'pe-btn' + (a.mine ? ' on' : '')} onClick={() => setA({ ...a, mine: !a.mine })}><Ico name={a.mine ? 'Check' : 'Tv'} size={16} /> Mis plataformas</button>}
                {step > 1 && <button className="pe-btn gold" onClick={() => run()}><Ico name="Sparkles" size={16} /> Recomiéndame ya</button>}
              </div>
            </div>
          )}

          {loading && <div className="pe-loading"><span /><span /><span /></div>}

          {res && !loading && (
            <div className="pe-res">
              <div className="pe-picks">{res.map((it, i) => <Pick key={it.id} it={it} i={i} />)}</div>
              <div className="pe-foot center">
                <button className="pe-btn gold" onClick={() => run(a)}><Ico name="Shuffle" size={16} /> Otras 3</button>
                <button className="pe-btn" onClick={restart}><Ico name="RotateCcw" size={16} /> Empezar de nuevo</button>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

function Pick({ it, i }) {
  const entry = useStore((s) => s.library[it.id]);
  return (
    <div className="pe-pick" style={{ animationDelay: `${i * 0.12}s` }}>
      <a className="pe-vhs" href={workPath(it.id)}><Poster item={it} /><span>{it.type === 'tv' ? 'SERIE' : 'VHS'}</span></a>
      <div className="pe-pb">
        <b>{it.title}</b>
        <small>{[it.year, it.type === 'tv' ? 'Serie' : 'Película', it.rating ? `${Number(it.rating).toFixed(1)}/10` : null].filter(Boolean).join(' · ')}</small>
        <p>“{it.why}”</p>
        <div className="pe-pa">
          <a className="pe-btn sm gold" href={workPath(it.id)}><Ico name="Info" size={14} /> Ficha</a>
          <button className={'pe-btn sm' + (entry?.watchlist ? ' on' : '')} onClick={() => { toggleWatchlist(it); toast(entry?.watchlist ? 'Devuelta' : 'Alquilada: está en Mis alquileres', 'Ticket'); }}><Ico name={entry?.watchlist ? 'Check' : 'Ticket'} size={14} /> {entry?.watchlist ? 'Alquilada' : 'Alquilar'}</button>
        </div>
      </div>
    </div>
  );
}

function Bubble({ text }) {
  return <div className="pe-bubble" aria-live="polite" key={text}>{text}</div>;
}

function reason(x, ans, m, er) {
  const bits = [];
  const P = { risa: 'para reírte un buen rato', adrenalina: 'con adrenalina de principio a fin', miedo: 'para pasar miedo de verdad', pensar: 'de las que te dejan pensando', emocion: 'para emocionarte', asombro: 'para quedarte con la boca abierta', tension: 'llena de tensión', nostalgia: 'con mucha nostalgia' };
  if (m) bits.push(P[m.k] || m.t.toLowerCase());
  if (er?.from) bits.push(x.year ? `es de ${x.year}` : 'de la época que pediste');
  if (ans.who === 'pareja') bits.push('ideal para ver en pareja'); else if (ans.who === 'amigos') bits.push('para una noche con amigos'); else if (ans.who === 'familia') bits.push('apta para ver en familia');
  if (x.rating >= 8) bits.push(`tiene un ${Number(x.rating).toFixed(1)}`); else if (ans.pop === 'hidden') bits.push('poca gente la conoce');
  const s = bits.slice(0, 3).join(', ');
  return s ? s.charAt(0).toUpperCase() + s.slice(1) + '.' : 'Esta me encanta, llévatela.';
}
function shuffle(a) { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; }

export async function providerIds(keys) {
  const { tmdb } = await import('../lib/tmdb.js');
  const region = getState().settings.region;
  const d = await tmdb('/watch/providers/movie', { watch_region: region }, 24 * 7);
  return d.results.filter((p) => keys.some((k) => PLATFORMS.find((x) => x.key === k)?.match.test(p.provider_name))).map((p) => p.provider_id);
}

