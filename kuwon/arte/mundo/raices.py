"""LAS RAICES: nivel 1. Una caverna de 400 metros donde todo gira alrededor de enfriar."""
from ciudad import *
from interiores import vitrina, calles, abrir
import locales as LO
RC, HC = 196, 104
Z = Zona('raices', 448, 320, 41, agua=-1.1, cielo='interior', nacer=[0, -168, 0, 1], aguaColor=['0d3a42', '3f9a9a'], olas=.45, suelo=dict(base='concreto', manchas='marfil', camino='marfil', roca='roca', pend=.3, tinte='f0dcc4', tinteM='7a6c5a', tinteC='8f8068', losa=1.4), niebla=[.0011, .012], bruma=[.05, .045, .042], ref=.3, expo=2.7, lamp=1, limite=190, trozo=48, verLejos=160, verFin=900)
R, ru = Z.R, Z.ru
def f(X, Y):
    r = np.hypot(X, Y); a = np.arctan2(Y, X); lago = suave(41, 38, r); H = -4.2*lago
    for k in range(3): q = np.abs(-np.sin(k*2*PI/3+1.0)*X+np.cos(k*2*PI/3+1.0)*Y); dl = np.cos(k*2*PI/3+1.0)*X+np.sin(k*2*PI/3+1.0)*Y; pu = (np.abs(r-72) < 6) | (np.abs(r-128) < 6); H = np.minimum(H, -4.2*suave(6.2, 4.8, q)*(dl > 0)*(1-pu)*(r < 178))
    return H+suave(172, 200, r)*16*(1+.4*ru.fbm(X/18, Y/18, 4))
Z.terreno(f, lambda X, Y, H: ((np.abs(np.hypot(X, Y)-72) < 6) | (np.abs(np.hypot(X, Y)-128) < 6) | (np.abs(X) < 7), 0, 0))
CAL, FR = 'luz|ffb066|', 'luz|8fe4f2|'
with grupo('caverna'):
    N, M = 96, 26; P = []; q = Ruido(4)
    for j in range(M):
        t = j/(M-1); r = RC*math.cos(t*PI/2*.93)**.62; z = -6+HC*math.sin(t*PI/2)**.92+0
        for i in range(N): a = i/N*2*PI; e = 1+.05*float(q.fbm(np.array(math.cos(a)*2.2+t*2), np.array(math.sin(a)*2.2+t), 4)); P.append((math.cos(a)*r*e, math.sin(a)*r*e, z*(1+.03*math.sin(a*5+t*9))))
    malla('c', P, [(j*N+(i+1) % N, j*N+i, (j+1)*N+i, (j+1)*N+(i+1) % N) for j in range(M-1) for i in range(N)]+[tuple((M-1)*N+N-1-i for i in range(N))], 'roca|9a7a60', 40)
with grupo('costilla'):        # arcos que sostienen la ciudad de arriba
    pts = [(RC*math.cos(t*PI/2*.93)**.62*.965, 0, -6+HC*math.sin(t*PI/2)**.92*.975) for t in np.linspace(0, 1, 16)]
    for (a, b) in zip(pts, pts[1:]): barra(a, b, 3.6, 4.4, 'concreto|b09a80', .3); barra((a[0]-2.3, 1.2, a[2]), (b[0]-2.3, 1.2, b[2]), .5, .5, 'bronce', .05); barra((a[0]-2.3, -1.2, a[2]), (b[0]-2.3, -1.2, b[2]), .8, .8, 'tubo', .05)
with grupo('sol'):             # sol artificial
    lathe('s', [(0, .4), (9, .4), (9.6, 0), (9.6, 2), (11.5, 3), (4, 7), (0, 7)], (0, 0, 0), None, 'tubo', seg=48); cyl('l', 9, .3, (0, 0, .3), None, 'luz|fff0dc|26', seg=40); [barra((9.4*math.cos(a), 9.4*math.sin(a), -.1), (-9.4*math.cos(a), -9.4*math.sin(a), -.1), .4, .5, 'viga', .03) for a in (0, PI/3, 2*PI/3)]; [cyl('c', .3, 26, (6*math.cos(a), 6*math.sin(a), 18), None, 'acero_v', seg=8) for a in (0, 2.1, 4.2)]
with grupo('corazon'):         # intercambiador central: agua fria que cae 70 metros
    lathe('n', [(9, -5), (8.4, 2), (6.4, 14), (5.6, 34), (6.4, 56), (9.5, 74), (15, 88), (15, 96)], (0, 0, 0), None, 'porcelana|d9cdb4', seg=56); [lathe('pl', [(r, z), (r+5.4, z+1.0), (r+5.8, z+1.8), (r+5.2, z+1.6), (r-.4, z+1.1)], (0, 0, 0), None, 'bronce', seg=56) for r, z in ((6.0, 16), (5.4, 32), (5.8, 48), (7.6, 64))]; [lathe('ag', [(r+5.7, z+1.7), (r+6.0, z), (r+6.1, z2)], (0, 0, 0), None, 'agua|5fc6d2', seg=56) for r, z, z2 in ((6.0, 16, -1), (5.4, 32, 17.6), (5.8, 48, 33.6), (7.6, 64, 49.6))]; [ring('l', r+4, .22, (0, 0, z-.1), None, FR+'9', seg=56, sec=6) for r, z in ((6.0, 16.4), (5.4, 32.4), (5.8, 48.4), (7.6, 64.4))]
    for i in range(9): a = i*2*PI/9; tube('t', [(34*math.cos(a), 34*math.sin(a), -4), (30*math.cos(a), 30*math.sin(a), 4), (17*math.cos(a), 17*math.sin(a), 9), (9*math.cos(a), 9*math.sin(a), 20), (8.3*math.cos(a), 8.3*math.sin(a), 60), (13*math.cos(a), 13*math.sin(a), 90)], .8, None, 'tubo|3f7a78' if i % 3 else 'bronce', sec=12)
Z.solido('corazon', ('o', 0, 0, -5, 90, 9))
def torre_fria(n, r, H):
    with grupo(n):
        P = [(r*(1-.42*math.sin(min(1, z/H*1.25)*PI/2)+.10*max(0, z/H-.8)*5), z) for z in np.linspace(5, H, 18)]; lathe('c', P+[(P[-1][0]-.5, H), (P[-1][0]-.6, H-3)], (0, 0, 0), None, 'concreto|c8b498', seg=44); [barra((r*1.06*math.cos(a), r*1.06*math.sin(a), 0), (r*.985*math.cos(a+s*.13), r*.985*math.sin(a+s*.13), 5.3), .5, .5, 'concreto|a08c74') for a in np.linspace(0, 2*PI, 21)[:-1] for s in (-1, 1)]; cyl('ag', r*.96, .3, (0, 0, .4), None, 'agua|3f9aa0', seg=40); lathe('b', [(r*1.12, 0), (r*1.12, 1), (r*1.02, 1), (r*1.0, .3)], (0, 0, 0), None, 'concreto|a08c74', seg=44); ring('l', r*.95, .16, (0, 0, 5), None, FR+'7', seg=44, sec=6); [ring('a', float(np.interp(z, [p[1] for p in P], [p[0] for p in P]))+.1, .28, (0, 0, z), None, 'ocre_ind', seg=44, sec=6) for z in np.linspace(9, H-2, 5)]
    Z.solido(n, ('o', 0, 0, 0, H, r*1.12))
torre_fria('fria0', 11, 40); torre_fria('fria1', 8, 28)
def nicho(n, sem):             # viviendas talladas en la pared
    q = random.Random(sem); W = 12.4
    with grupo(n):
        for k in range(5):
            z = k*4.1; ret = k*2.3; box('losa', (W, 7, .4), (0, 3.5+ret-3, z), None, 'concreto|a08a72', .06, seg=1); box('m', (W, 3, 3.8), (0, 3.4+ret, z+2.0), None, ('adobe|b5764e', 'adobe|c99a6a', 'marfil|a89a80', 'adobe|8f5a42')[q.randrange(4)], .08, seg=1)
            for x in (-4, 0, 4):
                li = q.random() < .72; box('v', (1.9, .12, 2.3 if x == 0 else 1.5), (x, 1.88+ret, z+(1.4 if x == 0 else 1.9)), None, CAL+f'{q.uniform(1.4, 3.4):.1f}' if li else 'laca', .03, seg=1); box('mar', (2.3, .18, .16), (x, 1.86+ret, z+2.75), None, 'madera', .02, seg=1)
                if q.random() < .5: malla('tl', [(x-1.2, 1.8+ret, z+3.1), (x+1.2, 1.8+ret, z+3.1), (x+1.2, .5+ret, z+2.6), (x-1.2, .5+ret, z+2.6)], [(0, 1, 2, 3)], 'tela|'+q.choice(('c8653a', '2f6f6a', 'd8a048', '8e3b46')))
            [box('b', (.06, .06, 1), (x, .55+ret, z+.65), None, 'bronce', .01, seg=1) for x in np.linspace(-W/2+.2, W/2-.2, 9)]; box('b', (W, .08, .08), (0, .55+ret, z+1.15), None, 'bronce', .01, seg=1); [hoj(q.uniform(-5.6, 5.6), 1.0+ret, z+.3, q.uniform(.35, .7), 'hoja|6f9a4a') for _ in range(3)]
        tube('tb', [(W/2-.6, .6, 0), (W/2-.6, 4.8, 9), (W/2-.6, 11, 21)], .26, None, 'tubo')
    Z.solido(n, ('c', 0, 6, 0, 20, W, 10))
for i in range(3): nicho(f'nicho{i}', i)
for i, (w, H, mu) in enumerate(((13, 26, 'a87a58'), (17, 38, '8f7a62'), (10, 17, 'c09468'), (21, 30, '7a6a5a'))):
    with grupo(f'casa{i}'):    # torres bajas y sus gemelas colgantes
        q = random.Random(i); z = 0
        while z < H: h = 4.0*q.choice((1, 2, 2)); a, b = q.uniform(-1, 1), q.uniform(-1, 1); ww = w*q.uniform(.8, 1); box('c', (ww, ww, h), (a, b, z+h/2), None, f'vent|{q.choice(("viv", "viv", "cap"))}|{mu}|ffb468', .12, seg=1); cornisa(ww, ww, z+h, .9, 'concreto|a08a72', .35); costillas(ww, ww, h, a, b, z+h/2, 2, .45, 'madera'); z += h
        [cyl('t', .22, H, (w*.56, x, H/2), None, 'tubo', seg=10) for x in (-2, 0, 2)]; [box('ac', (1.6, 1, 1.2), (q.uniform(-w*.4, w*.4), -w*.56, q.uniform(4, H-3)), None, 'acero_v', .08, seg=1) for _ in range(4)]; cyl('tq', 1.6, 2.6, (0, 0, z+1.3), None, 'bronce', seg=16)
    Z.solido(f'casa{i}', ('c', 0, 0, 0, H, w+1.4, w+1.4))
with grupo('ventilador'):
    ring('m', 8, .9, (0, 0, 0), None, 'ocre_ind', seg=48); lathe('c', [(0, -1.4), (1.6, -1), (1.8, .6), (0, .8)], (0, 0, 0), None, 'bronce', seg=24); [malla('p', [(1.5*math.cos(a), 1.5*math.sin(a), -.5), (7.4*math.cos(a-.10), 7.4*math.sin(a-.10), -.8), (7.4*math.cos(a+.42), 7.4*math.sin(a+.42), .7), (1.5*math.cos(a+.7), 1.5*math.sin(a+.7), .4)], [(0, 1, 2, 3)], 'acero_v') for a in np.linspace(0, 2*PI, 8)[:-1]]; ring('l', 8.8, .12, (0, 0, -.6), None, FR+'6', seg=48, sec=6)
with grupo('viaducto'):        # anillo del tren
    LV = 2*(100*math.tan(PI/36)); box('t', (LV+.5, 4.4, .9), (0, 0, 10), None, 'concreto|b09a80', .15, seg=1); [box('r', (LV+.4, .3, .4), (0, s*1.2, 10.65), None, 'acero_v', .04, seg=1) for s in (-1, 1)]; [box('l', (LV, .06, .1), (0, s*2.24, 9.8), None, CAL+'5', .01, seg=1) for s in (-1, 1)]; lathe('p', [(1.3, -3), (.9, 1), (.8, 7.5), (1.6, 9.6), (0, 9.6)], (0, 0, 0), None, 'concreto|a08c74', seg=16)
Z.solido('viaducto', ('o', 0, 0, -3, 9, 1))
with grupo('tren'): [(box('v', (9.4, 3.1, 3.2), (x, 0, 12.6), None, 'ocre_ind', .5), [box('w', (8, .08, 1.1), (x, s*1.56, 13), None, CAL+'3', .03) for s in (-1, 1)]) for x in (-10, 0, 10)]
with grupo('tina'):            # proteina cultivada: lo que todos comen
    lathe('b', [(2.5, 0), (2.6, .3), (2.5, 1), (2.3, 1.1), (0, 1.1)], (0, 0, 0), None, 'acero_v', seg=30); lathe('v', [(2.2, 1), (2.3, 3), (2.2, 5.4), (0, 5.6)], (0, 0, 0), None, 'vidrio|d8c0a8', seg=30); lathe('m', [(0, 1.1), (1.5, 1.3), (1.9, 2.4), (1.3, 3.2), (1.7, 4.1), (.9, 4.9), (0, 5)], (0, 0, 0), None, 'luz|e8796a|.55', seg=22); lathe('t', [(2.4, 5.4), (2.5, 6), (1.2, 6.8), (0, 6.9)], (0, 0, 0), None, 'bronce', seg=30); tube('tt', [(0, 0, 6.8), (0, 0, 8), (0, 2, 8.6), (0, 4.6, 8.6)], .26, None, 'tubo')
Z.solido('tina', ('o', 0, 0, 0, 7, 2.6))
with grupo('porton'):          # nadie habla de este edificio
    box('e', (34, 16, 15), (0, 0, 7.5), None, 'marfil|b8b0a0', .5); box('p', (7, .5, 7), (0, -8.1, 3.5), None, 'acero_v', .1); [box('r', (.2, .6, 7), (x, -8.2, 3.5), None, 'viga', .03) for x in (-2.3, 0, 2.3)]; box('l', (7.6, .3, .2), (0, -8.3, 7.4), None, 'luz|fff2e0|7', .02); text('PROTEINA NOBLE', 1.5, None, 'laca', Matrix.Translation((0, -8.05, 9.6)) @ rot(90), .1); text('ACCESO RESTRINGIDO', .6, None, 'luz|ff5a3a|2', Matrix.Translation((0, -8.05, 8.5)) @ rot(90), .04); [box('v', (1.2, .2, .5), (s*x, -8.05, 12.4), None, 'luz|fff2e0|2', .02) for x in (6, 9, 12) for s in (-1, 1)]; [cyl('c', 1, 9, (x, 3, 18), None, 'tubo', seg=16) for x in (-10, -6, 9)]
Z.solido('porton', ('c', 0, 0, 0, 15, 34.6, 17))
with grupo('puente'): box('t', (5, 14, .4), (0, 0, .1), None, 'madera', .05); [tube('b', [(s*2.4, -7, 1.0), (s*2.4, 0, 1.5), (s*2.4, 7, 1.0)], .08, None, 'bronce') for s in (-1, 1)]; [box('p', (.1, .1, 1.1), (s*2.4, y, .7), None, 'bronce', .01) for s in (-1, 1) for y in (-6, -3, 0, 3, 6)]
Z.solido('puente', ('c', 0, 0, -.4, .3, 5, 14), ('c', 2.4, 0, 0, 1.2, .2, 14), ('c', -2.4, 0, 0, 1.2, .2, 14))
with grupo('ducto'): tube('d', [(-14, 0, 0), (0, 0, 0), (14, 0, 0)], 2.0, None, 'tubo|3f7a78', sec=20); [ring('a', 2.1, .3, (x, 0, 0), None, 'bronce', 'x', seg=24, sec=6) for x in (-13, -6.5, 0, 6.5, 13)]; tube('d2', [(-14, 2.9, .8), (0, 2.9, .8), (14, 2.9, .8)], .9, None, 'ocre_ind', sec=14)
with grupo('fila'):            # hilera de faroles de papel
    q = random.Random(8); pts = [(x, 0, 6.6-1.5*(1-(x/9)**2)) for x in np.linspace(-9, 9, 9)]; tube('c', pts, .03, None, 'goma_v', sec=5); [(lathe('f', [(0, -.5), (.32, -.36), (.4, 0), (.3, .34), (0, .44)], (p[0], 0, p[2]-.5), None, 'papel|'+q.choice(('ff9a4a', 'ffb868', 'ff7a4a'))+'|4.5', seg=12)) for p in pts[1:-1]]; [cyl('p', .09, 6.8, (s*9, 0, 3.4), None, 'madera', seg=8) for s in (-1, 1)]
Z.solido('fila', ('o', -9, 0, 0, 6, .15), ('o', 9, 0, 0, 6, .15))
calle(Z); calles(Z, 'rai'); [vitrina(Z, f'vit{i}', i, 'rai') for i in range(6)]; [LO.TODOS[n](Z) for n in ('bar', 'termas', 'forja')]; C, S_ = lambda a: math.cos(a), lambda a: math.sin(a); canal = lambda a, m: any(abs((a-k*2*PI/3-1.0+PI) % (2*PI)-PI) < m for k in range(3)); ent = lambda a, m: abs((a+PI/2+PI) % (2*PI)-PI) < m or abs((a-PI/2+PI) % (2*PI)-PI) < m
Z.poner('caverna', 0, 0, 0); Z.poner('corazon', 0, 0, 0); [Z.poner('costilla', 0, 0, 0, i*20+10) for i in range(18)]
[Z.poner('sol', r*C(a), r*S_(a), z) for r, z, n, o in ((62, 74, 5, .3), (128, 56, 9, .1)) for a in np.linspace(0, 2*PI, n+1)[:-1]+o]; [Z.poner('ventilador', 98*C(a), 98*S_(a), 80, inc=(0, 0)) for a in np.linspace(0, 2*PI, 8)[:-1]+.5]
for i in range(36): a = i*PI/18; Z.poner('viaducto', 100*C(a), 100*S_(a), 0, math.degrees(a)+90) if not canal(a, .06) or True else 0
for a in (.9, 3.4, 5.2): Z.poner('tren', 100*C(a), 100*S_(a), 0, math.degrees(a)+90)
for i in range(84):            # la ciudad en las paredes
    a = i*2*PI/84
    for r, z, n in ((158, 0, 1), (176, 20, 1), (184, 42, 2)):
        if z == 0 and (canal(a, .07) or ent(a, .08) or i % 7 == 3): continue
        if n == 1 or i % 2: Z.poner(f'nicho{R.randrange(3)}', r*C(a), r*S_(a), z, math.degrees(a)-90)
for r, n in ((56, 13), (86, 20), (113, 26), (141, 32)):
    for i in range(n):
        a = (i+.5)*2*PI/n
        if canal(a, 11/r) or ent(a, 13/r): continue
        q = R.random(); x, y = r*C(a), r*S_(a); g = math.degrees(a)-90
        if r == 86 and i in (12, 13, 17): abrir(Z, {12: 'forja', 13: 'bar', 17: 'termas'}[i], x, y, g); continue
        if r == 113 and i in (4, 17, 21): Z.poner('fria0', x*1.0, y*1.0, 0)
        elif r == 141 and 3.6 < a < 4.4: [Z.poner('tina', x+u, y+v, 0, R.uniform(0, 360)) for u in (-4, 4) for v in (-4, 4)]
        elif r == 56: Z.poner(f'puesto{i % 3}', x, y, 0, g+180); Z.poner(f'puesto{(i+1) % 3}', (r+7)*C(a+.05), (r+7)*S_(a+.05), 0, g)
        elif q < .16 and r != 86: Z.poner('fria1', x, y, 0)
        else:
            k = R.choice((0, 0, 1, 2, 2, 3) if r > 100 else (0, 2)); g += R.uniform(-5, 5); Z.poner(f'casa{k}', x, y, 0, g, (1, 1, R.uniform(.75, 1.2))); w = (13, 17, 10, 21)[k]/2+.7; b = math.radians(g)
            for s in ((1, -1) if r != 141 else (1,)): R.random() < .85 and Z.poner(f'vit{R.randrange(6)}', x+s*w*S_(b), y-s*w*C(b), 0, g if s > 0 else g+180)
            u = R.choice((-1, 1)); R.random() < .5 and Z.poner(R.choice(('cajas', 'bici', 'maquina')), x+(w+1.7)*S_(b)+u*(w-.5)*C(b), y-(w+1.7)*C(b)+u*(w-.5)*S_(b), 0, g)
Z.poner('porton', 135*C(2.05), 135*S_(2.05), 0, math.degrees(2.05)-90)
for _ in range(150):           # la ciudad que cuelga
    a, r = R.uniform(0, 2*PI), 140*R.random()**.6
    if r < 22 or any(math.hypot(r*C(a)-m.translation.x, r*S_(a)-m.translation.y) < 17 for m in Z.inst['sol']+Z.inst['ventilador']): continue
    t = (max(0, 1-(r/RC)**(1/.62)))**.5; Z.poner(f'casa{R.randrange(4)}', r*C(a), r*S_(a), 6+HC*math.sin(math.acos(min(1, (r/RC)**(1/.62)))/.93)**.92-8, R.uniform(0, 360), (1, 1, R.uniform(.45, 1.0)), inc=(180, 0))
for r in (72, 128):
    for k in range(3): a = k*2*PI/3+1.0; Z.poner('puente', r*C(a), r*S_(a), 0, math.degrees(a))
    for i in range(int(r*.42)): a = i*2*PI/int(r*.42)+.03; canal(a, 8/r) or Z.poner('farol', (r+5.4)*C(a), (r+5.4)*S_(a), 0, math.degrees(a)-90); i % 2 and not canal(a+.04, 8/r) and Z.poner('banca', (r-5.2)*C(a+.04), (r-5.2)*S_(a+.04), 0, math.degrees(a)+90)
    for i in range(r//9): a = i*2*PI/(r//9)+.2; canal(a, 12/r) or Z.poner('fila', r*C(a), r*S_(a), 0, math.degrees(a))
[Z.poner('kiosco', 66*C(a), 66*S_(a), 0) for a in (.3, 2.6, 4.4)]; [Z.poner('terraza', 77.5*C(a), 77.5*S_(a), 0, math.degrees(a)+90) for a in (.12, 2.45, 3.75, 4.06, 5.7)]
[Z.poner('cables', 0, y, 0, 0, (.86, 1, .95)) for y in (-156, -126, -94, 94, 126)]
[Z.poner('fila', 0, y, 0) for y in (-150, -140, -112, -100, -88, 88, 100, 112, 140, 150)]
for a in np.linspace(0, 2*PI, 13)[:-1]: [Z.poner('ducto', r*C(a), r*S_(a), z, math.degrees(a)) for r, z in ((34, 66), (62, 62), (90, 57), (118, 50))]
Z.aj['vapor'] = [[round(m.translation.x, 1), 38, round(-m.translation.y, 1), 6, 26] for m in Z.inst.get('fria0', [])]+[[round(m.translation.x, 1), 26, round(-m.translation.y, 1), 4.4, 20] for m in Z.inst.get('fria1', [])]+[[14*C(a), 0, 14*S_(a), 4, 12] for a in np.linspace(0, 6.28, 9)[:-1]]
Z.lugar('corazon', 'El Corazón Frío', 'Si esta agua deja de caer, la ciudad hierve en nueve horas.', 0, -46, 18, 0); Z.lugar('mercado', 'El Mercado Hondo', 'Aquí el agua se vende por gotas y los cuentos son gratis.', 64*C(-1.2), 64*S_(-1.2), 13, 0); Z.lugar('proteina', 'Las tinas de proteína', 'Ya no hay vacas. Esto es lo que quedó de la palabra carne.', 138*C(4.0), 138*S_(4.0), 14, 0); Z.lugar('noble', 'Proteína Noble', 'No tiene ventanas. Adentro se escucha respirar a muchos.', 123*C(2.05), 123*S_(2.05), 13, 0); Z.lugar('paredes', 'Las casas de la pared', 'Dicen que arriba hay un cielo. Aquí pintan uno cada año.', 150*C(-.9), 150*S_(-.9), 18, 0)
Z.exportar(((-186, -186, .8), (186, 186, 88), (44, 44, 11)), 24)
