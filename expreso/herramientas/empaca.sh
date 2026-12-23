#!/bin/bash
# empaca.sh <carpeta de salida>: arma las dos páginas que se suben, libre/ (Sin Fronteras) y tren/ (El Último Expreso).
# Cada link aguanta 256 MB, así que los modelos van solo como .json (respaldo.py), que se sirve siempre.
set -e; O=$1; cd "$(dirname "$0")/.."; G=$O/libre; T=$O/tren; mkdir -p "$G/modelos" "$G/tex" "$T/modelos"
python3 herramientas/respaldo.py modelos "$O/json" >/dev/null
cp -r index.html dev.js personas.js grabados.js estilo.css lib epico musica sonidos "$G/"
cp tex/{acera,calle,ep}_* tex/armas.png tex/portada_libre.jpg "$G/tex/"
cp "$O"/json/ep_*.json "$O"/json/{coche1,coche2,loco,tender,fr_cosas,fr_casas,fr_iglesia,vaca,paisaje}.json modelos/personas.json "$G/modelos/"
cp -r ./*.js ./*.json estilo.css lib epico musica sonidos tex "$T/"; cp tren.html "$T/index.html"; rm -r "$T/epico/libre"
cp "$O"/json/*.json modelos/personas.json "$T/modelos/"; rm "$T"/modelos/{ep_casinoin,ep_cuartos,ep_armas,ep_libre}.json
sed -i 's#gl.loadAsync(`./modelos/${n}.glb`).catch(() => texto(n))#texto(n)#' "$G/epico/motor.js" "$T/epico/motor.js"
sed -i 's#await gl.loadAsync(`./modelos/${n}.glb`).catch(() => respaldo(n))#await respaldo(n)#' "$T/nucleo.js"
