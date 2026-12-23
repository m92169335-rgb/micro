# Palmeras y rocas del mapa, modeladas en Blender. Uso: m_plantas.py <carpeta>
from casa import *
from mathutils import noise
OUT = sys.argv[1]; limpiar()
def tronco(a, H, r0, r1, curva, col, D, anillos):
    n = anillos if D else 5; seg = 12 if D else 6; bm = bmesh.new(); A = []
    for i in range(n*2+1 if D else n+1):
        t = i/(n*2 if D else n); y = H*t; r = r0+(r1-r0)*t+(.35*r0*max(0, 1-t*9)); r *= 1.07 if D and i % 2 else .97; cx = curva*math.sin(t*1.5)
        A.append([bm.verts.new(G((cx+r*math.cos(q), y, r*math.sin(q)))) for q in (2*math.pi*k/seg for k in range(seg))])
    for p, q in zip(A, A[1:]):
        for k in range(seg): bm.faces.new([p[k], q[k], q[(k+1) % seg], p[(k+1) % seg]]).smooth = True
    a._mete(bm, 'corteza', col, .03, lambda c, nn: HM(col, .75+.4*noise.noise(V((c.x*3, c.y*3, c.z*5)))+.15)); return curva*math.sin(1.5)
def hoja_abanico(a, o, az_, el, L, col, D, seca=False):
    d = V((math.cos(az_)*math.cos(el), math.sin(az_)*math.cos(el), math.sin(el))); pc = o+d*L*.42; up = V((0, 0, 1)); lado = d.cross(up).normalized(); nor = lado.cross(d).normalized()
    a.cil(o, pc, .035, .02, 4 if D else 3, 'planta', '#7f8a4a' if not seca else '#8a6f47'); bm = bmesh.new(); n = 19 if D else 7
    for i in range(n):
        q = (i/(n-1)-.5)*3.7; e = (d*math.cos(q)+lado*math.sin(q)).normalized(); l = L*.62*(1-.18*abs(q)/1.85); w = l*(.085 if D else .2); s = e.cross(nor).normalized(); m = pc+e*l*.6+nor*.03; f = pc+e*l-up*l*(.3 if not seca else .5); v = [bm.verts.new(p) for p in (pc, m-s*w, f, m+s*w)]; bm.faces.new(v)
    a._mete(bm, 'planta', col, .14)
def hoja_pluma(a, o, az_, el, L, col, D):
    d = V((math.cos(az_), math.sin(az_), 0)); up = V((0, 0, 1)); lado = V((-d.y, d.x, 0)); n = 9 if D else 5; P_ = []
    for i in range(n+1): t = i/n; P_.append(o+d*(L*t*math.cos(el*(1-t*.5)))+up*(L*(math.sin(el)*t-.95*t**2.3)))
    if D: [a.cil(p, q, .03*(1-.8*i/n), .03*(1-.8*(i+1)/n), 4, 'planta', '#8a9450') for i, (p, q) in enumerate(zip(P_, P_[1:]))]
    bm = bmesh.new(); k = 30 if D else 8
    for i in range(2, k):
        t = i/k; x = t*n; j = min(n-1, int(x)); p = P_[j].lerp(P_[j+1], x-j); tg = (P_[j+1]-P_[j]).normalized(); l = L*.23*math.sin(math.pi*min(1, t*.9+.12))**.6
        for s in (-1, 1): e = (lado*s*.86+tg*.55-up*(.25+.35*t)).normalized(); w = tg*(l*.055 if D else l*.24); m = p+e*l*.45; bm.faces.new([bm.verts.new(q) for q in (p, m-w, p+e*l-up*l*.18, m+w)])
    a._mete(bm, 'planta', col, .16)
VE = ['#6f8f3a', '#5a7d30', '#7f9c48', '#4c6e2a']
for D in (True, False):
    rr.seed(4); a = Pieza('palma'+('' if D else '_l')); cx = tronco(a, 11, .23, .17, .5, '#8a7762', D, 34); o = V(G((cx, 11, 0)))
    for i in range(30 if D else 16): hoja_abanico(a, o+V((0, 0, rr.uniform(-.1, .35))), i*2.4, rr.uniform(-.45, 1.25), rr.uniform(1.9, 2.4), rr.choice(VE), D)
    for i in range(22 if D else 8): hoja_abanico(a, o+V((0, 0, -.35-i*.045*(1 if D else 2.5))), i*2.4, -1.25+rr.uniform(-.12, .16), 1.7, rr.choice(['#9a7f55', '#86693f', '#a88d62']), D, True)
    rr.seed(9); a = Pieza('palmaD'+('' if D else '_l')); cx = tronco(a, 7.6, .36, .3, .25, '#80664c', D, 26); o = V(G((cx, 7.7, 0)))
    if D: [a.cil(o+V((math.cos(i*2.4)*.3, math.sin(i*2.4)*.3, -1.5+i*.04)), o+V((math.cos(i*2.4)*.52, math.sin(i*2.4)*.52, -1.2+i*.04)), .07, .03, 5, 'corteza', '#8f7450') for i in range(38)]
    for i in range(38 if D else 18): el = 1.35-1.75*(i/(38 if D else 18))**1.1; hoja_pluma(a, o, i*2.4+rr.uniform(-.15, .15), el, rr.uniform(3.1, 3.7), rr.choice(VE), D)
    if D: [(a.cil(o, o+V((math.cos(q)*.7, math.sin(q)*.7, -.35)), .03, .02, 4, 'planta', '#c98a3a'), [a.bola(o+V((math.cos(q)*.7+rr.gauss(0, .1), math.sin(q)*.7+rr.gauss(0, .1), -.5-rr.random()*.5)), .045, 'planta', '#b5642a', 5) for _ in range(16)]) for q in (.5, 2.6, 4.4)]
def rama_pino(a, o, az_, L, col, D):
    d = V((math.cos(az_), math.sin(az_), 0)); s = V((-d.y, d.x, 0)); up = V((0, 0, 1)); n = 5 if D else 2; bm = bmesh.new(); f = lambda t: o+d*L*t-up*L*(.42*t-.16*t*t)
    for i in range(n):  # abanico de ramitas a cada lado
        t = i/n; u = min(1, (i+1.35)/n); w = L*.34*(1-t*.75)
        for k in (-1, 1): bm.faces.new([bm.verts.new(q) for q in (f(t), f(t)+s*k*w*.55+d*w*.45-up*w*.12, f(t)+s*k*w+d*w*.95-up*w*.42, f(u))])
    a._mete(bm, 'planta', col, .12)
for D in (True, False):
    rr.seed(6); a = Pieza('pino'+('' if D else '_l')); a.cil((0, 0, -.5), (0, 0, 7.8), .19, .03, 8 if D else 4, 'corteza', '#5d4735'); m = 17 if D else 7
    for i in range(m):
        t = i/(m-1); z = 1.1+6.5*t; k = (9 if D else 6)-(3 if t > .7 else 0)
        for j in range(k): rama_pino(a, V((0, 0, z+rr.uniform(-.1, .1))), j*6.283/k+i*1.9+rr.uniform(-.2, .2), (2.15*(1-t)**.85+.3)*rr.uniform(.82, 1.12), rr.choice(['#2f4d2c', '#3c5c33', '#28432a', '#486a3a']), D)
    a.cil((0, 0, 7.4), (0, 0, 8.4), .05, .0, 4, 'planta', '#486a3a')
for i, p in enumerate(Pieza.todas): p.o = V((i*30, 0, 0)); bmesh.ops.translate(p.bm, verts=p.bm.verts, vec=p.o); print(p.n, len(p.bm.faces))
terminar(OUT+'/ep_palmas.glb', 1.6, 8, .6, 60)
