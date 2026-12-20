// Énergie du Nord-Kivu — service worker de l'application web.
//
// Mises à jour sans souci :
// - Pages, styles et scripts : le réseau d'abord, avec revalidation auprès du serveur. Dès qu'une
//   nouvelle version est publiée, elle s'affiche à la visite suivante, sans vider de cache.
// - Hors connexion (ou réseau trop lent), la dernière copie gardée s'affiche.
// - Quand ce fichier change (VERSION), l'application propose « Mettre à jour » aux onglets ouverts.
// Après une modification du site : python3 enk/outils/nouvelle-version.py (met VERSION et la liste à jour).

const VERSION = '2026-12-20.1900';
const CACHE = `enk-${VERSION}`;
const POLICES = 'enk-polices';
const DELAI_RESEAU_MS = 4000; // au-delà, on sert la copie gardée et la mise à jour continue en fond

// FICHIERS-DEBUT (liste générée par outils/nouvelle-version.py)
const FICHIERS = [
  './',
  'abonnement.html',
  'candidats.html',
  'client.html',
  'confidentialite.html',
  'employes.html',
  'hors-ligne.html',
  'index.html',
  'service-client.html',
  'manifest.webmanifest',
  'css/enk.css',
  'js/abonnes.js',
  'js/animations.js',
  'js/app.js',
  'js/commun.js',
  'js/config.js',
  'js/coordination.js',
  'js/decisions.js',
  'js/guichet-agent.js',
  'js/guichet.js',
  'js/tarif.js',
  'js/theme-init.js',
  'js/theme.js',
  'images/apple-touch-icon.png',
  'images/favicon-48.png',
  'images/generation-python-192.webp',
  'images/generation-python-96.webp',
  'images/icone-192.png',
  'images/icone-512.png',
  'images/icone-masquable-512.png',
  'images/logo-enk.png',
];
// FICHIERS-FIN

self.addEventListener('install', (e) => {
  // Fichier par fichier : un fichier manquant n'empêche pas l'installation.
  e.waitUntil(caches.open(CACHE).then((c) => Promise.all(FICHIERS.map((f) =>
    fetch(new Request(f, { cache: 'reload' })).then((r) => r.ok && c.put(f, r)).catch(() => {})))));
});

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    const noms = await caches.keys();
    await Promise.all(noms.filter((n) => n.startsWith('enk-') && n !== CACHE && n !== POLICES).map((n) => caches.delete(n)));
    await self.clients.claim();
  })());
});

self.addEventListener('message', (e) => {
  if (e.data === 'appliquer-mise-a-jour') self.skipWaiting();
  if (e.data === 'version' && e.source) e.source.postMessage({ version: VERSION });
});

async function reseauDabord(req, navigation) {
  const cache = await caches.open(CACHE);
  const garde = await cache.match(req, { ignoreSearch: navigation });
  // Une requête de navigation ne peut pas être recopiée avec des options : on repart de son adresse.
  const reseau = (navigation ? fetch(req.url, { cache: 'no-cache', credentials: 'same-origin' }) : fetch(req, { cache: 'no-cache' }))
    .then(async (r) => {
      // Une réponse redirigée ne peut pas servir une navigation : on la recopie proprement.
      if (navigation && r.redirected) r = new Response(await r.blob(), { status: r.status, statusText: r.statusText, headers: r.headers });
      if (r.ok && (r.type === 'basic' || r.type === 'default')) cache.put(req, r.clone());
      return r;
    });
  reseau.catch(() => {}); // évite une erreur non traitée si la copie gardée a déjà été servie
  try {
    if (!garde) return await reseau;
    // Réseau lent : on sert la copie gardée, la nouvelle version remplit le cache pour la prochaine fois.
    return await Promise.race([reseau, new Promise((ok) => setTimeout(() => ok(garde), DELAI_RESEAU_MS))]);
  } catch {
    if (garde) return garde;
    if (navigation) return (await cache.match('hors-ligne.html')) || Response.error();
    return Response.error();
  }
}

async function policeEnCache(req) {
  const cache = await caches.open(POLICES);
  const garde = await cache.match(req);
  if (garde) return garde;
  const r = await fetch(req);
  if (r.ok || r.type === 'opaque') cache.put(req, r.clone());
  return r;
}

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin === location.origin && url.pathname.startsWith(new URL('./', location).pathname)) {
    e.respondWith(reseauDabord(req, req.mode === 'navigate'));
  } else if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    e.respondWith(policeEnCache(req).catch(() => Response.error()));
  }
});
