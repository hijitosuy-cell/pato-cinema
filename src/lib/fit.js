// Títulos y textos de una sola línea: en vez de cortarlos con «…», se achica la letra hasta que entren.
// Se aplica solo a los elementos de una línea (white-space: nowrap) de la lista y vuelve a medir al cambiar la pantalla.
const SEL = [
  'h1', 'h2', 'h3', '.h2', '.nfx-coltitle', '.nfx-rowh p', '.nfx-tile b', '.nfx-tile small', '.nfx-dech', '.nfx-kicker',
  '.nf-title b', '.nf-title span', '.nf-label', '.pe-title b', '.pe-ot b', '.pe-ot small', '.home-card b', '.ct-txt b',
  '.tvg-t small', '.club-tile b', '.ptv-grow b', '.ptv-grow small', '.ptv-qch small', '.ph-r b', '.ph-r small', '.pt-name',
  '.rent-top span', '.nfx-aw span', '.room-top .title b', '.room-top .title small', '.nfx-q', '.chip', '.nfx-dir-txt b', '.tape .t', '.tape b',
].join(',');
const MIN = 10;

function fitOne(el) {
  if (!el.isConnected || !el.clientWidth) return;
  if (el.dataset.fitBase) el.style.fontSize = '';
  const cs = getComputedStyle(el);
  if (cs.whiteSpace !== 'nowrap' && cs.whiteSpace !== 'pre') return;
  if (el.scrollWidth <= el.clientWidth + 1) return;
  const base = parseFloat(cs.fontSize); el.dataset.fitBase = base;
  const floor = Math.max(MIN, base * 0.6);
  let fs = Math.max(floor, Math.floor(base * el.clientWidth / el.scrollWidth));
  el.style.fontSize = fs + 'px';
  while (el.scrollWidth > el.clientWidth + 1 && fs > floor) { fs -= 1; el.style.fontSize = fs + 'px'; }
}

let pending = false;
function run() {
  pending = false;
  for (const el of document.querySelectorAll(SEL)) fitOne(el);
}
const schedule = () => { if (pending) return; pending = true; setTimeout(() => requestAnimationFrame(run), 120); };

export function startFit() {
  new MutationObserver(schedule).observe(document.getElementById('root'), { childList: true, subtree: true, characterData: true });
  addEventListener('resize', () => { document.querySelectorAll('[data-fit-base]').forEach((e) => { e.style.fontSize = ''; }); schedule(); });
  document.fonts?.ready.then(schedule);
  schedule();
}
