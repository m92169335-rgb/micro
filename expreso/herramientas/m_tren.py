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
        for x in (X1-.02, X1-1.5): c.caja((x, y*1.25, 3.0), (.055, .055, 1.12), 'laca', VER)
        c.caja(((X0+X1)/2+.35, y*1.26, 2.47), (1.6, .1, .05), 'madera', '#8a5a34'); c.caja(((X0+X1)/2+.35, y*1.25, 3.5), (1.56, .06, .14), 'laca', VER)
        c.cil((X0+.05, y*1.24, 1.3), (X0+.05, y*1.24, 3.5), .025, seg=8, mat='metal', col=LAT); c.cil((X1-1.6, y*1.31, 1.3), (X1-1.6, y*1.31, 2.4), .018, seg=8, mat='metal', col=LAT)
        # frente con ventanilla
        c.caja((X1, y*1.05, 1.95), (.06, .46, 1.02), 'laca', VER); c.caja((X1, y*.62, 3.545), (.06, 1.24, .09), 'laca', VER); c.caja((X1, y*1.255, 2.98), (.05, .045, 1.1), 'laca', VER); c.caja((X1, y*.4, 3.2), (.045, .035, .62), 'laca', VER)
        c.caja((X1+.02, y*.82, 2.98), (.01, .82, 1.04), 'vidrio', '#dfeef5', 0)
        c.caja((X1+.35, y*1.3, 1.95), (.02, .02, .02), 'mate', NEG)
    c.caja((X1, 0, 3.67), (.06, 1.5, .18), 'laca', VER)
    techo = [(y, 3.52+.34*(1-(y/1.45)**2)) for y in [i*.29-1.45 for i in range(11)]]
    c.prisma(techo+[(y, z-.06) for y, z in techo[::-1]], X0-.35, X1+.2, 'x', 'mate', NEG); c.prisma([(y*.93, z+.0) for y, z in techo]+[(y*.93, z+.13*(1-(y/1.45)**4)+.005) for y, z in techo[::-1]], X0-.3, X1+.12, 'x', 'nieve', '#f3f7fb', .02)
    # ruedas
    for i, x in enumerate((-1.45, 0, 1.45)): w = Pieza(f'motriz{i}', (x, 0, .66), 'loco'); rueda(w, x, .66, (-.56, .56)); w.cil((x, -.56, .66), (x, .56, .66), .08, mat='metal', col='#555555'); [w.cil((x+.27*(y > 0), y*.6, .66-.27*(y < 0)), (x+.27*(y > 0), y*1.0, .66-.27*(y < 0)), .06, seg=10, mat='metal', col=ACE) for y in (-1, 1)]
    for i, x in enumerate((3.05, -2.85)): w = Pieza(f'menor{i}', (x, 0, .42), 'loco'); rueda(w, x, .42, (-.56, .56), 9, False); w.cil((x, -.56, .42), (x, .56, .42), .07, mat='metal', col='#555555')
    for y, n in ((.86, 'I'), (-.86, 'D')):   # bielas: su origen es el muñón
        p = Pieza('acople'+n, (0, 0, .66), 'loco'); p.caja((0, y, .66), (2.95, .05, .11), 'metal', ACE, .01); [p.torno((x, y-.04, .66), (0, 1, 0), [(0, 0), (.1, 0), (.1, .08), (0, .08)], 14, 'metal', LAT) for x in (-1.45, 0, 1.45)]
        q = Pieza('motriz'+n, (0, 0, .66), 'loco'); s = .09 if y > 0 else -.09; q.caja((.98, y+s, .66), (1.95, .05, .13), 'metal', ACE, .01); q.torno((0, y+s-.04, .66), (0, 1, 0), [(0, 0), (.12, 0), (.12, .09), (0, .09)], 14, 'metal', LAT)
        z = Pieza('cruceta'+n, (1.95, 0, .74), 'loco'); z.caja((1.95, y+s*2.3, .74), (.22, .16, .24), 'metal', ACE); z.cil((1.95, y+s*2.3, .74), (3.0, y+s*2.3, .74), .04, seg=10, mat='metal', col=ACE)
    terminar(OUT+'/loco.glb')
def cabina():
    """Interior de la locomotora. Cada pieza 'c_…' se mueve y hace algo; relojes y letreros los pone cabina.js."""
    COB, CRE, VEO, MAD = '#b5653a', '#e6dcc0', '#16302a', '#7c4f2c'
    c = Pieza('cabina'); X = -1.92
    # frente de la caldera con remaches
    c.torno((X, 0, 2.2), (1, 0, 0), [(0, 0), (.7, 0), (.78, .03), (.8, .1), (.8, .5)], 48, 'mate', '#202326'); c.torno((X-.012, 0, 2.2), (1, 0, 0), [(.735, 0), (.765, 0), (.765, .04), (.735, .04)], 48, 'metal', LAT, tapas=False)
    for i in range(28): a = 2*math.pi*i/28; c.bola((X-.004, .69*math.cos(a), 2.2+.69*math.sin(a)), .016, 'metal', '#4a4e52', 8)
    # hogar: marco, hueco y lumbre
    c.caja((X-.03, 0, 1.86), (.07, .66, .5), 'mate', '#15171a', .02); c.caja((X-.068, 0, 1.86), (.012, .5, .34), 'mate', '#070707', 0); c.caja((X-.0755, 0, 1.86), (.004, .47, .31), 'fuego', '#ff8a2a', 0)
    c.caja((X-.12, 0, 1.6), (.26, .74, .04), 'metal', '#5a5e63')
    # tuberías de cobre
    for y in (.54, .27, 0, -.27): c.tubo([(X-.03, y, 2.36), (X-.03, y, 2.5), (X+.02, y*.9, 2.62)], .017, 8, 'metal', COB); c.torno((X-.0, y, 2.36), (-1, 0, 0), [(.036, 0), (.036, .06), (.022, .075), (.022, .11)], 14, 'metal', LAT)
    for y in (-1, 1): c.tubo([(X+.02, y*.62, 2.55), (X-.05, y*.72, 2.2), (X-.03, y*.72, 1.7), (X+.05, y*.62, 1.5)], .024, 8, 'metal', COB); c.torno((X-.05, y*.72, 2.2), (0, 0, 1), [(.036, -.03), (.036, .03)], 12, 'metal', LAT)
    # tablero de relojes: madera con cuatro aros de latón
    c.prisma([(-.42, 2.56), (.56, 2.47), (.80, 2.47), (.80, 2.72), (.57, 2.86), (.14, 2.95), (-.24, 2.945), (-.42, 2.86)], X-.055, X-.02, 'x', 'madera', MAD, .008)
    for y, z, r in ((-.2, 2.745, .165), (.14, 2.79, .125), (.405, 2.71, .12), (.65, 2.605, .115)): c.torno((X-.05, y, z), (-1, 0, 0), [(r+.012, 0), (r+.014, .03), (r+.004, .05), (r-.008, .05), (r-.008, .02)], 36, 'metal', LAT, tapas=False); c.torno((X-.05, y, z), (-1, 0, 0), [(r-.004, 0), (r-.004, .012)], 32, 'mate', CRE)
    # consola del maquinista
    c.prisma([(-1.95, 2.40), (-2.2, 2.40), (-2.44, 2.17), (-2.44, 2.06), (-2.1, 1.9), (-1.95, 1.9)], -1.2, -.36, 'y', 'laca', VEO, .012, 2); [c.cil((x, -1.2, z), (x, -.36, z), .011, seg=8, mat='metal', col=LAT) for x, z in ((-2.2, 2.402), (-2.442, 2.168))]; [c.cil((-2.2, y, 2.402), (-2.442, y, 2.168), .011, seg=8, mat='metal', col=LAT) for y in (-1.2, -.36)]
    c.caja((-1.76, -1.0, 2.15), (.44, .4, .5), 'laca', VEO); c.caja((-2.1, -.78, 1.68), (.3, .74, .46), 'laca', VEO)
    for y in (-.52, -.76, -1.0):
        c.caja((-2.09, y, 2.412), (.2, .03, .014), 'mate', '#0a0b0c', .003)
        for k in (-1, 1): c.prisma([(-2.09+.115*math.cos(math.radians(q)), 2.395+.115*math.sin(math.radians(q))) for q in range(20, 161, 14)]+[(-1.985, 2.395), (-2.195, 2.395)], y+k*.026-.005, y+k*.026+.005, 'y', 'metal', LAT, 0)
    # tablero eléctrico sobre la ventanilla
    c.caja((-1.575, -.67, 3.63), (.05, .86, .2), 'madera', MAD, .01); [c.torno((-1.6, y+.13, 3.655), (-1, 0, 0), [(.036, 0), (.036, .01), (.02, .018), (0, .02)], 18, 'metal', LAT) for y in (-.5, -.7, -.9, -1.1)]
    # paredes por dentro: duela y barandal
    for y in (-1, 1):
        for i in range(9): c.caja((-2.98+i*.165, y*1.205, 1.94), (.158, .02, .94), 'madera', '#94643a', .004)
        c.caja((-2.32, y*1.2, 2.44), (1.5, .05, .04), 'metal', LAT, .008); c.caja((-2.32, y*1.2, 1.5), (1.5, .035, .08), 'madera', '#5d3b20')
    for i in range(14): c.caja((-2.65, -1.17+i*.18, 3.5+.34*(1-((-1.17+i*.18)/1.45)**2)-.015), (2.4, .172, .02), 'madera', '#a87c4c', .003, rot=(math.degrees(math.atan(-2*.34*(-1.17+i*.18)/1.45**2)), 0, 0))
    c.torno((-2.55, 0, 3.8), (0, 0, -1), [(.03, 0), (.03, .05), (.11, .08), (.115, .1)], 20, 'metal', LAT); c.torno((-2.55, 0, 3.7), (0, 0, -1), [(.1, 0), (.09, .05), (.05, .085), (0, .095)], 18, 'foco', '#ffe2ac')
    for y in (-.38, -.24): c.torno((-2.3, y, 3.8), (0, 0, -1), [(.03, 0), (.03, .1), (.012, .12)], 12, 'metal', LAT)
    # cajón del carbón
    c.caja((-3.34, .465, 1.72), (.62, .04, .5), 'madera', '#5d3b20'); c.caja((-3.045, .82, 1.72), (.04, .74, .5), 'madera', '#5d3b20'); c.caja((-3.64, .82, 1.72), (.04, .74, .5), 'madera', '#5d3b20'); c.caja((-3.34, .82, 1.6), (.56, .68, .3), 'carbon', '#101113')
    for x, y in ((-3.03, .46), (-3.65, .46)): c.caja((x, y, 1.73), (.05, .05, .54), 'metal', '#3b3f43', .006)
    r = random.Random(5)
    for i in range(52): x, y = r.uniform(-3.56, -3.12), r.uniform(.54, 1.12); s = r.uniform(.07, .15); c.caja((x, y, 1.8+.16*(1-((y-.83)/.36)**2)*r.uniform(.5, 1)), (s, s*.8, s*.75), 'carbon', '#16171a', .02, (r.uniform(0, 90),)*3, var=.5)
    # --- lo que se mueve ---
    def palanca(n, y, col, bola): p = Pieza(n, (-2.09, y, 2.36), 'cabina'); p.caja((-2.09, y, 2.5), (.034, .016, .3), 'metal', ACE, .004); p.torno((-2.09, y, 2.63), (0, 0, 1), [(.012, 0), (.02, .01), (.016, .03)], 12, 'metal', LAT); p.bola((-2.09, y, 2.695), bola, 'laca', col, 20)
    palanca('c_vapor', -.52, '#c8282f', .052); palanca('c_marcha', -1.0, '#2f6f4c', .044)
    p = Pieza('c_freno', (-2.09, -.76, 2.36), 'cabina'); p.caja((-2.09, -.76, 2.49), (.034, .018, .28), 'metal', LAT, .004); p.cil((-2.09, -.82, 2.655), (-2.09, -.7, 2.655), .029, seg=16, mat='laca', col='#e8b04a', b=.008)
    for n, y, col in (('c_tiro', .54, '#e8b04a'), ('c_agua', .27, '#2d6ea8'), ('c_purga', 0, '#d9d9d2'), ('c_calor', -.27, '#c8282f')):
        p = Pieza(n, (X-.115, y, 2.36), 'cabina'); an = [(X-.115, y+.072*math.cos(k*math.pi/8), 2.36+.072*math.sin(k*math.pi/8)) for k in range(17)]; p.tubo(an, .014, 8, 'laca', col); [p.cil((X-.115, y, 2.36), an[k], .008, seg=6, mat='metal', col=LAT) for k in (0, 4, 8, 12)]; p.torno((X-.1, y, 2.36), (-1, 0, 0), [(.02, 0), (.02, .03), (0, .036)], 12, 'metal', LAT)
    p = Pieza('c_horno', (X-.09, .27, 1.86), 'cabina'); p.caja((X-.1, 0, 1.86), (.03, .54, .38), 'mate', '#2a2d31', .012); p.caja((X-.12, 0, 1.86), (.012, .4, .25), 'mate', '#1a1c1f', .004); p.caja((X-.122, .16, 1.86), (.02, .16, .05), 'metal', '#4a4e52'); p.cil((X-.115, -.2, 1.8), (X-.17, -.2, 1.8), .01, seg=8, mat='metal', col=LAT); p.cil((X-.115, -.2, 1.92), (X-.17, -.2, 1.92), .01, seg=8, mat='metal', col=LAT); p.cil((X-.17, -.2, 1.78), (X-.17, -.2, 1.94), .015, seg=12, mat='metal', col=LAT); p.cil((X-.09, .27, 1.7), (X-.09, .27, 2.02), .016, seg=10, mat='metal', col='#4a4e52')
    cx, cz = -2.32, 2.285; nx, nz = -.692, .722   # botones sobre la rampa de la consola
    def en(d, h=0): return (cx+nz*d*-1+nx*h, cz+nx*d+nz*h)
    for n, y, col, r in (('c_arena', -.52, '#e8b04a', .036), ('c_aviso', -.76, '#2f6f4c', .036), ('c_emergencia', -1.0, '#c8282f', .054)):
        a = en(-.012); c.torno((a[0], y, a[1]), (nx, 0, nz), [(r+.016, 0), (r+.016, .008), (r+.006, .016), (r+.004, .016)], 24, 'metal', LAT if r < .05 else '#e8c22a'); p = Pieza(n, (a[0], y, a[1]), 'cabina'); p.torno((a[0], y, a[1]), (nx, 0, nz), [(r*.75, 0), (r*.75, .02), (r, .026), (r, .038), (r*.8, .05), (0, .056)], 24, 'laca', col)
    for n, y in (('c_faro', -.5), ('c_luz', -.7), ('c_limpia', -.9), ('c_radio', -1.1)): y += .13; p = Pieza(n, (-1.615, y, 3.655), 'cabina'); p.cil((-1.615, y, 3.655), (-1.69, y, 3.655), .009, .013, seg=12, mat='metal', col=ACE); p.bola((-1.695, y, 3.655), .017, 'metal', LAT, 12)
    for n, y, col in (('c_silbato', -.38, '#c8282f'), ('c_campana', -.24, '#2d6ea8')): p = Pieza(n, (-2.3, y, 3.68), 'cabina'); p.cil((-2.3, y, 3.7), (-2.3, y, 3.49), .008, seg=8, mat='tela', col='#cdb98c'); p.torno((-2.3, y, 3.5), (0, 0, -1), [(.012, 0), (.026, .02), (.028, .1), (.02, .125), (0, .13)], 16, 'laca', col)
    p = Pieza('c_ventana', (-2.66, -1.17, 2.3), 'cabina'); p.torno((-2.66, -1.19, 2.3), (0, 1, 0), [(.03, 0), (.03, .02), (0, .03)], 14, 'metal', LAT); p.cil((-2.66, -1.16, 2.3), (-2.66, -1.16, 2.41), .01, seg=8, mat='metal', col=ACE); p.cil((-2.66, -1.165, 2.41), (-2.66, -1.09, 2.41), .016, seg=12, mat='laca', col='#1b1d20')
    p = Pieza('hoja', (-2.33, -1.225, 2.5), 'cabina'); p.caja((-2.33, -1.225, 2.96), (1.4, .008, .9), 'vidrio', '#dfeef5', 0); [p.caja((-2.33, -1.225, z), (1.42, .022, .04), 'madera', '#8a5a34', .004) for z in (2.52, 3.42)]; [p.caja((x, -1.225, 2.97), (.04, .022, .94), 'madera', '#8a5a34', .004) for x in (-3.03, -1.57)]
    p = Pieza('escobilla', (-1.545, -.82, 2.64), 'cabina'); p.cil((-1.545, -.82, 2.64), (-1.545, -.82, 3.3), .007, seg=6, mat='mate', col=NEG); p.caja((-1.54, -.82, 3.02), (.012, .02, .56), 'mate', NEG, .003)
    p = Pieza('pala', (-3.2, .2, 1.5), 'cabina'); p.cil((-3.2, .2, 1.72), (-3.2, .2, 2.45), .016, seg=10, mat='madera', col='#a5713f'); p.cil((-3.2, .13, 2.46), (-3.2, .27, 2.46), .015, seg=8, mat='madera', col='#6b3d20'); p.caja((-3.2, .2, 1.61), (.03, .24, .28), 'metal', '#5a5e63', .012); [p.caja((-3.18, .2+k*.115, 1.61), (.06, .014, .27), 'metal', '#5a5e63', .004) for k in (-1, 1)]
    terminar(OUT+'/cabina.glb', ao=.7, fuerza=.6)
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
def bogies(c, padre):
    for k, bx in enumerate((-4.3, 4.3)):
        for y in (-1, 1):
            c.caja((bx, y*.78, .62), (2.3, .09, .2), 'mate', '#24272a'); [c.caja((bx+dx, y*.8, .5), (.26, .16, .28), 'mate', NEG) for dx in (-.8, .8)]; [c.cil((bx+dx, y*.8, .68), (bx+dx, y*.8, .92), .07, seg=10, mat='mate', col='#4c1f1b') for dx in (-.2, .2)]
        c.caja((bx, 0, .8), (.4, 1.6, .16), 'mate', NEG)
        for j, dx in enumerate((-.8, .8)): w = Pieza(f'eje{k*2+j}', (bx+dx, 0, .44), padre); rueda(w, bx+dx, .44, (-.56, .56), 9, False); w.cil((bx+dx, -.56, .44), (bx+dx, .56, .44), .07, mat='metal', col='#555555')
def base(c, COL, LARG=12.6):
    c.caja((0, 0, 1.0), (LARG, 1.0, .24), 'mate', NEG); c.caja((0, 0, 1.18), (LARG, 2.56, .1), 'mate', NEG); c.caja((0, 0, 1.25), (LARG-.1, 2.5, .05), 'madera', '#8b6440'); H = LARG/2-.75
    for s in (-1, 1):
        topes(c, s*(LARG/2-.05), s)
        for y in (-1, 1):
            c.tubo([(s*(H+.68), y*1.2, 2.15), (s*(H+.68), y*.45, 2.15), (s*(H+.68), y*.45, 1.25)], .022, 6, 'metal', LAT); [c.cil((s*(H+.68), y*k, 1.25), (s*(H+.68), y*k, 2.15), .012, seg=5, mat='metal', col=NEG) for k in (.6, .75, .9, 1.05)]
            for k in range(2): c.caja((s*(H+.38), y*1.32, .55+.33*k), (.55, .3, .04), 'madera', '#5d4129')
            c.caja((s*H, y*.9, 1.72), (.07, .86, 1.0), 'laca', COL)
    return H
def cocina():
    COL, CRE = '#c2761f', '#f0e2c0'; c = Pieza('cocina'); H = base(c, COL)
    for y in (-1, 1):
        c.caja((0, y*1.32, 1.68), (2*H, .07, .96), 'laca', COL); c.caja((0, y*1.275, 1.68), (2*H, .03, .94), 'mate', '#e9e4d6'); c.caja((0, y*1.36, 2.14), (2*H, .03, .06), 'laca', CRE, .005); c.caja((0, y*1.36, 1.3), (2*H, .03, .05), 'laca', CRE, .005); c.caja((0, y*1.32, 3.14), (2*H, .07, .2), 'laca', CRE)
        # tres ventanas grandes con toldito de rayas
        for i in range(4): x = -H+i*2*H/3; c.caja((x, y*1.32, 2.6), (.5, .07, .94), 'laca', CRE); c.caja((x, y*1.275, 2.6), (.48, .03, .94), 'madera', '#a5713f')
        for i in range(3):
            x = -H+(i+.5)*2*H/3; w = 2*H/3-.5; c.caja((x, y*1.325, 2.6), (w, .012, .9), 'vidrio', '#dfeef5', 0); c.caja((x, y*1.34, 2.19), (w+.12, .16, .05), 'madera', '#7d4f2b')
            n = 8
            for k in range(n):
                a = x-w/2+(k+.5)*w/n; c.prisma([(y*1.36, 3.08), (y*1.80, 2.84), (y*1.80, 2.72), (y*1.78, 2.72), (y*1.78, 2.83), (y*1.36, 3.05)], a-w/n/2, a+w/n/2, 'x', 'tela', '#c8322c' if k % 2 else '#fbf4e4', 0)
            for k in (-1, 1): c.caja((x+k*(w/2-.17), y*1.38, 2.28), (.24, .13, .13), 'mate', '#a4552f'); [c.bola((x+k*(w/2-.17)+d, y*1.38, 2.4), (.075, .07, .08), 'pelo', q, 8) for d, q in ((-.07, '#4f7a3a'), (.06, '#5f8c45'), (0, '#c8322c'))]
    for s in (-1, 1): c.caja((s*H, 0, 3.0), (.07, .98, .45), 'laca', CRE); c.caja((s*H, 0, 1.75), (.05, .94, 1.0), 'madera', '#7d4f2b'); c.caja((s*H, 0, 2.52), (.02, .7, .5), 'vidrio', '#dfeef5', 0); [c.caja((s*H, y*.9, 2.65), (.07, .86, .92), 'laca', COL) for y in (-1, 1)]
    te = [(y, 3.24+.42*(1-abs(y/1.5)**2.4)) for y in [i*.25-1.5 for i in range(13)]]
    c.prisma(te+[(y, z-.05) for y, z in te[::-1]], -6.35, 6.35, 'x', 'mate', '#4a4d50'); c.caja((0, 0, 3.27), (2*H, 2.3, .02), 'mate', '#efe8d8', 0)
    # chimenea de la estufa y respiraderos
    c.cil((-3.2, .45, 3.5), (-3.2, .45, 4.0), .13, mat='metal', col='#54595e'); c.torno((-3.2, .45, 4.0), (0, 0, 1), [(.1, 0), (.24, .02), (.02, .18), (0, .18)], 16, 'metal', LAT); [c.caja((x, 0, 3.72), (.7, .5, .16), 'mate', '#5a5e62', .03) for x in (0, 2.6)]
    # cocina: estufa, mesa larga, ollas de cobre
    c.caja((-3.2, .72, 1.7), (1.5, .8, .86), 'mate', '#23272b', .03); c.caja((-3.2, .72, 2.15), (1.56, .86, .05), 'metal', '#8b9298'); c.cil((-3.2, .85, 2.17), (-3.2, .45, 3.3), .07, mat='metal', col='#3b4045'); [c.caja((-3.55+k*.7, .31, 1.65), (.55, .03, .45), 'metal', '#50565c', .02) for k in (0, 1)]
    for x, r, h in ((-3.6, .19, .24), (-2.95, .15, .16)): c.torno((x, .7, 2.18), (0, 0, 1), [(r*.9, 0), (r, .02), (r, h), (r*.92, h), (r*.9, .03), (0, .03)], 18, 'metal', '#c4703a')
    c.caja((-3.0, -.82, 1.72), (3.0, .7, .9), 'madera', '#9a6a3f', .02); c.caja((-3.0, -.82, 2.2), (3.1, .76, .06), 'mate', '#e6dcc6', .01)
    for x, q, r in ((-4.0, '#c98d4b', .13), (-3.75, '#b97a3a', .12), (-3.2, '#c8322c', .08), (-3.02, '#c8322c', .08), (-2.5, '#d8b04a', .16)): c.bola((x, -.85, 2.23+r*.6), (r*1.25, r, r*.75), 'mate', q, 12)
    c.cil((-4.8, 0, 3.0), (-1.5, 0, 3.0), .018, seg=6, mat='metal', col=LAT)
    for i in range(7): x = -4.6+i*.48; r = .1+.03*(i % 3); c.cil((x, 0, 3.0), (x, 0, 2.86), .008, seg=5, mat='metal', col='#333333'); c.torno((x, 0, 2.86-.13), (0, 0, 1), [(r*.8, 0), (r, .13), (r*.94, .13), (r*.75, .015), (0, .015)], 14, 'metal', '#c4703a')
    c.caja((-.9, 0, 2.25), (.06, 2.5, 1.95), 'madera', '#a5713f'); c.caja((-.9, 0, 2.2), (.1, .9, 1.9), 'mate', '#e9e4d6')
    for x in (.6, 2.5, 4.4):       # mesas con mantel
        for y in (-1, 1):
            c.caja((x, y*.86, 2.0), (.8, .66, .05), 'tela', '#fbf4e4', .01); c.caja((x, y*.86, 1.92), (.82, .68, .12), 'tela', '#c8322c', .01); c.cil((x, y*.86, 1.27), (x, y*.86, 1.9), .05, mat='metal', col='#3a3d40'); c.torno((x, y*.95, 2.03), (0, 0, 1), [(.05, 0), (.03, .1), (0, .1)], 10, 'metal', LAT); c.bola((x, y*.95, 2.19), (.05, .05, .07), 'foco', '#ffdfa0', 8); [c.torno((x+d, y*.76, 2.027), (0, 0, 1), [(0, 0), (.1, .015), (.1, .02), (0, .012)], 14, 'mate', '#ffffff') for d in (-.22, .22)]
            for d in (-1, 1): c.caja((x+d*.68, y*.84, 1.68), (.42, .74, .1), 'cuero', '#8c2f28', .04, seg=2); c.caja((x+d*.88, y*.84, 2.05), (.09, .74, .74), 'cuero', '#8c2f28', .04, seg=2); c.caja((x+d*.68, y*.84, 1.45), (.34, .7, .34), 'madera', '#6b4526')
    for x in (-3, -.2, 1.55, 3.45): c.torno((x, 0, 3.26), (0, 0, -1), [(.02, 0), (.02, .12), (.12, .15), (.13, .2), (.0, .27)], 14, 'foco', '#ffdfa0')
    bogies(c, 'cocina'); terminar(OUT+'/cocina.glb')
def mirador():
    COL, CRE = '#33608a', '#f0e2c0'; c = Pieza('mirador'); H = base(c, COL)
    for y in (-1, 1): c.caja((0, y*1.32, 1.6), (2*H, .07, .8), 'laca', COL); c.caja((0, y*1.275, 1.6), (2*H, .03, .78), 'madera', '#a5713f'); c.caja((0, y*1.33, 2.02), (2*H, .12, .07), 'laca', CRE, .01); c.caja((0, y*1.36, 1.3), (2*H, .03, .05), 'laca', CRE, .005)
    # cúpula: arco de vidrio con costillas de latón
    ar = [(1.32*math.copysign(abs(math.cos(a))**.62, math.cos(a)), 2.05+1.78*abs(math.sin(a))**.72) for a in [math.pi*i/20 for i in range(21)]]
    c.prisma(ar+[(y*.985, z-.02) for y, z in ar[::-1]], -H, H, 'x', 'vidrio', '#e4f2f8', 0)
    N = 9
    for i in range(N+1): x = -H+i*2*H/N; c.tubo([(x, y, z) for y, z in ar], .038 if i % 3 else .06, 6, 'metal', LAT)
    for k in (3, 6, 10, 14, 17): c.cil((-H, ar[k][0], ar[k][1]), (H, ar[k][0], ar[k][1]), .026, seg=6, mat='metal', col=LAT)
    for s in (-1, 1): c.caja((s*H, 0, 1.75), (.05, .94, 1.0), 'madera', '#7d4f2b'); c.caja((s*H, 0, 2.5), (.02, .8, .7), 'vidrio', '#dfeef5', 0); [c.cil((s*H, y*.47, 1.25), (s*H, y*.47, 3.7), .035, seg=8, mat='metal', col=LAT) for y in (-1, 1)]; c.caja((s*H, 0, 2.98), (.06, .98, .08), 'laca', CRE)
    # tapete, sillones que giran hacia la ventana, mesitas y plantas
    c.caja((0, 0, 1.285), (2*H-.4, .8, .015), 'tela', '#7c2f45', 0); [c.caja((0, y*.36, 1.29), (2*H-.4, .04, .015), 'tela', '#d9b25a', 0) for y in (-1, 1)]
    for i in range(6):
        x = -4.3+i*1.72
        for y in (-1, 1):
            c.cil((x, y*.82, 1.27), (x, y*.82, 1.52), .05, mat='metal', col=LAT); c.torno((x, y*.82, 1.52), (0, 0, 1), [(0, 0), (.33, 0), (.36, .05), (.34, .15), (0, .17)], 20, 'cuero', '#2e6a5c')
            c.prisma([(x+.36*math.cos(t), y*.82+.36*math.sin(t)) for t in [math.pi*(.62+k*.076) for k in range(11)]]+[(x+.28*math.cos(t), y*.82+.28*math.sin(t)) for t in [math.pi*(1.38-k*.076) for k in range(11)]], 1.6, 2.2, 'z', 'cuero', '#2e6a5c')
            if i < 5: c.cil((x+.86, y*1.02, 1.27), (x+.86, y*1.02, 1.85), .03, mat='metal', col=LAT); c.torno((x+.86, y*1.02, 1.85), (0, 0, 1), [(0, 0), (.19, 0), (.19, .03), (0, .03)], 16, 'madera', '#8b5a33')
            if i < 5 and (i+(y > 0)) % 2 == 0: c.torno((x+.86, y*1.02, 1.88), (0, 0, 1), [(.05, 0), (.08, .13), (0, .13)], 10, 'mate', '#b5603a'); [c.bola((x+.86+.06*math.cos(k*1.3), y*1.02+.05*math.sin(k*1.3), 2.08+.03*(k % 3)), (.055, .055, .08), 'pelo', '#4f7f45', 7) for k in range(5)]
    for x in (-3.72, 0, 3.72): c.tubo([(x, -.5, 3.72), (x, 0, 3.6), (x, .5, 3.72)], .012, 5, 'metal', LAT); [c.bola((x, y, 3.6), (.06, .06, .08), 'foco', '#ffdfa0', 8) for y in (-.28, 0, .28)]
    bogies(c, 'mirador'); terminar(OUT+'/mirador.glb')
def parada():
    """Parada chiquita junto a la vía. x va a lo largo; y negativo se aleja de la vía. z = 0 es el riel."""
    c = Pieza('parada'); W0, W1, T = -5.0, -1.72, .42
    for i in range(36): x = -10.35+i*.59; c.caja((x, (W0+W1)/2, T-.04), (.55, W1-W0, .08), 'madera', ['#8a6846', '#7d5c3c', '#94714d'][i % 3], .008)
    c.caja((0, W1+.03, T-.07), (21.2, .09, .2), 'mate', '#f0e8d4'); c.caja((0, W0-.02, T-.12), (21.2, .1, .22), 'madera', '#5a4028')
    for i in range(8):
        for y in (W0+.2, W1-.2): c.caja((-9.8+i*2.8, y, -1.6), (.26, .26, 3.9), 'madera', '#4d3826')
    X = -2.5       # techito
    for x in (X-2.2, X+2.2):
        for y in (W0+.35, W0+2.0): c.caja((x, y, T+1.25), (.14, .14, 2.5), 'madera', '#5d4129')
        c.tubo([(x, W0+2.0, T+1.95), (x, W0+1.55, T+2.45)], .045, 6, 'madera', '#5d4129')
    c.caja((X, W0+.32, T+1.1), (4.4, .06, 2.1), 'madera', '#b0854f'); [c.caja((X-2.1+k*.6, W0+.36, T+1.1), (.05, .03, 2.1), 'madera', '#7d5a35') for k in range(8)]
    c.prisma([(W0-.15, T+2.42), (W0+1.1, T+3.1), (W0+2.5, T+2.42), (W0+2.5, T+2.5), (W0+1.1, T+3.2), (W0-.15, T+2.5)], X-2.8, X+2.8, 'x', 'mate', '#7a3b2c')
    c.caja((X, W0+.85, T+.45), (3.2, .45, .07), 'madera', '#8b5a33'); [c.caja((X+k*1.3, W0+.85, T+.22), (.08, .4, .42), 'madera', '#5d4129') for k in (-1, 1)]
    for x, q in ((X+1.0, '#7a4e2a'), (X+1.55, '#34566e')): c.caja((x, W0+1.5, T+.24), (.5, .26, .46), 'cuero', q, .04, seg=2); c.tubo([(x-.09, W0+1.5, T+.47), (x-.07, W0+1.5, T+.55), (x+.07, W0+1.5, T+.55), (x+.09, W0+1.5, T+.47)], .015, 6, 'mate', '#22180f')
    for x in (4.2, 9.4): c.cil((x, W0+.5, T), (x, W0+.5, T+2.9), .055, mat='metal', col='#22282d'); c.tubo([(x, W0+.5, T+2.9), (x, W0+.8, T+3.1), (x, W0+1.1, T+2.9)], .03, 6, 'metal', '#22282d'); c.torno((x, W0+1.1, T+2.9), (0, 0, -1), [(.03, 0), (.18, .08), (.18, .1), (0, .1)], 14, 'metal', '#22282d'); c.bola((x, W0+1.1, T+2.72), (.1, .1, .13), 'foco', '#ffdfa0', 10)
    for x in (2.4, 6.6): c.caja((x, W0+.45, T+.24), (1.1, .34, .42), 'madera', '#7d5a35', .02); [c.bola((x-.4+k*.16, W0+.45+.05*(k % 2), T+.52), (.1, .1, .11), 'pelo', ['#4f7a3a', '#c8322c', '#5f8c45', '#e8b04a'][k % 4], 7) for k in range(6)]
    # raya para detenerse: poste con círculo rojo donde va la locomotora
    c.cil((10.0, W1-.35, T), (10.0, W1-.35, T+2.6), .05, mat='mate', col='#f4f0e6'); c.torno((9.94, W1-.35, T+2.75), (-1, 0, 0), [(0, 0), (.36, 0), (.36, .04), (0, .04)], 24, 'mate', ROJ); c.torno((9.9, W1-.35, T+2.75), (-1, 0, 0), [(0, 0), (.24, 0), (.24, .012), (0, .012)], 24, 'mate', '#ffffff')
    n = Pieza('nieveParada'); n.prisma([(W0-.2, T+2.5), (W0+1.1, T+3.2), (W0+2.55, T+2.5), (W0+2.5, T+2.62), (W0+1.1, T+3.36), (W0-.15, T+2.62)], X-2.85, X+2.85, 'x', 'nieve', '#f3f7fb', .03, 2)
    terminar(OUT+'/parada.glb')
limpiar()
{'loco': loco, 'cocina': cocina, 'mirador': mirador, 'parada': parada, 'cabina': cabina, 'tender': tender, 'coche1': lambda: coche('coche1', '#a3231d', '#a3231d', '#e9d7a6'), 'coche2': lambda: coche('coche2', '#1f3a5a', '#e6dcc3', '#d9a63c')}[CUAL]()
