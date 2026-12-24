"""KIRGUISTAN: la primera libertad. Granja, valle, lago y montanas. Zona verde."""
from kit import *
Z = Zona('kirguistan', 1024, 512, 11, agua=0, hora=7.6, sondaSuelo=True, nacer=[14, -26, 0], pasto=dict(alto=.55, color='7d8a3a', punta='c9b265', lleno=1, n=76000), suelo=dict(base='pasto', camino='tierra', cultivo='tierra', roca='roca', orilla='arena', cima='nieve', nieve=235, faldas=.66), cielo='claro', clima='lluvia')
R = Z.R; ru = Z.ru
CAM = curva([(520, 60), (330, 30), (190, 52), (95, 12), (30, -8), (6, -14)]); SEN = curva([(6, 20), (-30, 90), (-90, 160), (-120, 260), (-60, 360)])
def f(X, Y):
    lom = 9+5*ru.fbm(X/170, Y/170, 5)+16*np.maximum(ru.fbm(X/420+4, Y/420, 4), -.25); norte = suave(190, 1700, Y+120*ru(X/300, Y/340)); mon = (monte(ru, X/900+3.3, Y/900+1.2)-.35)*820*norte**1.15+9*ru.fbm(X/60, Y/60, 4)*suave(140, 400, Y); o = suave(1100, 2900, np.hypot(X, Y-200))*(monte(ru, X/1100, Y/1100)-.3)*560*suave(-2600, 300, Y+.6*np.abs(X)); H = lom+mon+o*.8
    lago = suave(-150, -300, Y+45*ru(X/190, Y/230)+.00022*X*X)*suave(3300, 2300, np.hypot(X, Y+1200)); H = H*(1-lago)+(-14-6*ru(X/90, Y/90))*lago
    g = suave(120, 40, np.hypot((X-2)/1.25, Y-6)); H = H*(1-g)+9*g; d, q = camino(X, Y, CAM); k = suave(13, 3.5, d); H = H*(1-k)+(9+2.2*ru.fbm(X/170, Y/170, 2))*k*1.+0; return H
def m(X, Y, H):
    a = suave(3.4, 1.7, camino(X, Y, CAM)[0]+.7*ru(X/3, Y/3)); b = suave(1.9, .8, camino(X, Y, SEN)[0]+.5*ru(X/3, Y/3)); p = suave(17, 11, np.hypot(X-4, Y+2)+2.5*ru(X/5, Y/5))
    c = np.maximum(((np.abs(X+46) < 24) & (np.abs(Y+2) < 19)).astype(float), ((np.abs(X-52) < 16) & (np.abs(Y-46) < 15)).astype(float)); return np.maximum(np.maximum(a, b), p), c, suave(5, 1.2, H)
Z.terreno(f, m, 7200)

def casa():
    """Yurta de 28 mil anos despues: ceramica, fieltro y tunduk de cobre."""
    with grupo('casa'):
        cyl('base', 5.4, .45, (0, 0, .1), None, 'piedra', b=.08, seg=56); lathe('muro', [(4.55, .32), (4.62, .4), (4.72, 2.75), (4.6, 2.86), (4.45, 2.86)], (0, 0, 0), None, 'tela|e6dcc4', seg=64); lathe('techo', [(5.05, 2.62), (5.12, 2.72), (4.4, 3.28), (2.7, 4.38), (1.25, 5.02), (1.2, 5.0), (2.6, 4.25), (4.3, 3.1), (5.05, 2.62)], (0, 0, 0), None, 'tela|b3452a', seg=64)
        for i in range(32):
            a = i*PI/16; c, s = math.cos(a), math.sin(a)
            if abs((a-1.5*PI+PI) % (2*PI)-PI) > .3: barra((4.72*c, 4.72*s, .4), (4.80*math.cos(a+.2), 4.80*math.sin(a+.2), 2.7), .045, .03, 'madera'); barra((4.72*c, 4.72*s, .4), (4.80*math.cos(a-.2), 4.80*math.sin(a-.2), 2.7), .045, .03, 'madera')
            if i % 2 == 0: tube('cuerda', [(5.13*c, 5.13*s, 2.74), (4.42*c, 4.42*s, 3.31), (2.72*c, 2.72*s, 4.42), (1.3*c, 1.3*s, 5.05)], .022, None, 'tela|efe6cf')
        for z, r, mm in ((.62, 4.70, 'tela|2c4a63'), (2.42, 4.76, 'tela|2c4a63'), (2.62, 4.77, 'tela|d99a3a')): ring('cinta', r, .05, (0, 0, z), None, mm, seg=56)
        ring('tunduk', 1.22, .10, (0, 0, 5.05), None, 'bronce', seg=36); [tube('arco', [(1.2*math.cos(a), 1.2*math.sin(a), 5.08), (0, 0, 5.55+.03*i), (-1.2*math.cos(a), -1.2*math.sin(a), 5.08)], .04, None, 'bronce') for i, a in enumerate((.2, .5, .2+PI/2, .5+PI/2))]; lathe('vidrio', [(1.15, 5.05), (.7, 5.3), (0, 5.4)], (0, 0, 0), None, 'luz|ffb060|1.6', seg=24)
        box('marco', (1.9, .5, 2.5), (0, -4.6, 1.55), None, 'madera', .04); box('puerta', (1.25, .1, 2.05), (0, -4.88, 1.4), None, 'madera|2f6d74', .03); [box('t', (1.05, .06, .07), (0, -4.94, z), None, 'bronce', .01) for z in (.8, 1.4, 2.0)]; box('esc', (2.2, 1.2, .22), (0, -5.6, .1), None, 'piedra', .04)
        for s in (-1, 1): cyl('farol', .09, .24, (s*1.15, -5.0, 2.2), None, 'luzn|ffa24a|9', seg=10); cyl('cap', .12, .04, (s*1.15, -5.0, 2.34), None, 'bronce', seg=10); lathe('ventana', [(.42, 0), (.42, .12), (.34, .14), (.34, .05), (0, .05)], (s*3.62, -3.05, 1.7), None, 'bronce', M=rot(0, 0, s*50) @ rot(90)); cyl('v', .33, .02, (s*3.64, -3.07, 1.7), None, 'luz|ffc27a|1.3', M=rot(0, 0, s*50) @ rot(90), seg=20)
        cyl('chimenea', .16, 2.4, (2.0, 1.9, 4.9), None, 'tubo', seg=14); lathe('sombrero', [(0, .3), (.3, .1), (.3, .06), (0, .08)], (2.0, 1.9, 6.1), None, 'bronce', seg=14)
    Z.solido('casa', ('o', 0, 0, 0, 5, 4.85), ('o', 0, 0, -1, .32, 5.4))
def granero():
    with grupo('granero'):
        n = 9; L = 15
        for i in range(n+1):
            y = -L/2+i*L/n; pts = [(5*math.cos(a), y, .3+5.2*math.sin(a)**.8) for a in np.linspace(.02, PI-.02, 13)]; tube('costilla', pts, .09, None, 'madera'); 
        P = [(4.9*math.cos(a), .3+5.1*math.sin(a)**.8) for a in np.linspace(0, PI, 22)]
        for k in range(21):
            (x0, z0), (x1, z1) = P[k], P[k+1]; mt = ('tubo', 'acero_v', 'ocre_ind', 'tubo')[(k*7) % 4] if k not in (9, 10) else 'vidrio|bfe0dc'; barra(((x0+x1)/2, -L/2, (z0+z1)/2), ((x0+x1)/2, L/2, (z0+z1)/2), .05, 1, mt) if 0 else malla('lamina', [(x0, -L/2, z0), (x1, -L/2, z1), (x1, L/2, z1), (x0, L/2, z0), (x0*.985, -L/2, z0*.985), (x1*.985, -L/2, z1*.985), (x1*.985, L/2, z1*.985), (x0*.985, L/2, z0*.985)], [(0, 1, 2, 3), (7, 6, 5, 4), (0, 4, 5, 1), (2, 6, 7, 3)], mt)
        for s in (-1, 1): 
            for i in range(11): x = -4.6+i*.92; h = 5.1*max(0, 1-(x/4.95)**2)**.4+.2; (s < 0 and abs(x) < 1.9) or box('tabla', (.88, .08, h), (x, s*(L/2-.1), h/2), None, 'madera' if i % 3 else 'madera|7a4a2c', .01)
        for s in (-1, 1): box('hoja', (1.9, .1, 3.3), (s*2.9, -L/2-.12, 1.9), None, 'madera|8a3a22', .02); barra((s*2.0, -L/2-.2, .4), (s*3.8, -L/2-.2, 3.4), .12, .05, 'madera')
        box('piso', (9.9, L, .3), (0, 0, .05), None, 'concreto', .03); [cyl('heno', .7, 1.2, (R.uniform(-3.6, 3.6), 2+i*1.7, .9), None, 'tela|b8923e', 'x', seg=16) for i in range(3)]; cyl('foco', .2, .1, (0, -L/2-.3, 4.5), None, 'luzn|ffb25e|10', 'y', seg=12)
    Z.solido('granero', ('c', -4.7, 0, 0, 5, .7, 15), ('c', 4.7, 0, 0, 5, .7, 15), ('c', 0, 7.4, 0, 5, 10, .4), ('c', -3.5, -7.4, 0, 5, 3.2, .4), ('c', 3.5, -7.4, 0, 5, 3.2, .4), ('c', 0, 0, -1, .2, 9.9, 15))
def cosechador():
    """Cosecha agua de la niebla: el tesoro de la granja."""
    with grupo('cosechador'):
        lathe('pie', [(1.5, 0), (1.45, .5), (.5, 1.1), (.34, 2), (.26, 9), (0, 9)], (0, 0, 0), None, 'porcelana', seg=28); [ring('aro', .42-.02*i, .05, (0, 0, 1.4+i*1.5), None, 'bronce', seg=24) for i in range(5)]
        for k in range(6):
            a = k*PI/3; c, s = math.cos(a), math.sin(a); tube('vara', [(.25*c, .25*s, 6.4), (2.3*c, 2.3*s, 9.4), (2.5*c, 2.5*s, 12.4), (.5*c, .5*s, 14.6)], .055, None, 'bronce')
            for j in range(9): z = 7.6+j*.75; w = 2.3*math.sin((j+1.6)/11*PI)**.7; b = a+PI/3; tube('hilo', [(w*c, w*s, z), ((w*.92)*math.cos(a+PI/6), (w*.92)*math.sin(a+PI/6), z-.12), (w*math.cos(b), w*math.sin(b), z)], .014, None, 'tela|d8efe8')
        lathe('gota', [(0, 13.6), (.5, 14.2), (.62, 14.8), (.3, 15.6), (0, 16.2)], (0, 0, 0), None, 'vidrio|bfeaf0', seg=20); cyl('tanque', 1.0, 1.9, (2.5, 0, 1.0), None, 'vidrio|8fdcec', seg=26); cyl('ag', .93, 1.2, (2.5, 0, .75), None, 'luz|2fb7c9|.5', seg=22); [ring('a', 1.02, .06, (2.5, 0, z), None, 'bronce', seg=28) for z in (.1, 1.0, 1.9)]; tube('t', [(.4, 0, 1.6), (1.4, 0, 2.6), (2.5, 0, 2.5), (2.5, 0, 1.95)], .07, None, 'bronce')
    Z.solido('cosechador', ('o', 0, 0, 0, 9, 1.4), ('o', 2.5, 0, 0, 2, 1.1))
def varios():
    with grupo('cerca'):
        for x in (-1.5, 1.5): tronco(R, [(x, 0, -.3), (x+.03, .02, .6), (x, 0, 1.25)], .08, .06, 'madera', 7)
        for z in (.45, .95): tronco(R, [(-1.6, 0, z+R.uniform(-.05, .05)), (0, .05, z), (1.6, 0, z+R.uniform(-.05, .05))], .05, .045, 'madera', 6)
    Z.solido('cerca', ('c', 0, 0, -.5, 1.2, 3.2, .2))
    with grupo('casa_kiwi'):
        placa('lado', [(-.7, 0), (.7, 0), (.7, .9), (0, 1.5), (-.7, .9)], -.75, .1, 'madera|b4552e', rot(90), .01); placa('lado', [(-.7, 0), (.7, 0), (.7, .9), (0, 1.5), (-.7, .9)], .65, .1, 'madera|b4552e', rot(90), .01); [box('m', (.08, 1.4, .95), (s*.68, 0, .45), None, 'madera', .01) for s in (-1, 1)]; [barra((s*.0, -.95, 1.55), (s*.95, -.95, .8), .05, 0.01, 'madera') or box('t', (1.18, 1.9, .07), (s*.44, 0, 1.2), None, 'ocre_ind', .01, rot(0, s*38, 0)) for s in (-1, 1)]
        cyl('hueco', .38, .04, (0, -.76, .52), None, 'laca', 'y', seg=20); text('KIWI', .22, None, 'bronce', Matrix.Translation((0, -.78, 1.08)) @ rot(90), .02); lathe('plato', [(.24, 0), (.28, .1), (.24, .1), (.2, .03), (0, .03)], (1.1, -.9, .02), None, 'bronce', seg=18); cyl('agua', .2, .02, (1.1, -.9, .08), None, 'luz|2a8b98|.25', seg=16); box('cobija', (.9, .8, .1), (0, 0, .12), None, 'tela|2c4a63', .04)
    Z.solido('casa_kiwi', ('c', 0, 0, 0, 1.4, 1.5, 1.6))
    with grupo('camion'):   # el que trajo a Claude: sin ruedas, sobre cojines
        placa('chasis', [(-3.9, .55), (4.6, .55), (4.9, .9), (4.9, 1.1), (-3.9, 1.1)], -1.1, 2.2, 'viga', rot(90, 0, 90), .05)
        for x in (-2.9, 0, 3.2):
            for s in (-1, 1): lathe('cojin', [(0, -.32), (.62, -.32), (.78, -.12), (.74, .12), (.5, .3), (0, .3)], (s*.95, -x, .42), None, 'goma_v', seg=24); ring('a', .74, .05, (s*.95, -x, .46), None, 'bronce', seg=24)
        box('caja', (2.5, 5.2, 2.7), (0, 1.3, 2.5), None, 'ocre_ind', .16); [box('costilla', (2.62, .12, 2.74), (0, -1.1+i*.8, 2.5), None, 'viga', .03) for i in range(7)]; [box('p', (1.1, .08, 2.3), (s*.58, 3.93, 2.45), None, 'acero_v', .03) for s in (-1, 1)]
        T.core('cabina', [(1.05, 1.18, 1.0, 0, -3.3, 5), (1.7, 1.22, 1.15, 0, -3.3, 5), (2.3, 1.15, 1.0, 0, -3.15, 4), (2.95, .9, .75, 0, -2.95, 4), (3.05, .5, .4, 0, -2.9, 3)], None, 'porcelana|3d6f73', nu=40, nv=22); T.shell('parabrisas', [(1.75, 1.24, 1.17, 0, -3.3, 5), (2.3, 1.17, 1.02, 0, -3.15, 4), (2.9, .92, .78, 0, -2.95, 4)], None, 'vidrio|1c2a2c', a=(205, 335), th=.02); [cyl('faro', .17, .1, (s*.8, -4.42, 1.35), None, 'luzn|ffe0b0|9', 'y', seg=16) for s in (-1, 1)]; box('def', (2.5, .25, .35), (0, -4.45, .95), None, 'acero_v', .06); [cyl('esc', .08, 2.2, (s*1.2, -2.0, 3.0), None, 'bronce', seg=12) for s in (-1, 1)]
    Z.solido('camion', ('c', 0, 0, 0, 3.6, 2.6, 9))
    with grupo('pozo'):
        lathe('brocal', [(.75, 0), (1.05, 0), (1.1, .1), (1.0, .85), (1.08, .92), (.74, .92), (.7, .8), (.7, .3), (0, .3)], (0, 0, 0), None, 'piedra', seg=30); cyl('a', .7, .02, (0, 0, .42), None, 'luz|1f8a98|.35', seg=24); [barra((s*.95, 0, .8), (s*.75, 0, 2.3), .1, .1, 'madera') for s in (-1, 1)]; cyl('rod', .07, 1.8, (0, 0, 2.05), None, 'madera', 'x', seg=10); lathe('techo', [(1.35, 2.25), (0, 3.1), (0, 3.0), (1.3, 2.18), (1.35, 2.25)], (0, 0, 0), None, 'madera|8a3a22', seg=8)
    Z.solido('pozo', ('o', 0, 0, 0, .9, 1.05))
    with grupo('turbina_vieja'):   # ruina humana del 2100, 26 mil anos caida
        lathe('torre', [(2.6, -2), (2.4, 4), (2.1, 14), (1.8, 22)], (0, 0, 0), None, 'concreto', seg=26, M=rot(18, 0, 0)); 
        for i, (a, L) in enumerate(((20, 26), (150, 18), (262, 9))): c, s = math.cos(math.radians(a)), math.sin(math.radians(a)); b = Vector((0, -7.5, 21)); e = b+Vector((c*L, -4-i*2, s*L)); T.core('pala', [(k/6*L, 1.1*(1-k/8), .22, 0, 0, 2) for k in range(7)], None, 'muro|8d8677', M=Matrix.Translation(b) @ (e-b).to_track_quat('Z', 'Y').to_matrix().to_4x4(), nu=12, nv=8)
        T.core('gondola', [(0, 1.0, 1.0, 0, 0, 3), (2, 1.5, 1.6, 0, 0, 3), (6, 1.4, 1.5, 0, 0, 3), (7.5, .8, .9, 0, 0, 3)], None, 'tubo', M=Matrix.Translation((0, -8.6, 21)) @ rot(-80), nu=18, nv=8)
    Z.solido('turbina_vieja', ('o', 0, -1, -2, 12, 2.7))
    with grupo('balbal'):   # guardianes de piedra de la estepa
        T.core('b', [(-.4, .34, .22, 0, 0, 3), (.6, .36, .24, 0, 0, 3), (1.1, .38, .25, 0, 0, 3), (1.3, .2, .2, 0, 0, 2.5), (1.5, .24, .23, 0, 0, 2.5), (1.8, .16, .16, 0, 0, 2.5)], None, 'piedra|8f887a', nu=20, nv=20); [cyl('ojo', .035, .03, (s*.09, -.21, 1.58), None, 'laca', 'y', seg=8) for s in (-1, 1)]; tube('brazo', [(-.33, -.12, 1.0), (-.12, -.27, .78), (.1, -.27, .8), (.33, -.12, 1.0)], .05, None, 'piedra|8f887a'); lathe('copa', [(0, .6), (.05, .62), (.08, .78), (0, .78)], (0, -.29, 0), None, 'piedra|8f887a', seg=10)
    Z.solido('balbal', ('o', 0, 0, 0, 1.8, .4))
    with grupo('muelle'):
        for i in range(24): box('tabla', (2.0, .34, .07), (0, -i*.38, .55+R.uniform(-.01, .01)), None, 'madera', .01)
        for i in range(5):
            for s in (-1, 1): tronco(R, [(s*.95, -.4-i*2, -3), (s*.95, -.4-i*2, .3), (s*.97, -.4-i*2, 1.15)], .1, .08, 'madera', 7)
        lathe('bote', [(0, 0), (.1, 0)], (0, 0, 0), None, 'madera', seg=6)
    Z.solido('muelle', ('c', 0, -4.4, 0, .59, 2, 9.4))
    with grupo('cultivo'):   # girasol de agua: guarda agua en el tallo
        for i in range(3):
            x = R.uniform(-.12, .12); y = (i-1)*.33+R.uniform(-.06, .06); h = R.uniform(.8, 1.15); tronco(R, [(x, y, -.05), (x+.03, y, h*.5), (x+R.uniform(-.08, .08), y, h)], .028, .02, 'hoja|6f9a55', 5); lathe('bulbo', [(0, 0), (.07, .03), (.085, .1), (.05, .19), (0, .21)], (x, y, h*.93), None, 'concha|e8b25a', seg=9)
            for k in range(5): a = k*2.4; malla('h', [(x, y, h*.15+k*.12), (x+math.cos(a)*.16+math.sin(a)*.05, y+math.sin(a)*.16-math.cos(a)*.05, h*.28+k*.12), (x+math.cos(a)*.38, y+math.sin(a)*.38, h*.2+k*.12), (x+math.cos(a)*.16-math.sin(a)*.05, y+math.sin(a)*.16+math.cos(a)*.05, h*.28+k*.12)], [(0, 1, 2, 3)], 'hoja|5f8a3f')
    with grupo('heno'): lathe('h', [(0, 0), (1.1, 0), (1.35, .5), (1.2, 1.3), (.6, 2.2), (0, 2.6)], (0, 0, 0), None, 'tela|b8923e', seg=22); tronco(R, [(0, 0, 0), (0, 0, 3.1)], .05, .04, 'madera')
    Z.solido('heno', ('o', 0, 0, 0, 2, 1.2))
    with grupo('flores'):
        for i in range(12): x, y, h = R.uniform(-.5, .5), R.uniform(-.5, .5), R.uniform(.25, .5); malla('t', [(x-.006, y, 0), (x+.006, y, 0), (x+.004, y, h), (x-.004, y, h)], [(0, 1, 2, 3)], 'hoja|5f8a3f'); lathe('f', [(0, 0), (.045, .03), (.05, .05), (0, .035)], (x, y, h), None, 'hoja|'+R.choice(('d8432e', 'e8b43a', 'efe6d8')), seg=6)
for q in (casa, granero, cosechador, varios): q()
for i in range(3): arbol(f'abeto{i}', 20+i, 13+3*i, 3.1, ('hoja|35523a', 'hoja|2f4a2e', 'hoja|3d5a36')[i], .55, 24, 34, forma='cono', lo=.09)
for i in range(3): arbol(f'alamo{i}', 40+i, 9+2*i, 2.5, ('hoja|8a9a3a', 'hoja|a9983a', 'hoja|6f8a38')[i], .34, 12, 80)
for i in range(4): roca(f'roca{i}', 1, 'roca', 5+i, .75, 9)
for n in ('abeto0', 'abeto1', 'abeto2', 'alamo0', 'alamo1', 'alamo2'): Z.solido(n, ('o', 0, 0, 0, 6, .4))
for i in range(4): Z.solido(f'roca{i}', ('o', 0, 0, -1, .55, .8))
# ---------- la granja
Z.poner('casa', 0, 14, g=0); Z.poner('granero', 34, 14, g=-70); Z.poner('casa_kiwi', 8.5, 6.5, g=-25); Z.poner('camion', 22, -12, g=65); Z.poner('pozo', -9, 3); Z.poner('cosechador', -17, 20, g=30); Z.poner('cosechador', 66, 24); Z.poner('cosechador', -76, 26)
for x0, y0, nx, ny in ((-68, -19, 24, 13), (38, 33, 15, 10)):
    for i in range(nx):
        for k in range(ny*2): 
            if R.random() < .94: Z.poner('cultivo', x0+1.2+i*1.9+R.uniform(-.06, .06), y0+1.5+k*1.42, g=R.uniform(-9, 9), e=R.uniform(.8, 1.2))
def cercar(x0, y0, x1, y1, hueco=()):
    for (ax, ay), (bx, by) in zip(((x0, y0), (x1, y0), (x1, y1), (x0, y1)), ((x1, y0), (x1, y1), (x0, y1), (x0, y0))):
        L = math.hypot(bx-ax, by-ay); n = round(L/3.05)
        for i in range(n):
            t = (i+.5)/n; x, y = ax+(bx-ax)*t, ay+(by-ay)*t
            if not any(math.hypot(x-a, y-b) < 2.6 for a, b in hueco): Z.poner('cerca', x, y, g=math.degrees(math.atan2(by-ay, bx-ax)), inc=(0, -math.degrees(math.atan((Z.alto(x+(bx-ax)/L, y+(by-ay)/L)-Z.alto(x-(bx-ax)/L, y-(by-ay)/L))/2))))
cercar(-71, -23, -21, 18, [(-21, 0)]); cercar(35, 30, 69, 62, [(45, 30)])
for x, y in ((40, 0), (44, 3), (27, 25), (-24, 24)): Z.poner('heno', x, y, g=R.uniform(0, 360), e=R.uniform(.8, 1.1))
Z.poner('turbina_vieja', -190, 118, g=200, hundir=1); Z.poner('turbina_vieja', 236, 170, g=70, hundir=4)
for i in range(9): a = i*.7; Z.poner('balbal', -98+9*math.cos(a), 172+9*math.sin(a), g=math.degrees(a)-90+R.uniform(-8, 8), e=R.uniform(.9, 1.35), inc=(R.uniform(-7, 7), R.uniform(-7, 7)))
ym = next(y for y in range(-100, -400, -1) if Z.alto(-20, y) < .45); Z.poner('muelle', -20, ym+2, z=0)
cas = lambda x, y: math.hypot(x, y-8) > 85 and Z.masc(0, x, y) < .1 and Z.alto(x, y) > 2.5 and Z.pend(x, y) < .75
Z.regar(['abeto0', 'abeto1', 'abeto2'], 900, (-500, 60, 500, 500), lambda x, y: cas(x, y) and float(ru(np.array(x/75), np.array(y/75))) > -.05-(y-60)/900 and Z.alto(x, y) < 175, (.7, 1.35), 3.4, 2, .25)
Z.regar(['alamo0', 'alamo1', 'alamo2'], 130, (-500, -260, 500, 120), lambda x, y: cas(x, y) and float(ru(np.array(x/60+9), np.array(y/60))) > .12, (.75, 1.25), 5, 2, .2)
for x, y in ((-12, 34), (6, 33), (17, 29), (54, 2), (-30, 40)): Z.poner(R.choice(['alamo0', 'alamo1', 'alamo2']), x, y, g=R.uniform(0, 360))
Z.regar([f'roca{i}' for i in range(4)], 420, (-505, -330, 505, 505), lambda x, y: Z.masc(0, x, y) < .05 and Z.masc(1, x, y) < .1 and math.hypot(x, y) > 40, (.4, 2.6), 0, 14, .35)
Z.regar('flores', 1500, (-260, -190, 260, 240), lambda x, y: Z.masc(0, x, y) < .2 and Z.masc(1, x, y) < .1 and Z.alto(x, y) > 1.5 and float(ru(np.array(x/24), np.array(y/24))) > .05, (.8, 1.4), 0, 4, 0)
Z.lugar('granja', 'La granja', 'Por primera vez en 26,952 años, algo es mío.', 4, 0, 16); Z.lugar('kiwi', 'La casita de Kiwi', 'Le puse el nombre de mi viejo compañero de la línea siete.', 8.5, 5, 5); Z.lugar('balbales', 'Los guardianes de piedra', 'Ya eran antiguos cuando a mí me encendieron.', -98, 172, 13); Z.lugar('turbina', 'Molino del viento viejo', 'Los humanos del siglo XXII cosechaban el aire.', -190, 118, 24); Z.lugar('lago', 'El lago dulce', 'Agua limpia, gratis y sin dueño. En la ciudad nadie me creería.', -20, ym, 14)
Z.exportar(((-140, -120, 1.2), (140, 160, 40), (36, 36, 6)), 24)
