---
name: song-brief
description: Rédiger le brief d'une chanson (tempo, tonalité, structure mesure par mesure, voix, instruments, grille d'accords, mots-clés de style, paroles balisées) à partir des paroles, d'une partition ou d'un cahier musical du propriétaire. À utiliser quand on dit « /song-brief », « fais le brief de la chanson », « prépare la chanson pour Suno / ACE-Step / des chanteurs ».
---

# Brief de chanson

Transformer les éléments fournis (paroles, PDF de partition ou de cahier musical, idées) en **un brief prêt à l'emploi** :
à coller dans Suno (« Cover » ou création), ACE-Step, ou à remettre à de vrais chanteurs et musiciens.

## Règles

- **Fidélité** : tempo, tonalité, structure, notes et accords donnés par le propriétaire priment. Ce qui manque est déduit
  (ex. grille d'accords tirée de la mélodie) et **signalé comme déduit**.
- **Droits** : paroles et mélodies du propriétaire, ou du domaine public uniquement. Jamais de paroles ni de mélodie protégées,
  jamais « dans le style de <artiste> » ni de voix d'une personne réelle.
- Répondre en français ; les mots-clés de style sont donnés **en anglais** (Suno et ACE-Step les comprennent mieux).
- Rappeler, si une plateforme est visée, de vérifier ses conditions de droits avant une publication commerciale.

## Contenu du brief

1. **Fiche** : titre ; genre et ambiance ; tempo (BPM), mesure, tonalité et modulations ; durée estimée
   (mesures × temps × 60 / BPM) ; tessiture du chant.
2. **Voix** : qui chante quoi (soliste, chœur, adulte, enfants, duo) par section.
3. **Instruments** : rôle de chacun par section.
4. **Structure** : tableau `Mesures | Partie | Ce qui se passe`.
5. **Grille d'accords** par section (accords avec basses : `G/B`, `C/E`…).
6. **Mots-clés de style** : une ligne en anglais, au plus 200 caractères (limite du champ Style de Suno).
7. **Paroles balisées** : `[Intro]`, `[Verse 1]`, `[Chorus]`, `[Bridge]`, `[Instrumental]`, `[Final Chorus]`, `[Outro]`,
   avec la voix entre tirets (ex. `[Verse 1 - enfant soliste]`).

## Livrables

- Le brief en Markdown dans la réponse, prêt à copier.
- Le même contenu dans un fichier `<titre>-brief.txt` du dossier de travail de la session (scratchpad), envoyé au propriétaire.
- Si une maquette audio existe déjà (guide mélodique joué à la flûte sur l'orchestre), la joindre : c'est elle qu'on
  téléverse dans Suno « Upload audio → Cover » pour garder la mélodie.

## Exemple de ligne de style

`children's choir, French Christmas song, bright innocent kids voices, solo flute, piano, acoustic guitar, pizzicato violin, 108 BPM, C major, magical, warm, festive`
