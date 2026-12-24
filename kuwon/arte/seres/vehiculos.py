"""Vehiculos que se manejan: coche, helicoptero y avion.   uso: python3 vehiculos.py coche helice avion
Frente = -y. Cuerpos esculpidos en una sola piel; lo que gira tiene hueso propio."""
from mecanicos import *
import taller as T
def rueda_(c, r, an):      # corte cilindrico a lo largo de x, para los huecos de las llantas
    c = A3(c); return lambda P: np.maximum(np.hypot(P[:, 1]-c[1], P[:, 2]-c[2])-r, np.abs(P[:, 0]-c[0])-an)
def llanta(x, y, z, r, an):
    k = 1 if x > 0 else -1; lathe('g', [(r*.70, -an), (r*.94, -an), (r, -an*.6), (r, an*.6), (r*.94, an), (r*.70, an)], (0, 0, 0), None, 'goma_v', seg=36, M=Tr((x, y, z)) @ rot(0, 90)); [ring('s', r*1.0, .012, (0, 0, q*an), None, 'goma_v|262422', seg=36, sec=5, M=Tr((x, y, z)) @ rot(0, 90)) for q in (-.4, 0, .4)]
    lathe('d', [(0, an*.7), (r*.16, an*.78), (r*.22, an*.45), (r*.66, an*.62), (r*.74, an*.9), (r*.74, -an)], (0, 0, 0), None, 'bronce', seg=32, M=Tr((x, y, z)) @ rot(0, 90*k)); [barra((x+k*an*.62, y+r*.18*math.cos(a), z+r*.18*math.sin(a)), (x+k*an*.82, y+r*.68*math.cos(a+.3), z+r*.68*math.sin(a+.3)), .035, .03, 'acero_v') for a in np.arange(0, 6.28, PI/4)]
def coche():       # descapotable de lamina gruesa, guardafangos largos y cinturon de bronce
    W = {f'll{f}{l}': ((k*.80, y, .37), 'cuerpo') for f, y in (('A', -1.42), ('P', 1.40)) for l, k in (('I', 1), ('D', -1))}
    s = Ser('coche', dict(cuerpo=((0, 0, .37), None), **W), alto=3.2, ropa=dict(c1=['a83a26', '2f6f6a', 'd8a040', 'e6dcc6', '35506e', '6a3a4a']), robot=1); P, G, A_, B_ = 'porcelana|@1', 'laca|0d1012', 'acero_v', 'bronce'
    masa = unir(.16, esf((0, -.75, .56), (.66, 1.62, .29)), esf((0, .95, .62), (.74, 1.35, .31)), caja((0, .1, .46), (.60, 1.5, .14), .10), esf((0, -1.9, .50), (.58, .42, .20)))
    alas = par(lambda k: unir(.10, esf((k*.76, -1.36, .52), (.20, .82, .34)), esf((k*.78, 1.34, .56), (.23, .96, .38)), linea([(k*.80, -.7, .38), (k*.84, .1, .33), (k*.82, .8, .40)], (.15, .15))))
    cab = unir(.12, esf((0, .18, .98), (.60, .92, .42)), caja((0, .22, .80), (.48, .66, .26), .08)); hue = [rueda_((k*.84, y, .37), .455, .24) for k in (1, -1) for y in (-1.42, 1.40)]
    s.forma(quitar(.03, unir(.07, masa, alas), cab, *hue), (-1.12, -2.5, .1), (1.12, 2.5, 1.2), .028, P, (5200, 420), ['cuerpo'])
    def cosas():
        box('piso', (1.06, 1.7, .06), (0, .2, .42), None, 'tela|3a2a22', .02)
        for k in (1, -1):
            box('as', (.46, .52, .16), (k*.27, .36, .56), None, 'tela|8a4a2c', .06, seg=3); box('re', (.46, .15, .62), (k*.27, .70, .84), None, 'tela|8a4a2c', .06, rot(-13), seg=3); [box('co', (.40, .012, .02), (k*.27, .615+i*.024, .72+i*.10), None, 'tela|5c2f1c', .004, rot(-13)) for i in range(4)]; box('cb', (.24, .10, .14), (k*.27, .80, 1.18), None, 'tela|8a4a2c', .04, rot(-10), seg=3)
            lathe('fa', [(0, .04), (.10, .03), (.135, 0), (.15, -.05), (.12, -.16)], (0, 0, 0), None, B_, seg=30, M=Tr((k*.60, -2.10, .60)) @ rot(90)); lathe('fo', [(0, .045), (.09, .034), (.115, .008)], (0, 0, 0), None, 'luz|fff0d0|9', seg=26, M=Tr((k*.60, -2.115, .60)) @ rot(90)); box('ti', (.36, .03, .05), (k*.58, 2.22, .66), None, 'luz|ff3a22|6', .012, rot(0, 0, k*14))
            tube('me', [(k*.955, -.62, .30), (k*.965, 0, .285), (k*.95, .62, .32)], .022, None, B_, sec=8); cyl('esp', .012, .16, (k*.80, -.62, .92), None, A_, seg=8); lathe('ep', [(0, .02), (.07, .016), (.085, 0), (.06, -.03), (0, -.05)], (0, 0, 0), None, B_, seg=20, M=Tr((k*.84, -.64, 1.01)) @ rot(-90)); box('pu', (.012, .20, .03), (k*.905, .52, .70), None, B_, .005); cyl('esc', .05, .22, (k*.40, 2.20, .34), None, A_, 'y', seg=18, b=.01)
        T.shell('tab', [(-.30, .60, .13, 0, .0, 3), (0, .62, .15, 0, .0, 3), (.12, .58, .11, 0, .0, 3)], None, 'madera|7a4426', a=(200, 340), th=.03, M=Tr((0, -.62, .92)) @ rot(-90), nu=40, nv=8) if 0 else box('tab', (1.08, .20, .20), (0, -.60, .86), None, 'madera|7a4426', .06, rot(16), seg=3)
        for x, r in ((.27, .075), (.44, .045), (.10, .045)): lathe('re', [(0, .012), (r*.86, .012), (r, .004), (r, -.02)], (0, 0, 0), None, B_, seg=24, M=Tr((x, -.505, .885)) @ rot(-74)); lathe('rl', [(0, .016), (r*.8, .014)], (0, 0, 0), None, 'luz|9fe6f0|1.6', seg=20, M=Tr((x, -.505, .885)) @ rot(-74))
        ring('vo', .17, .014, (0, 0, 0), None, 'madera|5a3018', seg=36, sec=8, M=Tr((.27, -.30, .90)) @ rot(-62)); [barra((.27, -.30, .90), (.27+.165*math.cos(a), -.30+.165*math.sin(a)*math.cos(math.radians(62)), .90-.165*math.sin(a)*math.sin(math.radians(62))), .012, .02, B_) for a in (0, PI/2, PI)]; barra((.27, -.31, .90), (.27, -.56, .80), .03, .03, G)
        tube('pb', [(.70, -.44, .80), (.62, -.40, 1.06), (.42, -.42, 1.15), (0, -.45, 1.17), (-.42, -.42, 1.15), (-.62, -.40, 1.06), (-.70, -.44, .80)], .016, None, B_, sec=8); [barra((x, -.44, .84), (x, -.44, 1.16), .012, .012, B_) for x in (-.21, .21)]
        [box('pa', (.022, .05, .26), (x, -2.27+abs(x)*.22, .52), None, B_, .006) for x in np.linspace(-.34, .34, 11)]; box('pm', (.80, .05, .05), (0, -2.26, .67), None, B_, .02); box('de', (1.5, .09, .08), (0, -2.27, .36), None, B_, .035, seg=3); box('dt', (1.5, .09, .08), (0, 2.24, .38), None, B_, .035, seg=3); tube('ca', [(0, -2.12, .72), (0, -1.5, .865), (0, -.9, .865)], .014, None, B_, sec=6); lathe('em', [(0, .10), (.02, .05), (.035, .01), (0, 0)], (0, -2.10, .74), None, B_, seg=12)
        [box('ra', (.20, .022, .014), (k*.30, -1.25+i*.09, .842-.006*i), None, G, .005, rot(0, k*13)) for k in (1, -1) for i in range(6)]; text('07 2024', .11, None, G, Tr((0, 2.375, .52)) @ rot(90, 0, 180), .004); box('pl', (.50, .02, .15), (0, 2.355, .56), None, 'marfil', .006); [cyl('ej', .03, 1.6, (0, y, .37), None, A_, 'x', seg=12) for y in (-1.42, 1.40)]
    s.dura('cuerpo', cosas, .3)
    for n, (p, _) in W.items(): s.dura(n, lambda: llanta(p[0], p[1], p[2], .37, .13), .3)
    n = 24; t = np.arange(n)/n*2*PI
    for nom, k, v in (('quieto', 0, 0), ('caminar', 1, 2*PI*.37/(n/30))): G_, M_ = glob(np.stack([0*t, 0*t, .004*np.sin(t*3)], -1), {q: RX(k*t) for q in W}, s.esq); s.clip(nom, G_, M_, 30, True, v)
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
def avion():       # golondrina: ala quebrada, dos turbinas en anillo y cola en V
    s = Ser('avion', dict(casco=((0, 0, 1.6), None), tI=((2.35, .35, 1.62), 'casco'), tD=((-2.35, .35, 1.62), 'casco')), alto=6., ropa=dict(c1=['e9e0cc', 'cfd8dc', 'b8482e', '2c5c62']), robot=1); P, G, A_, B_ = 'porcelana|@1', 'laca|0b1218', 'acero_v', 'bronce'
    cuer = unir(.25, esf((0, -1.2, 1.62), (.62, 3.2, .60)), esf((0, 1.6, 1.72), (.50, 3.0, .48)), linea([(0, 2.6, 1.80), (0, 4.6, 2.05)], (.34, .13))); cam = esf((0, -1.55, 2.02), (.43, 1.35, .46))
    ala = lambda k: unir(.12, linea([(k*.3, .1, 1.45), (k*2.35, .30, 1.62)], (.0, .0)) if 0 else (lambda Q: _ala(Q, k)))
    def _ala(Q, k):
        x = Q[:, 0]*k; u = np.clip((x-.2)/6.2, 0, 1); cz = 1.42+.22*np.clip(x/2.35, 0, 1)-.05*np.clip((x-2.35)/4, 0, 1)+.55*np.clip((x-4.6)/1.9, 0, 1)**2; cy = .15+1.55*u**1.5; cu = 1.15*(1-u)**.75+.16; gr = .16*(1-u)+.03
        q = np.sqrt(((Q[:, 1]-cy)/cu)**2+((Q[:, 2]-cz)/gr)**2); return np.maximum((q-1)*gr*.8, np.maximum(x-6.4, .1-x))
    def _cola(Q, k):
        d = A3((k*.72, .22, .66)); d = d/np.linalg.norm(d); o = A3((0, 3.95, 1.95)); t = np.clip((Q-o)@d, 0, 1.9); R = Q-o-t[:, None]*d; an = np.cross(d, (0, 1, 0)); an /= np.linalg.norm(an); w = 1-t/2.4; return (np.sqrt((R[:, 1]/(.62*w))**2+((R@an)/(.06*w+.012))**2+((R@d)/.05)**2)-1)*.045
    ani = lambda k: (lambda Q: np.maximum(np.abs(np.hypot(Q[:, 0]-k*2.35, Q[:, 2]-1.62)-.72)-.085+.05*np.clip((Q[:, 1]-.35)/.9, -1, 1)**2, np.abs(Q[:, 1]-.35)-.85)); hol = lambda k: (lambda Q: np.maximum(np.hypot(Q[:, 0]-k*2.35, Q[:, 2]-1.62)-.66, np.abs(Q[:, 1]-.35)-1.5))
    todo = unir(.10, cuer, *[(lambda Q, k=k: _ala(Q, k)) for k in (1, -1)], *[(lambda Q, k=k: _cola(Q, k)) for k in (1, -1)]); todo = unir(.05, quitar(.02, todo, hol(1), hol(-1)), ani(1), ani(-1))
    s.forma(todo, (-6.6, -4.6, .8), (6.6, 5.6, 3.6), .055, P, (8200, 700), ['casco']); s.forma(cam, (-.6, -3.0, 1.75), (.6, 0, 2.6), .03, G, (900, 90), ['casco'])
    def cosas():
        [tube('mc', [(.435*math.sin(a)*math.sqrt(max(0, 1-((y+1.55)/1.36)**2)), y, 2.02+.465*math.cos(a)*math.sqrt(max(0, 1-((y+1.55)/1.36)**2))) for a in np.linspace(-1.45, 1.45, 14)], .016, None, B_, sec=6) for y in (-2.3, -1.75, -1.1, -.6)]; tube('ql', [(0, -4.2, 1.72), (0, -3.4, 2.02)], .02, None, B_, sec=6); lathe('nz', [(0, .5), (.03, .3), (.10, .06), (.13, 0)], (0, 0, 0), None, B_, seg=20, M=Tr((0, -4.36, 1.62)) @ rot(90))
        for k in (1, -1):
            ring('ab', .80, .035, (0, 0, 0), None, B_, seg=56, sec=8, M=Tr((k*2.35, -.50, 1.62)) @ rot(90)); ring('lz', .60, .025, (0, 0, 0), None, 'luz|bfe8ff|5', seg=48, sec=6, M=Tr((k*2.35, 1.16, 1.62)) @ rot(90)); [barra((k*2.35, .55, 1.62), (k*2.35+.70*math.cos(a), .55, 1.62+.70*math.sin(a)), .05, .20, A_) for a in np.arange(.5, 6.7, 2*PI/3)]; lathe('co', [(.16, 0), (.15, .3), (.05, .62), (0, .68)], (0, 0, 0), None, B_, seg=20, M=Tr((k*2.35, .45, 1.62)) @ rot(-90))
            box('pu', (.06, .34, .05), (k*6.36, 1.55, 2.13), None, 'luz|ff4a2a|7' if k > 0 else 'luz|50e0a0|7', .012); tube('tr', [(k*1.35, .55, 1.40), (k*1.42, .58, .9), (k*1.42, .60, .42)], .055, None, A_, sec=8); lathe('ru', [(0, -.09), (.27, -.09), (.31, 0), (.27, .09), (0, .09)], (0, 0, 0), None, 'goma_v', seg=28, M=Tr((k*1.42, .60, .31)) @ rot(0, 90)); cyl('rd', .15, .20, (k*1.42, .60, .31), None, B_, 'x', seg=18); box('fr', (.9, .03, .012), (k*4.0, 1.15, 1.70), None, 'ocre_ind', .003, rot(0, 0, k*18))
        tube('td', [(0, -2.6, 1.15), (0, -2.65, .7), (0, -2.65, .42)], .055, None, A_, sec=8); lathe('rf', [(0, -.08), (.23, -.08), (.27, 0), (.23, .08), (0, .08)], (0, 0, 0), None, 'goma_v', seg=26, M=Tr((0, -2.65, .27)) @ rot(0, 90)); text('GOLONDRINA', .30, None, G, Tr((.595, .2, 1.72)) @ rot(90, 0, 90), .004); [cyl('es', .03, .5, (k*.30, -2.5+i*.0, 1.18), None, 'luz|fff0d0|6', 'y', seg=12) for k in (1, -1) for i in range(1)]
    s.dura('casco', cosas, .3)
    for k, L in ((1, 'I'), (-1, 'D')): s.dura('t'+L, lambda: [lathe('n', [(0, .34), (.08, .24), (.16, .02), (.16, -.1)], (0, 0, 0), None, B_, seg=22, M=Tr((k*2.35, .1, 1.62)) @ rot(90))]+[barra((k*2.35+.12*math.cos(a), .15, 1.62+.12*math.sin(a)), (k*2.35+.63*math.cos(a+.25), .24, 1.62+.63*math.sin(a+.25)), .16, .02, A_) for a in np.arange(0, 6.28, PI/6)], .4)
    n = 40; t = np.arange(n)/n*2*PI
    for nom, k in (('quieto', 0), ('caminar', 1)): G_, M_ = glob(np.zeros((n, 3)), dict(tI=RY(k*t*5), tD=RY(-k*t*5)), s.esq); s.clip(nom, G_, M_, 30, True, 0)
    return s
if __name__ == '__main__':
    for n in sys.argv[1:]: globals()[n]().exportar()
