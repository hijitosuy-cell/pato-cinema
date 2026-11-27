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
    if (!('Translator' in self)) return 'no';
    const a = await Promise.race([self.Translator.availability({ sourceLanguage: from, targetLanguage: 'es' }), new Promise((r) => setTimeout(() => r('downloadable'), 4000))]);
    return a === 'unavailable' ? 'no' : a; // 'available' | 'downloadable' | 'downloading'
  } catch { return 'no'; }
}

// Traduce un VTT completo manteniendo los tiempos. onProgress(0..1)
export async function translateVtt(vtt, from, onProgress) {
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
export async function toSpanish(text, from = 'en') {
  if (!text || (await canTranslate(from)) !== 'available') return null;
  try { const t = await self.Translator.create({ sourceLanguage: from, targetLanguage: 'es' }); const out = await t.translate(text); t.destroy?.(); return out; } catch { return null; }
}

// Un subtítulo como en el cine: como mucho dos líneas, cortadas por el medio
export function twoLines(text) {
  const t = String(text || '').replace(/\s+/g, ' ').trim();
  if (t.length <= 32) return [t];
  const mid = t.length / 2; let cut = -1;
  for (let d = 0; d < mid; d++) { if (t[Math.floor(mid + d)] === ' ') { cut = Math.floor(mid + d); break; } if (t[Math.floor(mid - d)] === ' ') { cut = Math.floor(mid - d); break; } }
  return cut > 0 ? [t.slice(0, cut), t.slice(cut + 1)] : [t];
}
