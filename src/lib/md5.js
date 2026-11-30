// MD5 compacto (para construir rutas directas de imágenes de Wikimedia Commons).
export function md5(str) {
  const s = unescape(encodeURIComponent(str));
  const k = [], r = [7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22, 5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20, 4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23, 6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21];
  for (let i = 0; i < 64; i++) k[i] = Math.floor(Math.abs(Math.sin(i + 1)) * 4294967296) | 0;
  const n = s.length, words = new Array(((n + 8) >> 6) + 1 << 4).fill(0);
  for (let i = 0; i < n; i++) words[i >> 2] |= s.charCodeAt(i) << ((i % 4) * 8);
  words[n >> 2] |= 0x80 << ((n % 4) * 8); words[words.length - 2] = n * 8;
  let h0 = 0x67452301, h1 = 0xefcdab89 | 0, h2 = 0x98badcfe | 0, h3 = 0x10325476;
  for (let i = 0; i < words.length; i += 16) {
    let a = h0, b = h1, c = h2, d = h3;
    for (let j = 0; j < 64; j++) {
      let f, g;
      if (j < 16) { f = (b & c) | (~b & d); g = j; } else if (j < 32) { f = (d & b) | (~d & c); g = (5 * j + 1) % 16; } else if (j < 48) { f = b ^ c ^ d; g = (3 * j + 5) % 16; } else { f = c ^ (b | ~d); g = (7 * j) % 16; }
      const tmp = d; d = c; c = b;
      const x = (a + f + k[j] + words[i + g]) | 0; b = (b + ((x << r[j]) | (x >>> (32 - r[j])))) | 0; a = tmp;
    }
    h0 = (h0 + a) | 0; h1 = (h1 + b) | 0; h2 = (h2 + c) | 0; h3 = (h3 + d) | 0;
  }
  return [h0, h1, h2, h3].map((h) => Array.from({ length: 4 }, (_, i) => ((h >>> (i * 8)) & 255).toString(16).padStart(2, '0')).join('')).join('');
}

/** Special:FilePath/Nombre?width=W  →  https://upload.wikimedia.org/wikipedia/commons/thumb/a/ab/Nombre/Wpx-Nombre (permite CORS) */
export function directCommons(url) {
  if (!url || !url.includes('Special:FilePath/')) return url;
  try {
    const u = new URL(url); const name = decodeURIComponent(u.pathname.split('Special:FilePath/')[1]).replace(/ /g, '_');
    const rw = +(u.searchParams.get('width') || 400); const w = rw <= 260 ? 250 : rw <= 400 ? 330 : rw <= 600 ? 500 : 960; const h = md5(name);
    const ext = name.split('.').pop().toLowerCase(); const enc = encodeURIComponent(name);
    if (ext === 'svg') return `https://upload.wikimedia.org/wikipedia/commons/thumb/${h[0]}/${h.slice(0, 2)}/${enc}/${w}px-${enc}.png`; // los SVG (logos) como PNG
    if (['tif', 'tiff', 'pdf', 'djvu', 'webm', 'ogv'].includes(ext)) return url;
    return `https://upload.wikimedia.org/wikipedia/commons/thumb/${h[0]}/${h.slice(0, 2)}/${enc}/${w}px-${enc}`;
  } catch { return url; }
}
