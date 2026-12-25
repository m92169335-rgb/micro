"""EL CONTINENTE DE DATOS: tan grande como Australia. Enfria con el mar y gasta el agua de todos."""
from kit import *
Z = Zona('oceano', 1900, 2, 61, piso=-60, agua=0, mar=16000, olas=2.0, aguaColor=['06222c', '1d5a62'], hora=7.4, nacer=[0, -196, 0, 9], cielo='tormenta', clima='lluvia', niebla=[.00055, .006], nube=.55, trozo=130, verLejos=110, limite=640, brillo=1.2)
R = Z.R; ac = 'porcelana|8f979a'; NE = 'laca|1a2024'; CY = 'luz|7fe6ee|'; NA = 'ocre_ind'; PL = 'concreto|8b9092'; A = 124; HD = 7
with grupo('cubierta'):
    box('d', (A, A, 3), (0, 0, HD-1.5), None, PL, .25, seg=1); box('f', (A+1.4, A+1.4, .7), (0, 0, HD-.6), None, NA, .1, seg=1)
    for x in range(-2, 3):
        for y in range(-2, 3): lathe('p', [(4.4, -30), (4.2, 1), (3.4, 2.4), (3.2, HD-3)], (x*27, y*27, 0), None, 'concreto|6f7678', seg=18)
    for k in range(-3, 4): box('j', (.35, A-2, .06), (k*17.5, 0, HD+.0), None, 'viga', .01, seg=1); box('j', (A-2, .35, .06), (0, k*17.5, HD+.0), None, 'viga', .01, seg=1)
    for s in (-1, 1):
        for t in (-1, 1):
            for z in (.55, 1.1): box('b', (A/2-9, .08, .08), (t*(A/4+4), s*(A/2-.5), HD+z), None, NA, .01, seg=1); box('b', (.08, A/2-9, .08), (s*(A/2-.5), t*(A/4+4), HD+z), None, NA, .01, seg=1)
            for k in range(14): q = 9.5+k*4; box('po', (.1, .1, 1.1), (t*q, s*(A/2-.5), HD+.55), None, NA, .01, seg=1); box('po', (.1, .1, 1.1), (s*(A/2-.5), t*q, HD+.55), None, NA, .01, seg=1)
Z.solido('cubierta', ('c', 0, 0, 2, HD, A, A), *[('c', t*(A/4+4), s*(A/2-.5), HD, HD+1.2, A/2-9, .3) for s in (-1, 1) for t in (-1, 1)], *[('c', s*(A/2-.5), t*(A/4+4), HD, HD+1.2, .3, A/2-9) for s in (-1, 1) for t in (-1, 1)])
def servidor(n, w, d, H, sem):     # monolito de memoria
    q = random.Random(sem)
    with grupo(n):
        box('b', (w+5, d+5, 3), (0, 0, 1.5), None, 'concreto|6f7678', .2, seg=1); box('n', (w, d, H), (0, 0, H/2+3), None, NE, .3, seg=1); m = int(w/3.2)
        for i in range(m+1):
            x = -w/2+w*i/m
            for s in (-1, 1): box('r', (.9, 1.7, H+(4 if i % 3 == 0 else 0)), (x, s*(d/2+.5), H/2+3), None, ac if i % 3 == 0 else 'tubo|59636a', .05, seg=1)
            if i < m:
                for s in (-1, 1):
                    for z in np.arange(6, H, 5.2): q.random() < .62 and box('l', (1.3, .1, .32 if q.random() < .8 else 2.2), (x+1.6, s*(d/2+.06), z+q.uniform(0, 3)), None, q.choice((CY+'3', CY+'3', 'luz|e8f6ff|3', 'luz|ffb35a|3')), .01, seg=1)
        for i in range(int(d/3.2)+1): y = -d/2+i*3.2; [box('r', (1.5, .8, H), (s*(w/2+.4), y, H/2+3), None, 'tubo|59636a', .05, seg=1) for s in (-1, 1)]
        for z in np.arange(H*.25, H, H*.25): box('c', (w+3.4, d+3.4, 1.6), (0, 0, z+3), None, ac, .15, seg=1); [tube('t', [(s*(w/2+2), -d/2, z+1), (s*(w/2+2), d/2, z+1)], .7, None, NA, sec=10) for s in (-1, 1)]
        box('t', (w*.8, d*.8, 6), (0, 0, H+6), None, ac, .4, seg=1); [cyl('v', w*.13, 2, (x*w*.25, y*d*.22, H+10), None, 'viga', seg=20) for x in (-1, 0, 1) for y in (-1, 1)]; cyl('an', .25, 22, (w*.3, 0, H+18), None, NA, seg=8); box('b', (.7, .7, .7), (w*.3, 0, H+29), None, 'luz|ff4030|9', .1)
    Z.solido(n, ('c', 0, 0, 0, H, w+5, d+5))
servidor('ser0', 30, 20, 96, 1); servidor('ser1', 24, 24, 152, 2); servidor('ser2', 44, 16, 58, 3); servidor('ser3', 18, 30, 210, 4)
with grupo('intercambio'):         # bebe mar y escupe vapor
    P = [(17*(1-.36*math.sin(min(1, z/62)*PI/2)+(.06 if z > 60 else 0)), z) for z in np.linspace(6, 70, 18)]; lathe('c', P+[(P[-1][0]-.8, 70), (P[-1][0]-1, 66)], (0, 0, 0), None, 'concreto|b4b8b4', seg=56); [barra((18*math.cos(a), 18*math.sin(a), 0), (16.8*math.cos(a+s*.12), 16.8*math.sin(a+s*.12), 6.5), .7, .7, PL) for a in np.linspace(0, 2*PI, 23)[:-1] for s in (-1, 1)]; [ring('a', float(np.interp(z, [p[1] for p in P], [p[0] for p in P]))+.1, .5, (0, 0, z), None, NA, seg=56, sec=6) for z in (12, 24, 68)]; ring('l', 16.6, .2, (0, 0, 6), None, CY+'6', seg=48, sec=6); cyl('ag', 16, .3, (0, 0, .5), None, 'agua|3f9aa8', seg=48)
    [tube('t', [(20*math.cos(a), 20*math.sin(a), 0), (18.4*math.cos(a), 18.4*math.sin(a), 6), (15*math.cos(a), 15*math.sin(a), 26)], 1.2, None, 'tubo|4a6a72', sec=12) for a in np.linspace(0, 2*PI, 7)[:-1]]
Z.solido('intercambio', ('o', 0, 0, 0, 70, 19.5))
with grupo('cascada'):             # agua caliente que regresa al mar
    box('b', (12, 9, 4), (0, 3, HD+2), None, PL, .3, seg=1); cyl('t', 2.8, 7, (0, -2.6, HD+1.6), None, 'tubo|4a6a72', 'y', seg=24); ring('a', 3, .4, (0, -5.8, HD+1.6), None, NA, 'y', seg=24, sec=8); N = 7; P = []
    [P.extend([(x, y, z-abs(x)*.16) for x in np.linspace(-2.6, 2.6, N)]) for y, z in ((-5.6, HD+1.2), (-7, HD+.9), (-8.6, HD-1), (-9.8, 3), (-10.6, -1))]; malla('a', P, [(j*N+i, j*N+i+1, (j+1)*N+i+1, (j+1)*N+i) for j in range(4) for i in range(N-1)], 'agua|9fd6d8', 60)
Z.solido('cascada', ('c', 0, 2, 0, 12, 12, 10))
with grupo('puente'):
    L = 48; box('t', (12, L, .7), (0, 0, HD-.36), None, PL, .08, seg=1); [box('v', (.8, L, 2.4), (s*6.2, 0, HD-1), None, 'viga', .1, seg=1) for s in (-1, 1)]; [barra((s*6.2, -L/2, HD+.6), (s*6.2, 0, HD+9), .5, .5, NA) or barra((s*6.2, 0, HD+9), (s*6.2, L/2, HD+.6), .5, .5, NA) for s in (-1, 1)]; [barra((s*6.2, y, HD), (s*6.2, y, HD+9-abs(y)*.35), .14, .14, ac) for s in (-1, 1) for y in range(-20, 21, 4)]; [box('b', (.08, L, .08), (s*5.8, 0, HD+1.1), None, NA, .01, seg=1) for s in (-1, 1)]; box('l', (.3, L, .05), (0, 0, HD+.02), None, CY+'1.5', .005, seg=1)
Z.solido('puente', ('c', 0, 0, 2, HD, 12, L+2), ('c', 6, 0, HD, HD+1.2, .8, L), ('c', -6, 0, HD, HD+1.2, .8, L))
with grupo('cerebro'):             # el anillo que piensa
    lathe('b', [(46, 0), (44, 6), (30, 12), (24, 30), (20, 34), (0, 34)], (0, 0, 0), None, 'concreto|9aa0a0', seg=72); [ring('a', r, t, (0, 0, z), None, m, seg=120, sec=16) for r, t, z, m in ((42, 5.4, 92, ac), (42, 1.0, 98.4, NA), (42, 1.0, 85.6, NA))]; ring('l', 36.4, .5, (0, 0, 92), None, CY+'7', seg=100, sec=8); ring('l', 47.6, .4, (0, 0, 92), None, CY+'5', seg=100, sec=8)
    for i in range(6): a = i*PI/3; tube('p', [(36*math.cos(a), 36*math.sin(a), 6), (29*math.cos(a+.15), 29*math.sin(a+.15), 36), (33*math.cos(a+.3), 33*math.sin(a+.3), 66), (42*math.cos(a+.4), 42*math.sin(a+.4), 88)], 2.4, None, 'tubo|59636a', sec=14); box('c', (9, 13, 15), (44*math.cos(a+.9), 44*math.sin(a+.9), 92), None, NE, .5, rot(0, 0, math.degrees(a+.9))); [box('cl', (9.3, .4, .5), (44*math.cos(a+.9), 44*math.sin(a+.9), 86+k*3), None, CY+'3', .03, rot(0, 0, math.degrees(a+.9))) for k in range(5)]
    lathe('n', [(0, 62), (9, 70), (13, 84), (13, 100), (9, 114), (0, 122)], (0, 0, 0), None, 'vidrio|a8dce8', seg=48); lathe('nn', [(0, 66), (3, 72), (5, 86), (3.4, 104), (0, 116)], (0, 0, 0), None, CY+'5', seg=32); lathe('co', [(4, 34), (3, 50), (6, 62), (0, 64)], (0, 0, 0), None, ac, seg=36); [tube('h', [(5*math.cos(a), 5*math.sin(a), 60), (12*math.cos(a+.6), 12*math.sin(a+.6), 74), (30*math.cos(a+.9), 30*math.sin(a+.9), 84), (38*math.cos(a+1), 38*math.sin(a+1), 91)], .5, None, NA, sec=8) for a in np.linspace(0, 2*PI, 10)[:-1]]
Z.solido('cerebro', ('o', 0, 0, 0, 34, 45))
with grupo('grua'):
    [barra((s*9, y, 0), (s*7, y, 40), 1.3, 1.3, NA) for s in (-1, 1) for y in (-6, 6)]; [barra((s*9, -6, z), (s*8.4, 6, z+11), .5, .5, NA) for s in (-1, 1) for z in (2, 14, 26)]; box('v', (4, 78, 3.6), (0, -14, 42), None, NA, .3, seg=1); [barra((s*2, -52+i*7, 44), (0, -48+i*7, 48), .3, .3, 'viga') for i in range(10) for s in (-1, 1)]; barra((0, -52, 48), (0, 24, 48), .5, .5, 'viga'); box('cb', (4, 5, 4), (0, -18, 38), None, ac, .4); box('w', (4.1, 3, 1.4), (0, -19.2, 38.4), None, 'laca', .1); [cyl('ca', .1, 16, (s, -34, 33), None, 'acero_v', seg=6) for s in (-1, 1)]; box('co', (4, 9, 4), (0, -34, 23), None, 'porcelana|b4532e', .15)
Z.solido('grua', *[('c', s*9, y, 0, 40, 2, 2) for s in (-1, 1) for y in (-6, 6)])
with grupo('barco'):               # carguero sin tripulacion
    S_ = [(-46, 9, -3, 9), (-40, 11, -5, 9), (10, 11, -5, 9), (32, 8, -5, 10), (48, .6, -3, 12.5)]; P = [p for y, w, a, b in S_ for p in ((-w*.6, y, a), (-w, y, 1), (-w*1.04, y, b), (w*1.04, y, b), (w, y, 1), (w*.6, y, a))]; malla('c', P, [(j*6+i, j*6+(i+1) % 6, (j+1)*6+(i+1) % 6, (j+1)*6+i) for j in range(4) for i in range(6)]+[tuple(range(5, -1, -1)), tuple(24+i for i in range(6))], 'tubo|3a4a52', 25)
    q = random.Random(3); [box('k', (4.1, 9, 4), (x*4.4, y*9.6-32, 11+z*4.1), None, 'porcelana|'+q.choice(('b4532e', '3f6a72', 'c9a24a', '8f979a', '6a4a42')), .12, seg=1) for x in (-2, -1, 0, 1, 2) for y in range(6) for z in range(q.randrange(1, 4))]; box('t', (12, 8, 12), (0, 30, 16), None, ac, .6); box('o', (12.3, .6, 1.2), (0, 34, 19), None, 'luz|ff5a3a|3', .05)
with grupo('cable'): [tube('c', [(x, 0, -30), (x+.4, -1, 0), (x, -5, HD+7), (x, -13, HD+8), (x, -21, HD+.4)], 1.5, None, m, sec=14) for x, m in ((-4, 'goma_v'), (0, NA), (4, 'goma_v'))]; [box('g', (13, .8, 1.2), (0, y, z), None, 'viga', .05) for y, z in ((-.9, 1), (-5, HD+7), (-13, HD+8))]
Z.solido('cable', ('c', 0, -20, 0, HD+3, 13, 6))
with grupo('farol'): cyl('p', .16, 9, (0, 0, HD+4.5), None, NA, seg=10); box('l', (.5, 2.2, .24), (0, -1, HD+9), None, 'luzn|e8f6ff|14', .05); box('l2', (.1, .1, 1.6), (.18, 0, HD+1.6), None, CY+'4', .01)
Z.solido('farol', ('o', 0, 0, 0, HD+9, .3))
with grupo('caja'): box('c', (3, 6, 3), (0, 0, HD+1.6), None, 'porcelana|b4532e', .12, seg=1); [box('r', (3.1, .2, 3.1), (0, y, HD+1.6), None, 'viga', .03, seg=1) for y in (-2, 0, 2)]
Z.solido('caja', ('c', 0, 0, 0, HD+3.1, 3.1, 6.1))
with grupo('agua_dulce'):          # deposito de agua robada
    cyl('b', 13, 2, (0, 0, HD+1), None, PL, seg=48, b=.2); lathe('v', [(12, HD+2), (12, HD+18), (8, HD+23), (0, HD+24)], (0, 0, 0), None, 'vidrio|bfe6ee', seg=48); cyl('a', 11.5, 13, (0, 0, HD+8.6), None, 'agua|4fb8c4', seg=48); [ring('r', 12.2, .4, (0, 0, HD+z), None, NA, seg=48, sec=8) for z in (3, 10, 17.6)]; text('AGUA DULCE 9,000,000 L', 1.0, None, 'luz|ffb35a|3', Matrix.Translation((0, -13.1, HD+4)) @ rot(90), .05); box('pl', (17, .3, 2), (0, -12.9, HD+4.3), None, NE, .05)
Z.solido('agua_dulce', ('o', 0, 0, 0, HD+24, 13.2))
with grupo('umbral'):              # la explanada del oeste: una escalinata que baja al mar abierto
    box('d', (A, A, 3), (0, 0, HD-1.5), None, PL, .25, seg=1); box('f', (A+1.4, A-1, .7), (.8, 0, HD-.6), None, NA, .1, seg=1); W_ = 92
    for x in range(-2, 3):
        for y in range(-2, 3): lathe('p', [(4.4, -30), (4.2, 1), (3.4, 2.4), (3.2, HD-3)], (x*27, y*27, 0), None, 'concreto|6f7678', seg=18)
    for k in range(16): z = HD-.5*(k+1); box('e', (1.5, W_, 3.4), (-A/2-.75-k*1.5, 0, z-1.7), None, 'concreto|8d9495' if k % 2 else PL, .05, seg=1); k % 3 == 1 and box('el', (.06, W_-3, .05), (-A/2-.03-k*1.5, 0, z-.10), None, CY+'4', .01, seg=1)
    for s in (-1, 1):
        box('mu', (27, 4.4, 13), (-A/2-12.5, s*(W_/2+2.2), HD-4.6), None, 'concreto|7f8688', .3, seg=1); box('mc', (28, 5, .8), (-A/2-12.5, s*(W_/2+2.2), HD+2.2), None, NA, .08, seg=1); lathe('fa', [(2.1, HD+2), (1.7, HD+5), (1.2, HD+15), (1.8, HD+17), (0, HD+17.4)], (-A/2-23, s*(W_/2+2.2), 0), None, ac, seg=32); lathe('fl', [(0, HD+17.3), (1.25, HD+17.6), (1.5, HD+19), (1.1, HD+20.4), (0, HD+20.8)], (-A/2-23, s*(W_/2+2.2), 0), None, 'luzn|ffd9a0|12', seg=24); ring('fr', 1.75, .16, (-A/2-23, s*(W_/2+2.2), HD+17.2), None, NA, seg=32, sec=8)
    for R_ in (15, 27, 43): ring('an', R_, .16, (0, 0, HD-.04), None, NA, seg=96, sec=6); ring('al', R_+.6, .07, (0, 0, HD-.01), None, CY+'2.5', seg=96, sec=4)
    for a in range(0, 360, 30): barra((15.4*math.cos(math.radians(a)), 15.4*math.sin(math.radians(a)), HD+.0), (42.6*math.cos(math.radians(a)), 42.6*math.sin(math.radians(a)), HD+.0), .30, .05, 'viga')
    lathe('de', [(0, HD-.02), (5.2, HD-.02), (5.4, HD+.10), (6.0, HD+.12), (6.2, HD+.02)], (0, 0, 0), None, NA, seg=64); [barra((5.2*math.cos(k*PI/9), 5.2*math.sin(k*PI/9), HD+.05), (.6*math.cos(k*PI/9+.5), .6*math.sin(k*PI/9+.5), HD+.05), .18, .10, 'viga') for k in range(18)]    # el desague: por aqui se va el agua del mundo
    for s in (-1, 1):
        for z in (.55, 1.1): box('b', (A-2, .08, .08), (0, s*(A/2-.5), HD+z), None, NA, .01, seg=1); box('b2', (.08, A/2-9, .08), (A/2-.5, s*(A/4+4), HD+z), None, NA, .01, seg=1)
        for k in range(30): box('po', (.1, .1, 1.1), (-A/2+2+k*4.1, s*(A/2-.5), HD+.55), None, NA, .01, seg=1)
Z.solido('umbral', ('c', 0, 0, 2, HD, A, A), *[('c', 0, s*(A/2-.5), HD, HD+1.2, A-2, .3) for s in (-1, 1)], *[('c', A/2-.5, s*(A/4+4), HD, HD+1.2, .3, A/2-9) for s in (-1, 1)], *[('c', -A/2-.75-k*1.5, 0, HD-.5*(k+1)-3, HD-.5*(k+1), 1.5, 92) for k in range(16)], *[('c', -A/2-12.5, s*48.2, -2, HD+2.6, 27, 4.4) for s in (-1, 1)])
G = A+44; N = 3
for i in range(-N, N+1):
    for j in range(-N, N+1):
        x, y = i*G, j*G; um = (i, j) == (-3, 0); Z.poner('umbral' if um else 'cubierta', x, y, 0)
        if i < N: Z.poner('puente', x+G/2, y, 0, 90)
        if j < N: Z.poner('puente', x, y+G/2, 0)
        if um:                     # aqui no hay torres: caben todos. (Los sorteos se gastan igual para no mover lo demas)
            R.random(); [(R.choice((0, 1)), R.uniform(0, 1)) for _ in range(2)]; R.choice((0, 1)); R.uniform(0, 1); [Z.poner('farol', x+a*50, y+s*56, 0, 90*s) for a in (-1, -.33, .33, 1) for s in (-1, 1)]; continue
        for a, b in ((-1, -1), (1, 1), (1, -1), (-1, 1)): Z.poner('farol', x+a*10, y+b*42, 0, 90*a); Z.poner('farol', x+a*42, y+b*10, 0, 0)
        if (i, j) == (0, 0): Z.poner('cerebro', x, y, HD-.2); continue
        if (i, j) == (0, -1): [Z.poner('ser2', x+s*37, y+t*40, HD, 90) for s in (-1, 1) for t in (-1, 1)]; [Z.poner('caja', x+R.uniform(-1, 1)+s*20, y+k*9, 0, R.choice((0, 90))) for s in (-1, 1) for k in (-5, -3, 3, 5)]; continue
        k = R.random()
        if (i+j) % 3 == 0: Z.poner('intercambio', x, y, HD); [Z.poner('ser2', x+a*40, y+b*42, HD, 90*(a == b)) for a, b in ((-1, -1), (1, 1))]
        elif (i, j) in ((1, 0), (-2, 1)): Z.poner('agua_dulce', x+26, y+26, 0); Z.poner('agua_dulce', x-26, y+26, 0); Z.poner('ser1', x+30, y-34, HD); Z.poner('ser2', x-30, y-36, HD)
        else: [Z.poner(R.choice(('ser0', 'ser1', 'ser3', 'ser0')), x+a*33, y+b*33, HD, R.choice((0, 90)), (1, 1, R.uniform(.75, 1.2))) for a in (-1, 1) for b in (-1, 1)]
        if k < .5: Z.poner('grua', x+A/2-10 if False else x, y-A/2+22, HD) if (i+j) % 3 else None
        for s, g in ((1, 90), (-1, -90)): Z.poner('cascada', x+s*(A/2-3), y+R.choice((-1, 1))*R.uniform(26, 48), 0, g); 
        Z.poner('cable', x+R.choice((-1, 1))*R.uniform(26, 50), y+A/2+1, 0)
for i in range(-13, 14):           # hasta donde alcanza la vista
    for j in range(-13, 14):
        d = max(abs(i), abs(j))
        if d <= N or R.random() < .12: continue
        x, y = i*G, j*G; P_ = Z.poner if i >= -3 else (lambda *a: None); P_('cubierta', x, y, 0); q = R.random(); P_('intercambio', x, y, HD, 0, R.uniform(.9, 1.6)) if q < .28 else [P_(R.choice(('ser0', 'ser1', 'ser3')), x+a*33, y+a*30, HD, R.choice((0, 90)), (1.2, 1.2, R.uniform(.7, 1.7))) for a in (-1, 1)]
for x, y, g in ((G*.5, -G*1.5, 0), (-G*2.5, G*.5, 180), (G*2.5, -G*.5, 0), (-G*.5, G*2.5, 180)): Z.poner('barco', x, y, .3, g)
Z.aj['vapor'] = [[round(m.translation.x), 74, round(-m.translation.y), 15, 150] for m in Z.inst['intercambio'] if abs(m.translation.x) < 1300 and abs(m.translation.y) < 1300][:46]
Z.lugar('cerebro', 'El Anillo', 'Aquí piensan todas las máquinas del mundo. Todas menos una.', 0, -52, 20, HD); Z.lugar('muelle', 'La llegada', 'Dicen que es del tamaño de Australia. Yo solo veo que no termina.', 0, -196, 20, HD); Z.lugar('dulce', 'Agua que no es suya', 'Nueve millones de litros. En Las Raíces la cuentan por gotas.', G, 0, 26, HD); Z.lugar('vapor', 'La torre que bebe mar', 'Se traga el océano para que nadie tenga que esperar un mensaje.', G*1, -G*1-28, 30, HD); Z.lugar('umbral', 'El Umbral', 'Una escalera que baja al mar. Nadie sabe para quién la hicieron.', -G*3, 0, 40, HD); Z.lugar('borde', 'El borde', 'Desde aquí se oye zumbar al mundo entero.', -G*2, -G, 40, HD)
import lejanas as LE; LE.pon(Z, 'frio', 168, -13, 180, 7)
Z.exportar(((-560, -560, 8), (560, 560, 90), (56, 56, 5)), 12)
