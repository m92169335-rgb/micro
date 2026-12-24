"""Casas donde se entra fuera de la megaciudad: barro en Asoma, piedra y niebla en Kerenn, mimbre en Mbolu, madera pintada en las islas y el cuarto frio del Continente de Datos."""
from interiores import *
def base(c, mat):
    """Cimiento hundido y dos escalones: la casa asienta aunque el suelo baje un poco."""
    box('ci', (c.w+.7, c.d+.7, 1.3), (0, 0, -.68), None, mat, .08, seg=1); [box('es', (c.w*.34, .5, .2), (0, -c.d/2-.6-i*.45, -.12-i*.2), None, mat, .03, seg=1) or S('c', 0, -c.d/2-.6-i*.45, -1.2, -.02-i*.2, c.w*.34, .5) for i in range(3)]
def barro(Z):
    q = random.Random(21); AD = 'adobe|b9804e'
    with local(Z, 'barro', 'El taller del barro', 'ffc078', 1.1):
        c = Casa(12, 11, 4.4, AD, 'adobe|c89a68', 'piedra', 'madera', 2.2, vent=[(-3.8, 1.3), (3.8, 1.3)], marco='madera'); base(c, AD); [lathe('co', [(.95, 0), (.8, 2.4), (.6, 4.4), (.3, 5.6), (0, 5.8)], (x, y, 0), None, AD, seg=18) or S('o', x, y, -.4, 5, .85) for x in (-6, 6) for y in (-5.4, 5.4)]; [cyl('vi', .11, 1.5, (x, -5.9, z), None, 'madera', 'y', seg=8) for x in np.linspace(-4.6, 4.6, 7) for z in (3.7, 4.5)]; box('pr', (11, 10, .5), (0, 0, 4.9), None, AD, .2, seg=2); [ring('an', r, .07, (0, -5.62, 3.6), None, 'laca|8a3a28', 'y', seg=28, sec=6) for r in (.25, .45)]
        # tablillas de barro escritas, por todas las paredes
        for x in np.arange(-4.6, 4.7, .74):
            for z in (1.1, 1.85, 2.6): box('ta', (.6, .09, .6), (x, 5.02, z), None, 'adobe|'+q.choice(('a8683a', 'c08a58', '94603a')), .03, rot(0, q.uniform(-3, 3), 0), seg=1); [box('tr', (q.uniform(.2, .44), .02, .03), (x, 4.965, z+.2-k*.1), None, 'adobe|5a3418', .004, seg=1) for k in range(5)]
        for y in (-1.8, 1.2): [box('re', (.5, 2.4, .06), (-5.35, y, z), None, 'madera', .01, seg=1) for z in (.7, 1.4, 2.1)]; [lathe('va', [(0, 0), (.12, .01), (.2, .18), (.09, .34), (.12, .4)], (-5.35, y+k*.5-.9, z), None, 'adobe|'+q.choice(('8a4a28', 'c8905a', '6a3a24')), seg=14) for z in (.73, 1.43, 2.13) for k in range(4)]; S('c', -5.35, y, 0, 2.2, .6, 2.4)
        mesa(.4, 1.2, 1.1, .7, 'madera', 'madera'); [box('tb', (.4, .5, .07), (.4+a, 1.2+b, .8), None, 'adobe|b87848', .03, rot(0, 0, g), seg=1) for a, b, g in ((-.4, .1, 12), (.35, -.3, -20), (.2, .5, 40))]; [silla(.4+C(a)*1.5, 1.2+Sn(a)*1.5, math.degrees(a)-90, cj='tela|c8653a') for a in (2.6, .4)]
        with en(3.8, 2.6, 0, .06): S('o', 0, 0, 0, .8, .5); cyl('to', .42, .1, (0, 0, .7), None, 'madera', seg=20); cyl('ej', .08, .7, (0, 0, .35), None, 'madera', seg=8); lathe('ol', [(0, 0), (.16, 0), (.26, .2), (.18, .36), (.21, .42)], (0, 0, .75), None, 'adobe|a86a40', seg=18)
        [foco(x, y, 3.3, 'ffc078', 6, .2, .7, 1, 'adobe|8a5030') for x, y in ((-2.6, -1), (2.8, -1), (.4, 2.4))]; tapete(0, -2.6, 5, 2.6, 'a8482e', 'e0b870', .07); planta(-4.6, -4.3, .5)
        punto(.4, -.5, 'Escribir en el barro', 'barro'); punto(-1.8, 3.9, 'Leer las tablillas', 'tablillas'); gente('asoma', 3.8, 1.5, 180, 'trabaja', 'mira'); gente('asoma', .4+C(2.6)*1.5, 1.2+Sn(2.6)*1.5, math.degrees(2.6)-90, 'sentado', sentado=1)
def niebla(Z):
    q = random.Random(22); PI_ = 'piedra|7a7c78'
    with local(Z, 'niebla', 'La casa de la niebla', 'e8f0ff', 1.0):
        c = Casa(11, 10, 4.2, PI_, 'marfil|d0d4cc', 'piedra', 'madera', 2.2, marco='cobre' if 0 else 'bronce'); base(c, PI_)
        for s in (-1, 0, 1): tube('ma', [(s*3.4, 1, 4.4), (s*3.6, .6, 7), (s*3.9, 0, 9.4)], .09, None, 'bronce', sec=8); [box('ve', (2.3-.35*k, .04, .86), (s*3.55, .5-k*.12, 5.5+k*.9), None, 'tela|'+('e8e4d4' if k % 2 else 'c87a4a'), .01, rot(6, 0, s*8), seg=1) for k in range(4)]; tube('tu', [(s*3.4, 1, 4.6), (s*3.4, 5.1, 4.5), (s*3.4, 5.15, 2.2)], .06, None, 'bronce', sec=8)
        for x in (-3.4, 0, 3.4): S('c', x, 4.0, 0, 1.0, 1.7, 1.1); box('pi', (1.7, 1.1, .9), (x, 4.0, .5), None, 'porcelana|c8d8d4', .08, seg=2); box('ag', (1.5, .9, .04), (x, 4.0, .94), None, 'agua|7fc8c8', .01, seg=1); tube('ch', [(x, 4.6, 2.2), (x, 4.5, 1.9), (x, 4.2, 1.8), (x, 4.15, .96)], .035, None, 'vidrio|c8f0f0', sec=8)
        [box('es', (3.0-.5*i, .5, .24), (-4.0, -.9+i*.5, .16+i*.24), None, PI_, .03, seg=1) for i in range(5)]; S('c', -4.0, .1, 0, 1.4, 2.6, 2.5); [planta(-4.0+q.uniform(-.7, .7), -.9+i*.5, .2, '6a9a5a', z=.28+i*.24, s=0) for i in range(5) for _ in range(2)]
        mesa(2.6, -.4, .8, .74, 'madera', 'bronce'); [silla(2.6+C(a)*1.2, -.4+Sn(a)*1.2, math.degrees(a)-90, cj='tela|3a6a7a') for a in (1.6, 4.0, 5.6)]; [lathe('ta', [(0, 0), (.05, 0), (.07, .09)], (2.6+a, -.4+b, .8), None, 'porcelana|d8e4e0', seg=12) for a, b in ((.3, .2), (-.3, 0), (.1, -.4))]; [foco(x, y, 3.1, 'e8f0ff', 5, .2, .7, 2) for x, y in ((-2, -2), (2.6, -.4), (0, 2.6))]; cuadro(5.1, 1.6, 2, 1.8, 1.2, -90, '7aa0a8', 'e8dcc0', 31)
        punto(0, 2.9, 'Beber agua de niebla', 'niebla'); punto(1.5, -1.6, 'Platicar con ellas', 'rumor'); gente('kerenn', 2.6+C(1.6)*1.2, -.4+Sn(1.6)*1.2, math.degrees(1.6)-90, 'sentado', sentado=1); gente('kerenn', -2.2, 3.0, 180, 'trabaja', 'espera')
def mimbre(Z):
    q = random.Random(23); MI = 'madera|9a6a3a'
    with local(Z, 'mimbre', 'La casa tejida', 'ffe0a0', 1.1):
        c = Casa(11, 10, 4.2, 'madera|7a5430', MI, 'madera', 'madera', 2.2, marco='madera'); base(c, 'madera|6a4a2c')
        # costillas vivas que abrazan la casa y se cierran arriba
        for a in np.linspace(0, 2*PI, 19)[:-1]:
            if abs(math.atan2(C(a), -Sn(a))) < .5: continue
            x, y = 6.6*C(a), 6.1*Sn(a); tube('co', [(x, y, -1), (x*1.08, y*1.08, 1.8), (x*.98, y*.98, 4.3), (x*.55, y*.55, 6.6), (0, 0, 7.8)], .15, None, 'corteza|6a4a2c', sec=7); hoj(x*.75, y*.75, 5.6, q.uniform(.7, 1.2), 'hoja|'+q.choice(('4f8a48', '6f9f4c')))
        [ring('ar', 6.3*k, .07, (0, 0, z), None, MI, seg=44, sec=6) for z, k in ((4.7, .92), (5.5, .76), (6.4, .57))]
        for y in (-1.6, 1.4): S('c', 5.0, y, 0, 2.4, .6, 2.4); [box('re', (.5, 2.4, .05), (5.0, y, z), None, 'madera', .01, seg=1) for z in (.6, 1.3, 2.0)]; [lathe('fr', [(0, 0), (.11, 0), (.12, .24), (.06, .3), (.07, .36)], (5.0, y+k*.46-.9, z+.03), None, 'luz|'+q.choice(('a8f070', 'ffd070', '70e8b0'))+'|1.6' if q.random() < .5 else 'vidrio|c8e0a0', seg=12) for z in (.6, 1.3, 2.0) for k in range(5)]
        with en(-2.6, 2.6, 0, .06): S('c', 0, 0, 0, 2, 2.6, .5); [box('te', (.1, .1, 2.2), (s*1.2, 0, 1.1), None, 'madera', .02, seg=1) for s in (-1, 1)]; [box('te', (2.5, .1, .1), (0, 0, z), None, 'madera', .02, seg=1) for z in (.3, 2.1)]; [box('hi', (.02, .02, 1.75), (-1.1+i*.1, 0, 1.2), None, 'tela|e8dcc0', .002, seg=1) for i in range(23)]; [box('tr', (2.2, .04, .09), (0, 0, .4+i*.1), None, 'tela|'+('c8653a', 'e0b050', '4a7a4a', '7a3a48')[i % 4], .008, seg=1) for i in range(9)]
        S('c', 1.6, 4.0, 0, .6, 2, 1); box('ha', (2.2, 1.1, .3), (1.6, 4.0, .35), None, 'tela|c89a5a', .12, seg=2); tapete(0, -1.4, 4.4, 3.2, '4a6a3a', 'e0b050', .07); [foco(x, y, 3.0, 'ffe0a0', 6, .22, .8, 2, 'madera') for x, y in ((-2.6, .4), (2, -1.6), (1.6, 2.6))]; [planta(x, y, .5) for x, y in ((-4.7, -4), (4.6, 4.2))]
        punto(-2.6, 1.5, 'Tejer con ellos', 'tejer'); punto(3.9, 0, 'Mirar las semillas', 'semillas'); gente('mbolu', -.6, 2.4, 100, 'trabaja', 'mira'); gente('mbolu', 3.4, 2.2, 90, 'mira', 'espera')
def abuela(Z):
    q = random.Random(24); PA = 'madera|2f8a8a'
    with local(Z, 'abuela', 'La casa de la abuela Cande', 'ffc890', 1.1):
        c = Casa(10.5, 9.5, 3.6, PA, 'madera|e8c878', 'madera', 'madera', 1.8, marco='laca|e86a4a'); base(c, 'piedra')
        for s in (-1, 1): box('te', (11.8, 6.0, .16), (0, s*2.6, 5.0), None, 'tubo|b8482e', .02, rot(-s*30, 0, 0), seg=1)
        [box('fr', (.3, .3, 1.1), (s*5.1, 0, 4.4), None, PA, .02, seg=1) for s in (-1, 1)]; S('c', 0, 0, 3.6, 6, 10, 6); [box('ta', (.05, .04, 3.4), (x, -4.77, 1.75), None, 'madera|237070', .005, seg=1) for x in np.arange(-5, 5.1, .42) if abs(x) > 1.1]; [planta(x, -5.6, .32, 'e8788a', 'tubo|e8c04a', z=-.1) for x in (-3.6, -2.8, 3.0, 3.8)]
        with en(3.5, 3.4, 0, .06): S('c', 0, 0, 0, 1, 2.4, 1); box('es', (2.4, .9, .86), (0, 0, .43), None, 'viga', .04, seg=1); [ring('ho', .2, .03, (x, 0, .88), None, 'goma_v', seg=18) for x in (-.6, .6)]; lathe('ol', [(0, 0), (.24, 0), (.27, .3), (.25, .3), (.22, .05)], (-.6, 0, .9), None, 'tubo|c84a3a', seg=20); cyl('so', .23, .02, (-.6, 0, 1.12), None, 'luz|ffa850|1.2', seg=18); box('fu', (.7, .03, .3), (0, -.46, .4), None, 'luz|ff7a2a|5', .02, seg=1); cyl('ch', .14, 2.6, (.7, .2, 2.2), None, 'viga', seg=12)
        mesa(.6, .2, 1.0, .74, 'madera|b8743a', 'madera'); [silla(.6+C(a)*1.4, .2+Sn(a)*1.4, math.degrees(a)-90, 'madera', 'tela|'+t) for a, t in ((.7, 'e86a4a'), (2.4, '3a7a9a'), (3.9, 'e0b040'), (5.5, '6a9a4a'))]; [lathe('pl', [(0, 0), (.1, .01), (.15, .06)], (.6+C(a)*.65, .2+Sn(a)*.65, .8), None, 'porcelana|e8e0d0', seg=16) for a in (.7, 2.4, 3.9, 5.5)]
        S('c', -3.7, 2.9, 0, .7, 2, 2.8); box('ca', (2, 2.7, .3), (-3.7, 2.9, .28), None, 'madera', .04, seg=1); box('co', (1.9, 2.6, .22), (-3.7, 2.9, .52), None, 'tela|efe6d4', .08, seg=2)
        for i in range(5):
            for j in range(4): box('pa', (.37, .42, .04), (-4.44+i*.37, 1.85+j*.42, .65), None, 'tela|'+q.choice(('e86a4a', '3a7a9a', 'e0b040', '6a9a4a', 'e8dcc0')), .015, seg=1)
        box('al', (.8, .45, .18), (-3.7, 3.95, .72), None, 'tela|f4ecdc', .07, seg=2); [cuadro(x, 4.36, z, .5, .6, 0, a, b, i+40, 'madera') for i, (x, z, a, b) in enumerate(((-1.9, 2.2, 'e8dcc0', '7a5a3a'), (-1.2, 1.9, 'c8d8e0', '3a5a6a'), (-.5, 2.25, 'e8c8a0', '8a4a2a'), (.2, 1.95, 'd8e0c0', '4a6a3a'), (.9, 2.25, 'e0c8c8', '6a3a4a')))]; estante(-4.75, -1.4, 2, 2, 90, q, 'frasco', 'madera', 4); tapete(.6, -2.6, 4.4, 1.8, 'c84a3a', 'e8c878', .07); [foco(x, y, 2.6, 'ffc890', 6, .2, .6, 1, 'tubo|2f8a8a') for x, y in ((.6, .2), (-3, 0))]
        punto(2.6, 2.5, 'Probar el caldo', 'caldo'); punto(-2.3, 2.6, 'Dormir en la cama que te guardan', 'dormir'); punto(-.5, 3.6, 'Ver las fotos', 'fotos'); gente('isla_b', 1.9, 3.3, -80, 'trabaja', 'espera'); gente('isla_a', .6+C(3.9)*1.4, .2+Sn(3.9)*1.4, math.degrees(3.9)-90, 'sentado2', sentado=1)
def frio(Z):
    q = random.Random(25)
    with local(Z, 'frio', 'El cuarto frío', '9fe8ff', 1.2):
        c = Casa(12, 11, 4.4, 'porcelana|8f979a', 'porcelana|c8d4d8', 'acero_v', 'acero_v', 2.6, vent=[], marco='acero_v'); [ring('ve', 1.5, .16, (s*3, 0, 4.9), None, 'acero_v', seg=28) or cyl('vn', 1.4, .1, (s*3, 0, 4.8), None, 'goma_v', seg=24) for s in (-1, 1)]; letrero('FRIO 04', .5, 0, -5.75, 3.6, fondo='laca|1a2024', luz='7fe6ee')
        for x in (-4.6, -2.3, 2.3, 4.6):
            for y in (-1.4, 1.8): S('c', x, y, 0, 3, 1.0, 2.2); box('ra', (1.0, 2.2, 2.9), (x, y, 1.5), None, 'laca|1a2024', .04, seg=1); [box('li', (.02, .3, .03), (x+s*.51, y-.9+q.random()*1.7, .3+k*.18), None, 'luz|'+q.choice(('7fe6ee', '7fe6ee', 'ffb060', 'a0ffc0'))+'|3', .003, seg=1) for k in range(14) for s in (-1, 1)]
        [tube('tu', [(x, 5.0, .3), (x, 5.0, 3.8), (x, 3, 4.05), (x, -4.6, 4.05)], .12, None, 'bronce' if i % 2 else 'porcelana|dfe6e8', sec=8) for i, x in enumerate((-4.6, -2.3, 2.3, 4.6))]; box('hi', (10, .05, 1), (0, 5.12, .6), None, 'marfil|eef6f8', .02, seg=1)
        S('c', 0, 4.4, 0, 1.1, 2.2, .8); box('co', (2.2, .8, .95), (0, 4.4, .5), None, 'porcelana|dfe6e8', .05, seg=1); box('pa', (1.7, .05, .8), (0, 4.5, 1.5), None, 'luz|bff4ff|1.6', .02, rot(-10), seg=1); [box('te', (.05, .05, .02), (-.5+i*.1, 4.15, 1.0+0*j), None, 'goma_v', .003, seg=1) for i in range(11) for j in range(1)]; [foco(x, y, 3.4, 'bff0ff', 5, .16, .5, 2, 'acero_v') for x, y in ((0, -3), (0, 1.6))]
        punto(0, 3.3, 'Leer el registro de 2024', 'registro'); punto(0, -.6, 'Enfriarte', 'enfriar'); gente('tec', 1.0, -3.2, 60, 'mira', 'trabaja')
TODAS = dict(barro=barro, niebla=niebla, mimbre=mimbre, abuela=abuela, frio=frio)
def pon(Z, n, x, y, g, z): TODAS[n](Z); abrir(Z, n, x, y, g, z)
