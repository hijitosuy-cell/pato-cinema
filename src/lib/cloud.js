// Sincronización opcional con tu cuenta de Google: guarda tus alquileres, notas, listas y progreso
// en la carpeta privada de la app en tu Google Drive (appDataFolder, que solo ve esta app).
// Así no pierdes nada al abrir Pato Cinema en otro dispositivo. Sin servidor propio.
import { getState, setState, subscribe } from './store.js';

const SCOPE = 'https://www.googleapis.com/auth/drive.appdata openid email profile';
const FILE = 'pato-cinema.json';
const LS = 'patocinema:cloud';
export const clientId = () => import.meta.env.VITE_GOOGLE_CLIENT_ID || getState().settings.googleClientId || '';

let token = null, tokenExp = 0, tokenClient = null, fileId = null, pushT = null, applying = false;
const listeners = new Set();
let status = (() => { try { return JSON.parse(localStorage.getItem(LS) || 'null') || { user: null, last: null }; } catch { return { user: null, last: null }; } })();
status.busy = false; status.error = null;
const save = () => { try { localStorage.setItem(LS, JSON.stringify({ user: status.user, last: status.last })); } catch {} };
const emit = () => listeners.forEach((f) => f({ ...status }));
export const cloudStatus = () => ({ ...status });
export function onCloud(f) { listeners.add(f); return () => listeners.delete(f); }
const set = (o) => { status = { ...status, ...o }; save(); emit(); };

function loadGis() {
  if (window.google?.accounts?.oauth2) return Promise.resolve();
  return new Promise((res, rej) => { const s = document.createElement('script'); s.src = 'https://accounts.google.com/gsi/client'; s.async = true; s.onload = res; s.onerror = () => rej(new Error('No se pudo cargar el inicio de sesión de Google')); document.head.appendChild(s); });
}
async function getToken(interactive) {
  if (token && Date.now() < tokenExp - 60e3) return token;
  if (!clientId()) throw new Error('Falta configurar el inicio de sesión con Google');
  await loadGis();
  return new Promise((resolve, reject) => {
    tokenClient = window.google.accounts.oauth2.initTokenClient({
      client_id: clientId(), scope: SCOPE, prompt: interactive ? 'select_account' : '',
      hint: status.user?.email,
      callback: (r) => { if (r.error) return reject(new Error(r.error_description || r.error)); token = r.access_token; tokenExp = Date.now() + (r.expires_in || 3600) * 1000; resolve(token); },
      error_callback: (e) => reject(new Error(e?.message || 'Inicio de sesión cancelado')),
    });
    tokenClient.requestAccessToken();
  });
}
async function api(url, opts = {}, interactive = false) {
  const t = await getToken(interactive);
  const r = await fetch(url, { ...opts, headers: { Authorization: `Bearer ${t}`, ...(opts.headers || {}) } });
  if (r.status === 401) { token = null; return api(url, opts, interactive); }
  if (!r.ok) throw new Error('Google Drive ' + r.status);
  return r;
}
async function findFile() {
  if (fileId) return fileId;
  const r = await api(`https://www.googleapis.com/drive/v3/files?spaces=appDataFolder&q=${encodeURIComponent(`name='${FILE}'`)}&fields=files(id,modifiedTime)`);
  fileId = (await r.json()).files?.[0]?.id || null;
  return fileId;
}
async function download() {
  const id = await findFile(); if (!id) return null;
  return (await api(`https://www.googleapis.com/drive/v3/files/${id}?alt=media`)).json();
}
async function upload(data) {
  const body = JSON.stringify(data);
  const id = await findFile();
  if (id) { await api(`https://www.googleapis.com/upload/drive/v3/files/${id}?uploadType=media`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body }); return; }
  const meta = { name: FILE, parents: ['appDataFolder'] };
  const bd = 'pato' + Math.random().toString(36).slice(2);
  const multipart = `--${bd}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(meta)}\r\n--${bd}\r\nContent-Type: application/json\r\n\r\n${body}\r\n--${bd}--`;
  const r = await api('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id', { method: 'POST', headers: { 'Content-Type': `multipart/related; boundary=${bd}` }, body: multipart });
  fileId = (await r.json()).id;
}

// Lo que viaja a la nube: todo menos claves y ajustes propios de este aparato
const portable = (s) => ({ library: s.library, lists: s.lists, rooms: s.rooms, unlocked: s.unlocked, sources: s.sources, settings: { platforms: s.settings.platforms, region: s.settings.region }, savedAt: new Date().toISOString() });
const newer = (a, b) => ((a || '') > (b || '') ? a : b);
function stamp(e) { return newer(newer(e?.progress?.at, e?.rentedAt), newer(e?.review?.date, (e?.watched || []).slice(-1)[0])) || ''; }
/** Une lo de la nube con lo de este dispositivo sin perder nada */
function merge(local, remote) {
  const library = { ...remote.library };
  for (const [id, e] of Object.entries(local.library || {})) {
    const r = library[id];
    if (!r) { library[id] = e; continue; }
    const base = stamp(e) >= stamp(r) ? { ...r, ...e } : { ...e, ...r };
    base.watched = [...new Set([...(r.watched || []), ...(e.watched || [])])].sort();
    library[id] = base;
  }
  const lists = [...(remote.lists || [])];
  for (const l of local.lists || []) { const i = lists.findIndex((x) => x.id === l.id); if (i < 0) lists.push(l); else lists[i] = { ...lists[i], items: [...new Set([...lists[i].items, ...l.items])] }; }
  const sources = { ...(remote.sources || {}) }; for (const [k, v] of Object.entries(local.sources || {})) sources[k] = [...(sources[k] || []), ...v.filter((x) => !(sources[k] || []).some((y) => y.url === x.url))];
  return {
    ...local, library, lists, sources,
    rooms: { ...(remote.rooms || {}), ...(local.rooms || {}) }, unlocked: { ...(remote.unlocked || {}), ...(local.unlocked || {}) },
    settings: { ...local.settings, platforms: [...new Set([...(remote.settings?.platforms || []), ...(local.settings.platforms || [])])] },
  };
}

export async function syncNow(interactive = false) {
  set({ busy: true, error: null });
  try {
    const remote = await download().catch((e) => { if (/404/.test(e.message)) return null; throw e; });
    if (remote) { applying = true; setState((s) => merge(s, remote)); applying = false; }
    await upload(portable(getState()));
    set({ busy: false, last: new Date().toISOString() });
  } catch (e) { applying = false; set({ busy: false, error: e.message }); if (interactive) throw e; }
}

export async function signIn() {
  set({ busy: true, error: null });
  try {
    await getToken(true);
    const u = await (await api('https://www.googleapis.com/oauth2/v3/userinfo')).json();
    set({ user: { name: u.name, email: u.email, picture: u.picture } });
    await syncNow(true);
  } catch (e) { set({ busy: false, error: e.message }); throw e; }
}
export function signOut() {
  if (token && window.google?.accounts?.oauth2) window.google.accounts.oauth2.revoke(token, () => {});
  token = null; fileId = null; set({ user: null, last: null, error: null });
}

/** Al abrir la app: si ya entraste antes, trae lo de la nube y sube los cambios solos */
export function startCloud() {
  if (!clientId() || !status.user) return;
  setTimeout(() => syncNow(false), 2500);
  subscribe(() => { if (applying || !status.user) return; clearTimeout(pushT); pushT = setTimeout(() => { if (token) upload(portable(getState())).then(() => set({ last: new Date().toISOString() })).catch(() => {}); }, 15000); });
  addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden' && token && status.user) upload(portable(getState())).catch(() => {}); });
}
