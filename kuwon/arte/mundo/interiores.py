"""Lugares donde se entra: casas huecas con muebles, y la vida a pie de calle (vitrinas, letreros, toldos, banquetas).
Cada casa mira hacia -y. El centro del piso es el origen."""
from ciudad import *
SOL_, PTS, GTE = [], [], []
def S(*a): SOL_.append(a)
def punto(x, y, texto, accion, z=0): PTS.append([x, y, z, texto, accion])
def gente(k, x, y, mira, *clips, z=0, sentado=0): GTE.append([k, x, y, z, mira, list(clips), sentado])
from contextlib import contextmanager
@contextmanager
def en(x, y, g=0, z=0):
    """Todo lo que se haga adentro queda girado g y movido a (x, y, z)."""
    c = bpy.context.collection; antes = set(c.objects); n = len(SOL_), len(PTS), len(GTE); yield
    M = Matrix.Translation((x, y, z)) @ rot(0, 0, g); f = lambda a, b: (lambda v: (v.x, v.y))(M @ Vector((a, b, 0)))
    for o in set(c.objects)-antes: o.data.transform(M)
    for i in range(n[0], len(SOL_)): a = list(SOL_[i]); a[1:3] = f(a[1], a[2]); a[3] += z; a[4] += z; a[0] != 'o' and (a.append(0) if len(a) < 8 else None, a.__setitem__(7, a[7]+g)); SOL_[i] = tuple(a)
    for i in range(n[1], len(PTS)): PTS[i][:3] = [*f(*PTS[i][:2]), PTS[i][2]+z]
    for i in range(n[2], len(GTE)): GTE[i][1:5] = [*f(*GTE[i][1:3]), GTE[i][3]+z, GTE[i][4]+g]
def caja(sx, sy, sz, x, y, z, mat, g=0, b=.03, s=1):
    """Caja apoyada en z, y solida si s."""
    box('m', (sx, sy, sz), (x, y, z+sz/2), None, mat, b, rot(0, 0, g), seg=1); s and S('c', x, y, z, z+sz, sx, sy, g)
def pata(x, y, h, mat='bronce', r=.05): lathe('p', [(r*3.4, 0), (r*2.6, .03), (r, .06), (r, h)], (x, y, 0), None, mat, seg=12)
def mesa(x, y, r=.45, h=.74, mat='madera', pie='bronce', z=0): cyl('t', r, .05, (x, y, z+h), None, mat, seg=20); lathe('p', [(r*.5, z), (r*.4, z+.03), (.05, z+.08), (.05, z+h)], (x, y, 0), None, pie, seg=12); S('o', x, y, z, z+h+.02, r)
def silla(x, y, g, mat='madera', cj='tela|8a3a28', z=0):
    with en(x, y, g, z):
        [box('p', (.045, .045, .46), (a*.19, b*.19, .23), None, mat, .01, seg=1) for a in (-1, 1) for b in (-1, 1)]; box('a', (.46, .46, .07), (0, 0, .47), None, cj, .02, seg=1); [box('r', (.44, .04, .13), (0, .21, q), None, mat, .02, seg=1) for q in (.72, .92)]; [box('l', (.04, .04, .52), (a*.2, .21, .74), None, mat, .01, seg=1) for a in (-1, 1)]
def banco(x, y, mat='laca|7c2f22', h=.68, z=0): cyl('a', .19, .08, (x, y, z+h), None, mat, seg=16); lathe('p', [(.17, z), (.14, z+.03), (.03, z+.06), (.03, z+h)], (x, y, 0), None, 'bronce', seg=10); ring('r', .13, .015, (x, y, z+.24), None, 'bronce', seg=14)
def foco(x, y, z, c='ffc98a', f=6, r=.16, hilo=1.0, forma=0, tapa='bronce'):
    cyl('h', .012, hilo, (x, y, z+hilo/2+r), None, 'goma_v', seg=5)
    if forma == 0: lathe('l', [(0, -r), (r*.8, -r*.6), (r, 0), (r*.7, r*.7), (0, r)], (x, y, z), None, f'luz|{c}|{f}', seg=14)
    elif forma == 1: lathe('c', [(r*2.4, -r*.5), (r*1.4, r*.9), (.03, r*1.3), (.02, r*1.1), (r*1.3, r*.7), (r*2.3, -r*.55)], (x, y, z), None, tapa, seg=20); lathe('l', [(0, -r*.6), (r*.8, -r*.2), (r*.7, r*.4), (0, r*.7)], (x, y, z), None, f'luz|{c}|{f}', seg=12)
    else: lathe('l', [(0, -r*1.7), (r*1.1, -r*1.4), (r*1.5, 0), (r*1.1, r*1.4), (0, r*1.7)], (x, y, z), None, f'papel|{c}|{f*.5}', seg=16); [ring('a', r*k, .012, (x, y, z+q*r), None, 'bronce', seg=16, sec=5) for k, q in ((1.14, -1.4), (1.14, 1.4), (1.52, 0))]
def planta(x, y, r=.5, c='5c8a4a', mac='porcelana|d8d0bc', z=0, s=1): lathe('m', [(0, z), (r*.42, z), (r*.6, z+r*.5), (r*.52, z+r*.9), (r*.46, z+r*.8), (0, z+r*.8)], (x, y, 0), None, mac, seg=16); hoj(x, y, z+r*.9, r*1.05, 'hoja|'+c); s and S('o', x, y, z, z+r*1.6, r*.6)
def cosas_en(q, x0, x1, y, z, n, tipo='frasco', col=('c8a050', '8a3a28', '5a7a6a', 'd8d0b8', '4a6a8a')):
    for i in range(n):
        x = x0+(x1-x0)*(i+.5)/n; c = q.choice(col); h = q.uniform(.12, .26)
        if tipo == 'libro': [box('l', (.035, .16, q.uniform(.2, .28)), (x+j*.042, y, z+.12), None, 'laca|'+q.choice(col), .004, seg=1) for j in range(max(1, int((x1-x0)/n/.045)))]
        elif tipo == 'frasco': r = q.uniform(.04, .075); lathe('f', [(0, 0), (r, .01), (r*1.05, h*.6), (r*.4, h*.85), (r*.5, h), (0, h)], (x, y, z), None, ('vidrio|' if q.random() < .45 else 'porcelana|')+c, seg=9)
        elif tipo == 'pieza': cyl('g', q.uniform(.05, .1), q.uniform(.04, .16), (x, y, z+.09), None, q.choice(('acero_v', 'bronce', 'tubo', 'ocre_ind')), seg=9)
        else: box('c', (q.uniform(.1, .2), .16, h), (x, y, z+h/2), None, 'laca|'+c, .01, seg=1)
def estante(x, y, w, h, g, q, tipo='frasco', mat='madera', n=4, col=('c8a050', '8a3a28', '5a7a6a', 'd8d0b8', '4a6a8a'), luz=None, z=0):
    """Contra la pared; el frente mira a -y, girado g."""
    with en(x, y, g, z):
        box('f', (w, .04, h), (0, .19, h/2), None, mat, .005, seg=1); [box('l', (.05, .4, h), (s*w/2, 0, h/2), None, mat, .008, seg=1) for s in (-1, 1)]; S('c', 0, 0, 0, h, w+.05, .42, 0)
        for k in range(n+1): zz = .08+(h-.12)*k/n; box('r', (w, .4, .035), (0, 0, zz), None, mat, .005, seg=1); k < n and cosas_en(q, -w/2+.08, w/2-.08, -.04, zz+.02, max(2, int(w/.24)), tipo, col); luz and k < n and box('lz', (w-.1, .02, .02), (0, .15, zz+(h-.12)/n-.04), None, f'luz|{luz}|2', .002, seg=1)
def cuadro(x, y, z, w, h, g, c1, c2, sem=1, marco='bronce'):
    q = random.Random(sem)
    with en(x, y, g, z):
        box('m', (w+.12, .05, h+.12), (0, 0, 0), None, marco, .015, seg=1); box('l', (w, .02, h), (0, -.03, 0), None, 'tela|'+c1, .003, seg=1)
        for i in range(5): r = q.uniform(.08, .3)*min(w, h); cyl('c', r, .012, (q.uniform(-.5, .5)*(w-2*r), -.042-i*.002, q.uniform(-.5, .5)*(h-2*r)), None, 'tela|'+(c2 if i % 2 else q.choice(('e0c890', '2f3a42', 'a8482e'))), 'y', seg=18)
def tapete(x, y, w, d, c1, c2, z=.0):
    box('t', (w, d, .02), (x, y, z+.012), None, 'tela|'+c1, .004, seg=1); box('t', (w-.4, d-.4, .02), (x, y, z+.016), None, 'tela|'+c2, .004, seg=1); box('t', (w-.7, d-.7, .02), (x, y, z+.02), None, 'tela|'+c1, .004, seg=1); n = max(1, int(w/1.1)); [box('r', (.34, .34, .02), (x-w/2+w*(i+.5)/n, y, z+.024), None, 'tela|'+c2, .004, rot(0, 0, 45), seg=1) for i in range(n)]
def letrero(t, tam, x, y, z, mat='bronce', fondo=None, luz='ffd8a0', g=0):
    with en(x, y, g, z):
        an = tam*.66*len(t)+tam; fondo and box('f', (an, .1, tam*1.9), (0, 0, 0), None, fondo, .04, seg=1); fondo and box('f', (an+.1, .07, tam*1.9+.1), (0, .03, 0), None, 'bronce', .02, seg=1); text(t, tam, None, f'luz|{luz}|2.2', Matrix.Translation((0, -.075, 0)) @ rot(90), .02)
class Casa:
    """Paredes, piso, techo y puerta. Despues se amuebla. vent = [(x, ancho)] ventanas del frente."""
    def __init__(s, w, d, h=4.2, fuera='concreto|b8a890', dentro='marfil|d8ccb4', piso='madera', techo='madera', puerta=2.4, vent=None, marco='bronce', lado=()):
        s.w, s.d, s.h = w, d, h; g = .3; f = -d/2; vent = vent if vent is not None else [(-(w/4+puerta/4), w/2-puerta/2-1.4), (w/4+puerta/4, w/2-puerta/2-1.4)]
        box('piso', (w, d, .24), (0, 0, -.06), None, piso, .02, seg=1); S('c', 0, 0, -.4, .06, w, d); box('cielo', (w, d, .3), (0, 0, h+.15), None, fuera, .04, seg=1); box('cielo2', (w-g*2, d-g*2, .04), (0, 0, h-.02), None, techo, .005, seg=1); S('c', 0, 0, h, h+.3, w, d)
        [box('viga', (.18, d-g*2, .2), (x, 0, h-.12), None, 'madera' if techo != 'marfil|f0e8d8' else 'bronce', .03, seg=1) for x in np.linspace(-w/2+1.4, w/2-1.4, max(2, int(w/2.6)))]
        for lx, ly, sx, sy in ((0, d/2-g/2, w, g), (-w/2+g/2, 0, g, d), (w/2-g/2, 0, g, d)): box('p', (sx, sy, h), (lx, ly, h/2), None, fuera, .03, seg=1); S('c', lx, ly, -.4, h, sx, sy)
        e = .05; [box('pi', (sx, sy, h-.04), (lx, ly, h/2), None, dentro, .004, seg=1) for lx, ly, sx, sy in ((0, d/2-g-e/2, w-g*2, e), (-w/2+g+e/2, 0, e, d-g*2), (w/2-g-e/2, 0, e, d-g*2))]; [box('zo', (sx, sy, .22), (lx, ly, .17), None, marco if marco != 'bronce' else 'madera', .01, seg=1) for lx, ly, sx, sy in ((0, d/2-g-.08, w-g*2, .06), (-w/2+g+.08, 0, .06, d-g*2), (w/2-g-.08, 0, .06, d-g*2))]
        # frente: pilares entre huecos
        H = sorted([(x-a/2, x+a/2, 'v') for x, a in vent]+[(-puerta/2, puerta/2, 'p')]); x0 = -w/2; s.vent = vent
        for a, b, t in H+[(w/2, w/2, 'f')]:
            if a-x0 > .02: box('fr', (a-x0, g, h), ((a+x0)/2, f+g/2, h/2), None, fuera, .03, seg=1); box('fri', (a-x0, .04, h-.04), ((a+x0)/2, f+g+.02, h/2), None, dentro, .004, seg=1); S('c', (a+x0)/2, f+g/2, -.4, h, a-x0, g)
            x0 = b
            if t == 'v': m = (a+b)/2; an = b-a; box('al', (an, g, .8), (m, f+g/2, .4), None, fuera, .03, seg=1); box('di', (an, g, h-3.1), (m, f+g/2, (h+3.1)/2), None, fuera, .03, seg=1); box('re', (an+.1, g+.16, .06), (m, f+g/2, .82), None, marco, .01, seg=1); box('vi', (an, .03, 2.3), (m, f+.1, 1.95), None, 'vidrio|dfeee8', .002, seg=1); [box('ma', (.07, .1, 2.3), (a+an*k/max(2, round(an/1.2)), f+.1, 1.95), None, marco, .01, seg=1) for k in range(max(2, round(an/1.2))+1)]; [box('ma', (an, .1, .07), (m, f+.1, z), None, marco, .01, seg=1) for z in (2.45, 3.06)]; S('c', m, f+g/2, -.4, h, an, g)
            if t == 'p': box('di', (b-a, g, h-2.9), (0, f+g/2, (h+2.9)/2), None, fuera, .03, seg=1); [box('jm', (.14, g+.14, 2.9), (k*(puerta/2-.02), f+g/2, 1.45), None, marco, .02, seg=1) for k in (-1, 1)]; box('jm', (puerta+.2, g+.14, .16), (0, f+g/2, 2.9), None, marco, .02, seg=1); [box('hoja', (.07, .62, 2.7), (k*(puerta/2+.02), f+g+.3, 1.41), None, 'madera|7a4a2c' if marco != 'acero_v' else 'acero_v', .01, seg=1) for k in (-1, 1)]; [cyl('jal', .025, .5, (k*(puerta/2-.05), f+g+.5, 1.2), None, 'bronce', seg=8) for k in (-1, 1)]; box('esc', (puerta+.8, .7, .1), (0, f-.3, .0), None, 'piedra', .03, seg=1)
def oriente(c, techo, pisos=1, luz='ffc98a', muro='b9a88c'):
    """Exterior de la Superficie: aleros, segundo piso habitado y columnas laqueadas."""
    w, d, h = c.w, c.d, c.h; [cyl('col', .17, h, (x, -d/2-.9, h/2), None, 'laca|7c2f22', seg=14) for x in np.linspace(-w/2+.2, w/2-.2, 5) if abs(x) > 1]; [S('o', x, -d/2-.9, 0, h, .18) for x in np.linspace(-w/2+.2, w/2-.2, 5) if abs(x) > 1]; box('vg', (w+.6, .22, .34), (0, -d/2-.9, h-.1), None, 'laca|7c2f22', .03, seg=1)
    with en(0, 0, 0, h+.3): alero(w, d, 0, 1.7, 1.1, techo)
    z = h+1.0
    for i in range(pisos): W, D_ = w*(.86-.1*i), d*(.86-.1*i); box('p2', (W, D_, 3.4), (0, 0, z+1.7), None, f'vent|viv|{muro}|{luz}', .04, seg=1); costillas(W, D_, 3.4, 0, 0, z+1.7, 4, .16, 'laca|7c2f22', .1); box('ba', (W+1, .06, .06), (0, -D_/2-.6, z+1.1), None, 'laca|7c2f22', .01, seg=1); box('bp', (W+1.1, .8, .14), (0, -D_/2-.35, z+.1), None, 'madera', .02, seg=1); [box('bb', (.05, .05, 1), (x, -D_/2-.6, z+.6), None, 'laca|7c2f22', .008, seg=1) for x in np.linspace(-W/2-.4, W/2+.4, 14)]; z += 3.4; alero(W, D_, z, 1.6, 1.4 if i < pisos-1 else 2.2, techo); z += 1.2
    S('c', 0, 0, h, z, w*.86, d*.86)
def marfil(c, cup=1):
    """Exterior celestial: arcos de bronce, terraza con jardin y cupula de vidrio."""
    w, d, h = c.w, c.d, c.h; box('co', (w+1, d+1, .3), (0, 0, h+.42), None, 'marfil|e8dfd0', .08, seg=1); box('co', (w+.6, d+.6, .12), (0, 0, h+.22), None, 'bronce|c79a58', .03, seg=1); q = random.Random(int(w*10+d))
    for x in np.linspace(-w/2-.05, w/2+.05, 6): tube('n', [(x, -d/2-.1, 0), (x, -d/2-.55, h*.55), (x, -d/2-.9, h+.5), (x*.9, -d/2+.6, h+1.7)], .1, None, 'bronce|c79a58', sec=7) if abs(x) > c.w*.12 else None
    [hoj(q.uniform(-.47, .47)*w, s*d*.46, h+.6, q.uniform(.4, .8), 'hoja|'+q.choice(('6f9a5a', '8fb06a', 'e8c8d0'))) for _ in range(9) for s in (-1, 1)]
    if cup: r = min(w, d)*.34; lathe('cu', [(r, h+.5), (r*.97, h+1.2), (r*.8, h+r*.62), (r*.45, h+r*.92), (0, h+r)], (0, 0, 0), None, 'vidrio|dcebf0', seg=32); ring('an', r, .12, (0, 0, h+.6), None, 'bronce|c79a58', seg=36, sec=6); [tube('g', [(r*C(a), r*Sn(a), h+.5), (r*.8*C(a), r*.8*Sn(a), h+r*.62), (0, 0, h+r)], .05, None, 'bronce|c79a58', sec=6) for a in np.linspace(0, 2*PI, 9)[:-1]]
    S('c', 0, 0, h, h+1, w, d)
def hondo(c, luz='ffb468'):
    """Exterior de Las Raices: madera, tubos calientes y otra casa encima."""
    w, d, h = c.w, c.d, c.h; q = random.Random(int(w*7+d)); box('p2', (w*.84, d*.8, 3.6), (q.uniform(-.4, .4), .3, h+2.1), None, f'vent|cap|8f6a4c|{luz}', .08, seg=1); cornisa(w*.84, d*.8, h+4, .5, 'concreto|a08a72', .3); cornisa(w, d, h+.3, .45, 'madera', .22); [tube('t', [(s*(w/2-.4), -d/2-.16, 0), (s*(w/2-.4), -d/2-.16, h), (s*(w/2-.8), -d/2+.5, h+1), (s*(w/2-.8), 0, h+4.6)], .11, None, 'tubo', sec=8) for s in (-1, 1)]; [ring('b', .14, .03, (s*(w/2-.4), -d/2-.16, z), None, 'bronce', seg=12, sec=5) for s in (-1, 1) for z in (1, 2.4, 3.8)]; cyl('tq', .8, 1.5, (w*.2, .6, h+4.8), None, 'bronce', seg=16); [foco(x, -d/2-.9, 3.3, 'ff9a4a', 5, .2, .5, 2) for x in np.linspace(-w/2+.6, w/2-.6, 4)]; box('vg', (w, .1, .1), (0, -d/2-.9, 4.05), None, 'madera', .02, seg=1); [box('vg', (.1, .9, .1), (s*(w/2-.1), -d/2-.45, 4.05), None, 'madera', .02, seg=1) for s in (-1, 1)]; S('c', 0, 0, h, h+4, w*.84, d*.8)
C, Sn = math.cos, math.sin
INT = {}
@contextmanager
def local(Z, n, titulo, luz='ffc98a', fuerza=1.):
    """Una casa completa como una sola pieza."""
    SOL_.clear(); PTS.clear(); GTE.clear()
    with grupo(n): yield
    Z.solido(n, *SOL_); INT[n] = dict(titulo=titulo, luz=luz, fuerza=fuerza, pts=[list(p) for p in PTS], gente=[list(g) for g in GTE])
def abrir(Z, n, x, y, g, z=None):
    """Pone la casa en el mundo y anota sus puntos en ejes del juego."""
    M = Z.poner(n, x, y, z, g); I = INT[n]; f = lambda a, b, c=0: (lambda v: [round(v.x, 2), round(v.z, 2), round(-v.y, 2)])(M @ Vector((a, b, c+.06))); d = max(abs(s[2])+s[6]/2 for s in SOLS(Z, n)); w = max(abs(s[1])+s[5]/2 for s in SOLS(Z, n))
    Z.aj.setdefault('locales', []).append(dict(id=n, titulo=I['titulo'], c=f(0, 0), g=round(math.radians(g), 4), w=round(w*2, 2), d=round(d*2, 2), luz=I['luz'], fuerza=I['fuerza'], puerta=f(0, -d-1.2), pts=[dict(p=f(*p[:3]), t=p[3], a=p[4]) for p in I['pts']], gente=[dict(k=k, p=f(a, b, c), g=round(math.radians(g+m), 3), clips=cl, sentado=se) for k, a, b, c, m, cl, se in I['gente']]))
def SOLS(Z, n): return [s for s in Z.sol[n] if s[0] == 'c' and s[3] < 0]
# ------------------------------------------------------------ la calle
GIROS = ('FIDEOS', 'RELOJES', 'TELAS', 'SEMILLAS', 'AGUA', 'TE', 'LLAVES', 'PAN', 'RADIOS', 'SASTRE', 'FLORES', 'BANCO', 'BAÑOS', 'OPTICA', 'JUGUETES', 'CARTAS')
COLT = (('c8653a', 'e8dcc0'), ('2f6f6a', 'd8a048'), ('8e3b46', 'efe3c8'), ('4a5f3a', 'e0c890'), ('3a4a6a', 'e8d8c0'), ('b08a3a', '7c2f22'))
def vitrina(Z, n, i, estilo='sup'):
    """Frente de tienda de 9 m que se pega a un muro: vitrina con mercancia, puerta, toldo y letreros."""
    q = random.Random(i+40); c1, c2 = COLT[i % 6]; ma = {'sup': ('madera', 'laca|7c2f22', 'laca|2f3a34')[i % 3], 'rai': 'madera', 'cel': OR_}[estilo]; W = 9
    with grupo(n):
        SOL_.clear(); box('f', (W, 2.4, 4.3), (0, 1.45, 2.15), None, {'sup': 'concreto|'+('a08a6c', 'b8a890', '8a9084')[i % 3], 'rai': 'madera|6a4a30', 'cel': 'marfil|e8dfd0'}[estilo], .02, seg=1); box('fo', (5.2, .04, 2.4), (-1.4, .2, 1.95), None, 'tela|'+c2, .004, seg=1); box('lz', (5.1, .1, .05), (-1.4, .05, 3.08), None, 'luz|ffd8a0|7', .01, seg=1); box('ba', (5.4, .75, .7), (-1.4, -.05, .35), None, ma, .03, seg=1); [box('mr', (.1, .75, 2.5), (x, -.05, 1.95), None, ma, .02, seg=1) for x in (-4.1, 1.3)]; box('mr', (5.5, .8, .14), (-1.4, -.05, 3.2), None, ma, .02, seg=1); [box('mr', (.05, .06, 2.4), (x, -.4, 1.9), None, ma, .01, seg=1) for x in (-2.3, -.5)]; box('vi', (5.3, .02, 2.4), (-1.4, -.4, 1.92), None, 'vidrio|e8f0ea', .002, seg=1)
        t = i % 5
        for k in range(2):
            z = .72+k*1.0; k and box('re', (5.1, .4, .04), (-1.4, .02, z-.02), None, 'madera', .01, seg=1)
            if t == 0: cosas_en(q, -3.9, 1.1, -.02, z, 14, 'frasco')
            elif t == 1: cosas_en(q, -3.9, 1.1, -.02, z, 9, 'libro', ('7c2f22', '2f5f5a', 'c8a050', '3a4a6a'))
            elif t == 2: [lathe('ma', [(0, 0), (.1, 0), (.02, .06), (.02, .2), (.15, .3), (.19, .5), (.13, .68), (.05, .74), (.07, .84), (0, .9)], (-3.5+j*.85, 0, z), None, 'tela|'+q.choice((c1, '3a4a6a', 'c8a050', '8e3b46', 'd8d0b8')), seg=12) for j in range(6)]
            elif t == 3: cosas_en(q, -3.9, 1.1, -.02, z, 12, 'pieza')
            else: [lathe('pa', [(0, 0), (.16, .02), (.2, .09), (.12, .17), (0, .19)], (-3.7+j*.42, q.uniform(-.1, .1), z), None, 'concha|'+q.choice(('c88a40', 'b8642e', 'e0b060', '8a4a2a')), seg=11) for j in range(12)]
        box('pt', (1.5, .12, 2.7), (3.0, .16, 1.35), None, ma, .03, seg=1); box('pv', (1.1, .04, 1.7), (3.0, .08, 1.65), None, f'luz|ffcf90|1.1', .01, seg=1); [box('pm', (.05, .05, 1.7), (3.0+x, .05, 1.65), None, ma, .01, seg=1) for x in (-.55, 0, .55)]; box('pm', (1.1, .05, .05), (3.0, .05, 1.65), None, ma, .01, seg=1); cyl('jl', .03, .4, (2.4, .02, 1.15), None, 'bronce', seg=7); box('es', (1.8, .5, .12), (3, -.1, .04), None, 'piedra', .02, seg=1)
        if i % 2 or estilo == 'cel': N = 9; malla('to', [(-W/2+.3+(W-.6)*a/N, y, z-(.06*(a % 2))) for y, z in ((.25, 3.75), (-.7, 3.45), (-1.5, 3.05), (-1.52, 2.82)) for a in range(N+1)], [(j*(N+1)+a, j*(N+1)+a+1, (j+1)*(N+1)+a+1, (j+1)*(N+1)+a) for j in range(3) for a in range(N)], 'tela|'+(c1 if estilo != 'cel' else ('e8d8c0', 'c8dce0', 'e8c8d0')[i % 3]), 20); [barra((x, .2, 3.0), (x, -1.45, 2.95), .04, .04, 'bronce') for x in (-W/2+.4, W/2-.4)]
        else: letrero(GIROS[(i*5+3) % 16], .5, -.6, -.35, 3.72, fondo='laca|'+c1); alero(W-.6, .9, 4.15, .9, .5, 'tubo|2f5f5a') if estilo == 'sup' else None
        if estilo != 'cel':      # letrero vertical y farol
            g = GIROS[(i*3+1) % 16]; box('lv', (.12, .75, .5*len(g)+.4), (W/2-.35, -.35, 3.6+.25*len(g)), None, 'laca|'+c1, .04, seg=1)
            for s in (-1, 1): [text(ch, .46, None, 'luz|ffe0b0|2.6', Matrix.Translation((W/2-.35+s*.07, -.35, 3.6+.5*len(g)-.5*j-.05)) @ rot(90, 0, 90*s), .01) for j, ch in enumerate(g)]
            [foco(x, -.95 if i % 2 == 0 else -1.2, 2.75, 'ff9a5a', 5, .17, .4, 2) for x in (-3.2, 4)]
        planta(4.1, -.5, .42, s=1); S('c', -1.4, 0, -.2, 4.2, 5.5, .8); S('c', 0, 1.45, -.2, 4.2, W, 2.4)
    Z.solido(n, *SOL_)
OR_ = 'bronce|c79a58'
def calles(Z, estilo='sup'):
    """Cosas chicas que hacen creible una calle."""
    q = random.Random(77)
    with grupo('cajas'): [box('c', (.7, .5, .42), (x, y, z+.21), None, 'madera', .02, rot(0, 0, g), seg=1) for x, y, z, g in ((0, 0, 0, 4), (.8, .1, 0, -8), (.35, 0, .43, 12), (1.5, -.1, 0, 20))]; [lathe('f', [(0, 0), (.07, .03), (.08, .1), (0, .15)], (q.uniform(.6, 1.05), q.uniform(-.08, .25), .42), None, 'concha|'+q.choice(('d88a30', 'b8432e', '7f9a4a')), seg=8) for _ in range(9)]
    Z.solido('cajas', ('c', .7, 0, 0, .8, 2.2, .7))
    with grupo('bici'):
        [ring('r', .33, .025, (0, y, .35), None, 'goma_v', 'x', seg=24, sec=6) or ring('r2', .3, .012, (0, y, .35), None, 'acero_v', 'x', seg=24, sec=5) for y in (-.52, .52)]; [barra(a, b, .035, .035, 'laca|2f6f6a') for a, b in (((0, .52, .35), (0, .08, .32)), ((0, .08, .32), (0, -.36, .78)), ((0, .2, .82), (0, .08, .32)), ((0, .2, .82), (0, -.36, .82)), ((0, -.52, .35), (0, -.36, .95)), ((0, .52, .35), (0, .2, .8)))]; box('as', (.14, .26, .06), (0, .24, .93), None, 'laca', .02, seg=1); tube('ma', [(-.26, -.28, .98), (0, -.36, .96), (.26, -.28, .98)], .014, None, 'acero_v', sec=6); box('ca', (.36, .28, .24), (0, -.62, .86), None, 'madera', .02, seg=1)
    with grupo('maquina'): box('c', (1.1, .8, 2), (0, 0, 1), None, 'laca|a83f2c', .05, seg=1); box('v', (.7, .03, 1.2), (-.12, -.41, 1.25), None, 'luz|ffe8c8|1.1', .01, seg=1); [lathe('b', [(0, 0), (.05, 0), (.05, .15), (.02, .2), (0, .22)], (-.38+j*.13, -.44, .75+k*.3), None, 'vidrio|'+('6fc0d0', 'd8a048', '8fb06a')[k % 3], seg=8) for j in range(5) for k in range(4)]; box('b', (.5, .05, .22), (0, -.41, .35), None, 'goma_v', .02, seg=1); text('AGUA', .2, None, 'luz|bff0ff|4', Matrix.Translation((0, -.42, 1.9)) @ rot(90), .01)
    Z.solido('maquina', ('c', 0, 0, 0, 2, 1.1, .8))
    with grupo('kiosco'): lathe('k', [(1.5, 0), (1.5, .9), (1.65, .95), (1.65, 1.02), (1.4, 1.02)], (0, 0, 0), None, 'laca|2f5f5a', seg=8); [cyl('p', .06, 1.6, (1.4*math.cos(a), 1.4*math.sin(a), 1.8), None, 'bronce', seg=7) for a in np.linspace(0, 2*PI, 9)[:-1]]; lathe('t', [(2.1, 2.55), (1.9, 2.75), (1.0, 3.1), (.3, 3.6), (.12, 4.1), (0, 4.2)], (0, 0, 0), None, 'tubo|2f5f5a', seg=8); [box('p', (.32, .02, .42), (1.62*math.cos(a), 1.62*math.sin(a), 1.35), None, 'tela|'+q.choice(('e8dcc0', 'c8a050', '8e3b46', '3a4a6a')), .003, rot(0, 0, math.degrees(a)+90), seg=1) for a in np.linspace(.2, 6, 14)]; foco(0, 0, 2.3, 'ffd098', 7, .2, .3)
    Z.solido('kiosco', ('o', 0, 0, 0, 3.4, 1.6))
    with grupo('terraza'):   # mesas con sombrilla
        for x, y, c in ((-2, 0, 'c8653a'), (2, .4, '2f6f6a')): mesa(x, y, .5); cyl('s', .03, 2.5, (x, y, 1.25), None, 'madera', seg=8); lathe('so', [(1.6, 2.1), (1.55, 2.2), (.8, 2.5), (0, 2.72)], (x, y, 0), None, 'tela|'+(c if estilo != 'cel' else 'f0e4d0'), seg=10); [silla(x+math.cos(a)*.95, y+math.sin(a)*.95, math.degrees(a)-90, 'madera' if estilo != 'cel' else OR_) for a in (.3, 2.4, 4.4)]
    Z.solido('terraza', ('o', -2, 0, 0, 1, .6), ('o', 2, .4, 0, 1, .6))
    with grupo('cables'):    # ropa, banderines y luz de lado a lado (30 m)
        for y, z, k in ((-1.5, 7.5, 0), (1.2, 9.2, 1)):
            P = [(x, y, z-1.7*(1-(x/15)**2)) for x in np.linspace(-15, 15, 13)]; tube('c', P, .02, None, 'goma_v', sec=5)
            for j, p in enumerate(P[1:-1]): (foco(p[0], y, p[2]-.45, 'ffb878', 5, .2, .2, 2) if k == 0 else box('b', (.8, .02, .9), (p[0], y, p[2]-.5), None, 'tela|'+q.choice(('c8653a', 'e8dcc0', '2f6f6a', 'd8a048', '8e3b46')), .004, rot(q.uniform(-8, 8)), seg=1))
