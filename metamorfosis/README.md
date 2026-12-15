# La Metamorfosis

Juego corto con look de stop motion de plastilina, hecho 100 % con código (Three.js), con el mismo estilo que **El Silbido**.
Basado en la novela de Franz Kafka (1915, dominio público). Todos los textos son una adaptación propia.

Eres **Gregorio Samsa**, que una mañana despierta convertido en un insecto enorme.

## La historia en 3 actos
1. **Una mañana.** Date la vuelta en la cama, mira el despertador (¡perdiste el tren!), contesta a mamá, empuja la silla hasta la puerta y gira la llave con la boca. La familia y el gerente se asustan.
2. **La hermana.** Escóndete bajo el sofá cuando llega Grete, encuentra la comida que ahora te gusta (queso viejo) y descubre que puedes trepar por las paredes.
3. **La manzana.** Salva tu cuadro antes de que se lo lleven, esquiva las manzanas que lanza papá y, ya herido, sigue la música del violín de Grete. Final junto a la ventana, al amanecer.

### Tus decisiones cambian el final
En cada acto eliges cómo tratar a tu familia (teclas 1 y 2, o tocando la opción):
1. Qué le contestas a mamá.
2. Si juntas los platos para ayudar a Grete.
3. Si bajas a ver a mamá cuando se desmaya.

Con cariño 2 o 3 veces, ves el final **«Buenas noches, hermano»**. Si no, el final triste de la novela. Al terminar, el juego dice cuántas veces fuiste cariñoso.

El juego guarda en qué acto vas: en la pantalla de inicio aparecen botones para saltar a los actos que ya abriste.

## Sentirse insecto
Gregorio camina a tirones: arranca despacio, gira con torpeza y sus 6 patitas marchan en trípode. La cámara va casi a ras del piso, para que el cuarto se vea enorme (sube un poco solo cuando hay que esquivar manzanas).

## Cómo jugar
- **Computadora:** flechas o WASD para caminar, Espacio para usar cosas (y para los minijuegos), Esc pausa.
- **Celular:** arrastra en la mitad izquierda para caminar, botón ✋ para usar cosas.

Minijuegos:
- Darse la vuelta: pulsa ✋/Espacio muchas veces seguidas.
- Girar la llave: mantén apretado ✋/Espacio.
- Esconderse y salvar el cuadro: llega antes de que se acabe la cuenta.
- Manzanas: muévete sin parar; el círculo rojo en el piso marca dónde va a caer cada una. Tienes 3 corazones.

## Cómo se logra el look stop motion
Igual que en El Silbido: se dibuja a 12 cuadros por segundo, la plastilina "hierve" (shader en `clay()`), huellas de dedos, desenfoque de maqueta, grano, viñeta y bocas de reemplazo. Todo el sonido también es código (Web Audio): lluvia, toquidos, timbre, patitas de insecto, chillido, violín.

## Voces grabadas (opcional)
Las voces de la familia son murmullos de muñeco hechos con código. Si algún día se graban voces reales, basta con poner los .mp3 en `metamorfosis/audio/` y anotarlos en `VOCES` dentro de `index.html` (`'texto exacto': 'audio/archivo.mp3'`). Las frases que no estén ahí siguen con la voz de muñeco.

## Probar en local
```bash
python3 -m http.server 8000   # en la raíz del repo
# abrir http://localhost:8000/metamorfosis/
# o la portada con los dos capítulos: http://localhost:8000/libro/
```
