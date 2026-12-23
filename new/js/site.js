// ===== PAS HIER AAN =====
// Stand van de crowdfunding (Whydonate, 22 december 2026).
const OPGEHAALD = 5145, GEVERS = 49;
// Het formulier verstuurt alleen op templeofself.nl, naar hetzelfde Google Script als de huidige site.
const FORMULIER = 'https://script.google.com/macros/s/AKfycbwHfXmCius8pLBljWaZ45mYwpfqcWCJm3UizrwsW0TqMiZVLuYvyFDuKlG4-oPFgut3iA/exec';

{
  const $ = id => document.getElementById(id);

  // Laadfouten van het 3D-model zichtbaar maken in plaats van stil te blijven hangen.
  const fout = m => { if (!window.__web && !/WebAssembly/.test(m)) { $('statustekst').textContent = '3D lukt hier niet, dit is een stilstaand beeld'; $('spoor').parentElement.hidden = true; console.error(m); } };
  addEventListener('error', e => { if (e.message) fout(e.message); else if (e.target?.src?.includes('sesam')) fout('sesam.js niet geladen'); }, true);
  addEventListener('unhandledrejection', e => fout(String(e.reason?.message || e.reason)));

  // Crowdfunding: een rij bogen als voortgangsbalk. Het lopende doel en het bedrag per boog staan in index.html (data-tot en data-per).
  $('opgehaald').textContent = OPGEHAALD.toLocaleString('nl-NL');
  $('gevers').textContent = GEVERS;
  const bogen = $('bogen'), tot = +bogen.dataset.tot, per = +bogen.dataset.per, euro = b => `€\u00a0${b.toLocaleString('nl-NL')}`;
  bogen.innerHTML = Array.from({ length: Math.ceil(tot / per) }, (_, i) => `<i style="--nr:${i};--vol:${Math.max(0, Math.min(1, (OPGEHAALD - i * per) / per)) * 100}%"></i>`).join('');
  bogen.setAttribute('aria-valuenow', Math.min(OPGEHAALD, tot));
  bogen.setAttribute('aria-valuetext', `${euro(OPGEHAALD)} van ${euro(tot)}`);
  if ('IntersectionObserver' in window) {
    bogen.classList.add('wacht');
    const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { io.disconnect(); bogen.classList.remove('wacht'); } }, { threshold: .4 });
    io.observe(bogen);
  }

  // Film: pas laden na een klik
  const speler = $('filmspeler'), film = $('filmvideo');
  const filmStop = (a, b) => { speler.classList.remove('speelt'); film.controls = false; $('filmtekst').textContent = a; $('filmklein').textContent = b; };
  $('filmknop').addEventListener('click', () => {
    speler.classList.add('speelt'); film.controls = true;
    film.play().catch(() => filmStop('Afspelen lukt hier niet', 'Probeer het in een andere browser'));
    film.focus({ preventScroll: true });
  });
  film.addEventListener('ended', () => filmStop('Nog een keer', '30 seconden, zonder geluid'));

  // Interview met David: op templeofself.nl speelt YouTube in de pagina zelf, pas na een klik. Elders (zoals in de voorbeeldversie) opent YouTube in een nieuw tabblad.
  const interview = $('interview');
  if (/(^|\.)templeofself\.nl$|^localhost$/.test(location.hostname)) document.querySelectorAll('#interview .start, .meteen a').forEach(a => a.addEventListener('click', e => {
    if (e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault();
    const f = document.createElement('iframe');
    f.src = `https://www.youtube-nocookie.com/embed/${interview.dataset.youtube}?autoplay=1&rel=0&hl=nl&start=${a.dataset.vanaf || 0}`;
    f.title = 'Interview met David Frank'; f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen'; f.allowFullscreen = true; f.referrerPolicy = 'strict-origin-when-cross-origin';
    interview.replaceChildren(f); f.focus({ preventScroll: true });
  }));

  // Formulier
  const form = $('doeform'), status = $('formstatus');
  form.addEventListener('submit', e => {
    status.hidden = false;
    if (!/(^|\.)templeofself\.nl$/.test(location.hostname)) {
      e.preventDefault();
      status.textContent = 'Dit is een voorbeeldversie van de site: er is nog niets verstuurd.';
      return;
    }
    form.action = FORMULIER; form.target = 'formulier';
    $('formulier').addEventListener('load', () => { status.textContent = 'Dankjewel! We nemen contact met je op.'; form.reset(); }, { once: true });
    status.textContent = 'Versturen…';
  });
}
