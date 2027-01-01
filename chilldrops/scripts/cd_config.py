"""CHILL DROPS · configuración única del proyecto. Casi todo lo que querrás ajustar vive aquí."""
import os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
LIBS, SHOTS, RENDERS, OUT = (os.path.join(ROOT, d) for d in ("libs", "shots", "renders", "out"))
REAL, AUDIO, FONTS = (os.path.join(ROOT, d) for d in ("assets_reales", "audio", "fonts"))
LIB_CHARS = os.path.join(LIBS, "personajes.blend")
LIB_ENV = os.path.join(LIBS, "pueblo.blend")
LIB_PROPS = os.path.join(LIBS, "props.blend")

FPS, W, H, END = 24, 1080, 1920, 1440

# Línea de tiempo exacta (inclusiva). Suma 1,440 cuadros.
TIMELINE = {1: (1, 120), 2: (121, 336), 3: (337, 576), 4: (577, 912), 5: (913, 1200), 6: (1201, 1440)}

# Calidad: (escala %, muestras, umbral de ruido)
QUALITY = {"preview": (33, 12, 0.25), "draft": (50, 48, 0.08), "final": (100, 224, 0.015)}

PAL = dict(  # sRGB
    negro="#17171b", carbon="#26262c", esmeralda="#0b6b45", esmeralda_osc="#07492f", mostaza="#f2b01e",
    crema="#f4e6c8", oro="#d9a441", rojo="#b3262b", terracota="#c8623a", teja="#b9512c",
    rosa="#e0457b", turquesa="#2fb5b0", durazno="#f0b184", ocre="#dd9a3c", lila="#a888c9",
    azul="#3d74b8", piedra="#cdb792", piedra_osc="#8f7c62", madera="#6b3d22", hoja="#4f8a3c",
    agave="#5f9c86", peste="#a5dc3a", ambar="#ff9a2e", blanco="#fbf7ee", arena="#b9a688",
    gris="#8d8780", cafe="#4a2c1c")

# --- CÁMARAS ------------------------------------------------------------------------------------
# (nombre, f_ini, f_fin, lente mm, pos_ini, pos_fin, mira_ini, mira_fin, f-stop, mano_alzada)
# El foco siempre sigue al punto de mira. Cada corte es su propia cámara + marcador en la línea de tiempo.
CAMS = {
    1: [("1A_estampida", 1, 60, 34, (0.3, -5.2, .8), (0, -6.9, 1.15), (0, 0, 1.15), (0, 0, 1.25), 4.0, .05),
        ("1B_axila", 61, 120, 45, (.35, -4.9, 1.35), (.1, -3.7, 1.45), (0, 0, 1.15), (0, 0, 1.28), 2.8, .02)],
    2: [("2A_balcon", 121, 200, 42, (1.5, 5.6, 1.9), (.7, 6.6, 2.7), (0, 12.1, 4.75), (0, 12.1, 4.85), 4.0, .03),
        ("2B_pareja", 201, 262, 46, (0, -4.3, 1.25), (0, -5.9, 1.35), (0, 0, 1.1), (0, 0, 1.05), 2.8, .015),
        ("2C_perro", 263, 336, 46, (-.5, -5.5, .7), (.1, -5.3, .8), (.2, 0, .9), (-.1, 0, .9), 2.8, .015)],
    3: [("3A_entrada", 337, 424, 44, (.45, -1.2, .55), (-.2, -5.1, 1.2), (0, 3.6, 1.15), (0, -.9, 1.18), 2.8, .015),
        ("3B_congelados", 425, 492, 50, (-1.3, -3.6, 1.35), (1.3, -3.6, 1.35), (-.95, 1.2, 1.25), (.95, 1.2, 1.25), 3.5, .01),
        ("3C_alcalde", 493, 576, 55, (.2, -5.4, 1.35), (0, -3.5, 1.5), (0, 0, 1.28), (0, 0, 1.45), 2.4, .01)],
    4: [("4A_exige", 577, 664, 46, (.3, -5.6, 1.25), (-.1, -5.1, 1.35), (0, 0, 1.15), (0, 0, 1.2), 3.2, .02),
        ("4B_sonrisa", 665, 752, 55, (-.15, -4.4, 1.5), (.25, -3.5, 1.45), (.62, 0, 1.34), (.58, 0, 1.36), 2.2, .01),
        ("4C_macro", 753, 822, 80, (.05, -2.9, 1.5), (-.15, -2.45, 1.42), (.20, -.25, 1.43), (.18, -.25, 1.45), 4.5, .005),
        ("4D_asoma", 823, 912, 42, (0, -5.3, 1.35), (0, -4.7, 1.45), (0, 0, 1.22), (0, .1, 1.32), 7.0, .01)],
    5: [("5A_grua", 913, 1008, 28, (.9, -4.6, 1.3), (2.6, -6.6, 4.3), (0, .4, 1.1), (-.5, 2.6, .8), 5.6, .01),
        ("5B_fila", 1009, 1092, 42, (3.5, -1.4, 1.35), (3.7, 2.6, 1.35), (.1, 1.5, 1.05), (.0, 5.2, 1.05), 3.2, .02),
        ("5C_siete", 1093, 1200, 46, (.5, -7.1, 1.05), (0, -5.5, 1.35), (0, -1.8, 1.12), (0, -1.8, 1.28), 2.8, .02)],
    6: [("6A_heroe", 1201, 1440, 58, (.6, -5.3, 1.3), (0, -4.6, 1.2), (0, 0, 1.12), (0, 0, 1.22), 3.2, 0)],
}

# --- SUBTÍTULOS --------------------------------------------------------------------------------
# *palabra* = resaltada en color. Edítalos libremente; no llevan marca, precio ni promociones.
CAPTIONS = [
    (4, 34, "En este *pueblo*", "ambar"), (35, 60, "todos *huyen*", "turquesa"), (64, 90, "de *todos.*", "rosa"),
    (94, 120, "¡Fuchi, *Chuy!*", "peste"),
    (126, 158, "¡*EMERGENCIA!*", "ambar"), (160, 200, "¡Nadie se *acerque!*", "mostaza"),
    (205, 260, "Adiós, *abrazos.*", "rosa"), (267, 300, "Ni el *perro*", "turquesa"), (301, 336, "se *queda.*", "turquesa"),
    (345, 384, "Hasta que llegó *él.*", "mostaza"), (388, 424, "Y *olía...*", "ambar"),
    (430, 490, "*increíble.*", "ambar"), (500, 570, "Alcalde: *congelado.*", "turquesa"),
    (582, 618, "¡Dime tu", "ambar"), (619, 664, "*SECRETO!*", "ambar"), (676, 712, "Tranqui.", "mostaza"),
    (713, 750, "Es un *decant.*", "mostaza"), (758, 820, "Chiquito, pero *rinde.*", "ambar"),
    (830, 860, "¿Y huele", "turquesa"), (861, 908, "así de *rico?*", "turquesa"),
    (918, 960, "Ahora *todos*", "mostaza"), (961, 1006, "se *juntan.*", "rosa"), (1014, 1088, "Hasta hacen *fila.*", "turquesa"),
    (1098, 1136, "¡Quiero *siete!*", "ambar"), (1137, 1196, "¡Uno por cada *día!*", "mostaza"),
    (1340, 1432, "¿Cuál es el *tuyo?*", "ambar"),
]
