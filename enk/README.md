# Énergie du Nord-Kivu — prototype du site

Prototype statique (sans serveur) du site d'ENK : site public et trois espaces connectés.
Ouvrir avec `python3 -m http.server` depuis la racine du dépôt, puis `http://localhost:8000/enk/`.

| Page | Contenu |
| --- | --- |
| `index.html` | Accueil : démarches, pannes en cours, signalement sans compte, zones, bureaux |
| `client.html` | Espace client : connexion par code SMS, compteurs, achat de crédit, panne, branchement, connexions |
| `employes.html` | Intranet : connexion en deux étapes + lieu de travail, modules filtrés selon le poste |
| `candidats.html` | Recrutement : code + consentement, offres, candidature, suppression du dossier |
| `confidentialite.html` | Résumé des trois politiques de confidentialité |

- `js/config.js` : coordonnées, zones, matrice des habilitations par poste, comptes de démonstration.
- `js/commun.js` : en-tête, pied de page, codes à usage unique simulés, sessions, journal de connexion.

## Démonstration

- Les codes de vérification s'affichent à l'écran au lieu d'être envoyés par SMS.
- Comptes employés : `EMP-0101` (direction), `EMP-0412` (clientèle), `EMP-0520` (technicien),
  `EMP-0633` (RH), `EMP-0007` (sécurité). Mot de passe : `demo`.
- Un appareil personnel, ou une connexion hors du bureau sans VPN, ferme les modules sensibles.
- Données, offres, pannes et personnes : fictives. Tout est stocké dans le navigateur.

## Avant une mise en ligne

- Faire confirmer par ENK les adresses et numéros de `js/config.js` (`verifie: false`) : ils viennent d'une recherche par assistant IA.
- Compléter les champs entre crochets (tarif, adresse du siège, chiffres des tableaux de bord).
- Remplacer la simulation par un vrai serveur : envoi de SMS, comptes, base de données, paiement mobile money.
