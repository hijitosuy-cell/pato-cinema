// Índice de lo que Pluto TV tiene a pedido (películas y series, gratis y legal) para que la ficha
// abra directo la película en Pluto TV. Escribe public/seed/pluto-vod.json: { "titulo normalizado": [tipo, slug, año] }
// Uso: node scripts/pluto-vod.mjs
import fs from 'node:fs'; import crypto from 'node:crypto';
const q = new URLSearchParams({ appName: 'web', appVersion: '9.0.0', deviceVersion: '120.0.0', deviceModel: 'web', deviceMake: 'chrome', deviceType: 'web', clientID: crypto.randomUUID(), clientModelNumber: '1.0.0', serverSideAds: 'false' });
const boot = await (await fetch('https://boot.pluto.tv/v4/start?' + q)).json();
const H = { Authorization: 'Bearer ' + boot.sessionToken };
const base = boot.servers.vod || 'https://service-vod.clusters.pluto.tv';
const j = await (await fetch(base + '/v4/vod/categories?includeItems=true&offset=1000&page=1', { headers: H })).json();
export const norm = (t) => String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\(.*?\)/g, '').replace(/[^a-z0-9ñ]+/g, ' ').trim();
const out = {};
for (const c of j.categories || j.data || []) for (const it of c.items || []) {
  if (!it.slug || !it.name) continue; const tipo = it.type === 'series' ? 'series' : 'movies';
  const y = +(it.slug.match(/-((?:19|20)\d\d)-1-1/) || [])[1] || null;
  // por el título en español y por el original (que viene en el slug)
  const orig = norm(it.slug.replace(/-((?:19|20)\d\d)-1-1.*$/, '').replace(/-ptv\d*$/, '').replace(/-/g, ' '));
  const orig2 = orig.replace(/ (es|las|lat|latam|esp|mx|ar|en)$/, '');
  for (const k of [norm(it.name), orig, orig2]) if (k && !out[k]) out[k] = [tipo, it.slug, y];
}
fs.writeFileSync('public/seed/pluto-vod.json', JSON.stringify(out));
console.log('Pluto TV a pedido:', Object.keys(out).length, 'títulos', Object.values(out).filter((x) => x[0] === 'series').length, 'series');
