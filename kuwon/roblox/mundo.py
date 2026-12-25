"""El mundo de "KUWON: Escapa de la fabrica" para Roblox, hecho con piezas de Roblox.
Medidas en studs. x = lado, y = alto, d = lo que has avanzado (en Roblox es -z)."""
import math, random

azar = random.Random(28976)
PIEZAS = []   # cada pieza: dict(n, carpeta, forma, p, s, r, color, mat, ...)
CARPETA = 'Mundo'

# paleta: porcelana, naranja Jiun, verde maquina, hierro y luz ambar
PORCELANA, NARANJA, VERDE, HIERRO = (236, 230, 218), (226, 108, 34), (46, 74, 66), (44, 46, 50)
HUESO, OXIDO, NEGRO, CONCRETO = (196, 186, 166), (122, 70, 44), (18, 18, 20), (98, 96, 92)
AMBAR, AGUA, ROJO, FUNDIDO = (255, 196, 120), (70, 205, 235), (255, 46, 30), (255, 104, 20)
OJO, ORO = (150, 255, 90), (214, 168, 84)


def pieza(p, s, color, mat='SmoothPlastic', n='Pieza', forma='Block', r=(0, 0, 0), choca=True, trans=0., sombra=True, luz=None, texto=None, refl=0., carpeta=None):
    """r = (giro, cabeceo, lado) en grados. luz = (color, alcance, brillo). texto = (letrero, color, cara)."""
    q = dict(n=n, carpeta=carpeta or CARPETA, forma=forma, p=(p[0], p[1], -p[2]), s=s, r=r, color=color, mat=mat, choca=choca, trans=trans, sombra=sombra, luz=luz, texto=texto, refl=refl)
    PIEZAS.append(q)
    return q


def adorno(p, s, color, mat='SmoothPlastic', **k):
    return pieza(p, s, color, mat, **{'choca': False, 'sombra': False, **k})


def tubo(p, largo, grueso, color, mat='Metal', eje='d', **k):
    """Cilindro. En Roblox el eje del cilindro es x."""
    r = {'x': (0, 0, 0), 'd': (90, 0, 0), 'y': (0, 0, 90)}[eje]
    return adorno(p, (largo, grueso, grueso), color, mat, forma='Cylinder', r=r, **k)


def lampara(x, y, d, color=AMBAR, alcance=52, brillo=1.7, ancho=14):
    adorno((x, y + .8, d), (ancho + 1.6, 1.2, 4), HIERRO, 'Metal')
    adorno((x, y, d), (ancho, .5, 2.4), color, 'Neon', luz=(color, alcance, brillo))
    for s in (-1, 1):
        adorno((x + s * ancho * .4, y + 5, d), (.25, 8, .25), NEGRO, 'Metal')


def letrero(x, y, d, w, h, texto, color=PORCELANA, fondo=NEGRO, cara='Back', r=(0, 0, 0)):
    adorno((x, y, d), (w, h, .6), fondo, 'SmoothPlastic', texto=(texto, color, cara), r=r)


def nave(d0, d1, w, h, piso=True, color=CONCRETO, cada=24):
    """Un tramo de fabrica: muros con costillas, tuberias, zoclo y techo con vigas."""
    L, m = d1 - d0, (d0 + d1) / 2
    if piso:
        pieza((0, -1, m), (w * 2, 2, L), (74, 74, 74), 'Concrete')
        for s in (-1, 1):
            adorno((s * (w - 5), .04, m), (1, .1, L), NARANJA, 'SmoothPlastic')
    for s in (-1, 1):
        pieza((s * (w + 1), h / 2 - 15, m), (2, h + 30, L), color, 'Concrete')
        adorno((s * (w - .3), 5, m), (.8, 10, L), VERDE, 'Metal')
        adorno((s * (w - .8), 10.3, m), (1.4, .7, L), HUESO, 'Metal')
        tubo((s * (w - 2.4), h - 7, m), L, 2.6, OXIDO, 'CorrodedMetal')
        tubo((s * (w - 5), h - 5, m), L, 1.4, HUESO)
        tubo((s * (w - 1.8), h - 10.5, m), L, 1., AGUA, 'Glass', trans=.25)
    pieza((0, h + 1, m), (w * 2 + 4, 2, L), (58, 58, 60), 'Metal')
    n = max(1, round(L / cada))
    for i in range(n + 1):
        d = min(d1 - 1, max(d0 + 1, d0 + i * L / n))
        for s in (-1, 1):
            pieza((s * (w - 1.2), h / 2, d), (3, h, 3.4), HIERRO, 'Metal')
            adorno((s * (w - 2.9), 6.4, d), (.5, 3.4, 2.2), NARANJA)
            adorno((s * (w - 5), h - 3.4, d), (11, 1.4, 1.4), HIERRO, 'Metal', r=(0, 0, s * -36))
        adorno((0, h - 1.6, d), (w * 2, 2.6, 1.8), HIERRO, 'Metal')
        adorno((0, h - 5.2, d), (w * 2 - 12, .8, 1.2), HIERRO, 'Metal')


def muro_puerta(d, w, h, pw, ph, color=CONCRETO):
    """Muro que cruza la nave con un hueco al centro."""
    l = w - pw / 2
    for s in (-1, 1):
        pieza((s * (pw / 2 + l / 2), h / 2, d), (l, h, 3), color, 'Concrete')
        pieza((s * (pw / 2 + 1), ph / 2, d), (2.4, ph + 1, 4.4), NARANJA, 'Metal')
    pieza((0, (h + ph) / 2, d), (pw, h - ph, 3), color, 'Concrete')
    pieza((0, ph + 1, d), (pw + 4.4, 2, 4.4), NARANJA, 'Metal')


def robot_colgado(x, d, y=9.5, luz=False):
    """Un robot dormido, colgado de su riel. y = alto del pecho."""
    a = lambda dx, dy, dd, s, c, m='SmoothPlastic', **k: adorno((x + dx, y + dy, d + dd), s, c, m, **k)
    a(0, 0, 0, (3.1, 2.7, 1.9), PORCELANA)
    a(0, .3, -1.02, (1.5, 1.5, .3), HIERRO, 'Metal')
    a(0, .3, -1.2, (.7, .7, .7), NARANJA, 'SmoothPlastic', forma='Ball')
    a(0, -1.9, 0, (1.7, 1.3, 1.3), HIERRO, 'Metal')
    a(0, -2.9, 0, (2.3, 1., 1.6), PORCELANA)
    a(0, 2.55, -.35, (2., 2.2, 2.), PORCELANA, forma='Ball')
    a(0, 2.4, -.95, (1.5, .9, 1.), NEGRO, 'Glass')
    for s in (-1, 1):
        if luz:
            a(s * .38, 2.4, -1.5, (.22, .5, .12), AMBAR, 'Neon')
        a(s * 2.05, .75, 0, (1.5, 1.5, 1.5), NARANJA, forma='Ball')
        a(s * 2.15, -1.1, 0, (.85, 2.6, .85), PORCELANA)
        a(s * 2.15, -3.3, -.1, (.75, 2.1, .75), HIERRO, 'Metal')
        a(s * .75, -4.7, 0, (1.05, 2.8, 1.1), PORCELANA)
        a(s * .75, -7.1, 0, (.9, 2.4, .95), PORCELANA)
        a(s * .75, -8.5, -.3, (1., .6, 1.8), HIERRO, 'Metal')
    a(0, 5.5, .2, (.5, 5, .5), HIERRO, 'Metal')
    a(0, 8, .2, (2.4, .8, 1.4), NARANJA, 'Metal')


def caja(x, y, d, s, color=None, r=0):
    c = color or azar.choice([OXIDO, VERDE, HUESO, HIERRO, (150, 92, 48)])
    pieza((x, y + s / 2, d), (s, s, s), c, 'Metal', r=(r, 0, 0))
    adorno((x, y + s / 2, d), (s * 1.02, s * .16, s * 1.02), tuple(int(v * .6) for v in c), 'Metal', r=(r, 0, 0))


# ---------------------------------------------------------------- lo que se mueve: lo lee el codigo
MAPA = dict(puntos=[], peligros=[], bandas=[], celdas=[], nodos=None, rondas=[], fuentes=[], frases=[])


def punto(n, x, y, d, ancho):
    """Lugar donde regresas si te atrapan."""
    MAPA['puntos'].append(dict(x=x, y=y, z=-d, ancho=ancho))
    adorno((x, y - 2.9, d), (12, .3, 12), AGUA, 'Neon', trans=.45, n=f'Punto{n}')
    adorno((x, y - 2.8, d), (10.6, .32, 10.6), HIERRO, 'DiamondPlate')


def fuente(x, d):
    MAPA['fuentes'].append(dict(x=x, z=-d))
    pieza((x, 1, d), (8, 2, 8), PORCELANA)
    adorno((x, 2.05, d), (6.6, .3, 6.6), AGUA, 'Glass', trans=.2, luz=(AGUA, 18, 1.4))
    pieza((x, 4, d), (2, 8, 2), HUESO, 'Metal')
    tubo((x, 7, d - 1.5), 3, .8, NARANJA)
    adorno((x, 4.6, d - 2.6), (.5, 5, .5), AGUA, 'Neon', trans=.35)


# ---------------------------------------------------------------- A. el despertar
def despertar():
    nave(-8, 120, 36, 44)
    pieza((0, 22, -9), (76, 48, 2), CONCRETO, 'Concrete')
    letrero(0, 27, -7.6, 46, 13, 'JIUN · LÍNEA 07', NARANJA, cara='Front')
    for x in (-26, -14, 14, 26):
        pieza((x, 18.2, 56), (1.4, 1.2, 124), HIERRO, 'Metal', choca=False)
        for d in range(6, 116, 13):
            robot_colgado(x, d + (4 if abs(x) > 20 else 0), luz=azar.random() < .12)
    for x in (-26, -14, 14, 26):  # barandal bajo: el paso va al centro
        pieza((x * .72 if abs(x) < 20 else x * 1.3, 1, 56), (.6, 2.2, 118), HIERRO, 'Metal')
    for i, d in enumerate((14, 44, 74, 104)):
        lampara(0, 33, d)
    for s in (-1, 1):  # flechas en el piso
        for d in range(22, 116, 12):
            adorno((s * 1.6, .06, d), (.9, .12, 4.4), NARANJA, r=(s * 40, 0, 0))
    adorno((0, .05, 8), (20, .1, 20), HIERRO, 'DiamondPlate')
    punto(0, 0, 3.2, 10, 72)
    fuente(-7, 98)
    muro_puerta(120, 36, 44, 22, 18)
    letrero(0, 25, 118, 30, 6, 'PRENSAS', PORCELANA)


# ---------------------------------------------------------------- B. las prensas
def banda(x, d0, d1, w, vel):
    m, L = (d0 + d1) / 2, d1 - d0
    MAPA['bandas'].append(dict(n=f'Banda{len(MAPA["bandas"])}', v=vel))
    pieza((x, -.6, m), (w, 1.2, L), (34, 34, 36), 'DiamondPlate', n=MAPA['bandas'][-1]['n'])
    for s in (-1, 1):
        pieza((x + s * (w / 2 + .6), -.4, m), (1.2, 2, L), NARANJA, 'Metal')
        for d in range(int(d0) + 6, int(d1), 18):
            pieza((x + s * (w / 2 - 1), -16, d), (2, 30, 2), HIERRO, 'Metal')
    for d in range(int(d0) + 3, int(d1) - 1, 6):  # rayas que corren con la banda
        adorno((x, .06, d), (w - 2, .1, .7), ORO, n=f'Raya{len(MAPA["bandas"]) - 1}')


def peligro(tipo, **k):
    k.update(tipo=tipo, n=f'Peligro{len(MAPA["peligros"])}')
    if 'd' in k:
        k['z'] = -k.pop('d')
    MAPA['peligros'].append(k)
    return k['n']


def prensa(x, d, w, fase, ciclo=3.2):
    n = peligro('prensa', x=x, d=d, y=15, baja=10.6, ciclo=ciclo, fase=fase, sx=w, sy=8, sz=9)
    pieza((x, 15, d), (w, 8, 9), VERDE, 'Metal', n=n, carpeta='Moviles')
    pieza((x, 10.7, d), (w + .2, .6, 9.2), ORO, 'Metal', n=n + '_a', carpeta='Moviles', choca=False)
    pieza((x, 26, d), (3, 22, 3), HUESO, 'Metal', n=n + '_b', carpeta='Moviles', choca=False)
    for s in (-1, 1):
        pieza((x + s * (w / 2 + 2.6), 14, d), (2.4, 30, 5), HIERRO, 'Metal')
        adorno((x + s * (w / 2 + 2.6), 6, d - 2.7), (1.4, 5, .3), ROJO, 'Neon', luz=(ROJO, 14, .9))
    pieza((x, 30, d), (w + 9, 4, 7), HIERRO, 'Metal')


def prensas():
    nave(120, 340, 40, 48, piso=False)
    pieza((0, -30, 230), (80, 2, 220), FUNDIDO, 'CrackedLava')
    adorno((0, -28.7, 230), (78, .4, 218), FUNDIDO, 'Neon', trans=.35)
    for d in (140, 180, 220, 260, 300):
        for s in (-1, 1):
            adorno((s * 26, -24, d), (3, 1, 3), FUNDIDO, 'Neon', luz=(FUNDIDO, 58, 2.2))
    for d in (150, 212, 282, 330):
        lampara(0, 38, d, alcance=58)
    pieza((0, -1, 123), (40, 2, 8), CONCRETO, 'Concrete')
    banda(0, 127, 172, 16, 5)
    for i, d in enumerate((136, 150, 164)):
        prensa(0, d, 16, i * .36)
    pieza((0, -1, 180), (30, 2, 16), CONCRETO, 'Concrete')
    punto(1, 0, 3.2, 180, 60)
    for i, d in enumerate((196, 212, 228)):  # charolas que cruzan
        n = peligro('charola', x=0, d=d, y=-.6, ancho=9, ciclo=9, fase=i * .18)
        pieza((0, -.6, d), (18, 1.2, 13), PORCELANA, 'Metal', n=n, carpeta='Moviles')
        pieza((0, -.05, d), (18.4, .3, 13.4), NARANJA, 'Metal', n=n + '_a', carpeta='Moviles', choca=False)
        adorno((0, -3, d), (60, 1.2, 1.2), HIERRO, 'Metal')
    pieza((0, -1, 244), (30, 2, 16), CONCRETO, 'Concrete')
    punto(2, 0, 3.2, 244, 60)
    banda(0, 252, 318, 24, -3)
    for i, d in enumerate((266, 285, 304)):  # brazos que barren: se saltan
        n = peligro('brazo', x=0, d=d, y=2.1, largo=21, ciclo=7 - i * .5, fase=i * .33, dir=1 - 2 * (i % 2))
        pieza((0, 2.1, d), (21, 1.3, 1.3), ROJO, 'Neon', n=n, carpeta='Moviles', choca=False, r=(0, 0, 0))
        pieza((0, 3, d), (3.4, 6, 3.4), HIERRO, 'Metal')
        adorno((0, 6.4, d), (3, 3, 3), NARANJA, forma='Ball')
    pieza((0, -1, 329), (34, 2, 22), CONCRETO, 'Concrete')
    punto(3, 0, 3.2, 330, 60)
    fuente(12, 332)
    muro_puerta(340, 40, 48, 20, 18)
    letrero(0, 25, 338, 34, 6, 'ALMACÉN', PORCELANA)


# ---------------------------------------------------------------- C. el almacen
XS, DS = [-64, -32, 0, 32, 64], [360, 406, 452, 498, 544]


def anaquel(x, d):
    """Doce lugares de 20 x 34. El panel de en medio tapa la vista de los guardias."""
    pieza((x, 8, d), (1, 16, 32), VERDE, 'Metal')
    for dx in (-9.4, 9.4):
        for dd in (-16, 0, 16):
            pieza((x + dx, 9, d + dd), (.9, 18, .9), NARANJA, 'Metal')
    for y in (.6, 6.6, 12.6):
        pieza((x, y, d), (19.6, .8, 33), HIERRO, 'Metal')
        for lado in (-1, 1):
            dd = -13.5
            while dd < 14:
                s = azar.choice([4., 4.8, 5.2])
                if azar.random() < .9 or y < 1:
                    caja(x + lado * 5.2, y + .4, d + dd, s, r=azar.choice([0, 0, 4, -5]))
                dd += 6.6
    for lado in (-1, 1):
        adorno((x, 15.6, d + lado * 16.7), (7, 3, .4), NEGRO, texto=(f'{azar.choice("ABCD")}-{azar.randint(10, 99)}', AMBAR, 'Back' if lado < 0 else 'Front'))


def almacen():
    nave(340, 560, 80, 42, cada=36)
    for x in (-48, -16, 16, 48):
        for d in (383, 429, 475, 521):
            anaquel(x, d)
    for i, d in enumerate(DS):
        for x in (XS[1:4:2] if i % 2 else XS[0:5:2]):
            lampara(x, 31, d, alcance=60, brillo=1.5, ancho=10)
    MAPA['nodos'] = dict(xs=XS, zs=[-d for d in DS])
    # rondas: esquinas [columna, fila] que recorre cada guardia
    MAPA['rondas'] = [[[1, 2], [1, 4], [2, 4], [2, 2]], [[4, 2], [5, 2], [5, 4], [4, 4]], [[2, 5], [2, 3], [4, 3], [4, 5]]]
    for i, (x, d) in enumerate([(-72, 383), (72, 383), (-72, 475), (72, 475), (-32, 429), (32, 429), (-72, 536), (72, 536)]):
        MAPA['celdas'].append(dict(x=x, z=-d))
        pieza((x, .9, d), (4.4, 1.8, 4.4), HIERRO, 'Metal')
        adorno((x, 1.9, d), (3.4, .3, 3.4), ORO, 'Metal')
    # el reactor y la salida
    pieza((14, 1.5, 552), (9, 3, 9), HIERRO, 'DiamondPlate')
    tubo((14, 7, 552), 9, 6, AGUA, 'Glass', eje='y', trans=.55, n='ReactorVidrio')
    tubo((14, 3.4, 552), .8, 4.6, ORO, 'Metal', eje='y')
    pieza((14, 12, 552), (7.5, 1.4, 7.5), HIERRO, 'Metal')
    for i in range(3):
        adorno((11.4 + i * 2.6, 2.2, 547.3), (1.8, 1.2, .3), (70, 20, 14), 'Neon', n=f'Foco{i + 1}')
    pieza((14, 3, 547.6), (8, 1.6, .5), NEGRO, n='Reactor', choca=False, trans=1)
    fuente(-74, 360)
    fuente(74, 505)
    muro_puerta(560, 80, 42, 22, 20)
    pieza((0, 10, 560), (22, 20, 2), VERDE, 'Metal', n='Porton', carpeta='Moviles')
    for i in range(-2, 3):
        pieza((i * 4.2, 10, 558.8), (.8, 19, .5), ORO, 'Metal', n=f'Porton_{i + 3}', carpeta='Moviles', choca=False)
    letrero(0, 27, 558, 30, 6, 'SALIDA', ROJO)


# ---------------------------------------------------------------- D. el tunel
def tunel():
    nave(560, 800, 18, 26, piso=False, color=(70, 66, 64), cada=20)
    pieza((0, -30, 680), (36, 2, 240), FUNDIDO, 'CrackedLava')
    for a, b in ((560, 604), (609.5, 662), (668.5, 722), (729, 800)):
        pieza((0, -1, (a + b) / 2), (36, 2, b - a), (66, 64, 64), 'DiamondPlate')
        for q in (a, b):
            adorno((0, .05, q + (.8 if q == a else -.8)), (36, .12, 1.4), ORO)
    for i, d in enumerate((580, 626, 650, 686, 712, 750, 780)):
        for s in (-1, 1):
            adorno((s * 16.4, 15, d), (1, 1.8, 4), ROJO, 'Neon', luz=(ROJO, 40, 2.1) if s == (-1) ** i else None, n='LuzAlarma')
    for i, d in enumerate((590, 640, 700, 762)):  # puertas que muerden
        n = peligro('muerde', x=0, d=d, y=9, abre=15, ciclo=2.9 - i * .12, fase=i * .27, sx=15, sy=18, sz=3)
        for s, q in ((-1, 'I'), (1, 'D')):
            pieza((s * 15, 9, d), (15, 18, 3), HIERRO, 'Metal', n=n + q, carpeta='Moviles')
            pieza((s * 8, 9, d), (1.2, 18, 3.2), ORO, 'Metal', n=n + q + '_a', carpeta='Moviles', choca=False)
    for i, d in enumerate((652, 712, 780)):  # laser que sube y baja
        n = peligro('laser', x=0, d=d, y=3.6, sube=2.9, ciclo=2.6, fase=i * .4)
        adorno((0, 3.6, d), (33, .45, .45), ROJO, 'Neon', n=n, carpeta='Moviles')
        for s in (-1, 1):
            pieza((s * 16.4, 5, d), (1.6, 10, 2), NEGRO, 'Metal')
    punto(4, 0, 3.2, 570, 30)
    punto(5, 0, 3.2, 682, 30)
    muro_puerta(800, 18, 26, 20, 17)


# ---------------------------------------------------------------- E. afuera
def torre(x, d, w, h, base):
    """Torre de Beijing en 28,976: terrazas apiladas que se van angostando, con faldon curvo y jardin."""
    y, n = base, azar.randint(3, 5)
    c = azar.choice([HUESO, (150, 120, 104), (112, 118, 122), (168, 142, 118)])
    giro = azar.choice([0, 15, 30, 45])
    for i in range(n):
        q = w * (1 - i * .15)
        H = h / n
        adorno((x, y + H / 2, d), (q, H, q), c, 'Concrete', r=(giro, 0, 0))
        adorno((x, y + H, d), (q * 1.22, 4, q * 1.22), OXIDO, 'Metal', r=(giro, 0, 0))
        adorno((x, y + H + 3, d), (q * .96, 2, q * .96), (72, 104, 62), 'Grass', r=(giro, 0, 0))
        for f in (.3, .62):
            adorno((x, y + H * f, d), (q * 1.015, 2.2, q * 1.015), AMBAR, 'Neon', r=(giro, 0, 0), trans=.25)
        y += H
    adorno((x, y + 14, d), (2, 28, 2), HIERRO, 'Metal')


def afuera():
    pieza((0, -2, 860), (70, 4, 120), (104, 98, 92), 'Concrete')
    pieza((0, 12, 801.6), (260, 90, 2), CONCRETO, 'Concrete', n='Fachada')['p'] = (0, 63, -803)
    for s in (-1, 1):
        pieza((s * 74, -14, 803), (110, 140, 6), CONCRETO, 'Concrete')
        for i in range(5):
            adorno((s * (26 + i * 22), 24, 807), (5, 150, 5), HIERRO, 'Metal')
        pieza((s * 34, 2, 860), (1.4, 4, 120), HUESO, 'Metal')
        for d in range(812, 920, 18):
            adorno((s * 34, 5.4, d), (1.6, 3, 1.6), AMBAR, 'Neon', luz=(AMBAR, 20, .8) if d % 36 == 20 else None)
    pieza((0, 2, 919), (70, 4, 1.4), HUESO, 'Metal')
    letrero(0, 38, 807, 92, 18, '九云 JIUN', NARANJA, cara='Front')
    adorno((0, .06, 884), (30, .12, 30), NARANJA, n='Meta')
    adorno((0, .1, 884), (27, .14, 27), HIERRO, 'DiamondPlate')
    # el camion que va a Kirguistan
    a = lambda x, y, d, s, c, m='Metal', **k: pieza((22 + x, y, 896 + d), s, c, m, **k)
    a(0, 6.5, 0, (10, 9, 22), VERDE); a(0, 6.5, -11.1, (8.6, 7.6, .4), NEGRO)
    a(0, 11.4, 0, (10.6, 1, 22.6), HUESO); a(0, 5, 15, (9.4, 7, 7), NARANJA)
    a(0, 6.6, 18.4, (8, 2.6, .5), NEGRO, 'Glass')
    for dd in (-8, 0, 14):
        for s in (-1, 1):
            tubo((22 + s * 4.6, 1.6, 896 + dd), 1.6, 3.4, NEGRO, 'SmoothPlastic', eje='x')
    # la ciudad
    puestos = []
    for i in range(400):
        x, d = azar.uniform(-900, 900), azar.uniform(960, 1700)
        w = azar.uniform(46, 96)
        if abs(x) < 70 + (d - 960) * .16 or any(math.hypot(x - a, d - b) < (w + c) * .8 for a, b, c in puestos):
            continue
        puestos.append((x, d, w))
        if len(puestos) > 44:
            break
    for x, d, w in puestos:
        torre(x, d, w, azar.uniform(170, 430) * (1.25 if abs(x) > 420 else .8), -210)
    pieza((0, -214, 1330), (2000, 6, 1100), (120, 96, 78), 'Concrete', choca=False)
    for i in range(12):  # avenidas de luz alla abajo
        adorno((azar.uniform(-700, 700), -210, 1330), (6, 1, 1060), AMBAR, 'Neon', trans=.3, r=(azar.uniform(-8, 8), 0, 0))
    adorno((60, 40, 2040), (330, 330, 330), (255, 158, 84), 'Neon', forma='Ball', n='Sol')


def frases():
    for i, (d, c) in enumerate([(6, 'f1'), (60, 'f2'), (121, 'f3'), (342, 'f4'), (566, 'f5'), (806, 'f6')]):
        MAPA['frases'].append(dict(z=-d, c=c))


# ---------------------------------------------------------------- modelos sueltos (el codigo los copia)
def guardia():
    """Rastreador de la Camada: cuadrupedo negro de lomo dentado y un solo ojo verde. Mira hacia -z."""
    a = lambda n, x, y, d, s, c=NEGRO, m='Metal', **k: adorno((x, y, d), s, c, m, n=n, carpeta='Guardia', **k)
    a('Cuerpo', 0, 4.1, 0, (2.2, 2, 5.4)); a('Pecho', 0, 4.3, 2.3, (2.7, 2.5, 2)); a('Cadera', 0, 4.2, -2.4, (2.4, 2.2, 1.6))
    a('Cuello', 0, 5.4, 3.5, (1.2, 1.2, 2.4), r=(0, 38, 0)); a('Cabeza', 0, 6.2, 4.7, (1.5, 1.4, 2.2))
    a('Aro', 0, 6.25, 5.85, (1.15, 1.15, .2), OJO, 'Neon', luz=(OJO, 16, 1.6)); a('Ojo', 0, 6.25, 5.95, (.6, .6, .2), (240, 255, 220), 'Neon')
    for s in (-1, 1):
        a('Oreja', s * .55, 7.3, 4.2, (.3, 1.5, .5), r=(0, -20, 0)); a('Linea', s * 1.14, 4.2, 0, (.08, .18, 4.4), OJO, 'Neon')
    for i in range(6):
        a('Lomo', 0, 5.5 - abs(i - 2.5) * .06, 2 - i * .95, (.35, 1.1, .7), HIERRO, r=(0, 30, 0))
    a('Cola', 0, 5.4, -4.2, (.3, .3, 3), r=(0, -35, 0)); a('Punta', 0, 6.3, -5.5, (.45, .45, .45), OJO, 'Neon', forma='Ball')
    for i, (x, d) in enumerate(((-1.25, 2.2), (1.25, 2.2), (-1.2, -2.3), (1.2, -2.3))):
        a(f'Pata{i + 1}', x, 2.3, d, (.7, 4.6, .9)); a(f'Pata{i + 1}', x, .3, d + .3, (.95, .6, 1.5), HIERRO)


def celda():
    adorno((0, 0, 0), (3, 1.7, 1.7), AGUA, 'Neon', forma='Cylinder', r=(0, 0, 90), n='Nucleo', carpeta='Celda', luz=(AGUA, 20, 2))
    for y in (-1.6, 1.6):
        adorno((0, y, 0), (.6, 2.3, 2.3), NARANJA, 'Metal', forma='Cylinder', r=(0, 0, 90), n='Tapa', carpeta='Celda')


for f in (guardia, celda, despertar, prensas, almacen, tunel, afuera, frases):
    f()
