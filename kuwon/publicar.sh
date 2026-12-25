#!/usr/bin/env bash
# Sube a Netlify la copia que cualquiera puede jugar: sin las canciones de Miguel, con la musica de KUWON.
# uso: publicar.sh carpeta_temporal  (antes: juego/armar_juego.sh, y sesion iniciada con "netlify login")
set -euo pipefail; export PATH=/opt/node24/bin:$PATH
AQUI=$(cd "$(dirname "$0")" && pwd); T="$1/publica"; SITIO=$(cat "$AQUI/sitio_netlify.txt")
rm -rf "$T"; mkdir -p "$T/canciones"; cp -r "$AQUI"/juego/salida/kuwon/{fotos,index.html,js,libs,modelos} "$T/"
python3 "$AQUI/musica/libre.py" "$T/canciones" >/dev/null
printf '/*\n  X-Robots-Tag: noindex\n' > "$T/_headers"
[ "$(ls "$T/canciones" | tr '\n' ' ')" = "alba.mp3 camada.mp3 lista.json sed.mp3 " ] || { echo "Hay canciones que no son libres"; exit 1; }
mkdir -p "$1/enlace"; cd "$1/enlace"; netlify link --id "$SITIO" >/dev/null; netlify deploy --prod --no-build --dir "$T" --json | python3 -c "import json,sys;d=json.load(sys.stdin);print('SUBIDO', d.get('url') or d.get('ssl_url') or d['deploy_url'])"
