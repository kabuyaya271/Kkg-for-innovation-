---
name: tester-site
description: Vérifier le site KKG (et le jeu jeu-foot/) dans un vrai navigateur avant de publier : aucune erreur JavaScript, la maquette 3D se charge, la visite à pied marche, l'affichage tient sur téléphone et sur ordinateur. À utiliser avant tout commit qui touche le site, ou quand on dit « teste le site », « vérifie que ça marche », « regarde s'il y a des bugs ».
---

# Tester le site avant publication

Chromium et Playwright sont préinstallés (`require('playwright')` marche partout, `chromium.launch()` sans options). Ne jamais réinstaller Playwright.

## 1. Servir le site

Depuis la racine du dépôt :

```
setsid python3 -m http.server 8000 >/dev/null 2>&1 &
```

(le relancer s'il est tombé). Pages : `/index.html`, `/projet.html?id=<id>`, `/panier.html`, `/sur-mesure.html`, `/studio.html`, `/admin.html`, et le jeu `/jeu-foot/`.

## 2. Vérifier dans un navigateur headless

Script Playwright type : charger la page, capturer `pageerror` et les `console` de type `error`, attendre le chargement de la 3D, prendre une capture. Lancer avec le navigateur logiciel :

```
chromium.launch({ args: ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'] })
```

Points à contrôler :
- **Zéro erreur** dans `pageerror` et la console.
- **Maquette 3D** : le `#chargement` disparaît, le modèle s'affiche.
- **Visite à pied** : piloter via `window.__visite` si exposé ; vérifier qu'on peut avancer, franchir l'entrée, monter l'escalier.
- **Jeu** (`jeu-foot/`) : créer un joueur, lancer le match, aucune erreur ; tester menu, paramètres, pause.
- **Responsive** : refaire en portrait (ex. 400×860) et en paysage (960×540). Pas de débordement horizontal.

Captures `deviceScaleFactor: 2` pour ce qu'une personne regarde.

## 3. Pour le jeu, lancer aussi les tests du moteur

```
cd jeu-foot && node tests/simulation.js
```

Doit afficher « OK : profils, déterminisme… ».

## Rappel

Ne publier (commit sur `claude/youthful-hypatia-bbeeea`) qu'après un test propre. Signaler honnêtement toute erreur restante plutôt que de la masquer.
