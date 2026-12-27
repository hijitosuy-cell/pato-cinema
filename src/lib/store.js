// Estado local persistente (localStorage) con suscripción para React.
import { useSyncExternalStore } from 'react';

const KEY = 'patocinema:v1';

function guessRegion() {
  const l = (navigator.language || 'es-ES').split('-');
  return (l[1] || 'ES').toUpperCase();
}

const DEFAULT = {
  settings: {
    tmdbKey: '',
    lang: guessRegion() === 'ES' ? 'es-ES' : 'es-MX',
    region: guessRegion(),
    platforms: [],
    quality: 'auto', // auto | high | low | 2d
    tvMode: false,
    sound: true,
    onboarded: false,
  },
  library: {},   // id -> { item, watchlist, watched: [isoDates], rating (0-10), review {text, spoiler, date}, progress {t,d,at}, rentedAt }
  sources: {},   // id -> [{ label, url, kind }]
  lists: [],     // [{ id, name, items: [id] }]
  rooms: {},     // roomKey -> visitCount
  unlocked: {},  // challengeId -> iso date
};

let state;
try {
  const raw = JSON.parse(localStorage.getItem(KEY) || 'null');
  state = raw ? { ...DEFAULT, ...raw, settings: { ...DEFAULT.settings, ...(raw.settings || {}) } } : structuredClone(DEFAULT);
} catch { state = structuredClone(DEFAULT); }

const subs = new Set();
let saveT;
function emit() {
  subs.forEach((f) => f());
  clearTimeout(saveT);
  saveT = setTimeout(() => { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { console.warn(e); } }, 150);
}

export function getState() { return state; }
export function setState(fn) { state = fn(state); emit(); }
export function subscribe(f) { subs.add(f); return () => subs.delete(f); }
export function useStore(sel = (s) => s) { return useSyncExternalStore(subscribe, () => sel(state)); }

export const settings = () => state.settings;
export function setSetting(k, v) { setState((s) => ({ ...s, settings: { ...s.settings, [k]: v } })); }

// Resumen mínimo de una obra para guardar en la biblioteca (para retos/estadísticas)
export function summarize(it) {
  if (!it) return null;
  return {
    id: it.id, type: it.type, title: it.title, year: it.year, poster: it.poster || null, ...(it.series ? { series: it.series, show: it.show, ep: it.ep, tag: it.tag } : {}),
    genres: it.genres || [], directors: (it.directors || []).map((d) => (typeof d === 'string' ? d : d.name)),
    countries: it.countries || [], lang: it.lang || null, runtime: it.runtime || null,
  };
}

function patchEntry(id, item, fn) {
  setState((s) => {
    const cur = s.library[id] || { watched: [] };
    const next = fn({ ...cur });
    if (item) next.item = { ...(cur.item || {}), ...summarize(item) };
    return { ...s, library: { ...s.library, [id]: next } };
  });
}

export function toggleWatchlist(item) {
  patchEntry(item.id, item, (e) => ({ ...e, watchlist: !e.watchlist, rentedAt: !e.watchlist ? new Date().toISOString() : e.rentedAt }));
}
/** Mi sala: obras que ponés en tu propia estantería (junto a lo que subiste a Mi videoteca) */
export function toggleMyShelf(item) {
  patchEntry(item.id, item, (e) => ({ ...e, shelf: !e.shelf, shelfAt: !e.shelf ? new Date().toISOString() : null }));
}
export function markWatched(item, on = true) {
  patchEntry(item.id, item, (e) => ({
    ...e,
    watched: on ? [...(e.watched || []), new Date().toISOString()] : [],
    watchlist: on ? false : e.watchlist,
  }));
}
export function rate(item, rating) { patchEntry(item.id, item, (e) => ({ ...e, rating })); }
export function saveReview(item, review) {
  patchEntry(item.id, item, (e) => ({ ...e, review: review ? { ...review, date: new Date().toISOString() } : null }));
}
export function saveProgress(item, t, d, extra = {}) {
  if (!item || !d || !isFinite(d)) return;
  patchEntry(item.id, item, (e) => ({ ...e, progress: { t, d, at: new Date().toISOString(), ...extra } }));
}
export function clearProgress(id) { patchEntry(id, null, (e) => ({ ...e, progress: null })); }

export function addSource(id, src) {
  setState((s) => ({ ...s, sources: { ...s.sources, [id]: [...(s.sources[id] || []).filter((x) => x.url !== src.url), src] } }));
}
export function removeSource(id, url) {
  setState((s) => ({ ...s, sources: { ...s.sources, [id]: (s.sources[id] || []).filter((x) => x.url !== url) } }));
}

export function visitRoom(key) { setState((s) => ({ ...s, rooms: { ...s.rooms, [key]: (s.rooms[key] || 0) + 1 } })); }

export function createList(name) {
  const id = 'l' + Date.now().toString(36);
  setState((s) => ({ ...s, lists: [...s.lists, { id, name, items: [] }] }));
  return id;
}
export function toggleInList(listId, item) {
  patchEntry(item.id, item, (e) => e);
  setState((s) => ({ ...s, lists: s.lists.map((l) => l.id !== listId ? l : { ...l, items: l.items.includes(item.id) ? l.items.filter((x) => x !== item.id) : [...l.items, item.id] }) }));
}
export function deleteList(listId) { setState((s) => ({ ...s, lists: s.lists.filter((l) => l.id !== listId) })); }

export function unlock(ids) {
  const fresh = ids.filter((i) => !state.unlocked[i]);
  if (!fresh.length) return [];
  const now = new Date().toISOString();
  setState((s) => ({ ...s, unlocked: { ...s.unlocked, ...Object.fromEntries(fresh.map((i) => [i, now])) } }));
  return fresh;
}

export function exportData() { return JSON.stringify(state, null, 2); }
export function importData(json) {
  const d = JSON.parse(json);
  setState(() => ({ ...DEFAULT, ...d, settings: { ...DEFAULT.settings, ...(d.settings || {}) } }));
}
