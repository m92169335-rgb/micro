"""El humano de la prision: 200 anos de encierro. Alto, flaco, con la cobija naranja de su celda como manto. humano = con la mascara; humano_cara = sin ella.
Y lo que hace falta para salir: el elevador del pozo.   uso: python3 humano.py nombre..."""
from gente import *
from gestos import *
C.update(json.load(open(D_+'/gestos.json')))
import taller as T
HILO = 'luz|ffb468|'
def gestos_():
    n = 120; p = np.arange(n)/n*2*np.pi; s = np.sin; ab = lambda x: np.clip(x, 0, 1)
    persona('miedo', n, inc=24+1.5*s(3*p), bI=(58+2*s(5*p), 4), bD=(62+2*s(5*p+1), 4), cI=128, cD=126, tw=(52, 54), cab=(22, 9*s(p)), mece=.006, baja=.10, sep=.10)     # se encoge y se abraza la cabeza
    persona('cielo', n, inc=-7, bI=(12, 24+4*s(p)), bD=(12, 26+4*s(p+.6)), cI=20, cD=20, tw=(-30, -30), cab=(-38+2*s(p), 7*s(p*1)), mece=.02)
    persona('muro', 60, inc=6, bI=(74, 4), bD=(68+10*s(p[:60]*2), 6), cI=64, cD=66-16*s(p[:60]*2), tw=(4, 4), cab=(4, 6*s(p[:60])), mece=.004)     # toca la pared y dibuja
    persona('tiende', n, inc=9, bD=(66+2*s(p), 4), bI=(6, 10), cD=22, cI=18, tw=(0, -30), cab=(6, 3*s(p)), mece=.01)         # ofrece la mano
    q = np.arange(70); w = suav(q, 0, 16)*suav(69-q, 0, 16); persona('abraza', 70, ciclo=False, inc=6+7*w, bI=(8+62*w, 9+10*w), bD=(8+58*w, 9+12*w), cI=18+52*w, cD=18+56*w, tw=(48*w, 52*w), cab=(8*w, 14*w))
def base(n, mascara):
    gestos_(); s = nuevo(n, dict(c1=['a9a79c'], c2=['77766e'], piel=['c9a183'], pelo=['b9b4aa']), esc=1.05)
    botas(s, 'tela|6b665c', alto=.10); pantalon(s, 'tela|@2', (.098, .070, .058), plg=.016); camisa(s, 'tela|@1', .93, (.062, .050, .044), plg=.012, faldon=.16); manos(s); cabeza(s, (3400, 170))
    cabello(s, 'largo'); s.forma(lambda P: unir(.02, linea([(-.052, -.062, 1.66), (0, -.088, 1.612), (.052, -.062, 1.66)], (.018, .030, .018)), linea([(0, -.084, 1.612), (.004, -.088, 1.545), (0, -.074, 1.485)], (.036, .030, .010)))(P)+.004*np.sin(P[:, 0]*260+P[:, 2]*40)+.004*ruido3(P, 30), (-.10, -.15, 1.46), (.10, -.01, 1.70), .0052, 'pelo|@4', (900, 90), ['cabeza'], dureza=3)
    tejer(s, [(.62, .250, .205, 0, .03), (.92, .232, .180, 0, .02), (1.22, .222, .160, 0, .01), (1.40, .205, .138, 0, .008), (1.49, .130, .104, 0, .006), (1.535, .092, .088, 0, .004)], 'tela|b5482c', (1700, 160), 8, .075, rig=TR+['hombroI', 'hombroD'], abre=(0., .52, 1.44), borde=lambda a: .05*np.sin(a*3)+.03*np.sin(a*7), franja=('tela|7a2d1c', .09))
    s.dura('pecho', lambda: [lathe('b', [(0, .0), (.020, .003), (.024, .010), (.012, .016), (0, .016)], (0, 0, 0), None, 'acero_v', seg=14, M=Matrix.Translation((.045, -.142, 1.445)) @ rot(80)), tube('c', [(.045, -.150, 1.445), (.0, -.158, 1.425), (-.045, -.142, 1.445)], .004, None, 'bronce')])
    s.dura('munecaD', lambda: [ring('g', .036, .010, tuple(H['munecaD']+(0, 0, .035)), None, 'acero_v', seg=24, sec=8), box('l', (.022, .012, .014), tuple(H['munecaD']+(0, -.040, .035)), None, 'luz|ff4a30|1.5', .002)])       # grillete roto
    # injertos: lo que lo mantiene vivo desde hace dos siglos
    s.dura('cuello', lambda: [tube('t', [(k*.050, .030, 1.60), (k*.062, .034, 1.555), (k*.070, .040, 1.50)], .006, None, HILO+'1.4') for k in (1, -1)]+[box('p', (.036, .012, .05), (0, .070, 1.575), None, 'marfil|d8cdb8', .004)])
    if mascara:
        s.forma(lambda P: quitar(.004, cortar(concha(esf((0, -.022, 1.655), (.086, .104, .078)), .008), lambda P: np.maximum(P[:, 1]+.018, P[:, 2]-1.688)), *[esf((k*.030, -.125, 1.635), .012) for k in (1, -1)])(P), (-.11, -.15, 1.56), (.11, .01, 1.70), .0050, 'marfil|d9d4c6', (900, 90), ['cabeza'])
        s.dura('cabeza', lambda: [cyl('f', .020, .022, (k*.040, -.112, 1.632), None, 'acero_v', 'y', seg=16) for k in (1, -1)]+[box('r', (.030, .006, .003), (0, -.127, 1.650-.008*i), None, 'laca', .001) for i in range(4)]+[tube('c', [(k*.080, -.02, 1.665), (k*.092, .03, 1.69), (k*.06, .108, 1.70), (0, .118, 1.70)], .006, None, 'goma_v') for k in (1, -1)])
    poner_persona(s, TODO+['trota', 'correr', 'sigilo', 'piso', 'mira', 'sentado2', 'miedo', 'cielo', 'muro', 'tiende', 'abraza', 'carga']); return s
def humano(): return base('humano', True)
def humano_cara(): return base('humano_cara', False)
def elevador():
    s = Ser('elevador', dict(cuerpo=((0, 0, 0), None), aspa=((0, 0, -.5), 'cuerpo')), alto=3.4, ropa=dict(c1=['c4ccd1']), robot=1); B, G, O_ = 'porcelana|c9d2d7', 'acero_v', 'laca|20262b'
    arc = lambda r, z, g, m: tube('b', [(r*math.sin(a), -r*math.cos(a), z) for a in np.linspace(.42, 2*PI-.42, 40)], g, None, m, sec=8)
    s.dura('cuerpo', lambda: [lathe('p', [(0, -.36), (1.9, -.36), (2.25, -.20), (2.3, 0), (0, 0)], (0, 0, 0), None, B, seg=56), ring('l', 2.31, .03, (0, 0, -.08), None, 'luz|d6e8ff|5', seg=60, sec=6), arc(2.18, 1.08, .035, G), arc(2.18, .58, .02, G), ring('m', 1.2, .02, (0, 0, .006), None, 'luz|ff5030|1.6', seg=50, sec=5)]+[cyl('po', .035, 1.1, (2.18*math.sin(a), -2.18*math.cos(a), .55), None, O_, seg=8) for a in np.linspace(.42, 2*PI-.42, 15)]+[box('ca', (.62, .3, 1.15), (1.35, 1.35, .57), None, B, .05, rot(0, 0, -45)), box('pa', (.44, .03, .28), (1.24, 1.24, 1.02), None, 'luz|7dffb0|3', .01, rot(-20, 0, -45))]+[cyl('ca', .03, 80, (2.36*math.cos(a), 2.36*math.sin(a), 40), None, G, seg=6) for a in (.1, PI-.1)]+[box('ga', (.3, .3, .6), (2.36*math.cos(a), 2.36*math.sin(a), .1), None, O_, .04) for a in (.1, PI-.1)])
    n = 30; t = np.arange(n)/n*2*PI; s.clip('quieto', *glob(np.zeros((n, 3)), {}, s.esq)); return s
if __name__ == '__main__':
    for n in sys.argv[1:]: globals()[n]().exportar()
