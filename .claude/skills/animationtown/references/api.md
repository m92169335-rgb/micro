# API de las escenas

Índice: [Mundo](#mundo) · [Elenco](#elenco) · [Actor](#actor) · [Poses](#poses) · [Efectos y props](#efectos-y-props) · [Cámaras](#cámaras)

`escenas.py` empieza con `from at_actor import *` y termina con `SCENES = {1: s1, …}`. Cada función recibe `(f0, f1)`. Los cuadros son absolutos.

## Mundo
Metros. **X** = derecha de la pantalla, **−Y** = hacia la cámara, **Z** = arriba. Los personajes miden ~1.8 y miran a la cámara con giro 0; giro **positivo** = voltean hacia +X. `face_dir(dx, dy)` da el giro para mirar en una dirección.

| Lugar | Posición |
|---|---|
| Centro de la plaza | `(0, 0)` |
| Balcón del ayuntamiento | `(0, 12.42)`, `z=3.6` |
| Fuente | `(4.3, 6.6)`, radio 1.6 |
| Casas | `x ≈ ±9.5`, de `y = −5` a `12` |

## Elenco
En `config.py`. `HEROES` reciben más luz; `VILLAGERS` son público. Las claves son el nombre del actor: minúsculas, sin acentos, y ninguna contenida en otra. Valores: el comentario arriba de `HEROES`. También existe el actor `"perro"` (no lo agregues; no usa `mouth`, `face` ni `arms`: pon `D.m0 = "x"`).

Siempre deja al menos un `HEROES`; los ciclos se graban con el primero. Para pelo o ropa nuevos, agrega una rama en `_hair` o `build_character` de `at_characters.py`.

## Actor
`A = Actor("meche")`. Repetir un vecino exige etiqueta: `Actor("v_beto", "_2")`. Todo se encadena y **termina en `.done()`**, que aplica las curvas.

| Método | Qué hace |
|---|---|
| `.at(f, x, y, giro, z=0, mode=None)` | Posición. `LINEAR` para caminar parejo, `CONSTANT` para aparecer o irse |
| `.cycle(nombre, f0, f1, velocidad, fase)` | `caminar` `correr` `respirar` `feliz` `perro` |
| `.arms(f, L, R, mode)` | Brazos: ver Poses. `None` = no tocar ese brazo |
| `.rot(f, head=(x,y,z), chest=(…))` | Grados. x+ = agacha/inclina al frente, y = ladea, z+ = voltea a +X |
| `.face(f, ceja, enojo, parpado, (mirar_x, arriba), ojo, mode)` | ceja en cm; enojo + / tristeza −; párpado 65 = cerrado, −20 = pelado; ojo 1.3 = susto |
| `.mouth(f, boca, sx, sz)` | `neutral smile smirk grin shout ooh worry` |
| `.talk(f0, f1, fuerza, boca_final, semilla)` | Habla sin sincronía exacta |
| `.blink(f, f, …, rest=parpado)` | Parpadeos. No los encimes con llaves de `face` cercanas |
| `.sq(f, k)` | Aplastar (<1) o estirar (>1). Entre .84 y 1.14 |
| `.stache(f, giro, escala)` | Bigote |
| `.hooks["mano.R"]` | Ganchos: `mano.L` `mano.R` `pecho` `cabeza` (perro: `collar`) |

`mode`: `"BACK"` para brazos con golpe, `"ELASTIC"` solo para ojos y bigote.
Velocidad sin patinar: caminar ≈ .050 m por cuadro, correr ≈ .105 (a velocidad 1).

## Poses
`(frente, afuera, codo, codo_arriba, codo_adentro)` en grados; el mismo signo sirve para ambos lados.

| Pose | Valores |
|---|---|
| Relajado | `(4, 8, 16)` |
| Brazos abiertos, discurso | `(22, 104, 20, 44)` |
| Brazos al cielo | `(30, 150, 20, 10)` |
| Señalar al frente | `(88, 12, 10)` |
| Puño en la mesa | `(62, 12, 100, 0, 8)` |
| Rogar, manos juntas | `(54, 2, 92, 0, 26)` |
| Manos a la boca | `(42, 20, 126, 0, 19)` |
| Mostrar objeto en la mano | `(62, 4, 98, 0, 4)` |
| Abrazar cosas contra el pecho | `(38, 20, 78, 0, 48)` |
| Pánico corriendo | alterna `(18, 154, 10, 8)` y `(18, 122, 10, 36)` cada 6 cuadros |

Personas de espaldas a cámara o multitud: `background_crowd(f0, f1, [(x, y), …], look_at=(x, y))`.

## Efectos y props
Se crean en `coll("FX")`. `parent=A.rig` los pega al actor.

| Llamada | Resultado |
|---|---|
| `fx.stink(nombre, col, A.rig, (0, .1, .85), count=6)` | Peste verde |
| `fx.aroma(nombre, col, A.rig, (0, .7, .35), count=5)` | Aroma dorado, detrás del actor |
| `fx.sparkles(nombre, col, parent, loc, count, (cx, cy, cz), escala)` | Destellos |
| `fx.leash(nombre, col, ganchoA, ganchoB)` | Correa o cuerda viva |
| `fx.crowd(nombre, col, puntos, coleccion, cantidad)` | Fila: copia el patrón de `s2` en la plantilla |
| `instance(LIB_PROPS, "MESA", (x, y, z), giro, escala)` | Prop. Hay `MESA` y `PEDESTALES` |
| `vial(nombre, A.hooks["mano.R"], spins=[(f, grados)], s=1.35)` | Frasco limpio en la mano. Tipos: `DECANT`, `_rosa`, `_verde`, `_azul` |

Prop nuevo: en `at_props.py`, función con `MB()` (`rbox`, `ball`, `tube`, `lathe`) y `.build(nombre, coll("NUEVO", root))`; luego `instance(LIB_PROPS, "NUEVO")`.

**Escena de producto** (`PRODUCTO = n`): usa muro limpio en vez del pueblo. Necesita los vacíos `HOOK_FOTO` y `HOOK_FOTO_TOPE` (base y altura) y el frasco central llamado `DECANT_HEROE`. Copia `s6` del ejemplo.

## Cámaras
`CAMS[escena]` = lista de tomas seguidas, sin huecos. La `mira` es también el foco.

| Plano | Lente | Distancia |
|---|---|---|
| General con multitud | 28–34 | 5–7 m |
| Dos personas | 46 | 5–5.5 m |
| Cuerpo entero | 44–46 | 4.5–5.5 m |
| Cara | 55 | 3.5–4.4 m |
| Macro de objeto | 80 | 2.5–3 m, f-stop 4.5 |

Mira a `z ≈ 1.15–1.35` para personas. Mano alzada: .01–.02 normal, .05 caos, 0 producto.
