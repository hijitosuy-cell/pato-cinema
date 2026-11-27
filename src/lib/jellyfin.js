// Jellyfin: reproduce las películas y series completas de tu propio servidor (opcional).
import { getState } from './store.js';

export const jfConfigured = () => { const j = getState().settings.jellyfin; return !!(j?.url && j?.key); };
const cfg = () => { const j = getState().settings.jellyfin || {}; return { url: (j.url || '').replace(/\/+$/, ''), key: j.key || '' }; };
async function jf(path, params = {}) {
  const { url, key } = cfg();
  const q = new URLSearchParams({ api_key: key, ...params });
  const r = await fetch(`${url}${path}?${q}`);
  if (!r.ok) throw new Error('Jellyfin ' + r.status);
  return r.json();
}

export async function jfTest(url, key) {
  const r = await fetch(`${url.replace(/\/+$/, '')}/System/Info?api_key=${encodeURIComponent(key)}`);
  if (!r.ok) throw new Error('No se pudo conectar (' + r.status + ')');
  return (await r.json()).ServerName;
}

const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();

/** Busca la obra en tu biblioteca por título/año o por IDs de IMDb/TMDB */
export async function jfFind(work) {
  if (!jfConfigured()) return null;
  const type = work.type === 'tv' ? 'Series' : 'Movie';
  const titles = [...new Set([work.title, work.originalTitle].filter(Boolean))];
  for (const t of titles) {
    const d = await jf('/Items', { searchTerm: t, IncludeItemTypes: type, Recursive: 'true', Fields: 'ProviderIds,ProductionYear', Limit: '20' }).catch(() => null);
    const items = d?.Items || [];
    const byId = items.find((x) => (work.imdbId && x.ProviderIds?.Imdb === work.imdbId) || (work.tmdbId && String(x.ProviderIds?.Tmdb) === String(work.tmdbId)));
    const byTitle = items.find((x) => norm(x.Name) === norm(t) && (!work.year || !x.ProductionYear || Math.abs(x.ProductionYear - work.year) <= 1));
    const hit = byId || byTitle;
    if (hit) return hit;
  }
  return null;
}

/** Fuente reproducible (HLS) de una película o de un capítulo concreto */
export async function jfSource(work, ep) {
  const item = await jfFind(work); if (!item) return null;
  let id = item.Id, label = 'Tu Jellyfin';
  if (work.type === 'tv') {
    if (!ep) return null;
    const eps = await jf(`/Shows/${item.Id}/Episodes`, { season: String(ep.s), Fields: 'MediaSources' });
    const e = (eps.Items || []).find((x) => x.IndexNumber === ep.e); if (!e) return null;
    id = e.Id; label = `Tu Jellyfin · T${ep.s}E${ep.e}`;
  }
  const { url, key } = cfg();
  return {
    url: `${url}/Videos/${id}/master.m3u8?api_key=${key}&MediaSourceId=${id}&VideoCodec=h264&AudioCodec=aac&TranscodingMaxAudioChannels=2&SegmentContainer=ts&RequireAvc=false`,
    // MP4 de un solo archivo para «llevar a casa» (Jellyfin lo convierte a H.264/AAC si hace falta)
    dl: `${url}/Videos/${id}/stream.mp4?api_key=${key}&MediaSourceId=${id}&VideoCodec=h264&AudioCodec=aac&AudioChannels=2&MaxWidth=1280&VideoBitrate=3000000&AudioBitrate=160000`,
    label, kind: 'jellyfin',
  };
}
