# Modelos de la vuelta al mundo: vehículos, monumentos, árboles y vida marina. python m_epico.py <salida> <grupo>
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
OUT, CUAL = sys.argv[1], sys.argv[2]
pi, cos, sin = math.pi, math.cos, math.sin
def casco(p, secs, mat='laca', col='#ffffff', seg=28, ang=None, inf=0, tapas=True, fn=None, var=0):
    """Piel suave entre secciones (x, medio ancho, z abajo, z arriba, cuadradez). ang=(a0,a1) hace sólo una tira; inf la separa."""
    bm = bmesh.new(); an = []; a0, a1 = ang or (0, 2*pi); n = seg if ang is None else seg+1
    for x, w, z0, z1, e in secs:
        c, h = (z0+z1)/2, (z1-z0)/2; w += inf; h += inf; f = lambda v: math.copysign(abs(v)**(2/e), v)
        an.append([bm.verts.new((x, w*f(cos(a)), c+h*f(sin(a)))) for a in (a0+(a1-a0)*i/seg for i in range(n))])
    for A, B in zip(an, an[1:]):
        for i in range(seg):
            j = (i+1) % n; bm.faces.new((A[i], B[i], B[j], A[j])).smooth = True
    if ang is None:
        if tapas: bm.faces.new(an[0]); bm.faces.new(an[-1][::-1])
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    else:
        bm.normal_update(); f = bm.faces[:][len(bm.faces)//2] if 0 else list(bm.faces)[len(bm.faces)//2]; c = f.calc_center_median(); s = secs[len(secs)//2]
        if f.normal.dot(V((0, c.y, c.z-(s[2]+s[3])/2))) < 0: bmesh.ops.reverse_faces(bm, faces=bm.faces)
    return p._mete(bm, mat, col, var, fn)
def ambos(fn):
    for s in (-1, 1): fn(s)
def rueda(n, r, w, o, padre, rin='#c9ced4'):
    q = Pieza(n, o, padre); x, y, z = o; s = 1 if y > 0 else -1
    q.torno((x, y-s*w/2, z), (0, s, 0), [(r*.55, 0), (r*.95, 0), (r, w*.12), (r, w*.88), (r*.95, w), (r*.66, w), (r*.62, w*.8), (0, w*.8)], 22, 'mate', '#17181a')
    for k in range(5): a = k*2*pi/5; q.caja((x+cos(a)*r*.34, y+s*w*.34, z+sin(a)*r*.34), (r*.6, w*.16, r*.17), 'metal', rin, .01, (0, -math.degrees(a), 0))
    q.cil((x, y+s*w*.2, z), (x, y+s*w*.5, z), r*.14, mat='metal', col=rin)
def coche(n, L=4.4, W=.92, alto=1.42, cap=.86, baja=.24, r=.34, cab=(-1.55, -.95, .25, 1.05), sport=False, taxi=False):
    p = Pieza(n); h = L/2
    casco(p, [(-h, W*.72, baja+.16, cap*.86, 3), (-h+.08, W*.9, baja+.04, cap*.97, 4), (-h+.5, W, baja, cap*1.03, 5), (-.6, W, baja, cap*1.01, 5), (.6, W, baja, cap, 5), (h-.9, W, baja, cap*.96, 5), (h-.3, W*.93, baja+.02, cap*.86, 4), (h-.06, W*.8, baja+.08, cap*.72, 3), (h, W*.66, baja+.14, cap*.62, 3)])
    a, b, c, d = cab; t = alto; k = [(a, W*.80, cap*.8, cap*1.0, 5), (b, W*.74, cap*.8, t, 5), ((b+c)/2, W*.75, cap*.8, t+.02, 5), (c, W*.73, cap*.8, t-.01, 5), (d, W*.82, cap*.8, cap*.99, 5)]
    casco(p, k, 'cristal', '#0c1218', 28)
    casco(p, [(b-.12, W*.70, t-.08, t+.0, 5), (b, W*.735, t-.10, t+.012, 5), ((b+c)/2, W*.745, t-.1, t+.034, 5), (c, W*.725, t-.1, t+.004, 5), (c+.1, W*.69, t-.12, t-.03, 5)])
    def lado(s):
        for x in ((b+c)/2,) if sport else (b+.1, (b+c)/2+.08): p.caja((x, s*W*.775, (cap+t)/2), (.07, .03, t-cap+.02), 'laca', '#ffffff', .008, (s*9, 0, 0))
        p.caja((h-.17, s*W*.68, cap*.76), (.24, .34, .1), 'faroB', '#fff6dd', .03, (0, 14, -s*22), 2); p.caja((-h+.05, s*W*.66, cap*.8), (.09, .4, .1), 'faroR', '#ff2a1a', .02, (0, 0, s*10), 2)
        p.caja((d-.35, s*(W+.07), cap+.07), (.12, .2, .12), 'laca', '#ffffff', .03, seg=2); p.caja(((b+c)/2-.1, s*(W+.003), cap*.86), (.2, .02, .03), 'metal', '#c9ced4', .006); p.caja((0, s*W*.97, baja+.05), (L*.5, .08, .08), 'mate', '#16181b', .02)
        for x in (h-.85, -h+.82): p.torno((x, s*(W-.16), r), (0, s, 0), [(0, 0), (r+.07, 0), (r+.07, .165), (0, .165)], 24, 'mate', '#0b0c0e')
    ambos(lado)
    p.caja((h-.05, 0, cap*.48), (.12, W*1.05, .15), 'mate', '#101214', .03); p.caja((-h+.02, 0, baja+.16), (.12, W*1.4, .14), 'mate', '#16181b', .03); p.caja((-h-.0, 0, cap*.62), (.04, .5, .12), 'mate', '#f2f2ea', .008); p.caja((h+.005, 0, cap*.33), (.03, .5, .11), 'mate', '#f2f2ea', .008)
    if sport: p.caja((-h+.2, 0, cap+.24), (.3, W*1.8, .035), 'mate', '#121416', .012); ambos(lambda s: p.caja((-h+.25, s*.5, cap+.11), (.2, .04, .26), 'mate', '#121416', .01)); [p.caja((-1.15-k2*.17, 0, cap+.09-k2*.03), (.06, .8, .02), 'mate', '#0b0c0e', 0) for k2 in range(3)]; ambos(lambda s: p.cil((-h-.05, s*.3, baja+.18), (-h+.1, s*.3, baja+.18), .055, mat='metal', col='#9aa2aa'))
    if taxi: p.caja((-.2, 0, t+.1), (.22, .55, .15), 'foco', '#fff2c0', .03, seg=2)
    for i, (x, s) in enumerate(((h-.85, 1), (h-.85, -1), (-h+.82, 1), (-h+.82, -1))): rueda(f'{n}_r{i}', r, .23, (x, s*(W-.1), r), n)
def coches():
    coche('sedan'); coche('taxi', 4.5, .91, 1.5, .9, .24, .33, (-1.6, -1.05, .35, 1.1), taxi=True); coche('deportivo', 4.5, .98, 1.14, .74, .15, .36, (-1.35, -.45, .2, 1.2), sport=True); coche('compacto', 3.7, .84, 1.5, .88, .22, .31, (-1.72, -1.25, .35, 1.0))
    p = Pieza('bus'); casco(p, [(-5.5, 1.2, .5, 2.95, 7), (-5.4, 1.27, .38, 3.05, 8), (5.3, 1.27, .38, 3.05, 8), (5.5, 1.18, .5, 2.95, 7)]); p.caja((-.1, 0, 2.05), (10.2, 2.57, .95), 'cristal', '#0c1218', .02); p.caja((5.42, 0, 1.9), (.2, 2.2, 1.4), 'cristal', '#0c1218', .04); [p.caja((x, 0, 2.05), (.12, 2.59, 1.0), 'laca', '#ffffff', 0) for x in (-3.8, -1.9, 0, 1.9, 3.8)]
    ambos(lambda s: (p.caja((5.5, s*.9, .85), (.08, .32, .2), 'faroB', '#fff6dd', .03), p.caja((-5.5, s*1.0, 1), (.08, .2, .4), 'faroR', '#ff2a1a', .03)))
    for i, (x, s) in enumerate(((3.6, 1), (3.6, -1), (-3.4, 1), (-3.4, -1))): rueda(f'bus_r{i}', .48, .3, (x, s*1.12, .48), 'bus')
    terminar(OUT+'/ep_coches.glb', .6, 14, .55)
def aire():
    p = Pieza('avion'); S = [(-18.5, .25, 3.9, 4.5, 2), (-15, .95, 3.1, 4.9, 2), (-9, 1.85, 1.7, 5.3, 2), (-6, 1.98, 1.45, 5.4, 2), (12, 1.98, 1.45, 5.4, 2), (15, 1.8, 1.5, 5.15, 2), (17, 1.25, 1.75, 4.45, 2), (18.1, .65, 2.1, 3.7, 2), (18.6, .1, 2.6, 3.1, 2)]
    casco(p, S, 'laca', '#ffffff', 36)
    ambos(lambda s: casco(p, S[2:6], 'mate', '#c8282f', 3, (-.42, -.24) if s > 0 else (pi+.24, pi+.42), .015))
    for i in range(38):
        ambos(lambda s: p.caja((-8.6+i*.6, s*1.93, 3.85), (.26, .1, .36), 'ventanaV', '#ffd9a0', .05, (s*-12, 0, 0)))
    casco(p, [(15.6, 1.72, 1.5, 4.93, 2), (16.5, 1.47, 1.7, 4.7, 2), (17.15, 1.21, 1.77, 4.38, 2)], 'cristal', '#0c1218', 10, (.32, pi-.32), .02)
    def ala(s):
        p.prisma([(4.5, s*1.6), (-1.6, s*15.5), (-3.4, s*15.5), (-3.2, s*6), (-3.6, s*1.6)], 2.0, 2.28, 'z', 'laca', '#e9edf1', .1, 2); p.prisma([(-1.7, 2.1), (-3.3, 2.1), (-4.3, 4.2), (-3.5, 4.2)], s*15.4, s*15.55, 'y', 'mate', '#c8282f', .03)
        p.prisma([(-14, s*.5), (-17, s*5.6), (-18.3, s*5.6), (-17.6, s*.5)], 4.3, 4.45, 'z', 'laca', '#e9edf1', .05); e = (3.6, s*5.6, 1.35); p.torno((-.3, s*5.6, 1.35), (1, 0, 0), [(.5, 0), (.85, 1.2), (1.05, 2.6), (1.05, 3.9), (.95, 4.15), (.82, 4.0), (.8, 3.3), (0, 3.3)], 24, 'metal', '#c3cad2'); p.torno((3.1, s*5.6, 1.35), (1, 0, 0), [(.8, 0), (0, .9)], 16, 'mate', '#202428'); p.caja((1.2, s*5.6, 2.1), (2.6, .25, .8), 'laca', '#e9edf1', .08)
        [p.cil((-2, s*2.6+d, .55), (-2, s*2.6+d+.35, .55), .55, mat='mate', col='#17181a', seg=18) for d in (-.4, .2)]; p.cil((-2, s*2.6, .5), (-2, s*2.4, 2), .12, mat='metal', col='#9aa2aa')
    ambos(ala); p.prisma([(-12.5, 4.9), (-17.2, 10.2), (-19.2, 10.2), (-18, 4.4)], -.14, .14, 'y', 'mate', '#c8282f', .06, 2); p.torno((-16.8, -.17, 8), (0, 1, 0), [(0, 0), (.75, 0), (.75, .34), (0, .34)], 20, 'mate', '#f4f8fb')
    p.cil((13, 0, .45), (13, 0, 1.8), .1, mat='metal', col='#9aa2aa'); [p.cil((13, s*.3, .42), (13, s*.05, .42), .42, mat='mate', col='#17181a', seg=16) for s in (-1, 1)]
    terminar(OUT+'/ep_avion.glb', 1.6, 14, .5)
def balas():
    # Tren magnético: cabeza y vagón
    p = Pieza('maglev'); S = [(-12, 1.55, .5, 3.65, 5), (-3, 1.55, .5, 3.65, 5), (0, 1.55, .48, 3.6, 4.5), (3, 1.52, .46, 3.3, 4), (6, 1.46, .44, 2.6, 3.6), (9, 1.3, .42, 1.8, 3.2), (11, 1.05, .42, 1.25, 3), (12, .75, .46, .95, 2.6), (12.4, .3, .55, .8, 2.4)]
    casco(p, S, 'laca', '#ffffff', 40); ambos(lambda s: casco(p, S[:6], 'cristal', '#0c1218', 4, (.12, .42) if s > 0 else (pi-.42, pi-.12), .012)); ambos(lambda s: casco(p, S[:9], 'laca', '#1c62d6', 3, (-.42, -.24) if s > 0 else (pi+.24, pi+.42), .014)); casco(p, [(1.2, 1.54, .47, 3.52, 4.3), (2.4, 1.53, .46, 3.37, 4.1), (3.8, 1.5, .45, 3.1, 3.9), (4.8, 1.48, .45, 2.88, 3.7)], 'cristal', '#0c1218', 12, (.75, pi-.75), .015)
    ambos(lambda s: (p.caja((10.6, s*.78, .98), (1, .14, .1), 'faroB', '#eaf6ff', .03, (0, 9, -s*16), 2), p.caja((-1, s*1.45, .42), (20, .16, .3), 'neonA', '#4fd2ff', .05))); p.caja((-1, 0, .35), (21, 1.2, .4), 'mate', '#22272d', .08)
    q = Pieza('maglevC'); T = [(-11.8, 1.55, .5, 3.65, 5), (11.8, 1.55, .5, 3.65, 5)]; casco(q, T, 'laca', '#ffffff', 40); ambos(lambda s: (casco(q, T, 'cristal', '#0c1218', 4, (.12, .42) if s > 0 else (pi-.42, pi-.12), .012), casco(q, T, 'laca', '#1c62d6', 3, (-.42, -.24) if s > 0 else (pi+.24, pi+.42), .014), q.caja((0, s*1.45, .42), (22, .16, .3), 'neonA', '#4fd2ff', .05))); q.caja((0, 0, .35), (23, 1.2, .4), 'mate', '#22272d', .08); q.torno((-12.3, 0, 2.05), (1, 0, 0), [(1.3, 0), (1.3, 24.6)], 20, 'mate', '#1b1e22')
    # Tren submarino: proa de cristal, aletas y hélices
    p = Pieza('sub'); S = [(-13, 1.7, .4, 4.1, 2.6), (-6, 1.95, .2, 4.3, 2.6), (3, 1.95, .2, 4.3, 2.5), (7, 1.85, .3, 4.15, 2.3), (9.5, 1.5, .6, 3.75, 2.1)]; casco(p, S, 'laca', '#ffffff', 40)
    casco(p, [(9.5, 1.5, .6, 3.75, 2.1), (11, 1.2, .9, 3.4, 2), (12, .8, 1.3, 2.95, 2), (12.5, .3, 1.8, 2.4, 2)], 'vidrioV', '#9fe8ff', 32); p.torno((9.4, 0, 2.17), (1, 0, 0), [(1.45, 0), (1.62, .05), (1.62, .3), (1.42, .35)], 32, 'metal', '#e8b04a')
    ambos(lambda s: casco(p, S[:4], 'laca', '#0d3a66', 3, (-.5, -.2) if s > 0 else (pi+.2, pi+.5), .014))
    for x in (-10, -7, -4, -1, 2, 5):
        ambos(lambda s: (p.torno((x, s*1.86, 2.75), (0, s, 0), [(.42, 0), (.6, 0), (.6, .16), (.46, .16)], 22, 'metal', '#e8b04a'), p.torno((x, s*1.9, 2.75), (0, s, 0), [(0, .0), (.46, 0), (.42, .06), (0, .08)], 20, 'ventanaV', '#ffd9a0')))
    ambos(lambda s: (p.prisma([(-3, s*1.7), (-6.5, s*4.6), (-8, s*4.6), (-7.4, s*1.7)], 2.0, 2.2, 'z', 'laca', '#0d3a66', .06, 2), p.torno((6.5, s*1.75, .9), (1, 0, 0), [(.12, -.4), (.36, 0), (.4, .7), (.3, .8)], 18, 'metal', '#8b949d'), p.torno((7.25, s*1.75, .9), (1, 0, 0), [(.32, 0), (0, .12)], 18, 'faroB', '#eaf6ff'), p.caja((-2, s*1.0, .16), (18, .25, .2), 'neonA', '#4fd2ff', .06)))
    p.prisma([(1, 4.1), (-.6, 5.9), (-3.4, 5.9), (-4.4, 4.1)], -.42, .42, 'y', 'laca', '#0d3a66', .16, 3); p.cil((-1.8, 0, 5.8), (-1.8, 0, 7), .06, mat='metal', col='#c9ced4'); p.bola((-1.8, 0, 7), .13, 'faroR', '#ff2a1a')
    h = Pieza('sub_helice', (-13.2, 0, 2.25), 'sub'); h.torno((-13, 0, 2.25), (-1, 0, 0), [(.35, 0), (.3, .5), (0, .9)], 16, 'metal', '#e8b04a')
    for k in range(5): a = k*2*pi/5; h.caja((-13.35, cos(a)*.9, 2.25+sin(a)*.9), (.12, 1.35, .5), 'metal', '#e8b04a', .05, (math.degrees(a), 0, 0))
    q = Pieza('subC'); T = [(-11, 1.7, .4, 4.1, 2.6), (-9.5, 1.95, .2, 4.3, 2.6), (9.5, 1.95, .2, 4.3, 2.6), (11, 1.7, .4, 4.1, 2.6)]; casco(q, T, 'laca', '#ffffff', 40); ambos(lambda s: casco(q, T, 'laca', '#0d3a66', 3, (-.5, -.2) if s > 0 else (pi+.2, pi+.5), .014)); q.torno((-12.2, 0, 2.25), (1, 0, 0), [(1.35, 0), (1.35, 24.4)], 20, 'mate', '#1b1e22')
    for x in (-8, -5.33, -2.66, 0, 2.66, 5.33, 8): ambos(lambda s: (q.torno((x, s*1.86, 2.75), (0, s, 0), [(.42, 0), (.6, 0), (.6, .16), (.46, .16)], 22, 'metal', '#e8b04a'), q.torno((x, s*1.9, 2.75), (0, s, 0), [(0, 0), (.46, 0), (.42, .06), (0, .08)], 20, 'ventanaV', '#ffd9a0')))
    terminar(OUT+'/ep_balas.glb', 1, 14, .5)
def barcos():
    p = Pieza('yate'); H = [(-14, 3.0, -1, 2.6, 3), (-10, 3.4, -1.3, 2.6, 3), (0, 3.6, -1.4, 2.8, 2.8), (7, 3.0, -1.2, 3.1, 2.5), (11, 1.8, -.6, 3.4, 2.2), (14, .5, .8, 3.7, 2), (15, .1, 2.6, 3.9, 2)]; casco(p, H, 'laca', '#ffffff', 32)
    ambos(lambda s: casco(p, H[:5], 'laca', '#12293b', 2, (-.12, .12) if s > 0 else (pi-.12, pi+.12), .02)); p.prisma([(-14, -2.6), (-10, -3), (0, -3.2), (6, -2.7), (10, -1.6), (13, -.4), (13, .4), (10, 1.6), (6, 2.7), (0, 3.2), (-10, 3), (-14, 2.6)], 2.72, 3.06, 'z', 'madera', '#c08a55', .03)
    casco(p, [(-7.5, 2.4, 2.9, 5.0, 6), (-6.5, 2.55, 2.9, 5.2, 6), (3, 2.4, 2.9, 5.2, 6), (6.5, 1.6, 2.9, 3.6, 5)], 'laca', '#ffffff', 32); p.caja((-1.8, 0, 4.25), (9, 5.12, .85), 'cristal', '#0c1218', .1); p.caja((-1.6, 0, 5.25), (10.5, 5.3, .16), 'laca', '#ffffff', .05)
    casco(p, [(-3.5, 1.9, 5.3, 6.8, 6), (1.5, 1.8, 5.3, 6.9, 6), (3.6, 1.3, 5.3, 5.7, 5)], 'cristal', '#0c1218', 28); p.caja((-1.4, 0, 7.0), (6, 4.2, .18), 'laca', '#ffffff', .06); p.cil((-2, 0, 7), (-2.6, 0, 9.3), .12, mat='laca', col='#ffffff'); p.bola((-2.4, 0, 8.6), (.5, .5, .3), 'laca', '#ffffff')
    for x in range(-13, 13, 2): ambos(lambda s: p.cil((x, s*(3.1 if x < 2 else 3.1-(x-2)*.24), 3), (x, s*(3.1 if x < 2 else 3.1-(x-2)*.24), 3.9), .03, seg=6, mat='metal', col='#c9ced4'))
    ambos(lambda s: p.tubo([(-13, s*3.1, 3.9), (1, s*3.1, 3.9), (6.6, s*2.0, 3.9), (12, s*.55, 4.1)], .035, 6, 'metal', '#c9ced4')); p.caja((-10.6, 0, 3.3), (2.4, 4, .5), 'tela', '#f0e6d2', .12, seg=2); p.caja((-9.5, 0, 3.7), (.4, 4, .6), 'tela', '#f0e6d2', .1, seg=2); p.torno((9, 0, 3.05), (0, 0, 1), [(0, 0), (1.1, 0), (1.1, .12), (0, .12)], 28, 'agua2', '#58d3e8')
    q = Pieza('moto'); casco(q, [(-1.5, .5, 0, .5, 3), (-.5, .58, -.15, .55, 3), (.6, .5, -.1, .65, 2.6), (1.3, .28, .15, .72, 2.2), (1.7, .06, .5, .72, 2)], 'laca', '#ffffff', 24); casco(q, [(-1.3, .22, .45, .8, 3), (.1, .24, .45, .88, 3), (.7, .3, .5, 1.05, 2.6), (1.1, .14, .55, .85, 2)], 'laca', '#e8322c', 20); q.caja((-.5, 0, .86), (1.3, .36, .14), 'cuero', '#15171a', .06, seg=3); q.cil((.62, -.42, 1.14), (.62, .42, 1.14), .03, mat='mate', col='#15171a'); q.cil((.7, 0, .9), (.62, 0, 1.14), .05, mat='mate', col='#15171a')
    q = Pieza('velero'); casco(q, [(-4, .9, -.2, .9, 3), (0, 1.3, -.5, 1, 2.6), (3, .8, -.2, 1.15, 2.2), (4.6, .08, .8, 1.3, 2)], 'laca', '#ffffff', 20); q.cil((.6, 0, .9), (.6, 0, 11), .07, mat='metal', col='#c9ced4'); q.prisma([(.45, 1.9), (.45, 10.7), (-3.7, 1.9)], -.02, .02, 'y', 'tela', '#fbf7ee', 0); q.prisma([(.8, 9.6), (.8, 1.7), (4.4, 1.5)], -.02, .02, 'y', 'tela', '#fbf7ee', 0); q.caja((-1.2, 0, 1.1), (2.6, 1.3, .5), 'laca', '#ffffff', .12, seg=2)
    terminar(OUT+'/ep_barcos.glb', 1.2, 14, .5)
def celosia(p, z0, z1, a0, a1, n, g, col, mat='mate', pata=None):
    """Tramo de torre de vigas: medio lado a0→a1 con n cruces. pata: ancho de cada pata separada."""
    f = lambda z: a0+(a1-a0)*(z-z0)/(z1-z0)
    Z = [z0+(z1-z0)*i/n for i in range(n+1)]
    def cara(P, Q):
        for a, b in zip(Z, Z[1:]):
            p.cil(P(a), Q(b), g*.55, seg=4, mat=mat, col=col, var=0); p.cil(Q(a), P(b), g*.55, seg=4, mat=mat, col=col, var=0); p.cil(P(b), Q(b), g*.6, seg=4, mat=mat, col=col, var=0)
    if pata:
        w0, w1 = pata; w = lambda z: w0+(w1-w0)*(z-z0)/(z1-z0)
        for sx in (-1, 1):
            for sy in (-1, 1):
                E = [lambda z, i=i, j=j: (sx*(f(z)-i*w(z)), sy*(f(z)-j*w(z)), z) for i, j in ((0, 0), (1, 0), (1, 1), (0, 1))]
                for e in E: [p.cil(e(a), e(b), g, seg=4, mat=mat, col=col, var=0) for a, b in zip(Z, Z[1:])]
                for i in range(4): cara(E[i], E[(i+1) % 4])
    else:
        E = [lambda z, i=i, j=j: (i*f(z), j*f(z), z) for i, j in ((1, 1), (-1, 1), (-1, -1), (1, -1))]
        for e in E: p.cil(e(z0), e(z1), g*1.2, seg=4, mat=mat, col=col, var=0)
        for i in range(4): cara(E[i], E[(i+1) % 4])
def torres():
    c = '#8a6a4c'; p = Pieza('eiffel'); T = [(0, 62.5), (14, 52), (29, 42.5), (45, 35), (57, 31)]
    for (a, x), (b, y), w, v in zip(T, T[1:], (25, 22, 19, 16.5), (22, 19, 16.5, 14)): celosia(p, a, b, x, y, 2, .8, c, pata=(w, v))
    T = [(63, 28), (80, 22.5), (98, 18.5), (113, 16)]
    for (a, x), (b, y), w, v in zip(T, T[1:], (12, 10, 8.5), (10, 8.5, 8)): celosia(p, a, b, x, y, 2, .65, c, pata=(w, v))
    T = [(119, 13.5), (150, 9), (190, 6), (235, 3.8), (274, 2.6)]
    for (a, x), (b, y), n in zip(T, T[1:], (4, 6, 8, 8)): celosia(p, a, b, x, y, n, .55, c)
    for z, a, h in ((60, 34, 5), (116, 18.5, 5), (277, 5, 4)): p.caja((0, 0, z), (a*2, a*2, h*.35), 'mate', c, .2); p.caja((0, 0, z-h*.4), (a*1.94, a*1.94, h*.4), 'mate', '#6e5239', .1); p.caja((0, 0, z+h*.4), (a*1.9, a*1.9, h*.35), 'ventanaV', '#ffd9a0', .1)
    for k in range(4):
        q = [(cos(t)*37, 18+sin(t)*37) for t in (pi*i/14 for i in range(15))]
        for (x, z), (y, w) in zip(q, q[1:]): a, b = ((x, 44-0*x, z), (y, 44, w)) if k < 2 else ((44, x, z), (44, y, w)); s = 1 if k % 2 else -1; e = lambda t: ((t[0], s*(62.5-t[2]*.55), t[2]) if k < 2 else (s*(62.5-t[2]*.55), t[1], t[2])); p.cil(e(a), e(b), 1.1, seg=5, mat='mate', col=c)
    for sx in (-1, 1):
        for sy in (-1, 1): p.caja((sx*50, sy*50, 1.5), (28, 28, 3), 'piedra', '#cfc6b4', .3)
    p.torno((0, 0, 279), (0, 0, 1), [(4, 0), (3.6, 5), (1.6, 8), (.6, 12), (.35, 45), (0, 46)], 12, 'mate', c)
    c = '#f0431f'; w = '#f6f2ea'; p = Pieza('tokio'); T = [(0, 40), (25, 27), (55, 18), (95, 11.5), (145, 8.2)]
    celosia(p, 0, 25, 40, 27, 2, .9, c, pata=(11, 9)); celosia(p, 25, 55, 27, 18, 2, .8, c, pata=(9, 7)); celosia(p, 55, 95, 18, 11.5, 4, .7, w); celosia(p, 95, 145, 11.5, 8.2, 5, .6, c); celosia(p, 155, 215, 6, 3.4, 8, .5, w); celosia(p, 220, 255, 3, 1.6, 6, .4, c)
    p.caja((0, 0, 151), (24, 24, 6), 'mate', w, .4); p.caja((0, 0, 151.5), (24.4, 24.4, 3), 'ventanaV', '#ffd9a0', .1); p.torno((0, 0, 214), (0, 0, 1), [(5.5, 0), (6.3, 2), (6.3, 5), (4.5, 7)], 20, 'mate', w); p.torno((0, 0, 216), (0, 0, 1), [(6.4, 0), (6.4, 2)], 20, 'ventanaV', '#ffd9a0'); p.torno((0, 0, 255), (0, 0, 1), [(1.4, 0), (1, 20), (.5, 45), (0, 78)], 8, 'mate', w); p.caja((0, 0, 8), (44, 34, 16), 'yeso', '#d8d4cc', .4)
    terminar(OUT+'/ep_torres.glb', 0)
def monumentos():
    s = '#d9ccb0'; p = Pieza('arco')
    for x in (-1, 1):
        for y in (-1, 1): p.caja((x*7.6, y*16, 14.6), (7, 13, 29.2), 'piedra', s, .3)
    p.caja((0, 0, 39.5), (22, 45, 12), 'piedra', s, .3); p.caja((0, 0, 47.6), (20, 43, 5), 'piedra', '#cbbd9f', .3); p.caja((0, 0, 45.6), (24, 47, 1.2), 'piedra', '#e6dcc4', .2); p.caja((0, 0, 33), (23, 46, 1), 'piedra', '#e6dcc4', .2)
    for x in (-1, 1): p.prisma([(-9.5, 20)]+[(cos(t)*9.5, 24.5+sin(t)*9.5) for t in (pi*(1-i/14) for i in range(15))]+[(9.5, 20), (9.5, 34), (-9.5, 34)], x*4.1, x*11, 'x', 'piedra', s, 0)
    for x in (-1, 1):
        for y in (-1, 1): p.caja((x*11.4, y*16, 13), (1.4, 7, 11), 'piedra', '#c4b595', .5, seg=2); p.caja((x*11.4, y*16, 28), (.8, 9, 4), 'piedra', '#c4b595', .2)
    for y in range(-20, 21, 5): [p.torno((x*10.2, y, 47.8), (x, 0, 0), [(0, 0), (1.2, 0), (1.2, .3), (0, .3)], 14, 'metal', '#c9a24a') for x in (-1, 1)]
    p = Pieza('torii'); r = '#d8371e'
    for y in (-1, 1): p.cil((0, y*4.2, 0), (0, y*3.8, 9), .5, .42, 18, 'mate', r); p.cil((0, y*4.2, 0), (0, y*4.2, .9), .62, mat='mate', col='#1c1c1e')
    p.caja((0, 0, 7), (.5, 9.6, .7), 'mate', r, .06); p.prisma([(-6.8, 9.6), (-4, 9.15), (4, 9.15), (6.8, 9.6), (7, 10.4), (4, 9.9), (-4, 9.9), (-7, 10.4)], -.5, .5, 'x', 'mate', r, .05); p.prisma([(-7.2, 10.4), (-4, 9.9), (4, 9.9), (7.2, 10.4), (7.4, 10.9), (4, 10.4), (-4, 10.4), (-7.4, 10.9)], -.65, .65, 'x', 'mate', '#22242a', .05); p.caja((.0, 0, 8.1), (.3, .9, 1.5), 'mate', '#22242a', .04)
    p = Pieza('pagoda'); z = 0; p.caja((0, 0, .7), (15, 15, 1.4), 'piedra', '#a9a59c', .15); z = 1.4
    for k in range(5):
        a = 5-k*.55; p.caja((0, 0, z+1.9), (a*2, a*2, 3.8), 'yeso', '#efe6d6', .05); [p.caja((sx*a, sy*a, z+1.9), (.4, .4, 3.8), 'mate', r, .04) for sx in (-1, 1) for sy in (-1, 1)]; [p.caja((d[0]*(a+.02), d[1]*(a+.02), z+1.6), (2.2 if d[1] else .1, 2.2 if d[0] else .1, 2.6), 'ventanaV', '#ffd9a0', .02) for d in ((1, 0), (-1, 0), (0, 1), (0, -1))]; p.caja((0, 0, z+3.8), (a*2+.8, a*2+.8, .5), 'mate', r, .05)
        w = a+3.2; bm = bmesh.new(); n = 6; ring = []
        for (d, h) in ((w, 0), (w*.8, .55), (a+.4, 1.7)): ring.append([bm.verts.new((x*d, y*d, z+4.0+h+(.55 if abs(x*y) == 1 and h == 0 else 0))) for x, y in ((1, 1), (0, 1), (-1, 1), (-1, 0), (-1, -1), (0, -1), (1, -1), (1, 0))])
        for A, B in zip(ring, ring[1:]): [bm.faces.new((A[i], A[(i+1) % 8], B[(i+1) % 8], B[i])) for i in range(8)]
        bm.faces.new(ring[0][::-1]); bm.faces.new(ring[-1]); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); p._mete(bm, 'mate', '#3c4650', .03); z += 5.2
    p.torno((0, 0, z+.3), (0, 0, 1), [(.5, 0), (.2, .8), (.7, 1.2), (.2, 1.6), (.6, 2.4), (.2, 2.8), (.5, 3.6), (.15, 4), (0, 8)], 14, 'metal', '#c9a24a')
    p = Pieza('faro'); p.torno((0, 0, 0), (0, 0, 1), [(4.6, 0), (4.6, 1), (3.4, 1.2), (2.4, 17), (3.2, 17.4), (3.2, 18), (0, 18)], 28, 'yeso', '#f6f2ea', fn=lambda v, n: '#1f5fa8' if int(v.z/2.9) % 2 else '#f6f2ea'); p.torno((0, 0, 18), (0, 0, 1), [(1.7, 0), (1.7, 2.6)], 20, 'foco', '#fff2c0'); p.torno((0, 0, 20.6), (0, 0, 1), [(2.2, 0), (1.6, 1), (0, 1.8)], 20, 'mate', '#1f5fa8'); p.torno((0, 0, 18.9), (0, 0, 1), [(3.1, 0), (3.15, .05), (3.1, .1)], 24, 'metal', '#c9ced4', tapas=False)
    p = Pieza('noria', (0, 0, 24)); 
    for y in (-1.6, 1.6):
        for k in range(24): a, b = k*pi/12, (k+1)*pi/12; [p.cil((cos(a)*q, y, 24+sin(a)*q), (cos(b)*q, y, 24+sin(b)*q), .16, seg=6, mat='mate', col='#f4f0e6') for q in (20, 17.5)]; k % 2 or p.cil((0, y, 24), (cos(a)*20, y, 24+sin(a)*20), .1, seg=5, mat='mate', col='#f4f0e6'); p.bola((cos(a)*20.4, y*1.1, 24+sin(a)*20.4), .3, ('neonA', 'neonR', 'neonY')[k % 3], ('#4fd2ff', '#ff3c78', '#ffd23c')[k % 3], 8)
    for k in range(24): a = k*pi/12; p.cil((cos(a)*20, -1.6, 24+sin(a)*20), (cos(a)*20, 1.6, 24+sin(a)*20), .12, seg=6, mat='mate', col='#c8282f')
    p.cil((0, -2.4, 24), (0, 2.4, 24), .9, mat='mate', col='#c8282f', seg=18)
    q = Pieza('noriaB'); [q.cil((x*9, y*3, 0), (0, y*2.4, 24), .42, .32, 10, 'mate', '#c8282f') for x in (-1, 1) for y in (-1, 1)]
    q = Pieza('gondola', (0, 0, 0)); q.torno((0, 0, -2.6), (0, 0, 1), [(.9, 0), (1.25, .3), (1.3, 1)], 16, 'laca', '#ffffff'); q.torno((0, 0, -.2), (0, 0, 1), [(1.45, 0), (0, .55)], 16, 'laca', '#ffffff'); [q.cil((cos(a)*1.2, sin(a)*1.2, -1.7), (cos(a)*1.2, sin(a)*1.2, -.15), .05, seg=6, mat='metal', col='#c9ced4') for a in (0, pi/2, pi, 3*pi/2)]
    p = Pieza('torreC'); p.torno((0, 0, 0), (0, 0, 1), [(5, 0), (3.2, 6), (2.6, 30), (4.4, 34), (4.4, 35)], 24, 'yeso', '#e8e6e0'); p.torno((0, 0, 35), (0, 0, 1), [(5, 0), (6.4, 4.4)], 24, 'cristal', '#0c1218'); p.torno((0, 0, 39.4), (0, 0, 1), [(6.8, 0), (6.8, .7), (2, 1.6), (0, 1.7)], 24, 'yeso', '#e8e6e0'); p.cil((0, 0, 41), (0, 0, 48), .15, mat='mate', col='#c8282f')
    terminar(OUT+'/ep_monumentos.glb', 5, 12, .6)
def estacion():
    # Canfranc: 200 m de andén, techo de pizarra con mansardas y cuerpo central
    p = Pieza('canfranc'); m, r, b = '#efe4cd', '#4a5560', '#cdbb98'
    def cuerpo(x0, x1, w, h, t):
        c, L = (x0+x1)/2, x1-x0; p.caja((c, 0, h/2), (L, w*2, h), 'yeso', m, .05); p.caja((c, 0, .7), (L+.3, w*2+.3, 1.4), 'piedra', '#a59c8a', .05); p.caja((c, 0, h), (L+1.2, w*2+1.2, .5), 'piedra', b, .08); p.caja((c, 0, h*.52), (L+.3, w*2+.3, .35), 'piedra', b, .05)
        p.prisma([(-w-.3, h+.2), (-w*.68, h+t*.72), (-w*.15, h+t), (w*.15, h+t), (w*.68, h+t*.72), (w+.3, h+.2)], x0-.3, x1+.3, 'x', 'teja', r, 0); n = int(L/5)
        for i in range(n):
            x = x0+(i+.5)*L/n
            for s in (-1, 1):
                for z, hh in ((h*.27, 3.1), (h*.76, 2.6)): p.caja((x, s*w, z), (2.1, .3, hh+.5), 'piedra', b, .04); p.caja((x, s*(w+.1), z), (1.6, .3, hh), 'ventanaV', '#ffd9a0', .02); p.caja((x, s*(w+.22), z), (.1, .1, hh), 'mate', '#6b4a30', 0); p.caja((x, s*(w+.22), z+.4), (1.6, .1, .1), 'mate', '#6b4a30', 0)
                if i % 2 == 0: p.caja((x, s*(w*.8), h+t*.38), (1.7, w*.35, 2), 'yeso', m, .05); p.caja((x, s*(w*.98), h+t*.38), (1.0, .1, 1.3), 'ventanaV', '#ffd9a0', .02); p.prisma([(x-1.2, h+t*.38+.9), (x, h+t*.38+2), (x+1.2, h+t*.38+.9)], s*w*.6, s*(w*1.03), 'y', 'teja', r)
    cuerpo(-100, -14, 6, 10, 6); cuerpo(14, 100, 6, 10, 6); cuerpo(-14, 14, 8.5, 15, 9); cuerpo(-104, -92, 7.5, 13, 8); cuerpo(92, 104, 7.5, 13, 8)
    p.torno((0, 0, 23), (0, 0, 1), [(4.5, 0), (4.2, 3), (2.6, 5.5), (.4, 7), (.12, 10), (0, 10.2)], 20, 'teja', r); p.torno((0, 8.55, 18), (0, 1, 0), [(0, 0), (1.9, 0), (1.9, .3), (1.6, .35), (0, .35)], 26, 'foco', '#fff2c0')
    for s in (-1, 1):
        p.caja((0, s*10.5, 5.2), (190, 4.5, .3), 'metal', '#59636c', .05); [p.cil((x, s*12, 0), (x, s*12, 5.1), .14, seg=8, mat='mate', col='#2f3b42') for x in range(-92, 93, 8)]
    terminar(OUT+'/ep_canfranc.glb', 2.5, 12, .55)
def arboles():
    def copa(p, c, r, col, n=6, k=.6, mat='hoja', seg=9):
        for i in range(n): a = i*2.4; q = r*k*math.sqrt(i/n); s = r*R.uniform(.5, .72); p.bola((c[0]+cos(a)*q, c[1]+sin(a)*q, c[2]+R.uniform(-.25, .35)*r), (s, s, s*.8), mat, col, seg, var=.12, fn=None)
    p = Pieza('palma'); q = [(0, 0, 0), (.25, 0, 3), (.35, 0, 6), (.2, 0, 9), (0, 0, 11)]
    for a, b, r0, r1 in zip(q, q[1:], (.3, .22, .19, .17), (.22, .19, .17, .15)): p.cil(a, b, r0, r1, 8, 'madera', '#8a7358')
    for i in range(13):
        a = i*2*pi/13; L = R.uniform(2.6, 3.3); up = R.uniform(.2, 1.1); pts = [(L*t, up*sin(t*pi*.75)*1.2-1.7*t*t) for t in (0, .25, .5, .75, 1)]; bm = bmesh.new(); W = (.06, .42, .5, .36, .03); F = []
        for (d, z), w in zip(pts, W): F.append([bm.verts.new((cos(a)*d-sin(a)*w*s, sin(a)*d+cos(a)*w*s, 11.1+z-(.22*w/.5 if s else 0))) for s in (-1, 0, 1)])
        for A, B in zip(F, F[1:]): [bm.faces.new((A[j], B[j], B[j+1], A[j+1])) for j in (0, 1)]
        p._mete(bm, 'planta', '#4f8a3c', .15)
    p.bola((0, 0, 10.9), .35, 'madera', '#6b5a3c', 8)
    p = Pieza('arbol'); p.cil((0, 0, 0), (0, 0, 3.2), .22, .15, 8, 'madera', '#6b5a48'); copa(p, (0, 0, 4.8), 2.4, '#5b8a3a', 7)
    p = Pieza('sakura'); p.cil((0, 0, 0), (.2, 0, 2.2), .24, .17, 8, 'madera', '#4a3a34'); [p.cil((.2, 0, 2), (cos(a)*1.6, sin(a)*1.6, 3.6), .11, .06, 6, 'madera', '#4a3a34') for a in (0, 2.1, 4.2)]; copa(p, (0, 0, 4.0), 2.8, '#f7a8c4', 8, .75)
    p = Pieza('pino'); p.cil((0, 0, 0), (0, 0, 2), .2, .16, 7, 'madera', '#5a4636'); [p.torno((0, 0, z), (0, 0, 1), [(r, 0), (r*.55, h*.45), (0, h)], 9, 'hoja', c, var=.1) for z, r, h, c in ((1.3, 2, 3, '#2c5237'), (3, 1.6, 2.7, '#315a3c'), (4.7, 1.15, 2.4, '#386544'), (6.2, .7, 1.8, '#3f6e4a'))]
    p = Pieza('pinoM'); p.cil((0, 0, 0), (.3, 0, 4.2), .2, .15, 8, 'madera', '#7a5a42'); copa(p, (.3, 0, 5), 2.5, '#4d7a3c', 7, .85)
    p = Pieza('arbusto'); copa(p, (0, 0, .45), 1, '#527f3c', 5, .7)
    p = Pieza('roca'); p.organico([((0, 0, .5), (.95, .8, .62), (0, 10, 0)), ((.5, .3, .35), (.6, .5, .5), (0, 0, 30)), ((-.4, -.3, .7), (.5, .6, .5), (20, 0, 0))], lambda v, n: '#8d8a84', .16, 220, 'roca')
    p = Pieza('farola'); p.cil((0, 0, 0), (0, 0, 5.4), .09, .06, 8, 'mate', '#2a3036'); p.cil((0, 0, 5.4), (1.3, 0, 5.7), .05, seg=6, mat='mate', col='#2a3036'); p.caja((1.4, 0, 5.66), (.7, .26, .1), 'mate', '#2a3036', .03); p.caja((1.4, 0, 5.59), (.6, .2, .06), 'foco', '#fff2c0', .01)
    p = Pieza('sombrilla'); p.cil((0, 0, 0), (0, 0, 2.4), .04, seg=6, mat='madera', col='#c9a26a'); p.torno((0, 0, 2.1), (0, 0, 1), [(1.6, 0), (.9, .35), (0, .55)], 12, 'planta', '#d9bd7a', var=.1); p.caja((1.3, .7, .35), (1.9, .7, .1), 'tela', '#f7f3ea', .04); p.caja((.45, .7, .6), (.1, .7, .7), 'tela', '#f7f3ea', .03, (0, -35, 0))
    terminar(OUT+'/ep_plantas.glb', 1.4, 12, .55, 60)
def mar():
    p = Pieza('ballena'); f = lambda v, n: '#e6eef2' if n.z < -.35 and v.x > -2 else '#3f6080'
    casco(p, [(-8.5, .25, .55, .95, 2), (-6, .7, .1, 1.35, 2), (-2.5, 1.7, -1.1, 1.9, 2), (1.5, 2.2, -1.7, 2.2, 2.1), (4.5, 1.9, -1.6, 1.9, 2.2), (6.8, 1.1, -1, 1.3, 2.2), (7.6, .3, -.3, .7, 2)], 'cuero', '#ffffff', 28, fn=f)
    ambos(lambda s: (p.prisma([(3.4, s*1.6), (1.0, s*5.4), (.1, s*5.4), (1.6, s*1.6)], -.8, -.6, 'z', 'cuero', '#3f6080', .07, 2), p.bola((5.6, s*1.62, .15), (.16, .08, .16), 'ojo', '#101418', 10)))
    q = Pieza('ballena_cola', (-8.2, 0, .75), 'ballena'); q.prisma([(-7.8, 0), (-9.6, 2.9), (-10.9, 3.3), (-9.9, .5), (-9.9, -.5), (-10.9, -3.3), (-9.6, -2.9)], .65, .85, 'z', 'cuero', '#3f6080', .07, 2)
    p = Pieza('pez'); casco(p, [(-.45, .02, -.05, .05, 2), (-.15, .08, -.15, .15, 2), (.15, .1, -.16, .16, 2), (.4, .02, -.03, .04, 2)], 'laca', '#ffffff', 10); p.prisma([(-.4, 0), (-.7, .2), (-.62, 0), (-.7, -.2)], -.012, .012, 'y', 'laca', '#ffffff')
    p = Pieza('manta'); p.prisma([(1.2, .25), (.3, 2.6), (-.5, 1.1), (-1.2, .15), (-1.2, -.15), (-.5, -1.1), (.3, -2.6), (1.2, -.25)], -.12, .12, 'z', 'cuero', '#22364a', .1, 2); p.cil((-1.1, 0, 0), (-3.2, 0, 0), .05, .01, 6, 'cuero', '#22364a')
    p = Pieza('coral'); [p.cil((cos(a)*.3, sin(a)*.3, 0), (cos(a)*(1.1+k % 2*.4), sin(a)*(1.1+k % 2*.4), 2+k % 3*.6), .2, .1, 7, 'mate', '#ffffff') for k, a in enumerate(i*2*pi/7 for i in range(7))]
    p = Pieza('alga'); bm = bmesh.new(); F = [[bm.verts.new((sin(t*5)*.3, s*(.22*(1-t)+.03), t*7)) for s in (-1, 1)] for t in (i/7 for i in range(8))]; [bm.faces.new((A[0], A[1], B[1], B[0])) for A, B in zip(F, F[1:])]; p._mete(bm, 'planta', '#3f8a5a', .1)
    p = Pieza('cofre'); p.caja((0, 0, .3), (.8, 1.2, .6), 'madera', '#7a4e2a', .04); p.prisma([(-.4, .6), (-.36, .85), (0, 1), (.36, .85), (.4, .6)], -.6, .6, 'y', 'madera', '#8a5a30', .02); [p.caja((0, y, .5), (.86, .1, 1.02), 'metal', '#d9a63c', .02) for y in (-.4, .4)]; p.caja((.42, 0, .62), (.06, .2, .24), 'metal', '#d9a63c', .02)
    terminar(OUT+'/ep_mar.glb', .8, 12, .45)
def gente2():
    ns = dict(__file__=__file__, __name__='gente'); f = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'm_gente.py'); exec(open(f).read().rsplit('limpiar(); dict(', 1)[0], ns); P = ns['persona']
    P('tanaka', '#1f2733', '#1a1f28', gorro='', pelo='#1c1a1c', piel='#e8bd98', detalle='#c8322c', lentes=True); P('yuki', '#f2f2f0', '#2a3a66', gorro='', falda=True, pelo='#17151a', piel='#f0c8a6', chongo=True, detalle='#1c62d6')
    P('dj', '#ff5a8a', '#2b2b38', gorro='boina', gcol='#1fd0c0', pelo='#3a2417', piel='#a86a44', detalle='#ffd23c', lentes=True); P('marina', '#1fb0c8', '#f4efe2', gorro='dama', gcol='#f0d99a', falda=True, pelo='#8a5230', piel='#d9a07a'); P('directora', '#26262c', '#26262c', gorro='boina', gcol='#c8282f', pelo='#d9b26a', piel='#eab898', lentes=True, bufanda='#c8282f')
    P('piloto', '#1b2a4a', '#1b2a4a', gorro='jefe', gcol='#1b2a4a', pelo='#2b1d14', piel='#c98f6a'); P('azafata', '#a3231d', '#22283a', gorro='dama', gcol='#a3231d', falda=True, pelo='#2b1d14', chongo=True, piel='#e2ac8b'); P('reportera', '#e8b04a', '#33343c', gorro='', pelo='#6b2f1c', falda=True, piel='#e6b595', detalle='#2f6d8a')
    P('abuelo', '#5b4433', '#3a3128', gorro='boina', gcol='#6b5038', bigote='#eeeae2', pelo='#eeeae2', bufanda='#c8352c', lentes=True)
    ns['terminar'](OUT+'/ep_gente.glb', .35, 12, .6, 60)
def libre():
    # patrulla: sedán con torreta, defensa y franjas
    coche('patrulla', 4.6, .93, 1.46, .88, .24, .35); p = next(q for q in Pieza.todas if q.n == 'patrulla')
    p.caja((-.35, 0, 1.53), (.3, 1.16, .07), 'mate', '#16181b', .02); p.caja((-.35, .36, 1.61), (.24, .44, .12), 'neonR', '#ff2030', .035, seg=2); p.caja((-.35, -.36, 1.61), (.24, .44, .12), 'neonA', '#2060ff', .035, seg=2); p.caja((-.35, 0, 1.6), (.22, .2, .1), 'metal', '#c9ced4', .02)
    ambos(lambda s: (p.caja((-.1, s*.935, .66), (2.1, .012, .34), 'mate', '#16233f', .003), p.caja((-.1, s*.94, .47), (3.0, .012, .05), 'mate', '#e8c23c', .002), p.caja((1.75, s*.9, .62), (.7, .02, .28), 'mate', '#16233f', .004)))
    p.tubo([(2.28, -.7, .35), (2.42, -.62, .62), (2.42, .62, .62), (2.28, .7, .35)], .035, 8, 'mate', '#101214'); p.caja((2.4, 0, .5), (.05, .9, .09), 'mate', '#101214', .02); p.cil((-1.9, .45, .95), (-1.98, .45, 1.75), .008, seg=5, col='#101214')
    # camioneta
    coche('suv', 4.9, 1.0, 1.84, 1.08, .36, .41, (-2.15, -1.95, .35, 1.0)); p = next(q for q in Pieza.todas if q.n == 'suv')
    ambos(lambda s: (p.cil((-1.8, s*.66, 1.93), (.3, s*.66, 1.93), .025, seg=8, mat='metal', col='#9aa2aa'), p.caja((0, s*1.05, .42), (2.5, .16, .05), 'mate', '#16181b', .015)))
    p.caja((2.4, 0, .78), (.06, 1.05, .24), 'mate', '#0d0f11', .02); [p.caja((2.44, 0, .7+k*.07), (.03, 1.0, .02), 'metal', '#c9ced4', .004) for k in range(3)]
    # moto de calle
    p = Pieza('motoc'); casco(p, [(-.5, .10, .72, .84, 2.4), (-.25, .15, .70, .86, 3), (.05, .15, .70, .90, 2.6), (.35, .17, .66, 1.02, 2.4), (.55, .12, .70, .98, 2.2)])
    casco(p, [(-.86, .05, .90, .98, 2.4), (-.55, .13, .82, .95, 3), (-.1, .13, .80, .90, 3)], 'mate', '#17181a'); casco(p, [(.42, .16, .62, 1.0, 2.4), (.66, .15, .66, 1.12, 2.4), (.84, .07, .78, 1.0, 2.2)]); p.caja((.7, 0, 1.18), (.05, .22, .24), 'cristal', '#0c1218', .02, (0, -38, 0)); p.caja((.85, 0, .9), (.05, .16, .1), 'faroB', '#fff6dd', .02, seg=2); p.caja((-.88, 0, .92), (.04, .12, .05), 'faroR', '#ff2a1a', .01)
    p.caja((.08, 0, .5), (.46, .3, .34), 'metal', '#8d949b', .05, seg=2); [p.caja((.12, 0, .4+k*.055), (.42, .33, .018), 'metal', '#c9ced4', .004) for k in range(4)]; p.tubo([(.2, .15, .42), (.0, .19, .28), (-.5, .19, .32), (-.82, .19, .52)], .04, 10, 'metal', '#b9bfc5')
    ambos(lambda s: (p.cil((.52, s*.09, 1.0), (.74, s*.09, .33), .028, seg=10, mat='metal', col='#d9a63c'), p.cil((-.12, s*.1, .42), (-.68, s*.1, .33), .03, seg=8, mat='metal', col='#5b6168'), p.cil((.5, s*.08, 1.07), (.42, s*.36, 1.06), .016, seg=8, mat='mate', col='#17181a'), p.cil((.44, s*.27, 1.062), (.42, s*.38, 1.058), .024, seg=8, mat='mate', col='#0c0d0e'), p.cil((-.1, s*.12, .36), (-.1, s*.3, .36), .018, seg=6, mat='metal', col='#8d949b')))
    for i, x in enumerate((.76, -.70)):
        q = Pieza(f'motoc_r{i}', (x, 0, .33), 'motoc'); q.torno((x, -.08, .33), (0, 1, 0), [(.22, 0), (.29, .01), (.33, .05), (.33, .11), (.29, .15), (.22, .16)], 26, 'mate', '#17181a', tapas=False); q.torno((x, -.07, .33), (0, 1, 0), [(.225, 0), (.23, .14), (.2, .14), (.2, 0)], 24, 'metal', '#2a2d31', tapas=False); q.torno((x, -.095, .33), (0, 1, 0), [(.13, 0), (.13, .012)], 20, 'metal', '#c9ced4'); q.cil((x, -.1, .33), (x, .1, .33), .035, seg=10, mat='metal', col='#9aa2aa')
        for k in range(5): a = k*2*pi/5; q.caja((x+cos(a)*.12, 0, .33+sin(a)*.12), (.2, .05, .035), 'metal', '#2a2d31', .008, (0, -math.degrees(a), 0))
    # camión blindado
    p = Pieza('blindado'); p.caja((-.9, 0, 1.6), (4.2, 2.3, 2.1), 'laca', '#ffffff', .09, seg=2); casco(p, [(1.15, 1.08, .55, 2.35, 7), (1.9, 1.08, .5, 2.3, 7), (2.35, 1.06, .5, 1.55, 6), (3.2, 1.0, .5, 1.36, 6), (3.3, .92, .6, 1.24, 5)]); p.caja((2.16, 0, 1.92), (.05, 1.7, .5), 'cristal', '#0c1218', .02, (0, -32, 0))
    ambos(lambda s: (p.caja((1.6, s*1.085, 1.86), (.55, .03, .42), 'cristal', '#0c1218', .02), p.caja((3.28, s*.7, 1.0), (.08, .26, .2), 'faroB', '#fff6dd', .03, seg=2), p.caja((-3.01, s*.95, 1.0), (.05, .18, .3), 'faroR', '#ff2a1a', .02), p.caja((-.9, s*1.16, 1.35), (4.1, .03, .22), 'mate', '#c8a02c', .005), p.caja((-.9, s*1.165, 2.0), (.5, .03, .22), 'cristal', '#0c1218', .01), [p.bola((x, s*1.16, z), .035, 'metal', '#9aa2aa', 8) for x in (-2.8, -2.0, -1.2, -.4, .4, 1.05) for z in (.7, 2.5)]))
    p.caja((-3.02, 0, 1.6), (.05, 1.7, 1.7), 'laca', '#ffffff', .02); p.cil((-3.06, .1, 1.55), (-3.06, .1, 1.75), .03, mat='metal', col='#c9ced4'); p.caja((3.36, 0, .66), (.18, 2.2, .3), 'metal', '#5b6168', .05, seg=2); p.caja((-.9, 0, .5), (4.2, 1.6, .3), 'mate', '#101214', .03); p.caja((1.5, 0, 2.42), (.24, 1.2, .1), 'foco', '#ffb03c', .03)
    for i, (x, s) in enumerate(((2.45, 1), (2.45, -1), (-1.9, 1), (-1.9, -1))): rueda(f'blindado_r{i}', .5, .34, (x, s*.98, .5), 'blindado', '#5b6168')
    # helicóptero
    p = Pieza('heli'); casco(p, [(-1.6, .35, 1.3, 2.2, 2.4), (-.9, .85, .75, 2.5, 2.6), (.4, .98, .55, 2.55, 2.8), (1.5, .85, .6, 2.2, 2.6), (2.3, .5, .72, 1.6, 2.3), (2.6, .15, .9, 1.25, 2)]); casco(p, [(.75, .93, 1.25, 2.47, 2.7), (1.5, .84, 1.2, 2.24, 2.6), (2.28, .5, 1.15, 1.68, 2.3)], 'cristal', '#0c1218', inf=.02); casco(p, [(-6.0, .1, 2.0, 2.25, 2.2), (-1.4, .32, 1.5, 2.2, 2.4)]); p.prisma([(-6.3, 3.3), (-5.9, 3.3), (-5.2, 2.2), (-5.9, 2.0)], -.04, .04, 'y', 'laca', '#ffffff', .01); p.caja((-5.2, 0, 2.15), (.5, 1.9, .05), 'laca', '#ffffff', .01); casco(p, [(-1.2, .3, 2.45, 2.75, 3), (.1, .42, 2.45, 2.95, 3), (.7, .3, 2.45, 2.75, 3)], 'mate', '#22262b'); p.cil((-.1, 0, 2.9), (-.1, 0, 3.25), .07, mat='metal', col='#5b6168')
    ambos(lambda s: (p.tubo([(1.7, s*1.0, .22), (1.45, s*1.0, .08), (-1.5, s*1.0, .08)], .05, 8, 'mate', '#17181a'), p.cil((.9, s*.75, .7), (.9, s*1.0, .1), .04, seg=8, col='#17181a'), p.cil((-.8, s*.7, .8), (-.8, s*1.0, .1), .04, seg=8, col='#17181a'), p.caja((-.3, s*.96, 1.75), (.8, .06, .6), 'cristal', '#0c1218', .02))); p.bola((1.7, 0, .52), .2, 'foco', '#fff6dd', 12)
    q = Pieza('heli_rotor', (-.1, 0, 3.25), 'heli'); q.cil((-.1, 0, 3.2), (-.1, 0, 3.36), .16, mat='metal', col='#5b6168'); [q.caja((-.1+cos(a)*2.6, sin(a)*2.6, 3.28), (4.8, .26, .03), 'mate', '#17181a', .008, (4, 0, math.degrees(a))) for a in (0, pi/2, pi, 3*pi/2)]
    q = Pieza('heli_cola', (-6.05, .14, 2.75), 'heli'); [q.caja((-6.05+cos(a)*.38, .14, 2.75+sin(a)*.38), (.74, .02, .1), 'mate', '#17181a', .004, (0, -math.degrees(a), 0)) for a in (0, pi/2, pi, 3*pi/2)]
    # armas: cañón hacia +X, empuñadura en el origen
    N, A, M_ = '#1a1c1f', '#5b6168', '#6b4426'
    p = Pieza('w_pistola'); p.caja((.07, 0, .055), (.2, .028, .036), 'metal', A, .005); p.caja((.06, 0, .03), (.17, .026, .02), 'mate', N, .003); p.caja((-.012, 0, -.02), (.044, .028, .1), 'mate', N, .008, (0, 14, 0)); p.cil((.16, 0, .055), (.185, 0, .055), .008, seg=8, mat='metal', col=N); p.caja((-.02, 0, .078), (.012, .014, .01), 'mate', N, 0); p.tubo([(.03, 0, .02), (.05, 0, -.012), (.075, 0, .02)], .004, 6, 'mate', N)
    p = Pieza('w_sub'); p.caja((.08, 0, .06), (.3, .04, .06), 'mate', N, .006); p.cil((.22, 0, .065), (.34, 0, .065), .012, seg=10, mat='metal', col=A); p.caja((0, 0, -.02), (.045, .03, .11), 'mate', N, .008, (0, 12, 0)); p.caja((.12, 0, -.05), (.035, .024, .17), 'metal', A, .005, (0, -8, 0)); p.tubo([(-.06, 0, .07), (-.24, 0, .07), (-.24, 0, -.03)], .009, 6, 'metal', A); p.caja((.1, 0, .1), (.12, .02, .02), 'mate', N, .003)
    p = Pieza('w_escopeta'); p.cil((.05, 0, .07), (.68, 0, .07), .014, seg=12, mat='metal', col=A); p.cil((.1, 0, .04), (.6, 0, .04), .012, seg=10, mat='metal', col=N); p.caja((.38, 0, .04), (.18, .045, .045), 'madera', M_, .012); p.caja((.03, 0, .05), (.2, .04, .07), 'metal', N, .008); p.prisma([(-.05, .08), (-.36, .03), (-.38, -.08), (-.3, -.08), (-.06, .02)], -.02, .02, 'y', 'madera', M_, .008)
    p = Pieza('w_fusil'); p.caja((.12, 0, .06), (.36, .045, .07), 'mate', N, .008); p.cil((.3, 0, .065), (.62, 0, .065), .011, seg=10, mat='metal', col=A); p.caja((.38, 0, .06), (.2, .05, .05), 'mate', '#4a5240', .01); p.cil((.58, 0, .065), (.65, 0, .065), .018, seg=10, mat='metal', col=N); p.caja((0, 0, -.02), (.045, .032, .11), 'mate', N, .008, (0, 14, 0)); p.prisma([(.1, .03), (.16, .03), (.2, -.13), (.14, -.15)], -.014, .014, 'y', 'metal', A, .004); p.prisma([(-.06, .09), (-.3, .09), (-.31, -.04), (-.25, -.04), (-.06, .03)], -.018, .018, 'y', 'mate', '#4a5240', .006); p.cil((.02, 0, .13), (.2, 0, .13), .02, seg=12, mat='mate', col=N); p.caja((.1, 0, .105), (.04, .02, .03), 'mate', N, .003)
    p = Pieza('w_lanza'); p.torno((-.5, 0, .1), (1, 0, 0), [(.075, 0), (.05, .1), (.05, .95), (.062, .97), (.062, 1.05), (.045, 1.05), (.045, .2)], 18, 'mate', '#4a5240', tapas=False); p.caja((0, 0, -.01), (.045, .035, .12), 'mate', N, .008); p.caja((.2, 0, .0), (.045, .035, .1), 'mate', N, .008); p.caja((.08, .06, .16), (.12, .03, .06), 'mate', N, .008); p.torno((.5, 0, .1), (1, 0, 0), [(.04, 0), (.055, .06), (.04, .16), (0, .24)], 14, 'mate', '#7d2f33')
    p = Pieza('w_bate'); p.torno((-.06, 0, 0), (1, 0, 0), [(.022, 0), (.024, .02), (.014, .04), (.016, .3), (.034, .62), (.036, .78), (.02, .83), (0, .835)], 14, 'madera', '#a87443')
    p = Pieza('w_cohete'); p.torno((-.3, 0, 0), (1, 0, 0), [(.03, 0), (.04, .05), (.04, .35), (.06, .42), (.045, .55), (0, .66)], 14, 'mate', '#7d2f33'); [p.caja((-.27, cos(a)*.06, sin(a)*.06), (.1, .01+.07*abs(cos(a)), .01+.07*abs(sin(a))), 'mate', N, .002) for a in (0, pi/2, pi, 3*pi/2)]
    # cosas para recoger
    p = Pieza('c_vida'); p.caja((0, 0, .17), (.42, .16, .32), 'mate', '#f4f4f0', .03, seg=2); ambos(lambda s: (p.caja((0, s*.082, .17), (.2, .01, .06), 'neonR', '#ff2a3a', 0), p.caja((0, s*.082, .17), (.06, .01, .2), 'neonR', '#ff2a3a', 0))); p.tubo([(-.08, 0, .33), (-.07, 0, .38), (.07, 0, .38), (.08, 0, .33)], .012, 6, col='#33373d')
    p = Pieza('c_chaleco'); casco(p, [(-.12, .1, .05, .5, 3), (-.09, .24, 0, .56, 3.4), (.09, .24, 0, .56, 3.4), (.12, .1, .05, .5, 3)], 'mate', '#22304a'); [p.caja((.125, y, .16), (.03, .13, .14), 'mate', '#17202f', .01) for y in (-.13, .13)]; p.caja((.125, 0, .4), (.02, .22, .06), 'foco', '#4fa8ff', .005)
    p = Pieza('c_balas'); p.caja((0, 0, .12), (.36, .24, .22), 'mate', '#4a5240', .012); p.caja((0, 0, .245), (.38, .26, .04), 'mate', '#3c4434', .01); p.caja((0, .125, .13), (.2, .01, .06), 'foco', '#ffc22e', 0); p.caja((0, -.125, .13), (.2, .01, .06), 'foco', '#ffc22e', 0)
    p = Pieza('c_maletin'); p.caja((0, 0, .2), (.5, .15, .36), 'metal', '#8d949b', .02, seg=2); [p.caja((x, 0, .2), (.03, .16, .37), 'metal', '#c9ced4', .004) for x in (-.17, .17)]; p.tubo([(-.08, 0, .38), (-.07, 0, .44), (.07, 0, .44), (.08, 0, .38)], .012, 6, col='#17181a')
    p = Pieza('c_dinero'); [p.caja((x, y, .05+z*.075), (.2, .1, .065), 'mate', '#7fae7a', .006, (0, 0, x*30)) for x in (-.11, .11) for y in (-.06, .06) for z in range(2)]; p.caja((0, 0, .05), (.42, .03, .1), 'mate', '#f2ead0', .002)
    terminar(OUT+'/ep_libre.glb', .5, 12, .5)
limpiar(); globals()[CUAL]()
