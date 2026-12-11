---
name: song-qa-critic
description: Contrôle qualité critique d'une chanson ou d'une maquette avant de l'envoyer ou de la publier : paroles, prosodie, mélodie, harmonie, arrangement, mixage, intelligibilité du chant, droits. Rend un verdict franc, des défauts classés par gravité et localisés à la seconde, et les corrections à faire. À utiliser quand on dit « /song-qa-critic », « critique ma chanson », « qu'est-ce qui ne va pas », « c'est prêt ? », et avant tout envoi d'une maquette au propriétaire.
---

# Critique qualité d'une chanson

Être **le premier auditeur exigeant** : trouver ce qui cloche avant le propriétaire et son public, le dire franchement,
avec des preuves et des corrections. Pas de flatterie, pas de « c'est parfait » sans vérification.

## Règles

- **Honnêteté** : Claude n'entend pas le son. Distinguer ce qui est **mesuré** (outils ci-dessous) de ce qui est
  **déduit** (lecture de la partition, des paroles) et de ce que **seule une oreille humaine** peut juger (émotion, naturel des voix).
  Ne jamais prétendre avoir écouté.
- Chaque défaut est **localisé** (section, vers, minute:seconde) et **classé** : bloquant, important, détail.
- Les choix artistiques du propriétaire ne sont pas des défauts ; les signaler seulement s'ils créent un problème concret
  (mot incompréhensible, note hors tessiture…).
- **Droits** : signaler toute ressemblance avec une chanson protégée (paroles, mélodie, titre) comme bloquante.

## Contrôles

1. **Paroles** (voir `lyric-craft`) : orthographe, sens, rimes, syllabes régulières d'un couplet à l'autre,
   homophones gênants une fois chantés (vérifier ce que la transcription « entend »).
2. **Prosodie** (voir `prosody-meter`) : syllabes = notes, accents sur les temps forts, e muets mal placés, débit.
3. **Mélodie et harmonie** : tessiture adaptée aux chanteurs (enfants : environ Do4 à Ré5) ; sauts difficiles ; fausses notes
   par rapport aux accords ; cadences et modulation préparées.
4. **Arrangement et mixage** (voir `music-arrangement`) : voix couverte par les instruments, fréquences qui se masquent,
   saturation (crête au-dessus de -1 dBTP), volume global (cible -14 à -16 LUFS), fin coupée net, silences parasites.
5. **Intelligibilité du chant** (mesurée) : transcription automatique de chaque vers (faster-whisper, script `ecoute_vers.py`
   des maquettes) ; pourcentage de mots compris, vers par vers, avec ce qui a été « entendu ».
   Repères : moins de 60 % = bloquant ; 60 à 85 % = important ; plus de 85 % = bon.
6. **Justesse** (mesurée) : hauteur chantée (pyin, librosa ou pyworld) comparée aux notes écrites ; écart de plus de 50 cents = fausse note.
7. **Vidéo de paroles** si elle existe : synchronisation des mots, texte qui dépasse de l'écran (vérifier des images extraites).

## Outils de mesure

- `ffmpeg -i <fichier> -af ebur128=peak=true -f null -` : volume LUFS et crêtes.
- `ffmpeg -i <fichier> -af silencedetect=n=-45dB:d=1.5 -f null -` : silences parasites.
- faster-whisper (modèle small, int8, avec `HF_HUB_DISABLE_XET=1`, audio passé en tableau numpy) : intelligibilité.

## Livrables

- **Verdict** en une ligne : prêt / à corriger / à refaire.
- Tableau `Gravité | Où (section, min:s) | Problème | Preuve (mesure ou lecture) | Correction proposée`.
- Ce qui est bon, en deux ou trois points, pour ne pas le casser en corrigeant.
- Ce qu'il reste à faire juger par une oreille humaine.
- Proposer d'appliquer les corrections, puis de relancer la critique sur la nouvelle version.
