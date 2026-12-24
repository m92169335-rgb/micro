"""Vehiculos que se manejan: coche, helicoptero, avion y barco.   uso: python3 vehiculos.py coche helice avion barco
Frente = -y. Cuerpos esculpidos en una sola piel; lo que gira tiene hueso propio."""
from mecanicos import *
import taller as T
def rueda_(c, r, an):      # corte cilindrico a lo largo de x, para los huecos de las llantas
    c = A3(c); return lambda P: np.maximum(np.hypot(P[:, 1]-c[1], P[:, 2]-c[2])-r, np.abs(P[:, 0]-c[0])-an)
def rueda_z(c, r): return lambda P: np.hypot(P[:, 0]-c[0], P[:, 1]-c[1])-r
def llanta(x, y, z, r, an):
    k = 1 if x > 0 else -1; lathe('g', [(r*.70, -an), (r*.94, -an), (r, -an*.6), (r, an*.6), (r*.94, an), (r*.70, an)], (0, 0, 0), None, 'goma_v', seg=36, M=Tr((x, y, z)) @ rot(0, 90)); [ring('s', r*1.0, .012, (0, 0, q*an), None, 'goma_v|262422', seg=36, sec=5, M=Tr((x, y, z)) @ rot(0, 90)) for q in (-.4, 0, .4)]
    lathe('d', [(0, an*.7), (r*.16, an*.78), (r*.22, an*.45), (r*.66, an*.62), (r*.74, an*.9), (r*.74, -an)], (0, 0, 0), None, 'bronce', seg=32, M=Tr((x, y, z)) @ rot(0, 90*k)); [barra((x+k*an*.62, y+r*.18*math.cos(a), z+r*.18*math.sin(a)), (x+k*an*.82, y+r*.68*math.cos(a+.3), z+r*.68*math.sin(a+.3)), .035, .03, 'acero_v') for a in np.arange(0, 6.28, PI/4)]
def coche():       # deslizador: gota de ceramica que flota sobre cuatro anillos de luz
    W = {f'll{f}{l}': ((k*.52, y, .24), 'cuerpo') for f, y in (('A', -1.38), ('P', 1.36)) for l, k in (('I', 1), ('D', -1))}
    s = Ser('coche', dict(cuerpo=((0, 0, .37), None), **W), alto=3.2, ropa=dict(c1=['e9e6de', 'c9d2d6', '1f5f6b', 'b8482e', 'd8a040', '3a4250']), robot=1); P, G, A_, B_ = 'porcelana|@1', 'laca|0b1016', 'acero_v', 'bronce'
    def gota(Q):
        x, y, z = np.abs(Q[:, 0]), Q[:, 1], Q[:, 2]; u = np.clip((y+2.75)/5.2, 0, 1); W = .20+.80*np.sin(np.clip(u*2.35, 0, PI/2))**.8-.16*np.clip((u-.72)/.28, 0, 1)**2; sube = .40+.34*np.clip(u*1.9, 0, 1)**.7+.10*np.clip((u-.55)/.45, 0, 1); baja = .30-.10*np.sin(np.clip(u, 0, 1)*PI)+.16*np.clip((u-.80)/.2, 0, 1)**2
        zc, h = (sube+baja)/2, (sube-baja)/2; q = (np.clip(x/W, 0, 9)**3.2+np.clip(np.abs(z-zc)/h, 0, 9)**2.4)**(1/2.8); return np.maximum((q-1)*h*.9, np.maximum(-2.72-y, y-2.42))
    linea_ = lambda k: (lambda Q: np.maximum(np.abs(Q[:, 2]-.50-.02*Q[:, 1])-.022, np.maximum(.90-Q[:, 0]*k, np.abs(Q[:, 1]-.3)-1.75))); cab = unir(.10, esf((0, .16, 1.00), (.60, .98, .44)), caja((0, .10, .70), (.52, .80, .26), .10))
    s.forma(quitar(.02, gota, cab, linea_(1), linea_(-1), *[rueda_z((k*.52, y), .31) if 0 else esf((k*.52, y, .14), (.33, .33, .18)) for k in (1, -1) for y in (-1.38, 1.36)]), (-1.1, -2.8, .1), (1.1, 2.5, 1.1), .025, P, (5600, 460), ['cuerpo'])
    def cosas():
        box('piso', (1.10, 1.7, .06), (0, .1, .37), None, 'goma_v', .02); tube('lf', [(-.66, -2.10, .47), (-.44, -2.46, .43), (-.22, -2.70, .40), (0, -2.735, .40), (.22, -2.70, .40), (.44, -2.46, .43), (.66, -2.10, .47)], .018, None, 'luz|e8f6ff|11', sec=8); tube('lt', [(-.74, 2.425, .66), (0, 2.43, .68), (.74, 2.425, .66)], .018, None, 'luz|ff3a22|8', sec=8)
        for k in (1, -1):
            box('as', (.46, .54, .12), (k*.27, .36, .56), None, 'goma_v', .055, seg=3); box('re', (.44, .11, .66), (k*.27, .70, .86), None, 'goma_v', .05, rot(-14), seg=3); box('rl', (.03, .012, .52), (k*.27, .638, .88), None, 'luz|7fe3ff|3', .004, rot(-14)); box('cb', (.22, .08, .13), (k*.27, .80, 1.22), None, P, .035, rot(-10), seg=3)
            tube('ln', [(k*.93, -1.3, .474), (k*.945, -.4, .492), (k*.945, .6, .512), (k*.935, 1.9, .538)], .012, None, 'luz|7fe3ff|5', sec=6); box('al2', (.05, .62, .30), (k*.72, 2.02, .92), None, P, .02, rot(-14, 0, k*-6), seg=3); box('alz', (.012, .50, .018), (k*.752, 2.03, .97), None, 'luz|ff3a22|5', .003, rot(-14, 0, k*-6))
            for y in (-1.38, 1.36): ring('an', .31, .030, (k*.52, y, .22), None, B_, seg=48, sec=8); ring('al', .27, .024, (k*.52, y, .17), None, 'luz|7fe3ff|9', seg=44, sec=6)
        box('tab', (1.12, .10, .12), (0, -.62, .86), None, G, .04, rot(18), seg=3); box('hol', (.62, .006, .17), (.20, -.545, .985), None, 'luz|7fe3ff|1.5', .003, rot(-24)); [box('hb', (.05+.04*(i%3), .008, .012), (.02+i*.09, -.538, .96+.03*(i%2)), None, 'luz|ffd27a|4', .002, rot(-24)) for i in range(5)]
        tube('yu', [(.13, -.30, .98), (.12, -.33, .88), (.20, -.36, .83), (.34, -.36, .83), (.42, -.33, .88), (.41, -.30, .98)], .017, None, G, sec=10); barra((.27, -.36, .83), (.27, -.58, .82), .035, .035, A_); [cyl('pu', .021, .09, (x, -.305, .95), None, B_, seg=12) for x in (.128, .413)]
        T.shell('ps', [(-.02, .66, .52, 0, .0, 3), (.20, .60, .42, 0, .0, 3), (.40, .50, .28, 0, .0, 3)], None, 'laca|16323c', a=(195, 345), th=.014, M=Tr((0, -.60, .76)), nu=44, nv=8); text('07 2024', .10, None, G, Tr((0, 2.425, .52)) @ rot(90, 0, 180), .006)
    s.dura('cuerpo', cosas, .3)
    for n, (p, _) in W.items(): s.dura(n, lambda: [lathe('c', [(0, .06), (.05, .05), (.08, 0), (.05, -.05), (0, -.06)], p, None, B_, seg=20)]+[barra((p[0]+.06*math.cos(a), p[1]+.06*math.sin(a), p[2]-.02), (p[0]+.285*math.cos(a+.35), p[1]+.285*math.sin(a+.35), p[2]+.02), .07, .012, A_) for a in np.arange(0, 6.28, PI/4)], .4)
    n = 24; t = np.arange(n)/n*2*PI
    for nom, k, a in (('quieto', 1, .012), ('caminar', 2, .008)): G_, M_ = glob(np.stack([0*t, 0*t, .05+a*np.sin(t)], -1), {q: RZ(k*t) for q in W}, s.esq); s.clip(nom, G_, M_, 30, True, 0)
    return s
def helice():      # colibri de carga: cabina abierta a los lados, dos rotores encimados que giran al reves
    s = Ser('helice', dict(casco=((0, 0, 1.2), None), r1=((0, 0, 3.02), 'casco'), r2=((0, 0, 3.40), 'casco'), rc=((0, 4.55, 1.95), 'casco')), alto=6., ropa=dict(c1=['e6dcc6', 'a83a26', '2f6f6a', '35506e']), robot=1); P, G, A_, B_ = 'porcelana|@1', 'laca|0b1114', 'acero_v', 'bronce'
    nave = unir(.22, esf((0, -.35, 1.35), (.98, 1.65, .98)), esf((0, 1.1, 1.72), (.70, 1.25, .62)), linea([(0, 1.6, 1.80), (0, 3.2, 1.88), (0, 4.3, 1.95)], (.40, .20, .16)), esf((0, .25, 2.35), (.42, .95, .34))); hueco = unir(.12, caja((0, -.12, 1.42), (1.4, .52, .60), .16), esf((0, -.35, 1.32), (.84, 1.30, .76)))
    vid = unir(.05, esf((0, -.35, 1.35), (.985, 1.655, .985))); frente = lambda Q: np.maximum(Q[:, 1]+.74, np.maximum(.98-Q[:, 2], -2.*np.ones(len(Q))))
    cas = quitar(.03, nave, hueco); ani = lambda Q: np.maximum(np.hypot(Q[:, 1]-4.55, Q[:, 2]-1.95)-.44, np.abs(Q[:, 0])-.3); cola = unir(.08, esf((0, 4.62, 2.05), (.10, .74, .78)), esf((0, 4.95, 2.75), (.055, .36, .62)))
    s.forma(quitar(.02, unir(.10, cas, cola), ani, lambda Q: np.maximum(vid(Q)-.05, frente(Q))), (-1.15, -2.15, .25), (1.15, 5.5, 3.5), .034, P, (6200, 480), ['casco'])
    def cosas():
        for a in np.linspace(-.95, .95, 6): tube('mv', [(.985*math.sin(a)*math.sqrt(max(0, 1-((z-1.35)/.985)**2)), -.35-1.655*math.cos(a)*math.sqrt(max(0, 1-((z-1.35)/.985)**2)), z) for z in np.linspace(.96, 2.12, 9)], .017, None, B_, sec=6)
        for z in (.98, 1.42, 1.86): q = math.sqrt(1-((z-1.35)/.985)**2); tube('mh', [(.985*q*math.sin(a), -.35-1.655*q*math.cos(a), z) for a in np.linspace(-1.30, 1.30, 20)], .017, None, B_, sec=6)
        box('pi', (1.3, 1.9, .07), (0, -.20, .62), None, A_, .02)
        for k in (1, -1):
            box('as', (.46, .48, .14), (k*.33, .10, .98), None, 'tela|8a4a2c', .05, seg=3); box('re', (.46, .13, .66), (k*.33, .38, 1.34), None, 'tela|8a4a2c', .05, rot(-9), seg=3); cyl('pa', .06, .30, (k*.33, .10, .78), None, A_, seg=14); tube('pt', [(k*.62, -.95, .62), (k*.95, -.98, .30), (k*1.10, -1.0, .10)], .045, None, A_, sec=8); tube('pu', [(k*.62, .85, .78), (k*.95, .88, .36), (k*1.10, .9, .10)], .045, None, A_, sec=8); tube('es', [(k*1.10, -1.95, .34), (k*1.10, -1.62, .10), (k*1.10, .2, .07), (k*1.10, 1.55, .08), (k*1.10, 1.75, .16)], .05, None, B_, sec=8); lathe('fa', [(0, .05), (.09, .035), (.12, 0), (.10, -.12)], (0, 0, 0), None, 'luz|fff0d0|8', seg=22, M=Tr((k*.46, -1.62, .74)) @ rot(98))
            ring('mq', .10, .02, (0, 0, 0), None, B_, seg=22, sec=6, M=Tr((k*.36, 1.7, 2.10)) @ rot(-80)); box('es2', (.95, .32, .04), (k*.56, 4.1, 1.98), None, P, .015); box('lu', (.03, .26, .05), (k*1.04, 4.1, 1.98), None, 'luz|ff4a2a|6' if k > 0 else 'luz|50e0a0|6', .01); box('es', (.10, .55, .04), (k*1.02, -.10, .40), None, A_, .01)
        box('tb', (1.05, .24, .34), (0, -1.12, 1.02), None, 'madera|7a4426', .06, rot(18), seg=3); [(lathe('rj', [(0, .02), (r, .014), (r*1.12, 0), (r*1.12, -.02)], (0, 0, 0), None, B_, seg=22, M=Tr((x, -1.0, z)) @ rot(-72)), lathe('rl', [(0, .024), (r*.85, .02)], (0, 0, 0), None, 'luz|9fe6f0|1.8', seg=18, M=Tr((x, -1.0, z)) @ rot(-72))) for x, z, r in ((.33, 1.10, .085), (.12, 1.10, .06), (-.12, 1.10, .06), (-.33, 1.10, .085))]; [tube('pl', [(k*.33, -.42, .66), (k*.33, -.40, .95), (k*.33, -.30, 1.12)], .02, None, G, sec=8) for k in (1, -1)]
        cyl('ma', .075, 1.1, (0, 0, 2.95), None, A_, seg=18); lathe('mb', [(.34, 2.58), (.24, 2.72), (.12, 2.86), (0, 2.88)], (0, 0, 0), None, B_, seg=26); [ring('an', .47, .05, (x, 4.55, 1.95), None, B_, 'x', seg=40, sec=8) for x in (0,)]; [barra((0, 4.55, 1.95), (0, 4.55+.45*math.cos(a), 1.95+.45*math.sin(a)), .05, .04, A_) for a in (.4, 2.5, 4.6)]; tube('fr', [(0, 1.0, 2.36), (0, 2.4, 2.16), (0, 3.9, 2.12)], .016, None, B_, sec=6); [cyl('bo', .15, .9, (k*.62, 1.35, 1.08), None, 'luz|48c8e0|.7' if k > 0 else B_, 'y', seg=18, b=.05) for k in (1, -1)]
    s.dura('casco', cosas, .3)
    pala = lambda z, i, g: T.core('p', [(.12, .10, .035, 0, 0, 2.4), (.6, .15, .022, 0, 0, 2.4), (2.6, .15, .016, .02, .03, 2.4), (3.45, .07, .009, .05, .07, 2.4)], None, 'laca|1a1c1e', M=Tr((0, 0, z)) @ rot(0, 0, i) @ rot(0, 90) @ rot(0, 0, g), nu=14, nv=10)
    for h, z, g in (('r1', 3.02, 10), ('r2', 3.40, -10)): s.dura(h, lambda: [cyl('n', .17, .13, (0, 0, z), None, B_, seg=20, b=.03)]+[pala(z, i*120+(0 if h == 'r1' else 60), g) for i in range(3)]+[barra((3.25*math.cos(math.radians(i*120+(0 if h == 'r1' else 60))), 3.25*math.sin(math.radians(i*120+(0 if h == 'r1' else 60))), z+.03), (3.45*math.cos(math.radians(i*120+(0 if h == 'r1' else 60))), 3.45*math.sin(math.radians(i*120+(0 if h == 'r1' else 60))), z+.04), .03, .10, 'ocre_ind') for i in range(3)], .5)
    s.dura('rc', lambda: [cyl('n', .07, .16, (0, 4.55, 1.95), None, B_, 'x', seg=16)]+[barra((0, 4.55, 1.95), (0, 4.55+.41*math.cos(a), 1.95+.41*math.sin(a)), .02, .07, A_) for a in np.arange(0, 6.28, PI/4)], .5)
    n = 40; t = np.arange(n)/n*2*PI
    for nom, k, v in (('quieto', 0, 0), ('caminar', 1, 0)): G_, M_ = glob(np.stack([.0*t, 0*t, k*.03*np.sin(t)], -1), dict(r1=RZ(k*t*7), r2=RZ(-k*t*7), rc=RX(k*t*9), casco=RY(k*.012*np.sin(t))), s.esq); s.clip(nom, G_, M_, 30, True, v)
    return s
def ala_(secs, mat, n=22):      # superficie limpia entre costillas: (x, y del filo, y de atras, z, grosor)
    import bpy; V, F = [], []; t = np.linspace(0, 1, n); per = np.concatenate([t**1.6, t[::-1][1:-1]**1.6]); lado = np.concatenate([np.ones(n), -np.ones(n-2)]); m = len(per); g = 1.48*np.sqrt(per)-.63*per-1.76*per**2+1.42*per**3-.51*per**4
    U = np.linspace(0, len(secs)-1, 34); S = A3([[float(np.interp(u, range(len(secs)), [q[c] for q in secs])) for c in range(5)] for u in U]); ker = np.array([1, 2, 3, 2, 1])/9; S[2:-2] = np.stack([np.convolve(S[:, c], ker, 'valid') for c in range(5)], 1)
    for x, a, b, z, h in S: V += [(x, a+(b-a)*p, z+l*max(q, 0)*h*2.1) for p, l, q in zip(per, lado, g)]
    inv = secs[-1][0] < secs[0][0]
    for r in range(len(S)-1):
        for c in range(m): q = (r*m+c, r*m+(c+1) % m, (r+1)*m+(c+1) % m, (r+1)*m+c); F.append(q[::-1] if not inv else q)
    F += [tuple(range(m)) if not inv else tuple(range(m))[::-1], tuple((len(S)-1)*m+c for c in (range(m)[::-1] if not inv else range(m)))]; me = bpy.data.meshes.new('ala'); me.from_pydata([tuple(map(float, v)) for v in V], [], F); me.update(); return T.finish(me, 'ala', None, mat)
def avion():       # golondrina: mantarraya de ceramica con alas de una pieza, motores de luz y patas que flotan
    s = Ser('avion', dict(casco=((0, 0, 1.6), None), tI=((2.05, .95, 1.26), 'casco'), tD=((-2.05, .95, 1.26), 'casco')), alto=6., ropa=dict(c1=['e9e6de', 'c9d2d6', '1f5f6b', 'b8482e', '3a4250']), robot=1); P, G, A_, B_ = 'porcelana|@1', 'laca|0b1016', 'acero_v', 'bronce'
    def cuer(Q):
        x, y, z = np.abs(Q[:, 0]), Q[:, 1], Q[:, 2]; u = np.clip((y+4.7)/9., 0, 1); W = .04+.98*np.sin(np.clip(u*2.0, 0, PI/2))**1.25*(1-.55*np.clip((u-.62)/.38, 0, 1)**1.6); H = .05+.50*np.sin(np.clip(u*2.3, 0, PI/2))**1.1*(1-.72*np.clip((u-.45)/.55, 0, 1)**1.3); zc = 1.36+.10*u+.10*np.clip((u-.5)*2, 0, 1)
        q = (np.clip(x/W, 0, 9)**2.3+np.clip(np.abs(z-zc)/H, 0, 9)**2.1)**(1/2.2); return np.maximum((q-1)*np.minimum(W, H)*.9, np.maximum(-4.66-y, y-4.28))
    mot = par(lambda k: esf((k*1.02, 1.75, 1.52), (.40, 2.15, .27))); boca = par(lambda k: unir(0, caja((k*1.05, -.42, 1.56), (.27, .40, .10), .06), caja((k*1.02, 3.85, 1.54), (.27, .55, .075), .05))); s.forma(quitar(.02, unir(.16, cuer, mot), boca), (-1.7, -4.8, .7), (1.7, 4.4, 2.2), .034, P, (8200, 640), ['casco'])
    s.forma(esf((0, -1.75, 1.72), (.47, 1.55, .40)), (-.6, -3.4, 1.2), (.6, 0, 2.3), .028, 'laca|16323c', (1500, 130), ['casco'])
    def cosas():
        for k in (1, -1):
            ala_([(k*.70, -1.5, 2.9, 1.42, .17), (k*1.9, .10, 2.75, 1.42, .11), (k*3.6, 1.35, 2.95, 1.50, .065), (k*5.2, 2.35, 3.45, 1.68, .040), (k*5.95, 2.95, 3.80, 1.92, .028), (k*6.20, 3.35, 4.05, 2.35, .020)], P); ala_([(k*.42, 2.7, 4.2, 1.62, .06), (k*.74, 3.15, 4.45, 2.10, .045), (k*1.06, 3.75, 4.75, 2.62, .020)], P)
            tube('fl', [(k*2.0, 2.77, 1.425), (k*3.6, 2.97, 1.505), (k*5.2, 3.47, 1.685), (k*5.95, 3.82, 1.925)], .016, None, 'luz|7fe3ff|6', sec=6); box('to', (.50, .03, .11), (k*1.02, 3.74, 1.54), None, 'luz|bfeaff|9', .01); box('en', (.48, .03, .15), (k*1.05, -.12, 1.56), None, G, .01); [box('al', (.48, .10, .010), (k*1.05, -.42, 1.50+.045*q), None, A_, .003) for q in range(3)]
            box('pu', (.03, .30, .03), (k*6.17, 3.70, 2.20), None, 'luz|ff4a2a|8' if k > 0 else 'luz|50e0a0|8', .01); ring('lr', .40, .045, (k*2.05, .95, 1.27), None, B_, seg=52, sec=8); ring('ll', .34, .022, (k*2.05, .95, 1.22), None, 'luz|7fe3ff|8', seg=48, sec=6)
            box('pt', (.05, .34, .72), (k*1.02, 1.5, .80), None, A_, .02, rot(12)); box('pi', (.16, .95, .05), (k*1.02, 1.42, .40), None, G, .02); box('pl', (.10, .85, .015), (k*1.02, 1.42, .368), None, 'luz|7fe3ff|5', .004); text('GOLONDRINA', .20, None, G, Tr((k*2.75, 2.0, 1.60)) @ rot(0, k*-3, 0), .012) if k > 0 else None
        box('pn', (.05, .30, .62), (0, -2.6, .80), None, A_, .02, rot(-12)); box('pm', (.16, .80, .05), (0, -2.62, .46), None, G, .02); box('po', (.10, .70, .015), (0, -2.62, .428), None, 'luz|7fe3ff|5', .004); tube('na', [(-.30, -3.62, 1.36), (0, -4.68, 1.365), (.30, -3.62, 1.36)], .016, None, 'luz|e8f6ff|10', sec=8)
        tube('mc', [(0, -3.28, 1.75), (0, -2.6, 2.062), (0, -1.75, 2.125), (0, -.9, 2.062), (0, -.25, 1.80)], .013, None, B_, sec=6); tube('es', [(0, .1, 1.90), (0, 1.6, 1.84), (0, 3.4, 1.69)], .013, None, 'luz|7fe3ff|3', sec=6)
    s.dura('casco', cosas, .4)
    for k, L in ((1, 'I'), (-1, 'D')): s.dura('t'+L, lambda: [lathe('n', [(0, .07), (.07, .05), (.09, 0), (.05, -.05), (0, -.06)], (k*2.05, .95, 1.26), None, B_, seg=22)]+[barra((k*2.05+.07*math.cos(a), .95+.07*math.sin(a), 1.25), (k*2.05+.35*math.cos(a+.3), .95+.35*math.sin(a+.3), 1.28), .08, .012, A_) for a in np.arange(0, 6.28, PI/5)], .4)
    n = 40; t = np.arange(n)/n*2*PI
    for nom, k in (('quieto', 0), ('caminar', 1)): G_, M_ = glob(np.stack([0*t, 0*t, .03*np.sin(t)], -1), dict(tI=RZ(k*t*4), tD=RZ(-k*t*4)), s.esq); s.clip(nom, G_, M_, 30, True, 0)
    return s
def barco():       # lancha de ala: casco de ceramica, arco de luz y chorro de agua en anillo
    s = Ser('barco', dict(casco=((0, 0, .2), None), helice=((0, 2.78, .02), 'casco')), alto=4., ropa=dict(c1=['e9e6de', 'c9d2d6', '1f5f6b', 'b8482e', '3a4250']), robot=1); P, G, A_, B_ = 'porcelana|@1', 'laca|0b1016', 'acero_v', 'bronce'
    def cas(Q, g=0, piso=None):      # g: grosor que se le quita; piso: hasta donde baja el hueco
        x, y, z = np.abs(Q[:, 0]), Q[:, 1], Q[:, 2]; u = np.clip((y+3.7)/6.3, 0, 1); W = 1.02*np.sin(np.clip(u*1.75, 0, PI/2))**.95; borda = .62+.26*(1-u)**2; quilla = -.36+1.05*(1-u)**3
        h = np.clip((z-quilla)/np.maximum(borda-quilla, .2), 0, 1); w = W*(.34+.66*h**.45)*(1-.16*np.clip((h-.62)/.38, 0, 1))-g; lados = (x-w)*.72; tapa = z-borda if piso is None else z-3; fondo = (quilla-z)*.8 if piso is None else piso-z; return np.maximum(np.maximum(lados, tapa), np.maximum(fondo, y-2.6+g))
    cubi = lambda Q: np.maximum(cas(Q, .13, .16), -1.15-Q[:, 1])
    alas = par(lambda k: linea([(k*.60, .9, -.10), (k*1.10, 1.05, -.42), (k*1.26, 1.15, -.44)], (.06, .04)))
    s.forma(unir(.05, quitar(.03, cas, cubi), alas), (-1.35, -3.9, -.6), (1.35, 2.75, 1.3), .032, P, (7200, 620), ['casco'])
    def cosas():
        def lado(y): u = min(1, max(0, (y+3.7)/6.3)); return 1.02*math.sin(min(PI/2, u*1.75))**.95, .62+.26*(1-u)**2
        ys = np.linspace(-3.5, 2.5, 26)
        for k in (1, -1):
            tube('ll', [(k*(lado(y)[0]*.985+.008), y, lado(y)[1]-.36) for y in ys[1:]], .014, None, 'luz|7fe3ff|5', sec=6); tube('lb', [(k*(lado(y)[0]*.90), y, lado(y)[1]-.10) for y in ys[2:]], .013, None, B_, sec=6)
            box('as', (.50, .52, .12), (k*.36, .36, .46), None, 'goma_v', .055, seg=3); box('re', (.46, .10, .62), (k*.36, .68, .76), None, 'goma_v', .045, rot(-12), seg=3); box('rl', (.03, .012, .48), (k*.36, .622, .78), None, 'luz|7fe3ff|3', .004, rot(-12)); barra((k*.36, .40, .16), (k*.36, .40, .42), .10, .16, A_)
            box('es', (.10, .40, .05), (k*.84, 1.95, .66), None, B_, .02)
        box('pi', (1.44, 3.5, .03), (0, .70, .175), None, 'goma_v', .01); [box('pl', (1.30, .018, .008), (0, -.75+i*.42, .194), None, 'luz|7fe3ff|1.2', .003) for i in range(8)]; tube('pf', [(-.34, -3.02, .84), (0, -3.62, .895), (.34, -3.02, .84)], .020, None, 'luz|e8f6ff|11', sec=8); [box('cu', (.95-abs(i)*.20, .02, .012), (0, -1.55-i*.32, .80+.045*i), None, G, .004) for i in range(4)]
        T.shell('ps', [(-.02, .74, .50, 0, .0, 3), (.20, .66, .40, 0, .0, 3), (.38, .54, .28, 0, .0, 3)], None, 'laca|16323c', a=(195, 345), th=.014, M=Tr((0, -.72, .76)), nu=44, nv=8)
        box('cs', (1.20, .14, .30), (0, -.66, .72), None, G, .05, rot(16), seg=3); box('hol', (.66, .006, .20), (.30, -.56, .985), None, 'luz|7fe3ff|1.5', .003, rot(-24)); [box('hb', (.05+.04*(i%3), .008, .012), (.10+i*.10, -.552, .955+.035*(i%2)), None, 'luz|ffd27a|4', .002, rot(-24)) for i in range(5)]
        tube('yu', [(.22, -.30, .98), (.21, -.33, .88), (.29, -.36, .83), (.43, -.36, .83), (.51, -.33, .88), (.50, -.30, .98)], .017, None, G, sec=10); barra((.36, -.36, .83), (.36, -.60, .80), .035, .035, A_)
        lathe('mo', [(0, .40), (.22, .38), (.32, .26), (.33, -.10), (.27, -.24), (0, -.26)], (0, 2.05, .44), None, P, seg=44); [ring('mr', .325, .012, (0, 2.05, z), None, 'luz|7fe3ff|4', seg=44, sec=6) for z in (.40, .52)]; lathe('dp', [(0, .30), (.14, .28), (.16, .24), (.16, -.24), (.14, -.28), (0, -.30)], (0, 0, 0), None, 'luz|58d8f0|2.0', seg=28, M=Tr((0, 1.42, .34)) @ rot(0, 90))
        ring('ab', .36, .07, (0, 0, 0), None, B_, seg=52, sec=10, M=Tr((0, 2.74, .02)) @ rot(90)); ring('al', .30, .020, (0, 0, 0), None, 'luz|7fe3ff|6', seg=48, sec=6, M=Tr((0, 2.84, .02)) @ rot(90)); cyl('ej', .05, .4, (0, 2.62, .02), None, A_, 'y', seg=16); arco = [(.84, 1.98, .62), (.88, 1.90, 1.15), (.78, 1.76, 1.62), (.45, 1.68, 1.84), (0, 1.66, 1.90), (-.45, 1.68, 1.84), (-.78, 1.76, 1.62), (-.88, 1.90, 1.15), (-.84, 1.98, .62)]; tube('ar', arco, .062, None, P, sec=14); tube('ra', [(x*.955, y-.045, z-.035) for x, y, z in arco[1:-1]], .012, None, 'luz|7fe3ff|5', sec=6); lathe('ap', [(0, .05), (.05, 0), (0, -.05)], (0, 1.66, 1.985), None, 'luz|ff4a2a|7', seg=18); text('LA QUE ESPERA', .15, None, G, Tr((0, 2.605, .40)) @ rot(90, 0, 180), .008)
    s.dura('casco', cosas, .3); s.dura('helice', lambda: [lathe('b', [(0, .12), (.05, .08), (.08, 0), (.05, -.06)], (0, 0, 0), None, B_, seg=18, M=Tr((0, 2.78, .02)) @ rot(-90))]+[barra((.06*math.cos(a), 2.77, .02+.06*math.sin(a)), (.28*math.cos(a+.3), 2.80, .02+.28*math.sin(a+.3)), .10, .014, A_) for a in np.arange(0, 6.28, PI/4)], .4)
    n = 60; t = np.arange(n)/n*2*PI
    for nom, k in (('quieto', 0), ('caminar', 1)): G_, M_ = glob(np.stack([0*t, 0*t, .025*np.sin(t)], -1), dict(helice=RY(k*t*6)), s.esq); s.clip(nom, G_, M_, 30, True, 0)
    return s
if __name__ == '__main__':
    for n in sys.argv[1:]: globals()[n]().exportar()
