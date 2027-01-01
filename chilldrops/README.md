# CHILL DROPS · El pueblo donde nadie quería acercarse a nadie

Anuncio vertical de 60 s (1080×1920, 24 fps, 1,440 cuadros) hecho **solo con Blender y Python**. Sin IA de video, sin modelos descargados: cada casa, personaje y frasco sale de un script.

## Empezar

Necesitas Blender **4.5 LTS**. Abre una terminal en esta carpeta.

```bash
blender --background --factory-startup --python scripts/build.py
```
```bash
blender --background --python scripts/render.py -- --escena todas --calidad final
```
```bash
blender --background --python scripts/cd_vse.py -- --calidad final --formato h264
```

El video queda en `out/chilldrops_final.mp4`. Si el render se corta, repite el segundo comando: sigue donde se quedó.

| Quiero… | Comando (después de `--python scripts/…`) |
|---|---|
| Animática rápida | `render.py -- --escena todas --calidad preview --paso 2` y `cd_vse.py -- --calidad preview` |
| Una sola escena | `render.py -- --escena 4 --calidad final` |
| Una foto de prueba | `render.py -- --cuadros 735 --calidad draft` |
| Rehacer cuadros ya hechos | agrega `--forzar` |
| EEVEE Next (con GPU) | agrega `--motor EEVEE` |
| Guardar EXR multicapa | agrega `--exr` |
| Máster ProRes 422 HQ | `cd_vse.py -- --calidad final --formato prores` |
| Cambiar solo la escena 2 | `build.py -- --sin-libs --solo 2` |

## Tu producto y tu audio

| Archivo | Qué es |
|---|---|
| `assets_reales/decant.png` | Foto real, fondo transparente, recortada al ras del frasco |
| `assets_reales/logo.png` | Logo oficial, fondo transparente |
| `audio/voz.wav`, `audio/musica.wav` | Empiezan en el cuadro 1 (la música baja al 32 %) |
| `audio/fx_0093_fuchi.wav` | Efecto que entra en el cuadro 93 |

Con solo poner los archivos, entran solos. Los frascos 3D no llevan etiqueta, logo ni nombre. No hay precios ni promociones.

---

## 1. Arquitectura

```
chilldrops/
├─ scripts/
│  ├─ cd_config.py      tiempos, cámaras, subtítulos, colores, calidad  ← casi todo se ajusta aquí
│  ├─ cd_util.py        constructor de mallas y nodos
│  ├─ cd_materials.py   piel, tejido, estuco, travertino, vidrio, aroma
│  ├─ cd_characters.py  3 protagonistas, 6 vecinos, perro, rigs y ciclos
│  ├─ cd_props.py       decant paramétrico, pedestales, mesa
│  ├─ cd_pueblo.py      plaza, ayuntamiento, casas, parroquia, set final
│  ├─ cd_fx.py          Geometry Nodes: peste, aroma, destellos, viento, fila, correa
│  ├─ cd_setup.py       render, AgX, sol, cámaras
│  ├─ cd_scenes.py      actuación de las 6 escenas
│  ├─ cd_comp.py        compositor
│  ├─ cd_vse.py         montaje y exportación
│  └─ build.py / render.py
├─ libs/   personajes.blend · props.blend · pueblo.blend      (se generan)
├─ shots/  sc01.blend … sc06.blend · master_vse.blend         (se generan)
└─ assets_reales/ · audio/ · fonts/ · renders/ · out/
```

**Por qué un personaje nunca cambia:** existe una sola vez, en `libs/personajes.blend`. Cada escena lo *enlaza* con un Library Override, que solo permite cambiar la pose. Cambias el traje en la librería y cambia en las 6 escenas.

| En cada escena | Para qué |
|---|---|
| `HOOK_RIG_<nombre>` | El rig lo sigue con *Child Of*. Muévelo y se mueve toda la actuación |
| `HOOK_mano.L/R_`, `HOOK_pecho_`, `HOOK_cabeza_` | Colgar frascos o accesorios |
| `HOOK_FOTO`, `HOOK_FOTO_TOPE`, `HOOK_LOGO` | Base y altura de la foto; guía visual del logo |
| `HOOK_etiqueta_` + plano `UV_ETIQUETA` | Etiqueta real sobre el frasco 3D (oculto al render) |
| `DOLLY_` / `MIRA_` | Riel de cámara / punto de mira y de foco |

**NLA en dos capas.** Abajo, pistas `BASE_…` con ciclos en bucle: `CYC_caminar`, `CYC_correr`, `CYC_respirar`, `CYC_feliz`, `CYC_perro`. Arriba, la acción `PERF_<nombre>` con la actuación. Solo manda en los huesos que tienen llaves, así que cambias un gesto sin romper el paso.

**Usar tu propio rig:** ponlo en `personajes.blend` dentro de una colección con el mismo nombre y respeta los nombres de huesos de `BONES`.

## 2. Cámaras

Obturador de 180° (0.5, posición *Start* para que no haya fantasmas en los cortes). Cada toma tiene su cámara y un marcador que hace el corte en el cuadro exacto.

| Toma | Cuadros | Lente | Movimiento |
|---|---|---|---|
| 1A estampida | 1–60 | 34 | Retrocede mientras huyen hacia ti |
| 1B axila | 61–120 | 45 | Empuje a la cara |
| 2A balcón | 121–200 | 42 | Contrapicado que sube |
| 2B pareja | 201–262 | 46 | Se aleja cuando se separan |
| 2C perro | 263–336 | 46 | Lateral corto |
| 3A entrada | 337–424 | 44 | Retrocede delante de él |
| 3B congelados | 425–492 | 50 | Recorrido por las caras |
| 3C alcalde | 493–576 | 55 | Empuje lento |
| 4A exige | 577–664 | 46 | Empuje a dos |
| 4B sonrisa | 665–752 | 55 | Arco suave |
| 4C macro | 753–822 | 80 | Foco en el frasco |
| 4D asoma | 823–912 | 42 | Empuje a tres |
| 5A grúa | 913–1008 | 28 | Sube y descubre la fila |
| 5B fila | 1009–1092 | 42 | Travelling lateral |
| 5C siete | 1093–1200 | 46 | Empuje |
| 6A héroe | 1201–1440 | 58 | Empuje muy lento, sin temblor |

## 3. Actuación

Regla general: **anticipa (2–4 cuadros) → golpea → asienta (5–8)**. El cuerpo llega antes que la cabeza; los ojos, antes que todo.

| Escena | Actuación | Técnica | Efecto |
|---|---|---|---|
| 1 | 13 vecinos huyen con los brazos arriba. Chuy se huele la axila y entiende que es él | Correr en 12 cuadros. Brazos cada 6. Tres olfateos de 4 cuadros y ojos en *Elastic* | Listones verdes; los de Chuy crecen en 68–86 |
| 2 | El alcalde declara emergencia; la pareja casi se abraza y salta; el perro se va en reversa | Gestos en *Back*. Salto con aplastón .86 → 1.14. Perro: su caminata con la tira NLA invertida | Peste en la pareja y en el dueño |
| 3 | Él camina tranquilo. Nadie más respira | Su avance es *Linear*: la calma se nota en la constancia. Las cabezas lo siguen con 6 cuadros de retraso. Alcalde: temblor cada 3 cuadros y luego se derrite | Estela dorada y destellos |
| 4 | El alcalde exige y ruega. Él solo gira el frasco en la punta del dedo | Contraste: uno con llaves cada 6–13 cuadros, el otro cada 20–40. Chuy se asoma en 846–868 | Hilo de aroma que sale del frasco |
| 5 | Fila feliz. El alcalde abraza 7 frascos | 17 personas con 6 rigs (Geometry Nodes). Fila a 120 bpm; brinco del alcalde cada 16 cuadros | Destellos |
| 6 | Producto quieto, luz viva | Una sola curva lenta. El giro de los frascos no pasa de 90° | Aroma y destellos finos |

**Graph Editor**
- Tangentes *Auto Clamped*: no se pasan de la pose.
- *Back* para brazos, *Elastic* solo para ojos y bigote, *Constant* para bocas.
- Cámara en mano: modificador *Noise* en el riel. Baja `strength` si marea.

**Squash & stretch:** el hueso `squash` conserva el volumen (`1/√k, 1/√k, k`). Mantén `k` entre .84 y 1.14.

**Caras con huesos, no con shape keys.** Las bocas son piezas intercambiables, como en stop-motion, cada una en su hueso `m_…`. Los huesos sobreviven a los Library Overrides; los drivers de shape keys enlazadas apuntan al rig original y se rompen.

**Efectos:** todo está en el panel del modificador (`GN_listones`, `GN_destellos`, `GN_fila`). Para más peste, sube `Cantidad` y `Onda`.

## 4. Compositor y montaje

`render.py` arma estos nodos por escena:

1. **Cryptomatte** `CRYPTO_heroes`: +0.16 pasos de luz a los protagonistas.
2. **Mist**: aire cálido al 13 %.
3. **Foto real**: temperatura → exposición → posición → desenfoque → encima.
4. **Halo, color, viñeta y grano**: van *después* de la foto, y por eso la integran.
5. **Logo**: al final, sin grano ni corrección, para respetar el color de marca.

**Cómo igualar tu foto** (nodos `FOTO_…` en `cd_comp.py`):

| Ajuste | Cómo |
|---|---|
| Temperatura | El set es cálido (~4300 K). Si tu foto ya es cálida, pon `gain` en `(1,1,1)` |
| Exposición | Compara las zonas blancas de la foto con las del travertino |
| Sombra | Automática: el frasco 3D sigue ahí, invisible, y proyecta su sombra real |
| Enfoque | La foto va en el plano de foco: 1 px basta |
| Brillos | Fotografía con la luz principal **a la izquierda**, como el sol del set |
| Grano | 3.5 % compartido. Si tu foto ya tiene ruido, límpiala antes |

La posición se calcula cada 6 cuadros con los ganchos, así la foto queda pegada al pedestal aunque la cámara avance.

**Exportar.** H.264 con AAC a 256 kbps para TikTok; ProRes 422 HQ como máster. AgX ya viene en los PNG, por eso el montaje usa *Standard*: no lo cambies o se aplicará dos veces. Los subtítulos se editan en `CAPTIONS` y quedan fuera de los botones de TikTok.

