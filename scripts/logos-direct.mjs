// Pasa los logos de Special:FilePath (sin CORS) a su enlace directo de upload.wikimedia.org (con CORS)
import fs from 'node:fs';
for (const f of ['public/seed/studio-logos.json', 'public/seed/toon-logos.json']) {
  const j = JSON.parse(fs.readFileSync(f, 'utf8')); let n = 0, bad = 0;
  const E = Object.entries(j).filter(([, u]) => /Special:FilePath/.test(u));
  for (let i = 0; i < E.length; i += 40) {
    const part = E.slice(i, i + 40).map(([k, u]) => [k, decodeURIComponent(u.split('FilePath/')[1].split('?')[0]).replace(/_/g, ' ')]);
    const d = await fetch('https://commons.wikimedia.org/w/api.php?action=query&format=json&formatversion=2&prop=imageinfo&iiprop=url&iiurlwidth=330&titles=' + encodeURIComponent(part.map(([, t]) => 'File:' + t).join('|')), { headers: { 'User-Agent': 'logo-resolver/1.0' } }).then((r) => r.json());
    const norm = Object.fromEntries((d.query.normalized || []).map((x) => [x.from, x.to])); const by = Object.fromEntries(d.query.pages.map((p) => [p.title, p.imageinfo?.[0]]));
    for (const [k, t] of part) { const ii = by[norm['File:' + t] || 'File:' + t]; if (ii) { j[k] = (ii.thumburl || ii.url).split('?utm_')[0]; n++; } else bad++; }
  }
  fs.writeFileSync(f, JSON.stringify(j)); console.log(f, E.length, 'directos', n, 'sin resolver', bad);
}
