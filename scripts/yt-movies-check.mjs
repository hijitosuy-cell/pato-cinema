// Revisa las películas enlazadas a YouTube (public/seed/youtube.json): quedan solo las que se ven GRATIS
// y completas dentro de la app (nada de la tienda paga «YouTube Movies», alquiler o compra).
import fs from 'node:fs';
const F = 'public/seed/youtube.json';
const UA = { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/126 Safari/537.36', 'Accept-Language': 'es-ES,es;q=0.9' };
async function ok(id) {
  const w = await fetch(`https://www.youtube.com/watch?v=${id}&hl=es`, { headers: UA }).then((r) => r.text()).catch(() => '');
  const m = w.match(/var ytInitialPlayerResponse = (\{.*?\});(?:var|<\/script>)/s); if (!m) return 'sin datos';
  let p; try { p = JSON.parse(m[1]); } catch { return 'sin datos'; }
  const st = p.playabilityStatus || {};
  if (st.status !== 'OK') return st.status + ' ' + (st.reason || '');
  if (!st.playableInEmbed) return 'no se deja insertar';
  if (/ypcTrailerRenderer|paygated|PURCHASE|ypcOffer|offerId/i.test(JSON.stringify(st))) return 'pago';
  if (!p.streamingData) return 'sin video';
  return null;
}
const raw = JSON.parse(fs.readFileSync(F, 'utf8'));
const list = Array.isArray(raw) ? raw : null; if (!list) throw new Error('formato');
const out = [];
for (const x of list) {
  const keep = [];
  for (const y of x.yt || []) { const e = /youtube movies/i.test(y.ch) ? 'tienda paga YouTube Movies' : await ok(y.id); if (e) console.log('✗', x.title, '·', y.ch, '·', e); else keep.push(y); }
  if (keep.length) out.push({ ...x, yt: keep });
}
fs.writeFileSync(F, JSON.stringify(out));
console.log('quedan', out.length, 'de', list.length);
