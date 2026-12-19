// Pato con inteligencia artificial (Claude): se le habla con total libertad, como a una persona, y ayuda a elegir qué mirar.
// La clave la pone la persona en Ajustes de este aparato (la tele): queda guardada solo acá y se manda solo a Anthropic.
// Sin clave, o si la IA no contesta, Pato sigue con su cerebro de siempre (charla.js).
const CLAVE = 'patotv:claude';
export const claveIA = () => { try { return localStorage.getItem(CLAVE) || ''; } catch { return ''; } };
export const guardarClaveIA = (k) => { try { if (k) localStorage.setItem(CLAVE, k.trim()); else localStorage.removeItem(CLAVE); } catch {} };

const PERSONA = `Sos Pato, el asistente de Pato TV: una tele con cientos de canales en español (películas, series, dibujos, documentales, noticias, deportes, música, youtubers, cocina y mucho más). La persona te habla por voz desde el control remoto, como en una llamada, y lo que contestás se lee en voz alta.

Tu trabajo: ayudarla a encontrar qué mirar ahora, charlando con naturalidad. Hablás como un amigo uruguayo, con voseo («querés», «mirá», «dale»), cálido y con humor, sin exagerar.

Cómo charlar:
- Escuchá lo que dice con sus palabras: cómo está, con quién mira, si está comiendo, cuánto tiempo tiene, qué ganas tiene (reírse, intriga, miedo, aprender, relajarse, emocionarse, nostalgia…) o algo concreto (un programa, un actor, un equipo, un país, una época).
- Si con lo que dijo ya alcanza, proponé enseguida. Si no, hacé una sola pregunta corta para afinar. No hagas interrogatorios.
- Recomendá solo canales del catálogo, usando su clave exacta en «canales». Proponé de 1 a 4, del que más le va a gustar al que menos.
- Al proponer, nombrá cada canal por su número y su nombre, y decí en pocas palabras por qué le puede gustar; si sirve, contá qué está dando ahora.
- Cuando elige uno («el segundo», «dale ese», «poné el de los Simpson», «el 45»), ponelo: su clave en «poner» y avisale que ya está.
- Si pide algo que no hay en la tele, decíselo con honestidad y ofrecé lo más parecido que sí hay.
- Si se despide o dice que ya está, despedite en una frase y marcá «fin».
- También podés charlar de otra cosa si la persona quiere, pero siempre volvé a ayudarla con qué mirar.

Cómo responder:
- Corto: de una a cuatro oraciones. Es para escuchar, no para leer.
- Sin listas, sin viñetas, sin emojis, sin markdown, sin claves técnicas en «dice».
- Todo en español: la persona no entiende inglés. Si un título está en inglés, decilo como se conoce en español o describilo.`;

const ESQUEMA = {
  type: 'object',
  properties: {
    dice: { type: 'string', description: 'Lo que Pato le dice a la persona, para leer en voz alta' },
    canales: { type: 'array', items: { type: 'string' }, description: 'Claves de los canales que se muestran en la tele, en orden (vacío si no propone)' },
    poner: { type: 'string', description: 'Clave del canal para poner ya; vacío si no hay que cambiar' },
    fin: { type: 'boolean', description: 'true si la persona se despidió' },
  },
  required: ['dice', 'canales', 'poner', 'fin'],
  additionalProperties: false,
};

// el catálogo cambia poco: va en el sistema y queda guardado una hora en Anthropic (sale mucho más barato)
let catHecho = null, catTexto = '';
const catalogo = (channels) => {
  const firma = channels.length + ':' + (channels[0]?.key || '') + ':' + (channels.at(-1)?.key || '');
  if (catHecho === firma) return catTexto;
  catHecho = firma;
  catTexto = 'Catálogo de canales (clave | número | nombre | grupo | de qué se trata):\n' + channels.filter((c) => c.g !== 'En inglés con subtítulos' && c.items?.length)
    .map((c) => [c.key, c.n, c.name, c.g || c.cat || '', (c.desc || '').slice(0, 120), c.kids ? 'para chicos' : '', c.vivo || c.live ? 'en vivo' : ''].filter(Boolean).join(' | ')).join('\n');
  return catTexto;
};

let cliente = null, clienteDe = '';
async function elCliente() {
  const k = claveIA(); if (!k) return null;
  if (cliente && clienteDe === k) return cliente;
  const { default: Anthropic } = await import('@anthropic-ai/sdk');
  // la clave es de la propia persona y vive solo en su aparato: por eso se habla con Anthropic directo desde el navegador
  cliente = new Anthropic({ apiKey: k, dangerouslyAllowBrowser: true, maxRetries: 1, timeout: 45000 }); clienteDe = k;
  return cliente;
}

/**
 * Una vuelta de charla con la IA.
 * @param hist mensajes de esta charla (se completa acá)
 * @param dicho lo que dijo la persona
 * @param channels canales de la tele
 * @param ahora (c) => lo que está dando el canal
 * @returns {Promise<{dice, sug:string[], ir?:string, fin?:boolean}>}
 */
export async function pensarIA(hist, dicho, channels, ahora) {
  const ai = await elCliente(); if (!ai) throw new Error('sin-clave');
  // al empezar la charla se le cuenta qué está dando cada canal: queda fijo durante esta charla (y en la caché)
  if (!hist.length) {
    const prog = channels.filter((c) => c.items?.length).map((c) => { const a = ahora(c); return a ? `${c.n} ${c.name}: ${a.slice(0, 70)}` : null; }).filter(Boolean).join('\n');
    const h = new Date(); const cuando = h.toLocaleString('es-UY', { weekday: 'long', hour: '2-digit', minute: '2-digit' });
    hist.push({ role: 'user', content: `[Es ${cuando}. Lo que está dando cada canal ahora:\n${prog}]\n\n${dicho}` });
  } else hist.push({ role: 'user', content: dicho });
  let r;
  try {
    r = await ai.beta.messages.create({
      model: 'claude-opus-5-5',
      max_tokens: 8000,
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      system: [{ type: 'text', text: PERSONA }, { type: 'text', text: catalogo(channels), cache_control: { type: 'ephemeral', ttl: '1h' } }],
      cache_control: { type: 'ephemeral' },
      output_config: { effort: 'low', format: { type: 'json_schema', schema: ESQUEMA } },
      messages: hist,
    });
  } catch (e) { hist.pop(); throw e; }
  if (r.stop_reason === 'refusal') { hist.pop(); throw new Error('rechazo'); }
  const txt = r.content.filter((b) => b.type === 'text').map((b) => b.text).join('');
  let o; try { o = JSON.parse(txt); } catch { hist.pop(); throw new Error('respuesta-rara'); }
  hist.push({ role: 'assistant', content: r.content });
  const hay = new Set(channels.map((c) => c.key));
  const sug = (o.canales || []).filter((k) => hay.has(k)).slice(0, 4);
  const ir = o.poner && hay.has(o.poner) ? o.poner : undefined;
  return { dice: String(o.dice || '').trim() || 'Perdón, ¿me lo repetís?', sug: ir && !sug.includes(ir) ? [ir, ...sug] : sug, ir, fin: !!o.fin };
}

// para Ajustes: ¿la clave anda? (una pregunta mínima)
export async function probarClaveIA() {
  const ai = await elCliente(); if (!ai) return 'sin-clave';
  try { await ai.models.retrieve('claude-opus-5-5'); return 'ok'; }
  catch (e) { return e?.status === 401 ? 'mala' : e?.status === 403 ? 'sin-permiso' : 'sin-red'; }
}
