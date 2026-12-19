# MapAnything (Meta) : photos ou vidéo d'un lieu -> reconstruction 3D (nuage de points, caméras), page web locale.
# Pour un usage commercial, choisir le modèle « facebook/map-anything-apache » (Apache 2.0) dans l'application,
# pas « facebook/map-anything » (licence non commerciale).
$ErrorActionPreference = 'Stop'
$dir = "$env:USERPROFILE\outils-3d\map-anything"
if (-not (Test-Path $dir)) { git clone https://github.com/facebookresearch/map-anything.git $dir }
Set-Location $dir
if (-not (Test-Path .venv)) { py -3.12 -m venv .venv }
.\.venv\Scripts\python -m pip install --upgrade pip
.\.venv\Scripts\python -m pip install torch torchvision --index-url https://download.pytorch.org/whl/cu124
.\.venv\Scripts\python -m pip install -e ".[gradio]"
Write-Host 'Lancement de l''application : l''adresse locale s''affiche ci-dessous (à ouvrir dans le navigateur).'
.\.venv\Scripts\python scripts/gradio_app.py
