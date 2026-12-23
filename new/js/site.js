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

  // Glitter bij de drie woorden: dwarrelt zacht, volgt de muis en spuit omhoog bij een klik op een foto
  {
    const doek = $('glitter'), vak = doek.parentElement, g = doek.getContext('2d');
    const rustig = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const KLEUREN = ['#C39A4E', '#B58B40', '#DDB965', '#F0D590', '#D9A08F', '#A3B592'];
    const tussen = (a, b) => a + Math.random() * (b - a);
    let vlokken = [], B = 0, H = 0, inBeeld = false, loopt = false, vorige = 0, begroet = false, laatst = 0;
    const vlok = (x, y, vx, vy, leven) => ({ x, y, vx, vy, leven, m: tussen(2.5, 6.5), hoek: tussen(0, 6.3), draai: tussen(0, 6.3), snel: tussen(1.5, 5), kleur: KLEUREN[Math.floor(Math.random() * KLEUREN.length)] });
    const erbij = v => { if (vlokken.length < 700) vlokken.push(v); };
    const tekenVlok = v => {
      const kant = Math.cos(v.draai), glans = Math.abs(kant);
      g.save(); g.translate(v.x, v.y); g.rotate(v.hoek);
      g.globalAlpha = (0.35 + 0.65 * glans) * Math.min(1, v.leven);
      g.fillStyle = v.kleur;
      g.save(); g.scale(1, Math.max(0.12, glans)); g.fillRect(-v.m / 2, -v.m / 2, v.m, v.m); g.restore();
      if (glans > 0.95 && v.m > 4.5) {   // korte schittering
        const l = v.m * 1.9; g.fillStyle = '#FFF6DC'; g.beginPath();
        for (let i = 0; i < 8; i++) { const r = i % 2 ? l * 0.16 : l, a = i * Math.PI / 4; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
        g.closePath(); g.fill();
      }
      g.restore();
    };
    const alles = () => { g.clearRect(0, 0, B, H); vlokken.forEach(tekenVlok); };
    const maten = () => {
      const d = Math.min(devicePixelRatio || 1, 2);
      B = doek.clientWidth; H = doek.clientHeight;
      doek.width = Math.round(B * d); doek.height = Math.round(H * d); g.setTransform(d, 0, 0, d, 0, 0);
      const los = vlokken.filter(v => v.leven !== Infinity), aantal = Math.min(70, Math.round(B / 14));
      vlokken = los.concat(Array.from({ length: aantal }, () => vlok(tussen(0, B), tussen(0, H), 0, tussen(10, 30), Infinity)));
      alles();
    };
    const stap = nu => {
      if (!inBeeld) { loopt = false; return; }
      const dt = Math.min((nu - vorige) / 1000, 0.05); vorige = nu;
      for (const v of vlokken) {
        v.vy = Math.min(v.vy + 420 * dt, v.leven === Infinity ? 14 + v.m * 3 : 40 + v.m * 12);
        v.vx *= 1 - 1.1 * dt;
        v.x += (v.vx + Math.sin(v.draai * 0.5) * 14) * dt; v.y += v.vy * dt;
        v.draai += v.snel * dt; v.hoek += dt * 0.6; v.leven -= dt;
        if (v.leven === Infinity && v.y > H + 8) { v.y = -8; v.x = tussen(0, B); }
      }
      vlokken = vlokken.filter(v => v.leven > 0 && v.y < H + 10);
      alles(); requestAnimationFrame(stap);
    };
    const plek = (x, y) => { const r = doek.getBoundingClientRect(); return [x - r.left, y - r.top]; };
    const spuit = (x, y, n, kracht) => {
      for (let i = 0; i < n; i++) {
        if (rustig) erbij(vlok(tussen(0, B), tussen(0, H), 0, 0, 1));
        else erbij(vlok(x, y, tussen(-0.75, 0.75) * kracht, -tussen(0.35, 1) * kracht, tussen(4, 8)));
      }
      if (rustig) alles();
    };
    const begroeting = n => spuit(B / 2, H - 20, n, Math.min(900, Math.sqrt(840 * H)));
    vak.querySelectorAll('.foto').forEach(f => f.addEventListener('click', e => spuit(...plek(e.clientX, e.clientY), rustig ? 20 : 70, 380)));
    if (!rustig) vak.addEventListener('pointermove', e => {
      if (e.pointerType !== 'mouse' || e.timeStamp - laatst < 45) return;
      laatst = e.timeStamp; const [x, y] = plek(e.clientX, e.clientY);
      for (let i = 0; i < 2; i++) erbij(vlok(x + tussen(-8, 8), y, tussen(-40, 40), tussen(-60, 10), tussen(1, 2.4)));
    });
    new ResizeObserver(maten).observe(doek); maten();
    if (!rustig) new IntersectionObserver(es => {
      const e = es[es.length - 1]; inBeeld = e.isIntersecting;
      if (inBeeld && !loopt) { loopt = true; vorige = performance.now(); requestAnimationFrame(stap); }
      if (e.intersectionRatio >= 0.4 && !begroet) { begroet = true; begroeting(110); }
    }, { threshold: [0, 0.4] }).observe(vak);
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
