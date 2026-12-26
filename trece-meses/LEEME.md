# Trece Meses

Juego en primera persona para PC con el iPhone como radio y control. Sin Unity: modelos en Blender 5.3.1 (por código) y juego propio (Electron y three.js).

- **Abrir en Windows:** `TreceMeses.exe` en la carpeta donde se instaló con `instalar/instalar.ps1`.
- `server.js`: servidor local (página del teléfono y controles). `phone/`: el radio. `src/`: el juego. `blender/`: modelos y piezas del radio. `arte/`: cada etapa de arte, con su `.blend`.
- Probar: `npm test` (servidor) y `xvfb-run node test/e2e.js <carpeta>` (juego completo con un iPhone simulado).
- Mapa: `python blender/linea_de_tiro.py assets juego`. Paquete para Windows: `node tools/empaquetar.js`.
- El retraso medido queda en `%APPDATA%/Trece Meses/latencia.json`.
