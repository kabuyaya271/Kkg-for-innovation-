# Sécurité — application web ENK (prototype)

Ce document résume l'audit de sécurité du prototype, les tests d'intrusion menés, les
corrections apportées, et les limites inhérentes à une application **sans serveur** (site
statique GitHub Pages). Il est destiné à l'équipe technique d'ENK et au prestataire qui
raccordera le site aux vrais systèmes.

Dernier audit : 18 décembre 2026.

## 1. Modèle de menace

Le prototype n'a pas de serveur : tout s'exécute dans le navigateur, et les données de
démonstration sont gardées en local (`localStorage`). Les risques réels se classent ainsi :

1. **Injection de code dans la page (XSS)** — la vraie surface d'attaque : des données saisies
   (nom, message, requête, note…) sont réaffichées. Si elles ne sont pas neutralisées, un
   attaquant peut faire exécuter du code chez un agent qui ouvre la fiche. **Traité, voir §2–3.**
2. **Vol de session / usurpation** — en production, tout contrôle d'accès doit être refait côté
   serveur. Le prototype simule les connexions ; voir §5.
3. **Détournement d'affichage (clickjacking), fuite d'adresse (referrer), chargement de
   ressources étrangères** — réduits par la politique CSP et les en-têtes, voir §3.

## 2. Test d'intrusion XSS (automatisé)

Un test (`enk/outils/` côté développement, via navigateur réel) injecte une charge d'attaque
`<img src=q onerror=…>` / `<xss-marker>` dans **tous** les champs texte de toutes les données
stockées (requêtes, abonnements, messages de coordination, demandes d'aide, dossiers RH,
délégations, notes internes, coordonnées GPS), puis ouvre chaque écran agent et vérifie :

- qu'aucun script ne s'exécute (compteur `window.__XSS`, aucune boîte `alert`) ;
- qu'aucun élément injecté n'est créé (`<xss-marker>`, `<img src=q>` absents) ;
- que la charge reste affichée **comme du texte**.

Résultat après corrections : **aucune exécution** sur l'ensemble des écrans.

## 3. Corrections et renforcements appliqués

- **Échappement systématique.** Toute donnée réaffichée passe par `esc()`
  (`&amp; < > " '`). Revue de code : confirmé sur tous les écrans (service client,
  abonnements, coordination, cellule de crise, décisions RH, annuaire, espace client).
  Les retours à la ligne sont convertis en `<br>` **après** échappement.
- **Faille corrigée — lien GPS d'une demande d'abonnement.** Les coordonnées étaient
  insérées telles quelles dans un lien ; une valeur falsifiée pouvait injecter du code. Elles
  sont désormais **forcées en nombres** ; le lien n'apparaît que si les deux sont valides.
- **Politique de sécurité du contenu (CSP) stricte** sur chaque page :
  `script-src 'self'` + l'**empreinte sha256** du script de la page. Un script injecté (même
  en ligne) est refusé par le navigateur. Également : `object-src 'none'`, `base-uri 'self'`,
  `form-action 'self'`, images `'self' data:`, polices limitées à Google Fonts, et seul OpenStreetMap autorisé en cadre (carte de la demande d'abonnement).
  Les empreintes sont recalculées automatiquement à chaque publication
  (`enk/outils/nouvelle-version.py`) : elles ne peuvent pas devenir obsolètes.
- **Aucun script ni gestionnaire d'événement en ligne.** Le script d'apparence est externalisé
  (`js/theme-init.js`) et les `onclick` ont été retirés, pour permettre la CSP stricte.
- **Liens externes** ouverts dans un nouvel onglet : `rel="noopener noreferrer"`
  (contre le détournement d'onglet). `referrer` en `strict-origin-when-cross-origin`.
- **Robustesse.** La lecture du stockage est protégée (`try/catch`) et le rendu tolère les
  enregistrements incomplets, pour qu'une donnée corrompue ne bloque pas un écran.
- **Aucun secret** (clé, mot de passe) dans le dépôt.

## 4. Limites que la CSP en balise (méta) ne peut pas couvrir

GitHub Pages ne permet pas de définir d'en-têtes HTTP. Certaines protections ne s'activent donc
**que** derrière un vrai serveur ou un CDN (Cloudflare, Netlify…) en production :

- `X-Frame-Options` / `frame-ancestors` (anti-clickjacking) ;
- `Strict-Transport-Security` (HSTS) ;
- `X-Content-Type-Options: nosniff` de façon garantie.

À mettre en place lors de la mise en production.

## 5. Limites inhérentes au prototype (à refaire côté serveur)

Ces points **ne sont pas des failles du prototype** mais des simplifications assumées ; ils
doivent être traités par le vrai système :

- **Tout le contrôle d'accès est côté navigateur.** Un utilisateur peut modifier son propre
  `localStorage` (solde, requêtes, dossiers). En production : authentification, habilitations
  et données **côté serveur**, le navigateur n'affichant que ce que le serveur autorise.
- **Le code de vérification (OTP) est simulé et affiché à l'écran.** En production : envoi réel
  par SMS, usage unique, expiration, limitation des tentatives.
- **Base d'abonnés fictive.** Aucune donnée réelle.
- **Numéros du centre d'appels non vérifiés** (fournis par un tiers) — à confirmer par ENK.
- **Paiements simulés.** Aucune transaction réelle ; les bordereaux portent la mention
  « démonstration, non valable ».

## 6. Rejouer les tests

```bash
cd depot
python3 -m http.server 8765      # servir le site
# puis, avec un navigateur sans interface, exécuter les scripts de test du poste de développement
```

Après toute modification du site : `python3 enk/outils/nouvelle-version.py` (met à jour la
version hors connexion **et** les empreintes CSP), puis vérifier dans un navigateur qu'aucune
violation CSP n'apparaît dans la console.
