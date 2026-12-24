"""EL PASO BLANCO: la montana que esconde la Megaprision. Aqui el humano ve el cielo por primera vez en 200 anos."""
from kit import *
Z = Zona('nieve', 900, 448, 41, agua=-60, hora=4.9, nacer=[0, -250, 0], sondaSuelo=True, limite=420, verLejos=520, suelo=dict(base='tierra', camino='nieve', cultivo='tierra', roca='roca', orilla='nieve', cima='nieve', nieve=-200, faldas=.56, pend=.6, tinteR='a4c4f2'), cielo='claro', clima='nieve', niebla=[.0007, .010], nube=.12, brillo=1.1)
R, ru = Z.R, Z.ru; VIA = curva([(0, -258), (6, -200), (-30, -140), (20, -80), (62, -20), (30, 50), (-24, 110), (-10, 190), (0, 270), (0, 400)], 10)
def f(X, Y):
    d, q = camino(X, Y, VIA); n = ru.fbm(X/70, Y/70, 5); piso = 62-q*46+2.2*ru.fbm(X/24, Y/24, 3); alto = 58+90*monte(ru, X/420+2, Y/420+5)+18*n; k = suave(9, 78, d+10*n); H = piso*(1-k)+(piso+alto)*k
    v = suave(150, 420, Y); H = H-v*30*k; r = np.hypot(X, Y+250); H = np.where(r < 60, H*suave(16, 44, r)+62*(1-suave(16, 44, r)), H); lej = suave(480, 1500, np.hypot(X, Y))*(monte(ru, X/900+1, Y/900+4)-.25)*620*suave(3200, 200, Y+np.abs(X)*.4); return H+np.maximum(lej, -30)
def m(X, Y, H): d, q = camino(X, Y, VIA); return suave(2.4, .8, d+.8*ru(X/4, Y/4)), 0, 0
Z.terreno(f, m, 6400)
with grupo('boca'):      # la tapa del pozo, vista desde arriba: nadie sospecharia
    lathe('aro', [(14, -3), (14, .5), (12.6, 1.5), (11.2, 1.5), (11, .3), (11, -1)], (0, 0, 0), None, 'concreto|8d979d', seg=72); lathe('t', [(11, .2), (6, 1.3), (3.2, 1.6), (3.2, 1.2), (0, 1.2)], (0, 0, 0), None, 'concreto|a7b0b5', seg=60); [barra((3.2*math.cos(a), 3.2*math.sin(a), 1.7), (11*math.cos(a), 11*math.sin(a), .5), .5, .4, 'viga|2a3036') for a in np.arange(0, 6.2, PI/6)]; ring('l', 3.1, .06, (0, 0, 1.66), None, 'luz|d6e8ff|4', seg=48)
    for k in range(4): a = k*PI/2+.4; box('v', (1.6, 1.2, 2.4), (12.6*math.cos(a), 12.6*math.sin(a), 2.0), None, 'acero_v', .12, rot(0, 0, math.degrees(a))); box('lz', (.08, .5, .1), (13.45*math.cos(a), 13.45*math.sin(a), 2.6), None, 'luz|ff2a18|5', .01, rot(0, 0, math.degrees(a)))
Z.solido('boca', ('o', 0, 0, -4, 1.25, 11.6), *[('c', 12.6*math.cos(k*PI/2+.4), 12.6*math.sin(k*PI/2+.4), 0, 3.4, 1.6, 1.6) for k in range(4)])
for i in range(4):
    roca(f'risco{i}', 1, 'roca|8b8f94', 200+i, .8, 12); Z.solido(f'risco{i}', ('o', 0, 0, -1, .6, .8))
for i in range(3): arbol(f'pino{i}', 70+i, (6, 9, 12)[i], (1.6, 2.2, 2.8)[i], 'hoja|3d5648', .42, 11, 24, forma='cono')
for i in range(3): Z.solido(f'pino{i}', ('o', 0, 0, -1, 4, .32))
with grupo('cueva'):     # abrigo de piedra con la primera fogata
    q = random.Random(4)
    for i in range(15):
        a = math.radians(200-i*220/14); r = 5.4; h = 3.4+q.uniform(-.4, .7); lathe('p', [(1.35, -1), (1.45, h*.35), (1.1, h*.8), (.45, h*1.05), (0, h*1.1)], (0, 0, 0), None, 'roca|7d8085', seg=9, M=Matrix.Translation((r*math.cos(a), r*math.sin(a), 0)) @ rot(q.uniform(-6, 6), q.uniform(-10, 4), q.uniform(0, 90)))
    lathe('techo', [(6.6, 3.0), (6.0, 3.8), (3.4, 4.7), (0, 5.0), (0, 4.4), (3.2, 4.1), (6.0, 3.0)], (0, .9, 0), None, 'roca|7d8085', seg=13)
Z.solido('cueva', *[('o', 5.4*math.cos(math.radians(200-i*220/14)), 5.4*math.sin(math.radians(200-i*220/14)), -1, 4, 1.25) for i in range(15)])
with grupo('fogata'):
    [roca_ for roca_ in ()]; [lathe('pi', [(0, -.05), (.17, 0), (.15, .12), (0, .19)], (.62*math.cos(a), .62*math.sin(a), 0), None, 'piedra', seg=8) for a in np.arange(0, 6.2, PI/5)]; [barra((.42*math.cos(a), .42*math.sin(a), .04), (-.06*math.cos(a), -.06*math.sin(a), .42), .08, .08, 'corteza|3a2a20') for a in np.arange(0, 6.2, PI/3)]; lathe('b', [(0, .02), (.34, .03), (.2, .1), (0, .12)], (0, 0, 0), None, 'luz|ff7a24|7', seg=16)
Z.solido('fogata', ('o', 0, 0, -.5, .5, .55))
with grupo('tronco_b'): tronco(R, [(-1.1, 0, .22), (0, .04, .25), (1.1, 0, .22)], .24, .2, 'corteza', 11)
Z.solido('tronco_b', ('c', 0, 0, 0, .46, 2.2, .45))
with grupo('mojon'): [lathe('p', [(0, 0), (.5-.07*i, .03), (.48-.07*i, .26), (0, .3)], (.04*(-1)**i, 0, .28*i-.05), None, 'piedra', seg=9) for i in range(5)]; tube('c', [(0, 0, 1.35), (.3, .1, 1.2), (.62, .2, .8)], .04, None, 'tela|c8412d')
Z.solido('mojon', ('o', 0, 0, -.5, 1.4, .5))
Z.poner('boca', 0, -258, 62); CU = (-22, 118); Z.poner('cueva', CU[0]-13, CU[1]+4, g=-100, hundir=.15); Z.poner('fogata', CU[0]-10.4, CU[1]+3.6); Z.poner('tronco_b', CU[0]-11.6, CU[1]+5.8, g=30); Z.poner('tronco_b', CU[0]-11.9, CU[1]+1.4, g=140)
dist = lambda x, y: float(camino(np.array(x), np.array(y), VIA)[0]); lib = lambda x, y: math.hypot(x-CU[0]+12, y-CU[1]-3) > 12 and math.hypot(x, y+258) > 20
Z.regar([f'risco{i}' for i in range(4)], 420, (-400, -330, 400, 400), lambda x, y: lib(x, y) and dist(x, y) > 6, (.5, 5.5), 0, 14, .4); Z.regar([f'pino{i}' for i in range(3)], 620, (-380, -240, 380, 410), lambda x, y: lib(x, y) and dist(x, y) > 5.5 and Z.pend(x, y) < .75, (.7, 1.25), 3, 3, .15)
for t in (.16, .34, .52, .8): i = int(t*(len(VIA)-1)); Z.poner('mojon', VIA[i][0]+3.6, VIA[i][1], g=R.uniform(0, 360))
Z.lugar('boca', 'La tapa del pozo', 'Cuatrocientas ochenta celdas bajo la nieve. Desde aquí parece una fuente.', 0, -240, 9); Z.lugar('mirador', 'El primer cielo', 'Doscientos años después, sigue en su lugar.', VIA[int(.34*len(VIA))][0], VIA[int(.34*len(VIA))][1], 10); Z.lugar('fogata', 'La primera noche', 'Un fuego, dos fugitivos y nadie contando.', CU[0]-10, CU[1]+3, 7); Z.lugar('valle', 'El valle de abajo', 'Allá empiezan los cañones. Y los cuentos.', 0, 385, 12)
Z.exportar(((-160, -280, 1.2), (160, 400, 40), (18, 34, 4)), 18)
