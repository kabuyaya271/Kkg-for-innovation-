// Énergie du Nord-Kivu — éléments communs : en-tête, pied de page, codes à usage unique,
// sessions et journal de connexion. Prototype sans serveur : tout reste dans le navigateur.
import { SOCIETE, BUREAUX } from './config.js';

export const $ = (s, el = document) => el.querySelector(s);
export const $$ = (s, el = document) => [...el.querySelectorAll(s)];
export const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const dateFr = (d) => new Date(d).toLocaleString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });

const LIENS = [
  ['index.html', 'Accueil'],
  ['abonnement.html', 'Abonnement'],
  ['service-client.html', 'Service client'],
  ['index.html#pannes', 'Pannes'],
  ['candidats.html', 'Recrutement'],
  ['employes.html', 'Espace employés'],
  ['client.html', 'Espace client', 'btn-nav'],
];

import { selecteur } from './theme.js';

export function habiller({ demo = true } = {}) {
  const page = location.pathname.split('/').pop() || 'index.html';
  const entete = document.createElement('header');
  entete.className = 'entete';
  entete.innerHTML = `<div class="conteneur">
    <a class="logo" href="index.html"><img src="images/logo-enk.png" alt="ENK"><span>${esc(SOCIETE.nom)}</span></a>
    <nav class="nav" aria-label="Navigation principale">${LIENS.map(([h, t, c]) =>
      `<a href="${h}"${c ? ` class="${c}"` : ''}${h === page ? ' aria-current="page"' : ''}>${esc(t)}</a>`).join('')}</nav>
  </div>`;
  entete.querySelector('.conteneur').append(selecteur());
  document.body.prepend(entete);
  if (demo) {
    const b = document.createElement('div');
    b.className = 'demo';
    b.textContent = "Prototype de démonstration : aucune donnée réelle. Les codes de vérification s'affichent à l'écran au lieu d'être envoyés par SMS.";
    document.body.prepend(b);
  }
  const pied = document.createElement('footer');
  pied.className = 'pied-site';
  pied.innerHTML = `<div class="conteneur">
    <div class="grille">
      <div><h3>${esc(SOCIETE.nom)}</h3><p>${esc(SOCIETE.slogan)}<br>Butembo · Beni ville · Lubero · Beni territoire</p></div>
      ${BUREAUX.map((b) => `<div><h3>${esc(b.nom)} — ${esc(b.ville)}</h3><ul>${b.telephones.map((t) =>
        `<li><a href="tel:${t.replace(/\s/g, '')}">${esc(t)}</a></li>`).join('')}<li>${esc(b.precision)}</li></ul></div>`).join('')}
      <div><h3>Vos espaces</h3><ul><li><a href="client.html">Espace client</a></li><li><a href="employes.html">Espace employés</a></li>
        <li><a href="candidats.html">Espace candidats</a></li>
        <li><a href="abonnement.html">Demande d'abonnement</a></li><li><a href="service-client.html">Service client</a></li><li><a href="confidentialite.html">Politique de confidentialité</a></li></ul></div>
    </div>
    <div class="bas">ENK ne vous demandera jamais votre code PIN mobile money. Centre d'appels : numéros des bureaux ci-dessus (à confirmer).</div>
    <div class="signature">
      <img src="images/generation-python-96.webp" srcset="images/generation-python-96.webp 1x, images/generation-python-192.webp 2x" width="64" height="64" alt="Logo de Génération Python" loading="lazy" decoding="async">
      <p><span>Conception et réalisation</span><strong>Génération <b>Python</b></strong><small>Groupe de développeurs · Butembo</small></p>
    </div>
  </div>`;
  document.body.append(pied);
  // Animations chargées après le contenu de la page (le module de la page a fini de s'exécuter).
  import('./animations.js').then((m) => m.animer()).catch(() => {});
  // Application web : installation, mises à jour, hors connexion.
  import('./app.js').then((m) => m.demarrer()).catch(() => {});
}

// ---- Appareil et journal de connexion ----
export function appareil() {
  const ua = navigator.userAgent;
  const os = /Android/i.test(ua) ? 'Android' : /iPhone|iPad/i.test(ua) ? 'iOS' : /Windows/i.test(ua) ? 'Windows' : /Mac OS/i.test(ua) ? 'macOS' : /Linux/i.test(ua) ? 'Linux' : 'Autre';
  const nav = /Edg\//.test(ua) ? 'Edge' : /Firefox\//.test(ua) ? 'Firefox' : /Chrome\//.test(ua) ? 'Chrome' : /Safari\//.test(ua) ? 'Safari' : 'Navigateur';
  return `${os} · ${nav}`;
}

const CLE_JOURNAL = 'enk-journal';
export function journal() { try { return JSON.parse(localStorage.getItem(CLE_JOURNAL)) || []; } catch { return []; } }
export function noter(entree) {
  const j = journal();
  j.unshift({ date: new Date().toISOString(), appareil: appareil(), ...entree });
  localStorage.setItem(CLE_JOURNAL, JSON.stringify(j.slice(0, 200)));
}
export function dernieresConnexions(compte, n = 5) {
  return journal().filter((e) => e.compte === compte && e.resultat === 'réussie').slice(0, n);
}

// ---- Code à usage unique (simulé) ----
const codes = {};
export function envoyerCode(destinataire, zoneAffichage) {
  const code = String(Math.floor(100000 + Math.random() * 900000));
  codes[destinataire] = { code, expire: Date.now() + 5 * 60 * 1000 };
  if (zoneAffichage) {
    zoneAffichage.className = 'note info';
    zoneAffichage.innerHTML = `Démonstration : le code envoyé à <strong>${esc(masquer(destinataire))}</strong> est <strong>${code}</strong>. Valable 5 minutes.`;
  }
  return code;
}
export function verifierCode(destinataire, saisi) {
  const c = codes[destinataire];
  if (!c) return 'Demandez d’abord un code.';
  if (Date.now() > c.expire) return 'Ce code a expiré. Demandez-en un nouveau.';
  if (c.code !== saisi) return 'Code incorrect.';
  delete codes[destinataire];
  return null;
}
export function masquer(v) {
  if (v.includes('@')) { const [a, d] = v.split('@'); return `${a.slice(0, 2)}•••@${d}`; }
  const chiffres = v.replace(/\D/g, '');
  return `•• ••• •• ${chiffres.slice(-2)}`;
}

// Six cases de code : avance automatique, collage accepté.
export function casesCode(conteneur) {
  conteneur.innerHTML = Array.from({ length: 6 }, (_, i) =>
    `<input inputmode="numeric" maxlength="1" aria-label="Chiffre ${i + 1}" autocomplete="${i ? 'off' : 'one-time-code'}">`).join('');
  const cases = $$('input', conteneur);
  cases.forEach((c, i) => {
    c.addEventListener('input', () => { c.value = c.value.replace(/\D/g, '').slice(0, 1); if (c.value && cases[i + 1]) cases[i + 1].focus(); });
    c.addEventListener('keydown', (e) => { if (e.key === 'Backspace' && !c.value && cases[i - 1]) cases[i - 1].focus(); });
    c.addEventListener('paste', (e) => {
      const t = (e.clipboardData.getData('text') || '').replace(/\D/g, '').slice(0, 6);
      if (t.length) { e.preventDefault(); t.split('').forEach((ch, k) => { if (cases[k]) cases[k].value = ch; }); cases[Math.min(t.length, 5)].focus(); }
    });
  });
  return () => cases.map((c) => c.value).join('');
}

// ---- Session (onglet en cours) ----
export const session = {
  lire: (espace) => { try { return JSON.parse(sessionStorage.getItem('enk-' + espace)); } catch { return null; } },
  ouvrir: (espace, data) => sessionStorage.setItem('enk-' + espace, JSON.stringify({ ...data, debut: new Date().toISOString() })),
  fermer: (espace) => {
    const s = session.lire(espace);
    if (s) noter({ compte: s.compte, espace, resultat: 'déconnexion', detail: 'volontaire' });
    sessionStorage.removeItem('enk-' + espace);
  },
};

export const ARCS = `<svg class="arcs" aria-hidden="true" viewBox="0 0 420 220"><ellipse cx="210" cy="110" rx="200" ry="90" fill="none" stroke="#64D230" stroke-width="14"/><ellipse cx="210" cy="110" rx="165" ry="66" fill="none" stroke="#6CBEEA" stroke-width="8"/></svg>`;
