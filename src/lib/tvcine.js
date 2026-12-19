// Las películas de Pato TV también en Pato Cinema: búsqueda por título y «Ver» en las fichas que coinciden.
// El índice lo arma scripts/tv-a-cine.mjs (tv-pelis.json; en la PC, además, los canales que son solo de la PC).
const n = (t) => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\([^)]*\)/g, ' ').replace(/[^a-z0-9ñ]+/g, ' ').trim();
let _ix;
export function tvPelis() {
  return (_ix ||= Promise.all(['seed/tv-pelis.json', 'seed/tv/solo-pc-pelis.json'].map((u) => fetch(u).then((r) => (r.ok ? r.json() : null)).catch(() => null))).then((ls) => {
    const pelis = [], chs = {}, vistos = new Set();
    for (const x of ls) {
      if (!x) continue; Object.assign(chs, x.chs);
      for (const [id, t, y, k, min] of x.pelis) if (!vistos.has(id)) { vistos.add(id); pelis.push({ id, t, y, k, min, nt: n(t) }); }
    }
    return { pelis, chs };
  }));
}

const ytImg = (id, big) => `https://i.ytimg.com/vi/${id}/${big ? 'maxresdefault' : 'hqdefault'}.jpg`;
/** Una película de Pato TV como «obra» de Pato Cinema */
export function obraTv(p, chs) {
  const ch = chs[p.k]?.[0] || 'Pato TV';
  if (p.id.startsWith('ia:')) { const iaId = p.id.slice(3); return { id: 'ia-' + iaId, src: 'ia', iaId, type: 'movie', title: p.t, year: p.y || null, poster: `https://archive.org/download/${iaId}/__ia_thumb.jpg`, free: true, es: true, sub: `En Pato TV · ${ch}` }; }
  return { id: 'pt-' + p.id, src: 'pt', type: 'movie', title: p.t, year: p.y || null, poster: ytImg(p.id), posterBig: ytImg(p.id, true), es: true, runtime: p.min || null, sub: `En Pato TV · ${ch}`,
    watch: [{ kind: 'yt', id: p.id, ch: `Pato TV · ${ch}`, es: true }], genres: [], cast: [], directors: [],
    overview: `Película completa en español del canal «${ch}» de Pato TV.` };
}

/** Lo que coincide con lo buscado: películas sueltas y canales de películas o series */
export async function buscarEnTv(q) {
  const s = n(q); if (s.length < 2) return { pelis: [], canales: [] };
  const { pelis, chs } = await tvPelis();
  const pal = s.split(' ').filter((w) => w.length > 1);
  const da = (t) => pal.every((w) => (' ' + t + ' ').includes(' ' + w) );
  const l = pelis.filter((p) => da(p.nt)).sort((a, b) => (b.nt.startsWith(s) - a.nt.startsWith(s)) || a.nt.length - b.nt.length).slice(0, 24).map((p) => obraTv(p, chs));
  const canales = Object.entries(chs).filter(([, [name]]) => da(n(name))).slice(0, 12).map(([key, [name, tipo]]) => ({ key, name, tipo }));
  return { pelis: l, canales };
}

/** Si una obra del catálogo está en Pato TV (mismo título y año), devuelve cómo verla */
export async function tvParaObra(w) {
  if (!w || w.type === 'tv' || !w.year) return null;
  const { pelis, chs } = await tvPelis();
  const ts = new Set([w.title, w.originalTitle, w.esTitle, w.enTitle].filter(Boolean).map(n).filter((t) => t.length > 2));
  const p = pelis.find((x) => x.y && Math.abs(x.y - w.year) <= 1 && ts.has(x.nt) && !x.id.startsWith('ia:'));
  return p ? { kind: 'yt', id: p.id, ch: `Pato TV · ${chs[p.k]?.[0] || ''}`, es: true } : null;
}

/** Abrir Pato TV directo en un canal */
export function irAlCanal(key) { try { localStorage.setItem('patotv:canal', key); } catch {} location.hash = '#/tv'; }
