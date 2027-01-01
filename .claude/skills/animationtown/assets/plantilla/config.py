"""Configuración única del episodio: tiempos, elenco, cámaras y subtítulos."""
import os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
LIBS, SHOTS, RENDERS, OUT = (os.path.join(ROOT, d) for d in ("libs", "shots", "renders", "out"))
REAL, AUDIO, FONTS = (os.path.join(ROOT, d) for d in ("assets_reales", "audio", "fonts"))
LIB_CHARS = os.path.join(LIBS, "personajes.blend")
LIB_ENV = os.path.join(LIBS, "pueblo.blend")
LIB_PROPS = os.path.join(LIBS, "props.blend")

NOMBRE = "episodio"
FPS, W, H, END = 24, 1080, 1920, 144

# Cuadros inclusivos y seguidos; el último debe ser END.
TIMELINE = {1: (1, 72), 2: (73, 144)}
PRODUCTO = None    # número de la escena con pedestales + foto/logo reales, o None

# Calidad: (escala %, muestras, umbral de ruido)
QUALITY = {"preview": (33, 12, 0.25), "draft": (50, 48, 0.08), "final": (100, 224, 0.015)}

PAL = dict(  # sRGB
    negro="#17171b", carbon="#26262c", esmeralda="#0b6b45", esmeralda_osc="#07492f", mostaza="#f2b01e",
    crema="#f4e6c8", oro="#d9a441", rojo="#b3262b", terracota="#c8623a", teja="#b9512c",
    rosa="#e0457b", turquesa="#2fb5b0", durazno="#f0b184", ocre="#dd9a3c", lila="#a888c9",
    azul="#3d74b8", piedra="#cdb792", piedra_osc="#8f7c62", madera="#6b3d22", hoja="#4f8a3c",
    agave="#5f9c86", peste="#a5dc3a", ambar="#ff9a2e", blanco="#fbf7ee", arena="#b9a688",
    gris="#8d8780", cafe="#4a2c1c")

# --- ELENCO ------------------------------------------------------------------------------------
# hair: slick side messy curly bun braids sombrero | outfit: bomber suit shirt knit
# belly/chest: silueta (1 = neutra) | eye_r ojo | lid párpado (34 = tranquilo) | opcionales: skirt glasses stache stubble big_nose
HEROES = {
    "meche": dict(skin="#cf9163", top="rojo", pants="#5a2f3a", shoes="#3a2115", hair="bun", hair_c="#2a1712", outfit="knit",
                  skirt="#5a2f3a", belly=1.22, chest=1.0, brow_w=.026),
    "tono": dict(skin="#b97a50", top="crema", pants="#4b4038", shoes="#2e211a", hair="sombrero", hair_c="#3b241a", outfit="shirt",
                 stache="#3b241a", stache_k=1.0, belly=.9, chest=1.02, lid=28),
}
VILLAGERS = {
    "v_lupita": dict(skin="#c98a5e", top="rosa", pants="#7a3f6c", shoes="#3a2115", hair="braids", hair_c="#1c1210", outfit="knit", skirt="#8a3f78", chest=.9),
    "v_donjose": dict(skin="#b97a50", top="crema", pants="#6f6250", shoes="#4a2f1e", hair="sombrero", hair_c="#c9c2b8", outfit="shirt", stache="#c9c2b8", belly=1.1),
    "v_abuela": dict(skin="#dfa883", top="lila", pants="#6c5a80", shoes="#40303a", hair="bun", hair_c="#ece7e0", outfit="knit", skirt="#6c5a80", glasses=True, belly=1.12),
    "v_beto": dict(skin="#d39a6c", top="turquesa", pants="#4a5570", shoes="blanco", hair="curly", hair_c="#22150f", outfit="knit"),
    "v_carmen": dict(skin="#e6b18c", top="terracota", pants="#3f6a66", shoes="#3a2115", hair="bun", hair_c="#6b3318", outfit="shirt", skirt="#3f6a66", chest=.92),
    "v_memo": dict(skin="#a96d45", top="azul", pants="#8d7a5c", shoes="#3a2115", hair="messy", hair_c="#17100d", outfit="knit", belly=1.2),
}

# --- CÁMARAS ------------------------------------------------------------------------------------
# (nombre, f_ini, f_fin, lente mm, pos_ini, pos_fin, mira_ini, mira_fin, f-stop, mano_alzada)
# La mira también es el foco. Tomas seguidas, sin huecos, dentro de su escena.
CAMS = {
    1: [("1A", 1, 72, 46, (.3, -5.6, 1.2), (0, -4.9, 1.35), (0, 0, 1.15), (0, 0, 1.22), 3.5, .02)],
    2: [("2A", 73, 144, 30, (.9, -4.6, 1.3), (2.2, -6.2, 3.4), (0, .4, 1.1), (-.4, 2.2, .9), 5.6, .01)],
}

# --- SUBTÍTULOS --------------------------------------------------------------------------------
# (f_ini, f_fin, "texto con *resaltado*", color de PAL). Dos a cuatro palabras.
CAPTIONS = [
    (4, 36, "Nadie le *compraba*", "ambar"), (38, 70, "a doña *Meche.*", "rosa"), (78, 142, "Hasta *hoy.*", "turquesa"),
]
