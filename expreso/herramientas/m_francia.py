import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
OUT, CUAL = sys.argv[1], sys.argv[2]
MU, TE, PI = '#d9c29c', '#c98a62', '#cbbfa9'
def ventana(c, x, y, z, w, h, n, post='#7f8fb8', flores=False, arco=False):
    s = (-1, 1, 1, -1)[n]; P = lambda u, d, v: (x+u, y+s*d, z+v) if n < 2 else (x+s*d, y+u, z+v); T = lambda u, d, v: (u, d, v) if n < 2 else (d, u, v)
    c.caja(P(0, .02, 0), T(w, .03, h), 'ventana', '#ffc873', 0, var=0); c.caja(P(0, .045, 0), T(.05, .05, h), 'mate', '#efe6d2', 0)
    for v in (-.17, .17): c.caja(P(0, .045, h*v), T(w, .05, .035), 'mate', '#efe6d2', 0)
    for u in (-1, 1): c.caja(P(u*(w/2+.09), .05, 0), T(.2, .1, h+.1), 'piedra', PI, .015)
    c.caja(P(0, .06, h/2+.12), T(w+.42, .13, .24), 'piedra', PI, .02); c.caja(P(0, .1, -h/2-.07), T(w+.5, .22, .13), 'piedra', PI, .02)
    if post:
        for u in (-1, 1):
            c.caja(P(u*(w/2+.2+w*.25), .1, 0), T(w*.5, .05, h+.06), 'mate', post, .008)
            for i in range(7): c.caja(P(u*(w/2+.2+w*.25), .135, h*(-.4+i*.133)), T(w*.4, .02, h*.075), 'mate', post, 0, var=.13)
    if flores:
        c.caja(P(0, .28, -h/2-.02), T(w+.2, .26, .2), 'mate', '#b5613c', .02)
        for i in range(12): c.bola(P((i/11-.5)*(w+.1), .28+R.uniform(-.09, .09), -h/2+.14+R.uniform(0, .1)), R.uniform(.07, .11), 'mate', R.choice(['#d2386a', '#e8486f', '#b04cc0', '#4f7a35', '#5d8a3c']), 6)
def techo(c, L, A, z0, alt, vol=.42, vl=.32, cx=0, cy=0):
    a = A/2+vol; k = alt/(A/2); zb = z0-vol*k; g = .16
    c.prisma([(cy-a, zb), (cy, z0+alt), (cy+a, zb), (cy+a, zb+g), (cy, z0+alt+g), (cy-a, zb+g)], cx-L/2-vl, cx+L/2+vl, 'x', 'tejaF', TE)
    n = int((L+2*vl)/.27)          # tejas del borde: el perfil ondulado típico
    for s in (-1, 1):
        for i in range(n): x = cx-L/2-vl+(i+.5)*(L+2*vl)/n; p = V((x, cy+s*(a+.02), zb+g*.55)); q = V((x, cy+s*(a-.7), zb+g*.55+.72*k)); c.cil(p, q, .115, .1, 7, 'mate', R.choice(['#b8683f', '#c47a4c', '#a85a38', '#cf8f63']), var=.08)
        for f in (0, 1):            # génoise: dos hileras de tejas bajo el alero
            for i in range(n): x = cx-L/2+(i+.5)*L/n; c.cil((x, cy+s*(A/2+.0), z0-.16-f*.17), (x, cy+s*(A/2+.24-f*.12), z0-.16-f*.17), .1, seg=6, mat='mate', col='#d8a27c', var=.06)
    for i in range(int((L+2*vl)/.42)+1): x = cx-L/2-vl+i*.42; c.cil((x, cy, z0+alt+g-.02), (min(x+.46, cx+L/2+vl), cy, z0+alt+g+.01), .13, .115, 8, 'mate', R.choice(['#b8683f', '#c47a4c', '#a85a38']), var=.06)
def cuerpo(c, L, A, H, alt, cx=0, cy=0, col=MU, tej=True):
    c.caja((cx, cy, H/2-.6), (L, A, H+1.2), 'muro', col, .03); [c.prisma([(cy-A/2, H), (cy+A/2, H), (cy, H+alt)], cx+x-.12, cx+x+.12, 'x', 'muro', col) for x in (-L/2+.12, L/2-.12)]
    for x in (-1, 1):
        for y in (-1, 1):
            for i in range(int(H/.42)): c.caja((cx+x*(L/2-.17+.03), cy+y*(A/2-.17+.03), .2+i*.42), (.62 if i % 2 else .4, .4 if i % 2 else .62, .38), 'piedra', PI, .03, var=.08)
    if tej: techo(c, L, A, H, alt, cx=cx, cy=cy)
def puerta(c, x, y, n, col='#5f7a52', w=1.15, h=2.25):
    s = (-1, 1, 1, -1)[n]; P = lambda u, d, v: (x+u, y+s*d, v) if n < 2 else (x+s*d, y+u, v); T = lambda u, d, v: (u, d, v) if n < 2 else (d, u, v)
    c.caja(P(0, .04, h/2), T(w, .08, h), 'madera', col, .015); [c.caja(P(u, .09, h/2), T(.03, .02, h-.1), 'mate', '#2f3a2c', 0) for u in (-w/6, w/6)]; c.bola(P(w*.34, .13, 1.05), .045, 'metal', '#d9a63c', 8)
    for i in range(6): [c.caja(P(u*(w/2+.17), .07, .2+i*h/6), T(.34 if i % 2 else .26, .16, h/6-.02), 'piedra', PI, .02, var=.08) for u in (-1, 1)]
    for i in range(7): a = math.pi*(i+.5)/7; e = [math.cos(a)*(w/2+.16), .08, h+math.sin(a)*.34]; c.caja(P(*e), T(.3, .17, .3), 'piedra', PI, .02, var=.08)
    c.caja(P(0, .04, h+.14), T(w*.9, .06, .32), 'madera', col, 0); c.caja(P(0, .5, -.08), T(w+.7, 1.0, .26), 'piedra', PI, .03)
def parra(c, x, y, z0, z1, n, col=('#4f7a35', '#6b8f3f', '#3f6630'), flor=None, ancho=1.6):
    s = (-1, 1, 1, -1)[n]
    for i in range(70):
        t = R.random(); z = z0+(z1-z0)*t; u = R.gauss(0, 1)*ancho*(.18+.5*t); d = R.uniform(.02, .2); p = (x+u, y+s*d, z) if n < 2 else (x+s*d, y+u, z); r = R.uniform(.13, .27); c.bola(p, (r, r*.55, r) if n < 2 else (r*.55, r, r), 'hoja', R.choice(flor) if flor and R.random() < .42 else R.choice(col), 6)
def chimenea(c, x, y, z): c.caja((x, y, z), (.75, .6, 1.5), 'muro', MU, .03); c.caja((x, y, z+.78), (.92, .76, .12), 'piedra', PI, .02); [c.cil((x+u, y, z+.84), (x+u, y, z+1.15), .12, .1, 8, 'mate', '#b8683f') for u in (-.2, .2)]
def casas():
    c = Pieza('casaA'); cuerpo(c, 9, 7, 5.9, 1.9); B = '#7488b5'      # con ala baja y parra
    puerta(c, 4.5, -1.4, 2, '#6b82b0'); ventana(c, 4.5, 1.5, 1.5, 1.05, 1.35, 2, B, True); [ventana(c, 4.5, y, 4.3, .95, 1.25, 2, B, y > 0) for y in (-1.5, 1.5)]; ventana(c, 4.5, 0, 6.7, .55, .6, 2, None)
    for s, n in ((-1, 0), (1, 1)): [ventana(c, x, s*3.5, z, .95, 1.25, n, B, z > 3 and s < 0) for x in (-2.7, 0, 2.7) for z in (1.6, 4.3)]
    [ventana(c, -4.5, y, 4.3, .95, 1.25, 3, B) for y in (-1.6, 1.6)]; parra(c, 4.5, -3.0, .1, 5.4, 2, ancho=.9); chimenea(c, -2.4, 1.4, 7.4)
    c = Pieza('casaB'); cuerpo(c, 10.5, 7.6, 8.4, 2.0, col='#e2c08a'); cuerpo(c, 5.5, 5.4, 3.7, 1.2, 0, -5.4, '#dcc6a0', False); B = '#6f9277'    # tres pisos
    c.prisma([(-8.5, 3.55), (-3.7, 4.95), (-3.7, 5.13), (-8.5, 3.73)], -3.1, 3.1, 'x', 'tejaF', TE)
    puerta(c, 5.25, 0, 2, '#4f7a62', 1.35, 2.4); [ventana(c, 5.25, y, z, 1.0, 1.4, 2, B, z < 6 and z > 3) for y in (-2.4, 2.4) for z in (1.6, 4.4, 7.1)]; [ventana(c, 5.25, 0, z, 1.0, 1.4, 2, B) for z in (4.4, 7.1)]
    for s, n in ((-1, 0), (1, 1)): [ventana(c, x, s*3.8, z, 1, 1.35, n, B) for x in (-3.6, 0, 3.6) for z in (1.6, 4.4, 7.1) if s > 0 or z > 5]
    [ventana(c, -5.25, y, z, 1, 1.35, 3, B) for y in (-2, 2) for z in (4.4, 7.1)]; ventana(c, 0, -8.1, 1.7, 1.2, 1.4, 0, B, True); parra(c, 5.25, 3.5, 1, 6.5, 2, flor=('#c23f8f', '#d95fa8', '#a83585'), ancho=.7); chimenea(c, 3, 1.5, 10)
    c = Pieza('casaC'); cuerpo(c, 7.5, 6.2, 3.5, 1.7, col='#e6d2ac'); B = '#a78bc0'      # casita lila
    puerta(c, 3.75, -1.3, 2, '#8d70ad', 1.05, 2.15); ventana(c, 3.75, 1.3, 1.6, 1.0, 1.2, 2, B, True); ventana(c, 3.75, 0, 4.0, .5, .5, 2, None); [ventana(c, x, s*3.1, 1.7, .95, 1.2, n, B, s < 0) for s, n in ((-1, 0), (1, 1)) for x in (-1.9, 1.9)]
    parra(c, 0, -3.1, 1.2, 3.4, 0, flor=('#9a7fd1', '#b8a0e2', '#7f66bd'), ancho=2.2); chimenea(c, -1.8, 1.1, 5)
    c = Pieza('panaderia'); cuerpo(c, 9, 7, 6, 1.9, col='#e9cfa0'); B = '#b2563c'; puerta(c, 4.5, 2.0, 2, '#a34a32'); c.caja((4.53, -1.1, 1.45), (.06, 3.2, 1.9), 'ventana', '#ffc873', 0); [c.caja((4.57, y, 1.45), (.08, .08, 1.95), 'mate', '#a34a32', .01) for y in (-2.7, -1.63, -.57, .5)]; [c.caja((4.57, -1.1, z), (.1, 3.3, .1), 'mate', '#a34a32', .01) for z in (.48, 2.42)]
    [c.prisma([(4.5, 3.15), (5.9, 2.55), (5.9, 2.62), (4.5, 3.22)], -2.9+i*.4, -2.5+i*.4, 'y', 'tela', '#c2452f' if i % 2 else '#f3e8d0') for i in range(9)]; [c.prisma([(5.88, 2.35), (5.92, 2.35), (5.92, 2.6), (5.88, 2.6)], -2.9+i*.4, -2.5+i*.4, 'y', 'tela', '#c2452f' if i % 2 else '#f3e8d0') for i in range(9)]
    c.caja((5.0, -1.1, .55), (.6, 2.6, .9), 'madera', '#8a5a34'); [c.bola((5.0+R.uniform(-.18, .18), -2.2+i*.24, 1.08), (.1, .11, .08), 'mate', R.choice(['#c98a45', '#b8742f', '#dba35d']), 8) for i in range(10)]; [c.cil((4.85+.1*i, -.3+.05*i, 1.0), (4.9+.1*i, -.2+.05*i, 1.75), .05, .04, 7, 'mate', '#c98a45') for i in range(4)]
    [ventana(c, 4.5, y, 4.4, 1, 1.3, 2, B, True) for y in (-1.8, 1.8)]; [ventana(c, x, s*3.5, z, .95, 1.25, n, B) for s, n in ((-1, 0), (1, 1)) for x in (-2.5, .8) for z in (1.6, 4.4)]; chimenea(c, -2, 0, 8); c.tubo([(4.5, 3.3, 3.9), (5.5, 3.3, 3.9)], .035, 6, 'mate', '#26241f'); c.torno((5.1, 3.25, 3.5), (0, 1, 0), [(0, 0), (.32, 0), (.36, .04), (.32, .08), (0, .08)], 16, 'mate', '#c98a45')
    terminar(OUT+'/fr_casas.glb', 1.5, 10)
def estacion():
    c = Pieza('estacionF'); L, A = 16, 7.6; cuerpo(c, 7, A+.6, 7.2, 2.2, col='#ead0a0'); [cuerpo(c, 4.6, A-1, 4.2, 1.5, s*5.75, 0, '#ead0a0') for s in (-1, 1)]; B = '#7488b5'
    for s, n in ((-1, 0), (1, 1)):
        y = s*(A/2+.3); puerta(c, 0, y, n, '#5d74a6', 1.7, 2.7); [ventana(c, x, y, 1.8, 1.0, 1.7, n, B) for x in (-2.3, 2.3)]; [ventana(c, x, y, 5.3, .95, 1.4, n, B, s < 0) for x in (-2.1, 0, 2.1)]; [ventana(c, k*5.75+x, s*(A/2-.5), 1.9, .95, 1.5, n, B, s < 0) for k in (-1, 1) for x in (-1, 1)]
    for i in range(6): x = -7.5+i*3; c.cil((x, -A/2-3.1, .5), (x, -A/2-3.1, 3.5), .08, seg=10, mat='mate', col='#33476e'); c.torno((x, -A/2-3.1, .5), (0, 0, 1), [(.18, 0), (.18, .2), (.1, .4)], 10, 'mate', '#33476e'); [c.tubo([(x, -A/2-3.1, 2.8), (x+d*.6, -A/2-3.1, 3.4)], .045, 6, 'mate', '#33476e') for d in (-1, 1)]
    c.prisma([(-A/2, 4.05), (-A/2-3.5, 3.45), (-A/2-3.5, 3.55), (-A/2, 4.15)], -8.2, 8.2, 'x', 'vidrioV', '#bcd2d6'); [c.prisma([(-A/2, 4.0), (-A/2-3.5, 3.4), (-A/2-3.5, 3.52), (-A/2, 4.12)], x-.04, x+.04, 'x', 'mate', '#33476e') for x in [-8.2+i*1.64 for i in range(11)]]
    for i in range(55): c.prisma([(-8.2+i*.3, 3.5), (-7.92+i*.3, 3.5), (-8.06+i*.3, 3.2)], -A/2-3.52, -A/2-3.47, 'y', 'mate', '#f3e8d0')
    c.torno((0, -A/2-.36, 6.65), (0, -1, 0), [(.55, 0), (.6, .06), (.5, .1)], 24, 'mate', '#33476e'); c.torno((0, -A/2-.44, 6.65), (0, -1, 0), [(.48, 0), (0, .01)], 24, 'mate', '#f8f3e4'); c.caja((0, -A/2-.47, 6.8), (.05, .02, .32), 'mate', '#111111', 0); c.caja((.1, -A/2-.47, 6.65), (.24, .02, .05), 'mate', '#111111', 0)
    parra(c, -7.6, -A/2+.5, .8, 4, 0, flor=('#c23f8f', '#d95fa8'), ancho=.6); terminar(OUT+'/fr_estacion.glb', 1.8, 10)
def iglesia():
    c = Pieza('iglesiaF'); cuerpo(c, 13, 7.6, 7.2, 2.4, col='#dcc8a2'); [c.caja((x, s*4.0, 2.6), (.9, .9, 6.2), 'muro', '#d3be98', .05) for x in (-5, -1.6, 1.8, 5) for s in (-1, 1)]; [ventana(c, x, s*3.8, 4.2, .6, 2.2, n, None) for x in (-3.3, .1, 3.4) for s, n in ((-1, 0), (1, 1))]
    c.caja((8.4, 0, 7), (4.4, 4.4, 15.4), 'muro', '#dcc8a2', .04); [c.caja((8.4, 0, z), (4.7, 4.7, .26), 'piedra', PI, .04) for z in (5.4, 10.2, 14.6)]
    for x, y, n in ((8.4, -2.2, 0), (8.4, 2.2, 1), (10.6, 0, 2), (6.2, 0, 3)):
        P = lambda u, d, v: (x+u, y+(-1 if n == 0 else 1)*d, v) if n < 2 else (x+(1 if n == 2 else -1)*d, y+u, v); T = lambda u, d, v: (u, d, v) if n < 2 else (d, u, v)
        c.caja(P(0, .02, 12.2), T(1.5, .05, 2.6), 'mate', '#241d17', 0); [c.caja(P(u, .06, 12.2), T(.3, .14, 2.8), 'piedra', PI, .02) for u in (-.85, .85)]
        for i in range(7): a = math.pi*(i+.5)/7; c.caja(P(math.cos(a)*.85, .07, 13.5+math.sin(a)*.55), T(.34, .16, .34), 'piedra', PI, .02)
        c.caja(P(0, .02, 13.65), T(1.3, .05, .7), 'mate', '#241d17', 0)
    c.torno((8.4, 0, 11.6), (0, 0, 1), [(.75, 0), (.7, .1), (.5, .7), (.4, 1.1), (0, 1.25)], 16, 'metal', '#b98d3f')
    c.torno((10.63, 0, 8.4), (1, 0, 0), [(.95, 0), (1, .06), (.88, .1)], 24, 'mate', '#33476e'); c.torno((10.7, 0, 8.4), (1, 0, 0), [(.86, 0), (0, .01)], 24, 'mate', '#f8f3e4'); c.caja((10.74, 0, 8.65), (.02, .07, .56), 'mate', '#111111', 0); c.caja((10.74, .18, 8.4), (.02, .42, .07), 'mate', '#111111', 0)
    for i in range(8): a = 2*math.pi*i/8; q = [(8.4+math.cos(a)*r, math.sin(a)*r, z) for r, z in ((1.5, 14.7), (1.55, 16.2), (1.2, 17.3), (.6, 18.0), (0.02, 18.3))]; c.tubo(q, .05, 6, 'mate', '#2b2a28')      # campanario de hierro
    [c.torno((8.4, 0, z), (0, 0, 1), [(r, 0), (r+.05, .02), (r+.05, .06), (r, .08)], 20, 'mate', '#2b2a28') for z, r in ((15.4, 1.5), (16.2, 1.53), (17.3, 1.18))]; c.torno((8.4, 0, 15.6), (0, 0, 1), [(.5, 0), (.45, .1), (.3, .5), (.22, .75), (0, .85)], 14, 'metal', '#b98d3f'); c.cil((8.4, 0, 18.2), (8.4, 0, 19.8), .04, mat='mate', col='#2b2a28'); c.caja((8.4, 0, 19.3), (.06, .7, .06), 'mate', '#2b2a28', 0)
    puerta(c, 10.6, 0, 2, '#6b4a2e', 1.7, 3.0); terminar(OUT+'/fr_iglesia.glb', 1.8, 10)
def molino():
    c = Pieza('molino'); PF = [(3.3, -1.2), (3.25, 0), (3.0, 2.5), (2.75, 5), (2.6, 7), (2.62, 7.2), (0, 7.25)]; c.torno((0, 0, 0), (0, 0, 1), PF, 40, 'muro', '#eadfc4'); [c.torno((0, 0, z), (0, 0, 1), [(r, 0), (r+.12, .03), (r+.12, .2), (r, .24)], 40, 'piedra', PI) for z, r in ((0, 3.2), (7.0, 2.58))]
    c.torno((0, 0, 7.2), (0, 0, 1), [(3.0, 0), (2.95, .1), (1.6, 1.7), (.25, 3.1), (0, 3.2)], 28, 'madera', '#8a6a48'); [c.cil((math.cos(a)*2.95, math.sin(a)*2.95, 7.3), (math.cos(a)*.2, math.sin(a)*.2, 10.35), .04, seg=5, mat='madera', col='#6b5036') for a in [2*math.pi*i/14 for i in range(14)]]
    puerta(c, 3.02, 0, 2, '#6b82b0', 1.15, 2.2); ventana(c, 2.72, 0, 4.6, .6, .8, 2, None); [ventana(c, 0, s*2.78, 4.2, .6, .8, n, None) for s, n in ((-1, 0), (1, 1))]
    c.cil((2.0, 0, 8.3), (4.0, 0, 8.62), .2, .17, 12, 'madera', '#6b5036')
    [c.caja((3.5+i*.42, 0, -.05-.17*i), (.46, 2.4-.1*i, .3), 'piedra', PI, .03) for i in range(3)]
    b = Pieza('aspas', (4.0, 0, 8.62), 'molino'); b.torno((3.95, 0, 8.61), (1, 0, .16), [(.34, 0), (.36, .1), (.3, .34), (0, .42)], 14, 'madera', '#5a3f28')
    for i in range(4):
        a = math.pi/2*i+.2; u = V((0, math.cos(a), math.sin(a))); w = V((0, -math.sin(a), math.cos(a))); o = V((4.12, 0, 8.63)); L = 6.3; b.cil(o, o+u*L, .085, .05, 7, 'madera', '#6b5036')
        for v in (.32, .72, 1.12): b.cil(o+u*1.3+w*v, o+u*L+w*v, .03, seg=5, mat='madera', col='#7d6040')
        for k in range(10): b.cil(o+u*(1.3+k*.555)-w*.12, o+u*(1.3+k*.555)+w*1.15, .028, seg=5, mat='madera', col='#7d6040')
        q = [o+u*1.35+w*.05, o+u*(L-.1)+w*.05, o+u*(L-.1)+w*1.1, o+u*1.35+w*1.1]; bm = bmesh.new(); A = [bm.verts.new(p+V((.05, 0, 0))) for p in q]; B = [bm.verts.new(p+V((.075, 0, 0))) for p in q]; bm.faces.new(A); bm.faces.new(B[::-1]); [bm.faces.new([A[j], A[(j+1) % 4], B[(j+1) % 4], B[j]]) for j in range(4)]; bmesh.ops.recalc_face_normals(bm, faces=bm.faces); b._mete(bm, 'tela', '#f0e6d0')
    f = Pieza('manivela', (3.15, -1.45, 1.15), 'molino'); f.cil((2.75, -1.45, 1.15), (3.3, -1.45, 1.15), .05, seg=8, mat='metal', col='#5a5a5a'); f.torno((3.3, -1.45, 1.15), (1, 0, 0), [(.42, -.03), (.47, -.02), (.47, .03), (.42, .04), (.42, -.03)], 20, 'madera', '#8a5a34', tapas=False); [f.caja((3.3, -1.45, 1.15), (.04, .9, .06), 'madera', '#8a5a34', .01, (r, 0, 0)) for r in (0, 60, 120)]; f.cil((3.3, -1.45, 1.6), (3.62, -1.45, 1.6), .035, seg=8, mat='madera', col='#c8352c')
    terminar(OUT+'/fr_molino.glb', 1.6, 12)
def hojas(c, blobs, cols, n, tam, seed, mat='hoja', sub=1):
    """Copa: bolas arrugadas y hojitas sueltas en la orilla para que el contorno se vea vivo."""
    r = random.Random(seed); zmin = min(b[0][2]-b[1][2] for b in blobs); zmax = max(b[0][2]+b[1][2] for b in blobs); cc = V([sum(b[0][i] for b in blobs)/len(blobs) for i in range(3)])
    def tono(p): return lerpc(cols[0], cols[1], min(1, max(0, (p.z-zmin)/(zmax-zmin)*1.1-.05+r.uniform(-.12, .12))))
    for (o, q) in blobs:
        bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=sub, radius=1); k = r.uniform(0, 9)
        for v in bm.verts: d = v.co.normalized(); f = .86+.13*math.sin(d.x*5+k)*math.cos(d.y*4.3-k)+.09*math.sin(d.z*7+k*2+d.x*3); v.co = V(o)+V((d.x*q[0], d.y*q[1], d.z*q[2]))*f
        for f in bm.faces: f.smooth = True
        c._mete(bm, mat, '#ffffff', 0, lambda p, no: tono(p))
        bm = bmesh.new()
        for i in range(n):
            d = V((r.gauss(0, 1), r.gauss(0, 1), r.gauss(0, 1)+.25)).normalized(); p = V(o)+V((d.x*q[0], d.y*q[1], d.z*q[2]))*r.uniform(.84, 1.06); t = d.orthogonal().normalized(); t = (Matrix.Rotation(r.uniform(0, 6.28), 3, d) @ t); b = d.cross(t); s = tam*r.uniform(.6, 1.3); e = d*s*r.uniform(.0, .8)
            vs = [bm.verts.new(p-t*s*.5), bm.verts.new(p+b*s*.45+e*.5), bm.verts.new(p+t*s*.8+e), bm.verts.new(p-b*s*.45+e*.5)]; f = bm.faces.new(vs); f.smooth = True
        c._mete(bm, mat, '#ffffff', 0, lambda p, no: tono(p+V((0, 0, .3))))
def lerpc(a, b, t):
    A, B = [int(a[i:i+2], 16) for i in (1, 3, 5)], [int(b[i:i+2], 16) for i in (1, 3, 5)]; return '#%02x%02x%02x' % tuple(int(x+(y-x)*t) for x, y in zip(A, B))
def arboles():
    r = random.Random(3)
    def pino(nombre, alto, n, tiers, seed, base=.09):
        c = Pieza(nombre); q = random.Random(seed); c.cil((0, 0, -.6), (0, 0, alto*.95), alto*.022, alto*.004, 7, 'corteza', '#5a4636'); b0 = alto*base; r0 = alto*.2
        for t in range(tiers):
            f = t/(tiers-1); z = b0+(alto*.8-b0)*f**.92; rad = r0*(1-f)**.85+alto*.028; h = alto*.27*(1-f*.45); bm = bmesh.new(); top = bm.verts.new((0, 0, z+h)); g = q.uniform(0, 6.28); an = []
            for i in range(n*2): a = g+math.pi*i/n; pk = i % 2 == 0; w = rad*(q.uniform(.88, 1.14) if pk else q.uniform(.52, .66)); an.append(bm.verts.new((w*math.cos(a), w*math.sin(a), z-(.16*rad if pk else -.06*rad)+q.uniform(-.04, .04)*rad)))
            ce = bm.verts.new((0, 0, z+h*.22))
            for i in range(n*2): j = (i+1) % (2*n); bm.faces.new([top, an[i], an[j]]).smooth = True; bm.faces.new([ce, an[j], an[i]]).smooth = True
            c._mete(bm, 'pino', '#ffffff', .1, lambda p, no, rad=rad: '#15241a' if no.z < 0 else lerpc('#1f3d2a', '#5c8048', min(1, math.hypot(p.x, p.y)/rad)))
    pino('abeto', 12, 10, 12, 1); pino('abetoL', 12, 3, 4, 4)
    def tronco(c, h, r0, col='#6b5743', ramas=4, abre=1.2): c.cil((0, 0, -.5), (.08, 0, h), r0, r0*.7, 8, 'corteza', col); [c.cil((.05, 0, h*.75), (math.cos(a)*abre, math.sin(a)*abre, h+abre*.8), r0*.5, r0*.25, 6, 'corteza', col) for a in [2*math.pi*i/ramas+.4 for i in range(ramas)]]
    c = Pieza('encina'); tronco(c, 2.0, .24); hojas(c, [((0, 0, 4.0), (2.1, 2.0, 1.7)), ((1.4, .5, 3.4), (1.4, 1.3, 1.1)), ((-1.2, .9, 3.5), (1.3, 1.4, 1.1)), ((-.3, -1.4, 3.3), (1.4, 1.2, 1.0))], ('#2f4a24', '#7f9a4a'), 70, .5, 5)
    c = Pieza('olivo'); tronco(c, 1.2, .26, '#7d6d5a', 3, .8); hojas(c, [((.5, .2, 2.6), (1.2, 1.1, .95)), ((-.6, .5, 2.4), (1.1, 1.0, .85)), ((-.1, -.7, 2.3), (1.1, 1.0, .8))], ('#556650', '#a9b89a'), 80, .3, 6)
    c = Pieza('cipres'); c.cil((0, 0, -.4), (0, 0, 2), .16, .1, 7, 'corteza', '#5a4636'); hojas(c, [((0, 0, 3.0), (.85, .85, 2.5)), ((.05, 0, 5.6), (.72, .7, 2.6)), ((0, .04, 8.0), (.42, .42, 2.2))], ('#1f3a25', '#4a6b38'), 90, .34, 7)
    c = Pieza('paraguas'); c.tubo([(0, 0, -.5), (.25, 0, 2.6), (.1, .1, 5.2)], .2, 8, 'corteza', '#80604a'); [c.cil((.1, .1, 5.0), (math.cos(a)*1.9, math.sin(a)*1.9, 6.6), .1, .05, 6, 'corteza', '#80604a') for a in [i*1.05 for i in range(6)]]; hojas(c, [((0, 0, 7.3), (2.3, 2.2, .95)), ((1.7, .7, 6.9), (1.6, 1.5, .75)), ((-1.5, 1.1, 6.9), (1.6, 1.6, .75)), ((-.3, -1.7, 6.9), (1.7, 1.4, .75))], ('#2c4a28', '#7da04c'), 75, .42, 8)
    c = Pieza('platano'); tronco(c, 3.4, .34, '#a89d86', 5, 1.9); hojas(c, [((0, 0, 7.2), (2.6, 2.6, 2.1)), ((2.0, .6, 5.9), (1.8, 1.7, 1.4)), ((-1.6, 1.6, 6.0), (1.8, 1.8, 1.4)), ((-1.3, -1.7, 5.9), (1.8, 1.7, 1.4)), ((1.0, -1.9, 6.3), (1.6, 1.6, 1.3))], ('#3f6a2a', '#a4c25a'), 90, .55, 9)
    # versiones lejanas
    def L(n, bl, cols, tr): c = Pieza(n); c.cil((0, 0, -.4), (0, 0, tr), .2, .12, 4, 'hoja', '#5a4636'); hojas(c, bl, cols, 0, .1, 11, sub=1)
    L('encinaL', [((0, 0, 3.7), (2.5, 2.4, 1.7))], ('#2f4a24', '#7f9a4a'), 2.6); L('olivoL', [((0, 0, 2.4), (1.6, 1.5, 1.05))], ('#556650', '#a9b89a'), 1.7); L('cipresL', [((0, 0, 5.2), (.85, .85, 5))], ('#1f3a25', '#4a6b38'), 1); L('paraguasL', [((0, 0, 7.0), (3.0, 3.0, 1.0))], ('#2c4a28', '#7da04c'), 6.4)
    # lavanda, trigo y girasol: matitas que se repiten por miles
    def surco(n, cols, tallo, alt, dens, seed, punta):
        c = Pieza(n); q = random.Random(seed); bm = bmesh.new(); tono = {}
        for i in range(dens):
            x = q.uniform(-1.2, 1.2); y = q.gauss(0, .2 if n == 'lavanda' else .42); a = q.uniform(0, 6.28); inc = .14+.5*abs(y)/.4; h = alt*q.uniform(.78, 1.12); dx, dy = (q.gauss(0, .12), y*1.1+q.gauss(0, .06)); w = punta*q.uniform(.7, 1.2); co, si = math.cos(a)*w, math.sin(a)*w
            if n == 'lavanda':   # varita delgada con su espiga de flor
                b, u, t = V((x*.96, y*.35, 0)), V((x+dx*.7, y*.8+dy*.5, h*.6)), V((x+dx*1.1, y+dy, h)); m = u.lerp(t, .4); s = V((math.cos(a), math.sin(a), 0)); vs = [bm.verts.new(v) for v in (b-s*.011, b+s*.011, u+s*.009, u-s*.009, m-s*w, m+s*w, t)]; bm.faces.new([vs[0], vs[1], vs[2], vs[3]]); bm.faces.new([vs[3], vs[2], vs[5], vs[4]]); bm.faces.new([vs[4], vs[5], vs[6]]); continue
            p0 = V((x, y*.5, 0)); p1 = V((x+dx*.6, y*.5+dy*.6, h*.55)); p2 = V((x+dx, y*.5+dy, h)); A = [bm.verts.new(v) for v in (p0-V((co*.4, si*.4, 0)), p0+V((co*.4, si*.4, 0)), p1+V((co, si, 0)), p2, p1-V((co, si, 0)))]; bm.faces.new([A[0], A[1], A[2], A[4]]); bm.faces.new([A[4], A[2], A[3]])
        c._mete(bm, 'planta', '#ffffff', 0, lambda p, no: lerpc(tallo, lerpc(cols[0], cols[1], (math.sin(p.x*9)+1)/2), min(1, max(0, (p.z/alt-.3)*2.6))))
    surco('lavanda', ('#6a4fb0', '#a58be0'), '#66805a', .62, 92, 1, .034); surco('trigo', ('#d9ad55', '#f0d084'), '#a88f4a', .8, 84, 2, .026)
    c = Pieza('girasol'); q = random.Random(4)
    for i in range(5):
        x, y = -1.0+i*.5+q.uniform(-.1, .1), q.uniform(-.15, .15); h = q.uniform(1.1, 1.5); c.cil((x, y, 0), (x, y, h), .022, seg=4, mat='planta', col='#5f7d35'); d = V((.75, .35, .5)).normalized(); o = V((x, y, h))+d*.05; c.torno(o, d, [(.2, 0), (.05, .02), (0, .02)], 9, 'planta', '#f2b41f'); c.torno(o+d*.02, d, [(.085, 0), (.06, .025), (0, .03)], 7, 'planta', '#5a3718')
        for k in range(3): a = q.uniform(0, 6.28); z = h*(.3+.2*k); c.prisma([(0, -.0), (.16, -.09), (.32, 0), (.16, .09)], z, z+.01, 'z', 'planta', '#6b8f3f') if False else c.bola((x+math.cos(a)*.14, y+math.sin(a)*.14, z), (.14, .1, .02), 'planta', '#6b8f3f', 5, (0, 20, math.degrees(a)))
    terminar(OUT+'/fr_arboles.glb', 0, angulo=180)
def cosas():
    c = Pieza('farola'); c.torno((0, 0, 0), (0, 0, 1), [(.2, 0), (.2, .12), (.1, .3), (.055, .6), (.045, 3.2), (.07, 3.25)], 10, 'mate', '#2b2f38'); c.torno((0, 0, 3.25), (0, 0, 1), [(.12, 0), (.2, .42), (.0, .42)], 6, 'foco', '#ffe2a8'); c.torno((0, 0, 3.66), (0, 0, 1), [(.26, 0), (.2, .1), (.05, .26), (0, .3)], 6, 'mate', '#2b2f38')
    c = Pieza('banca'); [c.caja((0, y, .46), (1.8, .12, .05), 'madera', '#7f9a7a') for y in (-.18, 0, .18)]; [c.caja((0, .28, z), (1.8, .05, .12), 'madera', '#7f9a7a') for z in (.68, .86)]; [c.caja((x, .05, .3), (.07, .5, .6), 'mate', '#2b2f38') for x in (-.75, .75)]
    c = Pieza('letrero'); [c.cil((x, 0, 0), (x, 0, 2.5), .06, seg=8, mat='mate', col='#2b2f38') for x in (-1.5, 1.5)]; c.caja((0, 0, 2.1), (3.5, .1, .8), 'laca', '#5b4a8f', .02)
    c = Pieza('muro'); 
    for f in range(4): [c.caja((-1.45+i*.42+(f % 2)*.2, R.uniform(-.03, .03), .12+f*.22), (.4, .42-f*.02, .21), 'piedra', R.choice(['#d3c5a8', '#c2b395', '#ddd0b5', '#b8a98c']), .045, var=.08) for i in range(8 if f % 2 == 0 else 7)]
    c = Pieza('disco'); c.cil((0, 0, 0), (0, 0, 2.6), .05, seg=8, mat='mate', col='#e8e4da'); c.torno((0, 0, 2.7), (-1, 0, 0), [(0, -.04), (.55, -.03), (.55, .03), (.44, .035)], 28, 'mate', '#c8232c'); c.torno((0, 0, 2.7), (-1, 0, 0), [(.45, .036), (0, .037)], 28, 'mate', '#f8f5ec')
    c = Pieza('caja'); c.caja((0, 0, .35), (.8, .6, .7), 'madera', '#a98153', .02); [c.caja((0, 0, z), (.84, .64, .09), 'madera', '#85603a') for z in (.08, .62)]
    c = Pieza('postal'); c.caja((0, 0, .5), (.5, .02, .34), 'mate', '#fbf3df', .01); c.caja((0, -.013, .5), (.44, .006, .28), 'mate', '#7fb2d9', 0); c.caja((0, -.017, .42), (.44, .006, .12), 'mate', '#8b6cc4', 0); c.caja((.17, .013, .6), (.08, .006, .09), 'mate', '#c8232c', 0)
    c = Pieza('cofre'); c.caja((0, 0, .18), (.7, .45, .34), 'madera', '#6b4526', .02); c.prisma([(-.225, .35), (-.2, .46), (-.1, .53), (.1, .53), (.2, .46), (.225, .35)], -.35, .35, 'x', 'madera', '#7a5030'); [c.caja((x, 0, .27), (.05, .47, .56), 'metal', '#d9a63c') for x in (-.24, .24)]; c.caja((0, -.24, .34), (.12, .03, .14), 'metal', '#d9a63c')
    c = Pieza('maceta'); c.torno((0, 0, 0), (0, 0, 1), [(.2, 0), (.3, .42), (.34, .42), (.34, .5), (.28, .5), (0, .46)], 14, 'mate', '#b8683f'); [c.bola((R.gauss(0, .13), R.gauss(0, .13), .6+R.uniform(0, .25)), R.uniform(.09, .15), 'hoja', R.choice(['#d2386a', '#e8486f', '#f0a030', '#4f7a35', '#5d8a3c', '#4f7a35']), 6) for i in range(22)]
    c = Pieza('mesa'); c.torno((0, 0, 0), (0, 0, 1), [(.3, 0), (.3, .04), (.05, .08), (.04, .72), (.5, .73), (.52, .75), (.5, .78), (0, .78)], 20, 'mate', '#3b4a6b'); c.cil((0, 0, .7), (0, 0, 2.7), .03, seg=6, mat='madera', col='#d9c6a0')
    for i in range(8): a, b = math.pi/4*i, math.pi/4*(i+1); bm = bmesh.new(); f = [bm.verts.new(p) for p in ((0, 0, 2.75), (1.5*math.cos(a), 1.5*math.sin(a), 2.2), (1.5*math.cos(b), 1.5*math.sin(b), 2.2))]; bm.faces.new(f); bm.faces.new([bm.verts.new(v.co-V((0, 0, .015))) for v in f[::-1]]); c._mete(bm, 'tela', '#f3e8d0' if i % 2 else '#8b6cc4')
    for a in (.6, 2.7, 4.7): x, y = math.cos(a)*.95, math.sin(a)*.95; c.torno((x, y, .44), (0, 0, 1), [(.2, 0), (.21, .02), (0, .04)], 12, 'mate', '#6b82b0'); [c.cil((x+math.cos(q)*.17, y+math.sin(q)*.17, 0), (x+math.cos(q)*.14, y+math.sin(q)*.14, .45), .014, seg=5, mat='mate', col='#6b82b0') for q in (0, 1.57, 3.14, 4.71)]; [c.cil((x+math.cos(a+q)*.19, y+math.sin(a+q)*.19, .45), (x+math.cos(a+q)*.24, y+math.sin(a+q)*.24, .92), .014, seg=5, mat='mate', col='#6b82b0') for q in (-.7, 0, .7)]
    c = Pieza('colmena'); [c.caja((0, 0, .32+i*.27), (.55, .48, .26), 'madera', k, .015) for i, k in enumerate(('#8fb0d9', '#f3e8d0', '#b89ae0'))]; c.caja((0, 0, 1.02), (.64, .57, .08), 'metal', '#b8bcc0', .01); [c.caja((x, y, .1), (.08, .08, .2), 'madera', '#6b5036') for x in (-.2, .2) for y in (-.17, .17)]; c.caja((.28, 0, .24), (.02, .25, .04), 'mate', '#1a1410', 0)
    c = Pieza('caballete'); [c.cil(p, (0, 0, 1.75), .022, seg=5, mat='madera', col='#a98153') for p in ((.12, -.45, 0), (.12, .45, 0), (-.55, 0, 0))]; c.caja((.13, 0, .8), (.09, .95, .05), 'madera', '#a98153')
    for n, k in (('tuboMorado', '#7a4fc0'), ('tuboAmarillo', '#f2b81f'), ('tuboVerde', '#3f8f4a')): c = Pieza(n); c.torno((-.2, 0, .1), (1, 0, 0), [(.02, 0), (.085, .12), (.09, .3), (.035, .36), (.035, .42), (0, .42)], 12, 'laca', k); c.caja((-.2, 0, .1), (.05, .2, .03), 'metal', '#c8ccd0', .005); c.bola((.27, 0, .06), (.08, .07, .035), 'laca', k, 8)
    c = Pieza('canasta'); c.torno((0, 0, 0), (0, 0, 1), [(.24, 0), (.34, .26), (.37, .27), (.35, .3), (.3, .26), (0, .2)], 16, 'madera', '#b98d5f'); [c.cil((R.uniform(-.14, .14), R.uniform(-.12, .12), .15), (R.uniform(-.2, .2), R.uniform(-.18, .18), .66), .05, .04, 7, 'mate', R.choice(['#c98a45', '#b8742f', '#dba35d'])) for i in range(6)]; c.tubo([(math.cos(a)*.35, 0, .28+math.sin(a)*.4) for a in [math.pi*i/8 for i in range(9)]], .018, 5, 'madera', '#a07846')
    c = Pieza('fuente'); c.torno((0, 0, -.2), (0, 0, 1), [(2.5, 0), (2.5, .85), (2.62, .87), (2.62, 1.0), (2.2, 1.0), (2.2, .5), (0, .5)], 32, 'piedra', PI); c.torno((0, 0, .1), (0, 0, 1), [(.5, 0), (.5, .4), (.3, .6), (.27, 2.0), (.4, 2.1), (1.0, 2.35), (1.05, 2.45), (.9, 2.42), (.3, 2.3), (.2, 2.9), (.28, 3.0), (0, 3.25)], 20, 'piedra', '#c2b59c'); c.torno((0, 0, .66), (0, 0, 1), [(2.2, 0), (0, .001)], 32, 'agua', '#5f9aa0', tapas=False); c.torno((0, 0, 2.5), (0, 0, 1), [(.95, 0), (0, .001)], 20, 'agua', '#5f9aa0', tapas=False)
    c = Pieza('puesto'); [c.cil((x, y, 0), (x, y, 2.3+.35*(y > 0)), .045, seg=6, mat='madera', col='#8a6a48') for x in (-1.3, 1.3) for y in (-.7, .7)]; c.caja((0, 0, .85), (2.7, 1.2, .08), 'madera', '#a98153'); c.caja((0, -.55, .42), (2.6, .05, .8), 'madera', '#8a6a48'); [c.prisma([(-1.0, 2.2), (.95, 2.75), (.95, 2.8), (-1.0, 2.25)], -1.5+i*.375, -1.125+i*.375, 'x', 'tela', '#8b6cc4' if i % 2 else '#f3e8d0') for i in range(8)]
    for i in range(18): c.bola((-1.1+(i % 9)*.27, -.25+.4*(i//9), 1.0), (.1, .1, .11), 'mate', R.choice(['#d9442f', '#e8a02f', '#7fa03f', '#8b5fc0']), 7)
    c = Pieza('paja'); c.torno((0, -.6, .75), (0, 1, 0), [(.7, 0), (.75, .06), (.75, 1.14), (.7, 1.2)], 22, 'planta', '#d9b45f'); 
    c = Pieza('roca'); q = random.Random(9); bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=2, radius=1)
    for v in bm.verts: v.co *= q.uniform(.78, 1.12); v.co.z *= .75
    c._mete(bm, 'roca', '#c2b59c', 0); c = Pieza('ramo'); [c.cil((R.gauss(0, .05), R.gauss(0, .05), 0), (R.gauss(0, .16), R.gauss(0, .16), .55), .03, .045, 5, 'planta', R.choice(['#7a5cc0', '#9a7fd8', '#8566c8'])) for i in range(16)]; c.torno((0, 0, .16), (0, 0, 1), [(.09, 0), (.1, .03), (.09, .06)], 10, 'tela', '#d9c6a0')
    terminar(OUT+'/fr_cosas.glb', .9, 12)
def vagon():
    c = Pieza('vagon'); c.caja((0, 0, 1.12), (7.4, 2.5, .2), 'madera', '#7d5838', .02); c.caja((0, 0, .95), (7.6, .5, .3), 'mate', '#33302c'); [c.caja((x, 0, 1.0), (.2, 2.4, .36), 'mate', '#5b4a8f', .02) for x in (-3.75, 3.75)]
    for x in (-1, 1):
        for y in (-1, 1): c.cil((x*3.85, y*.8, 1.0), (x*4.2, y*.8, 1.0), .09, seg=8, mat='metal', col='#55585c'); c.torno((x*4.2, y*.8, 1.0), (x, 0, 0), [(.22, 0), (.24, .03), (0, .08)], 14, 'metal', '#55585c')
        c.caja((x*3.68, 0, 1.75), (.1, 2.5, 1.1), 'madera', '#5b4a8f')
    for y in (-1, 1): c.caja((0, y*1.22, 1.45), (7.3, .08, .42), 'madera', '#6a58a0'); [c.caja((-3.6+i*1.2, y*1.24, 1.5), (.12, .1, .7), 'madera', '#4a3c78') for i in range(7)]
    for i in range(11):
        for j in range(4): x, y = -3.3+i*.66, -.9+j*.6; c.bola((x, y, 1.42), (.38, .34, .42), 'planta', R.choice(['#7a5cc0', '#8f72d0', '#6b4fb0']), 8); [c.cil((x+R.gauss(0, .12), y+R.gauss(0, .1), 1.6), (x+R.gauss(0, .25), y+R.gauss(0, .2), 2.02+R.uniform(0, .2)), .035, .05, 5, 'planta', R.choice(['#8f72d0', '#a58be0', '#7a5cc0'])) for _ in range(7)]
    for i, x in enumerate((-2.4, 2.4)): e = Pieza('ejeV'+str(i), (x, 0, .46), 'vagon'); [e.torno((x, y*.6, .46), (0, y, 0), [(.46, -.06), (.5, -.05), (.46, .0), (.46, .07), (.38, .075), (.1, .05), (0, .08)], 22, 'metal', '#6b6e72') for y in (-1, 1)]; e.cil((x, -.6, .46), (x, .6, .46), .06, seg=8, mat='metal', col='#55585c'); [e.caja((x, y*.665, .46), (.7, .03, .08), 'metal', '#8a8d92', 0) for y in (-1, 1)]
    terminar(OUT+'/fr_vagon.glb', .8, 12)
def oveja():
    LA, CA = '#f0e8d8', '#3a2f2a'; c = Pieza('oveja', (0, 0, .62)); r = random.Random(2); B = [((.0, 0, .68), (.46, .27, .27), (0, 0, 0))]+[((r.uniform(-.38, .38), r.uniform(-.17, .17), .68+r.uniform(-.1, .17)), (r.uniform(.12, .17),)*3, (0, 0, 0)) for _ in range(26)]
    c.organico(B, lambda p, n: LA if p.z > .52 else '#d9cdb8', .026, 1500); c.bola((-.5, 0, .7), (.08, .06, .09), 'pelo', LA, 8)
    h = Pieza('oveja_cabeza', (.42, 0, .84), 'oveja'); h.organico([((.5, 0, .9), (.13, .1, .12), (0, 20, 0)), ((.6, 0, .84), (.12, .068, .07), (0, 25, 0))], lambda p, n: CA, .018, 500); [h.bola((.45+x, y, 1.01), .075, 'pelo', LA, 8) for x, y in ((0, 0), (-.05, .06), (-.05, -.06), (.05, .03), (.04, -.04))]
    for s in (-1, 1): h.bola((.56, s*.075, .925), .021, 'ojo', '#f2c23a', 8); h.bola((.575, s*.082, .925), .012, 'ojo', '#120c0a', 6); h.bola((.44, s*.17, .93), (.035, .085, .03), 'pelo', CA, 8, (s*-22, 0, 0))
    for n, x, s in (('DI', .24, 1), ('DD', .24, -1), ('TI', -.26, 1), ('TD', -.26, -1)): p = Pieza('oveja_'+n, (x, s*.13, .5), 'oveja'); p.cil((x, s*.13, .52), (x, s*.13, .03), .042, .032, 8, 'pelo', CA); p.cil((x, s*.13, .06), (x+.01, s*.13, 0), .04, .046, 8, 'mate', '#17120e')
    q = Pieza('oveja_cola', (-.5, 0, .72), 'oveja'); q.bola((-.54, 0, .66), (.05, .045, .09), 'pelo', LA, 8); terminar(OUT+'/fr_oveja.glb', .4, 12, .6, 180)
if CUAL != 'gente': limpiar(); dict(casas=casas, estacion=estacion, iglesia=iglesia, molino=molino, arboles=arboles, cosas=cosas, vagon=vagon, oveja=oveja)[CUAL]()
