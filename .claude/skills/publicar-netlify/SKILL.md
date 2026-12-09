---
name: publicar-netlify
description: Publica Tecolote 24 en internet (https://tecolote24-205.netlify.app) con un solo comando. Úsalo cuando Miguel diga "súbelo", "publícalo", "actualiza el link", "ponlo en Netlify" o termine un cambio al juego que quiera jugar en su celular.
---

# Publicar en Netlify

Sitio: **https://tecolote24-205.netlify.app** (cuenta de Netlify de Miguel, proyecto `tecolote24-205`).

## Pasos

0. **Probar primero.** Corre la skill `probar-juego`. Si hay algún ❌, arréglalo antes de publicar.
1. **Publicar:**
   ```bash
   bash /home/user/micro/.claude/skills/publicar-netlify/publicar.sh
   ```
   - `PUBLICADO: <url>` (código 0): listo, pasa al paso 2.
   - `SIN_SESION` (código 3): la sesión de Netlify se perdió, porque el contenedor es nuevo. Haz esto:
     1. `export PATH=/opt/node24/bin:$PATH; netlify login --request "Claude Code quiere publicar Tecolote 24"`
     2. Manda a Miguel **solo** el *Authorize URL* con una instrucción simple: «Ábrelo y toca **Authorize**».
     3. Espera en segundo plano (`run_in_background`) con un ciclo de `netlify login --check <ticket>` cada 10 s, hasta que deje de decir `pending`.
     4. Cuando diga `authorized`, vuelve a correr `publicar.sh`.
     5. El link de autorización caduca. Si pasa mucho tiempo, pide uno nuevo.
2. **Avisar a Miguel** en español, en 2–3 líneas: el link y qué cambió. En su iPhone, la app de la pantalla de inicio se actualiza sola al abrirla (puede pedir abrirla dos veces).

## Si algo falla

| Problema | Qué hacer |
|---|---|
| `401` / `Unauthorized` al iniciar sesión | El entorno puede tener guardada una clave vieja de `api.netlify.com`. Revísalo con `get_environment`. El entorno limpio es **micro-netlify**. |
| `403` del proxy hacia `*.netlify.app` | Es normal: el contenedor no puede abrir el sitio. Para comprobar, usa la API (el script ya lo hace). |
| `Project not found` | Corre siempre dentro de la carpeta enlazada; el script lo hace en `$TMPDIR/tecolote-netlify`. |

## Reglas

- Nunca pidas a Miguel contraseñas ni tokens en el chat. Solo el botón **Authorize**.
- No muestres su correo de Netlify.
- No crees sitios nuevos. Si `SITE_ID` deja de existir, pregunta antes.
