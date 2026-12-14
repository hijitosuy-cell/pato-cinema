// Perfiles de la casa: cada persona con sus favoritos, sus últimos canales, su estilo de tele y lo que puede ver.
// Los que están limitados no pueden pasarse a uno sin límites sin la clave. Todo queda en este aparato.
const K = 'patotv:perfiles', PROPIO = ['patotv:fav', 'patotv:solofav', 'patotv:canal', 'patotv:rec', 'patotv:look'];
export const COLORES = ['#ffb81c', '#4cc2ff', '#ff6b8b', '#57d68d', '#b78cff', '#ff8f4c'];
export const MODOS = [['todo', 'Todos los canales', 'Sin límites'], ['suave', 'Sin terror ni crímenes', 'Saca terror, policiales, misterio y lo de adultos'], ['chicos', 'Solo para chicos', 'Dibujos, infantiles y animales']];
const BASE = { act: '1', l: [{ id: '1', n: 'Principal', c: COLORES[0], m: 'todo' }], clave: null };
export const perfiles = () => { try { const p = JSON.parse(localStorage.getItem(K)); return p?.l?.length ? p : BASE; } catch { return BASE; } };
const guardar = (p) => { try { localStorage.setItem(K, JSON.stringify(p)); } catch {} };
export const actual = () => { const p = perfiles(); return p.l.find((x) => x.id === p.act) || p.l[0]; };
const mezcla = (s) => { let h = 5381; for (const c of 'pato' + s) h = (h * 33 ^ c.charCodeAt(0)) >>> 0; return h.toString(36); };
export const claveBien = (s) => perfiles().clave === mezcla(s);
export const ponerClave = (s) => guardar({ ...perfiles(), clave: s ? mezcla(s) : null });
export function cambiarPerfil(id) {
  const p = perfiles(); if (p.act === id || !p.l.some((x) => x.id === id)) return false;
  try {
    localStorage.setItem('patotv:perf:' + p.act, JSON.stringify(Object.fromEntries(PROPIO.map((k) => [k, localStorage.getItem(k)]))));
    const d = JSON.parse(localStorage.getItem('patotv:perf:' + id) || '{}'); for (const k of PROPIO) { if (d[k] == null) localStorage.removeItem(k); else localStorage.setItem(k, d[k]); }
  } catch {}
  guardar({ ...p, act: id }); return true;
}
export function ponerPerfil(x) { const p = perfiles(); const ya = p.l.some((y) => y.id === x.id); guardar({ ...p, l: ya ? p.l.map((y) => (y.id === x.id ? x : y)) : [...p.l, x].slice(0, 6) }); }
export function borrarPerfil(id) { const p = perfiles(); if (p.l.length < 2 || p.act === id) return; guardar({ ...p, l: p.l.filter((x) => x.id !== id) }); try { localStorage.removeItem('patotv:perf:' + id); } catch {} }
// qué canales entran en cada modo, según su categoría y su nombre
const FUERTE_G = /misterio|terror|conspirac|streamer|tribus|pol[ií]tica|halloween/i;
const FUERTE_N = /terror|miedo|trasnoche|halloween|crimen|cr[ií]menes|c[aá]rcel|mafia|narco|polic[ií]a|polici|desaparecid|suspenso|thriller|adrenalina|nada es lo que parece|guerra|rick y mort|south park|animaci[oó]n para grandes|caso cerrado|monstruos de r[ií]o|investigaci[oó]n|embrujad|ovni|conspira|paranormal|reggaet|trap|rap |hip hop|gran hermano|granja vip|stand ?up|friki|westcol|acci[oó]n|dross|boxeo|lucha|variadas/i;
const CHICOS_G = /infantil|dibujos|anime|nick|disney|chicos/i, CHICOS_N = /dibujos|infantil|ver en familia|barbie|lego|snoopy|chavo|superlibro|biper|perritos|gatitos|acuario|nickelodeon|disney|kids|bluey|paw patrol|masha|talking tom|mr\.? bean|navidad (animada|para los|de dibujos)|cuentos|plaza s[eé]samo/i;
export function permitidos(channels, modo) {
  if (!channels || !modo || modo === 'todo') return channels;
  const suave = channels.filter((c) => !FUERTE_G.test(`${c.g || ''} ${c.cat || ''}`) && !FUERTE_N.test(c.name));
  const l = modo === 'chicos' ? suave.filter((c) => c.key !== 'mi-videoteca' && !/subtitulad|ingl[eé]s/i.test(`${c.cat || ''} ${c.name}`) && (c.kids || CHICOS_G.test(`${c.g || ''} ${c.cat || ''}`) || CHICOS_N.test(c.name))) : suave;
  return l.length ? l : channels;
}
