// Énergie du Nord-Kivu — apparence claire ou sombre, au choix du visiteur.
// « Automatique » suit le réglage du téléphone ou de l'ordinateur. Le choix est gardé dans le
// navigateur et appliqué à toutes les pages ; un petit script dans <head> l'applique avant
// l'affichage pour éviter un éclair blanc.
const CLE = 'enk-theme';
const CHOIX = [
  { id: 'auto', nom: 'Automatique', aide: "selon l'appareil" },
  { id: 'clair', nom: 'Clair', aide: '' },
  { id: 'sombre', nom: 'Sombre', aide: '' },
];
const ICONES = {
  clair: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4.5"/><path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8"/></svg>',
  sombre: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z"/></svg>',
  auto: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><path d="M12 3.5a8.5 8.5 0 0 1 0 17z" class="plein"/></svg>',
};
const sombreSysteme = matchMedia('(prefers-color-scheme: dark)');

export function preference() {
  try { const p = localStorage.getItem(CLE); return CHOIX.some((c) => c.id === p) ? p : 'auto'; } catch { return 'auto'; }
}
export function appliquer() {
  const p = preference();
  const sombre = p === 'sombre' || (p === 'auto' && sombreSysteme.matches);
  document.documentElement.dataset.theme = sombre ? 'sombre' : 'clair';
  let meta = document.querySelector('meta[name="theme-color"]');
  if (!meta) { meta = document.createElement('meta'); meta.name = 'theme-color'; document.head.append(meta); }
  meta.content = sombre ? '#0D1520' : '#FFFFFF';
  document.querySelectorAll('.theme').forEach(majBouton);
}
export function choisir(p) {
  try { localStorage.setItem(CLE, p); } catch { /* navigation privée : le choix vaut pour cette page */ }
  appliquer();
}

function majBouton(boite) {
  const p = preference(), c = CHOIX.find((x) => x.id === p);
  const btn = boite.querySelector('.theme-btn');
  btn.innerHTML = ICONES[p];
  btn.setAttribute('aria-label', `Apparence : ${c.nom.toLowerCase()}. Changer l'apparence`);
  btn.title = `Apparence : ${c.nom}`;
  boite.querySelectorAll('[role=menuitemradio]').forEach((b) => b.setAttribute('aria-checked', String(b.dataset.theme === p)));
}

// Bouton d'apparence de l'en-tête et son petit menu de trois choix.
export function selecteur() {
  const boite = document.createElement('div');
  boite.className = 'theme';
  boite.innerHTML = `<button type="button" class="theme-btn" aria-haspopup="menu" aria-expanded="false"></button>
    <div class="theme-menu" role="menu" aria-label="Apparence" hidden>
      ${CHOIX.map((c) => `<button type="button" role="menuitemradio" data-theme="${c.id}">${ICONES[c.id]}<span>${c.nom}${c.aide ? `<small>${c.aide}</small>` : ''}</span></button>`).join('')}
    </div>`;
  const btn = boite.querySelector('.theme-btn'), menu = boite.querySelector('.theme-menu');
  const items = () => [...menu.querySelectorAll('[role=menuitemradio]')];
  const ouvrir = (oui, focus = true) => {
    menu.hidden = !oui; btn.setAttribute('aria-expanded', String(oui));
    if (oui && focus) (items().find((b) => b.getAttribute('aria-checked') === 'true') || items()[0]).focus();
  };
  btn.addEventListener('click', () => ouvrir(menu.hidden));
  menu.addEventListener('click', (e) => {
    const b = e.target.closest('[role=menuitemradio]'); if (!b) return;
    choisir(b.dataset.theme); ouvrir(false); btn.focus();
  });
  menu.addEventListener('keydown', (e) => {
    const l = items(), i = l.indexOf(document.activeElement);
    if (e.key === 'ArrowDown') { e.preventDefault(); l[(i + 1) % l.length].focus(); }
    if (e.key === 'ArrowUp') { e.preventDefault(); l[(i - 1 + l.length) % l.length].focus(); }
    if (e.key === 'Escape') { ouvrir(false); btn.focus(); }
    if (e.key === 'Tab') ouvrir(false, false);
  });
  document.addEventListener('click', (e) => { if (!boite.contains(e.target)) ouvrir(false, false); });
  majBouton(boite);
  return boite;
}

sombreSysteme.addEventListener('change', () => { if (preference() === 'auto') appliquer(); });
// Même choix dans tous les onglets ouverts du site.
addEventListener('storage', (e) => { if (e.key === CLE) appliquer(); });
appliquer();
