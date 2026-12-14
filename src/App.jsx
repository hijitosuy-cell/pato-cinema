import React, { Suspense, lazy, useEffect, useState } from 'react';
import { useRoute } from './lib/router.js';
import AvisosTele from './components/AvisosTele.jsx';
import { Toasts, toast, Loader } from './components/ui.jsx';
import { Ico } from './components/icons.jsx';
import { getState, subscribe, unlock } from './lib/store.js';
import { evaluate } from './lib/challenges.js';
import Home from './pages/Home.jsx';
import InstallBar from './components/InstallBar.jsx';
import PatoAssistant from './components/PatoAssistant.jsx';

const Rooms = lazy(() => import('./pages/Rooms.jsx'));
const Store = lazy(() => import('./pages/Store.jsx'));
const Work = lazy(() => import('./pages/Work.jsx'));
const Person = lazy(() => import('./pages/Person.jsx'));
const Player = lazy(() => import('./pages/Player.jsx'));
const Search = lazy(() => import('./pages/Search.jsx'));
const Club = lazy(() => import('./pages/Club.jsx'));
const Settings = lazy(() => import('./pages/Settings.jsx'));
const Recommender = lazy(() => import('./pages/Recommender.jsx'));
const Roulette = lazy(() => import('./pages/Roulette.jsx'));
const Free = lazy(() => import('./pages/Free.jsx'));
const Tv = lazy(() => import('./pages/Tv.jsx'));
const Mando = lazy(() => import('./pages/Mando.jsx'));
const Clips = lazy(() => import('./pages/Clips.jsx'));
const Dvd = lazy(() => import('./pages/Dvd.jsx'));

const NAV = [
  ['#/tv', 'Pato TV', 'Tv', (p) => p[0] === 'tv'],
  ['#/', 'Videoclub', 'Store', (p) => !p[0] || p[0] === 'sala'],
  ['#/buscar', 'Buscar', 'Search', (p) => p[0] === 'buscar' || p[0] === 'explorar' || p[0] === 'salas' || p[0] === 'libre'],
  ['#/pato', 'Pato elige', 'Sparkles', (p) => p[0] === 'pato' || p[0] === 'ruleta'],
  ['#/club', 'Mi Casa', 'Home', (p) => p[0] === 'club'],
  ['#/ajustes', 'Ajustes', 'Settings', (p) => p[0] === 'ajustes'],
];

class Boundary extends React.Component {
  constructor(p) { super(p); this.state = { err: null }; }
  static getDerivedStateFromError(err) { return { err }; }
  componentDidUpdate(prev) { if (prev.k !== this.props.k && this.state.err) this.setState({ err: null }); }
  render() {
    if (!this.state.err) return this.props.children;
    return <div className="empty" style={{ minHeight: '70vh', display: 'grid', placeContent: 'center' }}><Ico name="AlertTriangle" size={44} /><h2 className="h2">Se enganchó la cinta</h2><p className="muted">{String(this.state.err.message || this.state.err)}</p><div className="row" style={{ justifyContent: 'center' }}><button className="btn primary" onClick={() => location.reload()}>Recargar</button><a className="btn" href="#/">Inicio</a></div></div>;
  }
}

export default function App() {
  const { parts, query } = useRoute();
  const page = parts[0] || '';

  useEffect(() => { window.scrollTo(0, 0); }, [parts.join('/')]);

  // Retos: comprobar al cambiar el estado
  useEffect(() => {
    let t;
    const check = () => { clearTimeout(t); t = setTimeout(() => {
      const done = evaluate(getState()).filter((c) => c.done).map((c) => c.id);
      const fresh = unlock(done);
      fresh.forEach((id) => { const c = evaluate(getState()).find((x) => x.id === id); toast(`¡Reto completado: ${c.name}!`, 'Trophy', 4500); });
    }, 600); };
    check(); return subscribe(check);
  }, []);

  const [online, setOnline] = useState(navigator.onLine);
  useEffect(() => { const on = () => setOnline(true), off = () => setOnline(false); addEventListener('online', on); addEventListener('offline', off); return () => { removeEventListener('online', on); removeEventListener('offline', off); }; }, []);

  const immersive = page === '' || page === 'sala' || page === 'ver' || page === 'tv' || page === 'mando' || page === 'clips' || page === 'dvd';
  // la barra de secciones también se ve en el vestíbulo (inicio) y en Pato TV
  const showNav = !immersive || page === '' || page === 'tv';
  let view;
  switch (page) {
    case '': view = <Store mode="lobby" />; break;
    case 'explorar': view = <Search q="" key="bx" />; break;
    case 'salas': view = <Rooms cat={parts[1]} />; break;
    case 'sala': view = parts.length <= 2 ? <Store mode="category" cat={parts[1]} key={'c' + parts[1]} /> : <Store mode="single" kind={parts[1]} roomKey={parts.slice(2).join('/')} key={parts.join('/')} />; break;
    case 'obra': view = <Work id={parts[1]} />; break;
    case 'persona': view = <Person id={parts[1]} />; break;
    case 'ver': view = <Player id={parts[1]} query={query} />; break;
    case 'clips': view = <Clips />; break;
    case 'dvd': view = <Dvd id={decodeURIComponent(parts[1] || '')} />; break;
    case 'buscar': view = <Search q={query.q || ''} k={query.k} v={query.v} key={'b' + (query.k || '') + (query.v || '')} />; break;
    case 'club': view = <Club tab={parts[1]} />; break;
    case 'ajustes': view = <Settings />; break;
    case 'pato': view = <Recommender />; break;
    case 'ruleta': view = <Roulette />; break;
    case 'libre': view = <Free />; break;
    case 'tv': view = <Tv />; break;
    case 'mando': view = <Mando id={parts[1]} />; break;
    default: view = <Home />;
  }

  return (
    <div className={'app' + (immersive && showNav ? ' nav-over' : '')}>
      <div className="aurora"><i /><i /><i /></div>
      <div className="grain" />
      {showNav && (
        <>
          <nav className="rail glass">
            <a href="#/tv"><img className="logo" src="icons/icon-192.png" alt="Pato Cinema" /></a>
            {NAV.map(([href, label, ic, on]) => <a key={href} href={href} className={'navbtn' + (on(parts) ? ' on' : '')}><Ico name={ic} size={23} />{label}</a>)}
          </nav>
          <nav className="tabbar glass strong">
            {NAV.filter((n) => n[0] !== '#/ajustes').map(([href, label, ic, on]) => <a key={href} href={href} className={'navbtn' + (on(parts) ? ' on' : '')}><Ico name={ic} size={22} />{label}</a>)}
          </nav>
        </>
      )}
      {showNav && !immersive && <InstallBar />}
      {page !== 'ver' && page !== 'tv' && page !== 'sala' && page !== 'clips' && page !== 'dvd' && <PatoAssistant />}
      <Suspense fallback={<div style={{ display: 'grid', placeItems: 'center', minHeight: '70vh' }}><Loader /></div>}>
        <Boundary k={parts.join('/')}>{immersive ? view : <main className="main">{view}</main>}</Boundary>
      </Suspense>
      {!online && page !== 'ver' && <div className="offline-pill" role="status"><Ico name="WifiOff" size={15} /> Sin internet · <a href="#/club/descargas">tus cintas en casa</a></div>}
      <Toasts /><AvisosTele />
    </div>
  );
}
