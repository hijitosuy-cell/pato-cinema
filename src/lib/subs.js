// Subtítulos: descarga (con el paso del servidor local cuando hace falta), idioma y traducción al español
// con el traductor que trae Chrome en el propio equipo (no se envía nada a nadie).
import { srtToVtt } from './offline.js';

const LOCAL = typeof location !== 'undefined' && /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname) && location.port !== '5173';

export function subLang(name) {
  const n = name.toLowerCase();
  if (/(^|[._\-\s(])(es|spa|esp|spanish|espa[nñ]ol|castellano|latino)([._\-\s)]|$)/.test(n)) return 'es';
  if (/(^|[._\-\s(])(en|eng|english|ingl[eé]s)([._\-\s)]|$)/.test(n)) return 'en';
  if (/(^|[._\-\s(])(fr|fre|fra|french)([._\-\s)]|$)/.test(n)) return 'fr';
  if (/(^|[._\-\s(])(it|ita|italian)([._\-\s)]|$)/.test(n)) return 'it';
  if (/(^|[._\-\s(])(de|ger|deu|german)([._\-\s)]|$)/.test(n)) return 'de';
  if (/(^|[._\-\s(])(pt|por|portuguese)([._\-\s)]|$)/.test(n)) return 'pt';
  return 'en'; // casi todo el archivo libre está en inglés
}
export const isAsr = (name) => /\.asr\./i.test(name);
export const LANG_NAME = { es: 'Español', en: 'Inglés', fr: 'Francés', it: 'Italiano', de: 'Alemán', pt: 'Portugués' };

export async function fetchSub(url) {
  const tries = LOCAL ? [`sub?u=${encodeURIComponent(url)}`, url] : [url];
  for (const u of tries) {
    try { const r = await fetch(u); if (!r.ok) continue; const t = await r.text(); if (t.trim().startsWith('<')) continue; return t; } catch {}
  }
  return null;
}

// Algunos .srt traen milisegundos de 2 cifras (00:02:19,39): se completan para que el vídeo los entienda
const fixMs = (t) => t.replace(/(\d{1,2}:\d{2}:\d{2})[,.](\d{1,2})(?=\s|$)/gm, (_, a, ms) => `${a},${ms.padEnd(3, '0')}`);
export const toVtt = (name, txt) => (/\.srt$/i.test(name) ? srtToVtt(fixMs(txt)) : txt);
export const vttUrl = (vtt) => URL.createObjectURL(new Blob([vtt], { type: 'text/vtt' }));

// ——— Traducción automática (Chrome 138+: Translator API) ———
export async function canTranslate(from) {
  try {
    if (!('Translator' in self)) return navigator.onLine === false ? 'no' : 'web'; // sin traductor del navegador: el de Google por internet
    const a = await Promise.race([self.Translator.availability({ sourceLanguage: from, targetLanguage: 'es' }), new Promise((r) => setTimeout(() => r('downloadable'), 4000))]);
    return a === 'unavailable' ? 'no' : a; // 'available' | 'downloadable' | 'downloading'
  } catch { return 'no'; }
}

// Traduce un VTT completo manteniendo los tiempos. onProgress(0..1)
export async function translateVtt(vtt, from, onProgress) {
  if (!('Translator' in self)) return translateVttWeb(vtt, from, onProgress);
  const tr = await self.Translator.create({ sourceLanguage: from, targetLanguage: 'es' });
  const blocks = vtt.replace(/\r/g, '').split(/\n\n+/);
  const out = [];
  let done = 0; const cues = blocks.filter((b) => b.includes('-->')).length || 1;
  for (const b of blocks) {
    const lines = b.split('\n'); const ti = lines.findIndex((l) => l.includes('-->'));
    if (ti < 0) { out.push(b); continue; }
    const text = lines.slice(ti + 1).join('\n').trim();
    let es = text;
    if (text) { try { es = await tr.translate(text.replace(/<[^>]+>/g, '')); } catch {} }
    out.push([...lines.slice(0, ti + 1), es].join('\n'));
    done++; if (onProgress && done % 20 === 0) onProgress(done / cues);
  }
  try { tr.destroy?.(); } catch {}
  return out.join('\n\n');
}

// Enviar el vídeo a la tele: Chromecast / Smart TV (Remote Playback API) o AirPlay en iPhone/Mac
export async function castVideo(v, toast) {
  if (!v) return;
  try {
    if (v.webkitShowPlaybackTargetPicker) { v.webkitShowPlaybackTargetPicker(); return; }
    if (v.remote?.prompt) { v.disableRemotePlayback = false; await v.remote.prompt(); return; }
  } catch (e) {
    if (e?.name === 'NotFoundError') { toast?.('No se encontró ninguna tele en tu Wi-Fi. Enciende el Chromecast o la Smart TV y prueba de nuevo.', 'Tv'); return; }
    if (e?.name === 'AbortError') return;
  }
  toast?.('En el PC: menú ⋮ de Chrome → «Enviar…» (Transmitir) y elige tu tele.', 'Tv');
}

// Subtítulos en español ya traducidos (scripts/seed-subs.py): funcionan en cualquier dispositivo
export async function seedSpanish(iaId) {
  if (!iaId) return null;
  try {
    const r = await fetch(`seed/subs/${encodeURIComponent(iaId)}.vtt`); if (!r.ok) return null;
    const t = await r.text(); if (!t.startsWith('WEBVTT')) return null;
    const approx = /aproximados/.test(t.slice(0, 200));
    return { url: vttUrl(t), label: approx ? 'Español (aprox.)' : 'Español', lang: 'es' };
  } catch { return null; }
}
export const iaIdFromUrl = (u) => (String(u || '').match(/archive\.org\/download\/([^/]+)\//) || [])[1] || null;

// Traduce un texto corto al español en el propio navegador (Chrome); si no se puede, lo deja igual
// Traducción al español: primero el traductor del propio navegador (Chrome, sin enviar nada);
// si no hay (iPhone, Samsung, Firefox…), el servicio público de Google Translate. Se guarda para no repetir.
const TR_KEY = 'pc:tr:';
function trCacheGet(t) { try { return localStorage.getItem(TR_KEY + hashTxt(t)); } catch { return null; } }
function trCacheSet(t, v) { try { localStorage.setItem(TR_KEY + hashTxt(t), v); } catch { /* lleno */ } }
function hashTxt(s) { let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return (h >>> 0).toString(36) + s.length; }
async function gtx(text, from) {
  // en trozos de ~1500 letras, cortando en puntos
  const parts = []; let cur = '';
  for (const s of String(text).split(/(?<=[.!?…])\s+/)) { if ((cur + ' ' + s).length > 1500 && cur) { parts.push(cur); cur = s; } else cur = cur ? cur + ' ' + s : s; }
  if (cur) parts.push(cur);
  const out = [];
  for (const p of parts) {
    let t = null;
    try { // servicio de Google que acepta pedidos desde el navegador
      const r = await fetch(`https://clients5.google.com/translate_a/t?client=dict-chrome-ex&sl=${from || 'auto'}&tl=es&q=${encodeURIComponent(p)}`);
      if (r.ok) { const d = await r.json(); const v = Array.isArray(d?.[0]) ? d[0][0] : d?.[0]; if (typeof v === 'string') t = v; }
    } catch { /* se prueba el siguiente */ }
    if (!t) { // respaldo: MyMemory
      try { const r = await fetch(`https://api.mymemory.translated.net/get?langpair=${from && from !== 'auto' ? from : 'en'}|es&q=${encodeURIComponent(p.slice(0, 480))}`); const d = await r.json(); t = d?.responseData?.translatedText || null; } catch { /* nada */ }
    }
    if (!t) return null;
    out.push(t);
  }
  return out.join(' ');
}
export async function toSpanish(text, from = 'en') {
  if (!text) return null;
  const hit = trCacheGet(text); if (hit) return hit;
  let out = null;
  if ((await canTranslate(from)) === 'available') { try { const t = await self.Translator.create({ sourceLanguage: from, targetLanguage: 'es' }); out = await t.translate(text); t.destroy?.(); } catch { out = null; } }
  if (!out) out = await gtx(text, from === 'en' ? 'auto' : from).catch(() => null);
  if (out) trCacheSet(text, out);
  return out;
}

// Un subtítulo como en el cine: como mucho dos líneas, cortadas por el medio
export function twoLines(text) {
  const t = String(text || '').replace(/\s+/g, ' ').trim();
  if (t.length <= 32) return [t];
  const mid = t.length / 2; let cut = -1;
  for (let d = 0; d < mid; d++) { if (t[Math.floor(mid + d)] === ' ') { cut = Math.floor(mid + d); break; } if (t[Math.floor(mid - d)] === ' ') { cut = Math.floor(mid - d); break; } }
  return cut > 0 ? [t.slice(0, cut), t.slice(cut + 1)] : [t];
}

// Sin traductor en el navegador (iPhone, Samsung, Firefox…): se traducen las líneas por tandas con Google,
// una línea por subtítulo para que no se mezclen los tiempos.
async function translateVttWeb(vtt, from, onProgress) {
  const blocks = vtt.replace(/\r/g, '').split(/\n\n+/);
  const cues = blocks.map((b) => { const l = b.split('\n'); const ti = l.findIndex((x) => x.includes('-->')); return ti < 0 ? null : { head: l.slice(0, ti + 1), text: l.slice(ti + 1).join(' ').replace(/<[^>]+>/g, '').trim() }; });
  const todo = cues.filter((c) => c && c.text);
  let i = 0;
  while (i < todo.length) {
    let len = 0; const part = [];
    while (i < todo.length && len + todo[i].text.length < 1400) { part.push(todo[i]); len += todo[i].text.length + 1; i++; }
    if (!part.length) part.push(todo[i++]);
    let out = null;
    try {
      const r = await fetch(`https://clients5.google.com/translate_a/t?client=dict-chrome-ex&sl=${from || 'auto'}&tl=es&q=${encodeURIComponent(part.map((c) => c.text).join('\n'))}`);
      if (r.ok) { const d = await r.json(); const v = Array.isArray(d?.[0]) ? d[0][0] : d?.[0]; if (typeof v === 'string') out = v.split('\n'); }
    } catch { /* se deja en el idioma original */ }
    if (out && out.length === part.length) part.forEach((c, k) => { c.text = out[k].trim() || c.text; });
    else if (out) { for (const c of part) c.text = (await toSpanish(c.text, from)) || c.text; }
    onProgress?.(i / todo.length);
  }
  return blocks.map((b, k) => (cues[k] ? [...cues[k].head, cues[k].text].join('\n') : b)).join('\n\n');
}
