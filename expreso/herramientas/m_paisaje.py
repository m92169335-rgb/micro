# Lo que se ve desde la cabina: casitas ligeras, castillo, globos, teleférico, animales y gente en movimiento.
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
OUT = sys.argv[1]; limpiar()
PI, NIE = '#a9a195', '#f3f7fb'
def tejado(c, L, A, z, alt, vol, mat, col, gr=.16):
    m = A/2+vol; b = z-vol*alt/(A/2)
    c.prisma([(-m, b), (0, z+alt), (m, b), (m, b+gr), (0, z+alt+gr*1.2), (-m, b+gr)], -L/2-vol, L/2+vol, 'x', mat, col, 0)
def ventanas(c, L, A, zs, n, post):
    for z in zs:
        for k in range(n):
            x = (k-(n-1)/2)*L/n
            for y in (-1, 1):
                c.caja((x, y*(A/2+.01), z), (.95, .06, 1.15), 'mate', '#efe6d2', 0); c.caja((x, y*(A/2+.045), z), (.75, .04, .95), 'ventana', '#ffd08a', 0)
                for q in (-1, 1): c.caja((x+q*.68, y*(A/2+.04), z), (.36, .05, 1.15), 'mate', post, 0)
        for x in (-1, 1):
            for y in (-A*.22, A*.22): c.caja((x*(L/2+.01), y, z), (.06, .95, 1.1), 'mate', '#efe6d2', 0); c.caja((x*(L/2+.045), y, z), (.04, .75, .9), 'ventana', '#ffd08a', 0)
def chaletL(n, L, A, mad, post):
    c = Pieza(n); c.caja((0, 0, .1), (L, A, 5.0), 'piedra', '#b9b2a6', 0); z = 2.6; H = 3.0
    c.prisma([(-A/2, z), (A/2, z), (A/2, z+H), (0, z+H+A*.3), (-A/2, z+H)], -L/2, L/2, 'x', 'madera', mad)
    tejado(c, L, A, z+H, A*.3, 1.0, 'madera', '#4a3322'); tejado(c, L-.1, A, z+H+.17, A*.3, .93, 'nieve', NIE, .42)
    ventanas(c, L, A, (1.45, z+1.5), 3, post)
    for x in (-1, 1): c.caja((x*(L/2+.5), 0, z+.1), (1.0, A*.96, .12), 'madera', '#6b4529', 0); c.caja((x*(L/2+.95), 0, z+.62), (.08, A*.96, .7), 'madera', '#7d5232', 0); c.caja((x*(L/2+1.0), 0, z+1.0), (.2, A*.9, .16), 'pelo', '#b8402f', 0)
    c.caja((L*.2, A*.2, z+H+2.2), (.8, .7, 2.4), 'piedra', '#a59c8f', 0); c.caja((L*.2, A*.2, z+H+3.5), (1.0, .9, .22), 'nieve', NIE, .05)
    c.caja((.0, -A/2-.03, 1.0), (1.1, .1, 2.1), 'madera', '#5a3a22', 0)
def masiaL(n, L, A, H, post):
    c = Pieza(n); c.prisma([(-A/2, -2.4), (A/2, -2.4), (A/2, H), (0, H+A*.21), (-A/2, H)], -L/2, L/2, 'x', 'muro', '#f0dfb8'); tejado(c, L, A, H, A*.21, .5, 'mate', '#c4683f', .2)
    ventanas(c, L, A, (1.5, 4.3) if H > 5 else (1.5,), 3, post); c.caja((0, -A/2-.03, 1.1), (1.2, .1, 2.2), 'madera', post, 0); c.caja((L*.28, 0, H+A*.21+.2), (.8, .7, 1.5), 'muro', '#e8d5ab', 0)
    x = L/2+2.2; c.prisma([(-A*.38, -2.4), (A*.38, -2.4), (A*.38, 2.6), (0, 3.5), (-A*.38, 2.6)], L/2, L/2+4.4, 'x', 'muro', '#e8d5ab'); c.prisma([(-A*.38-.4, 2.4), (0, 3.5), (A*.38+.4, 2.4), (A*.38+.4, 2.58), (0, 3.72), (-A*.38-.4, 2.58)], L/2, L/2+4.8, 'x', 'mate', '#b95f3a'); c.caja((L/2+4.42, 0, 1.1), (.08, 1.5, 2.3), 'madera', post, 0)
def capilla():
    c = Pieza('capilla'); c.prisma([(-3, -2.4), (3, -2.4), (3, 4.6), (0, 7.4), (-3, 4.6)], -5, 5, 'x', 'mate', '#f1ead9'); tejado(c, 10, 6, 4.6, 2.8, .5, 'mate', '#5b6470')
    c.caja((-5.6, 0, 3.9), (3.4, 3.4, 12.6), 'mate', '#f4eddd', 0); c.torno((-5.6, 0, 10.2), (0, 0, 1), [(2.6, -.1), (2.3, .5), (1.1, 3.2), (.35, 7.5), (0, 8.2)], 4, 'mate', '#5b6470')
    for y in (-1, 1):
        c.caja((-5.6, y*1.72, 8.3), (1.1, .06, 1.7), 'mate', '#3a342e', 0); c.torno((-5.6, y*1.7, 5.9), (0, y, 0), [(.72, 0), (.72, .08), (0, .09)], 16, 'mate', '#e8b04a')
        for x in (-2.4, .4, 3.2): c.caja((x, y*3.02, 2.6), (.8, .06, 2.0), 'ventana', '#ffd08a', 0)
    c.caja((-7.32, 0, 1.2), (.08, 1.4, 2.6), 'madera', '#5a3a22', 0)
def castillo():
    c = Pieza('castillo'); MU, TE = '#ece2cc', '#4c6076'
    c.torno((0, 0, -16), (0, 0, 1), [(27, 0), (23, 8), (19.5, 14), (17.5, 16), (0, 16.2)], 11, 'piedra', '#8f8a82', .12)
    def almenas(p, q, z):
        d = V((q[0]-p[0], q[1]-p[1], 0)); n = int(d.length/1.5)
        for i in range(n): k = (i+.5)/n; c.caja((p[0]+d.x*k, p[1]+d.y*k, z+.4), (.8, .8, .9), 'muro', MU, 0)
    E = [(-12, -9), (12, -9), (13, 8), (-11, 10)]
    for p, q in zip(E, E[1:]+E[:1]):
        d = V((q[0]-p[0], q[1]-p[1], 0)); a = math.degrees(math.atan2(d.y, d.x)); c.caja(((p[0]+q[0])/2, (p[1]+q[1])/2, 2.6), (d.length, 1.3, 7.6), 'muro', MU, 0, (0, 0, a)); almenas(p, q, 6.4)
    def torre(x, y, r, h, t):
        c.torno((x, y, -1), (0, 0, 1), [(r*1.12, 0), (r, 2.5), (r, h), (r*1.18, h+.6), (r*1.18, h+2), (0, h+2)], 14, 'muro', MU); c.torno((x, y, h+1), (0, 0, 1), [(r*1.38, 0), (r*.75, t*.45), (0, t)], 14, 'mate', TE); c.cil((x, y, h+t), (x, y, h+t+2.2), .07, seg=5, mat='metal', col='#d9a63c'); c.prisma([(x, h+t+2.1), (x+1.9, h+t+1.7), (x, h+t+1.2)], y-.03, y+.03, 'y', 'tela', ROJ)
        for k in range(5): a = k*1.26+.4; c.caja((x+math.cos(a)*r, y+math.sin(a)*r, h*.45+k*h*.09), (.5, .5, 1.4), 'ventana', '#ffd08a', 0, (0, 0, math.degrees(a)))
    ROJ = '#c8282f'
    for (x, y), r, h, t in zip(E, (2.6, 3.0, 2.6, 2.4), (10, 12.5, 9.5, 11), (6.5, 7.5, 6, 6.5)): torre(x, y, r, h, t)
    torre(3.5, 3.5, 3.5, 21, 10); c.caja((-3, 2.5, 6), (12, 8.5, 13), 'muro', '#f3ead6', 0)
    c.prisma([(-2.3, 12.4), (2.5, 17.6), (7.3, 12.4)], -9.6, 3.4, 'x', 'mate', TE)
    for z in (6.5, 9.7):
        for k in range(5): c.caja((-8+k*2.3, -1.78, z), (.85, .1, 1.7), 'ventana', '#ffd08a', 0)
    c.caja((0, -9.72, 1.6), (3.2, .2, 4.2), 'madera', '#5a3a22', 0); c.torno((0, -9.55, 3.6), (0, -1, 0), [(1.75, 0), (1.75, .3), (0, .3)], 16, 'madera', '#5a3a22')
    n = Pieza('castilloNieve'); n.prisma([(-2.6, 12.5), (2.5, 17.7), (7.6, 12.5), (7.6, 12.9), (2.5, 18.2), (-2.6, 12.9)], -9.7, 3.5, 'x', 'nieve', NIE, 0)
    for (x, y), r, h, t in zip(E+[(3.5, 3.5)], (2.6, 3.0, 2.6, 2.4, 3.5), (10, 12.5, 9.5, 11, 21), (6.5, 7.5, 6, 6.5, 10)): n.torno((x, y, h+1.08), (0, 0, 1), [(r*1.42, 0), (r*.8, t*.45), (r*.3, t*.8)], 14, 'nieve', NIE, tapas=False)
    n.torno((0, 0, -9), (0, 0, 1), [(24.5, 0), (20.4, 6), (18, 9.05), (0, 9.3)], 11, 'nieve', NIE)
def globo(n, cols):
    c = Pieza(n); seg = 24; pf = [(.75, 0), (1.5, 1.2), (3.4, 4), (5, 7), (5.6, 9.6), (5.2, 12), (3.8, 14), (1.8, 15.2), (0, 15.6)]
    def fn(p, nn): return cols[int((math.atan2(p.y, p.x)/(2*math.pi)+1+1/48)*12) % len(cols)] if not 8.4 < p.z-3.6 < 9.7 else cols[-1]
    c.torno((0, 0, 3.6), (0, 0, 1), pf, seg, 'tela', '#ffffff', 0, fn, False)
    c.caja((0, 0, .6), (1.5, 1.5, 1.2), 'madera', '#a5713f', .06); c.caja((0, 0, 1.24), (1.65, 1.65, .14), 'cuero', '#5a3a22', 0)
    for x in (-.65, .65):
        for y in (-.65, .65): c.cil((x, y, 1.2), (x*.95, y*.95, 3.7), .03, seg=4, mat='mate', col='#3a2f26')
    for x, q in ((-.3, '#2d6ea8'), (.35, '#c8282f')): c.cil((x, 0, .7), (x, 0, 1.75), .2, .16, 7, 'tela', q); c.bola((x, 0, 1.95), .17, 'tela', '#e2aa82', 8)
def telecabina():
    c = Pieza('torre'); c.cil((0, 0, -4), (0, 0, 16), .55, .32, 10, 'mate', '#5d6b73'); c.caja((0, 0, 16), (.5, 5.6, .45), 'mate', '#5d6b73', 0)
    for y in (-2.4, 2.4): c.caja((0, y, 15.95), (2.4, .22, .3), 'mate', '#c8282f', 0); [c.cil((x, y-.1, 16.15), (x, y+.1, 16.15), .2, seg=8, mat='mate', col='#1d2125') for x in (-.9, -.3, .3, .9)]
    c.caja((0, 0, 16.35), (.6, 5.7, .22), 'nieve', NIE, .04)
    g = Pieza('cabinaT'); g.cil((0, 0, 0), (0, 0, -1.5), .06, seg=6, mat='mate', col='#30363b'); g.caja((0, 0, -1.6), (1.9, 1.6, .14), 'laca', '#c8282f', .04); g.caja((0, 0, -3.35), (2.1, 1.75, .9), 'laca', '#c8282f', .12, seg=2); g.caja((0, 0, -2.3), (1.85, 1.5, 1.3), 'mate', '#26343d', .05); g.caja((0, 0, -1.48), (1.8, 1.5, .14), 'nieve', NIE, .04)
    for x in (-1, 1):
        for y in (-1, 1): g.caja((x*.95, y*.79, -2.3), (.1, .1, 1.3), 'laca', '#c8282f', 0)
def animales():
    c = Pieza('ciervo'); P, B = '#8a5a34', '#e9dcc6'
    c.bola((0, 0, 1.12), (.62, .26, .3), 'pelo', P, 12); c.bola((-.42, 0, 1.14), (.3, .25, .29), 'pelo', P, 10); c.bola((-.7, 0, 1.18), (.09, .12, .16), 'pelo', B, 8)
    c.cil((.45, 0, 1.2), (.78, 0, 1.75), .17, .11, 8, 'pelo', P); c.bola((.92, 0, 1.82), (.22, .1, .11), 'pelo', P, 9); c.bola((1.1, 0, 1.79), .055, 'pelo', '#221a14', 6)
    for y in (-1, 1):
        c.bola((.78, y*.15, 1.94), (.05, .12, .06), 'pelo', P, 6); c.tubo([(.8, y*.05, 1.9), (.7, y*.2, 2.2), (.82, y*.32, 2.5)], .025, 5, 'pelo', B); c.cil((.7, y*.2, 2.2), (.95, y*.22, 2.34), .02, .01, 5, 'pelo', B)
        for x in (.4, -.45): c.cil((x, y*.14, 1.0), (x+.03, y*.14, 0), .075, .035, 6, 'pelo', '#6f4527')
    c = Pieza('vaquita'); fn = lambda p, n: '#4a2f1f' if math.sin(p.x*4.1+p.y*3)+math.sin(p.z*5.3+p.x*2) > .55 else '#f1ece0'
    c.bola((0, 0, 1.05), (.95, .42, .45), 'pelo', B, 12, var=0, fn=fn); c.bola((1.12, 0, 1.05), (.32, .2, .22), 'pelo', B, 8, (0, 35, 0), 0, fn); c.bola((1.36, 0, .87), (.13, .15, .12), 'pelo', '#d9a08c', 7); c.tubo([(-.92, 0, 1.25), (-1.05, 0, .55)], .03, 4, 'pelo', '#4a2f1f')
    for y in (-1, 1): c.bola((1.0, y*.27, 1.2), (.06, .13, .06), 'pelo', '#4a2f1f', 6); [c.cil((x, y*.24, .85), (x, y*.24, 0), .1, .08, 6, 'pelo', '#e6dfd0') for x in (.6, -.6)]
    c = Pieza('borrego'); c.bola((0, 0, .62), (.5, .32, .33), 'pelo', '#f2ecdd', 9, var=.08); c.bola((.52, 0, .72), (.17, .11, .13), 'pelo', '#3a322c', 7); [c.cil((x, y, .4), (x, y, 0), .045, seg=5, mat='pelo', col='#3a322c') for x in (.26, -.28) for y in (-.14, .14)]
    c = Pieza('paca'); c.torno((0, -.7, .72), (0, 1, 0), [(.72, 0), (.75, .06), (.75, 1.34), (.72, 1.4)], 16, 'pelo', '#d8b45a')
def deportes():
    c = Pieza('esquiador'); R1, PZ = '#e8b04a', '#23507a'
    for y in (-.16, .16): c.caja((.1, y, .03), (1.8, .1, .04), 'laca', '#c8282f', 0); c.cil((-.05, y, .08), (.18, y, .5), .1, seg=6, mat='tela', col=PZ); c.cil((.18, y, .5), (-.12, y*.8, .86), .12, seg=6, mat='tela', col=PZ)
    c.cil((-.14, 0, .85), (.2, 0, 1.38), .2, .22, 8, 'tela', R1); c.bola((.34, 0, 1.6), .16, 'tela', '#e2aa82', 9); c.bola((.33, 0, 1.68), (.18, .18, .14), 'tela', '#c8282f', 8); c.caja((.47, 0, 1.62), (.06, .24, .09), 'mate', '#1a2630', 0)
    for y in (-1, 1): c.cil((.2, y*.22, 1.32), (.5, y*.38, 1.02), .07, seg=5, mat='tela', col=R1); c.cil((.55, y*.4, 1.1), (-.5, y*.5, .3), .018, seg=4, mat='mate', col='#333333')
    c = Pieza('ciclista'); N, M = '#20262b', '#f4c22c'
    for x in (-.52, .52): c.tubo([(x+.34*math.cos(a), 0, .35+.34*math.sin(a)) for a in [k*math.pi/8 for k in range(17)]], .022, 5, 'tela', N); [c.cil((x, 0, .35), (x+.33*math.cos(a), 0, .35+.33*math.sin(a)), .006, seg=3, mat='tela', col='#c9ced1') for a in [k*math.pi/4 for k in range(8)]]
    for p, q in (((-.52, 0, .35), (0, 0, .33)), ((0, 0, .33), (.42, 0, .85)), ((0, 0, .33), (-.18, 0, .95)), ((-.18, 0, .85), (.42, 0, .85)), ((.52, 0, .35), (.4, 0, .95)), ((-.52, 0, .35), (-.17, 0, .84))): c.cil(p, q, .022, seg=5, mat='tela', col='#c8282f')
    c.caja((-.2, 0, .97), (.26, .13, .05), 'tela', N, 0); c.cil((-.18, 0, 1.05), (.26, 0, 1.4), .15, .17, 9, 'tela', M); c.bola((.42, 0, 1.58), .13, 'tela', '#d49a72', 9); c.bola((.4, 0, 1.65), (.17, .13, .1), 'tela', '#f4f0e6', 9)
    for y in (-1, 1): c.cil((.24, y*.17, 1.36), (.4, y*.22, 1.12), .05, seg=5, mat='tela', col=M); c.cil((.4, y*.22, 1.12), (.54, y*.2, .95), .04, seg=5, mat='tela', col='#d49a72')
    c.cil((.44, -.24, .95), (.44, .24, .95), .02, seg=5, mat='tela', col=N)
    for n, y in (('I', .1), ('D', -.1)): m = Pieza('muslo'+n, (-.16, y, 1.0), 'ciclista'); m.cil((-.16, y, 1.0), (-.16, y, .6), .085, .065, 7, 'tela', N); p = Pieza('pant'+n, (-.16, y, .6), 'muslo'+n); p.cil((-.16, y, .6), (-.16, y, .18), .06, .04, 7, 'tela', '#d49a72'); p.caja((-.11, y, .17), (.24, .08, .07), 'tela', '#f4f0e6', 0)
    c = Pieza('tractor'); c.caja((.75, 0, 1.15), (1.9, .75, .75), 'laca', '#c8282f', .1, seg=2); c.caja((-.55, 0, .95), (1.3, 1.0, .5), 'laca', '#c8282f', .05); c.caja((-.75, 0, 1.4), (.5, .6, .14), 'cuero', '#22282d', 0); c.cil((.9, .22, 1.5), (.9, .22, 2.25), .05, seg=7, mat='mate', col='#22282d'); c.caja((1.72, 0, 1.15), (.04, .6, .55), 'mate', '#2b3136', 0)
    for y in (-1, 1): c.caja((-.8, y*.78, 1.42), (1.4, .5, .08), 'laca', '#a81f26', .02); c.bola((1.72, y*.25, 1.35), .09, 'foco', '#ffffff', 7)
    for x in (-1.3, .05):
        for y in (-.55, .55): c.cil((x, y, 1.2), (x, y, 2.75), .035, seg=5, mat='mate', col='#22282d')
    c.caja((-.62, 0, 2.78), (1.75, 1.4, .08), 'laca', '#f0e8d4', .02); c.cil((-.7, 0, 1.4), (-.62, 0, 2.02), .2, .22, 8, 'tela', '#4d6f95'); c.bola((-.58, 0, 2.24), .16, 'tela', '#e2aa82', 9); c.torno((-.58, 0, 2.32), (0, 0, 1), [(.3, 0), (.3, .03), (.16, .05), (.14, .17), (0, .18)], 10, 'tela', '#d8b45a'); [c.cil((-.6, y, 1.95), (-.15, y*.6, 1.65), .06, seg=5, mat='tela', col='#4d6f95') for y in (-.22, .22)]
    c.caja((-2.9, 0, .75), (2.6, 1.7, .14), 'madera', '#8a6846', 0); c.caja((-1.55, 0, .75), (.9, .12, .1), 'mate', '#22282d', 0); [c.torno((-2.9+k*1.15-.55, -.7, 1.5), (0, 1, 0), [(.6, 0), (.62, .05), (.62, 1.35), (.6, 1.4)], 14, 'pelo', '#d8b45a') for k in (0, 1)]; [c.torno((-2.9, y*.95-.09, .42), (0, 1, 0), [(.42, 0), (.42, .18)], 12, 'mate', '#22282d') for y in (-1, 1)]
    for n, x, r, w in (('ruedaT', -.8, .78, .38), ('ruedaA', 1.25, .45, .24)):
        q = Pieza(n, (x, 0, r), 'tractor')
        for y in (-1, 1):
            yy = y*(.78 if r > .5 else .55); q.torno((x, yy-w/2, r), (0, 1, 0), [(r*.55, 0), (r*.96, .02), (r, .07), (r, w-.07), (r*.96, w-.02), (r*.55, w)], 18, 'mate', '#22282d'); q.torno((x, yy-w/2+.03, r), (0, 1, 0), [(r*.56, 0), (r*.56, w-.06)], 14, 'laca', '#e8b04a'); [q.caja((x+math.cos(a)*r*.98, yy, r+math.sin(a)*r*.98), (.12, w*.9, .1), 'mate', '#16191c', 0, (0, -math.degrees(a), 0)) for a in [k*math.pi/6 for k in range(12)]]
    c = Pieza('molinoL'); c.torno((0, 0, -2), (0, 0, 1), [(3.4, 0), (3.1, 2), (2.6, 9), (2.75, 9.1), (2.75, 9.4), (0, 9.4)], 14, 'muro', '#f3e6c6'); c.torno((0, 0, 7.4), (0, 0, 1), [(3.0, 0), (1.7, 1.7), (0, 3.2)], 14, 'mate', '#5a4a3c'); c.caja((2.85, 0, 1.0), (.5, 1.2, 2.2), 'madera', '#4d6f95', 0); [c.caja((2.72*math.cos(a), 2.72*math.sin(a), 4.8), (.4, .7, .9), 'ventana', '#ffd08a', 0, (0, 0, math.degrees(a))) for a in (.5, 2.2, 4)]
    a = Pieza('aspasL', (3.35, 0, 7.6), 'molinoL'); a.cil((2.2, 0, 7.6), (3.5, 0, 7.6), .18, seg=8, mat='madera', col='#4a3526')
    for k in range(4):
        q = k*math.pi/2; d = V((0, math.cos(q), math.sin(q))); e = V((0, -math.sin(q), math.cos(q))); o = V((3.35, 0, 7.6)); a.cil(o, o+d*6.2, .09, .05, 5, 'madera', '#4a3526'); bm = bmesh.new(); bm.faces.new([bm.verts.new(o+d*u+e*w+V((.05, 0, 0))) for u, w in ((1.2, .05), (6, .05), (6, 1.35), (1.2, 1.35))]); bmesh.ops.solidify(bm, geom=bm.faces[:], thickness=.05); a._mete(bm, 'tela', '#f1ead9')
chaletL('chaletL1', 11, 8.5, '#8a5a34', '#2f6f4c'); chaletL('chaletL2', 9, 7.5, '#6f4527', '#b8402f'); masiaL('masiaL1', 11, 7.5, 5.8, '#7f8fb8'); masiaL('masiaL2', 9, 7, 3.1, '#6f8a5a')
capilla(); castillo(); globo('globo1', ['#c8282f', '#f4f0e6', '#c8282f', '#e8b04a']); globo('globo2', ['#23507a', '#e8b04a', '#f4f0e6', '#23507a']); globo('globo3', ['#7a4fa0', '#f4f0e6', '#c78fd0', '#7a4fa0']); telecabina(); animales(); deportes()
terminar(OUT+'/paisaje.glb', ao=1.4, rayos=12, fuerza=.6)
