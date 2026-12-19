# Outils 3D par IA (sur le PC Windows avec carte NVIDIA)

Cinq outils pour passer d'une photo ou d'un lieu réel à une scène 3D exploitable dans Blender, puis sur le site.
Ils tournent **sur le PC** (carte graphique NVIDIA RTX). Le serveur cloud de Claude n'a pas de carte graphique.

| Rôle      | Outil            | À quoi il sert pour KKG                                               | Script                     |
|-----------|------------------|------------------------------------------------------------------------|----------------------------|
| scène     | **Blender MCP**  | Claude pilote Blender : construire, éclairer, rendre une maison        | `1-blender-mcp.ps1`        |
| matière   | **Poly Haven**   | Textures, ciels HDRI et objets gratuits (CC0), via Blender MCP         | inclus dans Blender MCP    |
| objets    | **Hunyuan3D 2**  | Une photo d'objet (meuble, lampe, statue) → modèle 3D `.glb`           | `2-hunyuan3d.ps1`          |
| lieu      | **MapAnything**  | Plusieurs photos ou une vidéo d'un terrain, d'une rue → nuage de points 3D | `3-mapanything.ps1`    |
| squelette | **UniRig**       | Poser un squelette sur un personnage 3D pour l'animer (visite, pub)    | `4-unirig-wsl.sh`          |

## Avant de commencer (une seule fois)

Dans PowerShell :

```powershell
winget install --id Git.Git -e
winget install --id Python.Python.3.10 -e      # Hunyuan3D
winget install --id Python.Python.3.12 -e      # MapAnything
winget install --id BlenderFoundation.Blender -e
nvidia-smi                                     # doit afficher la carte et sa mémoire (Go)
```

Puis lancer les scripts depuis ce dossier, dans l'ordre :
`powershell -ExecutionPolicy Bypass -File .\1-blender-mcp.ps1` (et ainsi de suite).
Chaque outil s'installe dans `%USERPROFILE%\outils-3d\<outil>` avec son propre environnement Python.

## Mémoire de la carte graphique nécessaire

| Outil                         | Minimum           |
|-------------------------------|-------------------|
| Hunyuan3D 2 mini (forme seule) | 6 Go             |
| Hunyuan3D 2 + texture          | 16 Go            |
| MapAnything                    | 8 Go (dépend du nombre de photos) |
| UniRig                         | 8 Go environ     |

## Licences (à respecter pour un usage commercial)

- **Blender MCP** (mcp-for-blender) : MIT. Les générateurs « premium » intégrés sont payants : on ne s'en sert pas.
- **Poly Haven** : CC0, libre pour tout usage.
- **Hunyuan3D** : licence communautaire Tencent. Utilisable en RD Congo ; **interdite dans l'Union européenne,
  au Royaume-Uni et en Corée du Sud**. Lire la licence avant de vendre des modèles générés.
- **MapAnything** : le code est Apache 2.0. Utiliser le modèle **`facebook/map-anything-apache`** (Apache 2.0),
  **pas** `facebook/map-anything` (CC-BY-NC : interdit pour un usage commercial comme la vente de plans).
- **UniRig** : MIT.

## Sans installation (pour essayer)

- MapAnything en ligne : https://huggingface.co/spaces/facebook/map-anything
- Hunyuan3D en ligne : https://3d.hunyuan.tencent.com

## Ensuite, vers le site

Les modèles `.glb` produits passent par Blender, puis sont compressés comme les autres maquettes
(voir `AGENTS.md`, section « Maquettes 3D », et le skill `publier-projet`).
