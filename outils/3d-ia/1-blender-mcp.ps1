# Blender MCP (mcp-for-blender) : Claude Desktop / Claude Code pilotent Blender. Inclut Poly Haven.
# Méthode officielle sans script distant : uv via winget, puis l'assistant de configuration.
$ErrorActionPreference = 'Stop'
if (-not (Get-Command uv -ErrorAction SilentlyContinue)) {
    winget install --id=astral-sh.uv -e
    $env:Path = [Environment]::GetEnvironmentVariable('Path', 'User') + ';' + [Environment]::GetEnvironmentVariable('Path', 'Machine')
}
# Trouve Claude Desktop / Claude Code, ajoute l'entrée « blender » (copie .bak des fichiers modifiés) et installe l'extension Blender.
uvx mcp-for-blender setup
Write-Host ''
Write-Host 'Fini. Ensuite :'
Write-Host ' 1. Quitter complètement Claude Desktop (icône près de l''horloge > Quitter), puis le rouvrir.'
Write-Host ' 2. Ouvrir Blender : l''extension démarre toute seule.'
Write-Host ' 3. Dans Blender, panneau latéral de la vue 3D (touche N) > onglet MCP : cocher « Poly Haven ».'
Write-Host ' 4. Demander à Claude : « Dans Blender, construis une maison de plain-pied avec un ciel Poly Haven ».'
