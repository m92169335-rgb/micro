import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
OUT, CUAL = sys.argv[1], sys.argv[2]
NIE = '#f1f6fb'; TEJ = '#4c4038'
def ventana(c, x, y, z, w, h, n, marco='#e9e0cf', post=None, flores=False):
    """n: 0 frente -y, 1 atrás +y, 2 lado +x, 3 lado -x"""
    ex, ez = ((1, 0), (1, 0), (0, 1), (0, 1))[n], None; s = (-1, 1, 1, -1)[n]
    def P(u, d, v): return (x+u, y+s*d, z+v) if n < 2 else (x+s*d, y+u, z+v)
    def T(u, d, v): return (u, d, v) if n < 2 else (d, u, v)
    c.caja(P(0, .02, 0), T(w, .03, h), 'ventana', '#ffc873', 0, var=0)
    for u in (-w/2, w/2): c.caja(P(u, .05, 0), T(.09, .1, h+.16), 'mate', marco, .01)
    for v in (-h/2, h/2): c.caja(P(0, .05, v), T(w+.16, .1, .09), 'mate', marco, .01)
    c.caja(P(0, .045, 0), T(.045, .05, h), 'mate', marco, 0); c.caja(P(0, .045, h*.1), T(w, .05, .045), 'mate', marco, 0)
    c.caja(P(0, .13, -h/2+.05), T(w+.1, .2, .07), 'nieve', NIE, .02)
    if post:
        for u in (-1, 1):
            c.caja(P(u*(w/2+w*.27), .05, 0), T(w*.46, .05, h+.1), 'mate', post, .01)
            for v in (-.25, .25): c.caja(P(u*(w/2+w*.27), .08, v*h), T(w*.34, .02, h*.36), 'mate', post, .008, var=.12)
    if flores:
        c.caja(P(0, .24, -h/2-.14), T(w+.3, .24, .2), 'madera', '#6b4426')
        for i in range(9): c.bola(P((i/8-.5)*(w+.15), .24+R.uniform(-.05, .05), -h/2+.02), .09, 'mate', R.choice(['#c22f35', '#c22f35', '#e8efe9', '#3f6b43']), 6)
def techo(c, L, A, z0, alt, vol=.8, vl=.9, gr=.18, nieve=.36, col=TEJ):
    """A dos aguas, cumbrera a lo largo de x."""
    a = A/2+vol; k = alt/(A/2); zb = z0-vol*k
    c.prisma([(-a, zb), (0, z0+alt), (a, zb), (a, zb+gr), (0, z0+alt+gr), (-a, zb+gr)], -L/2-vl, L/2+vl, 'x', 'teja', col)
    n = 12; ar = [(-a*1.03+2.06*a*i/n) for i in range(n+1)]; f = lambda y: z0+alt-abs(y)*k+gr
    top = [(y, (f(y) if abs(y) > a*.12 else f(a*.12)+.03)+nieve*(1-abs(y/(a*1.03))**9)+.02) for y in ar]
    c.prisma([(y, f(y)-.01) for y in ar]+top[::-1], -L/2-vl-.06, L/2+vl+.06, 'x', 'nieve', NIE, .09, 3)
    for s in (-1, 1):
        for y0, y1 in ((-a, 0), (a, 0)): 
            p = V((s*(L/2+vl), y0, zb-.02)); q = V((s*(L/2+vl), 0, z0+alt-.02)); m = (p+q)/2; c.caja(m, (.08, (q-p).length, .26), 'madera', '#5a3a22', .01, (math.degrees(math.atan2((q-p).z, (q-p).y)), 0, 0))
    for i in range(int(L*1.6)):   # carámbanos
        s = R.choice((-1, 1)); x = R.uniform(-L/2-vl, L/2+vl); h = R.uniform(.12, .5); c.torno((x, s*a, zb+.04), (0, 0, -1), [(.035, 0), (.02, h*.6), (0, h)], 5, 'hielo', '#d8ecf7')
def chalet(nombre, L, A, pisos, mad, post, balcon=True, ztej=TEJ):
    c = Pieza(nombre); HB = 1.5; HP = 2.6; H = HB+HP*pisos
    c.caja((0, 0, HB/2-.5), (L, A, HB+1), 'piedra', '#a59c90', .03)
    for i in range(int(pisos*HP/.26)):
        z = HB+.13+i*.26; d = .02*(i % 2); [c.caja((0, y*(A/2-.02+d), z), (L+.1, .2, .265), 'madera', mad, .03, var=.08) for y in (-1, 1)]; [c.caja((x*(L/2-.02+d), 0, z), (.2, A+.1, .265), 'madera', mad, .03, var=.08) for x in (-1, 1)]
    for x in (-1, 1):
        for y in (-1, 1): c.caja((x*(L/2+.02), y*(A/2+.02), HB+pisos*HP/2), (.32, .32, pisos*HP), 'madera', '#5a3a22', .03)
    alt = A*.36; [c.prisma([(-A/2, H), (A/2, H), (0, H+alt)], x-.1, x+.1, 'x', 'madera', mad) for x in (-L/2, L/2)]
    c.caja((0, 0, H-.3), (L-.3, A-.3, .5), 'mate', '#2a2018', 0); techo(c, L, A, H, alt, .9, 1.2, col=ztej)
    for s, n in ((1, 2), (-1, 3)):
        for p in range(pisos):
            for y in ((-A*.27, A*.27) if A < 8 else (-A*.32, 0, A*.32)):
                if s == 1 and p == 0 and abs(y) < A*.28 and y < 0 and A < 8: continue
                ventana(c, s*(L/2+.1), y, HB+HP*p+1.35, .95, 1.15, n, post=post, flores=(p == 0 or not balcon) and s == 1)
        ventana(c, s*(L/2+.1), 0, H+alt*.42, .8, .9, n, post=post)
    for s, n in ((-1, 0), (1, 1)):
        for p in range(pisos):
            for i in range(max(2, int(L/3))): k = max(2, int(L/3)); ventana(c, -L/2+(i+.5)*L/k, s*(A/2+.1), HB+HP*p+1.35, .95, 1.15, n, post=post)
        for i in range(2): ventana(c, -L/4+i*L/2, s*(A/2-.02), .85, .7, .5, n)
    y0 = -A*.27 if A < 8 else -A*.16; c.caja((L/2+.12, y0, HB+1.05), (.12, 1.05, 2.1), 'madera', '#4b2c17', .02); c.caja((L/2+.2, y0, HB+1.05), (.03, .8, 1.7), 'madera', '#6f4423', .02); c.bola((L/2+.25, y0+.35, HB+1), .05, 'metal', '#d9a63c', 8); c.torno((L/2+.2, y0, HB+1.75), (1, 0, 0), [(.12, 0), (.2, .03), (.2, .08), (.12, .1)], 14, 'mate', '#2f5b38')
    for i in range(5): c.caja((L/2+.5+i*.3, y0, HB-.15-i*.3-.35), (.34, 1.6, .9), 'piedra', '#b0a89c', .02); c.caja((L/2+.5+i*.3, y0, HB+.12-i*.3), (.33, 1.5, .06), 'nieve', NIE, .02)
    if balcon and pisos > 1:
        z = HB+HP; c.caja((L/2+.75, 0, z), (1.3, A+.4, .14), 'madera', '#5a3a22', .02); c.caja((L/2+1.35, 0, z+1.0), (.12, A+.4, .1), 'madera', '#5a3a22'); c.caja((L/2+1.35, 0, z+1.08), (.16, A+.4, .08), 'nieve', NIE, .03)
        k = int((A+.4)/.26)
        for i in range(k): c.prisma([(-.09, .08), (.09, .08), (.05, .3), (.1, .5), (.05, .72), (.09, .95), (-.09, .95), (-.05, .72), (-.1, .5), (-.05, .3)], 0, .04, 'x', 'madera', mad) if False else c.caja((L/2+1.35, -A/2-.1+i*.26, z+.52), (.04, .18, .86), 'madera', mad, .03)
        for y in (-A/2, 0, A/2): c.tubo([(L/2+.1, y, z-1.0), (L/2+1.2, y, z-.1)], .07, 6, 'madera', '#5a3a22')
        for i in range(12): c.bola((L/2+1.5, -A/2+A*i/11, z+.72+R.uniform(-.04, .04)), .13, 'mate', R.choice(['#c22f35', '#c22f35', '#ddd', '#3f6b43']).replace('#ddd', '#e5e8ea'), 6)
    c.caja((-L*.22, A*.18, H+alt*.95), (.85, .85, 1.9), 'piedra', '#8f867b', .03); c.caja((-L*.22, A*.18, H+alt*.95+1.0), (1.05, 1.05, .14), 'piedra', '#77706a'); c.caja((-L*.22, A*.18, H+alt*.95+1.15), (1.0, 1.0, .2), 'nieve', NIE, .08, seg=2)
    for i in range(7):       # leña
        for j in range(4): c.cil((-L*.4+i*.28, -A/2-.05, .15+j*.25), (-L*.4+i*.28, -A/2-.6, .15+j*.25), .125, seg=8, mat='madera', col=R.choice(['#a77a4d', '#8d6238', '#b98d5f']))
    c.caja((-L*.4+.85, -A/2-.33, 1.15), (2.1, .7, .18), 'nieve', NIE, .07, seg=2)
def casas():
    chalet('chaletA', 9, 7.4, 2, '#8a5a34', '#2f5b38'); chalet('chaletB', 11, 9, 2, '#6d4428', '#9c2a24'); chalet('chaletC', 7.5, 6.4, 1, '#a06c3e', '#23507a', False); terminar(OUT+'/casas.glb', 1.6, 12)
def estacion():
    c = Pieza('estacion'); L, A = 17, 8; OC = '#e3c48d'
    c.caja((0, 0, .1), (L+.3, A+.3, 1.2), 'piedra', '#a59c90', .03); c.caja((0, 0, 3.6), (L, A, 6.0), 'yeso', OC, .02); c.caja((0, 0, 3.75), (L+.16, A+.16, .18), 'mate', '#f2e8d4', .02)
    for x in (-1, 1):
        for y in (-1, 1):
            for i in range(15): c.caja((x*(L/2-.12-.06*(i % 2)), y*(A/2-.12-.06*(1-i % 2)), .9+i*.4), (.62-.12*(i % 2), .62-.12*(1-i % 2), .36), 'piedra', '#b8aea0', .03, var=.1)
        c.prisma([(-A/2, 6.6), (A/2, 6.6), (0, 9.4)], x*(L/2-.1)-.1, x*(L/2-.1)+.1, 'x', 'madera', '#7a4e2c')
    techo(c, L, A, 6.6, 2.8, 1.0, 1.0)
    for s, n in ((-1, 0), (1, 1)):
        for i in range(5):
            x = -6.6+i*3.3
            if n == 0 and i in (1, 3): c.caja((x, s*(A/2+.03), 1.95), (1.35, .1, 2.5), 'madera', '#2f5b48', .02); c.caja((x, s*(A/2+.09), 2.45), (.95, .04, 1.0), 'ventana', '#ffc873', 0); c.caja((x, s*(A/2+.11), 2.45), (.05, .04, 1.0), 'mate', '#2f5b48', 0); c.caja((x, s*(A/2+.09), 1.25), (.95, .04, .7), 'madera', '#26493b', .02)
            else: ventana(c, x, s*A/2, 2.2, 1.15, 1.5, n, '#f2e8d4')
            ventana(c, x, s*A/2, 5.2, 1.0, 1.35, n, '#f2e8d4', '#2f5b48', n == 0)
    for x, n in ((L/2, 2), (-L/2, 3)): [ventana(c, x, y, z, 1.0, 1.35, n, '#f2e8d4', '#2f5b48') for y in (-2, 2) for z in (2.2, 5.2)]
    # marquesina
    for i in range(7): x = -8.4+i*2.8; c.cil((x, -A/2-3.0, .6), (x, -A/2-3.0, 3.6), .09, seg=10, mat='mate', col='#26493b'); c.torno((x, -A/2-3.0, .6), (0, 0, 1), [(.2, 0), (.2, .2), (.12, .4)], 10, 'mate', '#26493b'); [c.tubo([(x, -A/2-3.0, 2.9), (x+d*.7, -A/2-3.0, 3.55)], .05, 6, 'mate', '#26493b') for d in (-1, 1)]; c.tubo([(x, -A/2, 2.9), (x, -A/2-1.0, 3.7)], .05, 6, 'mate', '#26493b')
    q = [(-A/2+.05, 4.1), (-A/2-3.6, 3.6)]; c.prisma([q[0], q[1], (q[1][0], q[1][1]+.12), (q[0][0], q[0][1]+.12)], -9.2, 9.2, 'x', 'madera', '#6b4526'); c.prisma([(q[0][0], q[0][1]+.13), (q[1][0]-.05, q[1][1]+.13), (q[1][0]-.05, q[1][1]+.38), (q[0][0], q[0][1]+.45)], -9.25, 9.25, 'x', 'nieve', NIE, .1, 3)
    for i in range(61): c.prisma([(-9.15+i*.3, 3.62), (-8.87+i*.3, 3.62), (-8.87+i*.3, 3.45), (-9.01+i*.3, 3.3), (-9.15+i*.3, 3.45)], -A/2-3.62, -A/2-3.57, 'y', 'mate', '#e9d7a6')
    # reloj y farolas
    c.torno((0, -A/2-3.3, 3.0), (0, 0, 1), [(.03, 0), (.03, .6)], 8, 'mate', '#26493b'); 
    for s in (-1, 1): c.torno((s*.12, -A/2-3.3, 2.75), (s, 0, 0), [(.36, -.12), (.4, 0), (.4, .06), (.34, .08)], 24, 'mate', '#26493b'); c.torno((s*.17, -A/2-3.3, 2.75), (s, 0, 0), [(.34, 0), (0, .01)], 24, 'mate', '#f8f3e4'); c.caja((s*.19, -A/2-3.3, 2.86), (.01, .035, .24), 'mate', '#111111', 0); c.caja((s*.19, -A/2-3.23, 2.75), (.01, .16, .03), 'mate', '#111111', 0)
    for x in (-5.6, 0.01, 5.6): c.torno((x, -A/2-1.6, 3.75), (0, 0, -1), [(.02, 0), (.02, .4), (.2, .5), (.24, .55)], 14, 'mate', '#26493b'); c.bola((x, -A/2-1.6, 3.18), .11, 'foco', '#ffe2a8', 10)
    c.caja((L*.3, 1, 9.3), (.9, .9, 2.2), 'piedra', '#8f867b', .03); c.caja((L*.3, 1, 10.5), (1.1, 1.1, .25), 'nieve', NIE, .08, seg=2)
    terminar(OUT+'/estacion.glb', 1.8, 12)
def iglesia():
    c = Pieza('iglesia'); YE = '#efe9dc'
    c.caja((0, 0, 2.4), (15, 7.5, 6), 'yeso', YE, .03); [c.prisma([(-3.75, 5.4), (3.75, 5.4), (0, 10)], x-.1, x+.1, 'x', 'yeso', YE) for x in (-7.4, 7.4)]; techo(c, 15, 7.5, 5.4, 4.6, .5, .5)
    c.caja((9.2, 0, 6), (4.2, 4.2, 13), 'yeso', YE, .04)
    for z in (4, 8.4, 12.4): c.caja((9.2, 0, z), (4.4, 4.4, .22), 'piedra', '#b8aea0')
    c.torno((9.2, 0, 12.5), (0, 0, 1), [(3.3, 0), (3.2, .15), (2.0, 1.8), (.9, 6.5), (.0, 12.5)], 8, 'teja', '#3f4a4d', fn=lambda p, n: '#eef4fa' if (n.y < .2 and math.sin(p.z*3+p.x*2) > -.1) else '#4a4542')
    c.cil((9.2, 0, 24.8), (9.2, 0, 26.4), .05, mat='metal', col='#d9a63c'); c.caja((9.2, 0, 25.9), (.08, .7, .09), 'metal', '#d9a63c'); c.bola((9.2, 0, 24.9), .2, 'metal', '#d9a63c')
    for n, (x, y) in enumerate(((9.2, -2.1), (9.2, 2.1), (11.3, 0), (7.1, 0))):
        ventana(c, x, y, 10.6, 1.1, 1.9, n, '#b8aea0')
        s = V((x-9.2, y, 0)).normalized(); c.torno((x, y, 7.1), s, [(.95, 0), (1.0, .06), (.9, .1), (0, .1)], 24, 'mate', '#22354a'); c.caja(V((x, y, 7.4))+s*.12, (.09 if s.y else .02, .02 if s.y else .09, .6), 'metal', '#d9a63c', 0); c.caja(V((x, y, 7.1))+s*.12+V((-s.y, s.x, 0))*.2, (.45 if s.y else .02, .02 if s.y else .45, .08), 'metal', '#d9a63c', 0)
    for s, n in ((-1, 0), (1, 1)): [ventana(c, x, s*3.75, 3, .9, 2.4, n, '#b8aea0') for x in (-5, -1.7, 1.7, 5)]
    c.caja((11.35, 0, 1.4), (.14, 1.6, 2.8), 'madera', '#4b2c17', .03); c.caja((11.8, 0, -.1), (1.2, 2.4, .5), 'piedra', '#b8aea0'); terminar(OUT+'/iglesia.glb', 1.8, 12)
def refugio():
    c = Pieza('refugio'); L, A = 12, 8
    c.caja((0, 0, 2.2), (L, A, 5.6), 'piedra', '#a89f94', .05); r = random.Random(5)
    for i in range(170):
        n = r.randrange(4); u = r.uniform(-.48, .48); z = r.uniform(.2, 4.8); w, h = r.uniform(.4, .9), r.uniform(.25, .45); p = [(u*L, -A/2, z), (u*L, A/2, z), (L/2, u*A, z), (-L/2, u*A, z)][n]; c.caja(p, (w, .14, h) if n < 2 else (.14, w, h), 'piedra', r.choice(['#b9b0a4', '#978e84', '#a59c90', '#8b847c']), .05, var=.1)
    [c.prisma([(-4, 5), (4, 5), (0, 8)], x-.1, x+.1, 'x', 'madera', '#6d4428') for x in (-5.9, 5.9)]; techo(c, L, A, 5, 3, .8, 1.0, nieve=.55)
    for s, n in ((-1, 0), (1, 1)): [ventana(c, x, s*(A/2+.05), z, .9, 1.05, n, post='#a3231d') for x in (-3.8, 0, 3.8) for z in (1.7, 3.9) if not (n == 0 and x == 0 and z < 2)]
    for x, n in ((L/2, 2), (-L/2, 3)): [ventana(c, x+(.05 if n == 2 else -.05), y, z, .9, 1.05, n, post='#a3231d') for y in (-2, 2) for z in (1.7, 3.9)]; ventana(c, x, 0, 6.2, .8, .9, n, post='#a3231d')
    c.caja((0, -A/2-.08, 1.1), (1.2, .14, 2.3), 'madera', '#4b2c17', .02); c.caja((0, -A/2-.16, 1.1), (.95, .05, 2.0), 'madera', '#6f4423', .02); c.prisma([(-1.1, 2.6), (0, 3.2), (1.1, 2.6), (1.1, 2.72), (0, 3.34), (-1.1, 2.72)], -A/2-1.3, -A/2, 'y', 'madera', '#5a3a22'); c.prisma([(-1.15, 2.74), (0, 3.36), (1.15, 2.74), (1.1, 2.98), (0, 3.6), (-1.1, 2.98)], -A/2-1.35, -A/2, 'y', 'nieve', NIE, .06, 2)
    c.torno((.9, -A/2-.35, 2.0), (0, 0, 1), [(.1, 0), (.13, .04), (.13, .32), (.06, .42), (0, .46)], 6, 'foco', '#ffdf9a'); c.caja((.9, -A/2-.2, 2.5), (.04, .4, .04), 'mate', NIE.replace('f1f6fb', '222222'))
    c.cil((4.4, -A/2-2.4, 0), (4.4, -A/2-2.4, 7), .06, seg=10, mat='madera', col='#d8cdb8'); c.caja((-3, 1, 8), (.9, .9, 2), 'piedra', '#8f867b', .04); c.caja((-3, 1, 9.1), (1.1, 1.1, .25), 'nieve', NIE, .08, seg=2)
    b = Pieza('bandera', (4.45, -A/2-2.4, 6.2), 'refugio'); 
    b.caja((5.15, -A/2-2.4, 6.2), (1.4, .03, 1.4), 'mate', '#c8232c', 0); b.caja((5.15, -A/2-2.4, 6.2), (.85, .05, .26), 'mate', '#ffffff', 0); b.caja((5.15, -A/2-2.4, 6.2), (.26, .05, .85), 'mate', '#ffffff', 0); terminar(OUT+'/refugio.glb', 1.8, 12)
def pino(nombre, alto, n, tiers, seed, lejos=False):
    c = Pieza(nombre); r = random.Random(seed); c.cil((0, 0, -.6), (0, 0, alto*.95), alto*.022, alto*.004, 5 if lejos else 7, 'corteza', '#4a3626'); base = alto*.09; rad0 = alto*.21
    for t in range(tiers):
        f = t/(tiers-1); z = base+(alto*.8-base)*f**.92; rad = rad0*(1-f)**.85+alto*.028; h = alto*.27*(1-f*.45); bm = bmesh.new(); top = bm.verts.new((0, 0, z+h)); g = r.uniform(0, 6.28); an = []
        for i in range(n*2):
            a = g+math.pi*i/n; pico = i % 2 == 0; q = rad*(r.uniform(.88, 1.14) if pico else r.uniform(.52, .66)); an.append(bm.verts.new((q*math.cos(a), q*math.sin(a), z-(.16*rad if pico else -.06*rad)+r.uniform(-.04, .04)*rad)))
        cen = bm.verts.new((0, 0, z+h*.22))
        for i in range(n*2): j = (i+1) % (2*n); bm.faces.new([top, an[i], an[j]]).smooth = True; bm.faces.new([cen, an[j], an[i]]).smooth = True
        def col(p, no, z=z, h=h, rad=rad):
            q = math.hypot(p.x, p.y)/rad
            if no.z < 0: return '#0e1c17' if q > .3 else '#070d0b'
            w = math.sin(p.x*3.1+t*1.7+seed)+math.sin(p.y*2.7+t*2.3)
            return '#e4edf5' if q > .8 and w > -.35 else ('#7f9a92' if q > .45 and w > .3 else ('#c9d8e2' if q < .1 and w > .9 else '#1f3d30'))
        c._mete(bm, 'pino', '#ffffff', .1, col)
    return c
def pinos():
    pino('pinoA', 11, 10, 12, 1); pino('pinoB', 14, 10, 14, 2); pino('pinoC', 6.5, 9, 9, 3); pino('pinoL', 11, 3, 4, 4, True); terminar(OUT+'/pinos.glb', 0, angulo=180)
def cosas():
    c = Pieza('farola'); c.torno((0, 0, 0), (0, 0, 1), [(.2, 0), (.2, .12), (.1, .3), (.06, .6), (.045, 3.2), (.07, 3.25)], 10, 'mate', '#1f2a27'); c.torno((0, 0, 3.25), (0, 0, 1), [(.12, 0), (.2, .42), (.0, .42)], 6, 'foco', '#ffe2a8'); c.torno((0, 0, 3.66), (0, 0, 1), [(.26, 0), (.2, .1), (.05, .26), (0, .3)], 6, 'mate', '#1f2a27'); c.torno((0, 0, 3.72), (0, 0, 1), [(.25, .0), (.17, .14), (0, .2)], 10, 'nieve', NIE)
    c = Pieza('banca'); [c.caja((0, y, .46), (1.8, .12, .05), 'madera', '#7a5030') for y in (-.18, 0, .18)]; [c.caja((0, .28, z), (1.8, .05, .12), 'madera', '#7a5030') for z in (.68, .86)]; [c.caja((x, .05, .3), (.07, .5, .6), 'mate', '#1f2a27') for x in (-.75, .75)]; c.caja((.35, -.02, .52), (.95, .4, .1), 'nieve', NIE, .05, seg=2)
    c = Pieza('letrero'); [c.cil((x, 0, 0), (x, 0, 2.5), .06, seg=8, mat='mate', col='#1f2a27') for x in (-1.5, 1.5)]; c.caja((0, 0, 2.1), (3.5, .1, .8), 'laca', '#23507a', .02); c.caja((0, 0, 2.55), (3.5, .24, .14), 'nieve', NIE, .06, seg=2)
    c = Pieza('valla'); [c.cil((x, 0, -.4), (x, 0, 1.1), .07, seg=7, mat='madera', col='#6b4a30') for x in (-1.5, 1.5)]; [c.cil((-1.6, 0, z), (1.6, 0, z+.03), .05, seg=6, mat='madera', col='#7d5838') for z in (.45, .85)]; [c.bola((x, 0, 1.12), (.12, .12, .07), 'nieve', NIE, 8) for x in (-1.5, 1.5)]; c.caja((0, 0, .92), (3, .09, .07), 'nieve', NIE, .03)
    c = Pieza('disco')   # señal de velocidad
    c.cil((0, 0, 0), (0, 0, 2.6), .05, seg=8, mat='mate', col='#e8e4da'); c.torno((0, 0, 2.7), (-1, 0, 0), [(0, -.04), (.55, -.03), (.55, .03), (.44, .035)], 28, 'mate', '#c8232c'); c.torno((0, 0, 2.7), (-1, 0, 0), [(.45, .036), (0, .037)], 28, 'mate', '#f8f5ec')
    c = Pieza('caja'); c.caja((0, 0, .35), (.8, .6, .7), 'madera', '#9a7146', .02); [c.caja((0, 0, z), (.84, .64, .09), 'madera', '#75502d') for z in (.08, .62)]; c.caja((0, 0, .72), (.78, .58, .08), 'nieve', NIE, .03)
    c = Pieza('muneco'); c.bola((0, 0, .45), (.55, .55, .5), 'nieve', NIE, 18); c.bola((0, 0, 1.15), .38, 'nieve', NIE, 18); c.bola((0, 0, 1.68), .26, 'nieve', NIE, 18); c.torno((.22, 0, 1.68), (1, 0, -.1), [(.05, 0), (0, .3)], 8, 'mate', '#e07a26'); [c.bola((.22, y, 1.77), .035, 'mate', '#111111', 8) for y in (-.09, .09)]; [c.bola((.38, 0, z), .035, 'mate', '#111111', 8) for z in (1.05, 1.2)]; c.torno((0, 0, 1.48), (0, 0, 1), [(.24, 0), (.29, .05), (.24, .1)], 16, 'mate', '#a3231d'); c.torno((0, 0, 1.86), (0, 0, 1), [(.34, 0), (.34, .04), (.2, .05), (.2, .36), (0, .37)], 16, 'mate', '#222222'); [c.tubo([(0, s*.33, 1.25), (.05, s*.8, 1.5), (.1, s*.95, 1.7)], .022, 5, 'madera', '#4a3323') for s in (-1, 1)]
    c = Pieza('trineo'); [c.tubo([(-.6, y, .05), (.5, y, .05), (.72, y, .18), (.74, y, .34)], .025, 6, 'metal', '#9aa1a8') for y in (-.22, .22)]; [c.caja((0, y, .3), (1.25, .11, .03), 'madera', '#a3231d') for y in (-.2, -.07, .07, .2)]; [c.cil((x, y, .05), (x, y, .3), .02, seg=5, mat='madera', col='#7d5838') for x in (-.4, .3) for y in (-.22, .22)]
    c = Pieza('acordeon'); [c.caja((x, 0, .2), (.12, .2, .4), 'laca', '#a3231d', .03, seg=2) for x in (-.2, .2)]; [c.caja((-.12+i*.048, 0, .2), (.03, .19-.03*(i % 2), .37-.03*(i % 2)), 'mate', '#f0e6d2' if i % 2 else '#26221f', .004) for i in range(6)]; [c.caja((.27, -.02+.0*i, .04+i*.04), (.03, .1, .032), 'mate', '#ffffff', .004) for i in range(9)]
    c = Pieza('postal'); c.caja((0, 0, .5), (.5, .02, .34), 'mate', '#fbf3df', .01); c.caja((0, -.013, .5), (.44, .006, .28), 'mate', '#4a86b5', 0); c.prisma([(-.2, .37), (.02, .58), (.2, .37)], -.02, -.017, 'y', 'mate', '#f3f7fb'); c.caja((.17, .013, .6), (.08, .006, .09), 'mate', '#c8232c', 0)
    c = Pieza('cofre'); c.caja((0, 0, .18), (.7, .45, .34), 'madera', '#6b4526', .02); c.prisma([(-.225, .35), (-.2, .46), (-.1, .53), (.1, .53), (.2, .46), (.225, .35)], -.35, .35, 'x', 'madera', '#7a5030'); [c.caja((x, 0, .27), (.05, .47, .56), 'metal', '#d9a63c') for x in (-.24, .24)]; c.caja((0, -.24, .34), (.12, .03, .14), 'metal', '#d9a63c')
    c = Pieza('monton'); c.bola((0, 0, 0), (1.0, .85, .5), 'nieve', NIE, 20); c.bola((.5, .3, 0), (.6, .55, .32), 'nieve', NIE, 14); c.bola((-.55, -.2, 0), (.55, .5, .3), 'nieve', NIE, 14)
    c = Pieza('roca'); r = random.Random(9); bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=2, radius=1)
    for v in bm.verts: v.co *= r.uniform(.78, 1.12); v.co.z *= .75
    c._mete(bm, 'roca', '#8d8983', 0, lambda p, n: '#eef4fa' if n.z > .55 else '#8d8983')
    c = Pieza('aguada'); [c.tubo([(x, y, -.3), (x*.85, y*.85, 5)], .14, 8, 'madera', '#5a3a22') for x in (-1.3, 1.3) for y in (-1.3, 1.3)]; [c.tubo([(-1.2, y, 1.2), (1.1, y, 4.2)], .07, 6, 'madera', '#5a3a22') for y in (-1.2, 1.2)]
    for i in range(22): a = 2*math.pi*i/22; c.caja((1.75*math.cos(a), 1.75*math.sin(a), 6.3), (.08, .5, 2.6), 'madera', '#84583a', .01, (0, 0, math.degrees(a)), var=.12)
    c.torno((0, 0, 5), (0, 0, 1), [(0, 0), (1.72, 0), (1.72, 2.6)], 22, 'madera', '#5a3a22'); [c.torno((0, 0, z), (0, 0, 1), [(1.8, 0), (1.83, .02), (1.83, .1), (1.8, .12)], 28, 'metal', '#555555') for z in (5.3, 6.4, 7.2)]; c.torno((0, 0, 7.6), (0, 0, 1), [(2.1, 0), (1.9, .35), (.2, 1.3), (0, 1.35)], 22, 'nieve', NIE); c.tubo([(0, -1.6, 5.2), (0, -2.6, 5.2), (0, -3.0, 4.6)], .11, 10, 'metal', '#3a3d40')
    terminar(OUT+'/cosas.glb', 1, 14)
limpiar(); dict(casas=casas, estacion=estacion, iglesia=iglesia, refugio=refugio, pinos=pinos, cosas=cosas)[CUAL]()
