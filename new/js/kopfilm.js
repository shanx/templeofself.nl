// Film achter de bovenkant: een lus van 36 seconden zonder zichtbare naad. De knop opent dezelfde film groot in beeld.
{
  const $ = id => document.getElementById(id), film = $('kopfilm'), bios = $('bios'), groot = $('biosfilm');
  // Op telefoon en tablet, bij 'minder beweging' en bij databesparing blijft het stilstaande beeld staan; de film start dan alleen met de knop
  const stil = matchMedia('(max-width:700px), (hover:none) and (pointer:coarse), (prefers-reduced-motion:reduce)').matches || !!navigator.connection?.saveData;
  let inBeeld = true;

  const telefoon = matchMedia('(max-width:700px) and (orientation:portrait)');
  const bron = () => (telefoon.matches ? film.dataset.staand : film.dataset.liggend) + '.mp4';
  const speel = () => {
    if (stil || !inBeeld || bios.open) return;
    if (!film.src) film.src = bron();
    film.play().then(() => film.classList.add('loopt')).catch(() => {});
  };
  // Telefoon gekanteld: de film die bij die stand hoort
  telefoon.addEventListener('change', () => { if (film.src) { film.src = bron(); speel(); } });
  film.addEventListener('error', () => film.classList.remove('loopt'));

  // Stilzetten als de bovenkant uit beeld is
  if ('IntersectionObserver' in window) new IntersectionObserver(es => { inBeeld = es[es.length - 1].isIntersecting; inBeeld ? speel() : film.pause(); }, { threshold: .05 }).observe($('top'));
  speel();

  $('bekijk').addEventListener('click', () => {
    film.pause();
    if (!groot.src.endsWith(bron())) groot.src = bron();
    if (groot.readyState) groot.currentTime = 0;
    document.documentElement.style.overflow = 'hidden';
    bios.showModal();
    groot.play().catch(() => {});
    groot.focus({ preventScroll: true });
  });
  $('biosdicht').addEventListener('click', () => bios.close());
  bios.addEventListener('close', () => { groot.pause(); document.documentElement.style.overflow = ''; speel(); });
}
