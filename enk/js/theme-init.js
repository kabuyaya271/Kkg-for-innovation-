// Énergie du Nord-Kivu — exécuté tôt, dans le <head>, avant le premier affichage.
// 1) Pose l'apparence (évite l'éclair blanc). 2) Capte la proposition d'installation du navigateur
//    dès qu'elle arrive — elle peut survenir avant le chargement des modules, et serait sinon perdue.
// Fichier externe (et non script en ligne) pour permettre une politique de sécurité CSP stricte.
(function () {
  try {
    var p = localStorage.getItem('enk-theme') || 'auto';
    var sombre = p === 'sombre' || (p === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches);
    document.documentElement.dataset.theme = sombre ? 'sombre' : 'clair';
  } catch (e) { /* navigation privée : apparence par défaut */ }

  // Installation : on garde l'évènement de côté pour que le bouton « Installer » puisse l'utiliser.
  window.__enkInvite = null;
  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault();
    window.__enkInvite = e;
    document.dispatchEvent(new Event('enk-invite'));
  });
  window.addEventListener('appinstalled', function () {
    window.__enkInvite = null;
    document.dispatchEvent(new Event('enk-installee'));
  });

  // Bouton « Réessayer » de la page hors connexion (sans gestionnaire en ligne, pour la CSP).
  addEventListener('DOMContentLoaded', function () {
    var r = document.querySelector('[data-recharger]');
    if (r) r.addEventListener('click', function () { location.reload(); });
  });
})();
