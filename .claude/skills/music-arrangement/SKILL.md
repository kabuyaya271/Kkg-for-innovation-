---
name: music-arrangement
description: Arranger une chanson : choisir les instruments et le rôle de chacun par section (accompagnement, contre-chant, solo), écrire la grille d'accords avec ses basses, les rythmes d'accompagnement, les nuances, les transitions et modulations, puis produire une maquette instrumentale avec guide mélodique. À utiliser quand on dit « /music-arrangement », « arrange ma chanson », « quels instruments mettre », « fais l'orchestration », « fais-moi la musique de ma chanson ».
---

# Arrangement musical

Habiller la mélodie du propriétaire : **qui joue quoi, quand et comment**, pour soutenir la voix sans la couvrir.

## Règles

- La mélodie, les accords et les consignes du propriétaire (cahier musical, partition) priment. Ce qui est déduit,
  par exemple une grille d'accords tirée de la mélodie, est **signalé comme déduit**.
- Pas de reprise d'un arrangement ou d'une mélodie protégés ; mélodies traditionnelles du domaine public autorisées.
- La voix d'abord : pendant le chant, les instruments restent sous la voix (registre, volume, densité) et éviter
  les instruments dans la même tessiture qu'elle ; ils prennent la lumière dans les intros, ponts et solos.
- Répondre en français, notes en solfège français, accords en notation anglaise (C, G/B, Am7…).

## Méthode

1. **Base** : tempo, mesure, tonalité, structure (voir `song-structure`), tessiture des voix.
2. **Harmonie** : grille d'accords par mesure, avec basses et renversements pour des lignes de basse qui marchent
   (C – G/B – Am). Préparer les modulations par la dominante de la nouvelle tonalité (ex. A7sus4 → A7 pour aller en ré).
3. **Rôles** par section :
   - **pulsation** (piano main gauche, basse, guitare) ;
   - **couleur** (arpèges, nappes de cordes, harpe, glockenspiel) ;
   - **contre-chant** (violon, violoncelle, flûte) dans les silences de la voix ;
   - **solo** (intro, interlude, pont).
4. **Rythmes d'accompagnement** : motif par instrument (arpège en noires, strumming bas-bas-bas/haut, blanches tenues, pizzicato).
5. **Intensité** : entrée progressive des instruments ; nuances par section (p → ff) ; ralenti ou point d'orgue à la fin.
6. **Tableau par instrument** : `Instrument | Couplets | Refrain | Solo / pont | Final`, avec les notes clés (ex. « Do2 (2) – Sol2 (2) »).

## Maquette audio

- Synthèse locale et gratuite (numpy, ffmpeg), avec les timbres de piano, flûte, cordes, guitare, basse et percussions
  déjà utilisés pour les maquettes précédentes : sorties `accomp.wav` (avec la flûte guide qui joue la mélodie) et
  `inst.wav` (sans guide), plus `paroles.json` (minutage des syllabes) pour le chant et la vidéo.
- Mixage : la voix ou le guide devant ; creux d'égalisation des instruments vers 1,8 et 3,5 kHz ; compression
  sidechain des instruments sous la voix ; normalisation à -15 LUFS.
- Envoyer d'abord l'instrumental avec le guide, pour que le propriétaire valide **avant** les voix et la vidéo.
- Pour un rendu réaliste, préparer le guide et la fiche de `song-brief` pour Suno, ACE-Step ou de vrais musiciens.

## Livrables

- Fiche d'arrangement : grille d'accords, tableau par instrument, nuances et transitions.
- Maquette `<titre>-guide-melodie.m4a`, envoyée au propriétaire avec les repères de temps de chaque section.
