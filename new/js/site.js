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

// Water tussen de secties: drie lagen golven die langzaam langs elkaar schuiven. Elke laag is twee keer dezelfde golf, dus zonder naad.
{
  const NS = 'http://www.w3.org/2000/svg';
  const golf = (a, b, f, y0) => { let d = 'M0 120'; for (let x = 0; x <= 2400; x += 12) { const t = x / 1200 * Math.PI * 2; d += `L${x} ${(y0 + a * Math.sin(t + f) + b * Math.sin(t * 2 + f * 1.7)).toFixed(1)}`; } return d + 'L2400 120Z'; };
  document.querySelectorAll('.collage :is(#tempel,#geschiedenis,#sparen,#doemee,.slot)').forEach((s, i) => {
    const w = document.createElement('div'); w.className = 'water'; w.setAttribute('aria-hidden', 'true');
    for (const p of [[17, 9, i * 1.3, 34], [15, 10, i * 2.1 + 2, 54], [16, 8, i * 1.7 + 4, 80]]) {
      const v = document.createElementNS(NS, 'svg'), l = document.createElementNS(NS, 'path');
      v.setAttribute('viewBox', '0 0 2400 120'); v.setAttribute('preserveAspectRatio', 'none'); l.setAttribute('d', golf(...p)); v.append(l); w.append(v);
    }
    s.prepend(w);
  });
}
