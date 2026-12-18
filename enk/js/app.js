// Énergie du Nord-Kivu — application web : installation, mises à jour et mode hors connexion.
const $ = (s, r = document) => r.querySelector(s);
const enApplication = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const ios = () => /iPhone|iPad|iPod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
// L'évènement d'installation est capté très tôt par theme-init.js : on le récupère ici.
let invite = (typeof window !== 'undefined' && window.__enkInvite) || null;
function quelNavigateur() {
  const ua = navigator.userAgent;
  if (/Edg\//.test(ua)) return 'edge';
  if (/OPR\//.test(ua)) return 'opera';
  if (/SamsungBrowser\//.test(ua)) return 'samsung';
  if (ios()) return 'ios';
  if (/Firefox\//.test(ua)) return 'firefox';
  if (/Chrome\//.test(ua)) return 'chrome';
  if (/Safari\//.test(ua)) return 'safari';
  return 'autre';
}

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
  // Toujours visible tant que l'appli n'est pas installée : si le navigateur propose l'installation
  // directe, le bouton la lance ; sinon il affiche la marche à suivre.
  const visible = !enApplication();
  document.querySelectorAll('.installer').forEach((b) => { b.hidden = !visible; });
  document.querySelectorAll('[data-installer]').forEach((a) => { a.closest('li').hidden = enApplication(); });
}
async function installer() {
  if (invite) {
    invite.prompt();
    const { outcome } = await invite.userChoice;
    invite = null; majBoutons();
    if (outcome === 'accepted') return;
    return; // refusée : on n'ouvre pas la fenêtre d'aide par-dessus
  }
  aideInstallation();
}
const ETAPES_NAV = {
  chrome: ['Google Chrome (ordinateur)', ['Cliquez sur l\'icône d\'installation <strong>⊕</strong> (ou l\'écran avec une flèche) à droite de la barre d\'adresse.', 'Ou ouvrez le menu <strong>⋮</strong> puis <strong>Installer Énergie du Nord-Kivu…</strong>', 'Confirmez avec <strong>Installer</strong>.']],
  edge: ['Microsoft Edge (ordinateur)', ['Ouvrez le menu <strong>···</strong> en haut à droite.', 'Choisissez <strong>Applications</strong> puis <strong>Installer ce site en tant qu\'application</strong>.', 'Confirmez avec <strong>Installer</strong>.']],
  opera: ['Opera (ordinateur)', ['Ouvrez le menu, puis cherchez <strong>Installer</strong> (icône dans la barre d\'adresse).', 'Confirmez l\'installation.']],
  samsung: ['Samsung Internet (Android)', ['Touchez le menu <strong>☰</strong> en bas.', 'Choisissez <strong>Ajouter la page à</strong> puis <strong>Écran d\'accueil</strong>.']],
  android: ['Android (Chrome)', ['Touchez le menu <strong>⋮</strong> en haut à droite.', 'Choisissez <strong>Installer l\'application</strong> ou <strong>Ajouter à l\'écran d\'accueil</strong>.', 'Confirmez avec <strong>Installer</strong>.']],
  ios: ['iPhone ou iPad (Safari)', ['Touchez le bouton <strong>Partager</strong> (le carré avec une flèche vers le haut).', 'Faites défiler et choisissez <strong>Sur l\'écran d\'accueil</strong>.', 'Touchez <strong>Ajouter</strong> en haut à droite.']],
};
function aideInstallation() {
  const nav = quelNavigateur();
  const cle = nav === 'chrome' && /Android/i.test(navigator.userAgent) ? 'android' : nav;
  const principal = ETAPES_NAV[cle];
  const nonPris = nav === 'firefox' || nav === 'safari';
  const bloc = (titre, etapes) => `<h3>${titre}</h3><ol>${etapes.map((s) => `<li>${s}</li>`).join('')}</ol>`;
  let d = $('#aide-installation');
  if (d) d.remove();
  d = document.createElement('dialog'); d.id = 'aide-installation'; d.className = 'carte aide-installation';
  d.innerHTML = `<h2>Installer l'application ENK</h2>
    <p>L'application s'ouvre comme une appli du téléphone ou de l'ordinateur, en plein écran, et se met à jour toute seule. Elle ne prend presque pas de place.</p>
    ${nonPris ? `<div class="note or">Votre navigateur (${nav === 'firefox' ? 'Firefox' : 'Safari'} sur ordinateur) n'installe pas ce type d'application. Ouvrez le site dans <strong>Chrome</strong> ou <strong>Microsoft Edge</strong> pour l'installer${nav === 'safari' ? ', ou utilisez un iPhone/iPad' : ''}.</div>` : ''}
    ${principal ? bloc(principal[0], principal[1]) : ''}
    <details><summary>Autres appareils</summary>
      ${cle !== 'android' ? bloc('Android (Chrome)', ETAPES_NAV.android[1]) : ''}
      ${cle !== 'ios' ? bloc('iPhone ou iPad (Safari)', ETAPES_NAV.ios[1]) : ''}
      ${cle !== 'chrome' && cle !== 'edge' ? bloc('Ordinateur (Chrome ou Edge)', ETAPES_NAV.chrome[1]) : ''}
    </details>
    <form method="dialog"><button class="btn">Compris</button></form>`;
  document.body.append(d);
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
  // L'évènement d'installation est capté tôt par theme-init.js ; on réagit quand il arrive ou si l'app est installée.
  document.addEventListener('enk-invite', () => { invite = window.__enkInvite; majBoutons(); });
  addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); invite = e; majBoutons(); });
  const annonceInstallee = () => {
    invite = null; majBoutons();
    bandeau('installee', '<div><strong>Application installée.</strong> <span>Retrouvez ENK sur votre écran d\'accueil ou votre bureau.</span></div><div class="bandeau-actions"><button class="btn clair" type="button">OK</button></div>', 'ok')
      .querySelector('button').addEventListener('click', () => fermer('installee'));
  };
  document.addEventListener('enk-installee', annonceInstallee);
  addEventListener('appinstalled', annonceInstallee);
  addEventListener('online', etatReseau); addEventListener('offline', etatReseau); etatReseau();
  majBoutons();
  if (enApplication()) document.documentElement.classList.add('en-application');
  enregistrer().catch(() => {});
}
