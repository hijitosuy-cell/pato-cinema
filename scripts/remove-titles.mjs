// Quita de todas las salas (public/seed) obras con contenido sexual, revisadas a mano una por una.
// Uso: node scripts/remove-titles.mjs
import fs from 'node:fs';
import path from 'node:path';
const OUT = new Set([
  'Lust, Caution', 'Stripperella', 'Sexo, pudor y lágrimas', 'Babardeala cu bucluc sau porno balamuc', 'Sex, Lies, and Videotape', 'Sex Drive',
  'Nymphomaniac', 'Nymphomaniac: Volume I', 'Nymphomaniac: Volume II', "Nymphomaniac Director's Cut", 'Sexy Durga', 'Cosmic Sex', 'Complicidad sexual', 'Lust',
  'Toda desnudez será castigada', 'Une liaison pornographique', 'Dentista erótico', 'Sex and Zen Extreme Ecstasy', 'Sex and Zen', 'Sexo y filosofía', 'Prostitute',
  'Porno para principiantes', 'Every Thing You Always Wanted to Know About Sex But Were Afraid to Ask', 'Rated R for Nudity', 'Sex Hygiene', "A Midsummer Night's Sex Comedy",
  'Sex Appeal', 'How to Have Sex', 'Vicios sexuales', 'I Want Your Sex', 'In Search Of The Ultra-Sex', 'Vacuuming Completely Nude in Paradise', 'Sex and the Single Girl',
  'Nude Nuns with Big Guns', 'Porn of the Dead', 'Erotic Ghost Story', 'Desnuda Tras las Rejas', '24 Hours of Explicit Sex', '48 Hours of Hallucinatory Sex', 'Masters of Sex',
  'Naked and Afraid', 'Naked and Afraid: Uncensored', 'Naked Attraction', 'The Naked Director', 'Cold Justice: Sex Crimes', 'Naked and Afraid: Solo', 'Naked and Afraid: Last One Standing',
  'The Sex Factor', 'Naked and Afraid: Apocalypse', 'Alicia en el país de las pornomaravillas', 'Pensati Sexy', 'Lujuria para un vampiro', 'Lucía y el sexo', 'Striptease', 'Pornorama',
  'The Sweet Sins of Sexy Susan', 'Los pornógrafos', 'Antiporno', 'Historia de una prostituta', "Oryu's Passion: Bondage Skin", 'Stray Cat Rock: Sex Hunter', 'Adiós a la inocencia sexual',
  'Zack & Miri Make a Porno', 'Sex Machine 2037 A.D.', 'Lo opuesto al sexo', 'Atención a esa prostituta tan querida', 'Sex & Drugs & Rock & Roll', 'Disturbed, los abusos sexuales del Dr. Russell',
  'Seducción peligrosa', 'Seduciendo a un extraño', 'Brothel Lights', 'La presa desnuda', 'Sexy Beast',
  // obras eróticas o con sexo explícito conocidas aunque el título no lo diga
  'Emmanuelle', 'El imperio de los sentidos', 'Ai no corrida', 'In the Realm of the Senses', 'La vida de Adèle', 'Blue Is the Warmest Colour', 'Shortbus', 'Calígula', 'Caligula',
  '9 canciones', '9 Songs', 'Último tango en París', 'Last Tango in Paris', 'Garganta profunda', 'Deep Throat', 'Cincuenta sombras de Grey', 'Fifty Shades of Grey', 'Cincuenta sombras más oscuras',
  'Fifty Shades Darker', 'Cincuenta sombras liberadas', 'Fifty Shades Freed', '365 días', '365 Days', 'Showgirls', 'Historia de O', 'Story of O', 'Baise-moi', 'Anticristo', 'Antichrist',
  'Salò o los 120 días de Sodoma', 'Salò, or the 120 Days of Sodom', 'Boogie Nights', 'Lovelace', 'Pink Flamingos', 'Fritz the Cat', 'El gato Fritz', 'Nueve semanas y media', '9½ Weeks',
  'Bajos instintos', 'Basic Instinct', 'Instinto básico', 'Eyes Wide Shut', 'La pianista', 'The Piano Teacher', 'Ninfomanía', 'La bella y la bestia (1975)', 'Kink', 'Sexo, mentiras y cintas de video',
  'Euphoria', 'Spartacus: Blood and Sand', 'Californication', 'The Deuce', 'Hot Girls Wanted', 'Belladonna of Sadness', 'Kanashimi no Belladonna', 'Cleopatra (1970)', 'Senjo no Ari',
  'Heavy Traffic', 'Coonskin', 'Una noche de las mil y una noches', 'A Thousand and One Nights', 'Senya ichiya monogatari', 'Big Mouth', 'Sausage Party', 'La fiesta de las salchichas', 'Cuties', 'Guapis', 'Mignonnes',
]);
const walk = (d) => fs.readdirSync(d).flatMap((f) => { const p = path.join(d, f); return fs.statSync(p).isDirectory() ? (f === 'subs' ? [] : walk(p)) : p.endsWith('.json') ? [p] : []; });
const bad = (x) => x && typeof x === 'object' && (OUT.has(x.title) || OUT.has(x.originalTitle));
let n = 0; const seen = new Set();
for (const p of walk('public/seed')) {
  let j; try { j = JSON.parse(fs.readFileSync(p, 'utf8')); } catch { continue; }
  if (Array.isArray(j)) { const k = j.filter((x) => !bad(x)); if (k.length < j.length) { j.filter(bad).forEach((x) => seen.add(x.title)); n += j.length - k.length; fs.writeFileSync(p, JSON.stringify(k)); } }
  else if (j && Array.isArray(j.items)) { const k = j.items.filter((x) => !bad(x)); if (k.length < j.items.length) { j.items.filter(bad).forEach((x) => seen.add(x.title)); n += j.items.length - k.length; j.items = k; fs.writeFileSync(p, JSON.stringify(j)); } }
}
console.log('Quitadas:', n, '·', [...seen].join(' | '));
