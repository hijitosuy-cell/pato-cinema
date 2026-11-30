// Flechas ◀ ▶ para todas las filas que se deslizan de costado (carátulas, reparto, fotos, tarjetas…).
// Solo en pantallas con mouse; en celular se desliza con el dedo.
const SEL = '.scroller, .nfx-cardrow, .nfx-top10, .nfx-dirs, .nfx-studios, .people, .shelf-scroll, .row-scroll';
const ICON = (d) => `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg>`;

function arm(el) {
  if (el.dataset.sx) return; el.dataset.sx = '1';
  const host = el.parentElement; if (!host) return;
  if (getComputedStyle(host).position === 'static') host.style.position = 'relative';
  host.classList.add('sx-host');
  const mk = (dir) => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = `sx-arrow ${dir}`; b.setAttribute('aria-label', dir === 'l' ? 'Ver anteriores' : 'Ver más');
    b.innerHTML = ICON(dir === 'l' ? 'M15 18l-6-6 6-6' : 'M9 18l6-6-6-6');
    b.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); el.scrollBy({ left: (dir === 'l' ? -1 : 1) * el.clientWidth * 0.85, behavior: 'smooth' }); });
    return b;
  };
  const l = mk('l'), r = mk('r');
  const place = () => { l.style.top = r.style.top = `${el.offsetTop + el.offsetHeight / 2}px`; };
  const upd = () => {
    const max = el.scrollWidth - el.clientWidth;
    l.classList.toggle('on', el.scrollLeft > 4); r.classList.toggle('on', max > 4 && el.scrollLeft < max - 4); place();
  };
  host.append(l, r);
  el.addEventListener('scroll', upd, { passive: true });
  new ResizeObserver(upd).observe(el);
  upd(); setTimeout(upd, 800);
}

export function startArrows() {
  if (!matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  let t = 0;
  const scan = () => { t = 0; document.querySelectorAll(SEL).forEach((el) => { if (getComputedStyle(el).overflowX !== 'visible') arm(el); }); };
  new MutationObserver(() => { if (!t) t = setTimeout(scan, 250); }).observe(document.body, { childList: true, subtree: true });
  scan();
}
