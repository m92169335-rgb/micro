"""LAS TRES NACIONES: Asoma (adobe y sol), Kerenn (terrazas del Rift que siembran lluvia) y Mbolu (la ciudad tejida en la selva)."""
from kit import *
Z = Zona('africa', 1536, 768, 81, agua=0, hora=8.6, nacer=[-60, -470, 0], sondaSuelo=True, limite=690, aguaColor=['1d3a34', '6f9a80'], olas=.5, suelo=dict(base='pasto', manchas='tierra', camino='tierra', cultivo='tierra', roca='roca', orilla='tierra', pend=.34, escR=2.6, tinte='ead9a0', tinteM='f0b080', tinteC='ffc090', tinteR='d8a07c'), pasto=dict(alto=.75, color='9a8a42', punta='e0c878', lleno=.92, n=64000), cielo='polvo', clima='polvo', niebla=[.00045, .006], nube=.3, brillo=1.08)
R, ru = Z.R, Z.ru; SA, RI, SE = (-250, -230), (400, 40), (-190, 390)      # centros de las tres naciones
RIO = curva([(620, 420), (420, 330), (250, 250), (130, 130), (40, 20), (-20, -110), (60, -260), (40, -420), (-60, -620), (-100, -800)], 10)
CAM = [curva([(-60, -470), (-140, -420), (-225, -372), (-250, -330), (-250, -290)]), curva([(-215, -205), (-120, -120), (-50, -44), (40, -30), (160, -10), (262, 20)]), curva([(-50, -44), (-110, 80), (-150, 200), (-180, 320)])]
def f(X, Y):
    H = 7+4.2*ru.fbm(X/210, Y/210, 5)+.5*ru.fbm(X/24, Y/24, 3); w = X+34*ru.fbm(X/120, Y/120, 5); s = suave(262, 520, w); n = 9; q = s*n; k = np.floor(q)+suave(.62, 1.0, q-np.floor(q)); esc = np.where((np.abs(Y-RI[1]) < 210), k/n, s+.02*ru.fbm(X/18, Y/18, 4)*(s > .02)*(s < .98)); H = H+esc*104+suave(520, 1500, w)*(monte(ru, X/900, Y/900)-.25)*430
    H = H+suave(200, 420, Y+40*ru(X/90, Y/90))*suave(330, 120, X)*(6+7*ru.fbm(X/70, Y/70, 4)); d, t = camino(X, Y, RIO); H = np.where(d < 60, H*(1-suave(46, 14, d))+np.minimum(H, 1.6)*suave(46, 14, d), H); H = H-suave(17, 7, d+4*ru(X/20, Y/20))*(4.2)
    for (x, y), r, h in ((SA, 74, 10), (SE, 60, 17), ((-60, -470), 20, 8)): g = suave(r*1.5, r, np.hypot(X-x, Y-y)); H = H*(1-g)+(h+.12*ru.fbm(X/9, Y/9, 2))*g
    vado = suave(34, 21, np.hypot(X-2, (Y+38)*1.5)); H = H*(1-vado)+np.maximum(H, 1.0)*vado; o = suave(900, 2600, np.hypot(X, Y))*np.maximum(-X, 0)/2600; H = H+o*260*np.maximum(ru.fbm(X/600, Y/600, 4), 0); return H
def m(X, Y, H):
    d = np.min([camino(X, Y, c)[0] for c in CAM], 0); r = np.hypot(X-SA[0], Y-SA[1]); a = np.maximum(suave(3.4, 1.8, d+.8*ru(X/4, Y/4)), suave(78, 70, r)); te = suave(262, 300, X+34*ru.fbm(X/120, Y/120, 5))*suave(520, 480, X)*(np.abs(Y-RI[1]) < 190); return a, te*.55*(ru(X/14, Y/14) > .05), suave(4, 1, H)
Z.terreno(f, m, 7600)
# ---------- ASOMA: torres de adobe que respiran, plan fractal, espejos de sol
def asoma():
    for i, (r, H) in enumerate(((4.6, 7), (6.4, 13), (8.4, 24), (3.4, 5))):
        c = ('adobe|c98a58', 'adobe|b9744a', 'adobe|d09a66', 'adobe|c07c50')[i]
        with grupo(f'asoma{i}'):
            P = [(r*1.05, -1), (r, .4), (r*.96, H*.4), (r*.80, H*.85), (r*.84, H*.93), (r*.80, H), (r*.70, H), (r*.68, H-.8), (0, H-.7)]; lathe('t', P, (0, 0, 0), None, c, seg=40); g = lambda z: float(np.interp(z, [.4, H*.4, H*.85], [r, r*.96, r*.8]))
            for z in np.arange(3, H-1.4, 2.4): [barra((g(z)*.9*math.cos(a), g(z)*.9*math.sin(a), z), ((g(z)+.75)*math.cos(a), (g(z)+.75)*math.sin(a), z+.05), .16, .16, 'madera') for a in np.linspace(0, 2*PI, int(r*2.6))[:-1]+z]
            for k in range(8): a = k*PI/4+.4; lathe('nervio', [(0, 0), (.6, 0), (.42, H*.7), (.2, H*1.10), (0, H*1.14)], ((g(1)-.05)*math.cos(a)*.96, (g(1)-.05)*math.sin(a)*.96, 0), None, c, seg=10)
            for z0 in np.arange(2.2, H-2, 3.4): [(cyl('v', .42, .16, (0, 0, 0), None, 'luz|ffb868|1.2', M=(W := Matrix.Translation(((g(z0))*math.cos(a), (g(z0))*math.sin(a), z0)) @ rot(0, 90, math.degrees(a))), seg=12), ring('m', .5, .12, (0, 0, .06), None, 'adobe|f0dcb8', seg=14, sec=6, M=W)) for a in np.linspace(.8, 2*PI+.8, 6)[:-1]]
            box('p', (1.5, .7, 2.7), (0, -r*.98, 1.3), None, c, .3); box('pp', (1.0, .12, 2.1), (0, -r*.98-.36, 1.05), None, 'madera|3f5f72', .03); [box('ta', (.12, .04, .12), (x, -r*.98-.43, z), None, 'bronce', .01) for x in (-.3, 0, .3) for z in (.5, 1.0, 1.5)]
            for k in range(26): a = k/26*2*PI; [malla('tri', [((g(H*.55+s*.0)+.02)*math.cos(a+u*.115), (g(H*.55)+.02)*math.sin(a+u*.115), H*.55+v*.9) for u, v in ((-.9, 0), (.9, 0), (0, 1))], [(0, 1, 2)], 'adobe|f0dcb8' if k % 2 else 'adobe|5a3324') for s in (0,)]
            if i in (1, 2): ring('col', r*.95, .22, (0, 0, H+1.6), None, 'bronce', seg=40); [barra((r*.72*math.cos(a), r*.72*math.sin(a), H-.4), (r*.95*math.cos(a), r*.95*math.sin(a), H+1.6), .16, .16, 'bronce') for a in np.linspace(0, 2*PI, 9)[:-1]]; lathe('tela', [(r*.94, H+1.65), (r*.5, H+2.5), (r*.12, H+3.8), (0, H+3.9)], (0, 0, 0), None, ('tela|e0a83e', 'tela|3f6f8a')[i-1], seg=24)
        Z.solido(f'asoma{i}', ('o', 0, 0, -1, H, r*1.06), ('c', 0, -r*.98, 0, 2.7, 1.6, 1))
    with grupo('girasol'):         # flor solar: sigue al sol, da sombra y junta rocio
        tube('t', [(0, 0, -1), (.2, 0, 5), (-.1, 0, 10), (.6, -.4, 14)], .34, None, 'bronce', sec=12); W = Matrix.Translation((.6, -.4, 14)) @ rot(38, 8); [malla('p', [W @ Vector(p) for p in ((.8*math.cos(a), .8*math.sin(a), 0), (3.4*math.cos(a-.17), 3.4*math.sin(a-.17), .9), (6.4*math.cos(a), 6.4*math.sin(a), 2.3), (3.4*math.cos(a+.17), 3.4*math.sin(a+.17), .9))], [(0, 1, 2, 3)], 'laca|1c2c4a' if k % 2 else 'bronce|e0b060') for k, a in enumerate(np.linspace(0, 2*PI, 21)[:-1])]; lathe('c', [(0, .5), (.9, .3), (1.1, 0), (0, -.4)], (0, 0, 0), None, 'luz|ffd27a|1.5', seg=20, M=W); lathe('b', [(1.4, -.5), (1.2, .5), (.5, 1), (0, 1)], (0, 0, 0), None, 'adobe|b9744a', seg=20)
    Z.solido('girasol', ('o', 0, 0, -1, 14, .6))
    with grupo('muralla'):
        P = [(-1.2, -1), (1.2, -1), (.9, 4), (.55, 5), (-.55, 5), (-.9, 4)]; placa('m', P, -5.1, 10.2, 'adobe|c07c50', rot(90, 0, 90), .1); [lathe('n', [(1.0, -1), (.9, 4), (.4, 6.6), (0, 6.9)], (x, 0, 0), None, 'adobe|c98a58', seg=12) for x in (-4.6, 0, 4.6)]; [barra((x, -1.6, z), (x, 1.6, z), .14, .14, 'madera') for x in (-2.3, 2.3) for z in (2, 3.6)]
    Z.solido('muralla', ('c', 0, 0, -1, 5, 10.2, 2))
    with grupo('biblioteca'):      # 26 mil anos de memoria escrita en un caracol
        N, M = 26, 70; P = []
        for j in range(M):
            t = j/(M-1); a = t*2*PI*2.1; r = 17*(1-t)+3; h = 5+24*t
            for i in range(4): rr = r+(1.6 if i in (0, 1) else -1.6)*(1-t*.5); z = (0, 1, 1, 0)[i]*h-1; P.append((rr*math.cos(a), rr*math.sin(a), z))
        malla('c', P, [(j*4+i, j*4+(i+1) % 4, (j+1)*4+(i+1) % 4, (j+1)*4+i) for j in range(M-1) for i in range(4)]+[(3, 2, 1, 0), tuple((M-1)*4+i for i in range(4))], 'adobe|d09a66', 40)
        for j in range(2, 60, 3): t = j/(M-1); a = t*2*PI*2.1; r = 17*(1-t)+3+1.6*(1-t*.5); [cyl('v', .5, .14, (0, 0, 0), None, 'luz|ffcf8a|1.6', M=Matrix.Translation((r*math.cos(a), r*math.sin(a), z)) @ rot(0, 90, math.degrees(a)), seg=12) for z in np.arange(2.4, 3.5+24*t, 3.4)]; barra(((r-.4)*math.cos(a), (r-.4)*math.sin(a), 0), ((r-.3)*math.cos(a), (r-.3)*math.sin(a), 7+24*t), .5, .5, 'adobe|c07c50', .1)
        lathe('d', [(4.4, 27), (4.6, 29), (3.6, 33), (1.2, 36), (0, 37)], (0, 0, 0), None, 'bronce|e0b060', seg=32)
    Z.solido('biblioteca', ('o', 0, 0, 0, 30, 21))
    with grupo('mercado_a'): [cyl('p', .09, 3.4, (x, y, 1.7), None, 'madera', seg=7) for x in (-3, 3) for y in (-3, 3)]; malla('t', [(-3.6, -3.6, 3.2), (3.6, -3.6, 3.5), (3.6, 3.6, 3.1), (-3.6, 3.6, 3.6), (0, 0, 2.7)], [(0, 1, 4), (1, 2, 4), (2, 3, 4), (3, 0, 4)], 'tela|e0a83e', 60); q = random.Random(4); [lathe('c', [(0, 0), (.42, 0), (.55, .3), (.5, .4), (0, .34)], (q.uniform(-2.6, 2.6), q.uniform(-2.6, 2.6), 0), None, 'tela|'+q.choice(('b8743a', '8a4a32', 'd8b070')), seg=14) for _ in range(9)]; [lathe('g', [(0, .3), (.36, .36), (0, .66)], (q.uniform(-2.6, 2.6), q.uniform(-2.6, 2.6), 0), None, 'adobe|'+q.choice(('d8432e', 'e8b43a', '7f9a4a', '6a3a5a')), seg=12) for _ in range(9)]
    Z.solido('mercado_a', ('c', 0, 0, 0, .4, 5, 5))
# ---------- KERENN: piedra, terrazas y velas que ordenan la niebla
def kerenn():
    for i, (w, d, h) in enumerate(((8, 7, 5), (12, 8, 9), (7, 7, 13))):
        with grupo(f'kerenn{i}'):
            q = random.Random(i+9); z = -3
            for k in range(int((h+3)/.8)): a = q.uniform(-.06, .06); box('hi', (w+a-z*.05, d+a-z*.05, .78), (0, 0, z+.4), None, 'piedra|a89a88' if k % 3 else 'piedra|8a6a5a', .08, seg=1); z += .8
            box('co', (w+1.2, d+1.2, .4), (0, 0, z+.1), None, 'piedra|c8b8a0', .08, seg=1); n = 5; [malla('arc', [(x+math.cos(b)*.62, -d/2-.12, zz+.9+math.sin(b)*.62) for b in np.linspace(0, PI, 9)]+[(x-.62, -d/2-.12, zz), (x+.62, -d/2-.12, zz)], [tuple(range(11))], 'luz|ffc080|1.1') for x in np.linspace(-w*.32, w*.32, 3) for zz in np.arange(.4, h-2.2, 3.4)]
            lathe('cup', [(w*.36, z), (w*.38, z+.5), (w*.3, z+2.2), (w*.1, z+3.4), (0, z+3.6)], (0, 0, 0), None, ('tubo|3f8a8a', 'tubo|c0563a', 'tubo|4a5a9a')[i], seg=28); lathe('pin', [(.16, z+3.5), (.08, z+5.4), (0, z+5.6)], (0, 0, 0), None, 'bronce', seg=8); [hojas(q, [((s*w*.45, -d/2-.6, .4), .6)], .24, 'hoja|7f9a4a', 26) for s in (-1, 1)]
        Z.solido(f'kerenn{i}', ('c', 0, 0, -3, h, w+.3, d+.3))
    with grupo('vela'):            # siembra lluvia: peina la niebla y la vuelve agua
        lathe('p', [(1.2, -3), (.9, 1), (.34, 3), (.22, 24), (0, 24)], (0, 0, 0), None, 'piedra|c8b8a0', seg=16)
        for s in (-1, 1): N = 8; P = [(s*(.3+u*7.6*math.sin((v*.86+.10)*PI)**.7), 1.3*math.sin(u*2.2)*s, 5+v*18.5) for v in np.linspace(0, 1, N+1) for u in np.linspace(0, 1, 6)]; malla('v', P, [(j*6+i, j*6+i+1, (j+1)*6+i+1, (j+1)*6+i) for j in range(N) for i in range(5)], 'tela|d8ece8', 60); tube('b', [P[j*6+5] for j in range(N+1)], .13, None, 'bronce', sec=8)
        lathe('pl', [(0, .8), (2.6, .9), (3, 1.6), (2.8, 1.6), (2.4, 1.1), (0, 1.1)], (0, 0, 0), None, 'piedra|a89a88', seg=28); cyl('a', 2.6, .1, (0, 0, 1.35), None, 'agua|4fa8a8', seg=24)
    Z.solido('vela', ('o', 0, 0, -3, 24, 1.3), ('o', 0, 0, -3, 1.6, 3))
    with grupo('aljibe'): lathe('b', [(9, -5), (9, 1.0), (8.2, 1.1), (8.0, .2), (0, .1)], (0, 0, 0), None, 'piedra|a89a88', seg=48); cyl('a', 8.1, .1, (0, 0, .6), None, 'agua|3f9a98', seg=44); [lathe('e', [(.5, 0), (.4, 1.4), (.5, 1.6), (0, 1.9)], (8.6*math.cos(a), 8.6*math.sin(a), 1), None, 'piedra|c8b8a0', seg=10) for a in np.linspace(0, 2*PI, 9)[:-1]]
    Z.solido('aljibe', ('o', 0, 0, -5, 1.1, 9.1))
    with grupo('caida'): N = 5; P = []; [P.extend([(x, y, z) for x in np.linspace(-1.3, 1.3, N)]) for y, z in ((1.4, .7), (0, .66), (-.8, .3), (-1.4, -2), (-2.6, -12.5))]; malla('a', P, [(j*N+i, j*N+i+1, (j+1)*N+i+1, (j+1)*N+i) for j in range(4) for i in range(N-1)], 'agua|9fdcd8', 60)
    with grupo('escalera'): [box('e', (4.4, 1.02, .5), (0, -9+i*.95, -.2+i*.628-.25), None, 'piedra|b8a890', .05, seg=1) for i in range(20)]; [box('m', (.6, 19, .8), (s*2.4, 0, 0), None, 'piedra|8a6a5a', .1, Matrix.Rotation(math.atan2(.628, .95), 4, 'X'), seg=1) for s in ()]
    Z.solido('escalera', ('r', 0, 0, -.4, 11.9, 4.4, 19))
# ---------- MBOLU: ciudad tejida entre arboles gigantes
def mbolu():
    for i in range(2):
        with grupo(f'gigante{i}'):
            q = random.Random(40+i); H = 34+8*i; tronco(q, [(0, 0, -2), (.4, .3, 8), (-.5, .4, 18), (.2, -.2, H)], 2.6, 1.3, 'corteza|7a6048', 16)
            for k in range(7): a = k*PI*2/7; tronco(q, [(1.6*math.cos(a), 1.6*math.sin(a), 6), (3.4*math.cos(a), 3.4*math.sin(a), 2), (6.6*math.cos(a+.2), 6.6*math.sin(a+.2), -.8)], 1.0, .35, 'corteza|7a6048', 9)
            cs = []
            for k in range(11): a = k*2.4; z = H*(.66+.034*k); L = 12-k*.45; e = Vector((L*math.cos(a), L*math.sin(a), z+6)); tronco(q, [(0, 0, z), e*.5+Vector((0, 0, z*.5+1)), e], .75, .22, 'corteza|7a6048', 8); cs += [(tuple(e), 4.4), (tuple(e*.72+Vector((0, 0, z*.28+2.4))), 3.6), (tuple(e+Vector((math.cos(a+1)*3, math.sin(a+1)*3, -1))), 3.4)]
            hojas(q, cs, 1.25, ('hoja|4a7a3a', 'hoja|5f8a3c')[i], 62); [tube('liana', [(r*math.cos(a), r*math.sin(a), H*.8), (r*math.cos(a)*1.05, r*math.sin(a), H*.5), (r*math.cos(a)*.98, r*math.sin(a), H*.22)], .09, None, 'hoja|5a7a3a', sec=5) for a, r in ((.5, 6), (1.9, 8), (3.3, 7), (4.8, 9))]
        Z.solido(f'gigante{i}', ('o', 0, 0, -2, H, 2.7))
        with grupo(f'gigante{i}~'): tronco(R, [(0, 0, -2), (-.2, .2, 14), (.2, -.2, H*1.05)], 2.6, 1.1, 'corteza|7a6048', 7); hojas(random.Random(i), cs, 2.9, ('hoja|4a7a3a', 'hoja|5f8a3c')[i], 13)
    with grupo('nido'):            # casa tejida alrededor del tronco
        q = random.Random(5); P = [(2.9, 11), (5.6, 11.6), (6.6, 13.6), (6.0, 16), (3.6, 18.4), (2.6, 19)]; lathe('c', P, (0, 0, 0), None, 'tela|c8a468', seg=36); f_ = lambda z: float(np.interp(z, [p[1] for p in P], [p[0] for p in P]))
        for k in range(34):
            a = k/34*2*PI
            for s in (-1, 1): tube('t', [((f_(z)+.07)*math.cos(a+s*(z-11)*.12), (f_(z)+.07)*math.sin(a+s*(z-11)*.12), z) for z in (11.1, 12.4, 13.6, 14.8, 16, 17.3, 18.6)], .085, None, 'madera|a87a48' if s > 0 else 'madera|6a4a30', sec=5)
        for a in np.linspace(0, 2*PI, 8)[:-1]: W = Matrix.Translation((6.5*math.cos(a), 6.5*math.sin(a), 14)) @ rot(0, 86, math.degrees(a)); lathe('v', [(.95, -.2), (1.1, .15), (.9, .3), (.82, .1), (0, .1)], (0, 0, 0), None, 'madera|6a4a30', seg=20, M=W); cyl('l', .8, .08, (0, 0, .12), None, 'luz|ffc27a|2', seg=16, M=W)
        lathe('pl', [(2.8, 10), (8.6, 10.2), (8.7, 10.5), (2.8, 10.6)], (0, 0, 0), None, 'madera', seg=40); [tube('r', [(2.6*math.cos(a), 2.6*math.sin(a), 6), (5*math.cos(a), 5*math.sin(a), 8.4), (8.2*math.cos(a), 8.2*math.sin(a), 10.2)], .2, None, 'madera|6a4a30', sec=7) for a in np.linspace(0, 2*PI, 11)[:-1]]; ring('b', 8.4, .07, (0, 0, 11.5), None, 'madera', seg=40, sec=6)
    Z.solido('nido', ('o', 0, 0, 10, 10.6, 8.6), ('o', 0, 0, 10.6, 19, 6.7))
    with grupo('rampa'):           # sube en espiral al nivel de los nidos
        n = 30; [box('t', (3.0, 1.5, .16), (10.4*math.cos(i*2*PI/n), 10.4*math.sin(i*2*PI/n), i*10.55/n+.3), None, 'madera', .03, rot(0, 0, math.degrees(i*2*PI/n)), seg=1) or box('t', (3.0, 1.2, .14), (10.4*math.cos((i+.5)*2*PI/n), 10.4*math.sin((i+.5)*2*PI/n), (i+.5)*10.55/n+.3), None, 'madera|8a6a48', .03, rot(0, 0, math.degrees((i+.5)*2*PI/n)), seg=1) for i in range(n)]; tube('b', [(11.8*math.cos(i*2*PI/n), 11.8*math.sin(i*2*PI/n), i*10.55/n+1.4) for i in range(0, n+1, 2)], .08, None, 'madera|a87a48', sec=6); [tronco(R, [(11.8*math.cos(i*2*PI/n), 11.8*math.sin(i*2*PI/n), -1), (11.8*math.cos(i*2*PI/n), 11.8*math.sin(i*2*PI/n), i*10.55/n+1.5)], .14, .1, 'madera', 6) for i in range(0, n, 3)]
        box('des', (4.6, 4.4, .2), (9.4, -.4, 10.5), None, 'madera', .03, seg=1)
    Z.solido('rampa', *[('r', 10.4*math.cos((i+.5)*2*PI/30), 10.4*math.sin((i+.5)*2*PI/30), i*10.55/30+.2, (i+1)*10.55/30+.42, 3.0, 2.5, math.degrees((i+.5)*2*PI/30)) for i in range(30)], ('c', 9.0, -.6, 10.2, 10.6, 5.4, 4.6))
    with grupo('colgante'): N = 26; zz = lambda u: 10.5-1.6*(1-(2*u-1)**2); [box('t', (1.9, 26/N*.86, .1), (0, -13+26*(i+.5)/N, zz((i+.5)/N)), None, 'madera', .02, seg=1) for i in range(N)]; [tube('c', [(s*.98, -13+26*u, zz(u)+h) for u in np.linspace(0, 1, 9)], .05, None, 'tela|c8a468', sec=6) for s in (-1, 1) for h in (.05, 1.1)]; [barra((s*.98, -13+26*u, zz(u)), (s*.98, -13+26*u, zz(u)+1.1), .04, .04, 'tela|c8a468') for s in (-1, 1) for u in np.linspace(.04, .96, 14)]
    Z.solido('colgante', *[('c', 0, -13+26*(i+.5)/13, 8, 10.55-1.6*(1-(2*(i+.5)/13-1)**2), 2, 2.1) for i in range(13)], ('c', 1.02, 0, 8.8, 11.4, .12, 25), ('c', -1.02, 0, 8.8, 11.4, .12, 25))
    with grupo('farolillo'): cyl('c', .02, 3, (0, 0, 1.5), None, 'tela', seg=5); lathe('f', [(0, -.5), (.3, -.36), (.38, 0), (.26, .36), (0, .44)], (0, 0, -.3), None, 'papel|b8f08a|2.2', seg=12); [ring('a', r, .03, (0, 0, z), None, 'madera', seg=14, sec=5) for r, z in ((.36, -.5), (.4, -.3), (.34, -.05))]
    with grupo('corazon'):         # semillero: guarda cada semilla del mundo
        lathe('d', [(11, -1), (11.4, .6), (10.4, 5), (7, 9), (2.6, 11.4), (0, 12)], (0, 0, 0), None, 'vidrio|cfe8c8', seg=44); [tube('n', [(11.3*math.cos(a), 11.3*math.sin(a), -.6), (10.6*math.cos(a+s*.35), 10.6*math.sin(a+s*.35), 5), (7*math.cos(a+s*.75), 7*math.sin(a+s*.75), 9.1), (0, 0, 12.2)], .22, None, 'madera|a87a48', sec=8) for a in np.linspace(0, 2*PI, 13)[:-1] for s in (-1, 1)]; [lathe('s', [(0, 0), (.5, .2), (.62, .9), (.3, 1.6), (0, 1.8)], (r*math.cos(a), r*math.sin(a), .4+h), None, 'luz|'+c+'|1.6', seg=14) for a, r, h, c in [(k*1.1, 3+k*.35, (k*3 % 5)*.9, ('ffd27a', '9ae08a', 'ff9a6a')[k % 3]) for k in range(16)]]; hojas(R, [((3*math.cos(a), 3*math.sin(a), 2), 1.8) for a in range(6)], .6, 'hoja|7fb04a', 40)
    Z.solido('corazon', ('o', 0, 0, -1, 12, 11.4))
for q in (asoma, kerenn, mbolu): q()
def baobab(n, sem):
    q = random.Random(sem); H = 11+sem % 3
    with grupo(n):
        lathe('t', [(3.0, -1), (2.5, .5), (2.7, 3), (2.4, 6), (1.7, 8.4), (.6, 9.6), (0, 9.8)], (0, 0, 0), None, 'corteza|a08a74', seg=22); cs = []
        for k in range(9): a = k*2.4; L = q.uniform(3.6, 6); tronco(q, [(1.1*math.cos(a), 1.1*math.sin(a), 7.6), (L*.6*math.cos(a), L*.6*math.sin(a), 9.6), (L*math.cos(a+.2), L*math.sin(a+.2), 11+q.uniform(-.6, 1.2))], .62, .16, 'corteza|a08a74', 7); cs += [((L*math.cos(a+.2), L*math.sin(a+.2), 11.4), 1.4), ((L*.8*math.cos(a-.2), L*.8*math.sin(a-.2), 11), 1.1)]
        hojas(q, cs, .42, 'hoja|7a8a42', 46)
    Z.solido(n, ('o', 0, 0, -1, 9, 2.7))
baobab('baobab0', 1); baobab('baobab1', 5); arbol('acacia0', 21, 8, 4.4, 'hoja|7f8a3e', .3, 13, 90); arbol('acacia1', 22, 6.4, 3.6, 'hoja|94963f', .28, 11, 80); arbol('selva0', 23, 15, 4.4, 'hoja|3f6f34', .55, 14, 60); arbol('selva1', 24, 11, 3.6, 'hoja|5a8238', .5, 12, 56)
for n, r in (('acacia0', .4), ('acacia1', .35), ('selva0', .5), ('selva1', .4)): Z.solido(n, ('o', 0, 0, -1, 6, r))
with grupo('helecho'): [malla('h', [(0, 0, .1), (.5*math.cos(a-.25), .5*math.sin(a-.25), .75), (1.25*math.cos(a), 1.25*math.sin(a), .5), (.5*math.cos(a+.25), .5*math.sin(a+.25), .75)], [(0, 1, 2, 3)], 'hoja|4f8a3e') for a in np.linspace(0, 2*PI, 12)[:-1]]
for i in range(3): roca(f'roca{i}', 1, 'roca|b07a58', 50+i, .78, 9); Z.solido(f'roca{i}', ('o', 0, 0, -1, .55, .8))
# ---------- Asoma: circulos dentro de circulos
C, S_ = math.cos, math.sin; x0, y0 = SA; Z.poner('biblioteca', x0, y0+34, g=-60); Z.poner('girasol', x0, y0)
def anillo(cx, cy, r, prof, a0):
    n = 7 if prof else 9
    for i in range(n):
        a = a0+i*2*PI/n
        if i == 0: continue
        x, y = cx+r*C(a), cy+r*S_(a)
        if math.hypot(x-x0, y-y0-34) < 27 or (abs(x-x0) < 6 and y < y0): continue
        if prof == 0: Z.poner(('asoma2', 'asoma1', 'asoma1')[i % 3], x, y, g=math.degrees(a)-90) if r < 40 else anillo(x, y, 13.4, 1, a+PI)
        else: Z.poner(('asoma0', 'asoma3', 'asoma0', 'asoma1')[i % 4], x, y, g=math.degrees(a)-90, e=R.uniform(.8, 1.0))
anillo(x0, y0, 27, 0, -PI/2); anillo(x0, y0, 56, 0, -PI/2)
for i in range(49):
    a = -PI/2+(i+.5)*2*PI/49
    if abs((a+PI/2+PI) % (2*PI)-PI) > .12 and abs((a-.6+PI) % (2*PI)-PI) > .1: Z.poner('muralla', x0+80*C(a), y0+80*S_(a), g=math.degrees(a)+90)
for a in (-1.2, -1.9, 0, 3.1): Z.poner('mercado_a', x0+15*C(a), y0+15*S_(a), g=math.degrees(a))
Z.regar('girasol', 46, (-470, -420, -60, -60), lambda x, y: 100 < math.hypot(x-x0, y-y0) < 210 and Z.masc(0, x, y) < .1 and Z.alto(x, y) > 3, (.8, 1.2), 15, 0, 0)
# ---------- Kerenn: terrazas
xs = sorted({round(x) for x in range(268, 520, 3)}); T0_ = []
for y in range(int(RI[1])-196, int(RI[1])+197, 14):
    for x in np.arange(268, 530, 8):
        if Z.pend(x, y, 4) < .16 and Z.alto(x, y) > 14 and abs(y-RI[1]) > 7 and R.random() < .52 and all(math.hypot(x-a, y-b) > 12 for a, b in T0_[-60:]): T0_.append((x, y)); q = R.random(); Z.poner('vela' if q < .13 else 'aljibe' if q < .2 and Z.pend(x, y, 9) < .14 else f'kerenn{R.choice((0, 0, 1, 1, 2))}', x+R.uniform(-1, 1), y+R.uniform(-2, 2), g=-90+R.uniform(-8, 8))
# escalera central: en cada escalon del terreno
xa = 262.; y = RI[1]
while xa < 520:
    if Z.alto(xa+6, y)-Z.alto(xa, y) > 3.0:
        lo = Z.alto(xa-4, y); k = xa
        while Z.alto(k, y)-lo < 10.4 and k < xa+26: k += .5
        dz = Z.alto(k+1.5, y)-lo; Z.poner('escalera', k-8.6, y, lo, -90, (1, 1, max(.3, dz/11.9))); Z.poner('caida', k-1, y+9, Z.alto(k+1.5, y+9)-.5, -90, (1, 1, .9)); Z.poner('caida', k-1, y-9, Z.alto(k+1.5, y-9)-.5, -90, (1, 1, .9)); xa = k+4
    else: xa += 1
Z.regar('vela', 24, (520, -200, 700, 300), lambda x, y: Z.pend(x, y) < .5, (1, 1.5), 22, 0, 0)
# ---------- Mbolu: gigantes unidos por puentes
x1, y1 = SE; G_ = [(x1, y1-26)]+[(x1+R0*C(a), y1-26+R0*S_(a)) for R0, a in ((43.4, 1.57), (43.4, 1.57+1.05), (43.4, 1.57-1.05))]+[(x1+43.4*C(1.57+1.05)+43.4*C(2.9), y1-26+43.4*S_(1.57+1.05)+43.4*S_(2.9)), (x1+43.4*C(.52)+43.4*C(.25), y1-26+43.4*S_(.52)+43.4*S_(.25))]; ZN = max(Z.alto(*p) for p in G_)
for i, (x, y) in enumerate(G_): Z.poner(f'gigante{i % 2}', x, y, ZN if abs(Z.alto(x, y)-ZN) < 3 else Z.alto(x, y), R.uniform(0, 360)); Z.poner('nido', x, y, ZN, R.uniform(0, 360))
for a, b in ((0, 1), (0, 2), (0, 3), (2, 4), (3, 5)): (xa, ya), (xb, yb) = G_[a], G_[b]; Z.poner('colgante', (xa+xb)/2, (ya+yb)/2, ZN, math.degrees(math.atan2(yb-ya, xb-xa))-90, (1, (math.hypot(xb-xa, yb-ya)-16.4)/26, 1))
Z.poner('rampa', *G_[0], ZN, -90); Z.poner('corazon', x1+30, y1-52); [Z.poner('farolillo', x+R.uniform(6, 11)*C(a), y+R.uniform(6, 11)*S_(a), ZN+R.uniform(4, 9)) for x, y in G_ for a in np.linspace(0, 2*PI, 7)[:-1]]
lib = lambda x, y: float(camino(np.array(x), np.array(y), CAM[0])[0]) > 5 and float(camino(np.array(x), np.array(y), CAM[1])[0]) > 5 and float(camino(np.array(x), np.array(y), CAM[2])[0]) > 5 and math.hypot(x-x0, y-y0) > 92 and math.hypot(x-x1-30, y-y1+52) > 16 and all(math.hypot(x-a, y-b) > 15 for a, b in G_) and Z.alto(x, y) > 2.4
Z.regar('gigante0', 34, (-430, 230, 230, 640), lambda x, y: lib(x, y) and all(math.hypot(x-a, y-b) > 26 for a, b in G_), (.6, 1.0), 26, 2, .6); Z.regar(['selva0', 'selva1'], 520, (-520, 215, 260, 700), lambda x, y: lib(x, y) and Z.pend(x, y) < .7, (.7, 1.3), 6, 3, .3); Z.regar('helecho', 900, (-420, 215, 200, 560), lambda x, y: Z.alto(x, y) > 2.4 and Z.masc(0, x, y) < .2, (.7, 1.7), 0, 6, .05)
Z.regar(['baobab0', 'baobab1'], 34, (-640, -640, 250, 190), lib, (.75, 1.3), 34, 3, .3); Z.regar(['acacia0', 'acacia1'], 210, (-700, -700, 260, 200), lambda x, y: lib(x, y) and Z.pend(x, y) < .4, (.75, 1.35), 13, 3, .2); Z.regar([f'roca{i}' for i in range(3)], 380, (-700, -700, 700, 700), lambda x, y: lib(x, y) and Z.masc(1, x, y) < .2, (.4, 2.8), 0, 14, .35)
Z.lugar('asoma', 'Asoma, la ciudad del sol', 'Cada casa es un círculo dentro de otro. Así también cuentan su historia.', x0, y0-6, 18); Z.lugar('biblioteca', 'La biblioteca caracol', 'Cuando cayeron las capitales del mundo, aquí nadie dejó de escribir.', x0+4, y0+10, 11); Z.lugar('kerenn', 'Kerenn, la escalera de lluvia', 'Peinan la niebla con velas. No le compran agua a nadie.', 262, RI[1], 16); Z.lugar('mbolu', 'Mbolu, la ciudad tejida', 'Aquí las casas no se clavan: se abrazan al árbol.', x1, y1-44, 14); Z.lugar('semillas', 'El semillero', 'Guardan una semilla de todo lo que alguna vez existió.', x1+30, y1-66, 9); Z.lugar('vado', 'El vado de los tres', 'Donde se cruzan las tres naciones. Discuten mucho. Comen juntos.', 2, -38, 13)
import lejanas as LE; LE.pon(Z, 'barro', -250, -263, 180, 10.1); LE.pon(Z, 'niebla', 243, 29, 120, 8.83); LE.pon(Z, 'mimbre', -171, 357, -60, 17.1)
Z.exportar(((-420, -330, 1.0), (540, 480, 40), (56, 48, 5)), 14)
