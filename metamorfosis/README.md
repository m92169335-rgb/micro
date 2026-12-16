# La Metamorfosis · versión Tokio

Juego corto en stop motion, hecho 100 % con código (Three.js). Se ve como **una maqueta hecha a mano**: base de madera con su rótulo de papel, lápiz y pincel sobre la mesa, y todo **pintado a plumilla y a color** (rayado de tinta que sigue la forma de cada cosa y se redibuja en cada cuadro).
Inspirado en la novela de Franz Kafka (1915, dominio público). La historia y los textos son propios.

Eres **Kenji Sato**, un oficinista de 34 años en Tokio con una vida muy aburrida… hasta que una mañana despierta convertido en un bicho enorme.

## La historia en 8 capítulos
1. **Lunes, 6:50 a.m.** Kenji todavía es Kenji. Apagas el despertador, te arreglas y sales de tu cuarto. Yui te invita a cenar curry.
2. **El tren de las 7:42.** Caminas por el vagón del metro y miras todo: el señor que siempre duerme, la chica del celular, el anuncio de «¡Trabaja más!», el periódico ajeno… Al llegar a Shimbashi, bajas del tren.
3. **Piso 9.** Un día normal en Seguros Hoshino: sellas formularios, saludas a Sakura, ves el escritorio vacío de Mori. Al final, el señor Tanaka te manda al piso 14.
4. **El cuarto de destierro.** Un cuarto sin trabajo (en Japón casi no despiden a nadie: te dejan sin hacer nada hasta que renuncias). Cada cosa que haces adelanta el reloj; aguanta hasta las 6. A esa hora suena el teléfono: es mamá.
5. **Una mañana.** Despiertas como bicho, patas arriba. Patalea para voltearte, apaga el despertador y empuja la puerta de papel con la cabeza. Mamá y Yui te ven.
6. **Visita.** El jefe toca el timbre de tu casa. Escuchas detrás de la puerta cómo mamá intenta defenderte.
7. **Más espacio.** Yui y mamá sacan los muebles de tu cuarto. Mamá también quiere llevarse la caja con la foto de la playa.
8. **Semanas después.** Yui te deja comida y se sienta del otro lado de la puerta. Al amanecer vas a la ventana y ves pasar el tren de las 7:42… sin ti.

### Tus decisiones cambian el final
Seis veces eliges cómo tratar a tu familia (teclas 1 y 2, o tocando la opción):
1. Prometerle a Yui que llegas a cenar, o decirle que hoy no se puede.
2. Decirle a mamá la verdad sobre el trabajo, o mentir.
3. Acercarte a mamá y a Yui, o darles la espalda.
4. Quedarte callado mientras mamá habla con el jefe, o salir a verlo.
5. Dejar que mamá se lleve la caja, o lanzarte sobre ella.
6. Tocar la puerta tres veces para darle las buenas noches a Yui, o quedarte callado.

Hay **tres finales**: con cariño 4 veces o más, **«Buenos días»**; con 2 o 3, **«La puerta abierta»**; con menos, el final triste, como en la novela. La portada marca los finales que ya viste.

## Cómo jugar
- **Computadora:** flechas o WASD para caminar, Espacio para usar cosas y para los minijuegos, Esc pausa.
- **Celular:** arrastra en la mitad izquierda para caminar y pícale a la mano para usar cosas.

Minijuegos: voltearte en la cama (pulsa muchas veces) y empujar la puerta (mantén apretado).

## Cómo se logra el look
- 12 cuadros por segundo; la cámara nunca queda exactamente en el mismo lugar.
- `tinta()` le agrega a cada material un rayado de plumilla en el espacio del mundo: más sombra = más líneas, más gruesas y cruzadas. En el bicho se vuelven anillos que rodean el cuerpo.
- Un pase final dibuja el contorno de tinta, hace temblar el trazo y le pone grano de papel y viñeta.
- Todo el sonido también es código (Web Audio): el tren, la campanita del metro, el tubo de luz, el reloj, el teléfono, la alarma, las patitas, el chillido del bicho y una cajita de música para el final.

`boceto.html` es el boceto del bicho que se aprobó antes de hacer el juego.

## Probar en local
```bash
python3 -m http.server 8000   # en la raíz del repo
# abrir http://localhost:8000/metamorfosis/
# o la portada con los dos capítulos: http://localhost:8000/libro/
# ?rapido en la URL acelera el juego 4 veces (solo para pruebas)
```

## Que se vea hecho a mano

- **Ritmo de stop motion irregular:** a veces un cuadro se repite o tarda un poco más. De vez en cuando la cámara recibe un golpecito o la luz baja por un momento. Cada pieza se vuelve a pintar a su propio ritmo.
- **Muñecos de plastilina:** se deforman un poquito entre cuadros y tienen huellas de dedos. La ropa tiene textura de tela.
- **Letras a mano** (Caveat y Caveat Brush, licencia OFL, en `fonts/`). Los menús son de cartón con cinta adhesiva y cada papel tiene un corte distinto.
- **Texturas** en `texturas/` (papel, cartón, tela, plastilina, madera). Para cambiar una, reemplaza la foto con el mismo nombre.
- **Sonidos grabados** en `audio/`, todos CC0 (uso libre, sin atribución obligatoria):
  - pasos, toquidos, rieles y caídas: *Impact Sounds* de Kenney (kenney.nl);
  - teléfono, vibración, despertador, puerta corrediza, hoja y campanitas: *SFX Kit* de Wyzowl.

  - **voces:** sílabas de personas reales cortadas en un murmullo sin palabras (como hablan los muñecos en stop motion), una voz para cada personaje:
    - mamá y Yui: *Voice Clip Packs for Visual Novels and RPGs* de cicifyre (OpenGameArt, CC0), con sus suspiros, risas y sustos;
    - Kenji, Sakura y el señor Tanaka: *Voiceover Pack* de Kenney (CC0);
    - el susto de Tanaka: *Voice Clip Pack: Male Adventurer RPG* de wolfwoot (OpenGameArt, CC0).
  - **el tren del metro:** grabado dentro de un tren eléctrico de verdad, *Northern Trains 323239, Crewe to Manchester* de TheFrog001 (Wikimedia Commons, CC0).

  Solo el aire de la ciudad y el zumbido de la lámpara siguen hechos con código. Si falta un archivo grabado, el juego usa el sonido de código.
- **Créditos y detrás de cámaras** al terminar el juego.
