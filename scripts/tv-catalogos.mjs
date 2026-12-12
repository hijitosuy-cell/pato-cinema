// Baja el catálogo público (lista de videos largos + emisiones ya hechas + búsquedas) de cada fuente. Se puede retomar.
import fs from 'node:fs';
import { DEF, FIESTAS, DEEP } from './tv-canales-def.mjs';
const UA = { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/126 Safari/537.36', 'Accept-Language': 'es-ES,es;q=0.9' };
const D = 'scripts/canales', IDX = D + '/cat/index.json', ix = fs.existsSync(IDX) ? JSON.parse(fs.readFileSync(IDX, 'utf8')) : { src: {}, au: {} };
const save = () => fs.writeFileSync(IDX, JSON.stringify(ix)); const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const secs = (t) => t.split(':').reduce((a, x) => a * 60 + +x, 0), nrm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g, '');
class Stop extends Error {}
async function page(u) { await sleep(4200); const r = await fetch(u, { headers: UA, signal: AbortSignal.timeout(25000) }).catch(() => null); if (r && (r.status === 429 || /google\.com\/sorry/.test(r.url))) throw new Stop('YouTube pidió frenar'); return r?.ok ? r.text().catch(() => '') : ''; }
const data = (h) => { const m = h.match(/var ytInitialData = (\{.*?\});<\/script>/s); try { return m ? JSON.parse(m[1]) : {}; } catch { return {}; } };
function videos(h) { const out = [], seen = new Set(); const add = (id, t, len, js) => { if (id && len && !seen.has(id) && !/solo para miembros|members only|"miembros"/i.test(js)) { seen.add(id); out.push([id, t, secs(len)]); } };
  JSON.stringify(data(h), (k, v) => { if ((k === 'videoRenderer' || k === 'gridVideoRenderer' || k === 'playlistVideoRenderer') && v?.videoId) add(v.videoId, v.title?.runs?.map((r) => r.text).join('') || v.title?.simpleText || '', v.lengthText?.simpleText, JSON.stringify(v.badges || '')); if (k === 'lockupViewModel' && v?.contentType === 'LOCKUP_CONTENT_TYPE_VIDEO') { const js = JSON.stringify(v); add(v.contentId, v.metadata?.lockupMetadataViewModel?.title?.content || '', (js.match(/"text":"(\d{1,2}(?::\d{2}){1,2})"/) || [])[1], js); } return v; }); return out; }
const oe = async (id) => { await sleep(350); const r = await fetch(`https://www.youtube.com/oembed?format=json&url=https://www.youtube.com/watch?v=${id}`, { headers: UA }).catch(() => null); return r?.ok ? r.json() : r ? false : null; };
async function byName(n) { const f = []; JSON.stringify(data(await page(`https://www.youtube.com/results?search_query=${encodeURIComponent(n)}&sp=EgIQAg%253D%253D`)), (k, v) => { if (k === 'channelRenderer' && v?.channelId) f.push({ t: v.title?.simpleText || '', u: v.navigationEndpoint?.browseEndpoint?.canonicalBaseUrl || '', ok: /VERIFIED/.test(JSON.stringify(v.ownerBadges || '')), s: v.videoCountText?.simpleText || '' }); return v; });
  const x = nrm(n), big = (c) => { const q = parseFloat(c.s.replace(',', '.')); return c.ok || /\d M/.test(c.s) || /\d k/i.test(c.s) && q >= 100; }; const m = f.find((c) => nrm(c.t) === x && big(c)) || f.find((c) => nrm(c.t).startsWith(x) && c.ok) || (n.length > 6 && f.find((c) => c.ok && x.includes(nrm(c.t)) && nrm(c.t).length > 5)); if (!m) console.log(`    (¿${n}? ${f.slice(0, 4).map((c) => c.t + ' ' + c.s).join(' | ')})`); return m ? [m.u.slice(1)] : []; }
const live = JSON.parse(fs.readFileSync('scripts/canales/base.json', 'utf8'));
async function handles(src) { if (ix.src[src]) return ix.src[src]; let r;
  if (/^(@|channel\/)/.test(src)) r = [src]; else if (!src.startsWith('cr:')) r = await byName(src);
  else { const k = src.slice(3), f = `${D}/${k}.json`; const its = fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')).items : live.find((c) => c.key === k)?.items || []; r = []; const seen = new Set();
    for (const i of its) { if (!i.yt || seen.has(i.ch)) continue; seen.add(i.ch); let h = ix.au[i.ch]; if (!h) { const o = await oe(i.yt); h = o ? decodeURIComponent(o.author_url.split('youtube.com/')[1]) : ''; if (h) ix.au[i.ch] = h; } if (h) r.push(h); } }
  ix.src[src] = r; save(); return r; }
const cf = (h) => `${D}/cat/${nrm(h)}.json`;
async function cat(h, qs = []) { const f = cf(h); let d = fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : null; const B = 'https://www.youtube.com/' + encodeURI(h);
  if (!d) { const p = await page(B + '/videos'); const id = (p.match(/"externalId":"(UC[\w-]{22})"/) || [])[1]; const name = (p.match(/<meta property="og:title" content="([^"]*)"/) || [])[1] || h;
    const l = id ? videos(await page('https://www.youtube.com/playlist?list=UULF' + id.slice(2))) : []; const s = videos(await page(B + '/streams')); const all = new Map([...videos(p), ...l, ...s].map((v) => [v[0], v])); const items = [...all.values()];
    let no = 0, yes = 0; for (const v of items.slice(0, 5)) { const o = await oe(v[0]); if (o) yes++; else if (o === false) no++; }
    d = { h, id, name, ok: yes >= no && items.length > 0, items, q: {} }; fs.writeFileSync(f, JSON.stringify(d)); console.log(`${d.ok ? '✓' : '✗'} ${h} (${name}): ${items.length} videos, ${(items.reduce((a, b) => a + b[2], 0) / 3600).toFixed(0)} h`); }
  if (d.ok) for (const q of qs) if (!d.q[q]) { d.q[q] = videos(await page(`${B}/search?query=${encodeURIComponent(q)}`)); fs.writeFileSync(f, JSON.stringify(d)); console.log(`   ${h} «${q}»: ${d.q[q].length}`); } }
try {
  console.log('== fiestas'); for (const [, , , ss, qs] of FIESTAS) for (const s of ss) for (const h of await handles(s)) await cat(h, qs);
  const N = /^(juguetes|figuras|autitos|legos|cartas|maquetas|juegosmesa|friki|restaura|tallerfriki|clima|tornados|furia|turismo|guiasviaje|casadosar|sitcomsar|eltreceseries|sitcoms|tortugas|marcoheidi|telefeseries|rosaguadalupe|dicho|casocerrado|yeguas|deportehoy|uydeportes|musicaprog|podtop|vogue|natgeoes|xena|powerrangers|casiangeles|disneyseries|nickseries|looneyantes|familiapelis|estrenospelis|animadas|mundohoy|uyactualidad|medicos|medicina|mente|coronel|jalife|quemarropa|labase|iker|ovnis|bluey|peppa|pocoyo|swat|hercai|suspenso|rplay|cinemex|electricidad|moto|bici|historia2|tn|c5n|lnmas|a24ar|ntn24yt|dwyt|ruzzarin|geopolitica|enperspectiva|politicaar|memoriaspez|veronika|cinecristiano|gebel|predic|predclas|musicacris|biper|humor|franco|sketchs|curiocine|cantos|gym|entrenafut|remates|talleres|tomyjerry|looney|scooby|abdala|lucascastel|sacer|puntomuerto|zepfilms|resenas|analisiscine|resumo|animadulto|cocina|deco|retos|heman|abejamaya|vicky|yestertoons|luckyluke|ositos|mario|condorito|littlepony)/; for (const [, , , ss, o = {}] of [...DEF].sort((a, b) => N.test(b[0]) - N.test(a[0]))) for (const s of ss) for (const h of await handles(s)) await cat(h, [...(o.q || []), ...(o.qx?.[h] || [])]);
  console.log('== mezclados'); for (const [k] of DEEP) for (const h of await handles('cr:' + k)) await cat(h);
  console.log('FIN');
} catch (e) { console.log('PARÉ:', e.message); }
