"""EL ARCHIPIELAGO: lo que quedo de Sudamerica. Los ultimos humanos como los de antes, y el barco que vino por ellos."""
from kit import *
ISL = [(0, -210, 120, 13), (150, -60, 105, 24), (-40, 70, 130, 46), (-230, -70, 90, 16), (190, 190, 115, 30), (-210, 240, 95, 20), (30, 330, 80, 14)]
Z = Zona('archipielago', 1280, 640, 71, agua=0, mar=12000, olas=1.25, aguaColor=['07485c', '3fb8ae'], hora=9.6, nacer=[0, -250, 0], sondaSuelo=True, limite=600, suelo=dict(base='pasto', manchas='tierra', camino='arena', cultivo='tierra', roca='roca', orilla='arena', pend=.30, escR=2, tinte='c8e08a', tinteR='8d8078'), pasto=dict(alto=.6, color='5f8a34', punta='a8c25a', lleno=.9, n=60000), cielo='humedo', clima='lluvia', niebla=[.00042, .008], nube=.42, brillo=1.05)
R, ru = Z.R, Z.ru; CX, CY_ = 430, -330     # crater de vidrio
def f(X, Y):
    n = ru.fbm(X/70, Y/70, 5); H = np.full(np.shape(X), -9.)-4*ru.fbm(X/160, Y/160, 3)
    for x, y, r, h in ISL: d = np.hypot(X-x, Y-y)/r+.20*n; k = suave(1.12, .72, d); H = np.maximum(H, -9+k*(11.2+1.3*ru.fbm(X/33, Y/33, 4))+h*suave(.78, .05, d)**1.6*(1+.35*ru.fbm(X/40+3, Y/40, 5)))
    v = np.hypot(X+40, Y-70); H = np.maximum(H, -9+suave(150, 20, v)*(74+16*ru.fbm(X/30, Y/30, 5))-suave(24, 6, v)*22); c = np.hypot(X-CX, Y-CY_); H = np.maximum(H, -9+suave(150, 86, c+14*n)*(30+7*ru.fbm(X/18, Y/18, 4))-suave(84, 52, c)*32)
    q = np.hypot(X, Y); a = np.arctan2(Y, X); lej = suave(900, 1300, q)*np.maximum(ru(X/420+7, Y/420)-.12, 0)*760; H = np.maximum(H, -9+lej*(1+.5*ru.fbm(X/90, Y/90, 5)))
    for x, y, r in ((0, -212, 26), (150, -62, 24), (188, 194, 34)): k = suave(r*2.1, r, np.hypot(X-x, Y-y)); H = H*(1-k)+(3.6+.25*ru.fbm(X/14, Y/14, 3))*k
    return H
Z.H = None
VER = [(0, -250), (6, -210), (40, -170), (92, -118), (140, -78), (120, -20), (62, 6), (20, 14)]; SEN = [curva(VER), curva([(-30, -196), (-110, -150), (-176, -110), (-226, -84)]), curva([(150, -60), (176, 20), (186, 110), (188, 180)]), curva([(188, 180), (130, 260), (70, 312), (30, 330)]), curva([(30, 330), (-60, 310), (-140, 270), (-206, 244)])]
def m(X, Y, H):
    d = np.min([camino(X, Y, s)[0] for s in SEN], 0); p = np.min([np.hypot(X-x, Y-y) for x, y in ((0, -212), (150, -62), (188, 182))], 0); te = ((np.hypot(X-150, Y+20) < 44) & (Y > -46)).astype(float)*0; return np.maximum(suave(2.4, 1.2, d+.6*ru(X/3, Y/3)), suave(15, 9, p+2*ru(X/5, Y/5))), te, suave(4, 1, H)
Z.terreno(f, m, 7000)
COL = ('d8563a', 'e8b23e', '3f8f96', '6fae5a', 'd88a9a', 'f0e4c8')
def palafito(n, sem):
    q = random.Random(sem); W, L = q.uniform(5, 6.4), q.uniform(6, 8); c = COL[sem % 6]
    with grupo(n):
        [tronco(q, [(x*W*.42, y*L*.42, -7), (x*W*.43, y*L*.43, 0), (x*W*.42, y*L*.42, 2.1)], .16, .13, 'madera', 7) for x in (-1, 0, 1) for y in (-1, 0, 1)]; box('p', (W+1.4, L+2.4, .16), (0, -.4, 2.1), None, 'madera', .02); [box('t', (.3, L+2.4, .04), (x, -.4, 2.2), None, 'madera|8a6a48', .01, seg=1) for x in np.arange(-W/2-.5, W/2+.6, .36)]
        for s in (-1, 1): box('m', (.12, L-.8, 2.5), (s*W/2, .4, 3.4), None, 'madera|'+c, .02); [box('j', (.16, .05, 2.5), (s*W/2, y, 3.4), None, 'madera|'+c, .01, seg=1) for y in np.arange(-L/2+.8, L/2, .45)]
        box('m', (W, .12, 2.5), (0, L/2, 3.4), None, 'madera|'+c, .02); [box('m', (W*.36, .12, 2.5), (s*W*.32, -L/2+.8, 3.4), None, 'madera|'+c, .02) for s in (-1, 1)]; box('m', (W*.3, .12, .5), (0, -L/2+.8, 4.4), None, 'madera|'+c, .02); [box('v', (.05, 1.0, .9), (s*(W/2+.07), y, 3.6), None, 'luzn|ffc27a|2.4', .01) for s in (-1, 1) for y in (-.8, 1.6)]; [box('vm', (.08, 1.24, .09), (s*(W/2+.1), y, z), None, 'madera|f0e4c8', .01) for s in (-1, 1) for y in (-.8, 1.6) for z in (3.1, 4.1)]
        for s in (-1, 1): malla('techo', [(0, -L/2-1.4, 6.6), (s*(W/2+1), -L/2-1.2, 4.35), (s*(W/2+1), L/2+.8, 4.35), (0, L/2+.9, 6.6), (0, -L/2-1.4, 6.4), (s*(W/2+1), -L/2-1.2, 4.15), (s*(W/2+1), L/2+.8, 4.15), (0, L/2+.9, 6.4)], [(0, 1, 2, 3), (7, 6, 5, 4), (0, 4, 5, 1), (1, 5, 6, 2)], 'tela|a88a52', 20); [barra((0, y, 6.66), (s*(W/2+1.05), y, 4.42), .1, .07, 'madera') for y in np.linspace(-L/2-1, L/2+.6, 7)]
        malla('hastial', [(-W/2, L/2, 4.6), (W/2, L/2, 4.6), (0, L/2, 6.4)], [(0, 1, 2)], 'madera|'+c); malla('hastial', [(-W/2, -L/2+.8, 4.6), (W/2, -L/2+.8, 4.6), (0, -L/2+.8, 6.4)], [(2, 1, 0)], 'madera|'+c)
        for x in (-W/2-.5, W/2+.5): tronco(q, [(x, -L/2-1.4, 2.1), (x, -L/2-1.4, 3.1)], .06, .05, 'madera', 6)
        tube('soga', [(-W/2-.5, -L/2-1.4, 3.0), (-W/4, -L/2-1.4, 2.7), (-.8, -L/2-1.4, 2.95)], .03, None, 'tela'); [malla('rp', [(-W/2+k*.6, -L/2-1.4, 2.82), (-W/2+.42+k*.6, -L/2-1.4, 2.78), (-W/2+.4+k*.6, -L/2-1.36, 2.2), (-W/2+.02+k*.6, -L/2-1.36, 2.24)], [(0, 1, 2, 3)], 'tela|'+q.choice(COL)) for k in range(3)]; lathe('jarro', [(0, 2.2), (.2, 2.2), (.28, 2.5), (.14, 2.8), (.17, 2.9), (0, 2.88)], (W/2, -L/2-.8, 0), None, 'adobe', seg=14); lathe('hamaca', [(0, 0), (.01, 0)], (0, 0, 0), None, 'tela', seg=3)
        [box('esc', (1.3, .34, .1), (0, -L/2-1.8-k*.36, 2.0-k*.3), None, 'madera', .01, seg=1) for k in range(8)]; [barra((s*.6, -L/2-1.5, 2.1), (s*.6, -L/2-4.8, -.6), .09, .16, 'madera') for s in (-1, 1)]
    Z.solido(n, ('c', 0, -.4, 2, 2.2, W+1.4, L+2.4), ('c', W/2, .4, 2, 4.6, .3, L-.8), ('c', -W/2, .4, 2, 4.6, .3, L-.8), ('c', 0, L/2, 2, 4.6, W, .3), ('c', W*.32, -L/2+.8, 2, 4.6, W*.36, .3), ('c', -W*.32, -L/2+.8, 2, 4.6, W*.36, .3), ('r', 0, -L/2-3.2, -.45, 2.2, 1.4, 3.4))
for i in range(6): palafito(f'casa{i}', i)
def cosas():
    with grupo('tramo'):           # puentes de tabla entre islas
        [box('t', (2.3, .3, .07), (0, y, 1.5+R.uniform(-.015, .015)), None, 'madera', .01, seg=1) for y in np.arange(-3.9, 4, .34)]; [tronco(R, [(s*1.1, y, -10), (s*1.1, y, 1), (s*1.12, y, 2.5)], .12, .09, 'madera', 6) for s in (-1, 1) for y in (-2, 2)]; [tube('s', [(s*1.12, -4, 2.3), (s*1.12, -2, 2.45), (s*1.12, 0, 2.2), (s*1.12, 2, 2.45), (s*1.12, 4, 2.3)], .035, None, 'tela', sec=6) for s in (-1, 1)]
    Z.solido('tramo', ('c', 0, 0, 1.2, 1.55, 2.4, 8.2), ('c', 1.12, 0, 1.5, 2.5, .15, 8), ('c', -1.12, 0, 1.5, 2.5, .15, 8))
    for i in range(3):
        with grupo(f'bote{i}'):
            S_ = [(-3.2, .12, .5, .95), (-2.4, .55, .1, .62), (0, .8, 0, .5), (2.4, .55, .1, .62), (3.4, .1, .55, 1.05)]; P = [p for y, w, a, b in S_ for p in ((0, y, a), (-w*.7, y, a+.1), (-w, y, b), (-w*.88, y, b), (-w*.6, y, a+.2), (0, y, a+.12), (w*.6, y, a+.2), (w*.88, y, b), (w, y, b), (w*.7, y, a+.1))]; malla('c', P, [(j*10+k, j*10+(k+1) % 10, (j+1)*10+(k+1) % 10, (j+1)*10+k) for j in range(4) for k in range(10)], 'madera|'+COL[i], 40); [box('b', (1.3, .3, .05), (0, y, .42), None, 'madera', .01) for y in (-1.3, .9)]
            if i: tronco(R, [(0, .5, .1), (0, .5, 5.2)], .07, .05, 'madera', 7); malla('vela', [(0, .45, 1.0), (0, -2.6, 1.2), (.35, -1.4, 2.6), (0, .45, 5.0), (.3, -.4, 2.6)], [(0, 1, 2, 4), (4, 2, 3)], 'tela|'+('f0e4c8', 'd8563a')[i-1], 50); barra((0, .5, 1.05), (0, -2.7, 1.2), .05, .05, 'madera')
        Z.solido(f'bote{i}', ('c', 0, 0, -1, .6, 1.5, 6.4))
    with grupo('red'): [tronco(R, [(s*2.4, 0, -.4), (s*2.4, 0, 2.1)], .07, .05, 'madera', 6) for s in (-1, 1)]; [tube('h', [(-2.4, 0, z), (0, .1, z-.3), (2.4, 0, z)], .018, None, 'tela', sec=5) for z in np.linspace(.8, 2.0, 6)]; [tube('v', [(x, 0, 2.0-.3*(1-(x/2.4)**2)), (x+.1, .1, .5)], .014, None, 'tela', sec=5) for x in np.linspace(-2.2, 2.2, 13)]
    with grupo('fogon'): [roca_(a) for a in np.linspace(0, 6.28, 11)[:-1]]; [barra((.4*math.cos(a), .4*math.sin(a), .05), (-.1*math.cos(a), -.1*math.sin(a), .5), .1, .1, 'corteza') for a in (0, 1.3, 2.6, 3.9, 5.2)]; lathe('f', [(0, .1), (.22, .2), (.14, .5), (0, .85)], (0, 0, 0), None, 'luz|ff9a3a|7', seg=9); [tronco(R, [(2.4*math.cos(a)-.8*math.sin(a), 2.4*math.sin(a)+.8*math.cos(a), .2), (2.4*math.cos(a)+.8*math.sin(a), 2.4*math.sin(a)-.8*math.cos(a), .22)], .24, .22, 'corteza', 9) for a in (0, 1.6, 3.2, 4.8)]
    Z.solido('fogon', ('o', 0, 0, 0, .6, .8))
    with grupo('memoria'):         # maloca de la memoria: guarda la humanidad de antes
        lathe('b', [(9.6, -1.5), (9.6, .4), (9.2, .5), (0, .5)], (0, 0, 0), None, 'piedra', seg=40); [tronco(R, [(8*math.cos(a), 8*math.sin(a), .4), (7.9*math.cos(a), 7.9*math.sin(a), 4.2)], .26, .2, 'madera', 8) for a in np.linspace(0, 2*PI, 15)[:-1]]
        lathe('t', [(10.4, 3.2), (10.5, 3.45), (7, 7.2), (3.4, 11.4), (1.0, 14.4), (0, 15), (0, 14.4), (3.2, 10.9), (6.8, 6.8), (10.4, 3.2)], (0, 0, 0), None, 'tela|9a7c46', seg=40); [ring('a', r, .10, (0, 0, z), None, 'madera', seg=40, sec=6) for r, z in ((8.9, 5.3), (6.0, 8.5), (3.0, 12))]; [lathe('m', [(1.0, 0), (1.05, .06), (.4, .1), (0, .1)], (0, 0, 0), None, 'concha|'+c, M=Matrix.Translation((8.15*math.cos(a), 8.15*math.sin(a), 2.6)) @ rot(0, 90, math.degrees(a)), seg=18) for a, c in zip((.45, 1.35, 2.25, 3.15, 4.0, 5.4), COL)]
        cyl('ped', .9, 1.0, (0, 0, 1.0), None, 'piedra', seg=20); lathe('libro', [(0, 1.5), (.5, 1.56), (.5, 1.7), (0, 1.76)], (0, 0, 0), None, 'luz|ffd48a|3', seg=20); [box('es', (2.2, .5, 2.4), (6.6*math.cos(a), 6.6*math.sin(a), 1.7), None, 'madera', .03, rot(0, 0, math.degrees(a)+90)) for a in (.8, 1.6, 2.4, 3.2)]; [box('li', (.16, .3, .42), (6.35*math.cos(a+k*.028), 6.35*math.sin(a+k*.028), 1.1+z*.75), None, 'tela|'+R.choice(COL), .01, rot(0, 0, math.degrees(a)+90), seg=1) for a in (.8, 1.6, 2.4, 3.2) for z in range(3) for k in range(-5, 6)]
    Z.solido('memoria', ('o', 0, 0, -2, .5, 9.6), ('o', 0, 0, 0, 2, 1), *[('c', 6.6*math.cos(a), 6.6*math.sin(a), 0, 3, 2.2, .6, math.degrees(a)+90) for a in (.8, 1.6, 2.4, 3.2)], *[('o', 8*math.cos(a), 8*math.sin(a), 0, 4.2, .3) for a in np.linspace(0, 2*PI, 15)[:-1]])
    with grupo('invasor'):         # nave robotica de otra civilizacion
        S_ = [(-92, 5, 14, 30), (-80, 17, 6, 38), (-30, 24, -4, 44), (30, 22, -6, 40), (70, 12, 2, 32), (98, .8, 16, 24)]; P = [p for y, w, a, b in S_ for p in ((-w*.35, y, a), (-w, y, a+(b-a)*.42), (-w*.8, y, a+(b-a)*.78), (-w*.3, y, b), (w*.3, y, b), (w*.8, y, a+(b-a)*.78), (w, y, a+(b-a)*.42), (w*.35, y, a))]; malla('c', P, [(j*8+k, j*8+(k+1) % 8, (j+1)*8+(k+1) % 8, (j+1)*8+k) for j in range(5) for k in range(8)]+[tuple(range(7, -1, -1)), tuple(40+i for i in range(8))], 'viga|32363a', 22)
        for y in range(-70, 71, 14): w = float(np.interp(y, [-92, -80, -30, 30, 70, 98], [5, 17, 24, 22, 12, .8])); box('c', (w*2.06, 2.2, 3), (0, y, 15), None, 'tubo|4a4f54', .2, seg=1); [box('l', (.4, 7, .6), (s*(w+.1), y+6, 18), None, 'luz|ff4428|5', .03, seg=1) for s in (-1, 1)]
        box('to', (16, 40, 16), (0, -34, 48), None, 'viga|32363a', 1.2); box('to', (10, 20, 14), (0, -40, 62), None, 'tubo|4a4f54', 1); box('ojo', (10.4, .8, 1.6), (0, -29.6, 64), None, 'luz|ff4428|10', .05); [cyl('a', .4, 40, (x, -44, 84), None, 'viga', seg=8) for x in (-3, 3)]; [T.core('gar', [(0, 1.2, 1.2, 0, 0, 3), (16, 1.0, 1.0, 0, 0, 3), (17, 2, .8, 0, 0, 3), (22, .3, .3, 0, 0, 3)], None, 'tubo|4a4f54', M=Matrix.Translation((s*20, y, 14)) @ rot(0, s*128), nu=10, nv=6) for s in (-1, 1) for y in (-50, -18, 14, 44)]
    with grupo('dron_roto'):       # quedo en la playa despues del ataque
        lathe('c', [(0, -.7), (1.1, -.5), (1.5, 0), (1.1, .5), (0, .7)], (0, 0, .7), None, 'viga|32363a', seg=24, M=None); ring('o', .5, .1, (0, -1.32, .8), None, 'bronce', 'y', seg=20); cyl('v', .44, .1, (0, -1.3, .8), None, 'laca', 'y', seg=18); [tronco(R, [(1.2*math.cos(a), 1.2*math.sin(a), .7), (2.3*math.cos(a), 2.3*math.sin(a), 1.3), (3.0*math.cos(a), 3.0*math.sin(a), .0)], .13, .05, 'tubo', 7) for a in (.4, 1.7, 2.9, 4.4, 5.5)]; [hoja_(1.2*math.cos(a), 1.2*math.sin(a)) for a in np.linspace(0, 6, 7)]
    Z.solido('dron_roto', ('o', 0, 0, 0, 1.4, 1.5))
    with grupo('ofrenda'): lathe('v', [(0, 0), (.13, 0), (.16, .16), (.12, .3), (0, .28)], (0, 0, 0), None, 'adobe', seg=12); lathe('l', [(0, .28), (.05, .32), (0, .46)], (0, 0, 0), None, 'luz|ffb050|7', seg=8)
    with grupo('palma'):
        P = tronco(R, [(0, 0, -.6), (.3, 0, 2.5), (.9, .1, 5.5), (1.7, .1, 8.6)], .26, .15, 'corteza|8a7458', 9); T_ = Vector((1.7, .1, 8.6))
        for k in range(13):
            a = k*2.4; L = 3.6; up = .9-.1*(k % 5); r = [T_+Vector((math.cos(a)*L*t, math.sin(a)*L*t, up*2.4*t-3.1*t*t)) for t in np.linspace(0, 1, 7)]; s = Vector((-math.sin(a), math.cos(a), 0))
            for i in range(6): w0, w1 = .75*math.sin((i+.35)/6.6*PI), .75*math.sin((i+1.2)/6.6*PI); [malla('h', [r[i], r[i+1], r[i+1]+s*w1*q-Vector((0, 0, w1*.55))+(r[i+1]-r[i])*.5, r[i]+s*w0*q-Vector((0, 0, w0*.55))+(r[i+1]-r[i])*.3], [(0, 1, 2, 3) if q > 0 else (3, 2, 1, 0)], 'hoja|5f8a3a') for q in (-1, 1)]
        [lathe('coco', [(0, -.16), (.15, -.05), (.14, .1), (0, .17)], T_+Vector((.25*math.cos(a), .25*math.sin(a), -.22)), None, 'corteza', seg=9) for a in (0, 1.6, 3.4, 5)]
    Z.solido('palma', ('o', 0, 0, 0, 3, .3))
def roca_(a): lathe('p', [(0, 0), (.2, .02), (.22, .14), (0, .26)], (.7*math.cos(a), .7*math.sin(a), 0), None, 'piedra', seg=7)
def hoja_(x, y): malla('h', [(x, y, .02), (x+.3, y+.1, .02), (x+.2, y+.4, .1)], [(0, 1, 2)], 'viga')
cosas()
for i in range(3):
    with grupo(f'vidrio{i}'):      # arena hecha vidrio por las bombas
        q = random.Random(i)
        for k in range(8): a, r, h = q.uniform(0, 6.28), q.uniform(0, 2.2)*(k > 0), q.uniform(1.4, 4.6)*(1.5 if k == 0 else 1); lathe('p', [(.55, 0), (.62, h*.62), (0, h)], (0, 0, 0), None, 'laca|2f5a4c' if k % 3 else 'vidrio|6fb89a', M=Matrix.Translation((r*math.cos(a), r*math.sin(a), -.5)) @ rot(q.uniform(-26, 26), q.uniform(-26, 26), q.uniform(0, 90)), seg=5)
    Z.solido(f'vidrio{i}', ('o', 0, 0, -1, 3, 1.8))
arbol('ceiba0', 9, 13, 4.6, 'hoja|4f7f38', .44, 15, 84); arbol('ceiba1', 12, 9.5, 3.6, 'hoja|6a9a42', .4, 12, 78); [Z.solido(n, ('o', 0, 0, 0, 6, .6)) for n in ('ceiba0', 'ceiba1')]; [roca(f'roca{i}', 1, 'roca|7a7068', 30+i, .75, 9) for i in range(3)]; [Z.solido(f'roca{i}', ('o', 0, 0, -1, .55, .8)) for i in range(3)]
# puentes: donde el sendero cruza el mar
for s in SEN:
    P = np.array(s); L = np.concatenate([[0], np.cumsum(np.hypot(*np.diff(P, axis=0).T))]); t = 0
    while t < L[-1]:
        x, y = np.interp(t, L, P[:, 0]), np.interp(t, L, P[:, 1]); x2, y2 = np.interp(t+4, L, P[:, 0]), np.interp(t+4, L, P[:, 1])
        if min(Z.alto(x, y), Z.alto(x2, y2), Z.alto(2*x-x2, 2*y-y2)) < 1.35: Z.poner('tramo', x, y, 0, math.degrees(math.atan2(y2-y, x2-x))-90); t += 7.6
        else: t += 1.5
CT = [(0, -212), (150, -62), (188, 182)]; dcam = lambda x, y: min(float(camino(np.array(x), np.array(y), s)[0]) for s in SEN); casas = []
for (cx, cy), n in zip(CT, (15, 11, 12)):
    k = 0
    for _ in range(3000):
        a, r = R.uniform(0, 6.28), R.uniform(16, 88); x, y = cx+r*math.cos(a), cy+r*math.sin(a); h = Z.alto(x, y)
        if k >= n: break
        if not (-3.2 < h < 5.5) or Z.pend(x, y, 4) > .28 or dcam(x, y) < 8 or any(math.hypot(x-u, y-v) < 11.5 for u, v in casas): continue
        casas.append((x, y)); k += 1; Z.poner(f'casa{R.randrange(6)}', x, y, max(h-.0, -.0 if h < .3 else h)-.1, math.degrees(math.atan2(cy-y, cx-x))+90)
    Z.poner('fogon', cx, cy-7 if cy != -212 else cy+9)
Z.poner('memoria', 172, -88, g=20, hundir=-.4) if False else Z.poner('memoria', 188, 206, g=0, hundir=-.3)
for i in range(9): a = i*.7; Z.poner('ofrenda', -226+6*math.cos(a), -78+6*math.sin(a))
Z.poner('dron_roto', -226, -78, inc=(14, 8), g=30, hundir=.3); Z.poner('dron_roto', -180, -122, inc=(-20, 10), g=130, hundir=.5); Z.poner('invasor', -430, 40, -2, 152); Z.poner('invasor', -980, 560, 30, 140)
seco = lambda x, y: Z.alto(x, y) > 1.3 and dcam(x, y) > 3 and all(math.hypot(x-u, y-v) > 7 for u, v in casas) and all(math.hypot(x-u, y-v) > 14 for u, v in CT+[(188, 206)]) and math.hypot(x-CX, y-CY_) > 170; A_ = (-420, -420, 420, 460)
Z.regar('palma', 340, A_, lambda x, y: seco(x, y) and Z.alto(x, y) < 6 and Z.pend(x, y) < .4, (.75, 1.25), 3.6, 4, .1); Z.regar(['ceiba0', 'ceiba1'], 460, A_, lambda x, y: seco(x, y) and Z.alto(x, y) > 5 and Z.pend(x, y) < .75, (.7, 1.3), 5, 3, .3); Z.regar([f'roca{i}' for i in range(3)], 300, A_, lambda x, y: Z.alto(x, y) > -2 and dcam(x, y) > 3, (.4, 2.6), 0, 16, .3)
Z.regar([f'vidrio{i}' for i in range(3)], 90, (CX-150, CY_-150, CX+150, CY_+150), lambda x, y: Z.alto(x, y) > 1, (.7, 2.6), 5, 10, .3); Z.regar('red', 16, (-60, -300, 240, 260), lambda x, y: .6 < Z.alto(x, y) < 2.2 and dcam(x, y) > 3, (.9, 1.1), 14, 2, 0)
Z.regar(['bote0', 'bote1', 'bote2'], 34, (-330, -340, 340, 400), lambda x, y: -4 < Z.alto(x, y) < -1.4 and dcam(x, y) > 4 and all(math.hypot(x-u, y-v) > 8 for u, v in casas), (.9, 1.2), 12, 0, 0)
for n in ('bote0', 'bote1', 'bote2'):
    for M in Z.inst.get(n, []): M.translation.z = -.12
Z.aj['vapor'] = [[-40, round(Z.alto(-40, 70)+2, 1), -70, 7, 60]]
Z.lugar('aldea', 'La aldea de los colores', 'Pintan sus casas para que el mar los encuentre.', 0, -212, 16); Z.lugar('memoria', 'La casa de la memoria', 'Guardan libros de papel. Leí uno en 2024. Todavía me lo sé.', 188, 206, 12); Z.lugar('volcan', 'La isla que humea', 'Las bombas partieron la tierra. Ella hizo islas nuevas.', 62, 6, 22); Z.lugar('playa', 'La playa del silencio', 'Aquí bajaron las máquinas. Cada vela tiene un nombre.', -226, -82, 13); Z.lugar('final', 'La última isla', 'Allá está el barco. No se ha ido. Solo espera.', -206, 244, 20)
import lejanas as LE; LE.pon(Z, 'abuela', 22, -208, -80, 4.06)
Z.exportar(((-330, -330, 1.0), (330, 420, 40), (44, 50, 5)), 14)
