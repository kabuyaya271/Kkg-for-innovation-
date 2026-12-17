// Énergie du Nord-Kivu — animations de l'interface : bouton magnétique, projecteur qui suit le
// curseur, cartes inclinables, apparition au défilement, barre de navigation collante.
// Règles : rien n'est caché si le script ne se charge pas ; tout est coupé si la personne a
// demandé moins d'animations ; les effets liés à la souris sont ignorés sur écran tactile.
const reduit = matchMedia('(prefers-reduced-motion: reduce)').matches;
const souris = matchMedia('(hover: hover) and (pointer: fine)').matches;
// Les espaces connectés (intranet, espace client) changent leur contenu sans cesse : on n'y anime pas.
const horsEspaces = (el) => !el.closest('.espace, #vue-connexion, dialog');

// ---- Sticky Nav : barre compacte et ombrée au défilement, masquée en descendant, rappelée en remontant ----
function navCollante() {
  const nav = document.querySelector('.entete');
  if (!nav) return;
  let dernier = scrollY, attente = false;
  const maj = () => {
    const y = scrollY;
    nav.classList.toggle('defile', y > 12);
    const descend = y > dernier + 4, monte = y < dernier - 4;
    if (!reduit && y > 320 && descend && !nav.contains(document.activeElement)) nav.classList.add('cachee');
    else if (monte || y <= 320) nav.classList.remove('cachee');
    dernier = y; attente = false;
  };
  addEventListener('scroll', () => { if (!attente) { attente = true; requestAnimationFrame(maj); } }, { passive: true });
  nav.addEventListener('focusin', () => nav.classList.remove('cachee'));
  maj();
}

// ---- Scroll Reveal : les blocs apparaissent en glissant quand ils entrent à l'écran ----
function apparitions() {
  if (reduit || !('IntersectionObserver' in window)) return;
  const cibles = [...document.querySelectorAll('main section h2, .services a, .zone, #liste-bureaux .carte, .tarif-jour, .faq details, .page-grille .bloc, .cote .carte, .suivi, .texte h2')]
    .filter(horsEspaces);
  const montrer = (el) => {
    if (!el.classList.contains('revele') || el.classList.contains('visible')) return;
    vus.unobserve(el); el.classList.add('visible');
    // Une fois apparu, l'élément retrouve son comportement normal (utile pour les cartes inclinables).
    setTimeout(() => { el.classList.remove('revele', 'visible'); el.style.removeProperty('--retard'); }, 900 + parseInt(el.style.getPropertyValue('--retard') || 0, 10));
  };
  const vus = new IntersectionObserver((entrees) => {
    entrees.forEach((e) => { if (e.isIntersecting) montrer(e.target); });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
  // Saut direct plus bas (ancre, touche Fin) : tout ce qui est déjà passé au-dessus apparaît aussi.
  let attente = false;
  addEventListener('scroll', () => {
    if (attente) return; attente = true;
    requestAnimationFrame(() => {
      attente = false;
      document.querySelectorAll('.revele:not(.visible)').forEach((el) => { if (el.getBoundingClientRect().top < innerHeight) montrer(el); });
    });
  }, { passive: true });
  cibles.forEach((el) => {
    // Décalage en cascade entre éléments voisins d'une même grille.
    const freres = [...el.parentElement.children].filter((x) => cibles.includes(x));
    el.style.setProperty('--retard', `${Math.min(freres.indexOf(el), 5) * 70}ms`);
    el.classList.add('revele');
    vus.observe(el);
  });
}

// ---- Magnetic Button : les boutons principaux sont attirés par le curseur ----
function boutonsMagnetiques() {
  if (reduit || !souris) return;
  document.querySelectorAll('.hero .btn, .page-tete .btn, .nav .btn-nav, .tarif-jour .btn, [data-magnetique]').forEach((b) => {
    const force = 0.28, max = 10;
    b.classList.add('magnetique');
    b.addEventListener('pointermove', (e) => {
      const r = b.getBoundingClientRect();
      const dx = Math.max(-max, Math.min(max, (e.clientX - r.left - r.width / 2) * force));
      const dy = Math.max(-max, Math.min(max, (e.clientY - r.top - r.height / 2) * force));
      b.style.transform = `translate(${dx}px, ${dy}px)`;
    });
    b.addEventListener('pointerleave', () => { b.style.transform = ''; });
  });
}

// ---- Cursor Spotlight : un halo lumineux suit le curseur sur les bandeaux verts ----
function projecteur() {
  if (reduit || !souris) return;
  document.querySelectorAll('.hero, .page-tete, .panneau').forEach((zone) => {
    zone.classList.add('projecteur');
    zone.addEventListener('pointermove', (e) => {
      const r = zone.getBoundingClientRect();
      zone.style.setProperty('--mx', `${e.clientX - r.left}px`);
      zone.style.setProperty('--my', `${e.clientY - r.top}px`);
      zone.classList.add('allume');
    });
    zone.addEventListener('pointerleave', () => zone.classList.remove('allume'));
  });
}

// ---- Tilt Card : les cartes s'inclinent vers le curseur, avec un reflet ----
function cartesInclinables() {
  if (reduit || !souris) return;
  document.querySelectorAll('.services a, .zone, #liste-bureaux .carte, .faq details, [data-incliner]').forEach((c) => {
    if (!horsEspaces(c)) return;
    const max = 6;
    c.classList.add('inclinable');
    c.addEventListener('pointermove', (e) => {
      const r = c.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
      c.style.transform = `perspective(800px) rotateX(${(0.5 - py) * max}deg) rotateY(${(px - 0.5) * max}deg) translateY(-2px)`;
      c.style.setProperty('--gx', `${px * 100}%`); c.style.setProperty('--gy', `${py * 100}%`);
    });
    c.addEventListener('pointerleave', () => { c.style.transform = ''; });
  });
}

export function animer() {
  navCollante();
  apparitions();
  boutonsMagnetiques();
  projecteur();
  cartesInclinables();
}
