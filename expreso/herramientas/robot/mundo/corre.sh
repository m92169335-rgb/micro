# corre.sh cap pre "vistas" → errores y fotos
rm -f $2_*.png; PRE=$2 V="$3" timeout 85 node ep.js $1 ${4:-pc} ef.js > $2.log 2>&1; grep -n "ERROR\|rror:" $2.log | head -6 | cut -c1-300; grep -E "^[0-9]+ [0-9]+ [0-9]+$|carga|errores" $2.log | tr '\n' ';'
