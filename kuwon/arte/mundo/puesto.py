"""Caldo Largo: un puesto de sopa sobre el canal de la avenida. El techo es la concha de un Kirk viejo; el vapor se junta y vuelve a la olla.
Mira hacia -y, como las casas. Prueba rapida:  python3 puesto.py foto.png [camara] [muestras]"""
from interiores import *
from kit import tronco, hojas
MAD = ('8a5a34', '7a4c2a', '96683e', '6c4326', 'a0734a'); BR = 'bronce'; OR1, OR2 = 'papel|ff9238|5', 'papel|ff5a34|4.4'

def lampara(x, y, z, r, mat=OR1, cuelga=.4, aros=9, gota=1.25, seg=20, borla=True):
    """Lampara de papel plisado en forma de gota."""
    n = aros*3; P = []
    for i in range(n+1):
        t = i/n; a = t*PI; rr = r*(math.sin(a)**.62)*(1-.16*t) if 0 < i < n else r*.34; P.append((max(rr, r*.34)*(1+(.035 if i % 3 == 1 else -.02 if i % 3 == 0 else .01)), -math.cos(a)*r*gota))
    lathe('pa', P, (x, y, z), None, mat, seg=seg)
    for s in (-1, 1): lathe('ta', [(0, s*r*gota-.02*s), (r*.40, s*r*gota-.03*s), (r*.42, s*r*gota+.05*s), (r*.2, s*r*gota+.09*s), (0, s*r*gota+.09*s)][::s], (x, y, z), None, 'laca|1c1410', seg=14)
    cyl('hi', .009, cuelga, (x, y, z+r*gota+cuelga/2+.05), None, 'goma_v', seg=5)
    if borla: lathe('bo', [(0, 0), (.012, 0), (.03, -.05), (.036, -.10), (.05, -.10-r*.7), (0, -.10-r*.7)], (x, y, z-r*gota-.06), None, 'tela|b8342a', seg=9)

def cuerda(a, b, cae=.18, r=.022, mat='tela|b89a68', n=7):
    a, b = Vector(a), Vector(b); tube('cu', [tuple(a.lerp(b, i/n)-Vector((0, 0, cae*4*(i/n)*(1-i/n)))) for i in range(n+1)], r, None, mat, sec=6)

def poste(x, y, h, q, r=.13):
    cyl('po', r, h+1.6, (x, y, h/2-.8), None, 'madera|6a4428', b=.035, seg=14); lathe('te', [(r*.98, h-.02), (r*.7, h+.03), (0, h+.045)], (x, y, 0), None, 'madera|9a7048', seg=14)
    for k in range(3): ring('so', r+.018, .026, (x, y, h-.26+k*.05), None, 'tela|b89a68', seg=16, sec=6, M=rot(q.uniform(-3, 3), q.uniform(-3, 3), 0))

def tazon(x, y, z, q, r=.17, c='porcelana|ece6d6', raya='laca|2f4f86', lleno=True):
    e = r/.17; lathe('tz', [(0, .012*e), (.06*e, .012*e), (.066*e, 0), (.078*e, 0), (.078*e, .025*e), (.115*e, .055*e), (.155*e, .105*e), (.178*e, .15*e), (.172*e, .153*e), (.148*e, .108*e), (.10*e, .06*e), (0, .045*e)], (x, y, z), None, c, seg=24)
    for h, w in ((.122, .1655), (.134, .1705)): ring('ry', w*e, .0035*e, (x, y, z+h*e), None, raya, seg=24, sec=5)
    if not lleno: return
    cyl('cl', .150*e, .01, (x, y, z+.112*e), None, 'laca|b06a22', seg=22, b=.001); g = q.uniform(0, 360)
    with en(x, y, g, z+.118*e):
        for k in range(5): tube('fi', [(-.10*e+k*.018, -.07*e, 0), (-.05*e+k*.02, -.01+k*.006, .012), (.0+k*.014, .04*e, .004), (.05*e, .07*e-k*.012, .010)], .0065*e, None, 'concha|e8c878', sec=5)
        for sx, sy in ((.055, -.045), (.085, .012)): lathe('hu', [(0, -.022), (.03, -.018), (.036, 0), (0, .001)], (sx*e, sy*e, .012), None, 'porcelana|f4efe4', seg=14); lathe('ye', [(.017, 0), (.012, .006), (0, .008)], (sx*e, sy*e, .012), None, 'laca|e08a1c', seg=10)
        for k in range(6): a = q.uniform(0, 6.28); box('ce', (.018, .007, .004), (-.05*e+C(a)*.03, .05*e+Sn(a)*.03, .012), None, 'tela|5f9a3a', .001, rot(q.uniform(-20, 20), 0, q.uniform(0, 180)), seg=1)
        box('al', (.07*e, .004, .09*e), (-.085*e, -.055*e, .035), None, 'laca|18261c', .001, rot(-24, 12, 30), seg=1)
        for k in (-1, 1): cyl('pa', .0045, .34*e, (.01+k*.012, .02, .042), None, 'madera|5a2a1c', 'x', seg=6, M=rot(0, -6, 24+k*3))

def banquito(x, y, g=0, h=.50):
    with en(x, y, g, 0):
        lathe('as', [(0, h-.02), (.17, h-.02), (.205, h+.01), (.215, h+.05), (.195, h+.085), (.12, h+.10), (0, h+.102)], (0, 0, 0), None, 'tela|b0382c', seg=26); ring('vi', .208, .009, (0, 0, h+.012), None, BR, seg=26, sec=6)
        for k in range(4): a = PI/4+k*PI/2; tube('pt', [(.13*C(a), .13*Sn(a), h-.02), (.155*C(a), .155*Sn(a), h*.5), (.20*C(a), .20*Sn(a), 0)], .021, None, 'madera|5a3820', sec=8)
        ring('ar', .172, .012, (0, 0, .17), None, 'acero_v', seg=24, sec=6)
    S('o', x, y, 0, h+.1, .2)

def barril(x, y, r=.42, h=.95, z=0):
    n = 16; V, F = [], []; Z_ = [0, .05, .25, .5, .75, .95, 1]
    for t in Z_:
        for k in range(n*2): a = 2*PI*k/(n*2); w = r*(.82+.18*math.sin(t*PI)**.8)*(.975 if k % 2 == 0 else 1); V.append((x+w*C(a), y+w*Sn(a), z+t*h))
    m = n*2; [F.append((i*m+k, i*m+(k+1) % m, (i+1)*m+(k+1) % m, (i+1)*m+k)) for i in range(len(Z_)-1) for k in range(m)]; malla('br', V, F, 'madera|7e5230', 30); cyl('tp', r*.8, .03, (x, y, z+h-.03), None, 'madera|6a4428', seg=24, b=.004)
    for t in (.12, .32, .68, .88): ring('ar', r*(.83+.18*math.sin(t*PI)**.8)+.004, .014, (x, y, z+t*h), None, 'acero_v', seg=28, sec=5)
    S('o', x, y, z, z+h, r)

def concha_techo(q):
    """Una sola concha viva, acanalada, que nace atras y se abre hacia la calle."""
    NU, NV = 96, 26; V = []
    def P(u, v, d=0.):
        an = 1.55+2.85*math.sin(min(v*1.12, 1)*PI/2); x = u*an; y = 3.35-5.9*v+.55*u*u*v; ri = math.cos(u*13*PI)
        z = 2.25+1.62*math.sin(min(v*1.35, 1)*PI/2)-.62*max(0, v-.62)**1.4*2.2-.85*u*u*(.35+.65*v)+.075*ri*(.25+.75*v)+.10*max(0, v-.86)*7*(.5+.5*ri); return (x, y-.10*(v > .97)*ri, z-d)
    for d in (0, .07): V += [P(-1+2*i/NU, j/NV, d) for j in range(NV+1) for i in range(NU+1)]
    w = NU+1; T0 = w*(NV+1); F = []
    for j in range(NV):
        for i in range(NU): a = j*w+i; F += [(a, a+w, a+w+1, a+1), (T0+a, T0+a+1, T0+a+w+1, T0+a+w)]
    F += [(NV*w+i, T0+NV*w+i, T0+NV*w+i+1, NV*w+i+1) for i in range(NU)]+[(j*w, T0+j*w, T0+(j+1)*w, (j+1)*w) for j in range(NV)]+[(j*w+NU, (j+1)*w+NU, T0+(j+1)*w+NU, T0+j*w+NU) for j in range(NV)]
    malla('techo', V, F, 'concha|d98f72', 60); [tube('ne', [P(u, v, .10) for v in np.linspace(.02, .97, 9)], .042, None, 'corteza|6a4a34', sec=7) for u in np.arange(-12, 13, 4)/13]; tube('bo', [P(u, .995, .03) for u in np.linspace(-1, 1, 53)], .035, None, BR, sec=7)
    for k in range(26): u, v = q.uniform(-.9, .9), q.uniform(.25, .9); x, y, z = P(u, v); lathe('pe', [(q.uniform(.03, .10), -.02), (.05, .035), (0, .05)], (x, y, z), None, 'concha|f0d0b4', seg=9)
    return P

def caldo(Z):
    q = random.Random(28976)
    with local(Z, 'caldo', 'Caldo Largo', 'ffa45c', 1.0):
        # ---- muelle de tablas gastadas
        W, Y0, Y1 = 6.6, -6.2, 6.2; S('c', 0, (Y0+Y1)/2, -5, .10, W*2, Y1-Y0); x = -W
        while x < W-.1:
            an = q.uniform(.34, .47); an = min(an, W-x); a, b = Y0+q.uniform(-.10, .10), Y1+q.uniform(-.12, .12); h = q.uniform(-.008, .012); co = 'madera|'+q.choice(MAD); m = q.uniform(-1.5, 1.5)
            for u, v in ((a, m-.012), (m+.012, b)):
                box('ta', (an-.022, v-u, .075), (x+an/2, (u+v)/2, .062+h), None, co, .014, rot(q.uniform(-.12, .12), q.uniform(-.5, .5), 0), seg=2)
                for yy in (u+.10, v-.10): [lathe('cl', [(.013, 0), (.010, .006), (0, .007)], (x+an*s, yy, .099+h), None, 'acero_v', seg=6) for s in (.25, .75)]
            x += an
        for y in np.linspace(Y0+.5, Y1-.5, 5): box('vg', (W*2-.1, .22, .26), (0, y, -.11), None, 'madera|4e321e', .02, seg=1)
        for sx in (-1, 1): box('vg', (.14, Y1-Y0-.1, .30), (sx*(W-.02), (Y0+Y1)/2, -.10), None, 'madera|4e321e', .02, seg=1)
        for y in (-3.6, 0, 3.2, 5.8): [cyl('pi', .17, 5.2, (s*(W-.35), y, -2.65), None, 'corteza', seg=10) for s in (-1, 1)]
        PO = [(-W+.12, y) for y in (-6.0, -3.0, -.1, 3.1, 6.0)]+[(-3.2, 6.05), (0, 6.05), (3.2, 6.05)]+[(W-.12, y) for y in (6.0, 3.1, -.1, -3.0, -6.0)]
        for x, y in PO: poste(x, y, .95+q.uniform(-.03, .05), q)
        for (a, b), (c, d) in zip(PO, PO[1:]): cuerda((a, b, .80), (c, d, .80), .16); cuerda((a, b, .46), (c, d, .46), .12, .017); L = math.hypot(c-a, d-b); S('c', (a+c)/2, (b+d)/2, -1, .95, L if abs(d-b) < .5 else .2, .2 if abs(d-b) < .5 else L)
        # ---- techo vivo y sus cuatro raices
        concha_techo(q)
        for sx in (-1, 1):
            tronco(q, [(sx*3.35, -1.55, -.1), (sx*3.42, -1.62, .9), (sx*3.22, -1.75, 1.9), (sx*3.30, -1.9, 2.75)], .15, .09, 'corteza|7a5638', 10); tronco(q, [(sx*2.7, 3.15, -.1), (sx*2.9, 3.1, 1.0), (sx*2.6, 3.0, 2.0), (sx*1.7, 2.9, 2.7)], .20, .12, 'corteza|7a5638', 10); S('o', sx*3.35, -1.6, 0, 3, .17); S('o', sx*2.8, 3.1, 0, 3, .2)
            for k in range(4): a = k*1.6+sx; tronco(q, [(sx*3.35, -1.55, .32), (sx*3.35+C(a)*.22, -1.55+Sn(a)*.22, .10), (sx*3.35+C(a)*.46, -1.55+Sn(a)*.46, .07)], .06, .02, 'corteza|7a5638', 6)
        # ---- barra curva de duelas
        cu = lambda x: -.10-.62*(1-(x/3.0)**2); n = 22
        for i in range(n): x = -3+6*(i+.5)/n; dy = (cu(x+.01)-cu(x-.01))/.02; box('du', (.262, .05, .90), (x, cu(x)+.12, .55), None, 'madera|'+q.choice(MAD), .012, rot(0, 0, math.degrees(math.atan(dy))), seg=2)
        N = 48; sec = [(-.16, 1.01), (-.185, 1.035), (-.185, 1.075), (-.15, 1.095), (.36, 1.095), (.39, 1.07), (.39, 1.01)]; V = [(-3.12+6.24*i/N, cu((-3.12+6.24*i/N)*.96)+a, z) for i in range(N+1) for a, z in sec]; m = len(sec); malla('ba', V, [(i*m+k, i*m+(k+1) % m, (i+1)*m+(k+1) % m, (i+1)*m+k) for i in range(N) for k in range(m)]+[tuple(range(m-1, -1, -1)), tuple(N*m+k for k in range(m))], 'madera|a87444', 35)
        for zz, r in ((.99, .016), (.14, .016)): tube('ri', [(x, cu(x)+.085, zz) for x in np.linspace(-3, 3, 21)], r, None, BR, sec=6)
        tube('pie', [(x, cu(x)-.20, .22) for x in np.linspace(-2.9, 2.9, 21)], .026, None, BR, sec=8); [barra((x, cu(x)-.20, .22), (x, cu(x)+.1, .22), .03, .03, BR) for x in np.linspace(-2.8, 2.8, 7)]
        for x in (-2.2, -.75, .75, 2.2): S('c', x, cu(x)+.13, 0, 1.09, 1.55, .62)
        for sx in (-1, 1): box('la', (.08, 3.0, 1.0), (sx*3.0, 1.55, .55), None, 'madera|7a4c2a', .015, seg=2); box('lt', (.5, 3.0, .06), (sx*2.85, 1.55, 1.07), None, 'madera|a87444', .02, seg=2); S('c', sx*2.95, 1.55, 0, 1.09, .5, 3)
        for i, x in enumerate((-2.55, -1.5, -.5, .5, 1.5, 2.55)): banquito(x, cu(x)-.62, q.uniform(0, 90))
        # ---- lo que hay en la barra
        for x, c, r in ((-2.45, 'porcelana|ece6d6', 'laca|2f4f86'), (-1.45, 'laca|8e2f22', 'porcelana|ece6d6'), (-.05, 'porcelana|ece6d6', 'laca|2f4f86'), (1.0, 'laca|8e2f22', 'porcelana|ece6d6')): tazon(x, cu(x)+.03, 1.095, q, .185, c, r)
        for k in range(6): tazon(2.62, .62, 1.10+k*.052, q, .16, 'porcelana|ece6d6' if k % 3 else 'laca|8e2f22', lleno=k == 9)
        for k in range(4): tazon(2.68, 1.10, 1.10+k*.052, q, .16, 'laca|2f5f5a', 'porcelana|ece6d6', False)
        lathe('vp', [(0, 0), (.05, 0), (.06, .04), (.052, .13), (.058, .15), (.05, .15), (.045, .02)], (.52, cu(.5)+.18, 1.095), None, 'porcelana|4a7a86', seg=16); [cyl('pl', .004, .24, (.52+q.uniform(-.02, .02), cu(.5)+.18+q.uniform(-.02, .02), 1.24), None, 'madera|5a2a1c', seg=5, M=rot(q.uniform(-9, 9), q.uniform(-9, 9), 0)) for _ in range(12)]
        for k, c in enumerate(('a83f2c', '3a2418', 'c8962e')): lathe('sa', [(0, 0), (.036, 0), (.040, .05), (.034, .10), (.013, .13), (.015, .16), (0, .165)], (-.86+k*.095, cu(-.8)+.20, 1.095), None, 'vidrio|'+c if k == 1 else 'porcelana|'+c, seg=12)
        # ---- la olla que no pierde el vapor
        ox, oy = 1.35, 1.75; cyl('ho', .60, .62, (ox, oy, .38), None, 'piedra', seg=24, b=.05); [box('bz', (.20, .05, .13), (ox+C(a)*.585, oy+Sn(a)*.585, .36), None, 'luz|ff6a20|3', .02, rot(0, 0, math.degrees(a)+90), seg=1) for a in (-2.4, -1.57, -.75)]
        lathe('ol', [(0, .70), (.34, .70), (.52, .80), (.60, .98), (.58, 1.18), (.55, 1.24), (.60, 1.27), (.59, 1.30), (.53, 1.28), (.52, 1.20)], (ox, oy, 0), None, BR, seg=36); cyl('ca', .525, .01, (ox, oy, 1.19), None, 'laca|b06a22', seg=30, b=.001); [ring('as', .09, .016, (ox+s*.66, oy, 1.12), None, BR, 'x', seg=14, sec=6) for s in (-1, 1)]; S('o', ox, oy, 0, 1.3, .66)
        lathe('cm', [(.70, 1.98), (.72, 2.02), (.58, 2.22), (.24, 2.44), (.13, 2.62), (.11, 2.62), (.22, 2.42), (.56, 2.19), (.69, 1.99)], (ox, oy, 0), None, 'porcelana|dcd2bc', seg=36); ring('cb', .715, .018, (ox, oy, 2.0), None, BR, seg=36, sec=6)
        SP = [(ox+.05, oy+.1, 2.60)]+[(ox+.62+.17*C(t*2.1), oy+.55+.17*Sn(t*2.1), 2.58-t*.075) for t in np.linspace(0, 15, 46)]+[(ox+.62, oy+.55, 1.36)]; tube('se', SP, .034, None, 'vidrio|bfe6ee', sec=8); tube('sg', SP, .014, None, 'luz|7fe0ee|1.2', sec=5)
        lathe('ga', [(0, 0), (.17, 0), (.21, .06), (.21, .30), (.10, .42), (.11, .47), (.09, .47)], (ox+.62, oy+.55, .92), None, 'vidrio|bfe6ee', seg=20); lathe('gg', [(0, .01), (.165, .01), (.19, .06), (.19, .19), (0, .19)], (ox+.62, oy+.55, .92), None, 'luz|3fb8cc|.7', seg=18); cyl('gm', .24, .9, (ox+.62, oy+.55, .47), None, 'madera|6a4428', seg=16)
        # ---- mesa de trabajo y repisa llena
        caja(2.6, .7, .86, -1.35, 2.35, .06, 'madera|7a4c2a'); box('tb', (.62, .38, .05), (-1.0, 2.2, .955), None, 'madera|c09a6a', .012, seg=2); box('cu', (.26, .012, .075), (-.98, 2.10, 1.0), None, 'acero_v', .003, rot(8, 0, 14), seg=1); cyl('cm', .016, .13, (-.80, 2.145, 1.0), None, 'madera|3a2418', 'x', seg=8)
        for k in range(9): lathe('ve', [(0, 0), (.045, .012), (.06, .05), (.03, .10), (.008, .13), (0, .13)], (-1.95+(k % 5)*.13, 2.28+(k//5)*.14, .92), None, 'concha|'+q.choice(('c8502e', 'e0a03a', '7f9a4a', '8a4a6a')), seg=11)
        for z in (1.38, 1.82, 2.24):
            box('re', (4.6, .30, .04), (-.35, 3.02, z), None, 'madera|8a5a34', .01, seg=2); [box('es', (.04, .24, .16), (x, 3.06, z-.09), None, BR, .008, seg=1) for x in (-2.3, -.35, 1.6)]
            for k in range(15):
                x = -2.5+k*.31; h = q.uniform(.17, .32); c = q.choice(('a83f2c', '2f6f5a', 'c8962e', 'd8d0bc', '3a4a6a', '6a4a30')); r = q.uniform(.06, .10); q.random() < .88 and lathe('fr', [(0, 0), (r*.8, 0), (r, h*.12), (r*1.04, h*.55), (r*.5, h*.8), (r*.45, h*.93), (r*.56, h), (0, h)], (x, 3.0, z+.02), None, ('vidrio|' if q.random() < .25 else 'porcelana|')+c, seg=14)
            box('lz', (4.5, .025, .02), (-.35, 3.14, z-.03), None, 'luz|ffb060|2.4', .004, seg=1)
        box('fd', (5.0, .05, 1.5), (-.3, 3.22, 1.62), None, 'madera|5a3820', .01, seg=1); S('c', -.3, 3.1, 0, 2.8, 5, .4)
        for k in range(7): a = -2.3+k*.24; cyl('gc', .008, .10, (a, .92, 2.62), None, BR, seg=5); (cyl('cz', .010, .42, (a, .92, 2.36), None, 'acero_v', seg=6), lathe('cc', [(0, -.05), (.05, -.03), (.065, .015), (.055, .015), (0, -.035)], (a, .92, 2.14), None, 'acero_v', seg=14)) if k % 2 else [lathe('aj', [(0, -.05), (.035, -.03), (.03, .03), (0, .05)], (a+(j % 2)*.03, .92, 2.52-j*.075), None, 'concha|c8402a' if k % 4 else 'concha|e8dcc0', seg=8) for j in range(6)]
        barra((-2.6, .92, 2.67), (-.5, .92, 2.67), .03, .03, 'madera|5a3820'); [barra((x, .92, 2.67), (x, .92, 3.1), .015, .015, BR) for x in (-2.5, -.6)]
        # ---- cortinas con el nombre
        yv = -1.93; tube('vc', [(x, yv, 2.72) for x in np.linspace(-3.25, 3.25, 9)], .04, None, 'madera|5a3820', sec=8)
        for k, le in enumerate('CALDO'):
            x0 = -2.5+k*1.0+.03; nx, nz = 12, 9; f = lambda i, j: (x0+.94*i/nx, yv-.02+.055*math.sin(i/nx*PI*3+k*1.7)*(j/nz)+.05*(j/nz)**2*math.sin(k*2.3+1), 2.70-.80*j/nz-.012*math.sin(i/nx*PI)*(j/nz)); malla('co', [f(i, j) for j in range(nz+1) for i in range(nx+1)], [(j*(nx+1)+i, (j+1)*(nx+1)+i, (j+1)*(nx+1)+i+1, j*(nx+1)+i+1) for j in range(nz) for i in range(nx)], 'tela|2a3f7c', 70)
            text(le, .50, None, 'tela|f0e2be', Matrix.Translation((x0+.47, yv-.085, 2.24)) @ rot(90), .003)
        # ---- letrero vertical encendido
        with en(4.6, -5.2, 0, .10):
            box('lt', (.62, .10, 2.3), (0, 0, 1.45), None, 'madera|3a2418', .03, seg=2); [box('lb', (.16, .16, .4), (s*.2, 0, .18), None, 'madera|4e321e', .02, seg=2) for s in (-1, 1)]
            for z0, z1, w in ((.38, 2.52, .25),): [barra(a, b, .02, .02, 'luz|ffb648|3') for a, b in (((-w, -.065, z0), (w, -.065, z0)), ((w, -.065, z0), (w, -.065, z1)), ((w, -.065, z1), (-w, -.065, z1)), ((-w, -.065, z1), (-w, -.065, z0)))]
            for k, le in enumerate('LARGO'): text(le, .34, None, 'luz|ff5a3a|3.4', Matrix.Translation((0, -.07, 1.86-k*.315)) @ rot(90), .02)
            tube('tzn', [(-.14, -.07, 2.32), (-.10, -.07, 2.23), (0, -.07, 2.19), (.10, -.07, 2.23), (.14, -.07, 2.32), (-.14, -.07, 2.32)], .010, None, 'luz|7fe0ee|3', sec=6); [tube('va', [(x, -.07, 2.36), (x+.018, -.07, 2.40), (x-.018, -.07, 2.44), (x, -.07, 2.48)], .007, None, 'luz|7fe0ee|3', sec=5) for x in (-.06, .0, .06)]
        S('c', 4.6, -5.2, 0, 2.7, .66, .2)
        # ---- lamparas
        for x, y, z, r, m in ((-3.75, -2.25, 2.10, .40, OR1), (3.75, -2.25, 2.10, .40, OR1), (-1.6, -.85, 2.62, .17, OR2), (0, -.95, 2.66, .17, OR1), (1.6, -.85, 2.62, .17, OR2), (-1.6, 1.6, 2.72, .16, OR1)): lampara(x, y, z, r, m, .55)
        AL = [(-W+.12, -6.0), (-W+.12, -.1), (-W+.12, 6.0), (0, 6.05), (W-.12, 6.0), (W-.12, -.1), (W-.12, -6.0)]
        for x, y in AL: cyl('ma', .045, 2.9, (x, y, 1.9), None, 'madera|5a3820', seg=9)
        for (a, b), (c, d) in zip(AL, AL[1:]):
            cuerda((a, b, 3.3), (c, d, 3.3), .42, .010, 'goma_v', 10)
            for t in (.2, .4, .6, .8): lampara(a+(c-a)*t, b+(d-b)*t, 3.3-.42*4*t*(1-t)-.30, .135, OR1 if (t*5) % 2 < 1 else OR2, .09, 6, 1.2, 14, False)
        # ---- mesitas, barriles, cajas y plantas
        for x, y in ((-4.5, -4.6), (-4.75, 1.4)):
            mesa(x, y, .52, .72, 'madera|96683e', 'madera|4e321e', .1); [banquito(x+C(a)*.95, y+Sn(a)*.95, 20) for a in (.5, 2.6, 4.7)]; tazon(x-.18, y+.1, .845, q, .16); tazon(x+.22, y-.12, .845, q, .16, 'laca|8e2f22', 'porcelana|ece6d6')
        barril(5.5, 1.2, z=.1); barril(5.65, 2.25, .38, .86, z=.1); barril(-5.8, 4.6, z=.1); lathe('cz', [(0, 0), (.05, .0), (.08, .06), (.07, .062), (0, .02)], (5.5, 1.2, 1.05), None, BR, seg=14)
        for x, y, z, g in ((5.3, 4.2, .1, 8), (4.55, 4.5, .1, -12), (5.1, 4.3, .55, 20)):
            with en(x, y, g, z): [box('tj', (.66, .02, .10), (0, s*.22, .06+k*.135), None, 'madera|'+q.choice(MAD), .006, seg=1) for s in (-1, 1) for k in range(3)]; [box('tj', (.02, .44, .10), (s*.33, 0, .06+k*.135), None, 'madera|'+q.choice(MAD), .006, seg=1) for s in (-1, 1) for k in range(3)]; box('fj', (.64, .42, .02), (0, 0, .03), None, 'madera|6c4326', .004, seg=1); [lathe('vj', [(0, -.06), (.06, -.03), (.066, .02), (.02, .07), (0, .07)], (q.uniform(-.24, .24), q.uniform(-.14, .14), .36+q.uniform(-.02, .04)), None, 'concha|'+q.choice(('c8502e', 'e0a03a', '7f9a4a', 'b84a5a')), seg=10) for _ in range(12)]
            S('c', x, y, z, z+.45, .7, .48, g)
        planta(-3.9, -5.5, .42, '4f8a3a', 'adobe|b0563a', .1); planta(4.0, 1.9, .34, '6a9a48', 'porcelana|4a7a86', .1); planta(-4.1, 5.2, .5, '7a9a3a', 'adobe|b0563a', .1)
        # ---- un arce viejo en su tina
        lathe('ti', [(0, .1), (.62, .1), (.74, .2), (.80, .62), (.74, .66), (.70, .56), (0, .56)], (4.3, 4.75-1.8, 0), None, 'porcelana|8a9a94', seg=26) if 0 else None
        ax, ay = -5.3, 3.3; lathe('ti', [(0, .1), (.55, .1), (.68, .2), (.72, .60), (.66, .64), (.62, .54), (0, .54)], (ax, ay, 0), None, 'porcelana|5f7f7a', seg=26); S('o', ax, ay, 0, 2, .72)
        Pt = tronco(q, [(ax, ay, .45), (ax+.18, ay-.10, 1.3), (ax-.12, ay+.05, 2.3), (ax+.35, ay-.15, 3.4), (ax+.55, ay-.25, 4.3)], .17, .06, 'corteza', 10); cen = [(Pt[-1], .7)]
        for i in range(9):
            b = Pt[6+i % 9]; a = i*2.4+.4; L = q.uniform(.9, 1.7); e = b+Vector((C(a)*L, Sn(a)*L, L*.42)); tronco(q, [b, (b+e)/2+Vector((0, 0, .14)), e], .055, .015, 'corteza', 6); cen += [(e, .62), ((b+e)/2+Vector((0, 0, .22)), .42)]
        hojas(q, cen, .105, 'hoja|c8441c', 62); hojas(q, cen, .10, 'hoja|e07a24', 40); hojas(q, [((ax+q.uniform(-1.4, 1.6), ay+q.uniform(-1.6, 1.3), .12), .10) for _ in range(9)], .085, 'hoja|c8441c', 3, 1)
        # ---- lamparas que bajan por el canal
        for x, y, r in ((-8.6, 2.4, .2), (-9.8, 5.5, .17), (8.4, 1.0, .2), (9.6, 4.6, .18), (-2.6, 8.6, .2), (1.7, 10.4, .17), (4.8, 8.2, .2), (-5.4, 10.8, .18)): cyl('fl', r*1.5, .05, (x, y, -2.72), None, 'madera|6a4428', seg=12); lampara(x, y, -2.72+r*1.05, r, OR1 if x > 0 else OR2, .02, 6, .85, 14, False)
        # ---- quien cocina, quien come
        gente('odre', .1, 1.35, 0, 'platica', 'quieto'); gente('sup_b', -.5, cu(-.5)-.62, 180, 'sentado2', sentado=1); gente('sup_a', -1.5, cu(-1.5)-.62, 180, 'sentado', sentado=1); gente('obrero', 3.9, -3.3, 200, 'espera', 'mira'); gente('sup_b', -4.5+C(2.6)*.95, -4.6+Sn(2.6)*.95, math.degrees(2.6)-90, 'sentado', sentado=1)
        punto(.6, cu(.6)-1.25, 'Pedir un caldo', 'largo'); punto(-2.55, cu(-2.5)-1.25, 'Escuchar a los de la barra', 'rumor'); punto(5.0, -.6, 'Mirar el canal', 'canal')

def en_canal(Z, x, y, g):
    """Lo pone en el mundo y anota su luz: abierto, sin paredes."""
    caldo(Z); abrir(Z, 'caldo', x, y, g, .04); M = Matrix.Translation((x, y, .04)) @ rot(0, 0, g); f = lambda a, b, c: (lambda v: [round(v.x, 2), round(v.z, 2), round(-v.y, 2)])(M @ Vector((a, b, c)))
    Z.aj['locales'][-1].update(abierto=1, foco=f(0, -.7, 2.25)); Z.aj['vapor'] += [[*f(1.35, 1.75, 1.3), .16, 1.5], [*f(-.05, -.65, 1.25), .05, .7], [*f(1.0, -.6, 1.25), .05, .7]]

if __name__ == '__main__':      # foto de prueba, sin exportar
    import sys; sal, cam, mue = sys.argv[1], sys.argv[2] if len(sys.argv) > 2 else 'frente', int(sys.argv[3]) if len(sys.argv) > 3 else 24
    Z = Zona('prueba', 64, 8, 1); caldo(Z); me = PROTO['caldo']; o = bpy.data.objects.new('c', me); bpy.context.collection.objects.link(o); me.calc_loop_triangles(); print('TRIANGULOS', len(me.loop_triangles), 'materiales', len(me.materials))
    bpy.ops.mesh.primitive_plane_add(size=80, location=(0, 0, -2.75)); m = bpy.data.materials.new('ag'); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (.01, .04, .05, 1); b.inputs['Roughness'].default_value = .08; bpy.context.object.data.materials.append(m)
    s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.samples = mue; s.cycles.use_denoising = True; s.render.resolution_x, s.render.resolution_y = 1000, 640; s.world = bpy.data.worlds.new('w'); s.world.use_nodes = True; s.world.node_tree.nodes['Background'].inputs[0].default_value = (.05, .09, .22, 1); s.world.node_tree.nodes['Background'].inputs[1].default_value = 1.6; s.view_settings.view_transform = 'AgX'
    L = bpy.data.lights.new('l', 'POINT'); L.energy = 260; L.color = (1, .55, .25); L.shadow_soft_size = .4; lo = bpy.data.objects.new('l', L); lo.location = (0, -.7, 2.3); bpy.context.collection.objects.link(lo)
    P = {'frente': ((3.2, -11.5, 2.6), (-.3, -1, 1.6)), 'barra': ((-2.6, -3.4, 1.9), (.4, 0, 1.25)), 'canal': ((13, 9, 1.0), (0, 1, .9)), 'arriba': ((8, -10, 8), (0, 0, .6))}[cam]; c = bpy.data.objects.new('k', bpy.data.cameras.new('k')); c.data.lens = 30; c.location = P[0]; c.rotation_euler = (Vector(P[1])-Vector(P[0])).to_track_quat('-Z', 'Y').to_euler(); bpy.context.collection.objects.link(c); s.camera = c; s.render.filepath = sal; bpy.ops.render.render(write_still=True)
