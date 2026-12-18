#!/usr/bin/env python3
"""Prépare une nouvelle version de l'application ENK.

À lancer après chaque modification du site, avant le commit :
    python3 enk/outils/nouvelle-version.py

- met la date et l'heure dans VERSION (sw.js) : les onglets ouverts proposent « Mettre à jour » ;
- refait la liste des fichiers gardés pour le mode hors connexion (pages, styles, scripts, images).
"""
from datetime import datetime
from pathlib import Path
import re

RACINE = Path(__file__).resolve().parent.parent
SW = RACINE / 'sw.js'

def fichiers():
    liste = ['./']
    liste += sorted(p.name for p in RACINE.glob('*.html'))
    liste += ['manifest.webmanifest']
    for dossier, motif in (('css', '*.css'), ('js', '*.js'), ('images', '*')):
        liste += sorted(f'{dossier}/{p.name}' for p in (RACINE / dossier).glob(motif) if p.is_file())
    return liste

def main():
    texte = SW.read_text(encoding='utf-8')
    version = datetime.now().strftime('%Y-%m-%d.%H%M')
    texte = re.sub(r"const VERSION = '[^']*';", f"const VERSION = '{version}';", texte, count=1)
    bloc = 'const FICHIERS = [\n' + ''.join(f"  '{f}',\n" for f in fichiers()) + '];'
    texte = re.sub(r'const FICHIERS = \[.*?\];', bloc, texte, count=1, flags=re.S)
    SW.write_text(texte, encoding='utf-8')
    print(f'Version {version} · {len(fichiers())} fichiers pour le mode hors connexion.')

if __name__ == '__main__':
    main()
