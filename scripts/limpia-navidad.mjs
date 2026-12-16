// Pato TV: saca de los canales de Navidad lo que no es navideño y se coló por una palabra suelta
// («Santa Cachucha», «Camino de Santa Fe», Heidi en la nieve, La Reina de las Nieves, capítulos comunes…) y lo que está en inglés.
// Se corre después de armar los canales:  node scripts/limpia-navidad.mjs
import fs from 'node:fs';

const F = 'public/seed/tv/channels.json';
const FUERA = /santa cachucha|santa fe\b|santa elena|santa marta|santa cruz|heidi|reina de las nieves|sue[ñn]os de invierno|dulce o truco|halloween|war is over|reino de los elfos|se[ñn]or de los elfos|compraron una casa/i;
const COMUN = /ricky zoom|rick zoom|pororo|masha|peppa|booba|lazy ?town|thomas y sus amigos|talking tom/i; // series que entran solo con su capítulo navideño
const NAVIDENO = /navid|navideñ|santa|noel|reyes magos|nochebuena|noche buena|pesebre|bel[eé]n|villancic|cascanueces|posada|regalo/i;

const fuera = (t) => FUERA.test(t) || (COMUN.test(t) && !NAVIDENO.test(t));
const todo = JSON.parse(fs.readFileSync(F, 'utf8'));
let n = 0;
for (const c of todo) {
  if (!/navidad|navideñ/i.test(c.name || '') || !Array.isArray(c.items)) continue;
  const antes = c.items.length;
  c.items = c.items.filter((i) => { const t = Array.isArray(i) ? i[1] : i.title || i.t || ''; const s = fuera(t); if (s) console.log(`  fuera (${c.key}): ${t.slice(0, 90)}`); return !s; });
  n += antes - c.items.length;
}
fs.writeFileSync(F, JSON.stringify(todo));
console.log('Navidad: saqué', n, 'videos que no eran navideños');
