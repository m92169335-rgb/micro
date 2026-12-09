---
name: probar-juego
description: Probador automático de Tecolote 24. Juega solo el juego en computadora y en un iPhone simulado (carga, caminar, manejar, frenar, volar, mapa, pausa, botones táctiles, joystick, letrero de Netlify, errores de código), toma fotos y da un reporte ✅/❌. Úsalo después de cualquier cambio al juego y SIEMPRE antes de publicar, o cuando Miguel diga "pruébalo", "revisa que funcione" o "¿todo bien?".
---

# Probar el juego

## Pasos

1. **Construir** (para probar lo último):
   ```bash
   cd /home/user/micro && python3 app/make.py
   ```
2. **Jugar la prueba** (tarda ~2–4 min):
   ```bash
   cd /home/user/micro && node .claude/skills/probar-juego/probar.js app/dist pruebas
   ```
   - Sale con código 0 si todo pasó y 1 si algo falló.
   - Deja `pruebas/reporte.txt` y las fotos `pruebas/1_menu.png` … `6_celular.png`.
3. **Mirar las fotos.** Ábrelas con Read: el reporte no ve si algo se ve feo, roto o tapado. Si son muchas, júntalas en una sola hoja con PIL.
4. **Si algo sale ❌:** arréglalo y vuelve a correr la prueba. No publiques con ❌.
5. **Avisar a Miguel** en español, corto: cuántas pruebas pasaron y qué arreglaste. Si quiere ver, manda las fotos con SendUserFile.

## Qué revisa

| Prueba | Pasa si… |
|---|---|
| Carga el juego | aparece el menú |
| Empieza la partida | «Nueva partida» entra al juego |
| El personaje camina | avanza > 1.5 m en 3 s |
| Se sube al coche / acelera / frena | llega a > 20 km/h y luego baja la velocidad ≥ 20 % |
| El avión despega | un jet en la pista sube a > 15 m |
| Abre el menú de pausa | Esc abre la pausa |
| Botones táctiles (iPhone) | se ven, ninguno sale de la pantalla y el letrero de Netlify no los tapa |
| Joystick táctil | arrastrar mueve al personaje |
| Sin errores de código | no hay errores de JavaScript |

## Cosas que debes saber

- **El probador no tiene tarjeta de video**, así que corre a ~10 fps. Los FPS solo se informan (ℹ️) y nunca cuentan como falla: en un celular real va mucho más rápido.
- **Usa los ganchos del juego** (`window.__G`: `newVeh`, `enterExit`, `teleport`, `missionFail`, `VEH`, `P`, `S`, `OPT`). Si renombras alguno en `src/`, actualiza `probar.js`.
- **Para probar algo nuevo** (una misión, un vehículo), agrega un bloque `ok('nombre', condición, detalle)` en `probar.js`. Sigue el estilo de los que ya están.
- **La carpeta `pruebas/`** es solo para revisar y no se guarda en git.
