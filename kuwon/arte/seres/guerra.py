"""Los que llegan a La Sed: el Kirk coloso y el velero de niebla.   uso: guerra.py coloso|velero
   Y los golpes para la gente (los mismos de Miguel):              uso: guerra.py golpes"""
from bestias import *
from mecanicos import simple
def coloso():   # Kirk de mar: madera, concha y una laguna viva en el pecho. Mide once veces lo que un tronco comun
    E = dict(cuerpo=((0, 0, 1.30), None), pecho=((0, 0, 1.80), 'cuerpo'), cabeza=((0, -.10, 2.62), 'pecho')); L = patas_radiales(None, E, None, 4, .26, .62, .66, 1.12, .84)
    for k, q in ((1, 'I'), (-1, 'D')): E['r1'+q] = ((k*.50, 0, 2.28), 'pecho'); E['r2'+q] = ((k*.98, -.10, 1.72), 'r1'+q); E['r3'+q] = ((k*1.02, -.42, 1.12), 'r2'+q)
    s = Ser('coloso', E, alto=3.4, esc=10.5, ropa=dict(c1=['5a4a3c', '4a463e', '6a5a48'], c2=['c8b8a0', 'a8b8b0', 'd0a890']), kirk=1); Z = {k: A3(v[0]) for k, v in E.items()}; M, CO = 'corteza|@1', 'concha|@2'
    nudo = lambda z, a: 1+.075*np.sin(5*a+z*2.8)+.045*np.sin(13*a-z*4)+.03*np.sin(23*a+z*9)
    surco = lambda f, amp=.030, k=9: (lambda P: f(P)+amp*np.abs(np.sin(np.arctan2(P[:, 0], P[:, 1]+.001)*k+3*ruido3(P*(1, 1, .45), 2.2)))**.6-amp*.6+.018*ruido3(P*(1, 1, .5), 16))
    cu = perfil([(1.02, .36, .32), (1.10, .43, .38), (1.45, .37, .31), (1.75, .46, .36), (2.10, .60, .43), (2.35, .54, .38), (2.52, .26, .24), (2.60, .16, .16)], nudo); hueco = esf((0, -.36, 1.92), (.36, .24, .40)); s.forma(quitar(.05, surco(cu), hueco), (-.78, -.6, .95), (.78, .6, 2.66), .021, M, (9000, 1300), ['cuerpo', 'pecho'], dureza=4)
    s.forma(lambda P: esf((0, -.22, 1.92), (.33, .22, .37))(P)+.006*np.sin(P[:, 2]*40+P[:, 0]*22), (-.4, -.5, 1.5), (.4, .06, 2.34), .024, 'luz|58d8d8|1.5', (900, 200), ['pecho'])            # la laguna
    s.forma(par(lambda k: unir(.03, *[linea([(k*x0, -.44, 1.52), (k*x1, -.50, 1.92), (k*x0*.8, -.42, 2.34)], (.030, .022, .026)) for x0, x1 in ((.05, .09), (.20, .29))])), (-.42, -.62, 1.45), (.42, -.34, 2.42), .017, M, (1100, 240), ['pecho'])     # costillas de raiz que la guardan
    ca = unir(.07, esf((0, -.14, 2.80), (.19, .24, .20)), esf((0, -.34, 2.70), (.13, .17, .10)), par(lambda k: linea([(k*.10, -.20, 2.92), (k*.16, -.30, 2.90), (k*.20, -.34, 2.82)], (.05, .045, .03))), linea([(0, .02, 2.46), (0, -.06, 2.70)], (.17, .15))); boca = linea([(-.13, -.46, 2.63), (0, -.52, 2.62), (.13, -.46, 2.63)], (.012, .018, .012)); s.forma(quitar(.02, rugoso(ca, .016, 11), boca, par(lambda k: esf((k*.085, -.40, 2.835), (.05, .06, .034)))), (-.34, -.62, 2.34), (.34, .2, 3.08), .0165, M, (2600, 420), ['cabeza', 'pecho'], dureza=5)
    s.dura('cabeza', lambda: [lathe('o', [(0, .034), (.034, .020), (.040, 0), (.030, -.02), (0, -.03)], (0, 0, 0), None, 'luz|9ff4ff|9', seg=16, M=Tr((k*.085, -.375, 2.835)) @ rot(80)) for k in (1, -1)], .4)
    r = np.random.default_rng(5); ramas = []                                      # corona de cuernos de madera, con luces en las puntas
    puntas = []
    for k in (1, -1):
        for a, lar in ((.35, .62), (.95, .74), (1.6, .56), (2.3, .44)):
            b = A3((k*.10*math.sin(a), .02-.10*math.cos(a), 2.92)); d = uni(A3((k*math.sin(a)*.9, -math.cos(a)*.45+.25, 1.0))); m = b+d*lar*.5+(0, 0, .04); e = m+uni(d+A3((k*.35, .1, .25)))*lar*.5; f_ = m+uni(d+A3((-k*.5, -.2, .5)))*lar*.32; ramas += [linea([b, b*.5+m*.5+(k*.02, 0, 0), m, e], (.050, .040, .030, .010)), linea([m, f_], (.024, .008))]; puntas += [e, f_]
    s.forma(rugoso(unir(.03, *ramas), .006, 18), (-1., -.65, 2.8), (1., .75, 3.75), .0165, M, (2200, 420), ['cabeza']); s.dura('cabeza', lambda: [lathe('g', [(0, .03), (.020, .008), (.016, -.014), (0, -.026)], tuple(p), None, 'luz|7ff0e0|5', seg=8) for p in puntas], .5)
    for i, (x, y, z, R_, gx, gz) in enumerate([(k*x, y, z, R_, gx, k*gz) for k in (1, -1) for x, y, z, R_, gx, gz in ((.52, .02, 2.44, .34, 12, 34), (.60, .20, 2.18, .30, 60, 60), (.40, .36, 2.02, .32, 100, 24), (.24, .30, 2.46, .28, 70, 10), (.44, .28, 1.62, .24, 110, 40))]):       # hombreras y lomo de concha
        Q = np.array(rot(gx if y > .1 else 8, 0, 0))[:3, :3]@np.array(rot(0, gz, 0))[:3, :3]; c = A3((x, y, z)); f = lambda P, c=c, Q=Q, R_=R_: (lambda q: np.maximum(np.sqrt(q[:, 0]**2+q[:, 1]**2)-R_*(1+.05*np.cos(np.arctan2(q[:, 1], q[:, 0])*11)), np.abs(q[:, 2]+.75*(q[:, 0]**2+q[:, 1]**2)/R_-.05-.010*np.sin(np.arctan2(q[:, 1], q[:, 0])*22))*.72-.020))((P-c)@Q); s.forma(f, c-R_-.14, c+R_+.14, .0185, CO, (900, 150), ['pecho'])
    for j in range(11):
        a = j/11*2*PI; d = A3((math.sin(a), -math.cos(a), 0)); l = A3((math.cos(a), math.sin(a), 0)); c = d*(.42, .37, 0)+(0, 0, 1.17); f = lambda P, c=c, d=d, l=l: (lambda u, v, w: np.maximum(np.abs(u-.10*np.clip(-w/.4, -1, 1)-.02+v*v*.7-.012*np.abs(np.sin(w*34)))-.022, (np.sqrt((v/.175)**2+(w/.34)**2)-1)*.17))((P-c)@d, (P-c)@l, P[:, 2]-c[2]); s.forma(f, c-.42, c+.42, .019, CO, (760, 110), ['cuerpo'])
    for i, a, d in L:
        A, B, C_ = Z[f'a{i}'], Z[f'b{i}'], Z[f'c{i}']; f = unir(.10, linea([A-d*.10+(0, 0, .10), A*.5+B*.5+(0, 0, .05), B, B*.4+C_*.6, C_], (.21, .17, .135, .105, .12)), *[linea([C_+(0, 0, .06), C_+rotz(d, w)*.20+(0, 0, -.03), C_+rotz(d, w)*.36+(0, 0, -.08)], (.09, .065, .018)) for w in (-1.2, -.4, .4, 1.2)], linea([A+rotz(d, .5)*.05, B+rotz(d, 1.4)*.10, C_+rotz(d, 1.2)*.08], (.06, .045, .03))); lo, hi = np.minimum.reduce([A, B, C_])-.46, np.maximum.reduce([A, B, C_])+.46; lo[2] = -.01; ej = (A+B)/2; s.forma(lambda P, f=f: f(P)+.020*np.abs(np.sin(P[:, 2]*7+9*ruido3(P*(1, 1, .3), 3.4)))-.012+.014*ruido3(P*(1, 1, .4), 17), lo, hi, .0195, M, (2300, 300), [f'a{i}', f'b{i}', f'c{i}'], dureza=5)
    for k, q in ((1, 'I'), (-1, 'D')):
        p = [Z['r1'+q], Z['r2'+q], Z['r3'+q]]; e = p[2]; f = unir(.06, linea([p[0]-(k*.10, 0, 0), p[0]*.5+p[1]*.5+(k*.03, .03, .05), p[1], p[1]*.4+p[2]*.6, e], (.20, .145, .125, .110, .095)), linea([p[0]+(0, .10, .05), p[1]+(k*.08, .06, .04), p[2]*.7+p[1]*.3+(k*.05, .05, 0)], (.05, .05, .03)), *[linea([e, e+(x*k, -.10, z), e+(x*1.5*k, -.24, z*2.2-.02), e+(x*1.5*k, -.33, z*2.2-.10)], (.060, .044, .030, .010)) for x, z in ((-.12, -.05), (-.04, -.11), (.05, -.11), (.13, -.04))], linea([e+(-k*.03, 0, .03), e+(-k*.16, -.10, .05), e+(-k*.20, -.20, 0)], (.05, .036, .012))); s.forma(lambda P, f=f: f(P)+.016*np.abs(np.sin(9*ruido3(P*(1, 1, .3), 4)))-.010+.012*ruido3(P*(1, 1, .4), 19), np.min(p, 0)-.42, np.max(p, 0)+.30, .017, M, (2600, 330), ['r1'+q, 'r2'+q, 'r3'+q], dureza=5)
    V, F, N_ = [], [], []                                                          # algas y raices que cuelgan y escurren
    for i in range(240):
        a = r.uniform(0, 2*PI); z = r.uniform(1.05, 2.45); w = np.interp(z, [1.1, 1.5, 2.1, 2.4], [.33, .36, .60, .5]); o = A3((math.sin(a), -math.cos(a), 0)); p = o*(w, w*.74, 0)+(0, 0, z)
        if o[1] < -.6 and 1.5 < z < 2.4: continue
        l = A3((math.cos(a), math.sin(a), 0))*r.uniform(.010, .026); h = r.uniform(.25, .75); b = len(V); V += [p-l, p+l, p+o*.05-l*.8-(0, 0, h*.5), p+o*.05+l*.8-(0, 0, h*.5), p+o*.02-(0, 0, h)]; F += [(b, b+1, b+3), (b, b+3, b+2), (b+2, b+3, b+4)]; N_ += [uni(o+A3((0, 0, .3)))]*5
    s.laminas(V, F, N_, 'pelo|2f4a3a', ['cuerpo', 'pecho'])
    gotas = [(o, z) for o, z in zip(r.uniform(0, 2*PI, 26), r.uniform(1.2, 2.5, 26))]; s.dura('pecho', lambda: [lathe('p', [(0, .022), (.022, .008), (.020, -.012), (0, -.022)], (math.sin(a)*np.interp(z, [1.1, 1.5, 2.1, 2.5], [.36, .37, .62, .34]), -math.cos(a)*np.interp(z, [1.1, 1.5, 2.1, 2.5], [.32, .31, .45, .28]), z), None, 'luz|7ff0e0|3', seg=8) for a, z in gotas], .5)
    def loc(t, nom):
        g = nom == 'brama'; m = 1 if nom != 'caminar' else 1.5; o = dict(cuerpo=RY(.03*np.sin(t)), pecho=RX((-.16-.06*np.sin(t) if g else .06+.03*np.sin(t)))@RZ(.05*np.sin(t)*m), cabeza=RX((-.42+.10*np.sin(t*2) if g else .14+.05*np.sin(t+.7)))@RZ(.10*np.sin(t+.4)))
        if nom == 'golpe': u = t/(2*PI); al = suav(u, .05, .42)-suav(u, .46, .56); ba = suav(u, .46, .58)*(1-suav(u, .72, .98)); o.update(pecho=RX(-.22*al+.55*ba), cabeza=RX(.1-.2*al), r1I=RX(-2.3*al-.9*ba)@RY(-.25*al), r1D=RX(-2.3*al-.9*ba)@RY(.25*al), r2I=RX(-.7*al-.1*ba), r2D=RX(-.7*al-.1*ba)); return o
        for k, q, f in ((1, 'I', 0), (-1, 'D', PI)): o['r1'+q] = (RX(-.9+.08*np.sin(t+f))@RY(-k*(.95+.10*np.sin(t))) if g else RX(-.10-.16*np.sin(t+f)*m)); o['r2'+q] = RX((-.75 if g else -.28)-.10*np.sin(t+f)); o['r3'+q] = RX(-.12+.12*np.sin(t+f))
        return o
    andar_radial(s, Z, L, 4, (('caminar', 110, 30, .62, .74), ('quieto', 180, 30, 0, .7), ('brama', 120, 30, 0, .7), ('golpe', 96, 30, 0, .7)), lambda t, nom: np.stack([.03*np.sin(t), 0*t, .02*np.sin(4*t)-.05], -1), loc, .20); return s
def velero():   # pescador de niebla: tres velas de red que juntan agua del aire. Lo hicieron tres naciones
    E = dict(casco=((0, 0, .6), None), v1=((0, -3.6, 1.4), 'casco'), v2=((0, .4, 1.4), 'casco'), v3=((0, 4.2, 1.4), 'casco')); s = Ser('velero', E, alto=19., ropa=dict(c1=['c8643a', '2f6a78', 'd8b060'], c2=['f0e0c0', 'e8b070', 'b8d8d0']), robot=1); MA, BR = 'madera|6a4630', 'bronce'
    def cas(Q):
        x, y, z = np.abs(Q[:, 0]), Q[:, 1], Q[:, 2]; u = np.clip((y+8.6)/17.2, 0, 1); W = 1.75*np.sin(PI*np.clip(u, .0, 1)**.85)**.62+.02; borda = 1.55+2.3*np.abs(u*2-1)**2.6; qui = -1.1+2.2*np.abs(u*2-1)**3.4; h = np.clip((z-qui)/np.maximum(borda-qui, .3), 0, 1); w = W*(.22+.78*h**.55); return np.maximum(np.maximum((x-w)*.7, (z-borda)*.8), np.maximum((qui-z)*.8, np.abs(y)-8.6))
    cub = lambda Q: np.maximum(cas(Q)+.20, 1.05-Q[:, 2]); s.forma(quitar(.05, cas, cub), (-2.1, -8.9, -1.3), (2.1, 8.9, 4.1), .10, MA, (5200, 520), ['casco'])
    fl = lambda Q: np.min([cap((k*4.1, -4.6, .15), (k*4.1, 4.2, .15), .34, .22)(Q) for k in (1, -1)], 0); s.forma(fl, (-4.7, -5.4, -.4), (4.7, 5., .7), .085, MA, (900, 120), ['casco'])
    def cosas():
        for k in (1, -1):
            for y in (-2.6, 2.4): tube('br', [(0, y, 1.5), (k*2.2, y, 1.75), (k*4.1, y, .35)], .10, None, MA, sec=8)
            tube('fi', [(k*(1.75*math.sin(PI*max(.03, min(.97, (y+8.6)/17.2))**.85)**.62+.05), y, 1.42+2.3*abs((y+8.6)/8.6-1)**2.6) for y in np.linspace(-8, 8, 30)], .055, None, 'bronce|c89a50', sec=6)
            tube('lu', [(k*(1.70*math.sin(PI*max(.03, min(.97, (y+8.6)/17.2))**.85)**.62+.04), y, 1.05+2.1*abs((y+8.6)/8.6-1)**2.6) for y in np.linspace(-7.6, 7.6, 26)], .035, None, 'luz|ffb45a|5', sec=6)
        for y, h in ((-3.6, 14.2), (.4, 18.2), (4.2, 12.6)): lathe('ma', [(0, h), (.05, h-.1), (.10, h*.6), (.17, 1.0), (0, .9)], (0, y, 0), None, MA, seg=12); lathe('fa', [(0, .30), (.17, .12), (.17, -.12), (0, -.24)], (0, y, h+.25), None, 'luz|ffd890|9', seg=12)
        lathe('ta', [(0, 0), (.95, 0), (1.05, .2), (1.05, 1.1), (.8, 1.3), (0, 1.35)], (0, 6.0, 1.15), None, 'vidrio|9fd8e0' if 0 else 'luz|58c8d8|1.4', seg=20); [ring('ar', 1.07, .06, (0, 6.0, 1.15+z), None, BR, seg=24, sec=6) for z in (.2, .7, 1.15)]
        tube('pr', [(0, -8.4, 3.6), (0, -9.2, 4.6), (0, -9.0, 5.6), (0, -8.5, 5.9)], .16, None, MA, sec=10); lathe('po', [(0, .22), (.18, .06), (.15, -.12), (0, -.2)], (0, -8.45, 5.9), None, 'luz|ffd890|9', seg=12); box('pi', (2.6, 12.6, .08), (0, 0, 1.12), None, 'madera|8a6a48', .02)
    s.dura('casco', cosas, .30)
    for q, y0, h, lar in (('v1', -3.6, 13.6, 6.6), ('v2', .4, 17.6, 8.6), ('v3', 4.2, 12.0, 5.8)):     # media luna de red, tensa y con costillas
        nu, nv = 13, 9; P = np.zeros((nu, nv, 3))
        for i in range(nu):
            u = i/(nu-1)
            for j in range(nv): v = j/(nv-1); an = lar*(.10+.90*math.sin(PI*(u*.90+.06))**.75); P[i, j] = (math.sin(PI*v)*1.35*math.sin(PI*(u*.9+.08))+v*an*.42, y0+.15+v*an*.62, 1.9+u*(h-1.9)+v*(.9-1.8*u))
        for lv, sal in ((0, 1), (1, 3)):
            I = list(range(0, nu, sal)); Jv = list(range(0, nv, 2 if sal > 1 else 1)); G_ = P[np.ix_(I, Jv)]; a, b = G_.shape[:2]; du = np.gradient(G_, axis=0); dv = np.gradient(G_, axis=1); n = uni(np.cross(dv, du)); F = [f for i in range(a-1) for j in range(b-1) for f in ((i*b+j, i*b+j+1, (i+1)*b+j+1), (i*b+j, (i+1)*b+j+1, (i+1)*b+j))]; s.laminas(G_.reshape(-1, 3), F, n.reshape(-1, 3), 'membrana|@1', [q], (lv,))
        def costillas(P=P):
            for i in range(0, nu, 2): tube('co', [tuple(p) for p in P[i]], .035, None, 'madera|3a2a20', sec=5)
            for i in (3, 7): tube('cl', [tuple(p+A3((.03, 0, .05))) for p in P[i]], .022, None, 'luz|ffc070|3.5', sec=5)
            tube('bo', [tuple(p) for p in P[:, -1]], .03, None, 'luz|ffc070|2.4', sec=5)
        s.dura(q, costillas, .3)
    for nom, k in (('quieto', .5), ('caminar', 1.)): simple_vela(s, nom, k)
    return s
def simple_vela(s, nom, k):
    n = 120; t = np.arange(n)/n*2*PI; G_, M_ = glob(np.stack([0*t, 0*t, .18*k*np.sin(t)], -1), dict(casco=RX(.030*k*np.sin(t+.6))@RY(.035*k*np.sin(t)), **{q: RZ(.06*np.sin(t*2-i*.8)) for i, q in enumerate(('v1', 'v2', 'v3'))}), s.esq); s.clip(nom, G_, M_, 30, True, 0)
def cuenco():   # cuenco de porcelana remendado con oro: de aqui toman todos
    s = Ser('cuenco', dict(base=((0, 0, .1), None)), alto=.5, ropa=dict(c1=['e9e6de']), robot=1); r = np.random.default_rng(3)
    def cosas():
        lathe('c', [(0, .05), (.26, .04), (.30, 0), (.34, .02), (.36, .07), (.58, .20), (.70, .36), (.73, .43), (.71, .445), (.675, .42), (.64, .34), (.50, .17), (.30, .10), (0, .09)], (0, 0, 0), None, 'porcelana|@1', seg=72); ring('b', .715, .012, (0, 0, .438), None, 'bronce|d8a850', seg=72, sec=8); lathe('a', [(0, .345), (.30, .346), (.655, .345)], (0, 0, 0), None, 'luz|2f98a8|.9', seg=60)
        f = lambda z: np.interp(z, [.07, .20, .36, .43], [.362, .583, .704, .733])
        for a0 in (.4, 1.9, 3.3, 5.0):
            a, z, P = a0, .43, []
            while z > .06: P.append((f(z)*math.sin(a), f(z)*math.cos(a), z)); z -= r.uniform(.03, .06); a += r.uniform(-.13, .13)
            tube('g', P, .0075, None, 'bronce|e8b850', sec=6)
    s.dura('base', cosas, .3); n = 2; G_, M_ = glob(np.zeros((n, 3)), {}, s.esq); s.clip('quieto', G_, M_, 30, True, 0); return s
GOLPES = ['correr', 'punetazo', 'punetazo2', 'patada', 'patada2', 'derribo', 'bloquea', 'levanta', 'remate']
def golpes(quienes=('isla_a', 'isla_b', 'asoma', 'kerenn', 'mbolu', 'preso', 'raices_a', 'raices_b')):
    """Agrega a la gente los golpes que actuo Miguel, sin rehacer su cuerpo."""
    Mv = json.load(open(os.path.join(D_, '..', '..', 'movimientos', 'movimientos.json'))); K = np.array([[1, 0, 0], [0, 0, 1], [0, -1, 0.]])
    for n in quienes:
        b = open(f'{SAL}/{n}.bin', 'rb').read(); L = int.from_bytes(b[:4], 'little'); h = json.loads(b[4:4+L]); dat = b[4+L:]; ya = {c['n'] for c in h['clips']}; assert h['huesos'] == [j for j in HUM if j in h['huesos']], n; esq = {j: HUM[j] for j in h['huesos']}
        dif = max(np.abs(A3((r[0], -r[2], r[1]))-A3(HUM[j][0])).max() for j, r in zip(h['huesos'], h['reposo'])); assert dif < .01, (n, dif)
        for k in GOLPES:
            if k in ya: continue
            c = Mv[k]; G, W = glob(np.array(c['raiz']), {j: amat(q) for j, q in c['giros'].items() if j in esq}, esq); m = len(c['raiz']); M = np.zeros((m, len(esq), 3, 4))
            for i, j in enumerate(h['huesos']): M[:, i, :, :3] = K@G[j]@K.T; M[:, i, :, 3] = (W[j]-np.einsum('nij,j->ni', G[j], A3(esq[j][0])))@K.T
            q = M.astype('<f2').tobytes(); q += b'\0'*(-len(q) % 4); h['clips'].append(dict(n=k, c=m, fps=c['fps'], ciclo=c['ciclo'], vel=c['vel'], o=len(dat))); dat += q
        e = json.dumps(h, separators=(',', ':')).encode(); e += b' '*(-len(e) % 4); open(f'{SAL}/{n}.bin', 'wb').write(len(e).to_bytes(4, 'little')+e+dat); di('SER', n, 'KB', len(dat)//1024, 'clips', len(h['clips']))
if __name__ == '__main__':
    for n in sys.argv[1:]: golpes() if n == 'golpes' else globals()[n]().exportar()
