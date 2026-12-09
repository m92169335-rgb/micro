#!/usr/bin/env bash
# Construye Tecolote 24 y lo sube a Netlify (producción).
# Uso: bash .claude/skills/publicar-netlify/publicar.sh
# Códigos de salida: 0 publicado · 3 falta iniciar sesión · otro = error
set -euo pipefail
export PATH=/opt/node24/bin:$PATH
REPO=/home/user/micro
SITE_ID=6f5234b7-b3c5-4754-9b54-84b9900662ba   # tecolote24-205.netlify.app
URL=https://tecolote24-205.netlify.app
LINKDIR=${TMPDIR:-/tmp}/tecolote-netlify      # carpeta aparte: no mezcla .netlify con el repo

command -v netlify >/dev/null || npm install -g netlify-cli@latest >/dev/null 2>&1

ST=$(netlify status 2>&1 || true)
if ! grep -q "Current Netlify User" <<<"$ST"; then
  echo "SIN_SESION: hay que iniciar sesión (ver SKILL.md, paso 1)."
  exit 3
fi

echo "› Construyendo…"
cd "$REPO" && python3 app/make.py | tail -1

echo "› Subiendo…"
mkdir -p "$LINKDIR" && cd "$LINKDIR"
netlify link --id "$SITE_ID" >/dev/null
OUT=$(netlify deploy --prod --dir "$REPO/app/dist" --no-build --json)
DEPLOY_ID=$(printf '%s' "$OUT" | python3 -c "import json,sys;print(json.load(sys.stdin)['deploy_id'])")

# Confirmar con la API de Netlify que la publicación quedó lista.
TOKEN=$(python3 -c "import json;c=json.load(open('/root/.config/netlify/config.json'));print(list(c['users'].values())[0]['auth']['token'])")
for i in $(seq 1 30); do
  STATE=$(curl -s -H "Authorization: Bearer $TOKEN" "https://api.netlify.com/api/v1/deploys/$DEPLOY_ID" | python3 -c "import json,sys;print(json.load(sys.stdin).get('state'))")
  [ "$STATE" = "ready" ] && { echo "PUBLICADO: $URL"; exit 0; }
  [ "$STATE" = "error" ] && { echo "ERROR: Netlify rechazó la publicación ($DEPLOY_ID)"; exit 1; }
  sleep 2
done
echo "ERROR: Netlify no confirmó la publicación a tiempo (estado: $STATE)"; exit 1
