// ===== PAS HIER AAN =====
// Het formulier verstuurt alleen op templeofself.nl, naar hetzelfde Google Script als de huidige site.
const FORMULIER = 'https://script.google.com/macros/s/AKfycbwHfXmCius8pLBljWaZ45mYwpfqcWCJm3UizrwsW0TqMiZVLuYvyFDuKlG4-oPFgut3iA/exec';

{
  const $ = id => document.getElementById(id);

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
