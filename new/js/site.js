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

  // Crowdfunding: 500 stippen, één per tientje
  $('opgehaald').textContent = OPGEHAALD.toLocaleString('nl-NL');
  $('gevers').textContent = GEVERS;
  const n = Math.min(500, Math.floor(OPGEHAALD / 10)), smal = matchMedia('(max-width:700px)');
  const teken = () => {
    const kol = smal.matches ? 25 : 50, stap = 20, r = 6.4;
    $('stippen').setAttribute('viewBox', `0 0 ${kol * stap} ${500 / kol * stap}`);
    $('stippen').innerHTML = Array.from({ length: 500 }, (_, i) => `<circle class="${i < n ? 'vol' : 'leeg'}" cx="${i % kol * stap + 10}" cy="${Math.floor(i / kol) * stap + 10}" r="${r}"/>`).join('');
  };
  teken(); smal.addEventListener('change', teken);
  $('stiptekst').textContent = n < 500 ? `500 stippen, één per tientje. ${n} zijn binnen.` : '500 stippen, één per tientje. Ze zijn allemaal binnen.';
  $('stippen').setAttribute('aria-label', $('stiptekst').textContent);

  // Film: pas laden na een klik
  const speler = $('filmspeler'), film = $('filmvideo');
  const filmStop = (a, b) => { speler.classList.remove('speelt'); film.controls = false; $('filmtekst').textContent = a; $('filmklein').textContent = b; };
  $('filmknop').addEventListener('click', () => {
    speler.classList.add('speelt'); film.controls = true;
    film.play().catch(() => filmStop('Afspelen lukt hier niet', 'Probeer het in een andere browser'));
    film.focus({ preventScroll: true });
  });
  film.addEventListener('ended', () => filmStop('Nog een keer', '30 seconden, zonder geluid'));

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
