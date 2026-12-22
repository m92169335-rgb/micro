import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
OUT, CUAL = sys.argv[1], sys.argv[2]
NEG, VER, ROJ, LAT, ACE = '#1b1d20', '#1f4a38', '#a3231d', '#d9a63c', '#9aa1a8'
def rueda(P, x, r, ys, rayos=12, contra=True):
    for y in ys:
        s = 1 if y > 0 else -1
        P.torno((x, y-.05*s, 0+r), (0, s, 0), [(r-.09, 0), (r, 0), (r, .1), (r-.09, .1), (r-.09, 0)], 28, 'metal', ACE)
        P.torno((x, y-.06*s, r), (0, s, 0), [(.0, -.02), (.13, -.02), (.13, .15), (0, .15)], 14, 'mate', ROJ)
        for i in range(rayos):
            a = 2*math.pi*i/rayos; P.cil((x+.1*math.cos(a), y, r+.1*math.sin(a)), (x+(r-.07)*math.cos(a), y, r+(r-.07)*math.sin(a)), .032, .026, 6, 'mate', ROJ)
        if contra: P.prisma([(x+(r-.08)*math.cos(t), r+(r-.08)*math.sin(t)) for t in [math.radians(200+i*14) for i in range(11)]], y-.03, y+.05, 'y', 'mate', ROJ)
def topes(P, x, s):
    P.caja((x, 0, 1.0), (.14, 2.5, .34), 'mate', ROJ)
    for y in (-.85, .85): P.torno((x, y, 1.0), (s, 0, 0), [(.11, 0), (.11, .3), (.07, .3), (.07, .42), (.21, .44), (.19, .5), (0, .52)], 16, 'metal', '#3a3d40')
    P.caja((x+.14*s, 0, .98), (.3, .12, .16), 'metal', '#333333')
def loco():
    c = Pieza('loco')
    c.caja((.1, 0, .98), (7.3, 1.0, .3), 'mate', NEG); c.caja((-.1, 0, 1.36), (7.4, 2.5, .07), 'mate', NEG, .01)
    for y in (-1.25, 1.25): c.caja((-.1, y, 1.31), (7.4, .05, .17), 'mate', ROJ)
    # caldera
    c.torno((-1.5, 0, 2.2), (1, 0, 0), [(.86, 0), (.86, .5), (.8, .7), (.8, 4.1)], 36, 'laca', VER)
    c.torno((2.6, 0, 2.2), (1, 0, 0), [(.83, 0), (.83, 1.12), (.79, 1.16), (0, 1.16)], 36, 'mate', NEG)
    c.torno((3.74, 0, 2.2), (1, 0, 0), [(.68, 0), (.66, .06), (.4, .14), (0, .17)], 32, 'mate', '#24272a'); c.torno((3.9, 0, 2.2), (1, 0, 0), [(.05, 0), (.05, .1), (0, .12)], 10, 'metal', LAT)
    for a in (0, 120, 240): c.cil((3.95, 0, 2.2), (3.95, .22*math.sin(math.radians(a)), 2.2+.22*math.cos(math.radians(a))), .015, seg=6, mat='metal', col=ACE)
    for x in (-.85, .15, 1.15, 2.1, 2.6): c.torno((x, 0, 2.2), (1, 0, 0), [(.8, 0), (.822, 0), (.822, .06), (.8, .06)], 36, 'metal', LAT)
    c.torno((3.1, 0, 2.9), (0, 0, 1), [(.34, 0), (.24, .16), (.22, .75), (.3, .8), (.3, .9), (.24, .92), (.2, .75), (0, .7)], 24, 'mate', NEG); c.torno((3.1, 0, 3.68), (0, 0, 1), [(.3, 0), (.325, .02), (.325, .08), (.3, .1)], 24, 'metal', LAT)
    c.torno((1.55, 0, 2.9), (0, 0, 1), [(.42, 0), (.33, .12), (.33, .4), (.25, .56), (.1, .63), (0, .64)], 24, 'metal', LAT); c.torno((.3, 0, 2.9), (0, 0, 1), [(.4, 0), (.31, .12), (.31, .34), (.22, .46), (0, .5)], 24, 'laca', VER)
    c.torno((-.75, -.12, 3.0), (0, 0, 1), [(.05, 0), (.05, .22), (.08, .24), (.08, .36), (0, .4)], 12, 'metal', LAT); c.torno((-.75, .14, 3.0), (0, 0, 1), [(.07, 0), (.07, .3), (0, .33)], 12, 'metal', LAT)
    c.torno((.92, 0, 3.02), (0, 0, 1), [(.0, .28), (.05, .27), (.08, .16), (.14, .02), (.14, 0)], 16, 'metal', LAT)
    c.prisma([(2.55, 1.35), (3.75, 1.35), (3.6, 1.75), (2.7, 1.75)], -.62, .62, 'y', 'mate', NEG)
    for y in (-1, 1):
        c.torno((2.5, y*1.12, .74), (1, 0, 0), [(0, -.02), (.3, 0), (.31, .06), (.31, .9), (.3, .96), (0, .98)], 24, 'laca', VER); c.torno((2.42, y*1.12, .74), (1, 0, 0), [(.12, 0), (.12, .1)], 12, 'metal', LAT)
        c.caja((2.98, y*1.12, 1.14), (.9, .42, .3), 'mate', NEG); c.caja((1.95, y*1.12, .74), (1.1, .07, .05), 'metal', ACE)
        c.tubo([(-1.4, y*.9, 2.72), (3.5, y*.9, 2.72)], .022, 6, 'metal', LAT); c.tubo([(3.3, y*.7, 2.55), (3.3, y*.92, 1.9), (3.1, y*1.1, 1.3)], .06, 8, 'metal', '#b5653a')
        for x in (-.5, 1.2, 2.9): c.cil((x, y*.78, 2.6), (x, y*.9, 2.72), .02, seg=6, mat='metal', col=LAT)
        c.caja((.1, y*1.03, 1.62), (1.7, .42, .46), 'laca', VER, .04, seg=2); c.torno((-1.1, y*1.05, 1.62), (1, 0, 0), [(0, 0), (.17, .02), (.17, .28), (0, .3)], 14, 'metal', LAT)
        c.tubo([(1.0, y*1.0, 1.5), (1.9, y*.98, 1.55), (2.6, y*.9, 1.5)], .03, 6, 'metal', '#b5653a')
        for x in (3.65, -3.55): c.caja((x-.05, y*1.18, .72), (.34, .26, .04), 'mate', NEG); c.caja((x-.05, y*1.18, 1.05), (.03, .05, .65), 'mate', NEG)
        # faros
        c.torno((3.5, y*.86, 1.58), (1, 0, 0), [(0, -.12), (.13, -.08), (.15, .1), (.17, .12), (.15, .13)], 18, 'metal', LAT); c.torno((3.6, y*.86, 1.58), (1, 0, 0), [(.14, 0), (.1, .02), (0, .03)], 16, 'foco', '#fff2cc'); c.caja((3.48, y*.86, 1.41), (.08, .08, .1), 'mate', NEG)
    c.torno((3.55, 0, 3.16), (1, 0, 0), [(0, -.14), (.16, -.1), (.18, .12), (.2, .14), (.18, .15)], 18, 'metal', LAT); c.torno((3.67, 0, 3.16), (1, 0, 0), [(.17, 0), (.1, .02), (0, .03)], 16, 'foco', '#fff2cc'); c.caja((3.5, 0, 2.98), (.1, .1, .1), 'mate', NEG)
    topes(c, 3.68, 1)
    # quitanieves
    for y in (-1, 1): c.prisma([(3.9, 0), (4.75, 0), (3.95, y*1.3), (3.75, y*1.3)], .16, .2, 'z', 'mate', ROJ)
    bm = bmesh.new(); f = lambda x, y, z: bm.verts.new((x, y, z)); 
    for y in (-1, 1):
        a = [f(4.85, 0, .14), f(4.45, 0, .55), f(4.4, 0, .82), f(4.0, y*1.32, .86), f(3.92, y*1.3, .55), f(4.05, y*1.32, .14)]
        for q in ((0, 1, 4, 5), (1, 2, 3, 4)): bm.faces.new([a[i] for i in q]).smooth = True
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=.001); bmesh.ops.solidify(bm, geom=bm.faces[:], thickness=.05); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); c._mete(bm, 'laca', ROJ)
    # cabina
    X0, X1 = -3.75, -1.5
    c.caja(((X0+X1)/2, 0, 1.42), (X1-X0, 2.5, .08), 'madera', '#7a5636')
    for y in (-1, 1):
        c.caja(((X0+X1)/2+.35, y*1.25, 1.95), (1.55, .06, 1.02), 'laca', VER); c.caja(((X0+X1)/2+.35, y*1.285, 1.95), (1.3, .012, .74), 'laca', '#275c46', .004)
        for x in (X1-.05, X1-1.5): c.caja((x, y*1.25, 3.0), (.1, .06, 1.12), 'laca', VER)
        c.caja(((X0+X1)/2+.35, y*1.26, 2.47), (1.6, .1, .05), 'madera', '#8a5a34'); c.caja(((X0+X1)/2+.35, y*1.25, 3.5), (1.56, .06, .14), 'laca', VER)
        c.cil((X0+.05, y*1.24, 1.3), (X0+.05, y*1.24, 3.5), .025, seg=8, mat='metal', col=LAT); c.cil((X1-1.6, y*1.31, 1.3), (X1-1.6, y*1.31, 2.4), .018, seg=8, mat='metal', col=LAT)
        # frente con ventanilla
        c.caja((X1, y*1.05, 1.95), (.06, .46, 1.02), 'laca', VER); c.caja((X1, y*.72, 3.45), (.06, 1.1, .22), 'laca', VER); c.caja((X1, y*1.24, 2.95), (.06, .08, .95), 'laca', VER); c.caja((X1, y*.4, 3.12), (.06, .1, .5), 'laca', VER)
        c.caja((X1+.02, y*.82, 3.0), (.01, .76, .8), 'vidrio', '#dfeef5', 0)
        c.caja((X1+.35, y*1.3, 1.95), (.02, .02, .02), 'mate', NEG)
        c.caja((-3.05, y*.9, 1.86), (.42, .42, .08), 'cuero', '#5b3220', .03, seg=2); c.cil((-3.05, y*.9, 1.45), (-3.05, y*.9, 1.84), .04, seg=8, mat='metal', col='#333333')
    c.caja((X1, 0, 3.35), (.06, .8, .3), 'laca', VER)
    techo = [(y, 3.52+.34*(1-(y/1.45)**2)) for y in [i*.29-1.45 for i in range(11)]]
    c.prisma(techo+[(y, z-.06) for y, z in techo[::-1]], X0-.35, X1+.2, 'x', 'mate', NEG); c.prisma([(y*.93, z+.0) for y, z in techo]+[(y*.93, z+.13*(1-(y/1.45)**4)+.005) for y, z in techo[::-1]], X0-.3, X1+.12, 'x', 'nieve', '#f3f7fb', .02)
    # tablero
    c.torno((X1-.42, 0, 2.2), (1, 0, 0), [(0, 0), (.72, .01), (.8, .08), (.8, .5)], 32, 'mate', '#26282b')
    c.caja((X1-.46, 0, 1.82), (.1, .52, .4), 'mate', '#17181a'); c.caja((X1-.525, 0, 1.82), (.02, .4, .22), 'fuego', '#ff8a2a', 0)
    for y, z, r in ((-.32, 2.62, .13), (0, 2.72, .15), (.32, 2.62, .13)): c.torno((X1-.4, y, z), (-1, 0, 0), [(0, 0), (r, 0), (r, .08), (r-.02, .1)], 20, 'metal', LAT); c.torno((X1-.49, y, z), (-1, 0, 0), [(r-.02, 0), (0, .003)], 20, 'mate', '#f4efdf'); c.caja((X1-.5, y+.02, z+.03), (.01, .012, r*1.1), 'mate', '#aa1111', 0, rot=(35, 0, 0)) 
    c.tubo([(X1-.45, -.5, 2.5), (X1-.55, -.5, 2.2), (X1-.45, -.6, 1.6)], .025, 6, 'metal', '#b5653a'); c.tubo([(X1-.45, .5, 2.5), (X1-.55, .5, 2.2), (X1-.45, .6, 1.6)], .025, 6, 'metal', '#b5653a')
    for y in (-.5, .5): c.torno((X1-.55, y, 2.2), (-1, 0, 0), [(.07, 0), (.075, .02), (.07, .04)], 12, 'mate', ROJ)
    p = Pieza('acelerador', (X1-.5, 0, 2.45), 'loco'); p.cil((X1-.52, 0, 2.45), (X1-.62, -.62, 2.5), .02, seg=8, mat='metal', col=ACE); p.bola((X1-.63, -.66, 2.5), .045, 'mate', ROJ); p.bola((X1-.5, 0, 2.45), .06, 'metal', LAT)
    p = Pieza('freno', (X1-.55, -.95, 2.05), 'loco'); p.cil((X1-.55, -.95, 2.05), (X1-.85, -.95, 2.2), .02, seg=8, mat='metal', col=LAT); p.bola((X1-.88, -.95, 2.215), .045, 'madera', '#6b3d20'); p.cil((X1-.55, -.95, 1.45), (X1-.55, -.95, 2.08), .05, seg=10, mat='metal', col=LAT)
    # ruedas
    for i, x in enumerate((-1.45, 0, 1.45)): w = Pieza(f'motriz{i}', (x, 0, .66), 'loco'); rueda(w, x, .66, (-.56, .56)); w.cil((x, -.56, .66), (x, .56, .66), .08, mat='metal', col='#555555'); [w.cil((x+.27*(y > 0), y*.6, .66-.27*(y < 0)), (x+.27*(y > 0), y*1.0, .66-.27*(y < 0)), .06, seg=10, mat='metal', col=ACE) for y in (-1, 1)]
    for i, x in enumerate((3.05, -2.85)): w = Pieza(f'menor{i}', (x, 0, .42), 'loco'); rueda(w, x, .42, (-.56, .56), 9, False); w.cil((x, -.56, .42), (x, .56, .42), .07, mat='metal', col='#555555')
    for y, n in ((.86, 'I'), (-.86, 'D')):   # bielas: su origen es el muñón
        p = Pieza('acople'+n, (0, 0, .66), 'loco'); p.caja((0, y, .66), (2.95, .05, .11), 'metal', ACE, .01); [p.torno((x, y-.04, .66), (0, 1, 0), [(0, 0), (.1, 0), (.1, .08), (0, .08)], 14, 'metal', LAT) for x in (-1.45, 0, 1.45)]
        q = Pieza('motriz'+n, (0, 0, .66), 'loco'); s = .09 if y > 0 else -.09; q.caja((.98, y+s, .66), (1.95, .05, .13), 'metal', ACE, .01); q.torno((0, y+s-.04, .66), (0, 1, 0), [(0, 0), (.12, 0), (.12, .09), (0, .09)], 14, 'metal', LAT)
        z = Pieza('cruceta'+n, (1.95, 0, .74), 'loco'); z.caja((1.95, y+s*2.3, .74), (.22, .16, .24), 'metal', ACE); z.cil((1.95, y+s*2.3, .74), (3.0, y+s*2.3, .74), .04, seg=10, mat='metal', col=ACE)
    terminar(OUT+'/loco.glb')
def tender():
    c = Pieza('tender'); c.caja((0, 0, 1.0), (4.5, 1.1, .26), 'mate', NEG); c.caja((0, 0, 1.36), (4.6, 2.5, .08), 'mate', NEG)
    c.caja((-.1, 0, 1.92), (4.2, 2.44, 1.06), 'laca', VER, .06, seg=2)
    for y in (-1, 1):
        for x in (-1.35, .0, 1.3): c.caja((x-.1, y*1.225, 1.92), (1.14, .015, .74), 'laca', '#275c46', .004)
        c.caja((-.1, y*1.235, 2.4), (4.1, .02, .035), 'metal', LAT, 0); c.caja((-.1, y*1.235, 1.45), (4.1, .02, .035), 'metal', LAT, 0); c.caja((.35, y*1.15, 2.62), (3.2, .06, .4), 'laca', VER)
    for x in (-1.25, 1.95): c.caja((x, 0, 2.62), (.06, 2.3, .4), 'laca', VER)
    r = random.Random(3)
    for i in range(150):
        x, y = r.uniform(-1.1, 1.8), r.uniform(-1.02, 1.02); z = 2.5+.42*(1-(x-.4)**2/3)*(1-(y/1.3)**2)*r.uniform(.6, 1); s = r.uniform(.12, .26); c.caja((x, y, z), (s, s*.8, s*.75), 'carbon', '#16171a', .03, (r.uniform(0, 90),)*3, var=.4)
    c.torno((-1.75, 0, 2.44), (0, 0, 1), [(.28, 0), (.28, .1), (0, .14)], 18, 'mate', NEG); c.caja((-1.72, 0, 2.47), (.8, 2.2, .07), 'nieve', '#f3f7fb', .03, seg=2); topes(c, -2.32, -1)
    for i, x in enumerate((-1.55, 0, 1.55)): 
        w = Pieza(f'eje{i}', (x, 0, .46), 'tender'); rueda(w, x, .46, (-.56, .56), 10, False); w.cil((x, -.56, .46), (x, .56, .46), .07, mat='metal', col='#555555')
        for y in (-1, 1): c.caja((x, y*.78, .55), (.3, .16, .34), 'mate', NEG); c.caja((x, y*.8, .82), (.95, .08, .1), 'mate', '#2c2f33')
    terminar(OUT+'/tender.glb')
def coche(nombre, COL, COL2, FR):
    LARG, AN, N = 12.6, 1.32, 8; c = Pieza('coche'); H = LARG/2-.75
    c.caja((0, 0, 1.0), (LARG, 1.0, .24), 'mate', NEG); c.caja((0, 0, 1.18), (LARG, 2.56, .1), 'mate', NEG); c.caja((0, 0, 1.25), (LARG-.1, 2.5, .05), 'madera', '#8b6440')
    paso = 2*H/N
    for y in (-1, 1):
        c.caja((0, y*AN, 1.68), (2*H, .07, .96), 'laca', COL); c.caja((0, y*(AN-.045), 1.68), (2*H, .03, .94), 'madera', '#a5713f'); c.caja((0, y*(AN+.04), 2.14), (2*H, .03, .06), 'laca', FR, .005); c.caja((0, y*(AN+.04), 1.3), (2*H, .03, .05), 'laca', FR, .005)
        c.caja((0, y*AN, 3.14), (2*H, .07, .2), 'laca', COL2); c.caja((0, y*(AN-.045), 3.14), (2*H, .03, .2), 'madera', '#a5713f')
        for i in range(N+1):
            x = -H+i*paso; c.caja((x, y*AN, 2.6), (.2, .07, .94), 'laca', COL2); c.caja((x, y*(AN-.045), 2.6), (.18, .03, .94), 'madera', '#a5713f')
            if i < N: c.caja((x+paso/2, y*(AN+.005), 2.6), (paso-.18, .012, .9), 'vidrio', '#dfeef5', 0); c.caja((x+paso/2, y*AN, 2.86), (paso-.18, .04, .03), 'laca', COL2, 0); c.caja((x+paso/2, y*(AN+.045), 1.7), (paso-.26, .012, .6), 'laca', COL, .004, var=.09)
        for x in (-H-.68, H+.68): c.cil((x, y*1.2, 1.2), (x, y*1.2, 3.25), .03, seg=8, mat='metal', col=LAT)
        for s in (-1, 1):
            c.tubo([(s*(H+.68), y*1.2, 2.15), (s*(H+.68), y*.45, 2.15), (s*(H+.68), y*.45, 1.25)], .022, 6, 'metal', LAT); [c.cil((s*(H+.68), y*k, 1.25), (s*(H+.68), y*k, 2.15), .012, seg=5, mat='metal', col=NEG) for k in (.6, .75, .9, 1.05)]
            for k in range(2): c.caja((s*(H+.38), y*(1.32+.0*k), .55+.33*k), (.55, .3, .04), 'madera', '#5d4129')
            c.caja((s*H, y*.9, 2.2), (.07, .86, 2.0), 'laca', COL)
    for s in (-1, 1): c.caja((s*H, 0, 3.0), (.07, .98, .45), 'laca', COL2); c.caja((s*H, 0, 1.75), (.05, .94, 1.0), 'madera', '#7d4f2b'); c.caja((s*H, 0, 2.52), (.02, .7, .5), 'vidrio', '#dfeef5', 0); topes(c, s*(LARG/2-.05), s)
    te = [(y, 3.24+.42*(1-abs(y/1.5)**2.4)) for y in [i*.25-1.5 for i in range(13)]]
    c.prisma(te+[(y, z-.05) for y, z in te[::-1]], -LARG/2-.05, LARG/2+.05, 'x', 'mate', '#4a4d50'); c.prisma([(y*.95, z) for y, z in te]+[(y*.95, z+.16*(1-abs(y/1.5)**5)+.004) for y, z in te[::-1]], -LARG/2, LARG/2, 'x', 'nieve', '#f3f7fb', .03, 2)
    c.caja((0, 0, 3.27), (2*H, 2.3, .02), 'madera', '#c79a63', 0)
    for i in range(-3, 4, 2): c.torno((i*1.35, 0, 3.26), (0, 0, -1), [(.02, 0), (.02, .12), (.12, .15), (.13, .2), (.0, .27)], 14, 'foco', '#ffdfa0')
    for i in range(N):       # bancas encontradas
        x = -H+(i+.5)*paso; s = 1 if i % 2 else -1
        for y in (-1, 1): c.caja((x-.1*s, y*.82, 1.68), (.5, .86, .12), 'cuero', '#7b2f28' if COL != '#a3231d' else '#2e5a4a', .04, seg=2); c.caja((x+.2*s, y*.82, 2.05), (.1, .86, .8), 'cuero', '#7b2f28' if COL != '#a3231d' else '#2e5a4a', .04, seg=2); c.caja((x-.05*s, y*.82, 1.45), (.36, .8, .34), 'madera', '#6b4526')
        for y in (-1, 1): c.caja((x, y*1.18, 3.0), (paso*.9, .22, .03), 'metal', LAT, .005)
    for k, bx in enumerate((-4.3, 4.3)):
        for y in (-1, 1):
            c.caja((bx, y*.78, .62), (2.3, .09, .2), 'mate', '#24272a'); [c.caja((bx+dx, y*.8, .5), (.26, .16, .28), 'mate', NEG) for dx in (-.8, .8)]; [c.cil((bx+dx, y*.8, .68), (bx+dx, y*.8, .92), .07, seg=10, mat='mate', col='#4c1f1b') for dx in (-.2, .2)]
        c.caja((bx, 0, .8), (.4, 1.6, .16), 'mate', NEG)
        for j, dx in enumerate((-.8, .8)): w = Pieza(f'eje{k*2+j}', (bx+dx, 0, .44), 'coche'); rueda(w, bx+dx, .44, (-.56, .56), 9, False); w.cil((bx+dx, -.56, .44), (bx+dx, .56, .44), .07, mat='metal', col='#555555')
    terminar(OUT+f'/{nombre}.glb')
limpiar()
{'loco': loco, 'tender': tender, 'coche1': lambda: coche('coche1', '#a3231d', '#a3231d', '#e9d7a6'), 'coche2': lambda: coche('coche2', '#1f3a5a', '#e6dcc3', '#d9a63c')}[CUAL]()
