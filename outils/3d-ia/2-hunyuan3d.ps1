# Hunyuan3D 2 (Tencent) : une photo d'objet -> modèle 3D .glb, dans une page web locale (Gradio).
# Version « mini turbo » en forme seule : 6 Go de mémoire vidéo suffisent, aucune compilation.
# La texture demande 16 Go et une compilation (outils Visual Studio + CUDA) : voir le README officiel.
$ErrorActionPreference = 'Stop'
$dir = "$env:USERPROFILE\outils-3d\Hunyuan3D-2"
if (-not (Test-Path $dir)) { git clone https://github.com/Tencent-Hunyuan/Hunyuan3D-2 $dir }
Set-Location $dir
if (-not (Test-Path .venv)) { py -3.10 -m venv .venv }
.\.venv\Scripts\python -m pip install --upgrade pip
.\.venv\Scripts\python -m pip install torch==2.5.1 torchvision==0.20.1 --index-url https://download.pytorch.org/whl/cu124
.\.venv\Scripts\python -m pip install -r requirements.txt
.\.venv\Scripts\python -m pip install -e .
Write-Host 'Lancement : ouvrir ensuite http://localhost:8080 dans le navigateur (le modèle se télécharge au premier lancement).'
.\.venv\Scripts\python gradio_app.py --model_path tencent/Hunyuan3D-2mini --subfolder hunyuan3d-dit-v2-mini-turbo --disable_tex --low_vram_mode --enable_flashvdm --host 127.0.0.1 --port 8080
