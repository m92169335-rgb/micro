#!/bin/bash
# Junta el juego en salida/kuwon (uso: armar_juego.sh carpeta_con_three_y_esbuild)
set -e; cd "$(dirname "$0")"; mkdir -p salida/kuwon/js; python3 control_gen.py; NODE_PATH="$1/node_modules" "$1/node_modules/.bin/esbuild" js/inicio.js --bundle --external:./main.js --outdir=salida/kuwon/js --format=esm --target=es2022 --log-level=warning; NODE_PATH="$1/node_modules" "$1/node_modules/.bin/esbuild" js/main.js --bundle --format=esm --target=es2022 --outfile=salida/kuwon/js/main.js --log-level=warning
sed 's#<script type="importmap">.*</script></head>#</head>#' index.html > salida/kuwon/index.html; cp -ru modelos libs salida/kuwon/; mkdir -p fotos; cp -ru fotos salida/kuwon/; if [ -d canciones ]; then cp -ru canciones salida/kuwon/; fi; du -sh salida/kuwon
