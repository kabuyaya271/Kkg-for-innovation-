#!/usr/bin/env python3
"""Prépare une nouvelle version de l'application ENK.

À lancer après chaque modification du site, avant le commit :
    python3 enk/outils/nouvelle-version.py

- met la date et l'heure dans VERSION (sw.js) : les onglets ouverts proposent « Mettre à jour » ;
- refait la liste des fichiers gardés pour le mode hors connexion (pages, styles, scripts, images) ;
- recalcule l'empreinte (sha256) de chaque script en ligne et l'inscrit dans la politique de
  sécurité CSP de sa page, pour qu'aucun script injecté ne puisse s'exécuter.
"""
from datetime import datetime
from pathlib import Path
import base64
import hashlib
import re

RACINE = Path(__file__).resolve().parent.parent
SW = RACINE / 'sw.js'

# Politique de sécurité du contenu, commune à toutes les pages sauf la liste des empreintes de script.
CSP_BASE = ("default-src 'self'; base-uri 'self'; object-src 'none'; "
            "script-src 'self'{hashes}; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; "
            "font-src https://fonts.gstatic.com; img-src 'self' data:; connect-src 'self'; "
            "frame-src https://www.openstreetmap.org; manifest-src 'self'; worker-src 'self'; form-action 'self'")

def empreintes(html):
    """sha256 (base64) de chaque <script> en ligne (sans attribut src), comme le calcule le navigateur."""
    res = []
    for m in re.finditer(r'<script(?![^>]*\bsrc=)[^>]*>(.*?)</script>', html, re.S):
        h = base64.b64encode(hashlib.sha256(m.group(1).encode('utf-8')).digest()).decode()
        res.append(f"'sha256-{h}'")
    return res

def maj_csp():
    pages = 0
    for f in RACINE.glob('*.html'):
        html = f.read_text(encoding='utf-8')
        if 'Content-Security-Policy' not in html:
            continue
        hs = empreintes(html)
        contenu = CSP_BASE.format(hashes=''.join(' ' + h for h in hs))
        html2 = re.sub(r'(<meta http-equiv="Content-Security-Policy" content=")[^"]*(">)',
                       lambda mm: mm.group(1) + contenu + mm.group(2), html, count=1)
        if html2 != html:
            f.write_text(html2, encoding='utf-8'); pages += 1
    return pages

def fichiers():
    liste = ['./']
    liste += sorted(p.name for p in RACINE.glob('*.html'))
    liste += ['manifest.webmanifest']
    for dossier, motif in (('css', '*.css'), ('js', '*.js'), ('images', '*')):
        liste += sorted(f'{dossier}/{p.name}' for p in (RACINE / dossier).glob(motif) if p.is_file())
    return liste

def main():
    pages = maj_csp()  # d'abord la CSP : elle modifie les pages, donc leur empreinte pour le cache
    texte = SW.read_text(encoding='utf-8')
    version = datetime.now().strftime('%Y-%m-%d.%H%M')
    texte = re.sub(r"const VERSION = '[^']*';", f"const VERSION = '{version}';", texte, count=1)
    bloc = 'const FICHIERS = [\n' + ''.join(f"  '{f}',\n" for f in fichiers()) + '];'
    texte = re.sub(r'const FICHIERS = \[.*?\];', bloc, texte, count=1, flags=re.S)
    SW.write_text(texte, encoding='utf-8')
    print(f'Version {version} · {len(fichiers())} fichiers hors connexion · CSP mise à jour sur {pages} pages.')

if __name__ == '__main__':
    main()
