// Pre-genera las salas desde Wikidata para que carguen al instante sin clave TMDB.
// Uso: node scripts/seed.mjs [kind]
import fs from 'node:fs';
const mem = new Map();
globalThis.localStorage = { getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, v), removeItem: (k) => mem.delete(k), key: (i) => [...mem.keys()][i], get length() { return mem.size; } };
const _fetch = globalThis.fetch;
globalThis.fetch = (url, o = {}) => _fetch(url, { ...o, headers: { ...(o.headers || {}), 'User-Agent': 'PatoCinemaSeed/1.0 (personal, non-commercial)' } });

const { discoverWD, searchEntity, fillPosters } = await import('../src/lib/wikidata.js');
const R = await import('../src/data/rooms.js');
export const slug = (k) => String(k).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

const only = process.argv[2];
if (only === 'posters') {
  // Rellenar portadas de las salas ya generadas
  for (const k of fs.readdirSync('public/seed').filter((k) => !process.argv[3] || k === process.argv[3])) for (const f of fs.readdirSync(`public/seed/${k}`)) {
    const file = `public/seed/${k}/${f}`; const d = JSON.parse(fs.readFileSync(file, 'utf8'));
    const before = d.filter((x) => x.poster).length; if (before >= d.length * 0.9) continue;
    try { await fillPosters(d); } catch (e) { console.log('… ' + file + ' ' + e.message); await new Promise((r) => setTimeout(r, 20000)); continue; }
    fs.writeFileSync(file, JSON.stringify(d)); console.log(`✓ ${file}: ${before} → ${d.filter((x) => x.poster).length}/${d.length}`);
    await new Promise((r) => setTimeout(r, 1500));
  }
  process.exit(0);
}
const jobs = [];
const add = (kind, key, fn) => (!only || only === kind) && jobs.push({ kind, key, fn });
for (let y = 1920; y <= 2026; y++) add('year', String(y), () => discoverWD('movie', { from: y, to: y, minLinks: y < 1950 ? 6 : 10 }, 90));
R.DECADES.forEach((d) => add('decade', d.key, () => discoverWD('movie', { from: d.from, to: d.to, minLinks: d.from < 1910 ? 2 : d.from < 1930 ? 6 : 15 })));
R.GENRES.forEach((g) => add('genre', g.key, () => discoverWD('movie', { genre: g.wd, ...(g.key === 'noir' ? { to: 1965 } : {}) })));
R.COUNTRIES.forEach((c) => add('country', c.key, () => discoverWD('movie', { country: c.wd })));
R.LANGUAGES.forEach((l) => add('language', l.key, () => discoverWD('movie', { lang: l.wd })));
R.ANIM.filter((a) => a.f).forEach((a) => add('anim', a.key, () => discoverWD('movie', { ...a.f, minLinks: a.f.from ? (a.f.from < 1940 ? 2 : 6) : 0 }, 240)));
R.AWARDS.forEach((a) => add('award', a.key, () => discoverWD(a.tv ? 'tv' : 'movie', { award: a.wd }, 150)));
R.STUDIOS.forEach((s) => add('studio', s.key, () => discoverWD('movie', { company: s.name, minLinks: 0 })));
R.DIRECTORS.forEach((d) => add('director', d.key, async () => { const q = await searchEntity(d.name, 'person'); return q ? (await discoverWD('movie', { director: q }, 150)).sort((a, b) => (a.year || 0) - (b.year || 0)) : []; }));
R.ACTORS.forEach((d) => add('actor', d.key, async () => { const q = await searchEntity(d.name, 'person'); return q ? discoverWD('movie', { actor: q }, 150) : []; }));

let ok = 0, fail = 0;
for (const j of jobs) {
  const dir = `public/seed/${j.kind}`; fs.mkdirSync(dir, { recursive: true });
  const file = `${dir}/${slug(j.key)}.json`;
  if (fs.existsSync(file) && !process.env.FORCE) { ok++; continue; }
  const t = Date.now();
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const items = await fillPosters(await j.fn());
      if (!items.length) throw new Error('vacío');
      fs.writeFileSync(file, JSON.stringify(items.map(({ links, ...x }) => ({ ...x, links }))));
      console.log(`✓ ${j.kind}/${j.key}: ${items.length} (${((Date.now() - t) / 1000).toFixed(1)}s)`); ok++; break;
    } catch (e) {
      console.log(`… ${j.kind}/${j.key} intento ${attempt + 1}: ${e.message}`);
      if (attempt === 2) fail++;
      await new Promise((r) => setTimeout(r, 15000 * (attempt + 1)));
    }
  }
  await new Promise((r) => setTimeout(r, 2500));
}
console.log(`Hecho: ${ok} ok, ${fail} fallidas`);
