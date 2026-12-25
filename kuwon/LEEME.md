# KUWON

Juego de mundo abierto en el año 28,976. El arte se hace en Blender con Python y el juego corre en el navegador
o como `KUWON.exe`.

- **Historia, dirección y actuación de los movimientos:** el creador de KUWON.
- **Arte y código:** hechos con inteligencia artificial, bajo su dirección.

## Carpetas

| Carpeta | Qué hay |
|---|---|
| `arte/` | Los guiones de Blender: robot, fábrica, mundos (`mundo/`), habitantes (`seres/`), interfaz |
| `movimientos/` | Los movimientos de Claude, capturados o animados |
| `juego/` | El juego: `index.html`, el código (`js/`) y los modelos ya exportados |
| `pc/` | El programa de Windows y el control para el celular (`control.html`) |
| `pruebas/` | Las pruebas automáticas |
| `herramientas/` | Lo que ordena el código y revisa que siga haciendo lo mismo |

## Cómo se arma y se prueba

Hace falta Node, Python y una carpeta con `three`, `esbuild`, `meshoptimizer` y las letras `@fontsource`.

```bash
bash juego/armar_juego.sh CARPETA_NPM    # deja el juego en juego/salida/kuwon
node pruebas/todo.js                     # corre las pruebas, una por una (necesita Playwright)
bash pc/armar_pc.sh                      # crea pc/salida/KUWON.exe (necesita Go)
```

`juego/js/control.gen.js` se crea solo al armar: el control se cambia en `pc/control.html`.

## El código, por temas

Cada archivo empieza con una línea que dice para qué sirve. Los principales:

| Tema | Archivos |
|---|---|
| **Centro del juego** | `main.js` (menús, viajes y cada cuadro), `nave.js` (carga la fábrica), `pantalla.js` (textos), `partida.js` (guardado) |
| **Claude** | `jugador.js` (acciones), `jugador_estados.js` (suelo, aire, agua, trepar), `jugador_camara.js`, `robot.js`, `entrada.js` |
| **Mundos** | `zona.js` (carga), `zona_suelo.js`, `zona_piezas.js` (edificios y árboles), `zona_pasto.js`, `zona_aire.js` (agua, polvo, nubes), `zona_materiales.js`, `cielo.js`, `mundo.js` (solo la fábrica) |
| **Puesto de caldo** | `arte/mundo/puesto.py` (el modelo; `python3 puesto.py foto.png` lo muestra solo), `locales.js` (`_largo`: el menú). Si solo se agrega una pieza a un mundo: `SONDAS=igual python3 superficie.py` y luego `aligerar.mjs` |
| **Luz que atraviesa** | `seres.js` (`TRAVES`: piel y tela), `zona_materiales.js` (`papel`: lámparas; `TELAS`; `DESGASTE`: manchas), `zona.js` (`DESGASTADO`: cuánto por mundo) |
| **Habitantes** | `vida.js`, `vida_nacer.js` (quién aparece), `vida_andar.js` (cómo se mueve), `poblacion.js`, `voces.js` (lo que dicen) |
| **Peleas** | `peligro.js`, `peligro_mente.js` (qué decide un enemigo), `peligro_efectos.js` (balas y ondas), `enemigos.js` (la tabla: vida, daño, velocidad), `nidos.js` |
| **Historia** | `trama.js` (el orden de los capítulos) y `escenas/` (un archivo por capítulo) |
| **Interfaz** | `interfaz.js`, `hilo.js` (el agua que guía), `lugares.js` (el mapa), `mando.js` (el celular) |
| **Sonido** | `sonido.js`, `musica.js`, `mimusica.js` (la canción del jugador, que nunca se sube) |
| **Fluidez** | `ritmo.js`, `tapados.js`, `comprime.js`, `efectos.js` |

Los archivos `*_comun.js` guardan las cuentas que comparten los de su tema.

## Dónde cambiar cosas

- **Un enemigo muy difícil:** `enemigos.js`.
- **Lo que dice alguien:** `voces.js`; en la historia, su archivo en `escenas/`.
- **Quién vive en un mundo:** `poblacion.js`.
- **El orden de la historia:** `CAPITULOS`, en `trama.js`.
- **Los colores y placas de los menús:** `index.html`.

## Nombres cortos que se repiten

`jug` jugador · `rob` cuerpo de Claude · `esc` escena 3D · `efe` efectos · `son` sonido · `his` primer capítulo ·
`dt` segundos desde el cuadro anterior · `yaw` hacia dónde mira. En un enemigo: `e` su cuerpo, `T` su ficha,
`est` su estado, `hp` su vida y `al` su alerta.

## Reglas para no romper nada

1. Si solo cambias la escritura, `herramientas/compara.cjs` dice si el archivo sigue haciendo lo mismo.
2. Si mueves código, `pruebas/huella.js` juega con el azar fijo y resume dónde quedó todo. Compara la huella de
   antes y la de después con `herramientas/huellas_iguales.py`: deben salir iguales.
3. Corre las pruebas antes de actualizar el juego.
4. No se guardan aquí videos, fotos personales ni canciones comerciales.

## Fluidez: tres reglas
1. **Nunca agregues ni quites luces a media escena.** Pide una con `prestaFoco` (`focos.js`); si no, la tarjeta rehace todos los materiales y el juego se congela.
2. **La musica y el ambiente se graban al cargar** (`cintas.js`). No fabriques notas en cada cuadro.
3. **Antes de entregar:** `node pruebas/tirones.js huida 62` debe decir que no nacen materiales mientras se juega.

Las versiones ligeras de la fabrica se rehacen con `herramientas/aligera.cjs`. Las canciones de Miguel viven en `juego/canciones/`, solo en su copia privada: nunca en GitHub.

## La Camada (cinemática)
`js/escenas/captura_cine.js` tiene todo: `M` son los momentos de la música, `NOTAS` cuándo se prende cada ojo, `GOLPES` cuándo cae cada golpe y `PLANOS` las cámaras. `captura.js` la pone y sigue con el vuelo. Canción: `canciones/camada.mp3` (no se guarda en GitHub). Prueba: `pruebas/camada.js`.

## Física y efectos (librerías)
- **Jolt Physics** 1.1.2 (MIT, github.com/jrouwe/JoltPhysics.js) en `juego/libs/jolt.*`. `js/fisica.js` lleva los robots que se desploman,
  los pedazos y las cosas que se patean; `fisica_cuerpos.js` dice cómo se arma cada cuerpo y `fisica_cosas.js` dónde hay cosas.
  El dibujo no cambia: la física escribe poses en renglones libres de la textura de huesos (`Especie.pide/fila/sube`).
- **Effekseer** 1.80.8 (MIT, github.com/effekseer/EffekseerForWebGL) en `juego/libs/effekseer.*`, usado por `js/fuegos.js`.
  Los ocho efectos nacen en `arte/efectos/efectos.py`; hace falta el editor de Effekseer para Linux (no va en el repositorio).
- Las licencias están junto a cada librería. Si una no carga, el juego sigue sin ella.
- Los objetos sueltos y los pedazos se modelan en Blender con `arte/seres/sueltos.py`. Prueba: `node pruebas/fisica.js mundo [fotos|no] [robots]`.

## La Sed (cinemática)
`js/escenas/sed_tomas.js` tiene los tiempos y las cámaras, `sed_tropa.js` quién llega y con quién pelea, y `sed_cine.js` la escena. Todo sale del segundo de la canción (`canciones/sed.mp3` y `alba.mp3`, que no se guardan en GitHub). Modelos: `arte/seres/guerra.py`. Pruebas: `pruebas/sed.js`, `sed_historia.js` y `sed_tirones.js`.

## El corto (12 minutos, mudo)
`js/corto/actos.js` dice qué se ve y en qué orden (tomas y letreros), `escenario.js` sabe filmar una toma y `funcion.js` pasa los actos y la música (`canciones/corto_*.mp3`, solo en la copia privada). Pruebas: `pruebas/corto.js` (lo pasa entero o con `salta`) y `corto_fotos.js acto`.

## Misiones y guía
- `js/misiones.js`: el panel de arriba a la izquierda y la lista de la pausa. Si un capítulo cambia sus objetivos, actualiza `PASOS`.
- `js/rumbo.js` busca el camino a pie rodeando paredes (un poquito por cuadro), `js/hilo.js` lo dibuja con agua y `js/faro.js` pone la luz azul en el punto exacto.
- `pruebas/auditoria.sh carpeta` juega toda la historia y avisa si en algún momento no hay destino, no hay texto o la ruta no llega.
