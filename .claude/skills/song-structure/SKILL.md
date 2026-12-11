---
name: song-structure
description: Construire ou vérifier la structure d'une chanson à partir de paroles : découpage en sections (intro, couplets, refrain, pont, solo, final), nombre de mesures, syllabes par vers et place des notes tenues, minutage, courbe d'intensité, modulations. À utiliser quand on dit « /song-structure », « structure ma chanson », « combien de mesures pour ce couplet », « mes paroles tiennent-elles dans la mélodie ».
---

# Structure de chanson

Avant toute maquette, poser **le squelette** de la chanson : quelles sections, dans quel ordre, combien de mesures,
comment chaque vers tient dans ses mesures. Ce squelette sert ensuite à `song-brief` (brief pour Suno, ACE-Step ou des chanteurs)
et à la maquette audio.

## Règles

- Les choix du propriétaire (ordre des sections, tempo, tonalité, durées notées) priment. Toute proposition est
  **signalée comme proposition**, pas imposée.
- Paroles et mélodies du propriétaire ou du domaine public uniquement ; s'inspirer d'un esprit, jamais copier une chanson protégée.
- Répondre en français, notes en solfège français (Do, Ré, Mi…).

## Méthode

1. **Lire les paroles** et repérer les sections : couplets (texte qui avance), refrain (texte qui revient), pont, final.
2. **Compter les syllabes chantées** de chaque vers, à la française : e muets prononcés devant consonne et en fin de vers chanté
   (« clo-ches », « sou-ri-re »), élisions devant voyelle (« Brill' u-ne »), diérèses possibles (« ci-el ») signalées.
   Signaler les vers d'un même couplet dont le nombre de syllabes diffère de plus de 2 : ils ne tiendront pas sur la même mélodie.
3. **Choisir la carrure** : vers de 6 à 9 syllabes, 2 mesures de 4/4 par vers ; 10 à 14 syllabes, 2 à 3 mesures.
   Sections de 8 ou 16 mesures. La syllabe finale de chaque vers prend une note tenue (blanche ou plus).
4. **Placer les accents** : syllabes accentuées (fin de mot) sur les temps forts 1 et 3 ; croches pour les syllabes rapides.
5. **Minutage** : durée d'une section = mesures × temps par mesure × 60 / BPM. Donner le début de chaque section en min:s.
6. **Intensité** : courbe de nuances par section (p, mp, mf, f, ff), entrées et sorties des instruments.
   Modulation éventuelle (souvent +1 ton) au dernier refrain, préparée par l'accord de dominante de la nouvelle tonalité.

## Livrables

- Un tableau `Section | Mesures | Début (min:s) | Vers et syllabes | Nuance | Voix / instruments`.
- Pour chaque vers : le nombre de syllabes, sa répartition (croches, noires, note tenue) et ce qu'il faut ajuster
  (élision, mot à raccourcir, mesure à ajouter), en le présentant comme une proposition au propriétaire.
- Durée totale de la chanson.
- Le même contenu dans un fichier `<titre>-structure.txt` du dossier de travail de la session (scratchpad), envoyé au propriétaire.
  Si la structure est validée, proposer d'enchaîner avec `song-brief`.
