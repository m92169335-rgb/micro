#!/bin/bash
# Hace salida/KUWON.exe con todo el juego adentro (primero: juego/armar_juego.sh)
set -e; cd "$(dirname "$0")"; rm -f juego.zip; (cd ../juego/salida/kuwon && zip -qr -9 ../../../pc/juego.zip index.html js modelos fotos); mkdir -p salida
[ -f icono.png ] && go run github.com/tc-hib/go-winres@v0.3.3 simply --arch amd64 --icon icono.png --product-name KUWON --file-description KUWON --product-version 0.1.0 --file-version 0.1.0
GOOS=windows GOARCH=amd64 CGO_ENABLED=0 go build -trimpath -ldflags "-s -w -H windowsgui" -o salida/KUWON.exe .; ls -la salida
