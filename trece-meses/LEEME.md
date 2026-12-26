# Trece Meses

Juego en primera persona para PC con el iPhone como radio y control. Sin Unity: modelos en Blender 5.3.1 (por código) y juego propio (Electron y three.js).

- **Abrir en Windows:** `TreceMeses.exe` en la carpeta donde se instaló con `instalar/instalar.ps1`.
- `server.js`: servidor local (página del teléfono y controles). `phone/`: el radio. `src/`: el juego. `blender/`: modelos y piezas del radio. `arte/`: cada etapa de arte, con su `.blend`.
- Probar: `npm test` (servidor) y `xvfb-run node test/e2e.js <carpeta>` (juego completo con un iPhone simulado).
- Mapa: `python blender/linea_de_tiro.py assets juego`. Paquete para Windows: `node tools/empaquetar.js`.
- El retraso medido queda en `%APPDATA%/Trece Meses/latencia.json`.

## Juego completo en el navegador
- `node tools/build_web.js` arma `dist_web/`: 23 capítulos, cinco hombres y tres finales. Código en `src/{web,motor,gente,capitulos,pantallas}.js`; página en `web/`.
- Modelos: `python blender/gente.py assets/gente.glb` y `python blender/mundo.py assets/mundo.glb`, y luego se comprimen a `web/modelos/`. Las personas parten de la base anatómica CC0 de MakeHuman (`blender/base_cc0/`).
- Probar: `node test/juega.js <carpeta> historia <verdad|medio|ultimo|azar>` juega la historia completa; `node test/dedos.js <carpeta>` prueba los controles en un iPhone simulado.
- El teléfono como radio y control solo existe en la versión de PC, que por ahora trae la primera escena.
