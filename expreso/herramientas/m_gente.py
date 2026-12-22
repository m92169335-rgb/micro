import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
OUT, CUAL = sys.argv[1], sys.argv[2]
PIEL = '#e0ab87'
def persona(n, abrigo, pant, bota='#3a2618', piel=PIEL, pelo='#4a2f1d', gorro='boina', gcol='#5b4433', bufanda=None, falda=False, bigote=None, barba=None, esc=1, detalle='#d9a63c', mochila=None, lentes=False, chongo=False):
    N = lambda k: n+'_'+k; c = Pieza(n, (0, 0, .84))         # cadera
    c.bola((0, 0, .86), (.145, .175, .13), 'tela', pant)
    t = Pieza(N('torso'), (0, 0, .9), n)
    if falda: t.torno((0, 0, .34), (0, 0, 1), [(.0, .02), (.33, 0), (.335, .03), (.25, .4), (.19, .62), (.215, .85), (.19, 1.0), (.09, 1.09), (0, 1.1)], 22, 'tela', abrigo)
    else: t.torno((0, 0, .62), (0, 0, 1), [(.0, .03), (.245, 0), (.25, .03), (.215, .26), (.2, .36), (.225, .56), (.2, .72), (.1, .81), (0, .82)], 22, 'tela', abrigo)
    t.torno((0, 0, .95), (0, 0, 1), [(.2, 0), (.212, .01), (.212, .05), (.2, .06)], 22, 'cuero', '#4a2f1d') if not falda else None
    for i in range(3): t.bola((.2+.012*(i == 2), 0, 1.06+i*.1), .017, 'metal', detalle, 8)
    for s in (-1, 1): t.bola((0, s*.2, 1.34), (.09, .085, .09), 'tela', abrigo, 12); t.caja((.1, s*.1, 1.4), (.14, .12, .03), 'tela', abrigo, .012, (0, 25, s*20), 2)
    if bufanda: t.torno((0, 0, 1.38), (0, 0, 1), [(.09, 0), (.145, .02), (.15, .07), (.11, .12)], 18, 'tela', bufanda); t.caja((.2, .09, 1.24), (.035, .09, .3), 'tela', bufanda, .015, (0, -8, 0), 2); t.caja((.19, .09, 1.08), (.03, .09, .04), 'tela', '#f0e6d2', .01, (0, -8, 0))
    if mochila: t.caja((-.27, 0, 1.18), (.2, .32, .4), 'cuero', mochila, .06, seg=3); t.caja((-.38, 0, 1.12), (.06, .22, .18), 'cuero', mochila, .03, seg=2); t.cil((-.27, -.2, 1.43), (-.27, .2, 1.43), .065, mat='tela', col='#8f9a5c')
    if mochila: [t.tubo([(-.17, s*.12, 1.4), (.0, s*.13, 1.46), (.17, s*.13, 1.3), (.2, s*.14, 1.1)], .02, 6, 'cuero', mochila) for s in (-1, 1)]
    h = Pieza(N('cabeza'), (0, 0, 1.44), N('torso')); h.cil((0, 0, 1.38), (0, 0, 1.52), .065, seg=12, mat='piel', col=piel)
    h.bola((.0, 0, 1.63), (.158, .15, .178), 'piel', piel, 24); h.bola((.03, 0, 1.55), (.115, .11, .09), 'piel', piel, 18); h.bola((.168, 0, 1.6), (.036, .029, .033), 'piel', '#d3946f', 12)
    for s in (-1, 1):
        h.bola((.146, s*.057, 1.648), (.014, .021, .027), 'mate', '#f8f5f0', 10); h.bola((.157, s*.056, 1.648), (.008, .013, .018), 'ojo', '#2a1c14', 10); h.caja((.152, s*.06, 1.697), (.02, .052, .012), 'mate', pelo, .005, (s*-8, 0, 0)); h.bola((0, s*.15, 1.62), (.03, .02, .04), 'piel', piel, 10); h.bola((.122, s*.085, 1.585), (.028, .028, .022), 'piel', '#e08f76', 10)
        if lentes: h.torno((.166, s*.057, 1.647), (1, 0, 0), [(.033, 0), (.04, .004), (.033, .008), (.033, 0)], 16, 'metal', LAT, tapas=False); h.caja((.08, s*.12, 1.65), (.17, .006, .006), 'metal', LAT, 0, (0, 0, s*-24))
    if not bigote and not barba: h.caja((.146, 0, 1.545), (.012, .056, .01), 'mate', '#9c4f43', .004)
    if bigote: [h.bola((.152, s*.032, 1.567), (.024, .046, .018), 'pelo', bigote, 10, (s*14, 0, 0)) for s in (-1, 1)]
    if barba: h.bola((.05, 0, 1.52), (.125, .125, .11), 'pelo', barba, 16); h.bola((.075, 0, 1.45), (.085, .09, .1), 'pelo', barba, 14); [h.bola((.15, s*.035, 1.57), (.025, .05, .02), 'pelo', barba, 10, (s*14, 0, 0)) for s in (-1, 1)]
    h.bola((-.035, 0, 1.67), (.152, .162, .165), 'pelo', pelo, 18)
    if chongo: h.bola((-.17, 0, 1.68), .08, 'pelo', pelo, 14)
    if gorro == 'boina': h.torno((-.01, 0, 1.72), (-.12, 0, 1), [(.16, 0), (.205, .035), (.19, .085), (.1, .12), (0, .125)], 22, 'tela', gcol); h.prisma([(.1, -.12), (.2, -.09), (.235, 0), (.2, .09), (.1, .12)], 1.715, 1.735, 'z', 'tela', gcol, .006)
    if gorro == 'jefe': h.torno((-.005, 0, 1.72), (0, 0, 1), [(.165, 0), (.168, .07), (.21, .12), (.2, .145), (0, .15)], 24, 'tela', gcol); h.torno((-.005, 0, 1.735), (0, 0, 1), [(.17, 0), (.172, .035), (.168, .04)], 24, 'metal', LAT); h.prisma([(.1, -.13), (.2, -.1), (.24, 0), (.2, .1), (.1, .13)], 1.712, 1.728, 'z', 'mate', '#111111', .005); h.bola((.172, 0, 1.8), (.012, .03, .03), 'metal', LAT, 10)
    if gorro == 'lana': h.torno((-.01, 0, 1.7), (-.1, 0, 1), [(.165, 0), (.178, .01), (.178, .06), (.166, .07), (.15, .14), (.09, .2), (0, .22)], 22, 'tela', gcol); h.bola((-.04, 0, 1.94), .055, 'tela', '#f0e6d2', 12)
    if gorro == 'dama': h.torno((-.02, 0, 1.73), (-.15, 0, 1), [(.24, 0), (.245, .012), (.165, .03), (.155, .12), (.12, .15), (0, .155)], 24, 'tela', gcol); h.torno((-.02, 0, 1.75), (-.15, 0, 1), [(.17, 0), (.172, .035)], 24, 'tela', detalle)
    for s, L in ((-1, 'D'), (1, 'I')):
        b = Pieza(N('brazo'+L), (0, s*.215, 1.34), N('torso')); b.torno((0, s*.215, 1.36), (0, s*.09, -1), [(.0, -.02), (.068, .02), (.062, .15), (.055, .3), (0, .31)], 14, 'tela', abrigo)
        a = Pieza(N('ante'+L), (0, s*.243, 1.07), N('brazo'+L)); a.torno((0, s*.243, 1.09), (0, s*.03, -1), [(0, -.02), (.056, .01), (.05, .2), (.062, .21), (.062, .25), (.0, .25)], 14, 'tela', abrigo); a.bola((.01, s*.25, .82), (.046, .036, .055), 'tela', detalle if bufanda is None else bufanda, 12); a.bola((.04, s*.225, .84), (.02, .018, .03), 'tela', detalle if bufanda is None else bufanda, 8)
        p = Pieza(N('pierna'+L), (0, s*.09, .84), n); p.torno((0, s*.09, .86), (0, 0, -1), [(0, -.02), (.09, .02), (.078, .22), (.065, .42), (0, .43)], 14, 'tela', pant)
        q = Pieza(N('pant'+L), (0, s*.09, .46), N('pierna'+L)); q.torno((0, s*.09, .48), (0, 0, -1), [(0, -.02), (.066, .01), (.06, .16), (0, .17)], 14, 'tela', pant); q.torno((0, s*.09, .36), (0, 0, -1), [(.0, -.01), (.08, 0), (.082, .05), (.07, .07), (.066, .25), (.07, .3), (0, .3)], 14, 'cuero', bota); q.bola((.055, s*.09, .065), (.125, .065, .065), 'cuero', bota, 14); q.caja((.045, s*.09, .018), (.25, .12, .036), 'mate', '#17120e', .012)
LAT = '#d9a63c'
def gente():
    persona('heroe', '#2d4f7c', '#4a4038', gorro='boina', gcol='#6b5038', bufanda='#c8352c', mochila='#7a4e2a', pelo='#3a2417')
    persona('anselmo', '#1f2f4a', '#1a2233', gorro='jefe', gcol='#a3231d', bigote='#e6e2da', pelo='#d8d4cc', piel='#e2ac8b')
    persona('elsa', '#6d3350', '#3a2430', gorro='dama', gcol='#54283f', falda=True, pelo='#cfcac4', chongo=True, lentes=True, bufanda='#e9d7a6')
    persona('bruno', '#5d6b3a', '#3a3128', gorro='lana', gcol='#c9812e', barba='#7a4a26', pelo='#7a4a26')
    persona('nico', '#d9952b', '#2f4a63', gorro='lana', gcol='#2f6d8a', pelo='#8a5a2c', bufanda='#2f6d8a')
    persona('matteo', '#7c3a22', '#3b342c', gorro='lana', gcol='#4a5a6b', barba='#d5d0c8', pelo='#d5d0c8', bufanda='#4a5a6b')
    persona('vecina', '#3f6b5a', '#2f3a36', gorro='lana', gcol='#a3231d', falda=True, pelo='#6b3f22', bufanda='#e9d7a6')
    terminar(OUT+'/gente.glb', .35, 12, .6, 60)
def gentefr():
    persona('colette', '#2b3f6b', '#22304f', gorro='jefe', gcol='#5b4a8f', falda=True, pelo='#7a3b22', chongo=True, bufanda='#d9c6a0')
    persona('camille', '#c98a2f', '#3f5a7a', gorro='boina', gcol='#7a4fc0', pelo='#241a16', piel='#b9805a', bufanda='#7a4fc0', bota='#5a3a26')
    persona('emile', '#f0e8da', '#5b6a80', gorro='boina', gcol='#f0e8da', bigote='#5a3a22', pelo='#5a3a22', piel='#e6b595', detalle='#c2452f')
    persona('lucie', '#a78bc0', '#f0e6d2', gorro='dama', gcol='#e0c078', falda=True, pelo='#c98a45', detalle='#7a4fc0', piel='#eab898')
    persona('margot', '#7a5ca8', '#4a3a5a', gorro='dama', gcol='#d9bd7a', falda=True, pelo='#dcd8d2', chongo=True, lentes=True, detalle='#5b4a8f')
    persona('jacques', '#6b7a4a', '#5a4a36', gorro='dama', gcol='#a88a52', barba='#b8aea0', pelo='#b8aea0', piel='#cf9a76', detalle='#5a4a36')
    terminar(OUT+'/fr_gente.glb', .35, 12, .6, 60)
def viajeros():
    persona('rosa', '#c2504a', '#2e3b52', gorro='dama', gcol='#e0c078', falda=True, pelo='#3a2417', bufanda='#f0e2c0', piel='#d9a07a')
    persona('hugo', '#3b5f8a', '#6b5a44', gorro='boina', gcol='#3a3f45', bigote='#2b1d14', pelo='#2b1d14', piel='#c98f6a')
    persona('ines', '#4f8a6a', '#3a2f4a', gorro='lana', gcol='#e8b04a', pelo='#b5552a', mochila='#c8322c', bufanda='#e8b04a')
    persona('otto', '#7a6a58', '#33302c', gorro='lana', gcol='#a3231d', barba='#eeeae2', pelo='#eeeae2', bufanda='#2f6d8a')
    terminar(OUT+'/viajeros.glb', .35, 12, .6, 60)
def paisanos():
    """Gente que sale a saludar al tren."""
    persona('nina', '#d14f7a', '#3b4a6b', gorro='lana', gcol='#e8b04a', pelo='#5a3422', bufanda='#e8b04a')
    persona('nino', '#2d7ab8', '#4a4038', gorro='lana', gcol='#c8282f', pelo='#2b1d14', bufanda='#c8282f', piel='#c98f6a')
    persona('senor', '#4f6b3a', '#3a3128', gorro='boina', gcol='#6b5038', bigote='#8a7a68', pelo='#8a7a68')
    terminar(OUT+'/paisanos.glb', .35, 12, .6, 60)
def perro():
    BL, CA, NE = '#f3ede2', '#9c5427', '#2b1a12'; X = (0, 0, .55)
    def pel(p, n): 
        m = math.sin(p.x*7+1.4)+math.sin(p.y*6+p.x*3)*.4
        return CA if p.z > .47 and m > -.35 and p.x < .27 else BL
    c = Pieza('perro', X); c.organico([((.18, 0, .56), (.24, .185, .215), (0, 0, 0)), ((-.1, 0, .57), (.28, .175, .19), (0, 0, 0)), ((-.3, 0, .56), (.17, .165, .185), (0, 0, 0)), ((.33, 0, .66), (.16, .13, .17), (0, -35, 0)), ((.3, 0, .52), (.14, .13, .16), (0, 0, 0))], pel, .022, 1300)
    c.torno((.35, 0, .64), (.8, 0, .6), [(.135, -.03), (.152, -.025), (.152, .025), (.135, .03)], 20, 'cuero', '#a3231d'); c.torno((.47, -.1, .5), (0, 1, 0), [(0, 0), (.062, 0), (.078, .06), (.078, .14), (.062, .2), (0, .2)], 16, 'madera', '#8a5a34'); [c.torno((.47, y, .5), (0, 1, 0), [(.07, 0), (.082, .003), (.082, .02), (.07, .023)], 16, 'metal', LAT) for y in (-.07, .05)]
    h = Pieza('perro_cabeza', (.4, 0, .76), 'perro')
    def cab(p, n): 
        if p.x > .665 and p.z > .775: return NE
        if abs(p.y) < .035+max(0, p.x-.55)*.7 or p.x > .61 or p.z < .72: return BL
        return CA if abs(p.y) > .045 else BL
    h.organico([((.47, 0, .84), (.14, .125, .125), (0, 0, 0)), ((.58, 0, .79), (.11, .075, .07), (0, 8, 0)), ((.6, 0, .75), (.08, .085, .055), (0, 0, 0)), ((.41, 0, .77), (.11, .1, .12), (0, 0, 0))], cab, .016, 1100)
    h.bola((.69, 0, .82), (.024, .034, .024), 'ojo', '#120c0a', 10)
    for s in (-1, 1): h.bola((.575, s*.066, .878), .0175, 'ojo', '#1d120c', 10); h.bola((.45, s*.128, .84), (.07, .025, .1), 'pelo', '#6d3819', 12, (s*12, 15, 0))
    h.caja((.63, 0, .715), (.09, .05, .012), 'mate', '#d3616b', .006, (0, 14, 0), 2)
    q = Pieza('perro_cola', (-.44, 0, .62), 'perro'); q.organico([((-.5, 0, .6), (.1, .05, .05), (0, 30, 0)), ((-.6, 0, .54), (.11, .058, .055), (0, 20, 0)), ((-.71, 0, .53), (.1, .05, .05), (0, -20, 0))], lambda p, n: BL if p.x < -.68 else CA, .016, 260)
    for n, x, s in (('DI', .22, 1), ('DD', .22, -1), ('TI', -.3, 1), ('TD', -.3, -1)):
        p = Pieza('perro_'+n, (x, s*.105, .5), 'perro'); g = -.03 if n[0] == 'T' else 0; p.organico([((x+g*.3, s*.11, .44), (.09, .065, .13), (0, 0, 0)), ((x+g, s*.11, .24), (.055, .05, .17), (0, 0, 0)), ((x+g+.03, s*.11, .05), (.08, .058, .05), (0, 0, 0))], lambda p, no: CA if p.z > .42 and n[0] == 'T' else BL, .018, 300)
    terminar(OUT+'/perro.glb', .4, 12, .6, 180)
def vaca():
    def pel(p, n): return '#efe6da' if math.sin(p.x*4.2+.6)+math.sin(p.y*5+p.z*4) > .35 or p.z < .62 else '#7d4a2c'
    c = Pieza('vaca', (0, 0, 1)); c.organico([((.35, 0, 1.0), (.42, .3, .38), (0, 0, 0)), ((-.2, 0, 1.0), (.55, .34, .37), (0, 0, 0)), ((-.62, 0, 1.06), (.3, .29, .32), (0, 0, 0)), ((.75, 0, 1.2), (.3, .16, .22), (0, -30, 0))]+[((x, s*.18, .66), (.12, .1, .3), (0, 0, 0)) for x in (.42, -.62) for s in (-1, 1)]+[((x, s*.18, .3), (.062, .062, .3), (0, 0, 0)) for x in (.44, -.64) for s in (-1, 1)]+[((-.38, 0, .68), (.16, .14, .1), (0, 0, 0))], pel, .035, 2400)
    [c.cil((x, s*.18, 0), (x, s*.18, .09), .075, .065, 10, 'mate', '#2a1d14') for x in (.44, -.64) for s in (-1, 1)]; c.tubo([(-.9, 0, 1.25), (-.98, 0, 1.0), (-.96, 0, .6)], .022, 6, 'pelo', '#7d4a2c'); c.bola((-.96, 0, .52), (.04, .04, .1), 'pelo', '#efe6da', 8)
    h = Pieza('vaca_cabeza', (.9, 0, 1.32), 'vaca'); h.organico([((1.05, 0, 1.36), (.18, .14, .16), (0, 25, 0)), ((1.2, 0, 1.25), (.17, .1, .11), (0, 30, 0)), ((1.29, 0, 1.17), (.08, .1, .08), (0, 0, 0))], lambda p, n: '#e3b3a2' if p.x > 1.29 else ('#efe6da' if abs(p.y) < .05 or p.x > 1.2 else '#7d4a2c'), .022, 700)
    for s in (-1, 1): h.bola((1.13, s*.115, 1.4), .024, 'ojo', '#120c0a', 10); h.bola((.98, s*.21, 1.42), (.05, .11, .04), 'pelo', '#7d4a2c', 10, (s*-15, 0, 0)); h.tubo([(1.0, s*.09, 1.5), (1.0, s*.2, 1.56), (1.04, s*.24, 1.68)], .026, 8, 'mate', '#e8dcc2')
    c.torno((.86, 0, 1.2), (.7, 0, .7), [(.19, -.03), (.205, -.02), (.205, .02), (.19, .03)], 18, 'cuero', '#a3231d'); c.torno((.98, 0, 1.0), (0, 0, -1), [(0, -.02), (.05, 0), (.075, .1), (.1, .19), (.08, .19)], 16, 'metal', LAT); terminar(OUT+'/vaca.glb', .6, 12, .6, 180)
limpiar(); dict(paisanos=paisanos, viajeros=viajeros, gente=gente, gentefr=gentefr, perro=perro, vaca=vaca)[CUAL]()
