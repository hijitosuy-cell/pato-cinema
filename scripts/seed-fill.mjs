// Completa las salas pre-generadas década a década (hasta ~45 obras por década) para que las
// estanterías salgan llenas al instante: géneros (incluidos los cortometrajes), países, idiomas y productoras.
// Uso: node scripts/seed-fill.mjs [genre|country|language|studio]
import fs from 'node:fs';
const mem = new Map();
globalThis.localStorage = { getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, v), removeItem: (k) => mem.delete(k), key: (i) => [...mem.keys()][i], get length() { return mem.size; } };
const _fetch = globalThis.fetch;
globalThis.fetch = (url, o = {}) => _fetch(url, { ...o, headers: { ...(o.headers || {}), 'User-Agent': 'PatoCinemaSeed/1.0 (personal, non-commercial)' } });
const { discoverWD, fillPosters } = await import('../src/lib/wikidata.js');
const R = await import('../src/data/rooms.js');
const slug = (k) => String(k).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const only = process.argv[2];
const PER = 45, now = new Date().getFullYear();
const norm = (t) => String(t || '').toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g, '');

const jobs = [];
const add = (kind, d, f) => (!only || only === kind) && jobs.push({ kind, key: d.key, f });
R.GENRES.forEach((g) => add('genre', g, { genre: g.wd }));
R.COUNTRIES.forEach((c) => add('country', c, { country: c.wd }));
R.LANGUAGES.forEach((l) => add('language', l, { lang: l.wd }));
R.STUDIOS.forEach((s) => add('studio', s, { company: s.name, minLinks: 0 }));

for (const j of jobs) {
  const file = `public/seed/${j.kind}/${slug(j.key)}.json`;
  const have = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : [];
  const mark = `scripts/.cache/filled-${j.kind}-${slug(j.key)}`; if (fs.existsSync(mark)) continue;
  const seen = new Set(have.flatMap((x) => [x.id, norm(x.title) + x.year]));
  const per = new Map(); have.forEach((x) => { if (x.year) { const k = Math.floor(x.year / 10) * 10; per.set(k, (per.get(k) || 0) + 1); } });
  const from0 = j.key === 'noir' ? 1930 : 1920, to0 = j.key === 'noir' ? 1965 : now;
  let added = 0;
  for (let y = from0; y <= to0; y += 10) {
    const need = PER - (per.get(y) || 0); if (need <= 0) continue;
    let got = [];
    for (let a = 0; a < 3; a++) {
      try { got = await discoverWD('movie', { ...j.f, from: y, to: Math.min(y + 9, to0), minLinks: j.f.minLinks ?? (y < 1950 ? 2 : 3) }, 80); break; }
      catch (e) { await sleep(12000 * (a + 1)); }
    }
    const fresh = got.filter((x) => !seen.has(x.id) && !seen.has(norm(x.title) + x.year));
    try { await fillPosters(fresh); } catch {}
    const ok = fresh.filter((x) => x.poster && !/\.svg(\?|$)/i.test(x.poster)).slice(0, need);
    ok.forEach((x) => { seen.add(x.id); seen.add(norm(x.title) + x.year); have.push(x); }); added += ok.length;
    await sleep(1200);
  }
  fs.mkdirSync(`public/seed/${j.kind}`, { recursive: true });
  fs.writeFileSync(file, JSON.stringify(have));
  fs.mkdirSync('scripts/.cache', { recursive: true }); fs.writeFileSync(mark, '1');
  console.log(`✓ ${j.kind}/${j.key}: +${added} → ${have.length}`);
}
console.log('Hecho');
