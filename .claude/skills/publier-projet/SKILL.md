---
name: publier-projet
description: Ajouter ou mettre à jour un projet de maison sur le site KKG for Innovation (catalogue, maquette 3D, images). À utiliser quand on dit « mets ce projet sur le site », « publie la villa… », « ajoute la maison… au catalogue », ou qu'on veut mettre à jour le prix/les images/la maquette d'un projet existant.
---

# Publier un projet sur le site KKG

Site statique (GitHub Pages). Un projet = une entrée dans `data/projets.json` + des images dans `images/` + une maquette `.glb` dans `modeles/`. La visionneuse `js/viewer.js` et la visite à pied `js/visite.js` les lisent.

## 1. Préparer la maquette GLB (si fournie en Blender)

Exporter en gardant les repères de visite (propriétés personnalisées → `userData`), puis **toujours** compresser avec ces options exactes (sinon les repères `visite-…` sont supprimés et la visite disparaît) :

```
npx -y @gltf-transform/cli@4.5.1 optimize entree.glb modeles/<id>.glb \
  --compress meshopt --texture-compress webp --texture-size 1024 \
  --join false --flatten false --palette false --simplify false --instance false --prune false
```

Viser moins de ~3 Mo. La visionneuse décode Meshopt.

Conventions des maquettes visitables : voir `specs/002-visite-interieure/plan.md` (`sol-…` sols marchables, `porte-…`/`decor-…` traversables, `visite-depart`, `visite-entree-N`/`visite-dedans-N`, `visite-piece-N` avec `libelle` et `niveau`). Un escalier se fait avec une rampe invisible `sol-escalier` + marches `decor-marche`.

## 2. Images

`images/<id>-<vue>.jpg` (ex. `villa-amani-aerienne.jpg`, `-facade`, `-sejour`…). JPEG, viser 1600 px de large, qualité ~4 (ffmpeg `-q:v 4`). La première image sert de couverture.

## 3. Entrée dans `data/projets.json`

C'est une **liste** d'objets. Copier une entrée existante et adapter. Clés :
`id` (kebab-case, = base des fichiers), `statut` ('en-vente' | 'exemple'), `exemple` (bool), `titre`, `categorie`, `style`, `resume`, `description`, `prix` (nombre, USD), `surface`, `chambres`, `sallesDeBain`, `etages`, `terrain`, `budgetEstime`, `delaiConstruction`, `vedette` (bool), `nouveau` (bool), `caracteristiques` (liste), `inclus` (liste), `modele`, `modeleGLB` (`modeles/<id>.glb`), `images` (liste de chemins), `lienPaiement`.

## 4. Vérifier puis publier

1. Lancer le skill **tester-site** (ou `python3 -m http.server 8000` + test Playwright mobile) : aucune erreur JS, la maquette se charge, la visite fonctionne.
2. Commiter sur la branche de travail `claude/youthful-hypatia-bbeeea` (jamais sur `main` directement). Message en français.
3. **Ne pas** ouvrir de pull request sauf demande explicite du propriétaire.

## Règles

- Ne jamais committer de secret ni les livrables privés cotés (PDF/DXF, plans détaillés) : le dépôt est public.
- Maquettes publiées : uniquement des éléments **CC0** (Poly Haven, ambientCG). Pas de modèle tiers sous licence restrictive.
- Ne pas copier le plan d'un tiers ; les images et plans fournis par le propriétaire sont sa propriété.
