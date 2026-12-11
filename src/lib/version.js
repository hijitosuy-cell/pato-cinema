// Avisa cuando se publicó una versión nueva de Pato Cinema: compara el programa que está corriendo
// con el que hay ahora en la web (cada 5 minutos y al volver a la app) y muestra un aviso para actualizar.
export function vigilarVersion() {
  const actual = (document.querySelector('script[type="module"][src*="assets/index-"]')?.getAttribute('src') || '').replace(/^.*assets\//, '');
  if (!actual) return;
  let avisado = false, ultima = 0;
  const revisar = async () => {
    if (avisado || !navigator.onLine || Date.now() - ultima < 60000) return; ultima = Date.now();
    try {
      const html = await (await fetch('./index.html?v=' + Date.now(), { cache: 'no-store' })).text();
      const nueva = (html.match(/assets\/(index-[^"']+\.js)/) || [])[1];
      if (nueva && nueva !== actual) { avisado = true; mostrar(); }
    } catch {}
  };
  setInterval(revisar, 5 * 60 * 1000);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') revisar(); });
  addEventListener('focus', revisar);
  setTimeout(revisar, 20000);
}
function mostrar() {
  const d = document.createElement('div');
  d.className = 'version-nueva'; d.setAttribute('role', 'status');
  d.innerHTML = '<span><b>Hay una versión nueva de Pato Cinema</b><small>Con lo último que se agregó</small></span><button class="si">Actualizar</button><button class="no" aria-label="Más tarde">✕</button>';
  d.querySelector('.si').onclick = () => location.reload();
  d.querySelector('.no').onclick = () => d.remove();
  (document.fullscreenElement || document.body).appendChild(d);
}
