---
name: animationtown
description: Crea animaciones 3D verticales con el estilo AnimationTown (muñecos redondeados tipo juguete de vinil, telas tejidas, pueblo mexicano con papel picado, sol dorado y subtítulos con una palabra de color), hechas 100 % con Blender y Python, sin IA de video. Úsala siempre que Miguel diga "animationtown", "el estilo del pueblo", "como el video de Chill Drops", "hazme otra animación del pueblo", pida un corto, episodio o anuncio 3D para TikTok/Reels/Shorts con ese look, o quiera cambiar o continuar un episodio ya hecho con este estilo, aunque no mencione Blender.
---

# AnimationTown

Convierte una idea en un video vertical (1080×1920, 24 fps) animado en Blender. El motor ya está probado: tú escribes **solo el elenco y la historia** en `config.py` y `escenas.py`.

Recursos:
- `references/estilo.md`: reglas del look, ritmo y humor. Léelo antes de escribir la historia.
- `references/api.md`: elenco, poses, gestos, efectos y cámaras. Léelo antes de escribir código.
- `references/ejemplo_escenas.py`: 6 escenas terminadas. Busca ahí el gesto que necesites (`grep "def s"`).

## Pasos

1. **Historia.** Una regla absurda del pueblo → escala → giro → cierre. Si Miguel dio la idea, complétala sin interrogarlo. Muéstrale el plan en una tabla corta (escena, segundos, qué pasa, subtítulo) y sigue.
2. **Crear el episodio** (instala Blender 4.5 LTS si falta):
   ```bash
   bash <carpeta-de-esta-skill>/scripts/nuevo.sh <proyecto>/<nombre-del-episodio>
   ```
   Imprime la ruta de Python que se usa en todo lo demás (`$P`). Trabaja dentro de la carpeta del episodio.
3. **Escribir** `scripts/config.py` (tiempos, elenco, cámaras, subtítulos) y `scripts/escenas.py` (una función por escena).
4. **Construir.** `$P scripts/build.py`. Se detiene con un mensaje claro si los tiempos no cuadran. Si solo cambiaste `escenas.py` o las cámaras: `--sin-libs --solo 2`. Si cambiaste elenco o colores, construye todo.
5. **Fotos antes que video.** Un cuadro del inicio, del golpe y del final de cada toma, y míralos de verdad:
   ```bash
   $P scripts/render.py --cuadros 1,40,90 --calidad preview --forzar
   $P <carpeta-de-esta-skill>/scripts/hoja.py renders/preview hoja.jpg 1
   ```
   Corrige y repite. Un cuadro tarda 5 s; el video entero, una hora. Aquí se gana el tiempo.
6. **Animática completa** en segundo plano, a 12 cuadros por segundo:
   ```bash
   $P scripts/render.py --escena todas --calidad preview --paso 2
   $P scripts/at_vse.py --calidad preview
   ```
   La segunda línea monta los cuadros con subtítulos y audio. Si el render se corta, repite el comando: salta los cuadros ya hechos.
7. **Revisar y entregar.** Hoja de contacto de todo el video y `ffmpeg -vf blackdetect,freezedetect`. Manda el MP4 de `out/` con SendUserFile y di claro que es borrador.

## Qué revisar en las fotos

Estas fallas ya pasaron; búscalas a propósito:

| Falla | Arreglo |
|---|---|
| Un actor de la toma anterior sigue en cuadro | Sácalo con `.at(cuadro_del_corte, 60, 30, mode="CONSTANT")` |
| Alguien resbala hacia su marca al empezar la toma | La llave anterior también necesita `mode="CONSTANT"` |
| Aroma o destellos tapan la cara | Ponlos detrás (`y` mayor que la del actor) o baja `count` |
| El objeto importante está borroso | La `mira` de la cámara es el foco: apúntala al objeto, no a la cara |
| Actores chicos y mucho piso | Lente más largo o cámara más cerca |
| La mesa u otro prop estorba | Mueve al actor adelante, a `y = -1.8` |
| El golpe de un brinco se ve barrido | Brinco más bajo (.05) y llaves más separadas |

## Tiempos reales (4 núcleos, sin tarjeta gráfica)

| Calidad | Por cuadro | 60 s de video |
|---|---|---|
| `preview` 360×640 cada 2 cuadros | 4.4 s | ~55 min |
| `draft` 540×960 | ~30 s | ~12 h |
| `final` 1080×1920 | más de 9 min | más de 9 días: hazlo en una computadora con GPU |

Mide un cuadro antes de prometer un tiempo. No uses dos renders a la vez para ir más rápido: se reparten los mismos núcleos.

## Reglas

- **Personajes propios siempre.** El estilo se reutiliza; los personajes, nombre y logo de otros creadores no.
- **Marcas reales:** no inventes logos, etiquetas, precios ni promociones. Pon `PRODUCTO = <escena>` en `config.py` y deja que Miguel agregue `assets_reales/decant.png` y `assets_reales/logo.png`; entran solos al renderizar esa escena.
- **Un personaje, una definición.** Cámbialo en `HEROES`, nunca dentro de una escena: así no cambia de cara entre tomas.
- **Audio:** archivos en `audio/` (`voz.wav`, `musica.wav`, `fx_0093_fuchi.wav` entra en el cuadro 93).
- **Guarda en git** `scripts/`, `fonts/` y los recursos. Lo demás se genera y ya está ignorado.
- Habla con Miguel en español, corto y sencillo.
