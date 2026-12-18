# Énergie du Nord-Kivu — prototype du site

Prototype statique (sans serveur) du site d'ENK : site public et trois espaces connectés.
Ouvrir avec `python3 -m http.server` depuis la racine du dépôt, puis `http://localhost:8000/enk/`.

| Page | Contenu |
| --- | --- |
| `index.html` | Accueil : démarches, pannes en cours, signalement sans compte, zones, bureaux |
| `client.html` | Espace client : connexion par code SMS, compteurs, achat de crédit, panne, branchement, connexions |
| `employes.html` | Intranet : connexion en deux étapes + lieu de travail, modules filtrés selon le poste |
| `candidats.html` | Recrutement : code + consentement, offres, candidature, suppression du dossier |
| `abonnement.html` | Demande d'abonnement : type, lieu, demandeur vérifié par code, suivi jusqu'à la mise en service |
| `service-client.html` | Service client : aide rapide, requêtes (aide, réclamation, suggestion, fraude anonyme…), suivi et satisfaction |
| `confidentialite.html` | Résumé des trois politiques de confidentialité |

- `js/config.js` : coordonnées, zones, matrice des habilitations par poste, comptes de démonstration.
- `js/abonnes.js` : base des abonnés de démonstration (120 abonnés fictifs) et recherche au fil de la frappe.
- `js/coordination.js` : présence, messagerie, demandes d'aide et d'accord, supervision, cellule de crise.
- `js/decisions.js` : décisions sur le personnel (recrutement, prestataires, sanctions, suspension, licenciement, mutation, promotion) et délégations de pouvoir.
- `js/tarif.js` : prix du kWh en dollars, bureau de change ENK (CDF ↔ USD) et conseils de change selon l'opérateur mobile money.
- `js/guichet.js` et `js/guichet-agent.js` : demandes d'abonnement et requêtes, côté public et côté intranet (module « Service client et abonnements »).
- `js/commun.js` : en-tête, pied de page, codes à usage unique simulés, sessions, journal de connexion.

## Démonstration

- Les codes de vérification s'affichent à l'écran au lieu d'être envoyés par SMS.
- Comptes employés : `EMP-0101` (direction), `EMP-0412` (clientèle), `EMP-0520` (technicien),
  `EMP-0633` (RH), `EMP-0007` (sécurité). Mot de passe : `demo`.
- Espace client : des abonnés fictifs à essayer sont proposés sous le formulaire (téléphone ou compteur). Un numéro inconnu peut être rattaché à un compteur de la base (accepté tout de suite en démonstration, vérifié par un agent en service réel). Aucun nom n'est affiché avant la vérification du code.
- Intranet, module « Dossiers clients » : recherche au fil de la frappe (nom, n° de client, de compteur ou de téléphone), limitée à la zone de l'agent ; chaque dossier ouvert est journalisé.
- Coordination et crise : ouvrez deux onglets avec deux comptes (par ex. `EMP-0520` technicien et `EMP-0330` centre de conduite) pour dialoguer, demander un renfort, convoquer ou rejoindre une cellule de crise (`EMP-0101`, `EMP-0215`, `EMP-0330`, `EMP-0007` peuvent convoquer).
- Décisions RH : `EMP-0215` (responsable) ouvre un dossier, `EMP-0633` (RH) contrôle, `EMP-0880` (finances) donne son avis, `EMP-0101` (direction) décide, `EMP-0007` (sécurité) ferme les accès ; l'agent concerné reçoit la notification et peut répondre.
- Tarif et change : le kWh est vendu en dollars ; le client paie en USD ou en CDF au taux ENK (2 500 CDF = 1 USD). `EMP-0880` (finances) propose un nouveau tarif ou des taux d'opérateurs dans « Finances et achats », `EMP-0101` (direction) les valide.
- Service client et abonnements : déposez une demande sur `abonnement.html` ou `service-client.html` (zone Butembo), puis traitez-la dans l'intranet avec `EMP-0412` (clientèle) ; le refus d'un abonnement demande `EMP-0215` (responsable). Le demandeur suit l'avancement avec sa référence.
- Un appareil personnel, ou une connexion hors du bureau sans VPN, ferme les modules sensibles.
- Données, offres, pannes et personnes : fictives. Tout est stocké dans le navigateur.

## Avant une mise en ligne

- Faire confirmer par ENK les adresses et numéros de `js/config.js` (`verifie: false`) : ils viennent d'une recherche par assistant IA.
- Tarif Ménage monophasé relevé sur un reçu ENK (0,33 USD le kWh hors TVA, TVA 16 %) : faire confirmer les autres catégories (triphasé, commerce, industrie) et relever les taux des bureaux de change M-Pesa, Orange Money et Airtel Money.
- Faire fixer par ENK les frais de raccordement, les délais des étapes d'abonnement et les délais de réponse du service client (`js/config.js`), ainsi que les horaires du centre d'appels.
- Compléter les champs entre crochets ( adresse du siège, chiffres des tableaux de bord).
- La base des abonnés doit rester sur le serveur : le navigateur ne reçoit que la réponse à une recherche autorisée, jamais la liste complète.
- Décisions RH : faire fixer par ENK le seuil de dépense du responsable et le délai de confirmation d'une suspension (`js/config.js`), et valider les circuits avec un juriste.
- Coordination : serveur de messagerie en temps réel, audio à faible débit (WebRTC), pont téléphonique et SMS de secours pour les personnes hors ligne.
- Remplacer la simulation par un vrai serveur : envoi de SMS, comptes, base de données, paiement mobile money.

## Application web et mises à jour

- Le site s'installe comme une application (Android, iPhone, ordinateur) : bouton « Installer l'appli » dans l'en-tête quand le navigateur le permet, sinon lien « Installer l'application » dans le pied de page avec la marche à suivre.
- Pages, styles et scripts sont servis réseau d'abord : une version publiée s'affiche à la visite suivante, sans vider de cache. Hors connexion ou sur réseau lent (plus de 4 s), la dernière copie gardée s'affiche ; une page jamais ouverte affiche `hors-ligne.html`.
- Publier une mise à jour : modifier les fichiers, lancer `python3 enk/outils/nouvelle-version.py`, committer et pousser sur `main`. Les onglets et applications ouverts affichent « Nouvelle version disponible · Mettre à jour » (vérification à l'ouverture, au retour sur l'appli et toutes les 30 minutes).
- Icônes : `images/icone-*.png`, générées depuis `images/logo-enk.png`.
