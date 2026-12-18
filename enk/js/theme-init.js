// Énergie du Nord-Kivu — apparence posée avant le premier affichage (évite l'éclair blanc).
// Fichier externe (et non script en ligne) pour permettre une politique de sécurité CSP stricte.
(function () {
  try {
    var p = localStorage.getItem('enk-theme') || 'auto';
    var sombre = p === 'sombre' || (p === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches);
    document.documentElement.dataset.theme = sombre ? 'sombre' : 'clair';
  } catch (e) { /* navigation privée : apparence par défaut */ }
  // Bouton « Réessayer » de la page hors connexion (sans gestionnaire en ligne, pour la CSP).
  addEventListener('DOMContentLoaded', function () {
    var r = document.querySelector('[data-recharger]');
    if (r) r.addEventListener('click', function () { location.reload(); });
  });
})();
