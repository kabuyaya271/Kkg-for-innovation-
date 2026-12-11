---
name: pub-video
description: Fabriquer une vidéo de pub ou de vœux pour KKG for Innovation (visite d'une maison, plan 3D en maquette coupée, ambiance de nuit décorée, carte animée) avec voix off, musique et coordonnées. À utiliser quand on dit « fais une pub », « une vidéo pour WhatsApp/Instagram », « une vidéo de vœux », « montre la villa en vidéo ». Pour une vidéo pédagogique (tuto), même méthode avec des diapositives à la place du rendu 3D.
---

# Vidéo KKG (pub, vœux, tuto)

Tout en local, 100 % gratuit : **Blender** (EEVEE) pour la 3D, **Piper** pour la voix, **FFmpeg** pour le montage, décors **CC0** (Poly Haven, ambientCG). Rendu vertical **1080×1920** pour WhatsApp, statuts, Instagram, TikTok.

## Outils (préinstallés dans l'environnement cloud)

- `blender`, `ffmpeg`, `numpy`, Piper (`python3 -m piper`).
- Assets CC0 : `python3 outils/bibliotheque-3d/telecharger.py chercher|matiere|polyhaven <id>` (Poly Haven + ambientCG).
- Voix Piper (dans le scratchpad de session, à retélécharger au besoin depuis huggingface.co/rhasspy/piper-voices) : `fr_FR-siwis-medium` (femme), `fr_FR-tom-medium` (homme), `en_US-ryan-medium` (anglais).

## Formats de vidéo possibles

- **Visite filmée** : caméra qui parcourt la maison, plans enchaînés, 2 voix en dialogue.
- **Plan 3D « maquette coupée »** : maison vue de dessus en biais, murs coupés à ~2,3 m, pièces meublées, petits personnages et une voiture (style plan 3D des réseaux).
- **Ambiance de nuit / vœux** : maison éclairée la nuit, guirlandes émissives, carte de fin.

## Méthode

1. **Scène Blender** : partir de la maquette du projet (GLB ou script `construire()`). Matières et meubles réalistes via `polyhaven/ameliorer.py` (`ameliorer({...})`) et `meubles.remplacer()`. Nuit = ciel sombre (`ciel_degrade`) + lampes chaudes + `eevee.use_bloom`. EEVEE `taa_render_samples` 16–24, ombres douces.
2. **Rendu CPU en 3 tranches parallèles** (la machine a ~4 cœurs), ~10 s/image à 1080×1920 :
   `for r in 1:120 121:240 241:360; do blender -b -noaudio --python scene.py -- out anim $r & done; wait`
3. **Voix** : `python3 -m piper -m <voix>.onnx -f ligne.wav` ; « KKG for Innovation » se prononce **en anglais** (voix `en_US-ryan`, texte « K. K. G. for Innovation »).
4. **Montage FFmpeg** : empiler images → vidéo ; incruster marque en haut, bandeau de contacts en bas, sous-titres = **exactement** le texte prononcé, carte de fin. Audio : voix placées au bon temps (`adelay`) + instrumental baissé sous la voix (`sidechaincompress`), `loudnorm`.

## Coordonnées à afficher (depuis js/config.js — source de vérité)

- WhatsApp / téléphone : **+243 975 465 965**
- E-mail : **kkgforbusiness@gmail.com**
- Site : **kabuyaya271.github.io/Kkg-for-innovation-**
- Kinshasa, République Démocratique du Congo

## Règles

- Décors et modèles publiés : **CC0 uniquement**. Pas d'extrait, de musique, de logo ou de marque tiers.
- Ne pas recréer un produit existant précis (un jeu, une vidéo) : s'en inspirer, le refaire avec les éléments de KKG.
- Vidéos et images des clients = données privées : ne rien publier sans l'accord du client.
- Livrer la vidéo au propriétaire (SendUserFile). Ne l'ajouter au dossier `publicite/` et au site qu'avec son accord explicite.
