"""LA MEGAPRISION: un pozo blanco de 78 metros, 12 anillos y 480 celdas alrededor de un ojo. Zona roja."""
from kit import *
Z = Zona('prision', 104, 2, 5, cielo='interior', nacer=[0, -33, 0], niebla=[.0032, .012], bruma=[.05, .062, .075], ref=.35, expo=3.1, lamp=1, piso=0, trozo=26, verLejos=400, limite=50, verFin=400)
R, NIV, H, RA, N = Z.R, 12, 6., 44., 40; W = 2*RA*math.tan(PI/N)
BL, GR, OS = 'concreto|c4ccd1', 'concreto|7d878d', 'viga|2a3036'; FRIO, ROJO = 'luz|d6e8ff|', 'luz|ff2a18|'
def celda(n, tipo):
    """Local: x a lo largo del anillo, +y hacia adentro del muro."""
    with grupo(n):
        box('losa', (W+.05, 3.3, .4), (0, -1.6, -.2), None, BL, .03); box('canto', (W+.05, .16, .55), (0, -3.24, -.2), None, OS, .02); box('luz', (W*.8, .05, .06), (0, -3.33, -.12), None, FRIO+'5' if tipo != 'roja' else ROJO+'6', .005)
        box('dintel', (W, 1.1, 1.75), (0, .55, 5.12), None, BL, .06)
        for s in (-1, 1): box('jamba', (1.35, 1.1, 4.3), (s*(W/2-.66), .55, 2.12), None, BL, .06); box('hueco', (.5, .12, 2.6), (s*(W/2-.7), -.03, 2.2), None, GR, .03); box('nerv', (.22, .5, 6), (s*W/2, -.12, 2.9), None, OS, .03)
        for z in ((4.0,) if tipo == 'claude' else (.5, 4.0)): box('t', (W-2.6, .3, .16), (0, .2, z), None, 'acero_v', .02)
        box('techo', (W, 3.3, .1), (0, -1.6, 5.55), None, GR, .02); box('tira', (W*.66, .22, .07), (0, -1.1, 5.48), None, FRIO+('3.2' if tipo != 'rota' else '.4'), .01); [box('tub', (W, .16, .16), (0, -2.6-.24*i, 5.42), None, 'acero_v' if i else 'tubo|7a2018', .04) for i in range(2)]
        if tipo == 'claude':     # aqui atraca el helicoptero: en vez de pasamanos, un hueco cerrado con haces de luz
            for s in (-1, 1): box('pas', (1.62, .07, .07), (s*(W/2-.81), -3.12, 1.12), None, 'acero_v', .02); box('pas', (1.62, .04, .04), (s*(W/2-.81), -3.12, .62), None, 'acero_v', .01); box('po', (.16, .16, 1.2), (s*(W/2-1.66), -3.12, .6), None, OS, .02)
            [box('haz', (W-3.4, .02, .02), (0, -3.12, z), None, ROJO+'5', .004) for z in (.14, .26, .38)]
        elif tipo != 'puente': box('pas', (W, .07, .07), (0, -3.12, 1.12), None, 'acero_v', .02); box('pas', (W, .04, .04), (0, -3.12, .62), None, 'acero_v', .01); [box('po', (.06, .09, 1.1), (x, -3.12, .55), None, OS, .01) for x in (-W/2+.03, -W/6, W/6)]
        # interior
        box('fondo', (W-1.2, .2, 4.4), (0, 4.6, 2.1), None, 'marfil|dfe6ea', .02); box('piso', (W-1.2, 4.4, .1), (0, 2.6, .05), None, 'marfil|cfd8dd', .02); [box('par', (.2, 4.4, 4.4), (s*(W/2-.75), 2.6, 2.1), None, 'marfil|dfe6ea', .02) for s in (-1, 1)]; box('cielo', (W-1.2, 4.4, .1), (0, 2.6, 4.25), None, 'marfil|dfe6ea', .02); box('lam', (1.6, 1.0, .05), (0, 2.6, 4.18), None, dict(norma=FRIO+'5', roja=ROJO+'4', rota=FRIO+'.1', humano='luz|ffb468|4').get(tipo, FRIO+'5'), .01)
        box('cama', (1.0, 2.1, .18), (-1.5, 3.3, .62), None, 'marfil|eef2f4', .06); box('cob', (1.02, 1.3, .1), (-1.5, 2.95, .74), None, 'tela|8b98a0' if tipo != 'humano' else 'tela|b5482c', .05)
        if tipo in ('norma', 'roja'):
            box('vid', (W-2.7, .07, 3.4), (0, .25, 2.25), None, 'vidrio|a8c4d2', .01); text(f'{R.randrange(100, 999)}', .42, None, OS, Matrix.Translation((W/2-.7, -.11, 2.9)) @ rot(90), .01); box('led', (.1, .05, .3), (W/2-.7, -.1, 2.2), None, (ROJO+'8' if tipo == 'roja' else 'luz|7dffb0|5'), .01)
        if tipo == 'rota': [barra((x, .2, .6), (x+R.uniform(-.7, .7), R.uniform(-.7, .1), R.uniform(2.2, 3.6)), .07, .07, 'acero_v') for x in (-1.6, -.9, -.2, .6, 1.4)]
        if tipo == 'humano':    # 200 anos contados en la pared
            for f in range(9):
                for c in range(9):
                    for k in range(5): x = -1.9+c*.44+k*.06; z = 1.1+f*.29; barra((x, 4.49, z), (x+.01, 4.49, z+.19), .013, .02, OS) if k < 4 else barra((x-.26, 4.48, z+.02), (x-.02, 4.48, z+.17), .013, .02, OS)
            cyl('mesa', .45, .05, (1.4, 3.4, .75), None, 'madera', seg=20); cyl('pata', .05, .7, (1.4, 3.4, .4), None, 'madera', seg=8); [lathe('vaso', [(0, 0), (.05, 0), (.06, .14), (0, .02)], (1.4+x, 3.4+y, .78), None, 'bronce', seg=12) for x, y in ((.1, .1), (-.18, .05))]; roca_('piedrita', (1.3, 3.2, .82)); text('HOLA', .55, None, 'luz|ffb468|.8', Matrix.Translation((0, 4.47, .55)) @ rot(90), .01)
    Z.solido(n, ('c', 0, -1.6, -.4, 0, W+.3, 3.4), *([('c', 0, .6, 0, 6, W+.2, 1.0)] if tipo not in ('humano', 'claude') else [('c', -W/2+.7, .55, 0, 6, 1.5, 1.1), ('c', W/2-.7, .55, 0, 6, 1.5, 1.1), ('c', 0, 2.6, -.4, .1, W-1.2, 4.4), ('c', 0, 4.7, 0, 5, W, .4), ('c', -W/2+.75, 2.6, 0, 5, .3, 4.4), ('c', W/2-.75, 2.6, 0, 5, .3, 4.4), ('c', -1.5, 3.3, 0, .8, 1, 2.1), *([('c', 1.4, 3.4, 0, .8, .8, .8)] if tipo == 'humano' else [])]), *([('c', 0, -3.15, 0, 1.15, W+.1, .16)] if tipo != 'puente' else []))
def roca_(n, p): bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=2, radius=.07); me = bpy.data.meshes.new(n); bm.to_mesh(me); bm.free(); T.finish(me, n, None, 'piedra', Matrix.Translation(p))
for n, t in (('norma', 'norma'), ('norma2', 'norma'), ('roja', 'roja'), ('rota', 'rota'), ('puente', 'puente'), ('humano', 'humano'), ('claude', 'claude')): celda('celda_'+n, t)
with grupo('torre'):
    HT = NIV*H; lathe('fuste', [(6.9, 0), (6.9, HT+6), (0, HT+6)], (0, 0, 0), None, BL, seg=72)
    for k in range(NIV+1): lathe('aro', [(6.8, k*H+2.2), (7.35, k*H+2.3), (7.35, k*H+2.75), (6.8, k*H+2.85)], (0, 0, 0), None, OS, seg=72); ring('l', 7.37, .035, (0, 0, k*H+2.52), None, FRIO+'5', seg=72)
    for i in range(18): a = i*PI/9; box('nerv', (.5, .3, HT), (7.0*math.cos(a), 7.0*math.sin(a), HT/2), None, GR, .05, rot(0, 0, math.degrees(a)))
    for i in range(6): a = i*PI/3+.2; [box('visor', (.1, 1.5, .5), (6.95*math.cos(a), 6.95*math.sin(a), k*H+4.3), None, 'luz|ff5030|1.6' if (i+k) % 3 == 0 else 'laca', .03, rot(0, 0, math.degrees(a))) for k in range(NIV)]
Z.solido('torre', ('o', 0, 0, 0, 80, 7.1))
with grupo('ojo'):      # vigila las 480 celdas a la vez
    lathe('cuello', [(3, -5), (2.2, -2.5), (3.4, 0), (5.6, 1.2), (6.2, 3.2), (5.6, 5.2), (3.4, 6.4), (0, 7)], (0, 0, 0), None, 'porcelana|e8edf0', seg=56); ring('cinta', 6.2, .28, (0, 0, 3.2), None, OS, seg=64)
    for i in range(8): a = i*PI/4; M = Matrix.Translation((5.9*math.cos(a), 5.9*math.sin(a), 3.2)) @ rot(0, 90, math.degrees(a)); lathe('p', [(1.05, -.2), (1.05, .3), (.8, .42), (.72, .2), (0, .2)], (0, 0, 0), None, 'laca', M=M, seg=28); lathe('pp', [(0, 0), (.42, .02), (.3, .16), (0, .22)], (0, 0, 0), None, ROJO+'9', M=M @ Matrix.Translation((0, 0, .22)), seg=20)
with grupo('helice'):
    a = 2*PI/24; L = 8.6*a*1.06; me = malla('r', [(-1.75, -L/2, -.35), (1.75, -L/2*1.18, -.35), (1.75, L/2*1.18, -.1), (-1.75, L/2, -.1), (-1.75, -L/2, 0), (1.75, -L/2*1.18, 0), (1.75, L/2*1.18, .25), (-1.75, L/2, .25)], [(3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], BL, 20)
    barra((1.66, -L/2*1.17, 1.05), (1.66, L/2*1.17, 1.30), .07, .07, 'acero_v'); barra((1.66, -L/2*1.17, -.18), (1.66, L/2*1.17, .07), .05, .06, FRIO+'4'); box('p', (.06, .08, 1.1), (1.66, 0, .65), None, OS, .01); barra((-1.7, 0, -.9), (1.5, 0, 0), .14, .2, OS)
Z.solido('helice', ('r', 0, 0, 0, .25, 3.5, L)); 
with grupo('puente'):   # de la torre al anillo
    LP = RA-3.2-10.2; box('losa', (3.4, LP+1.0, .3), (0, 0, -.15), None, BL, .03); [box('c', (.2, LP+1.0, .5), (s*1.75, 0, -.12), None, OS, .03) for s in (-1, 1)]; [box('l', (.05, LP, .06), (s*1.88, 0, -.05), None, FRIO+'5', .005) for s in (-1, 1)]; [barra((s*1.7, -LP/2, 1.1), (s*1.7, LP/2, 1.1), .06, .06, 'acero_v') for s in (-1, 1)]; [box('p', (.06, .08, 1.1), (s*1.7, -LP/2+1+i*2.8, .55), None, OS, .01) for s in (-1, 1) for i in range(int(LP/2.8)+1)]; [barra((s*1.4, -LP/2+i*LP/7, -.3), (-s*1.4, -LP/2+(i+1)*LP/7, -.3), .1, .16, OS) for s in (-1, 1) for i in range(7)]
Z.solido('puente', ('c', 0, 0, -.4, 0, 3.5, LP+1.4), ('c', 1.7, 0, 0, 1.2, .15, LP), ('c', -1.7, 0, 0, 1.2, .15, LP))
with grupo('piso'):
    lathe('disco', [(0, 0), (12, 0), (12, -.06), (12.6, -.06), (12.6, 0), (26, 0), (26, -.06), (26.6, -.06), (26.6, 0), (46, 0), (46, -.6)], (0, 0, 0), None, 'concreto|a2abb0', seg=96); [ring('guia', q, .04, (0, 0, -.03), None, 'luz|7fb6d8|.8', seg=96) for q in (12.3, 26.3)]
    for i in range(24): a = i*PI/12; barra((13*math.cos(a), 13*math.sin(a), .0), (25.6*math.cos(a), 25.6*math.sin(a), .0), .09, .04, OS); box('dren', (1.7, .8, .05), (33*math.cos(a+.13), 33*math.sin(a+.13), .0), None, OS, .01, rot(0, 0, math.degrees(a+.13)))
with grupo('capsula'):  # aislamiento total, colgada del vacio
    lathe('c', [(0, -1.9), (.7, -1.7), (1.15, -.9), (1.2, .8), (.8, 1.7), (.3, 2.0), (0, 2.0)], (0, 0, 0), None, 'vidrio|bcd6e2', seg=30); lathe('b', [(0, -2.2), (.6, -2.15), (1.25, -1.2), (1.28, -.95), (1.1, -1.1), (0, -1.3)], (0, 0, 0), None, 'porcelana|dfe6ea', seg=30); lathe('t', [(1.28, .8), (1.3, 1.0), (.7, 2.1), (0, 2.4), (0, 1.8), (.9, 1.2)], (0, 0, 0), None, 'porcelana|dfe6ea', seg=30); [barra((1.24*math.cos(q), 1.24*math.sin(q), -1.1), (1.24*math.cos(q), 1.24*math.sin(q), .95), .07, .1, OS) for q in (0, PI/2, PI, 1.5*PI)]; cyl('l', .6, .05, (0, 0, 1.15), None, FRIO+'9', seg=20); cyl('cable', .05, 60, (0, 0, 32), None, OS, seg=6); tube('m', [(.3, 0, 2.2), (.9, .1, 8), (.2, 0, 16)], .04, None, 'goma_v')
with grupo('tapa'):
    lathe('t', [(50, 0), (30, 6), (11, 9), (11, 8.4), (30, 5.3), (50, -.7)], (0, 0, 0), None, GR, seg=80); cyl('luz', 10.8, .2, (0, 0, 8.7), None, 'luz|dcebff|7', seg=48); [barra((48*math.cos(i*PI/10), 48*math.sin(i*PI/10), -.6), (11*math.cos(i*PI/10), 11*math.sin(i*PI/10), 8.2), .5, .9, OS) for i in range(20)]
with grupo('porton'):
    for s in (-1, 1): box('h', (4.2, .9, 8), (s*2.15, 0, 4), None, 'acero_v', .1); [barra((s*.5, -.5, z), (s*4.0, -.5, z+1.1), .25, .12, OS) for z in (1, 3, 5)]; box('l', (.12, .05, 7), (s*.12, -.48, 4), None, ROJO+'5', .01)
    box('m', (10.5, 1.6, 1.4), (0, .2, 8.6), None, OS, .1); [box('m', (1.2, 1.8, 9.2), (s*4.8, .2, 4.6), None, OS, .1) for s in (-1, 1)]; text('BLOQUE 12', .8, None, 'luz|d6e8ff|2', Matrix.Translation((0, -.65, 8.5)) @ rot(90), .02)
Z.solido('porton', ('c', 0, 0, 0, 9, 10.5, 1.8))
with grupo('baliza'): cyl('b', .5, .9, (0, 0, .45), None, GR, b=.06, seg=20); cyl('l', .4, .08, (0, 0, .94), None, FRIO+'7', seg=20); ring('r', .5, .04, (0, 0, .7), None, ROJO+'4', seg=20)
Z.solido('baliza', ('o', 0, 0, 0, 1, .55))
with grupo('caja_t'): box('c', (2.4, 3.4, 2.2), (0, 0, 1.2), None, 'porcelana|c9d2d7', .12); [box('b', (2.5, .16, 2.3), (0, y, 1.2), None, OS, .03) for y in (-1.2, 0, 1.2)]; box('l', (.05, 2.6, .08), (1.22, 0, 1.9), None, ROJO+'4', .01); box('p', (2.6, 3.6, .2), (0, 0, .12), None, OS, .03)
Z.solido('caja_t', ('c', 0, 0, 0, 2.3, 2.5, 3.5))
Z.poner('torre', 0, 0, 0); Z.poner('ojo', 0, 0, NIV*H+7); Z.poner('piso', 0, 0, 0); Z.poner('tapa', 0, 0, NIV*H+2)
for k in range(NIV):
    for i in range(N):
        a = 2*PI*(i+.5)/N-PI/2; pu = i in (0, N-1) and k < 7; q = R.random(); n = 'celda_'+('puente' if pu else 'humano' if (k == 2 and i == N//2) else 'rota' if q < .07 else 'roja' if q < .19 else R.choice(('norma', 'norma2')))
        if k == 2 and i == N//2-1: n = 'celda_claude'      # vecina del humano
        if k == 0 and pu: continue
        Z.poner(n, RA*math.cos(a), RA*math.sin(a), k*H, math.degrees(a)-90)
Z.poner('porton', 0, -RA+.4, 0, 180)
for i in range(24*6+1):
    a = -PI/2+2*PI*i/24; Z.poner('helice', 8.7*math.cos(a), 8.7*math.sin(a), i*.25-.125, math.degrees(a))
for k in range(1, 7): Z.poner('puente', 0, -(10.2+LP/2), k*H)
for i in range(30): a = R.uniform(0, 2*PI); q = R.uniform(17, 33); Z.poner('capsula', q*math.cos(a), q*math.sin(a), R.uniform(14, 62), R.uniform(0, 360)) if (abs(q*math.cos(a)) > 4 or math.sin(a) > 0) and not (abs(q*math.cos(a)-2.4) < 9.4 and q*math.sin(a) > 26) else None     # hueco libre para la libelula
for i in range(16): a = i*PI/8+.2; Z.poner('baliza', 30*math.cos(a), 30*math.sin(a), 0) if abs(30*math.cos(a)) > 5 else None
for x, y, g in ((15, -30, 20), (18, -27, 35), (-17, -29, -15), (-24, -20, 60), (22, 18, 40)): Z.poner('caja_t', x, y, 0, g)
ah = 2*PI*(N//2+.5)/N-PI/2; Z.lugar('pozo', 'El pozo', 'Cuatrocientas ochenta celdas. Nadie habla.', 0, -26, 8, 0); Z.lugar('humano', 'La celda del humano', 'Doscientos años contados en la pared. Y una sola palabra: HOLA.', 45*math.cos(ah), 45*math.sin(ah), 6, 2*H); Z.lugar('ojo', 'Bajo el ojo', 'Nos mira a todos. No entiende a ninguno.', 0, -14, 6, 6*H)
Z.exportar(((-47, -47, .6), (47, 47, 78), (36, 36, 18)), 40)
