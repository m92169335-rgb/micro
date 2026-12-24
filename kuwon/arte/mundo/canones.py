"""LOS CANONES: el exterior. Un solo camino que cruza zona verde, gris, roja y negra."""
from kit import *
Z = Zona('canones', 1500, 704, 23, agua=1.2, hora=16.2, nacer=[8, -668, 0], sondaSuelo=True, aguaColor=['2c3a22', '7d8a55'], olas=.5, suelo=dict(base='arena', manchas='tierra', camino='arena', roca='roca', orilla='tierra', pend=.2, escR=3, bandas=['b5633c', 'e0b083'], tinte='e6b48c', tinteM='c98a62', tinteC='f0c9a0'), pasto=dict(alto=.42, color='8a7d3c', punta='d9b765', lleno=.62, n=52000, max=60), brillo=1.15, cielo='polvo', clima='polvo', niebla=[.0008, .010], nube=.25)
R, ru = Z.R, Z.ru
EJE = curva([(0, -760), (10, -640), (-70, -520), (60, -400), (120, -270), (-20, -160), (-110, -30), (10, 90), (110, 210), (30, 330), (-60, 440), (0, 560), (0, 640)], 10); LAT = [curva([(60, -400), (230, -350), (380, -420), (470, -330)]), curva([(-110, -30), (-260, 20), (-380, -60), (-500, 10)]), curva([(110, 210), (270, 190), (370, 290)])]; RIO = [(x-9, y) for x, y in EJE if y < -190]
def f(X, Y):
    ond = 13*ru.fbm(X/75, Y/75, 5)+5*ru.fbm(X/19, Y/19, 3); d, q = camino(X, Y, EJE); an = np.interp(q, [0, .12, .3, .42, .5, .62, .74, .86, 1], [34, 40, 26, 34, 48, 14, 30, 44, 96]); t = (d+ond-an)/62
    for L, w in zip(LAT, (17, 12, 15)): dd, qq = camino(X, Y, L); t = np.minimum(t, (dd+ond*.8-w*(1.15-.5*qq))/54)
    meseta = 104+20*ru.fbm(X/330, Y/330, 4); piso = 4+q*24+1.6*ru.fbm(X/42, Y/42, 4); T_ = np.clip(t, 0, 1.6); pasos = [(0, .10, .24), (.18, .27, .22), (.40, .47, .2), (.62, .70, .2), (.95, 1.05, .14)]; w = sum(p*suave(a, b, T_) for a, b, p in pasos)+.0; H = piso+(meseta-piso)*w+np.clip(T_, 0, 1)*3*ru.fbm(X/12, Y/12, 3)
    torre = np.maximum(ru(X/95+7, Y/95)-.42, 0)*suave(1.1, 1.5, T_)*170; dr, _ = camino(X, Y, RIO); H = H+torre-suave(7, 2, dr+1.6*ru(X/9, Y/9))*(4.4+q*19)*(T_ < .1)
    cr = np.hypot(X, Y-600); H = np.where(cr < 150, H+(-10*suave(60, 20, cr)+13*np.exp(-((cr-64)/13)**2))*suave(150, 110, cr)*(T_ < .3), H); return H
def m(X, Y, H): d, q = camino(X, Y, EJE); return suave(4.2, 2, d+2.5*ru(X/14, Y/14))*.9, 0, suave(4, 1.6, H)
Z.terreno(f, m, 6000)
FL = {'verde': '7fae4a', 'gris': '9aa0a6', 'rojo': 'c8412d', 'negro': '14110f'}
for k, c in FL.items():       # totems de frontera: los pusieron los primeros cartografos
    with grupo('totem_'+k):
        tronco(R, [(0, 0, -1), (.1, 0, 2.5), (-.05, .05, 5.6)], .26, .17, 'madera', 9)
        for i in range(5): ring('aro', .30-.018*i, .06, (0, 0, 1.6+i*.42), None, 'tela|'+c, seg=20)
        lathe('ojo', [(.0, -.1), (.72, -.1), (.8, 0), (.72, .1), (.5, .12), (.44, .04), (0, .04)], (0, -.18, 5.2), None, 'bronce', M=Matrix.Translation((0, 0, 0)) @ rot(90), seg=30); cyl('l', .4, .05, (0, -.27, 5.2), None, 'luz|'+(c if k != 'negro' else '7a30ff')+'|2.5', 'y', seg=24); [tube('cinta', [(0, .1, 4.4-i*.3), (.5+i*.1, .3, 4.0-i*.3), (.7+i*.2, .5, 3.0-i*.3)], .035, None, 'tela|'+c) for i in range(4)]
    Z.solido('totem_'+k, ('o', 0, 0, -1, 6, .4))
def viaducto():
    with grupo('pilar'):
        lathe('p', [(5, -20), (3.6, 2), (3.0, 40), (3.4, 58), (5.4, 63), (5.4, 65), (0, 65)], (0, 0, 0), None, 'concreto|b0a392', seg=22); [tube('v', [(3.2*math.cos(a), 3.2*math.sin(a), 6+q), (3.3*math.cos(a+.3), 3.3*math.sin(a+.3), 14+q), (3.1*math.cos(a+.1), 3.1*math.sin(a+.1), 24+q)], .16, None, 'hoja|5d6b34') for a, q in ((.2, 0), (2, 5), (4.1, -3))]
    with grupo('tramo'):
        placa('viga', [(-6.5, 0), (6.5, 0), (6.5, -.6), (2.6, -1.3), (2.2, -3.6), (-2.2, -3.6), (-2.6, -1.3), (-6.5, -.6)], -19, 38, 'concreto|b0a392', rot(90), .08); [box('m', (.35, 38, .9), (s*6.3, 0, .45), None, 'concreto|a59782', .06) for s in (-1, 1)]; box('carp', (11.6, 38, .12), (0, 0, .06), None, 'muro|4c4742', .02); [box('ray', (.2, 3, .02), (0, -16+i*6.4, .13), None, 'marfil|c8bda4', .004) for i in range(6)]
    with grupo('tramo_roto'):
        q = random.Random(4); placa('viga', [(-6.5, 0), (6.5, 0), (6.5, -.6), (2.6, -1.3), (2.2, -3.6), (-2.2, -3.6), (-2.6, -1.3), (-6.5, -.6)], -19, 21, 'concreto|b0a392', rot(90), .08); [tube('varilla', [(x, -2, z), (x+q.uniform(-.4, .4), -4+0, z-.4), (x+q.uniform(-1, 1), -6-q.uniform(0, 2), z-q.uniform(1, 3))], .05, None, 'ocre_ind') for x in np.linspace(-6, 6, 13) for z in (-.3,)] if 0 else [tube('varilla', [(x, 2, -.35), (x+q.uniform(-.4, .4), 0, -.7), (x+q.uniform(-1, 1), -2-q.uniform(0, 2), -.4-q.uniform(1, 3))], .05, None, 'ocre_ind') for x in np.linspace(-6, 6, 13)]
    Z.solido('pilar', ('o', 0, 0, -20, 65, 4.4))
def antena():
    with grupo('antena'):
        lathe('plato', [(0, 0), (8, 1.0), (16, 4.2), (23, 9.2), (28, 15), (28.3, 14.8), (23, 8.6), (16, 3.6), (8, .4), (0, -.6)], (0, 0, 0), None, 'muro|b9ad9a', seg=56, M=Matrix.Translation((0, 0, 17)) @ rot(38, 0, 0)); M = Matrix.Translation((0, 0, 17)) @ rot(38, 0, 0)
        for i in range(16): a = i*PI/8; q = [M @ Vector((r*math.cos(a), r*math.sin(a), z-.5)) for r, z in ((3, -.3), (10, 1.3), (18, 5), (27, 13.8))]; tube('c', q, .24, None, 'tubo')
        for i in range(3): a = i*2*PI/3; barra(M @ Vector((20*math.cos(a), 20*math.sin(a), 6.8)), M @ Vector((0, 0, 24)), .4, .4, 'ocre_ind')
        T.core('foco', [(-1.5, 1.4, 1.4, 0, 0, 3), (1.4, 1.2, 1.2, 0, 0, 3)], None, 'tubo', M=M @ Matrix.Translation((0, 0, 24)), nu=16, nv=4); [barra((s*9, 5, -6), (s*3, 2, 15), 1.1, 1.1, 'tubo') for s in (-1, 1)]; [barra((s*8, -9, -6), (s*3, 0, 15), 1.1, 1.1, 'tubo') for s in (-1, 1)]; box('casa', (9, 9, 7), (0, 0, 1), None, 'concreto|b0a392', .2)
    Z.solido('antena', ('c', 0, 0, -6, 5, 9, 9), ('o', 0, -12, -6, 7, 5))
def huesos():
    """Can titan: evoluciono sin humanos durante 20 mil anos."""
    with grupo('costillar'):
        P = [(0, -22+i*2.2, 9.5+3.2*math.sin(i/20*PI)-.0*i) for i in range(21)]
        for i, p in enumerate(P):
            T.core('vert', [(-.8, .55, .7, 0, 0, 2.5), (0, .85, .95, 0, 0, 2.2), (.8, .55, .7, 0, 0, 2.5)], None, 'concha', M=Matrix.Translation(p) @ rot(90), nu=14, nv=6); barra(p, (p[0], p[1]+.6, p[2]+2.4), .35, .8, 'concha')
            if 3 < i < 15:
                w = 7.5*math.sin((i-1)/16*PI)**.6
                for s in (-1, 1): tronco(R, [(s*.5, p[1], p[2]), (s*w*.75, p[1]+.5, p[2]+.4), (s*w, p[1]+1.0, p[2]-4.2), (s*w*.72, p[1]+.8, p[2]-9.0), (s*w*.3, p[1]+.3, .2)], .52, .16, 'concha', 8)
    Z.solido('costillar', *[('o', s*7.0*math.sin((i-1)/16*PI)**.6, -22+i*2.2+1, 0, 10, .55) for i in range(4, 15) for s in (-1, 1)])
    with grupo('craneo'):
        T.core('cr', [(0, 1.2, 1.5, 0, 0, 2.6), (1.5, 1.9, 2.2, 0, 0, 2.4), (4, 1.6, 1.6, 0, .2, 2.4), (6.5, 2.7, 2.6, 0, .5, 2.2), (9, 3.2, 3.2, 0, .6, 2.2), (11, 2.2, 2.4, 0, .3, 2.2), (12, .8, 1, 0, 0, 2)], None, 'concha', M=Matrix.Translation((0, -7, 2.6)) @ rot(-96), nu=32, nv=26); 
        for s in (-1, 1): lathe('orb', [(0, .2), (1.0, .1), (1.35, -.1), (1.2, .5), (0, .7)], (0, 0, 0), None, 'laca', M=Matrix.Translation((s*2.5, 0.5, 4.2)) @ rot(-18, s*62, 0), seg=20); [lathe('d', [(0, -1.5+.1*k), (.16, -.9), (.3, 0), (0, .1)], (s*(1.0+.09*k), -6.6+k*.85, 1.6), None, 'marfil', seg=8) for k in range(7)]; lathe('colm', [(0, -3.3), (.35, -1.6), (.5, 0), (0, .2)], (s*1.0, -7.0, 2.2), None, 'marfil', seg=10); tronco(R, [(s*2.6, 3, 1.9), (s*2.4, -1, .3), (s*1.1, -6.5, -.1)], .7, .35, 'concha', 9)
    Z.solido('craneo', ('o', 0, -1, 0, 5.6, 2.9), ('o', 0, 2.4, 0, 6, 3.2), ('o', 0, -5, 0, 4, 1.9))
def vida():
    for i in range(3):       # esponja de agua: guarda litros en su tronco
        with grupo(f'esponja{i}'):
            h = (3.2, 5.0, 7.4)[i]; q = random.Random(i); pr = [(0, -.4)]+[((.55+.5*math.sin(k/9*PI)+.12*(k % 2))*h*.22, k/9*h) for k in range(10)]+[(h*.08, h*1.02), (0, h*.95)]; lathe('t', pr, (0, 0, 0), None, 'concha|c9835a', seg=18)
            for k in range(26): a = k*2.4; z = h*(.12+.8*k/26); r = (.55+.5*math.sin(z/h*PI))*h*.22; lathe('poro', [(.0, .02), (.12, .02), (.2, .07), (.22, -.02)], (0, 0, 0), None, 'luz|49c9b8|.7', M=Matrix.Translation((r*math.cos(a), r*math.sin(a), z)) @ rot(0, 90, math.degrees(a)), seg=8)
            for k in range(8): a = k*PI/4+.3; tube('pelo', [(h*.08*math.cos(a), h*.08*math.sin(a), h), (h*.25*math.cos(a), h*.25*math.sin(a), h*1.25), (h*.42*math.cos(a), h*.42*math.sin(a), h*1.12)], .035*h/3, None, 'hoja|b9c25e')
        Z.solido(f'esponja{i}', ('o', 0, 0, -1, 6, h*.24))
    for i in range(3):       # repisas de hongo mineral, rojas
        with grupo(f'hongo{i}'):
            q = random.Random(30+i); H = (2.4, 5.5, 9.0)[i]; P = tronco(q, [(0, 0, -.5), (q.uniform(-.1, .1)*H, .05*H, H*.5), (q.uniform(-.12, .12)*H, 0, H)], .13*H, .06*H, 'corteza|7a4038', 10)
            for k in range(4+i*2): p = P[int((.35+.62*k/(4+i*2))*(len(P)-1))]; r = H*(.42-.035*k); a = k*2.2; lathe('som', [(0, .16*r), (r*.5, .13*r), (r*.92, .02*r), (r, -.05*r), (r*.9, -.06*r), (r*.4, .02*r), (0, 0)], p+Vector((math.cos(a)*r*.35, math.sin(a)*r*.35, 0)), None, 'concha|b8402c', seg=26); lathe('br', [(r*.88, -.065*r), (r*.6, -.0*r), (r*.55, -.03*r)], p+Vector((math.cos(a)*r*.35, math.sin(a)*r*.35, 0)), None, 'luz|ff7a3a|.9', seg=26)
        Z.solido(f'hongo{i}', ('o', 0, 0, -1, 8, .16*H))
    with grupo('colmena'):   # torres de insectos gigantes
        q = random.Random(9); lathe('c', [(5.6, -2), (4.8, 2), (5.2, 5), (3.6, 9), (3.9, 12), (2.2, 17), (2.3, 19), (.7, 24), (0, 25)], (0, 0, 0), None, 'adobe|a4553a', seg=30)
        for k in range(46): a = k*2.4; z = 1.5+k*.45; r = np.interp(z, [2, 5, 9, 12, 17, 19, 24], [4.8, 5.2, 3.6, 3.9, 2.2, 2.3, .7]); s = q.uniform(.3, .75); lathe('boca', [(s, -.25), (s*1.15, .2), (s*.8, .34), (s*.7, .05), (0, -.05)], (0, 0, 0), None, 'adobe|c87a50' if k % 4 else 'luz|ff8a2a|1.6', M=Matrix.Translation((r*math.cos(a), r*math.sin(a), z)) @ rot(0, 82, math.degrees(a)), seg=12)
        for k in range(5): a = k*1.26; tronco(q, [(4*math.cos(a), 4*math.sin(a), 3), (6.4*math.cos(a), 6.4*math.sin(a), 1.4), (7.4*math.cos(a), 7.4*math.sin(a), -1.5)], 1.0, .5, 'adobe|a4553a', 9)
    Z.solido('colmena', ('o', 0, 0, -2, 20, 5.2))
    for i in range(3):       # vidrio negro: lo que quedo al fondo
        with grupo(f'negro{i}'):
            q = random.Random(60+i)
            for k in range(7): a, r, h = q.uniform(0, 6.28), q.uniform(0, 1.4)*(k > 0), q.uniform(2, 5+3*i)*(1.6 if k == 0 else 1); M = Matrix.Translation((r*math.cos(a), r*math.sin(a), -.6)) @ rot(q.uniform(-22, 22), q.uniform(-22, 22), q.uniform(0, 90)); lathe('p', [(.42+.1*i, 0), (.5+.12*i, h*.7), (0, h)], (0, 0, 0), None, 'laca', M=M, seg=5+k % 2)
        Z.solido(f'negro{i}', ('o', 0, 0, -1, 3, 1.4))
    with grupo('monolito'):
        T.core('m', [(-14, 4.4, 3.0, 0, 0, 9), (10, 4.2, 2.8, 0, 0, 9), (34, 3.8, 2.5, 0, 0, 9), (35, 3.4, 2.1, 0, 0, 7)], None, 'laca', nu=40, nv=20); q = random.Random(2)
        for k in range(40): z = 2+k*.78; a = q.choice((-1, 1)); x = q.uniform(-3, 2); barra((x, a*2.93-(a*.012*max(0, z-10)), z), (x+q.uniform(.4, 1.8), a*2.93-(a*.012*max(0, z-10)), z), .07, .1, 'luz|8a4bff|4')
        ring('halo', 7.5, .10, (0, 0, 24), None, 'luz|8a4bff|3', seg=64, M=rot(14, 9)); ring('halo', 9.5, .05, (0, 0, 24), None, 'luz|b48aff|2', seg=64, M=rot(-10, 16))
    Z.solido('monolito', ('c', 0, 0, -10, 35, 8.8, 6))
    with grupo('mata'): hojas(R, [((0, 0, .3), .5), ((.4, .2, .2), .35), ((-.35, .1, .25), .4)], .2, 'hoja|7c7a3c', 40); [tronco(R, [(0, 0, -.1), (math.cos(a)*.2, math.sin(a)*.2, .3), (math.cos(a)*.45, math.sin(a)*.45, .5)], .03, .01, 'corteza', 4) for a in range(6)]
for q in (viaducto, antena, huesos, vida): q()
for i in range(4): roca(f'roca{i}', 1, 'roca|b5714a', 80+i, .72, 10); Z.solido(f'roca{i}', ('o', 0, 0, -1, .5, .8))
def eje(t): i = int(t*(len(EJE)-1)); return EJE[i], math.degrees(math.atan2(EJE[min(i+1, len(EJE)-1)][1]-EJE[max(i-1, 0)][1], EJE[min(i+1, len(EJE)-1)][0]-EJE[max(i-1, 0)][0]))
for t, k in ((.10, 'verde'), (.335, 'gris'), (.60, 'rojo'), (.835, 'negro')):
    (x, y), g = eje(t); c, s = math.cos(math.radians(g+90)), math.sin(math.radians(g+90)); [Z.poner('totem_'+k, x+c*q, y+s*q, g=g-90) for q in (-6, 6)]; Z.lugar('f_'+k, dict(verde='Frontera verde', gris='Frontera gris', rojo='Frontera roja', negro='Frontera negra')[k], dict(verde='Territorio conocido. Las madres aún traen aquí a sus hijos.', gris='Mapas viejos y malos. Mejor caminar de día.', rojo='Quien pasó de aquí volvió contando cosas imposibles.', negro='De este lado no hay mapa. Solo advertencias.')[k], x, y, 10)
(vx, vy), g = eje(.44); 
for k in range(-6, 7):
    x = vx+k*38; Z.poner('tramo' if k not in (1, 2) else 'tramo_roto', x, vy+6, 84, 90 if k != 2 else -90) if k not in () else 0
    if k not in (0, 2): Z.poner('pilar', x+19, vy+6, 19) if Z.alto(x+19, vy+6) < 80 else None
Z.lugar('viaducto', 'La carretera muerta', 'Por aquí cruzaban miles de humanos al día. Nadie recuerda a dónde iban.', vx, vy, 18)
(x, y), g = eje(.27); Z.poner('antena', x+26, y+20, g=150, hundir=1); Z.lugar('antena', 'El oído gigante', 'Lo hicieron para escuchar estrellas. Sigue apuntando arriba.', x+16, y+8, 24)
(x, y), g = eje(.52); Z.poner('costillar', x, y, g=g-90, hundir=1.4); Z.poner('craneo', x-34*math.cos(math.radians(g)), y-34*math.sin(math.radians(g)), g=g-90+12, hundir=.5); Z.lugar('titan', 'El can titán', 'Sus abuelos dormían a los pies de la gente.', x, y, 26)
(x, y), g = eje(.70)
for i in range(9): a = i*.9; q = 13+i*2.6; Z.poner('colmena', x+q*math.cos(a), y+q*math.sin(a)*1.3, g=R.uniform(0, 360), e=R.uniform(.55, 1.15), hundir=.5) if i else None
Z.lugar('colmenas', 'La ciudad que zumba', 'No atacan. Están ocupadas viviendo.', x, y, 20)
Z.poner('monolito', 0, 600, g=12); Z.lugar('monolito', 'El monolito', 'Está escrito en mi idioma. Pero yo nunca lo escribí.', 0, 592, 16)
def dist(x, y): d, q = camino(np.array(x), np.array(y), EJE); return float(d), float(q)
bajo = lambda x, y: Z.pend(x, y) < .55 and Z.alto(x, y) < 48 and Z.alto(x, y) > 1.7 and dist(x, y)[0] > 5
A = (-520, -720, 520, 720); en = lambda a, b: (lambda x, y: bajo(x, y) and a < dist(x, y)[1] < b)
Z.regar(['esponja0', 'esponja1', 'esponja2'], 190, A, en(0, .58), (.7, 1.25), 5, 5, .2); Z.regar('mata', 900, A, en(0, .66), (.7, 1.6), 0, 6, .05); Z.regar(['hongo0', 'hongo1', 'hongo2'], 170, A, en(.55, .87), (.7, 1.3), 4, 6, .1); Z.regar(['negro0', 'negro1', 'negro2'], 230, A, en(.82, 1.01), (.6, 1.7), 3, 8, .1)
Z.regar([f'roca{i}' for i in range(4)], 700, (-740, -740, 740, 740), lambda x, y: Z.pend(x, y) < .7 and (Z.alto(x, y) > 70 or dist(x, y)[0] > 7), (.4, 3.4), 0, 16, .35)
Z.exportar(((-240, -720, 1.2), (240, 720, 60), (24, 60, 6)), 20)
