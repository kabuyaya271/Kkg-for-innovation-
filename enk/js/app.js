// Énergie du Nord-Kivu — application web : installation, mises à jour et mode hors connexion.
const $ = (s, r = document) => r.querySelector(s);
const enApplication = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const ios = () => /iPhone|iPad|iPod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
let invite = null; // évènement d'installation proposé par le navigateur (Android, ordinateur)

function bandeau(id, html, classe = '') {
  let b = document.getElementById(id);
  if (!b) { b = document.createElement('div'); b.id = id; document.body.append(b); }
  b.className = `bandeau-app ${classe}`; b.setAttribute('role', 'status'); b.innerHTML = html;
  return b;
}
const fermer = (id) => document.getElementById(id)?.remove();

// ---- Mises à jour ----
// Un formulaire en cours de saisie ? On prévient avant de recharger.
// Seule une frappe du visiteur compte (pas les champs que la page remplit elle-même) ; un envoi remet à zéro.
let tape = false;
addEventListener('input', (e) => { if (e.isTrusted && e.target.matches('input:not([type=radio]):not([type=checkbox]), textarea')) tape = true; }, true);
addEventListener('submit', () => { tape = false; }, true);
const saisieEnCours = () => tape;

function proposerMiseAJour(reg) {
  const b = bandeau('maj-app', `<div><strong>Nouvelle version de l'application disponible.</strong>
    <span>${saisieEnCours() ? 'Terminez ou copiez votre saisie avant de mettre à jour.' : 'La mise à jour prend une seconde.'}</span></div>
    <div class="bandeau-actions"><button class="btn" type="button" data-maj>Mettre à jour</button><button class="btn clair" type="button" data-plus-tard>Plus tard</button></div>`);
  b.querySelector('[data-maj]').addEventListener('click', () => {
    b.querySelector('[data-maj]').disabled = true;
    (reg.waiting || reg.installing)?.postMessage('appliquer-mise-a-jour');
  });
  b.querySelector('[data-plus-tard]').addEventListener('click', () => fermer('maj-app'));
}

async function enregistrer() {
  if (!('serviceWorker' in navigator)) return;
  const local = ['localhost', '127.0.0.1'].includes(location.hostname);
  if (location.protocol !== 'https:' && !local) return;
  const reg = await navigator.serviceWorker.register(new URL('../sw.js', import.meta.url), { scope: new URL('../', import.meta.url).pathname, updateViaCache: 'none' });
  const surveiller = (sw) => sw && sw.addEventListener('statechange', () => {
    if (sw.state === 'installed' && navigator.serviceWorker.controller) proposerMiseAJour(reg);
  });
  if (reg.waiting && navigator.serviceWorker.controller) proposerMiseAJour(reg);
  surveiller(reg.installing);
  reg.addEventListener('updatefound', () => surveiller(reg.installing));
  // Recherche de nouvelle version : à l'ouverture, au retour sur l'onglet, puis toutes les 30 minutes.
  const verifier = () => navigator.onLine && reg.update().catch(() => {});
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') verifier(); });
  setInterval(verifier, 30 * 60 * 1000);
  let recharge = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (recharge || !$('#maj-app')) return; // seul l'onglet qui a demandé la mise à jour recharge tout de suite
    recharge = true; location.reload();
  });
}

// ---- Installation ----
function boutonEntete() {
  const conteneur = $('.entete .conteneur'); if (!conteneur || $('.installer', conteneur)) return;
  const b = document.createElement('button');
  b.type = 'button'; b.className = 'installer'; b.hidden = true;
  b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12m0 0-4.5-4.5M12 15l4.5-4.5M5 19h14"/></svg><span>Installer l\'appli</span>';
  b.addEventListener('click', installer);
  conteneur.insertBefore(b, $('.theme', conteneur));
}
function majBoutons() {
  const visible = !enApplication() && (invite || ios());
  document.querySelectorAll('.installer').forEach((b) => { b.hidden = !visible; });
  document.querySelectorAll('[data-installer]').forEach((a) => { a.closest('li').hidden = enApplication(); });
}
async function installer() {
  if (invite) {
    invite.prompt();
    const { outcome } = await invite.userChoice;
    invite = null; majBoutons();
    if (outcome === 'accepted') return;
  }
  aideInstallation();
}
function aideInstallation() {
  let d = $('#aide-installation');
  if (!d) {
    d = document.createElement('dialog'); d.id = 'aide-installation'; d.className = 'carte aide-installation';
    d.innerHTML = `<h2>Installer l'application ENK</h2>
      <p>L'application s'ouvre comme une appli du téléphone, en plein écran, et se met à jour toute seule. Elle ne prend presque pas de place.</p>
      <h3>Android (Chrome)</h3><ol><li>Touchez le menu <strong>⋮</strong> en haut à droite.</li><li>Choisissez <strong>Installer l'application</strong> ou <strong>Ajouter à l'écran d'accueil</strong>.</li></ol>
      <h3>iPhone ou iPad (Safari)</h3><ol><li>Touchez le bouton <strong>Partager</strong> (carré avec une flèche).</li><li>Choisissez <strong>Sur l'écran d'accueil</strong>, puis <strong>Ajouter</strong>.</li></ol>
      <h3>Ordinateur (Chrome ou Edge)</h3><ol><li>Cliquez sur l'icône d'installation à droite de la barre d'adresse.</li><li>Confirmez avec <strong>Installer</strong>.</li></ol>
      <form method="dialog"><button class="btn">Compris</button></form>`;
    document.body.append(d);
  }
  d.showModal();
}

// ---- Hors connexion ----
function etatReseau() {
  if (navigator.onLine) { fermer('hors-ligne'); return; }
  bandeau('hors-ligne', `<div><strong>Hors connexion.</strong> <span>Les pages déjà consultées restent disponibles. Achats, envois et connexions reprendront avec le réseau.</span></div>`, 'alerte');
}

export function demarrer() {
  boutonEntete();
  const pied = $('.pied-site ul:last-of-type');
  if (pied && !$('[data-installer]', pied)) {
    const li = document.createElement('li');
    li.innerHTML = '<a href="#" data-installer>Installer l\'application</a>';
    li.firstChild.addEventListener('click', (e) => { e.preventDefault(); installer(); });
    pied.append(li);
  }
  addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); invite = e; majBoutons(); });
  addEventListener('appinstalled', () => {
    invite = null; majBoutons();
    bandeau('installee', '<div><strong>Application installée.</strong> <span>Retrouvez ENK sur votre écran d\'accueil.</span></div><div class="bandeau-actions"><button class="btn clair" type="button">OK</button></div>', 'ok')
      .querySelector('button').addEventListener('click', () => fermer('installee'));
  });
  addEventListener('online', etatReseau); addEventListener('offline', etatReseau); etatReseau();
  majBoutons();
  if (enApplication()) document.documentElement.classList.add('en-application');
  enregistrer().catch(() => {});
}
