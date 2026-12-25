"""LA SUPERFICIE: nivel 2 de la megaciudad. Densa, vieja, viva; los Tallos sostienen la ciudad celestial."""
from ciudad import *
from interiores import vitrina, calles, abrir
import locales as LO
Z = Zona('superficie', 1536, 512, 31, agua=-2.6, hora=16.4, nacer=[0, -330, 0], aguaColor=['23382f', '5f8a78'], olas=.35, suelo=dict(base='marfil', manchas='concreto', camino='concreto', roca='piedra', pend=.35, tinte='d2c4a8', tinteM='fff4e0', tinteC='e0d6c8', losa=1.6, escR=1.5, claro=1.8), cielo='humedo', clima='lluvia', niebla=[.00055, .006], nube=.5, trozo=96, verLejos=90, brillo=1.25)
R = Z.R; ru = Z.ru; B = 72
CAN = (-150, 210)
def f(X, Y):
    H = np.zeros_like(X); puente = (np.abs(X) < 17) | (np.abs((X+B*2) % (B*4)-B*2) < 9.5) & (np.abs(X) > 60)
    for y0 in CAN: k = suave(15.5, 13, np.abs(Y-y0)) * (np.abs(X) < 762); H = H-4.6*k*(1-puente)
    return H
def m(X, Y, H):
    v = np.minimum(np.abs((X+B/2) % B-B/2), np.abs((Y+B/2) % B-B/2)); a = np.maximum((v < 7.5), (np.abs(X) < 15)).astype(float); return a, 0, 0
Z.terreno(f, m, 6000)
L1, L2, L3 = 'ffc98a', 'ffe2b8', 'cfe8e0'
pagoda('pag0', 30, 74, 'b9a88c', 'tubo|2f5f5a', L1); pagoda('pag1', 24, 128, 'c9b89a', 'tubo|3a6f66', L1, 24, .9); pagoda('pag2', 16, 26, 'd8c8a8', 'tubo|8a3a28', L1, 9, .82); pagoda('pag3', 19, 40, 'a89478', 'tubo|4a5f6a', L1, 11, .88)
calabaza('jar0', 17, 96, 'cfd6c6', L2, 5); calabaza('jar1', 13, 150, 'c2a88a', L1, 7); calabaza('jar2', 20, 60, '8fa8a0', L2, 3)
for i, (w, d, H, mu, l, t, p) in enumerate(((38, 32, 120, '9a8f7c', L2, 'of', 'bronce'), (30, 40, 175, '6f7f7c', L3, 'of', 'acero_v'), (42, 24, 84, 'b0836a', L1, 'viv', 'laca|5a2a20'), (26, 26, 215, 'a8a090', L2, 'lam', 'bronce'), (40, 36, 58, '8a7a64', L1, 'viv', 'madera'), (24, 20, 46, 'c0a080', L1, 'viv', 'tubo'), (20, 24, 34, '7f8f86', L1, 'viv', 'madera'))): ladrillo(f'tor{i}', w, d, H, mu, l, t, p)
concha('con0', 17, 58, 'd9b9a0', 1); concha('con1', 13, 88, 'a8b8a8', 2); concha('con2', 10, 26, 'c89a86', 3)
for n, w in (('pag0', 17), ('pag1', 14), ('pag2', 10), ('pag3', 11.5)): Z.solido(n, ('c', 0, 0, 0, 60, w*2, w*2))
for n, r in (('jar0', 22), ('jar1', 17), ('jar2', 26), ('con0', 19), ('con1', 15), ('con2', 11.5)): Z.solido(n, ('o', 0, 0, 0, 60, r))
for i, (w, d) in enumerate(((40, 34), (32, 42), (44, 26), (28, 28), (42, 38), (26, 22), (22, 26))): Z.solido(f'tor{i}', ('c', 0, 0, 0, 60, w+1, d+1))
def grandes():
    with grupo('tallo'):       # sostiene el nivel 3, sube sin fin
        P = [(74, 0), (58, 8), (44, 30), (37, 80), (34, 200), (33, 500), (36, 900), (60, 1050)]; lathe('t', P, (0, 0, 0), None, 'concreto|b8ad98', seg=64)
        for i in range(12):
            a = i*PI/6; tube('raiz', [(120*math.cos(a), 120*math.sin(a), -2), (86*math.cos(a+.05), 86*math.sin(a+.05), 9), (58*math.cos(a+.12), 58*math.sin(a+.12), 34), (43*math.cos(a+.2), 43*math.sin(a+.2), 90), (38*math.cos(a+.45), 38*math.sin(a+.45), 260), (37*math.cos(a+.9), 37*math.sin(a+.9), 520), (39*math.cos(a+1.3), 39*math.sin(a+1.3), 900)], 4.6, None, 'porcelana|cfc4ac' if i % 3 else 'bronce', sec=12)
        for z, r in ((70, 41), (150, 38.5), (260, 37), (400, 36.5), (560, 36.5), (740, 37)): lathe('aro', [(r, z-6), (r+11, z-3), (r+12, z+3), (r, z+7)], (0, 0, 0), None, f'vent|cap|a89c84|{L2}', seg=64); ring('l', r+12, .5, (0, 0, z), None, f'luz|{L3}|2', seg=64, sec=6)
        [box('elev', (3, 6, 9), (42*math.cos(a), 42*math.sin(a), z), None, 'luz|ffe6c0|2.5', .5, rot(0, 0, math.degrees(a))) for a, z in ((-1.4, 120), (-1.8, 230), (-1.2, 330))]
    Z.solido('tallo', ('o', 0, 0, 0, 200, 60), *[('o', 90*math.cos(i*PI/6+.04), 90*math.sin(i*PI/6+.04), 0, 14, 5) for i in range(12)])
    with grupo('puerta'):      # arco monumental sobre la avenida
        for s in (-1, 1): box('p', (13, 16, 62), (s*27, 0, 31), None, f'vent|of|a83f2c|{L1}', .3, seg=1); box('z', (16, 19, 6), (s*27, 0, 3), None, 'piedra', .3); [box('v', (.8, 17.5, 62), (s*27+x, 0, 31), None, 'bronce', .1, seg=1) for x in (-6.4, 0, 6.4)]
        box('d', (74, 17, 9), (0, 0, 58), None, f'vent|viv|2f5f5a|{L1}', .3, seg=1); box('d2', (68, 14, 3), (0, 0, 48), None, 'laca|7c2f22', .2); box('d3', (80, 19, 1.4), (0, 0, 63), None, 'bronce', .2); alero(80, 22, 64, 7, 11, 'tubo|2f5f5a'); [lathe('fl', [(0, -2.2), (1.4, -1.5), (1.7, 0), (1.2, 1.2), (0, 1.5)], (x, 0, 42), None, 'luzn|ff8a4a|5', seg=16) or cyl('c', .06, 4, (x, 0, 45), None, 'bronce', seg=5) for x in (-14, -7, 0, 7, 14)]
    Z.solido('puerta', ('c', -27, 0, 0, 60, 16, 19), ('c', 27, 0, 0, 60, 16, 19))
    with grupo('universidad'):
        cyl('b', 25, 3, (0, 0, 1.5), None, 'piedra', seg=48, b=.3); lathe('d', [(22, 3), (22, 14), (23.4, 14.4), (23.4, 15.6), (20, 16), (18.6, 22), (14, 28), (7, 32), (0, 33)], (0, 0, 0), None, 'tubo|3f7a70', seg=48); [cyl('c', .9, 11, (23.6*math.cos(a), 23.6*math.sin(a), 8.5), None, 'marfil', seg=14) for a in np.linspace(0, 2*PI, 25)[:-1]]; lathe('al', [(22, 14), (26.5, 14), (27, 14.8), (22, 17)], (0, 0, 0), None, 'marfil', seg=48); [tube('nerv', [(22*math.cos(a), 22*math.sin(a), 16), (18.8*math.cos(a), 18.8*math.sin(a), 22.2), (14.1*math.cos(a), 14.1*math.sin(a), 28.2), (0, 0, 33.2)], .3, None, 'bronce', sec=6) for a in np.linspace(0, 2*PI, 17)[:-1]]; ring('orb', 9, .35, (0, 0, 42), None, 'bronce', seg=48, M=rot(20)); ring('orb', 7, .3, (0, 0, 42), None, 'bronce', seg=48, M=rot(-50, 20)); lathe('sol', [(0, -2), (1.6, -1.2), (2, 0), (1.6, 1.2), (0, 2)], (0, 0, 42), None, 'luz|ffe0a0|3', seg=16); cyl('fz', 21.6, 10, (0, 0, 8.5), None, f'vent|lam|8a8068|{L2}', seg=48)
    Z.solido('universidad', ('o', 0, 0, 0, 40, 25))
    with grupo('hospital'):
        for i in range(5): a = i*2*PI/5; box('ala', (13, 24, 30-i*2), (15*math.cos(a), 15*math.sin(a), 15-i), None, 'vent|lam|dfe3dc|e8fff6', .8, rot(0, 0, math.degrees(a)+90), seg=2)
        lathe('n', [(11, 0), (11, 44), (9, 47), (0, 48)], (0, 0, 0), None, 'vent|cap|eef0ea|e8fff6', seg=32); lathe('gota', [(0, 48), (3, 50), (4.4, 54), (2.8, 59), (0, 66)], (0, 0, 0), None, 'luz|7fe0d0|1.6', seg=24); ring('a', 11.6, .5, (0, 0, 40), None, 'luz|7fe0d0|2', seg=40)
    Z.solido('hospital', ('o', 0, 0, 0, 40, 27))
    with grupo('jiun'):        # la fabrica donde desperto, vista desde afuera
        box('n', (150, 90, 46), (0, 0, 23), None, 'muro|6a5844', .8); [box('cf', (4, 94, 52), (-72+i*16, 0, 26), None, 'viga', .4) for i in range(10)]; [cyl('ch', 5, 60, (-55+i*28, 20, 60), None, 'ocre_ind', seg=24) for i in range(5)]; [lathe('bc', [(5, 0), (6, 1), (6, 4), (4.6, 4), (4.6, 1)], (-55+i*28, 20, 88), None, 'tubo', seg=24) for i in range(5)]; ring('pt', 13, 1.6, (0, -46, 14), None, 'bronce', 'y', seg=56); cyl('pt', 12.4, 1.6, (0, -45.6, 14), None, 'viga', 'y', seg=48); [barra((0, -46.8, 14), (12*math.cos(a), -46.8, 14+12*math.sin(a)), .8, .5, 'bronce') for a in np.linspace(0, 2*PI, 9)[:-1]]; text('JIUN', 15, None, f'luz|ffb060|2.4', Matrix.Translation((0, -46.2, 30)) @ rot(90), .6)
        [box('v', (6, .4, 20), (-64+i*16, -45.2, 22), None, f'luz|ff9a48|.8', .1) for i in range(9) if i not in (3, 4, 5)]
    Z.solido('jiun', ('c', 0, 0, 0, 60, 152, 94))
    with grupo('via'):         # tren elevado
        lathe('p', [(1.5, 0), (1.1, 1), (.9, 9), (1.4, 11.5), (0, 11.5)], (0, 0, 0), None, 'concreto|b8ad98', seg=16); box('t', (B, 5, 1.1), (0, 0, 12), None, 'concreto|b8ad98', .2, seg=1); [box('r', (B, .35, .5), (0, s*1.3, 12.8), None, 'acero_v', .05, seg=1) for s in (-1, 1)]; [box('b', (B, .2, .8), (0, s*2.4, 12.9), None, 'bronce', .04, seg=1) for s in (-1, 1)]
    Z.solido('via', ('o', 0, 0, 0, 11, 1.3))
    with grupo('tren'):
        for i in range(4): x = -27+i*18; box('v', (17.2, 3.4, 3.6), (x, 0, 15.2), None, 'porcelana|d8d0b8', .7); [box('w', (15, .1, 1.3), (x, s*1.71, 15.7), None, f'luz|{L2}|1.6', .04) for s in (-1, 1)]; [box('f', (17.2, .08, .4), (x, s*1.72, 14.2), None, 'laca|a83f2c', .02) for s in (-1, 1)]
    with grupo('fuente'):      # plaza sin agua: reloj de la escasez
        cyl('b', 17, .5, (0, 0, .2), None, 'piedra', seg=56, b=.1); lathe('v', [(13, .4), (13.4, 1.1), (12.6, 1.2), (12.2, .7), (0, .6)], (0, 0, 0), None, 'marfil', seg=56); lathe('c', [(3, .6), (1.4, 2), (1.1, 9), (4.2, 10.4), (4.4, 11), (3.8, 10.9), (0, 9.8)], (0, 0, 0), None, 'marfil', seg=36); lathe('c2', [(.8, 10), (.6, 15), (2.4, 16), (2.2, 16.4), (0, 15.6)], (0, 0, 0), None, 'marfil', seg=30); lathe('tq', [(0, 17), (1.8, 18), (2.4, 20.5), (1.4, 23.5), (0, 25.5)], (0, 0, 0), None, 'vidrio|8fdcec', seg=26); lathe('ag', [(0, 17.2), (1.7, 18.1), (2.1, 19.2), (0, 19.2)], (0, 0, 0), None, 'luz|2fb7c9|1.4', seg=26); [box('gr', (R.uniform(2, 5), .06, .03), (R.uniform(-9, 9), R.uniform(-9, 9), .66), None, 'tierra', .005, rot(0, 0, R.uniform(0, 180))) for _ in range(26)]; text('AGUA: 11 %', 1.1, None, 'luz|7fe0ee|2', Matrix.Translation((0, -17.0, 1.9)) @ rot(75), .05); box('pl', (8, .3, 1.8), (0, -16.8, 1.85), None, 'laca', .08, rot(-15))
    Z.solido('fuente', ('o', 0, 0, -1, .45, 17), ('o', 0, 0, 0, 1.4, 13.3), ('c', 0, -16.8, 0, 3, 8, .6))
    with grupo('barda'): [cyl('p', .12, 1.1, (x, 0, .55), None, 'marfil', seg=8) for x in (-2, 0, 2)]; box('t', (4.1, .24, .14), (0, 0, 1.12), None, 'marfil', .04); box('t', (4.1, .12, .1), (0, 0, .5), None, 'marfil', .03)
    Z.solido('barda', ('c', 0, 0, -1, 1.2, 4.1, .3))
    with grupo('acueducto'):   # tubos de agua privada: suben, nunca bajan
        tube('t', [(-B/2, 0, 27), (0, 0, 27), (B/2, 0, 27)], 1.5, None, 'vidrio|a8dfe8', sec=16); tube('a', [(-B/2, 0, 27), (0, 0, 27), (B/2, 0, 27)], 1.1, None, 'agua|3fa8b8', sec=12); [ring('a', 1.65, .22, (x, 0, 27), None, 'bronce', 'x', seg=20, sec=6) for x in np.arange(-B/2+4, B/2, 8)]; [barra((s*3, 0, 0), (s*.6, 0, 26), .7, .7, 'bronce') for s in (-1, 1)]; ring('h', 2.2, .35, (0, 0, 27), None, 'bronce', 'x', seg=24)
    Z.solido('acueducto', ('o', -2.9, 0, 0, 20, .6), ('o', 2.9, 0, 0, 20, .6))
grandes(); calle(Z); calles(Z); NV = 12; [vitrina(Z, f'vit{i}', i) for i in range(NV)]
for n in ('te', 'juegos', 'taller', 'clinica', 'libreria', 'refugio'): LO.TODOS[n](Z)
def suelo():
    with grupo('acera'):       # banqueta alrededor de una manzana, con su cuneta
        for s in (-1, 1): box('a', (56, 4.4, .16), (0, s*25.8, .06), None, 'piedra', .03, seg=1); box('a', (4.4, 47.2, .16), (s*25.8, 0, .06), None, 'piedra', .03, seg=1); [box('b', (56.3, .3, .2), (0, s*28.05, .07), None, 'concreto|d0c6b0', .03, seg=1), box('b', (.3, 56.3, .2), (s*28.05, 0, .07), None, 'concreto|d0c6b0', .03, seg=1)]; [box('t', (1, 1, .02), (s*25.8, y, .15), None, 'concreto|c8a878', .004, seg=1) for y in np.arange(-22, 23, 4)]; [box('t', (1, 1, .02), (y, s*25.8, .15), None, 'concreto|c8a878', .004, seg=1) for y in np.arange(-26, 27, 4)]
    Z.solido('acera', *[('c', 0, s*25.9, -.3, .14, 56.3, 4.6) for s in (-1, 1)], *[('c', s*25.9, 0, -.3, .14, 4.6, 47.2) for s in (-1, 1)])
    with grupo('banqueta'): box('a', (2.5, 24, .16), (0, 0, .06), None, 'piedra', .03, seg=1); box('b', (.3, 24, .2), (-1.25, 0, .07), None, 'concreto|d0c6b0', .03, seg=1); [box('t', (.9, .9, .02), (.1, y, .15), None, 'concreto|c8a878', .004, rot(0, 0, 45), seg=1) for y in np.arange(-10, 11, 4)]
    Z.solido('banqueta', ('c', 0, 0, -.3, .14, 2.6, 24))
    with grupo('raya'): [box('r', (.22, 3.4, .02), (0, y, .025), None, 'concreto|efe2c0', .004, seg=1) for y in (-8, 0, 8)]
    with grupo('cruce'): [box('r', (.7, 3.6, .02), (x, 0, .025), None, 'concreto|efe2c0', .004, seg=1) for x in np.arange(-5.6, 5.7, 1.4)]
suelo(); LOC = [('te', 1, -338), ('libreria', 1, -311), ('taller', -1, -338), ('juegos', -1, -311), ('clinica', 1, -262), ('refugio', -1, -262)]
for n, s, y in LOC: d = {'juegos': 12, 'libreria': 12, 'refugio': 10}.get(n, 11); abrir(Z, n, s*(18.6+d/2), y, -90*s)
ANCHO = {**{f'tor{i}': (w/2+1, d/2+1) for i, (w, d) in enumerate(((38, 32), (30, 40), (42, 24), (26, 26), (40, 36), (24, 20), (20, 24)))}, 'pag0': (17, 17), 'pag1': (14, 14), 'pag2': (10, 10), 'pag3': (11.5, 11.5)}; VIT = []
def frentes(n, x, y, g, e=1, a=0, b=0):
    """Tiendas en las caras que dan a la calle."""
    if n not in ANCHO or math.hypot(x, y+60) > 400: return
    hx, hy = (q*e for q in ANCHO[n]); hx, hy = (hy, hx) if g in (90, 270) else (hx, hy)
    for ux, uy, gg, h, l in ((0, -1, 0, hy, hx), (0, 1, 180, hy, hx), (1, 0, 90, hx, hy), (-1, 0, -90, hx, hy)):
        if (a and ux and ux != a) or (b and uy and uy != b): continue
        k = max(1, int(l*2/9.6))
        for i in range(k):
            t = (i-(k-1)/2)*9.6; X, Y = x+ux*(h+.45)+uy*t, y+uy*(h+.45)+ux*t
            if any(abs(Y-c) < 19 for c in CAN) or any(math.hypot(X-p, Y-q) < 8.5 for p, q, gz in VIT if gz != gg) or R.random() < .1: continue
            VIT.append((X, Y, gg)); Z.poner(f'vit{R.randrange(NV)}', X, Y, 0, gg)
arbol('gin0', 5, 9, 2.8, 'hoja|c9a53a', .34, 11, 70); arbol('gin1', 6, 7, 2.3, 'hoja|7f9a48', .34, 10, 64); [Z.solido(n, ('o', 0, 0, 0, 5, .35)) for n in ('gin0', 'gin1')]
TX, TY = 0, 470; ocup = [(TX, TY, 125), (0, 0, 40), (250, 250, 0)]; Z.poner('tallo', TX, TY, 0); Z.poner('puerta', 0, -216, 0); Z.poner('fuente', 0, 0, 0); ESP = {(2, 0): 'universidad', (-3, 1): 'hospital', (3, -2): 'universidad'}
JX, JY = -396, -360; Z.poner('jiun', JX, JY, 0, 0)
for i in range(-10, 11):
    for j in range(-10, 10):
        x, y = i*B+(B/2 if i >= 0 else -B/2)*0+B/2, j*B+B/2
        if math.hypot(x-TX, y-TY) < 128 or (abs(x-JX) < 100 and abs(y-JY) < 72) or any(abs(y-c) < 34 for c in CAN) and False: continue
        if any(abs(y-c) < 40 for c in CAN): 
            c = min(CAN, key=lambda c: abs(y-c)); y2 = y+(6 if y > c else -6)
            if abs(y2-c) < 30: continue
        else: y2 = y
        if (abs(x) < 50 and abs(y) < 50): continue
        x += 6 if i == 0 else -6 if i == -1 else 0; math.hypot(x, y) < 520 and i not in (0, -1) and not any(abs(y-c) < 48 for c in CAN) and Z.poner('acera', x, y, 0)
        if i in (0, -1) and j in (-5, -4): [(Z.poner(n, x+(12 if i == 0 else -12), y+b, 0, 0, (.92, .92, h)), frentes(n, x+(12 if i == 0 else -12), y+b, 0, .92, 1 if i == 0 else -1, 0)) for n, b, h in (('pag3', -14, 1.3), ('pag2', 14, 1.6))]; continue
        e = (i, j)
        if e in ESP: Z.poner(ESP[e], x, y2, 0, R.uniform(0, 360)); continue
        dt = math.hypot(x-TX, y-TY); kirk = x < -200 and y > -60; q = R.random(); alto = max(0, 1-dt/620)
        if kirk and q < .72:
            if q < .4: Z.poner(R.choice(('con0', 'con1')), x, y2, 0, R.uniform(0, 360), (1, 1, R.uniform(.8, 1.25)))
            else: [Z.poner('con2', x+a*15, y2+b*15, 0, R.uniform(0, 360), R.uniform(.75, 1.05)) for a in (-1, 1) for b in (-1, 1)]
        elif q < .42+alto*.45: n = R.choice(('tor0', 'tor1', 'tor3', 'jar0', 'jar1', 'pag1', 'pag0') if alto > .25 or q < .2 else ('tor2', 'tor4', 'jar2', 'pag0', 'tor0')); g = R.choice((0, 90, 180, 270)); Z.poner(n, x, y2, 0, g, (1, 1, R.uniform(.8, 1.35))); frentes(n, x, y2, g)
        elif q < .93:
            for a in (-1, 1):
                for b in (-1, 1):
                    if R.random() < .93: n = R.choice(('pag2', 'pag3', 'tor5', 'tor6', 'pag2')); g = R.choice((0, 90, 180, 270)); Z.poner(n, x+a*14, y2+b*14, 0, g, (.92, .92, R.uniform(.7, 1.5))); frentes(n, x+a*14, y2+b*14, g, .92, a, b)
        else: [Z.poner(R.choice(('gin0', 'gin1')), x+R.uniform(-20, 20), y2+R.uniform(-20, 20), 0, R.uniform(0, 360), R.uniform(.9, 1.4)) for _ in range(12)]
for _ in range(420):           # el horizonte sigue siendo ciudad
    a = R.uniform(0, 2*PI); d = R.uniform(830, 2600); Z.poner(R.choice(('tor0', 'tor1', 'tor3', 'jar1', 'pag1', 'jar0')), d*math.cos(a), d*math.sin(a), -1, R.uniform(0, 360), (s := R.uniform(1.2, 2.2), s, s*R.uniform(.7, 1.5)))
for x, y in ((-1150, 700), (1300, 900), (900, -1400), (-1500, -900)): Z.poner('tallo', x, y, 0)
for k in range(-9, 10):
    Z.poner('via', k*B, 72, 0); Z.poner('acueducto', 108, k*B, 0, 90) if not any(abs(k*B-c) < 16 for c in CAN) or True else None
Z.poner('tren', -60, 72, 0); Z.poner('tren', 330, 72, 0)
for y in range(-700, 330, 24):
    if any(abs(y-c) < 17 for c in CAN) or abs(y) < 22 or abs(y+216) < 14: continue
    for s in (-1, 1): Z.poner('farol', s*13.5, y, 0, -90*s); (y // 24) % 2 and (Z.poner('jardinera', s*13.4, y+12, 0), Z.poner(R.choice(('gin0', 'gin1')), s*13.4, y+12, .3, R.uniform(0, 360), R.uniform(.7, .95)), Z.poner('banca', s*13.4, y+7, 0, 90*s))
for k in range(-9, 10):
    for j in range(-9, 9):
        x, y = k*B, j*B
        if abs(x) > 20 and math.hypot(x-TX, y-TY) > 130 and not (abs(x-JX) < 90 and abs(y-JY) < 60): Z.poner('farol', x+8.6, y+22, 0, 90) if not any(abs(y+22-c) < 18 for c in CAN) else None; R.random() < .75 and not any(abs(y+36-c) < 20 for c in CAN) and Z.poner('auto', x+R.choice((-5, 5)), y+R.uniform(26, 46), 0, R.choice((0, 180)))
for k in range(16):            # mercado de la plaza
    a = k*2*PI/16+.2
    if abs(math.cos(a)) > .3: Z.poner(f'puesto{k % 3}', 29*math.cos(a), 29*math.sin(a), 0, math.degrees(a)-90+180)
for y in list(np.arange(84, 192, 5.4))+list(np.arange(-292, -232, 5.4)):      # tianguis a los lados de la avenida
    for s in (-1, 1): any(abs((y+q) % 24-t) < 3.4 for q, t in ((700, 0), (700, 24), (700, 12), (700, 7))) or R.random() < .12 or Z.poner(f'puesto{R.randrange(3)}', s*12, y, 0, 90*s)
for y in range(-696, 340, 24):
    if any(abs(y-c) < 27 for c in CAN) or abs(y) < 60: continue
    for s in (-1, 1): Z.poner('banqueta', s*16.3, y, 0, 0 if s > 0 else 180)
    Z.poner('raya', 0, y, 0); y % 48 == 0 and Z.poner('cables', 0, y+5, 0, 0, (1.12, 1, 1.15))
for k in range(-7, 8):
    for j in range(-8, 6):
        x, y = k*B, j*B
        if math.hypot(x-TX, y-TY) < 130 or (abs(x-JX) < 100 and abs(y-JY) < 72) or abs(x) < 20: continue
        [Z.poner('raya', x, y+q, 0) for q in (24, 48) if not any(abs(y+q-c) < 28 for c in CAN)]; j and [Z.poner('raya', x+q, y, 0, 90) for q in (24, 48)]; math.hypot(x, y) < 440 and [Z.poner('cruce', x+a*11.5, y+b*11.5, 0, 90 if a else 0) for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1)) if not any(abs(y+b*11.5-c) < 26 for c in CAN)]
        if math.hypot(x, y) < 420 and not any(abs(y+36-c) < 40 for c in CAN):
            for q in range(3): s, t = R.choice((-1, 1)), R.uniform(14, 58); Z.poner(R.choice(('cajas', 'bici', 'maquina', 'bici', 'cajas')), x+s*8.6, y+t, .14, 90*s+R.uniform(-8, 8))
[Z.poner('kiosco', a, b, 0) for a, b in ((-34, 24), (34, -24), (-10.5, -240), (10.5, 84-6))]; [Z.poner('terraza', a, b, 0, g) for a, b, g in ((36, 12, 90), (-36, -12, 90), (24, 38, 0), (-24, -38, 0))]; [Z.poner('maquina', a, b, 0, g) for a, b, g in ((15.6, -290, -90), (-15.6, -285, 90), (15.6, -245, -90))]
for c in CAN:
    for x in np.arange(-700, 701, 4.1):
        if abs(x) < 17 or (abs((x+B*2) % (B*4)-B*2) < 10 and abs(x) > 60): continue
        [Z.poner('barda', x, c+s*16.3, 0) for s in (-1, 1)]
Z.aj['vapor'] = [[-55+JX+i*28, 92, -(JY+20), 7, 90] for i in range(5)]+[[R.uniform(-500, 500), R.uniform(60, 120), -R.uniform(-500, 300), 4, 40] for _ in range(14)]
Z.lugar('plaza', 'La Plaza de la Gota', 'La fuente marca cuánta agua queda. Todos la miran. Nadie dice nada.', 0, 0, 20, 0); Z.lugar('tallo', 'El Tallo', 'Mil metros hacia arriba. Por dentro sube el agua; nunca baja.', 0, 345, 26, 0); Z.lugar('jiun', 'La fábrica Jiun, por fuera', 'Ahí adentro abrí los ojos. Desde aquí parece pequeña.', JX, JY-62, 26, 0); Z.lugar('kirks', 'Barrio Kirk', 'Ellos no construyen casas: las cultivan.', -288, 72, 40, 0); Z.lugar('uni', 'La Universidad del Antes', 'Estudian a la humanidad vieja. No saben que tienen un testigo.', 180, 0+8, 34, 0); Z.lugar('puerta', 'La Puerta Bermellón', 'Todos pasan. Solo unos cuantos suben.', 0, -216, 18, 0)
import puesto; puesto.en_canal(Z, 22, -157.5, -90); Z.low['caldo'] = .1; Z.lugar('caldo', 'Caldo Largo', 'El vapor regresa a la olla. Aquí no se tira ni el aire.', 22, -157.5, 9, .1)
Z.exportar(((-300, -420, 1.5), (300, 360, 60), (44, 56, 5)), 16)
