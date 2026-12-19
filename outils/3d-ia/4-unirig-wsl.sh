#!/usr/bin/env bash
# UniRig : squelette (et pondération de la peau) automatique pour un personnage 3D (.glb, .fbx, .obj).
# Ses scripts sont en bash et ses dépendances (spconv, flash-attn) s'installent mal sous Windows :
# on passe par WSL (Ubuntu dans Windows), qui voit la carte NVIDIA.
#   Une fois, dans PowerShell (administrateur) : wsl --install -d Ubuntu-22.04   puis redémarrer.
#   Ensuite, dans Ubuntu :  bash 4-unirig-wsl.sh
# Utilisation après installation (dans ~/outils-3d/UniRig, avec « source .venv/bin/activate ») :
#   bash launch/inference/generate_skeleton.sh --input perso.glb --output perso_squelette.fbx
#   bash launch/inference/generate_skin.sh --input perso_squelette.fbx --output perso_peau.fbx
#   bash launch/inference/merge.sh --source perso_peau.fbx --target perso.glb --output perso_anime.glb
set -euo pipefail
nvidia-smi >/dev/null || { echo "La carte NVIDIA n'est pas visible dans WSL : mettre à jour le pilote NVIDIA sous Windows."; exit 1; }
sudo apt-get update && sudo apt-get install -y git python3.11 python3.11-venv python3.11-dev build-essential
mkdir -p ~/outils-3d && cd ~/outils-3d
[ -d UniRig ] || git clone https://github.com/VAST-AI-Research/UniRig
cd UniRig
[ -d .venv ] || python3.11 -m venv .venv
source .venv/bin/activate
python -m pip install --upgrade pip
python -m pip install torch==2.5.1 torchvision==0.20.1 --index-url https://download.pytorch.org/whl/cu124
python -m pip install -r requirements.txt
python -m pip install spconv-cu124
python -m pip install torch_scatter torch_cluster -f https://data.pyg.org/whl/torch-2.5.1+cu124.html --no-cache-dir
python -m pip install numpy==1.26.4
echo "UniRig est installé. Essai : bash launch/inference/generate_skeleton.sh --input examples/giraffe.glb --output results/giraffe_skeleton.fbx"
