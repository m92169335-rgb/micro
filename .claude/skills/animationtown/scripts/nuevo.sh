#!/usr/bin/env bash
# Uso: nuevo.sh <carpeta-del-episodio>   Copia motor + plantilla e instala Blender 4.5 LTS como módulo de Python.
set -euo pipefail
K="$(cd "$(dirname "$0")/.." && pwd)"; D="${1:?Falta la carpeta del episodio}"
[ -e "$D/scripts" ] && { echo "Ya existe $D/scripts: no lo toco."; exit 1; }
mkdir -p "$D"/{scripts,fonts,audio,assets_reales}
cp "$K"/assets/motor/*.py "$K"/assets/plantilla/*.py "$D/scripts/"; cp "$K"/assets/fonts/* "$D/fonts/"
printf 'renders/\nout/\nlibs/\nshots/\n__pycache__/\n' > "$D/.gitignore"
V="${ANIMATIONTOWN_VENV:-$HOME/.animationtown-venv}"
if ! "$V/bin/python" -c 'import bpy' 2>/dev/null; then
  if command -v uv >/dev/null; then uv venv -q --clear --python 3.11 "$V" && uv pip install -q --python "$V/bin/python" bpy==4.5.18 pillow
  else python3.11 -m venv "$V" && "$V/bin/pip" install -q bpy==4.5.18 pillow; fi
fi
"$V/bin/python" -c 'import bpy; print("Blender", bpy.app.version_string)'
echo "LISTO $D  ·  Python: $V/bin/python"
