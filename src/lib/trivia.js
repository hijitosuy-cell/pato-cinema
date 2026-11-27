// Curiosidades de películas, series y capítulos: secciones de Wikipedia (rodaje, producción,
// anécdotas, recepción…) y datos de Wikidata, en español siempre que se pueda.
import { cached } from './cache.js';
import { toSpanish } from './subs.js';

const WANT = /curiosidad|an[eé]cdota|trivia|producci[oó]n|rodaje|filmaci[oó]n|desarrollo|reparto|casting|guion|m[uú]sica|banda sonora|efectos|recepci[oó]n|legado|influencia|premios|production|filming|development|casting|writing|music|soundtrack|effects|reception|legacy|release|background|conception/i;
const SKIP = /referencias|enlaces|bibliograf|notas|v[eé]ase|references|external|see also|notes|further|sinopsis|argumento|plot|synopsis|cast$|reparto$/i;

const clean = (html) => {
  const d = document.createElement('div'); d.innerHTML = html;
  d.querySelectorAll('sup, .reference, .mw-editsection, table, .navbox, .thumb, figure, style, .hatnote, .mw-empty-elt, .infobox, .toc, #toc, .mw-toc, .noprint').forEach((n) => n.remove());
  return [...d.querySelectorAll('p, li')].map((n) => n.textContent.replace(/\[\d+\]|\[nota \d+\]/g, '').replace(/\s+/g, ' ').trim()).filter((t) => t.length > 60 && !/^\d+(\.\d+)* \S.* \d+\.\d+ /.test(t));
};

async function api(lang, params) {
  const u = new URLSearchParams({ format: 'json', origin: '*', formatversion: '2', ...params });
  const r = await fetch(`https://${lang}.wikipedia.org/w/api.php?${u}`); if (!r.ok) throw new Error('wiki'); return r.json();
}

/** Curiosidades de un artículo: hasta 5 apartados con 2–3 párrafos o puntos cada uno */
export async function wikiTrivia(lang, title) {
  if (!title) return [];
  return cached(`triv:${lang}:${title}`, 24 * 14, async () => {
    const s = await api(lang, { action: 'parse', page: title, prop: 'sections', redirects: '1' });
    const secs = (s.parse?.sections || []).filter((x) => WANT.test(x.line) && !SKIP.test(x.line) && +x.toclevel <= 2).slice(0, 5);
    const out = [];
    for (const sec of secs) {
      const t = await api(lang, { action: 'parse', page: title, prop: 'text', section: sec.index, redirects: '1' }).catch(() => null);
      const paras = clean(t?.parse?.text || '').slice(0, 3).map((p) => (p.length > 600 ? p.slice(0, 600).replace(/\s\S*$/, '') + '…' : p));
      if (paras.length) out.push({ title: sec.line.replace(/<[^>]+>/g, ''), paras });
    }
    return out;
  });
}

/** Curiosidades en español: Wikipedia en español; si no hay, la inglesa traducida (en Chrome) */
export async function triviaFor({ esWiki, enWiki }) {
  let lang = 'es'; let list = esWiki ? await wikiTrivia('es', esWiki).catch(() => []) : [];
  if (!list.length && enWiki) { lang = 'en'; list = await wikiTrivia('en', enWiki).catch(() => []); }
  if (lang === 'en' && list.length) {
    const tr = await Promise.all(list.map(async (s) => ({ title: (await toSpanish(s.title)) || s.title, paras: await Promise.all(s.paras.map(async (p) => (await toSpanish(p)) || p)) })));
    const translated = tr.some((s, i) => s.paras[0] !== list[i].paras[0]);
    return { lang: translated ? 'tr' : 'en', list: tr };
  }
  return { lang, list };
}

/** Artículo de Wikipedia en inglés de un capítulo («Pilot (The Office)», «Título (Serie episode)») */
export async function episodeArticle(show, ep) {
  if (!show || !ep) return null;
  const cands = [`${ep} (${show})`, `${ep} (${show} episode)`, `${ep} (${show} (American TV series))`, `${ep} (The ${show})`];
  const d = await api('en', { action: 'query', titles: cands.join('|'), redirects: '1' }).catch(() => null);
  const pg = (d?.query?.pages || []).find((p) => !p.missing && !p.invalid);
  return pg?.title || null;
}

/** Datos curiosos sacados de Wikidata (ya en español) */
export function wdFacts(x) {
  if (!x) return [];
  const f = [];
  if (x.basedOn?.length) f.push(`Está basada en ${x.basedOn.map((b) => `«${b.name}»`).join(', ')}.`);
  if (x.locations?.length) f.push(`Se rodó en ${x.locations.slice(0, 5).join(', ')}.`);
  if (x.narrative?.length) f.push(`La historia transcurre en ${x.narrative.slice(0, 4).join(', ')}.`);
  const m = (v) => (v && v.amount ? `${Math.round(v.amount).toLocaleString('es')}${v.unit === 'USD' ? ' dólares' : v.unit === 'EUR' ? ' euros' : ''}` : null);
  if (m(x.budget)) f.push(`Costó ${m(x.budget)}.`);
  if (m(x.boxOffice)) f.push(`Recaudó ${m(x.boxOffice)} en taquilla.`);
  if (x.awards?.length) f.push(`Ganó ${x.awards.length} ${x.awards.length === 1 ? 'premio importante' : 'premios importantes'}${x.nominations?.length ? ` y tuvo ${x.nominations.length} nominaciones` : ''}.`);
  if (x.follows?.length) f.push(`Viene después de ${x.follows.map((b) => `«${b.name}»`).join(', ')}.`);
  if (x.followedBy?.length) f.push(`Tiene continuación: ${x.followedBy.map((b) => `«${b.name}»`).join(', ')}.`);
  if (x.subjects?.length) f.push(`Temas: ${x.subjects.slice(0, 6).join(', ')}.`);
  return f;
}
