"""Cosas que se mueven con fisica: cada hueso es un objeto suelto.   uso: python3 sueltos.py bultos trozos"""
from trama import *
def suelto(nom, piezas, **info):
    """piezas: {hueso: (centro, funcion(centro))}. El centro del hueso es el centro de masa del objeto."""
    s = Ser(nom, {k: ((p, None)) for k, (p, _) in piezas.items()}, robot=1, **info)
    for k, (p, f) in piezas.items(): s.dura(k, lambda: f(*p))
    t = np.zeros((2, 3)); G_, W = glob(t, {}, s.esq); s.clip('quieto', G_, W, 2, True); return s
def bultos():
    N, V = 'acero_v', 'laca|10181a'
    def barril(x, y, z):        # agua racionada: porcelana, cinchos de bronce y una mirilla que brilla
        lathe('b', [(0, -.45), (.24, -.45), (.27, -.42), (.30, -.2), (.31, 0), (.30, .2), (.27, .42), (.24, .45), (0, .45)], (x, y, z), None, 'porcelana|c9d3cf', seg=36)
        for h, r in ((-.30, .297), (0, .316), (.30, .297)): ring('c', r, .016, (x, y, z+h), None, 'bronce', seg=40, sec=8)
        lathe('t', [(0, .03), (.10, .03), (.12, .012), (.12, 0)], (x, y, z+.45), None, V, seg=26); ring('a', .07, .010, (x, y, z+.485), None, 'bronce', seg=24, sec=7)
        box('m', (.07, .03, .26), (x, y-.30, z+.02), None, 'luz|58c8e8|1.4', .012); box('n', (.10, .022, .30), (x, y-.292, z+.02), None, V, .012)
    def caja_(x, y, z):         # contenedor de carga Jiun
        box('c', (.60, .60, .56), (x, y, z), None, 'ocre_ind|b8743a', .05)
        for a in (1, -1):
            for b in (1, -1): box('e', (.07, .07, .60), (x+a*.285, y+b*.285, z), None, N, .018)
            box('t', (.62, .05, .05), (x, y+a*.30, z+.12), None, V, .012); box('u', (.05, .62, .05), (x+a*.30, y, z-.10), None, V, .012)
        box('l', (.26, .02, .10), (x, y-.303, z-.06), None, 'luz|ffb060|1.2', .01)
    def tanque(x, y, z):        # esfera de vidrio con agua, en su jaula
        lathe('v', [(0, -.20), (.10, -.175), (.175, -.10), (.20, 0), (.175, .10), (.10, .175), (0, .20)], (x, y, z), None, 'vidrio|58c8e8', seg=32); lathe('g', [(0, -.17), (.10, -.14), (.15, -.06), (.16, 0), (0, 0)], (x, y, z), None, 'luz|3aa8cc|.5', seg=28)
        for M in (rot(90), rot(90, 0, 90), rot(0)): ring('j', .215, .013, (0, 0, 0), None, 'bronce', seg=40, sec=7, M=Tr((x, y, z)) @ M)
    def cajita(x, y, z):
        box('c', (.36, .28, .24), (x, y, z), None, 'laca|7a2c24', .03); box('t', (.38, .30, .05), (x, y, z+.105), None, V, .015); [box('g', (.03, .05, .08), (x+a*.185, y, z+.02), None, 'bronce', .008) for a in (1, -1)]
    def lata(x, y, z):
        lathe('l', [(0, -.11), (.062, -.11), (.07, -.10), (.07, .10), (.062, .11), (0, .11)], (x, y, z), None, 'laca|d8d2c2', seg=24); ring('a', .067, .006, (x, y, z+.10), None, N, seg=24, sec=6); box('e', (.05, .015, .12), (x, y-.066, z), None, 'laca|b23a2a', .004)
    return suelto('bultos', dict(barril=((0, 0, .45), barril), caja=((1.2, 0, .30), caja_), cajab=((2.2, 0, .30), caja_), tanque=((3., 0, .22), tanque), cajita=((3.8, 0, .12), cajita), lata=((4.5, 0, .11), lata)), alto=1., ropa={})
def trozos():                   # lo que se le cae a un robot; |@1 toma el color del que se rompio
    P, A_ = 'laca|@1', 'acero_v'
    def placa(a, b): return lambda x, y, z: (T.shell('p', [(-b, a, a*.55, 0, 0, 2.6), (0, a*1.1, a*.62, 0, 0, 2.6), (b, a*.8, a*.5, 0, 0, 2.6)], None, P, a=(-100, 100), th=.014, M=Tr((x, y, z)), nu=24, nv=8, rc=.006), box('r', (a*.9, .012, b*.5), (x, y-a*.40, z), None, A_, .004))
    def engrane(x, y, z): ring('g', .055, .014, (x, y, z), None, 'bronce', seg=28, sec=8); cyl('c', .022, .05, (x, y, z), None, A_, seg=14); [box('d', (.022, .016, .024), (x+.071*math.cos(a), y+.071*math.sin(a), z), None, 'bronce', .003, rot(0, 0, math.degrees(a))) for a in np.arange(9)*2*PI/9]
    def cable(x, y, z): tube('c', [(x-.13, y, z), (x-.05, y+.05, z+.02), (x+.04, y-.04, z-.01), (x+.13, y+.02, z+.03)], .012, None, 'goma_v|202428', sec=8); [cyl('t', .017, .03, (x+k*.125, y+(.018 if k > 0 else 0), z+(.028 if k > 0 else 0)), None, 'bronce', axis='x', seg=12) for k in (1, -1)]
    def piston(x, y, z): cyl('a', .026, .15, (x, y, z), None, A_, axis='x', seg=16); cyl('b', .013, .27, (x+.04, y, z), None, 'bronce', axis='x', seg=12); junta(.03, (x+.17, y, z), A_, .04)
    def tornillo(x, y, z): cyl('h', .024, .016, (x, y, z+.022), None, A_, seg=6); cyl('v', .011, .06, (x, y, z-.012), None, 'bronce', seg=12)
    F = dict(placa=placa(.11, .10), placab=placa(.08, .13), placac=placa(.065, .07), engrane=engrane, cable=cable, piston=piston, tornillo=tornillo, tornillob=tornillo)
    return suelto('trozos', {k: ((i*.5, 0, .12), f) for i, (k, f) in enumerate(F.items())}, alto=.3, ropa=dict(c1=['8d9692']))
if __name__ == '__main__':
    for n in sys.argv[1:]: globals()[n]().exportar()
