"""LA CIUDAD CELESTIAL: nivel 3. Marfil, agua de sobra y silencio, encima de las nubes."""
from ciudad import *
from interiores import vitrina, calles, abrir, en, S, SOL_
import locales as LO
Z = Zona('celestial', 1400, 2, 51, piso=-400, nubes=-95, hora=8.2, nacer=[0, -70, 0, 1], cielo='alto', niebla=[.00012, .0005], nube=.22, limite=520, trozo=90, verLejos=120, brillo=.66)
R = Z.R; MA, OR = 'marfil|cfc6b4', 'bronce|c79a58'; LZ = 'fff0d0'
def plataforma(n, r, h):
    with grupo(n):
        lathe('p', [(0, 0), (r-3, 0), (r-3, .02), (r-1.2, .02), (r-.8, .5), (r, .5), (r+.6, -.6), (r-.5, -3), (r*.8, -7), (r*.5, -h*.55), (r*.2, -h*.86), (0, -h)], (0, 0, 0), None, MA, seg=84); ring('o', r+.5, .35, (0, 0, -.7), None, OR, seg=84, sec=8); ring('l', r-.2, .12, (0, 0, -3.4), None, f'luz|{LZ}|3', seg=84, sec=6)
        for i in range(12): a = i*PI/6; tube('n', [(r*.99*math.cos(a), r*.99*math.sin(a), -2.6), (r*.83*math.cos(a), r*.83*math.sin(a), -7.4), (r*.52*math.cos(a), r*.52*math.sin(a), -h*.57), (r*.2*math.cos(a), r*.2*math.sin(a), -h*.88)], .7, None, OR, sec=8)
        for q in np.arange(9, r-4, 9): ring('v', q, .09, (0, 0, .0), None, OR, seg=84, sec=5)
        lathe('mot', [(0, -h-6), (r*.09, -h-2), (r*.12, -h+3), (0, -h+4)], (0, 0, 0), None, 'luz|bfe8ff|2.5', seg=24)
    Z.solido(n, ('o', 0, 0, -8, 0, r+.3))
plataforma('pl0', 96, 60); plataforma('pl1', 56, 40); plataforma('pl2', 34, 26)
def petalo(n, H, w, k):        # torre de petalos de material ultraligero
    with grupo(n):
        for j in range(k):
            a0 = j*2*PI/k; P = []; F = []; N, M = 12, 34
            for m in range(M):
                t = m/(M-1); z = H*t*(1-.10*(j % 2)); an = 2*PI/k*.94*(1-.55*t**2); rr = w*(.86+.34*math.sin(t*PI*.9)-.62*t**2.2); gi = a0+t*.9
                for i in range(N+1): b = gi+(i/N-.5)*an; e = 1+.10*math.cos((i/N-.5)*PI); P.append((rr*e*math.cos(b), rr*e*math.sin(b), z))
            F = [(m*(N+1)+i, m*(N+1)+i+1, (m+1)*(N+1)+i+1, (m+1)*(N+1)+i) for m in range(M-1) for i in range(N)]; malla('pt', P, F, f'vent|cap|d3cab8|{LZ}' if j % 2 else MA, 50); [tube('f', [P[m*(N+1)+s] for m in range(0, M, 3)]+[P[(M-1)*(N+1)+s]], .28, None, OR, sec=6) for s in (0, N)]
        lathe('nu', [(w*.5, 0), (w*.5, H*.7), (w*.2, H*1.02), (.5, H*1.05), (.2, H*1.2), (0, H*1.2)], (0, 0, 0), None, f'vent|lam|cfdfe4|{LZ}', seg=26); lathe('bs', [(w*1.25, 0), (w*1.2, .6), (w*1.0, .8), (w*.98, 3), (w*.8, 3.2)], (0, 0, 0), None, MA, seg=40)
    Z.solido(n, ('o', 0, 0, 0, 40, w*1.1))
petalo('pet0', 170, 14, 5); petalo('pet1', 110, 10.5, 4); petalo('pet2', 66, 8, 3); petalo('pet3', 260, 19, 6)
def cosas():
    with grupo('puente'):
        L = 62; P = [(0, -L/2+L*i/12, 0) for i in range(13)]; box('t', (7, L+3, .6), (0, 0, -.3), None, MA, .12)
        for s in (-1, 1): tube('arco', [(s*3.6, -L/2, -.6), (s*4.4, -L/4, -5.5), (s*4.6, 0, -7.4), (s*4.4, L/4, -5.5), (s*3.6, L/2, -.6)], .5, None, OR); tube('ba', [(s*3.3, -L/2, 1.1), (s*3.3, 0, 1.1), (s*3.3, L/2, 1.1)], .07, None, OR); [box('vi', (.05, 4.6, .9), (s*3.3, y, .55), None, 'vidrio|d8eef2', .01) for y in np.arange(-L/2+2.6, L/2, 5.2)]; [barra((s*3.6, y, -.5), (s*4.45, y, -7.2+7*abs(y/(L/2))**2), .18, .18, OR) for y in np.linspace(-L/2+5, L/2-5, 9)]
    Z.solido('puente', ('c', 0, 0, -.8, 0, 7, 66), ('c', 3.3, 0, 0, 1.2, .15, 60), ('c', -3.3, 0, 0, 1.2, .15, 60))
    with grupo('estanque'):    # agua que nadie toma
        lathe('b', [(11.6, 0), (12, .1), (12, .55), (11.2, .6), (11.1, .4)], (0, 0, 0), None, MA, seg=64); cyl('a', 11.2, .1, (0, 0, .34), None, 'agua|4fb8c4', seg=56); lathe('f', [(1.6, .3), (.7, 1.4), (.5, 5), (3.2, 6.6), (3.4, 7), (2.9, 6.9), (0, 5.8)], (0, 0, 0), None, MA, seg=36); lathe('ag', [(0, 6.7), (3.3, 6.9), (3.65, 6.6), (3.9, 5), (4.1, .4)], (0, 0, 0), None, 'agua|7fd6de', seg=40); [lathe('nen', [(0, 0), (.7, .02), (.75, .06), (0, .05)], (r*math.cos(a), r*math.sin(a), .4), None, 'hoja|5c8a4a', seg=12) for a, r in ((.3, 8), (.6, 9), (2.4, 8.4), (4, 7.4), (4.2, 9), (5.4, 8.2))]
    Z.solido('estanque', ('o', 0, 0, 0, .55, 12), ('o', 0, 0, 0, 7, 3))
    with grupo('jardin'):      # cantero curvo
        N = 16; P = []; [P.extend([(r*math.cos(a), r*math.sin(a), z) for r, z in ((15, 0), (15, .7), (15.5, .7), (15.5, .55), (20.5, .55), (20.5, .7), (21, .7), (21, 0))]) for a in np.linspace(-.6, .6, N)]; F = [(i*8+k, i*8+k+1, (i+1)*8+k+1, (i+1)*8+k) for i in range(N-1) for k in range(7)]+[tuple(range(7, -1, -1)), tuple((N-1)*8+k for k in range(8))]; malla('c', P, F, MA, 30); q = random.Random(2)
        for _ in range(95): a, r = q.uniform(-.57, .57), q.uniform(15.7, 20.3); hoj(r*math.cos(a), r*math.sin(a), .6, q.uniform(.3, .75), 'hoja|'+q.choice(('6f9a5a', '5c8a4a', '8fb06a', 'e8c8d0', 'e8e0f0')))
    Z.solido('jardin', *[('c', 18*math.cos(a), 18*math.sin(a), 0, .7, 6, 5.4, math.degrees(a)) for a in (-.48, -.24, 0, .24, .48)])
    with grupo('cascada'):     # cae al vacio y nadie la recoge
        N = 9; P = []; [P.extend([(x, r, z-abs(x)*.05) for x in np.linspace(-5, 5, N)]) for r, z in ((-6, .5), (0, .45), (1.6, .1), (2.6, -2), (3.4, -8), (4.0, -30), (4.6, -90))]; malla('a', P, [(j*N+i, j*N+i+1, (j+1)*N+i+1, (j+1)*N+i) for j in range(6) for i in range(N-1)], 'agua|8fdce4', 60); [box('b', (.9, 8, 1), (s*5.4, -3, .5), None, MA, .15) for s in (-1, 1)]
    Z.solido('cascada', ('c', 5.4, -3, 0, 1, 1, 8), ('c', -5.4, -3, 0, 1, 1, 8), ('c', 0, -3, 0, .3, 10, 7))
    with grupo('pergola'):
        for i in range(7): a = i*PI/3.0+0; tube('p', [(7*math.cos(a), 7*math.sin(a), 0), (7.4*math.cos(a), 7.4*math.sin(a), 4), (5*math.cos(a), 5*math.sin(a), 7), (0, 0, 8.2)], .22, None, OR, sec=8) if i < 6 else None
        lathe('t', [(8.2, 4.8), (6, 6.6), (3, 7.8), (0, 8.4)], (0, 0, 0), None, 'vidrio|e0f0f0', seg=36); ring('a', 7.4, .16, (0, 0, 4.6), None, OR, seg=40, sec=6); [box('b', (3.4, .7, .5), (5*math.cos(a), 5*math.sin(a), .25), None, MA, .08, rot(0, 0, math.degrees(a)+90)) for a in (PI/6, PI*5/6, PI*1.5)]; lathe('l', [(0, 6.2), (.5, 6.6), (0, 7.1)], (0, 0, 0), None, f'luz|{LZ}|5', seg=16)
    Z.solido('pergola', *[('o', 7*math.cos(i*PI/3), 7*math.sin(i*PI/3), 0, 5, .35) for i in range(6)])
    with grupo('luz'): lathe('p', [(.4, 0), (.12, .4), (.07, 4), (0, 4)], (0, 0, 0), None, OR, seg=12); lathe('l', [(0, 3.8), (.32, 4.1), (.2, 4.7), (0, 5)], (0, 0, 0), None, f'luzn|{LZ}|9', seg=14)
    Z.solido('luz', ('o', 0, 0, 0, 5, .25))
    with grupo('nave'):        # transporte de la elite
        S = [(-4.4, .3, .25), (-3.4, 1.0, .7), (-1, 1.5, 1.0), (1.5, 1.45, .95), (3.6, .8, .6), (4.8, .15, .15)]; N = 18; P = [(w*math.cos(a), y, 1.6+h*math.sin(a)*(1 if math.sin(a) > 0 else .7)) for y, w, h in S for a in np.linspace(0, 2*PI, N+1)[:-1]]; malla('c', P, [(j*N+i, j*N+(i+1) % N, (j+1)*N+(i+1) % N, (j+1)*N+i) for j in range(5) for i in range(N)], 'porcelana|f0eadc', 60); ring('a', 2.7, .16, (0, 0, 1.4), None, OR, seg=40); ring('al', 2.5, .06, (0, 0, 1.3), None, 'luz|bfe8ff|4', seg=40); malla('v', [(p[0]*1.02, p[1], p[2]+.03) for p in [P[2*N+i] for i in range(2, 8)]+[P[3*N+i] for i in range(2, 8)]+[P[4*N+i] for i in range(2, 8)]], [(j*6+i, j*6+i+1, (j+1)*6+i+1, (j+1)*6+i) for j in range(2) for i in range(5)], 'laca', 60)
    Z.solido('nave', ('c', 0, 0, 0, 2.6, 3.6, 9))
    with grupo('estatua'):     # la gota: aqui la adoran, abajo la cuentan
        lathe('b', [(4, 0), (4, .6), (3, .7), (2.6, 2.4), (2.8, 2.7), (0, 2.7)], (0, 0, 0), None, MA, seg=40); lathe('g', [(0, 4), (3.4, 6), (4.4, 9.4), (3.2, 14), (1.2, 18.5), (0, 22)], (0, 0, 0), None, 'vidrio|a8e4ee', seg=48); lathe('ag', [(0, 4.3), (3.2, 6.2), (4.1, 9.4), (3.0, 13.6), (1.1, 17.6), (0, 20.6)], (0, 0, 0), None, 'agua|4fb8c4', seg=40); [ring('o', 5.2+i*.8, .16, (0, 0, 10), None, OR, seg=60, sec=8, M=rot(20+i*35, 10*i)) for i in range(3)]; text('SIEMPRE HABRA MAS', .5, None, OR, Matrix.Translation((0, -2.8, 1.5)) @ rot(80), .04)
    Z.solido('estatua', ('o', 0, 0, 0, 22, 3.8))
    with grupo('ancla'):       # los tallos llegan desde abajo
        lathe('t', [(26, -420), (22, -160), (24, -60), (36, -34), (50, -20)], (0, 0, 0), None, 'concreto|c8bda6', seg=48); [tube('r', [(30*math.cos(a), 30*math.sin(a), -420), (26*math.cos(a+.5), 26*math.sin(a+.5), -160), (30*math.cos(a+.8), 30*math.sin(a+.8), -56), (56*math.cos(a+.9), 56*math.sin(a+.9), -16)], 3, None, MA, sec=10) for a in np.linspace(0, 2*PI, 10)[:-1]]
cosas()
arbol('flor0', 3, 8, 2.8, 'hoja|efc6cf', .32, 12, 78, mat='madera'); arbol('flor1', 4, 6.5, 2.4, 'hoja|f0e6ee', .32, 11, 70, mat='madera'); arbol('sauce', 8, 9, 3, 'hoja|9fc07a', .32, 12, 80, mat='madera'); [Z.solido(n, ('o', 0, 0, 0, 5, .35)) for n in ('flor0', 'flor1', 'sauce')]
C, S_ = math.cos, math.sin; calles(Z, 'cel'); [vitrina(Z, f'vit{i}', i, 'cel') for i in range(5)]; [LO.TODOS[n](Z) for n in ('spa', 'museo', 'nube', 'galeria')]
def sector(r0, r1, a0, a1, z, mat, n=None):
    n = n or max(2, int((a1-a0)*r1/2.5)); A = np.linspace(a0, a1, n+1); malla('se', [(r*C(a), r*S_(a), z) for r in (r0, r1) for a in A], [(i, i+n+1, i+n+2, i+1) for i in range(n)], mat, 20)
def mosaico(n, R_, cortes, k):
    """Piso incrustado: petalos de piedra, canales de agua y prados."""
    with grupo(n):
        for r0, r1, tipo in cortes:
            for i in range(k):
                a, b = i*2*PI/k, (i+1)*2*PI/k; m = (a+b)/2
                if tipo == 'petalo': N = 10; malla('pe', [((r0+(r1-r0)*t)*C(m+s*(b-a)*.46*math.sin(t*PI)**.7), (r0+(r1-r0)*t)*S_(m+s*(b-a)*.46*math.sin(t*PI)**.7), .022) for t in np.linspace(0, 1, N+1) for s in (-1, 1)], [(j*2, j*2+2, j*2+3, j*2+1) for j in range(N)], ('porcelana|7fa8a4', 'piedra', 'concreto|b89a78')[i % 3], 20)
                elif tipo == 'agua': sector(r0, r1, a, b, .02, 'agua|4fb8c4')
                elif tipo == 'dama': sector(r0, (r0+r1)/2, a, b, .018, 'concreto|a89478' if i % 2 else 'porcelana|d8cdb8'); sector((r0+r1)/2, r1, a, b, .018, 'porcelana|d8cdb8' if i % 2 else 'concreto|a89478')
                elif tipo == 'prado' and i % 3 != 1: sector(r0, r1, a+.03, b-.03, .024, 'pasto')
        for r0, r1, tipo in cortes: [ring('v', r, .07, (0, 0, .02), None, OR, seg=84, sec=5) for r in (r0, r1)]
mosaico('mos0', 96, ((5, 14, 'petalo'), (22, 23.4, 'agua'), (24, 29, 'dama'), (66, 71, 'dama'), (72, 80, 'petalo'), (86.5, 92, 'prado')), 36); mosaico('mos1', 56, ((23, 28, 'dama'), (29, 38, 'petalo'), (49, 54, 'prado')), 24)
def adornos():
    q = random.Random(5)
    with grupo('aro'):         # escultura de aros
        lathe('b', [(1.4, 0), (1.4, .4), (1.1, .5), (0, .5)], (0, 0, 0), None, MA, seg=28); [ring('a', r, .09, (0, 0, 2.6), None, OR, seg=40, sec=7, M=rot(70+k*24, k*30)) for k, r in enumerate((2, 1.6, 1.15))]; lathe('g', [(0, -.5), (.34, -.25), (.36, .1), (.12, .5), (0, .75)], (0, 0, 2.6), None, 'luz|8fe4f4|2.5', seg=16)
    Z.solido('aro', ('o', 0, 0, 0, 4, 1.4))
    with grupo('seto'): box('m', (4, 1, .4), (0, 0, .2), None, MA, .05, seg=1); hojas(_HH, [((x, 0, .75), .55) for x in np.linspace(-1.6, 1.6, 6)], .24, 'hoja|5f8f52', 26); [hoj(q.uniform(-1.8, 1.8), q.uniform(-.3, .3), .95, .22, 'hoja|'+q.choice(('e8a0b0', 'f0e0ec', 'e8c070'))) for _ in range(7)]
    Z.solido('seto', ('c', 0, 0, 0, 1.2, 4, 1))
    with grupo('topiario'): lathe('m', [(0, 0), (.6, 0), (.75, .6), (.6, .75), (.5, .65), (0, .65)], (0, 0, 0), None, 'porcelana|e0d4bc', seg=20); cyl('t', .07, 1.8, (0, 0, 1.5), None, 'madera', seg=8); [hojas(_HH, [((0, 0, z), r)], .22, 'hoja|5a8a4c', n) for z, r, n in ((1.5, .75, 110), (2.7, .55, 80), (3.5, .36, 46))]
    Z.solido('topiario', ('o', 0, 0, 0, 2, .7))
    with grupo('asiento'): N = 12; malla('b', [(r*C(a), r*S_(a)-3, z) for a in np.linspace(.9, PI-.9, N) for r, z in ((3, 0), (3, .45), (3.6, .45), (3.6, 0), (3.6, .95), (3.75, .95), (3.75, 0))], [(j*7+k, j*7+k+1, (j+1)*7+k+1, (j+1)*7+k) for j in range(N-1) for k in (0, 1, 3, 4, 5)], MA, 30)
    Z.solido('asiento', ('c', 0, .3, 0, .9, 4, .9))
    with grupo('arco'): [tube('a', [(s*2.6, y, 0), (s*2.7, y, 2.6), (s*1.6, y, 4.3), (0, y, 4.8)], .08, None, OR, sec=7) for s in (-1, 1) for y in (-.6, .6)]; [hoj(2.7*C(a), q.uniform(-.5, .5), 2.2+2.6*S_(a), .5, 'hoja|'+q.choice(('6f9a5a', 'e8a8b8', 'f0e0ec', '8fb06a'))) for a in np.linspace(-.3, PI+.3, 22)]
    Z.solido('arco', ('c', 2.65, 0, 0, 3, .3, 1.4), ('c', -2.65, 0, 0, 3, .3, 1.4))
    with grupo('globo'): lathe('g', [(0, -1.6), (.6, -1.4), (1.7, 0), (1.9, 1.2), (1.2, 2.6), (0, 3)], (0, 0, 0), None, 'luz|ffe4b8|1.3', seg=18); [tube('c', [(.6*C(a), .6*S_(a), -1.4), (1.74*C(a), 1.74*S_(a), 0), (1.94*C(a), 1.94*S_(a), 1.2), (1.22*C(a), 1.22*S_(a), 2.6), (0, 0, 3.05)], .05, None, OR, sec=5) for a in np.linspace(0, 2*PI, 9)[:-1]]; tube('co', [(0, 0, -1.6), (.2, 0, -4), (0, 0, -6)], .03, None, OR, sec=5)
    with grupo('pista'): cyl('p', 7, .04, (0, 0, .02), None, 'concreto|8a8070', seg=48); ring('a', 6.4, .12, (0, 0, .03), None, OR, seg=56, sec=5); ring('l', 6.7, .06, (0, 0, .05), None, 'luz|bfe8ff|4', seg=56, sec=5); [box('h', sz, (x, 0, .05), None, 'porcelana|efe6d4', .01, seg=1) for sz, x in (((.5, 4, .02), -1.4), ((.5, 4, .02), 1.4), ((2.4, .5, .02), 0))]
_HH = random.Random(9); adornos(); Z.poner('mos0', 0, 0, 0); Z.poner('pl0', 0, 0, 0); Z.poner('ancla', 0, 0, 0); Z.poner('pet3', 0, 62, 0); Z.poner('estatua', 0, 0, 0); D = 96+59.5+56
[Z.poner('estanque', 44*C(a), 44*S_(a)-4, 0) for a in (PI, 0)]; [Z.poner('jardin', 0, 0, 0, g) for g in (45, 135, 225, 315)]; [Z.poner('jardin', 44*s, -4, 0, g, .95) for s in (-1, 1) for g in (90, 270)]
T5 = [('torres', -30), ('jardines', 30), ('torres2', 90), ('jardines2', 150), ('puerto', 210)]; POS = {}
for n, g in T5:
    a = math.radians(g); x, y = D*C(a), D*S_(a); POS[n] = (x, y)
    if n == 'torres2': continue
    Z.poner('puente', (96+30)*C(a), (96+30)*S_(a), .02, g-90); Z.poner('pl1', x, y, 0); Z.poner('mos1', x, y, 0); [Z.poner(R.choice(('seto', 'topiario', 'asiento', 'topiario')), x+46*C(b), y+46*S_(b), 0, math.degrees(b)-90) for b in np.linspace(0, 2*PI, 17)[:-1] if abs((b-a-PI+PI) % (2*PI)-PI) > .3]
    if n == 'torres': u, v = -C(a), -S_(a); abrir(Z, 'galeria', x+u*32-v*17, y+v*32+u*17, math.degrees(math.atan2(v, u)), 0)
    if n == 'torres': [Z.poner(q, x+r*C(b), y+r*S_(b), 0, R.uniform(0, 360)) for q, r, b in (('pet0', 14, a), ('pet1', 38, a+1.1), ('pet1', 38, a-1.1), ('pet2', 34, a+2.0), ('pet2', 34, a-2.0))]
    if n.startswith('jard'):
        n == 'jardines' and Z.poner('estanque', x, y, 0); [Z.poner('jardin', x, y, 0, k*90+g+45, 1.25) for k in range(4)] if n == 'jardines' else abrir(Z, 'spa', x, y, math.degrees(math.atan2(-x, y)), 0); [Z.poner(R.choice(('flor0', 'flor1', 'sauce')), x+r*C(b), y+r*S_(b), 0, R.uniform(0, 360), R.uniform(.9, 1.3)) for b, r in [(k*PI/8+.2, R.uniform(35, 48)) for k in range(16)] if abs((b-a-PI+PI) % (2*PI)-PI) > .3]; Z.poner('pergola', x+30*C(a), y+30*S_(a), 0)
        [Z.poner('cascada', x+(56-1)*C(a+q), y+(56-1)*S_(a+q), 0, math.degrees(a+q)-90) for q in (-.9, .9)]
    if n == 'puerto': [(Z.poner('nave', x+r*C(b), y+r*S_(b), 0, math.degrees(b)), Z.poner('pista', x+r*C(b), y+r*S_(b), .03, 0, .9)) for b, r in ((.3, 34), (1.3, 36), (2.4, 32), (3.6, 38), (5.0, 34))]; Z.poner('pet2', x, y, 0)
[Z.poner('cascada', 95*C(a), 95*S_(a), 0, math.degrees(a)-90) for a in (-PI/2-.35, -PI/2+.35, 1.1, 2.0)]
for k in range(36): a = k*PI/18; all(abs((a-math.radians(g)+PI) % (2*PI)-PI) > .1 for _, g in T5) and abs(a-1.5*PI) > .1 and not any(abs((a-c+PI) % (2*PI)-PI) < .22 for c in (0, PI, math.atan2(-44, -62), math.atan2(-44, 62))) and Z.poner('luz' if k % 2 else R.choice(('flor0', 'flor1')), 84*C(a), 84*S_(a), 0, R.uniform(0, 360), 1 if k % 2 else R.uniform(.8, 1.15))
[Z.poner('luz', x+50*C(b), y+50*S_(b), 0) for n, (x, y) in POS.items() if n != 'torres2' for b in np.linspace(0, 2*PI, 9)[:-1]+.4]; [Z.poner('pergola', s*30, -52, 0) for s in (-1, 1)]; [Z.poner('pet1', s*66, 34, 0, 40*s) for s in (-1, 1)]; abrir(Z, 'museo', -62, -42, 78, 0); abrir(Z, 'nube', 62, -42, -78, 0)
for s in (0, PI):              # las dos calles de boutiques
    for k in range(-2, 3): a = s+k*.122; Z.poner(f'vit{(k+2+(s > 0)*2) % 5}', 82*C(a), 82*S_(a), 0, math.degrees(a)-90)
    [Z.poner('terraza', 73*C(s+k), 73*S_(s+k), 0, math.degrees(s+k)-90) for k in (-.16, .16)]
[Z.poner('arco', 0, y, 0) for y in (-62, -48, -34)]; [Z.poner('seto', s*6, y, 0, 90) for s in (-1, 1) for y in (-58, -52.5, -43.5, -38)]; [Z.poner('aro', s*11, -30, 0, 40*s) for s in (-1, 1)]; [Z.poner('topiario', 31*C(a), 31*S_(a), 0) for a in np.linspace(0, 2*PI, 17)[:-1]+.2 if S_(a) > -.8 and abs(C(a)) < .55]
[Z.poner('asiento', 25.5*C(a), 25.5*S_(a), 0, math.degrees(a)-90) for a in (.0, PI/2-.55, PI/2+.55, PI, -PI/2-.6, -PI/2+.6)]; Z.poner('pista', 22, -72, .03); Z.poner('pista', -20, -74, .03, 0, 1.1)
for _ in range(46): a = R.uniform(0, 2*PI); d = R.uniform(30, 260); Z.poner('globo', d*C(a), d*S_(a), R.uniform(24, 70), 0, R.uniform(.7, 1.5))
[Z.poner('pet2', s*44, 56, 0, 70*s) for s in (-1, 1)]
for _ in range(44):            # el resto de la ciudad, hasta el horizonte
    a = R.uniform(0, 2*PI); d = R.uniform(420, 2300); x, y, z, e = d*C(a), d*S_(a), R.uniform(-45, 90), R.uniform(.8, 2.0); Z.poner(R.choice(('pl1', 'pl2', 'pl1')), x, y, z, 0, e); [Z.poner(R.choice(('pet0', 'pet1', 'pet2', 'pet1')), x+R.uniform(-24, 24)*e, y+R.uniform(-24, 24)*e, z, R.uniform(0, 360), e*R.uniform(.7, 1.2)) for _ in range(R.randrange(2, 5))]
for _ in range(16): a = R.uniform(0, 2*PI); d = R.uniform(120, 380); Z.poner('nave', d*C(a), d*S_(a), R.uniform(25, 80), R.uniform(0, 360), 1.4)
Z.lugar('gota', 'La Gota Eterna', 'Allá abajo cuentan cada gota. Aquí le hicieron una estatua.', 0, -8, 13, 0); Z.lugar('jardines', 'Los jardines de adorno', 'Esta cascada le daría de beber a diez mil. Cae sobre las nubes.', *POS['jardines'], 30, 0); Z.lugar('puerto', 'El puerto de naves', 'Casi nadie de aquí ha pisado el suelo.', *POS['puerto'], 30, 0); Z.lugar('torres', 'Las torres de pétalos', 'Más ligeras que el papel. Más duras que la culpa.', *POS['torres'], 26, 0); Z.lugar('mirador', 'El mirador del sur', 'Desde aquí no se ve a nadie. Por eso les gusta.', 0, -88, 10, 0)
Z.exportar(((-270, -200, 1.2), (270, 200, 50), (44, 34, 5)), 16)
