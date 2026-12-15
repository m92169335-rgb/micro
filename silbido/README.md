# El Silbido

Aventura corta de misterio con look de stop motion de plastilina, hecha 100 % con código (Three.js).

**Capítulo 1: El cuarto.** Nico despierta de noche, oye un silbido dentro de la pared y lo sigue.

## Cómo jugar
- Computadora: flechas o WASD para caminar, Espacio para usar cosas, F linterna, Esc pausa.
- Celular: arrastra a la izquierda para caminar, ✋ para usar, 🔦 linterna.

## Cómo se logra el look stop motion
1. Se dibuja a 12 cuadros por segundo (los controles siguen a 60).
2. La plastilina "hierve": cada cuadro mueve la superficie un pelito (shader en `clay()`).
3. Huellas de dedos y bordes redondeados en todo (texturas hechas con canvas).
4. Maqueta en miniatura: desenfoque de profundidad, grano, viñeta y luces que parpadean.
5. Bocas de reemplazo y parpadeos por piezas.

Todo el sonido también es código (Web Audio): silbido, cajita musical, pasos, crujidos.

## Probar en local
```bash
python3 -m http.server 8000   # en la raíz del repo
# abrir http://localhost:8000/silbido/
```
