"""Lugares de Trece Meses: selva, aldea, Huế, oficina, avioneta y la casa de Laredo. Uso: python mundo.py <salida.glb>"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
SAL = sys.argv[1]
from build_models import *
from build_models import reset, finish, obj, box, cyl, ball, tube, loft, noise, bake_ao, join
reset(); R = random.Random(31); U = R.uniform; V3 = Vector; done = []
def ruta(name, pts, rad, color, n=10, jitter=.15, rough=0, flat=1):
    bm = bmesh.new(); prev = first = None; P = [V3(p) for p in pts]
    for i, p in enumerate(P):
        d = (P[min(i+1,len(P)-1)] - P[max(i-1,0)]).normalized(); a = d.cross(V3((0,1,0))); a = a.normalized() if a.length > .05 else V3((1,0,0)); b = d.cross(a)
        ring = []
        for k in range(n):
            t = 6.2832*k/n; q = 1 + rough*noise.noise(V3((math.cos(t)*1.7, math.sin(t)*1.7, i*.55))); ring.append(bm.verts.new(p + a*math.cos(t)*rad[i]*q + b*math.sin(t)*rad[i]*q*flat))
        if prev:
            for k in range(n): bm.faces.new((prev[k], prev[(k+1)%n], ring[(k+1)%n], ring[k]))
        else: first = ring
        prev = ring
    bm.faces.new(first[::-1]); bm.faces.new(prev); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); return finish(obj(name, bm), color, jitter)
def tint(o, fn):
    c = o.data.color_attributes['Col']
    for i, l in enumerate(o.data.loops):
        v = o.data.vertices[l.vertex_index].co; k = fn(v, c.data[i].color)
        if k: c.data[i].color = (*k[:3], 1)
def hoja(bm, base, d, L, W, droop, segs=5, fold=.25, tear=0):
    """Una hoja: tira curva con nervio al centro. Devuelve caras nuevas."""
    d = V3(d).normalized(); side = d.cross(V3((0,0,1))); side = side.normalized() if side.length > .01 else V3((1,0,0)); p = V3(base); prev = None; up = V3((0,0,1))
    for i in range(segs+1):
        t = i/segs; w = W*math.sin(math.pi*min(1,.10+t*.90))**.65*(1 if t < 1 else 0) ; dd = (d - up*droop*t*1.6).normalized()
        if i: p = p + dd*L/segs
        n = side.cross(dd); tj = tear*U(-.3,.3)
        row = [bm.verts.new(p + side*w*(1+tj) + n*w*fold), bm.verts.new(p), bm.verts.new(p - side*w*(1-tj) + n*w*fold)]
        if prev:
            for a in (0,1): bm.faces.new((prev[a], prev[a+1], row[a+1], row[a]))
        prev = row
def follaje(name, items, color, jitter=.45):
    bm = bmesh.new()
    for it in items: hoja(bm, *it)
    return finish(obj(name, bm), color, jitter)
def fin(name, parts, ao=.6, st=.75, sam=20, loc=(0,0,0)):
    o = join(name, parts, (0,0,0)); o.location = loc
    if ao: bake_ao([o], ao, st, sam)
    done.append(o); return o
MADERA, MOJADA = (.17,.115,.07), (.085,.062,.042); VERDE, VERDE2, SECO = (.055,.095,.030), (.085,.125,.040), (.20,.155,.075); PAJA = (.27,.215,.125); YESO = (.46,.40,.27); LADRILLO = (.24,.095,.055); TEJA = (.21,.085,.05); GRIS = (.20,.195,.18); CAL = (.52,.50,.44)
# ================= SELVA
def arbol(name, H, r, seed, copas):
    rr = random.Random(seed); bend = [V3((.35*noise.noise(V3((seed,i*.35,0))), .35*noise.noise(V3((seed,i*.35,9))), H*i/11)) for i in range(12)]; bend[0] = V3((0,0,-.3))
    P = [ruta('t', bend, [r*(1.9 if i == 0 else 1.25 if i == 1 else 1.0 - .045*i) for i in range(12)], (.115,.10,.075), 18, .5, .35)]
    for k in range(6):                                          # raíces tabulares
        a = 6.2832*k/6 + rr.uniform(-.3,.3); d = V3((math.cos(a),math.sin(a),0)); L = rr.uniform(.8,1.7); P.append(ruta('r', [d*r*.5+V3((0,0,1.3)), d*r*1.2+V3((0,0,.6)), d*(r+L*.45)+V3((0,0,.18)), d*(r+L)+V3((0,0,-.15))], [r*.35,r*.36,r*.26,.05], (.10,.088,.062), 9, .4, .3))
    top = bend[-1]; hj = []
    for k in range(9):
        a = rr.uniform(0,6.28); h = rr.uniform(.60,.98); b = bend[int(h*11)]; e = b + V3((math.cos(a)*rr.uniform(1.4,3.0), math.sin(a)*rr.uniform(1.4,3.0), rr.uniform(.7,1.9))); m = (b+e)/2 + V3((0,0,.25)); P.append(ruta('b', [b,m,e], [r*.36,r*.22,.03], (.095,.085,.06), 7, .3, .2))
        for _ in range(copas):
            c = e + V3((rr.gauss(0,.75), rr.gauss(0,.75), rr.gauss(.15,.42))); d = V3((rr.gauss(0,1), rr.gauss(0,1), rr.uniform(-.5,.5))); hj.append((c, d, rr.uniform(.30,.58), rr.uniform(.07,.13), rr.uniform(.2,.6), 2))
    for k in range(4):                                          # lianas
        a = rr.uniform(0,6.28); q = V3((math.cos(a)*rr.uniform(.5,1.8), math.sin(a)*rr.uniform(.5,1.8), H*.8)); P.append(ruta('l', [q, q+V3((.1,.05,-H*.25)), q+V3((-.05,.12,-H*.5)), q+V3((.04,0,-H*rr.uniform(.6,.78)))], [.014,.012,.012,.008], (.07,.075,.04), 5, .3))
    fin(name+'_tronco', P, 1.0, .7); fin(name+'_hojas', [follaje('h', hj, VERDE, .8)], 0)
arbol('Arbol_a', 9.5, .30, 3, 34); arbol('Arbol_b', 7.4, .19, 8, 30)
def banano(name, seed):
    rr = random.Random(seed); hs = []
    for k in range(9): a = k*2.4 + rr.uniform(-.2,.2); q = rr.uniform(.35,1.4); hs.append((V3((0,0,1.75+.05*k)), V3((math.cos(a),math.sin(a),q)), rr.uniform(1.3,2.0), rr.uniform(.20,.29), rr.uniform(.5,1.1), 11, .22, .5))
    a = follaje('h', hs, VERDE2, .35); fin(name+'_tronco', [ruta('t', [(0,0,-.1),(.02,0,.6),(0,.02,1.2),(.01,0,1.9)], [.13,.115,.095,.05], (.13,.135,.06), 12, .4, .2)] + [ruta('s', [(math.cos(q)*.10,math.sin(q)*.10,1.3),(math.cos(q)*.26,math.sin(q)*.26,1.0),(math.cos(q)*.24,math.sin(q)*.24,.45)], [.02,.05,.01], SECO, 6, .4, 0, .3) for q in (.5,2.6,4.7)], .5); fin(name+'_hojas', [a], .5, .5)
banano('Banano', 4)
rr = random.Random(17); cañas, bh = [], []
for k in range(15):
    a = rr.uniform(0,6.28); q = rr.uniform(0,.38); h = rr.uniform(4.2,6.6); d = V3((math.cos(a),math.sin(a),0)); pts = [d*q + d*(.9*(t/8)**2.4)*rr.uniform(.6,1.8) + V3((0,0,h*t/8-.1)) for t in range(9)]; cañas.append(ruta('c', pts, [.034*(1-.07*t) for t in range(9)], (.135,.145,.055) if k%4 else SECO, 7, .35))
    for t in range(3,9):
        for _ in range(5): bh.append((pts[t]+V3((rr.gauss(0,.12),rr.gauss(0,.12),rr.gauss(0,.2))), V3((rr.gauss(0,1),rr.gauss(0,1),rr.uniform(-.4,.5))), rr.uniform(.18,.34), rr.uniform(.013,.022), .6, 2))
fin('Bambu_tronco', cañas, .5); fin('Bambu_hojas', [follaje('h', bh, VERDE2, .6)], 0)
def helecho(name, seed, n, L):
    rr = random.Random(seed); hs = []
    for k in range(n):
        a = 6.2832*k/n + rr.uniform(-.2,.2); d = V3((math.cos(a),math.sin(a),rr.uniform(.9,1.6))).normalized(); p = V3((0,0,-.02)); LL = L*rr.uniform(.75,1.15); hs.append((p, d, LL, .012, 1.0, 7)); q = p.copy(); side = d.cross(V3((0,0,1))).normalized()
        for i in range(1,12):
            t = i/12; dd = (d - V3((0,0,1))*1.0*t*1.6).normalized(); q = q + dd*LL/12
            for s in (-1,1): hs.append((q, side*s + dd*.55 - V3((0,0,.15)), .22*L*math.sin(math.pi*(.12+.88*t))**.8+.02, .022*L*1.2, .35, 2))
    fin(name, [follaje('h', hs, VERDE2, .5)], .3, .55)
helecho('Helecho', 5, 11, .75)
hs = []; rr = random.Random(12)
for k in range(46): a = rr.uniform(0,6.28); h = rr.uniform(.1,.95); q = rr.uniform(.02,.30); hs.append((V3((math.cos(a)*q,math.sin(a)*q,h*.8)), V3((math.cos(a),math.sin(a),rr.uniform(.1,1.0))), rr.uniform(.22,.44), rr.uniform(.06,.12), rr.uniform(.5,1.0), 4))
fin('Arbusto', [follaje('h', hs, VERDE, .6)] + [ruta('r', [(0,0,-.05),(U(-.1,.1),U(-.1,.1),.4),(U(-.25,.25),U(-.25,.25),.85)], [.016,.012,.005], MADERA, 5) for _ in range(6)], .5, .7)
hs = []; rr = random.Random(77)
for k in range(60): a = rr.uniform(0,6.28); hs.append((V3((math.cos(a)*rr.uniform(0,.12),math.sin(a)*rr.uniform(0,.12),-.02)), V3((math.cos(a),math.sin(a),rr.uniform(1.6,4))), rr.uniform(.45,1.05), rr.uniform(.006,.012), rr.uniform(.3,.9), 4))
fin('Pasto_alto', [follaje('h', hs, (.10,.135,.045), .5)], .3, .6)
hs = []; rr = random.Random(78)
for k in range(40): a = rr.uniform(0,6.28); hs.append((V3((math.cos(a)*rr.uniform(0,.05),math.sin(a)*rr.uniform(0,.05),-.05)), V3((math.cos(a),math.sin(a),rr.uniform(2.5,6))), rr.uniform(.35,.62), rr.uniform(.004,.007), rr.uniform(.2,.6), 3))
fin('Arroz', [follaje('h', hs, (.13,.17,.045), .4)], .2, .5)
def palma(name, H, seed):
    rr = random.Random(seed); P = [(1.0*(t/9)**2*1.1, .2*math.sin(t*.5), H*t/9-.1) for t in range(10)]; tr = ruta('t', P, [.17 if t == 0 else .125-.004*t for t in range(10)], (.17,.15,.115), 11, .4, .12); top = V3(P[-1]); hs = []
    for k in range(17):
        a = k*2.4; d = V3((math.cos(a),math.sin(a),rr.uniform(.05,1.5))).normalized(); L = rr.uniform(1.9,2.6); q = top.copy(); hs.append((q, d, L, .022, .95, 8)); side = d.cross(V3((0,0,1))).normalized()
        for i in range(1,17):
            t = i/17; dd = (d - V3((0,0,1))*.95*t*1.6).normalized(); q = q + dd*L/17
            for s in (-1,1): hs.append((q, side*s + dd*.8 - V3((0,0,.35+.4*t)), .55*math.sin(math.pi*(.15+.85*t))**.7+.04, .017, .5, 2))
    fin(name+'_tronco', [tr] + [ball('c', .11, tuple(top+V3((math.cos(k)*.16,math.sin(k)*.16,-.15))), (.10,.12,.04), (1,1,1.15), 10, 8) for k in (0,2.1,4.2)], .5); fin(name+'_hojas', [follaje('h', hs, VERDE2, .4)], .4, .4)
palma('Palma', 6.8, 21)
# copas vistas desde el aire
def copa(name, seed, r, n):
    rr = random.Random(seed); hs = []
    for k in range(n):
        d = V3((rr.gauss(0,1),rr.gauss(0,1),abs(rr.gauss(0,.8))+.1)).normalized(); p = V3((d.x*r,d.y*r,d.z*r*.62+r*.25))*(1+.25*noise.noise(d*2.2+V3((seed,0,0)))); hs.append((p, d+V3((rr.gauss(0,.6),rr.gauss(0,.6),rr.uniform(-.2,.4))), rr.uniform(.9,1.7), rr.uniform(.28,.50), .5, 2))
    b = ball('b', r*.93, (0,0,r*.22), (.022,.038,.014), (1,1,.62), 14, 9, jitter=.5, shape=lambda v: v*(1+.22*noise.noise(v*.55+V3((seed,0,0))))); fin(name, [follaje('h', hs, VERDE, .7), b], 0)
copa('Copa_a', 2, 4.2, 230); copa('Copa_b', 6, 3.1, 170)
# ================= ALDEA
def tabla(size, loc, col=MADERA, rot=(0,0,0), b=.006): return box('t', size, loc, col, b, rot, jitter=.35)
def techo_paja(L, A, H, z0, seed):
    """Techo de palma a dos aguas, hecho de capas de hojas que caen."""
    rr = random.Random(seed); P = []; hs = []
    for s in (-1,1):
        n = 24; bm = bmesh.new(); g = []
        for i in range(n+1):
            row = []
            for j in range(9): t = j/8; row.append(bm.verts.new(((i/n-.5)*L, s*t*A, z0+H*(1-t) + .10*t*t - .05*noise.noise(V3((i*.4,j*.5,seed))) )))
            g.append(row)
        for i in range(n):
            for j in range(8): bm.faces.new((g[i][j],g[i+1][j],g[i+1][j+1],g[i][j+1]))
        P.append(finish(obj('te', bm), PAJA, .5)); slope = V3((0,s*A,-H)).normalized()
        for c in range(9):
            for k in range(int(L*15)): t = (c+rr.random()*.5)/9; hs.append((((rr.random()-.5)*(L+.15), s*(t*A), z0+H*(1-t)+.05), slope+V3((rr.gauss(0,.10),0,rr.uniform(.0,.12))), A/9*rr.uniform(1.5,2.4), rr.uniform(.018,.034), .10, 2, .1))
    for k in range(int(L*14)): hs.append((((rr.random()-.5)*L, rr.uniform(-.05,.05), z0+H+.05), V3((rr.gauss(0,.4),rr.choice((-1,1)),-.35)), .42, .03, .5, 3))
    P.append(follaje('p', hs, PAJA, .7)); return P
def pared_tejida(L, H, loc, ang, door=None, seed=0):
    """Estera de bambú trenzado sobre postes."""
    P = []; n = int(L/.16); rr = random.Random(seed)
    for i in range(n):
        x = -L/2 + (i+.5)*L/n
        if door and door[0] < x < door[1]: continue
        P.append(tabla((L/n*.94, .012+.008*(i%2), H*rr.uniform(.97,1.0)), (x, .006*(-1)**i, H/2), tuple(c*rr.uniform(.75,1.1) for c in (.24,.185,.105)), (0,rr.uniform(-.008,.008),0), .003))
    for z in (.12, H*.5, H*.93):
        if door: P += [ruta('h', [(-L/2,.03,z),(door[0],.03,z)], [.020,.020], (.17,.135,.075), 7), ruta('h', [(door[1],.03,z),(L/2,.03,z)], [.020,.020], (.17,.135,.075), 7)] 
        else: P.append(ruta('h', [(-L/2,.03,z),(L/2,.03,z)], [.022,.020], (.17,.135,.075), 7))
    o = join('w', P, (0,0,0)); o.rotation_euler.z = ang; o.location = loc; return o
def casa(name, L, W, H, seed, elev=.35):
    rr = random.Random(seed); P = [];
    for sx in (-1,0,1):
        for sy in (-1,1): P.append(ruta('p', [(sx*L*.47,sy*W*.47,-.3),(sx*L*.47+rr.uniform(-.03,.03),sy*W*.47,elev+H*.5),(sx*L*.47,sy*W*.47,elev+H+.12)], [.075,.066,.060], MOJADA, 9, .4, .15))
    for i in range(int(L/.17)): P.append(tabla((.16, W*.98, .035), (-L/2+(i+.5)*.17*L/(int(L/.17)*.17), 0, elev), tuple(c*rr.uniform(.7,1.15) for c in MADERA)))
    P += [pared_tejida(L*.95, H, (0,-W*.46,elev), 0, None, seed), pared_tejida(W*.92, H, (-L*.47,0,elev), math.pi/2, None, seed+1), pared_tejida(W*.92, H, (L*.47,0,elev), math.pi/2, None, seed+2), pared_tejida(L*.95, H, (0,W*.46,elev), 0, (-.55,.55), seed+3)]
    P += [ruta('v', [(-L*.56,sy*W*.47,elev+H+.06),(L*.56,sy*W*.47,elev+H+.06)], [.055,.050], MOJADA, 8) for sy in (-1,1)] + [tabla((1.0,.30,.05), (0,W*.60,elev*.48)), tabla((.9,.06,elev*.5), (0,W*.60,elev*.22))]
    fin(name+'_madera', P, .8, .8, 20); fin(name+'_paja', techo_paja(L*1.22, W*.80, H*.62, elev+H-.10, seed), .5, .6, 14)
casa('Casa_a', 5.2, 3.6, 2.05, 3); casa('Casa_b', 4.0, 3.2, 1.95, 9, .55)
# escuela: sin pared al frente
P = []
for sx in (-1,-.33,.33,1):
    for sy in (-1,1): P.append(ruta('p', [(sx*3.3,sy*2.1,-.3),(sx*3.3+U(-.03,.03),sy*2.1,1.3),(sx*3.3,sy*2.1,2.5)], [.075,.068,.062], MOJADA, 9, .4, .15))
P += [pared_tejida(6.5, 2.2, (0,-2.08,0), 0, None, 40), pared_tejida(4.0, 1.0, (-3.28,0,0), math.pi/2, None, 41), pared_tejida(4.0, 1.0, (3.28,0,0), math.pi/2, None, 42)] + [ruta('v', [(-3.9,sy*2.1,2.45),(3.9,sy*2.1,2.45)], [.055,.050], MOJADA, 8) for sy in (-1,1)]
fin('Escuela_madera', P, .8, .8); fin('Escuela_paja', techo_paja(8.0, 2.85, 1.35, 2.35, 44), .5, .6, 14)
fin('Pizarra', [box('b', (1.7,.03,.95), (0,0,1.35), (.028,.040,.032), .006)] + [tabla(s, l, MADERA) for s, l in (((1.84,.05,.06),(0,0,1.85)),((1.84,.06,.06),(0,.01,.86)),((.06,.05,1.0),(-.89,0,1.35)),((.06,.05,1.0),(.89,0,1.35)),((.05,.05,.95),(-.80,-.02,.42)),((.05,.05,.95),(.80,-.02,.42)))], .3)
fin('Banca', [tabla((1.7,.24,.04), (0,0,.40)), tabla((.05,.22,.40), (-.70,0,.20)), tabla((.05,.22,.40), (.70,0,.20)), tabla((1.4,.04,.06), (0,0,.18))], .3)
fin('Pupitre', [tabla((1.7,.36,.035), (0,0,.66)), tabla((.05,.30,.66), (-.74,0,.33)), tabla((.05,.30,.66), (.74,0,.33)), tabla((1.5,.03,.10), (0,-.14,.58)), box('l', (.17,.23,.012), (-.4,.02,.684), (.50,.46,.36), .002, (0,0,.2)), box('l', (.20,.15,.008), (.32,0,.682), (.05,.055,.06), .002, (0,0,-.3))], .3)
n = 40; bm = bmesh.new(); prev = None                                # sampán
for i in range(n+1):
    t = i/n*2-1; b = .56*(1-abs(t)**2.6)+.035; k = .02+.52*abs(t)**3.2; h = .34+.10*t*t; row = [bm.verts.new((b*x, t*2.6, k + h*(abs(x)**2.3))) for x in (-1,-.82,-.55,-.25,0,.25,.55,.82,1)]
    if prev:
        for a in range(8): bm.faces.new((prev[a],prev[a+1],row[a+1],row[a]))
    prev = row
hu = obj('hu', bm); m = hu.modifiers.new('s','SOLIDIFY'); m.thickness = .035; bpy.context.view_layer.update(); hu.data = bpy.data.meshes.new_from_object(hu.evaluated_get(bpy.context.evaluated_depsgraph_get())); hu.modifiers.clear(); finish(hu, (.105,.075,.048), .5)
fin('Barca', [hu] + [tabla((.98,.17,.025), (0,y,.30)) for y in (-1.3,-.4,.6,1.5)] + [ruta('re', [(.45,-1.6,.42),(.62,.4,.55),(.70,2.2,.70)], [.016,.016,.014], MADERA, 7), box('pa', (.14,.42,.02), (.62,-1.85,.40), MADERA, .008, (.1,0,-.1))], .5)
fin('Farol', [tube('ba', [(0,0,0,.055,.055),(0,0,.015,.062,.062),(0,0,.05,.058,.058),(0,0,.065,.030,.030)], (0,0,0), (.16,.13,.07), 20), tube('ch', [(0,0,.20,.046,.046),(0,0,.215,.040,.040),(0,0,.24,.020,.020)], (0,0,0), (.12,.10,.06), 20)] + [ruta('b', [(s*.055,0,.03),(s*.066,0,.12),(s*.05,0,.21),(0,0,.33)], [.003]*4, STEEL, 6) for s in (-1,1)] + [tube('v', [(0,0,.068,.028,.028),(0,0,.12,.043,.043),(0,0,.17,.036,.036),(0,0,.20,.028,.028)], (0,0,0), (.55,.42,.22), 18)], 0)
def ropa(x, w, h, col, kind):
    bm = bmesh.new(); g = []; N, M = 14, 14
    for i in range(N+1):
        row = []
        for j in range(M+1):
            u, v = i/N*2-1, j/M; ww = w*(1.0 if kind == 'sab' else (1.75 if v < .30 else 1)); row.append(bm.verts.new((x+u*ww/2, .045*math.sin(u*7+v*2)*v + .03*math.sin(u*3), 1.62 - .03*(1-u*u) - v*h*(1 if kind == 'sab' or abs(u)*ww < w or v < .3 else .30/max(v,.01)))))
        g.append(row)
    for i in range(N):
        for j in range(M): bm.faces.new((g[i][j],g[i+1][j],g[i+1][j+1],g[i][j+1]))
    return finish(obj('ro', bm), col, .12)
fin('Tendedero_tela', [ropa(-1.25,.44,.66,(.55,.52,.46),'cam'), ropa(-.35,.40,.60,(.30,.12,.10),'cam'), ropa(.50,.62,.90,(.50,.49,.45),'sab'), ropa(1.35,.30,.46,(.14,.22,.30),'cam')], .3, .5)
fin('Tendedero_palos', [ruta('p', [(s*2.05,0,-.2),(s*2.0,.02,1.0),(s*2.02,0,1.72)], [.035,.032,.028], (.17,.14,.075), 8, .3, .1) for s in (-1,1)] + [ruta('c', [(-2.02,0,1.68),(-1,0,1.63),(0,0,1.61),(1,0,1.63),(2.02,0,1.68)], [.005]*5, (.20,.17,.11), 5)], 0)
fin('Tinaja', [tube('t', [(0,0,0,.17,.17),(0,0,.12,.26,.26),(0,0,.36,.31,.31),(0,0,.56,.23,.23),(0,0,.62,.20,.20),(0,0,.66,.23,.23),(0,0,.665,.18,.18),(0,0,.50,.17,.17)], (0,0,0), (.15,.085,.05), 28, .35)], .4)
def cesta():
    P = [tube('c', [(0,0,0,.18,.18),(0,0,.04,.23,.23),(0,0,.16,.29,.29),(0,0,.19,.30,.30),(0,0,.17,.27,.27),(0,0,.06,.20,.20)], (0,0,0), (.25,.19,.10), 26, .5)]; rr = random.Random(3)
    for k in range(16): a = rr.uniform(0,6.28); q = rr.uniform(0,.17); P.append(loft('pz', [(-.10,.0,.004,.018),(-.07,0,.007,.022),(0,0,.018,.030),(.06,0,.010,.018),(.10,0,.004,.026)], (.24,.25,.24), 8, 1, .3)); P[-1].location = (math.cos(a)*q, math.sin(a)*q, .15+rr.uniform(0,.05)); P[-1].rotation_euler = (rr.uniform(-.2,.2),1.4,rr.uniform(0,6))
    return P
fin('Cesta', cesta(), .25)
P = [ruta('p', [(s*1.6,0,-.2),(s*1.6,0,1.9)], [.034,.028], (.16,.13,.075), 8, .3) for s in (-1,1)]            # red secándose
for i in range(23): x = -1.55+3.1*i/22; P.append(ruta('n', [(x,.0,1.80-.10*math.sin(i/22*math.pi)),(x+.03*math.sin(i),.06,1.1),(x*.97,.14,.42+.10*math.sin(i*1.3))], [.0035]*3, (.23,.21,.16), 4))
for j in range(11): z = .5+j*.12; P.append(ruta('n', [(-1.52,.10-.05*z,z),(0,.09,z-.08),(1.52,.10-.05*z,z)], [.0035]*3, (.23,.21,.16), 4))
fin('Red', P, 0)
fin('Muelle', [tabla((.17,2.4,.04), (-1.1+.19*i,U(-.03,.03),.50+U(-.01,.01)), tuple(c*U(.6,1.0) for c in MADERA)) for i in range(12)] + [ruta('p', [(x,y,-1.2),(x,y,.2),(x+.02,y,.86)], [.06,.055,.05], MOJADA, 8, .4, .15) for x in (-1.0,1.0) for y in (-1.05,1.05)], .5)
# ================= HUẾ
def fachada(name, L, H, holes, seed, broken=0, col=YESO, thick=.34, floor2=None, sills=True):
    """Muro con huecos, orilla rota, yeso caído y tizne. El frente mira a +y."""
    d = .125; nx, nz = round(L/d), round(H/d); bm = bmesh.new(); vs = {}; rr = random.Random(seed)
    def top(x): return H - broken*H*max(0, noise.noise(V3((x*.55, seed, 0)))*1.5 + .35*noise.noise(V3((x*2.3, seed, 3))) + .12) if broken else H
    def full(i, j):
        x, z = -L/2+(i+.5)*d, (j+.5)*d
        if z > top(x): return False
        for hx, hz, w, h in holes:
            jag = broken*.18*noise.noise(V3((x*3,z*3,seed)))
            if abs(x-hx) < w/2 + jag and hz < z < hz+h+jag: return False
        return not (broken and noise.noise(V3((x*.9,z*.9,seed+20))) > .62)
    def v(i, j, y):
        k = (i,j,y)
        if k not in vs:
            edge = sum(full(a,b) for a in (i-1,i) for b in (j-1,j) if 0 <= a < nx and 0 <= b < nz) < 4; q = .035*broken if edge and 0 < j else 0
            vs[k] = bm.verts.new((-L/2+i*d+rr.uniform(-q,q), y + .008*noise.noise(V3((i*.7,j*.7,y))), j*d+rr.uniform(-q,q)))
        return vs[k]
    F = {(i,j) for i in range(nx) for j in range(nz) if full(i,j)}; Y0, Y1 = -thick/2, thick/2
    for i, j in F:
        bm.faces.new((v(i,j,Y1),v(i,j+1,Y1),v(i+1,j+1,Y1),v(i+1,j,Y1))); bm.faces.new((v(i,j,Y0),v(i+1,j,Y0),v(i+1,j+1,Y0),v(i,j+1,Y0)))
        for di, dj, a, b in ((-1,0,(i,j),(i,j+1)),(1,0,(i+1,j+1),(i+1,j)),(0,-1,(i+1,j),(i,j)),(0,1,(i,j+1),(i+1,j+1))):
            if (i+di,j+dj) not in F: bm.faces.new((v(*a,Y0),v(*b,Y0),v(*b,Y1),v(*a,Y1)))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); w = finish(obj('f', bm), col, .15, smooth=False)
    def pinta(p, c):
        n1 = noise.noise(V3((p.x*.9,p.z*.9,seed+5)))+.5*noise.noise(V3((p.x*3.2,p.z*3.2,seed+6))); k = 1 - .45*max(0,1-p.z/.8) - .30*max(0,noise.noise(V3((p.x*4,p.z*.5,seed))))
        for hx, hz, ww, h in holes:
            if abs(p.x-hx) < ww*.7: k *= 1 - (.62*broken+.15)*max(0, 1-abs(p.z-hz-h-.25)/.9)
        if n1 > .62 - .55*broken: s = .75 + .35*(math.sin(p.z*42) > -.6)*(math.sin(p.x*21+(int(p.z*13.4)%2)*3) > -.8); return tuple(q*s*k for q in LADRILLO)
        return tuple(q*k for q in c[:3])
    tint(w, pinta); P = [w]
    if sills:
        for hx, hz, ww, h in holes:
            if hz > .3: P.append(box('s', (ww+.26,thick+.14,.07), (hx,.02,hz-.03), CAL, .012, (0,rr.uniform(-.01,.01),0)))
            if not broken or rr.random() < .5: P.append(box('d', (ww+.34,thick+.10,.13), (hx,.02,hz+h+.07), CAL, .012))
            if hz > .3 and rr.random() < .75:
                for s in (-1,1):
                    if rr.random() < .3: continue
                    an = rr.uniform(.2,1.3); P.append(join('ps', [tabla((ww/2,.03,.045), (0,0,z*h/11-h/2), (.10,.15,.12)) for z in range(12)] + [tabla((.05,.04,h), (q*(ww/4-.02),0,0), (.09,.135,.11)) for q in (-1,1)], (0,0,0))); P[-1].location = (hx+s*(ww/2+.18), thick/2+.10+.15*math.sin(an), hz+h/2); P[-1].rotation_euler = (0, rr.uniform(-.06,.06)*(1+3*broken), s*an*.4)
    if not broken: P.append(box('co', (L+.12,thick+.24,.16), (0,0,H+.02), CAL, .02)); P.append(box('co', (L+.06,thick+.12,.09), (0,0,H-.16), CAL, .015))
    P.append(box('zo', (L,thick+.08,.34), (0,0,.15), GRIS, .02)); return P
def tejas(L, A, z, h, seed, side=1):
    P = []; rr = random.Random(seed)
    for i in range(int(L/.21)):
        for j in range(5):
            if rr.random() < .06: continue
            q = ruta('t', [(0,0,0),(0,.42,-.42*h/A)], [.092,.105], tuple(c*rr.uniform(.6,1.25) for c in TEJA), 7, .3, 0, .55); q.location = (-L/2+(i+.5)*.21+rr.uniform(-.012,.012), side*(j*A/5), z+h*(1-j/5)); P.append(q)
    return P
V1 = [(-2.4,1.0,.95,1.45),(0,0,1.15,2.45),(2.4,1.0,.95,1.45),(-2.4,4.1,.95,1.55),(0,3.95,1.05,1.85),(2.4,4.1,.95,1.55)]
bal = [box('ba', (2.3,.85,.12), (0,.52,3.78), CAL, .015)] + [ruta('b', [(-1.05+.15*k,.90,3.84),(-1.05+.15*k,.90,4.62)], [.010,.010], (.05,.055,.05), 6) for k in range(15)] + [ruta('b', [(-1.10,.90,4.62),(1.10,.90,4.62)], [.020,.020], (.05,.055,.05), 7)]
fin('Fachada_a', fachada('f', 7.5, 6.5, V1, 3) + bal + tejas(7.6, 1.3, 6.55, .55, 4), .8, .75, 16)
fin('Fachada_b', fachada('f', 6.0, 4.25, [(-1.7,.9,1.0,1.4),(.35,0,1.2,2.4),(2.05,1.0,.8,1.3)], 8, 0, (.40,.42,.34)) + tejas(6.2, 1.5, 4.3, .75, 9), .8, .75, 16)
fin('Ruina_a', fachada('f', 7.5, 6.0, V1, 12, .62), .8, .75, 16); fin('Ruina_b', fachada('f', 6.0, 4.0, [(-1.6,.9,1.0,1.5),(1.0,0,1.3,2.5)], 19, .85, (.43,.36,.26)), .8, .75, 16)
fin('Barda', fachada('f', 5.0, 1.5, [], 23, .35, (.42,.38,.29), .28, sills=False), .5, .7, 16)
def escombro(name, r, n, seed):
    rr = random.Random(seed); P = [ball('m', r, (0,0,-r*.30), (.23,.19,.14), (1.25,1,.62), 30, 14, cut=None, jitter=.6, shape=lambda v: v*(1+.35*noise.noise(v*1.6/r+V3((seed,0,0)))))]
    for k in range(n):
        a = rr.uniform(0,6.28); q = r*1.25*rr.random()**.6; z = max(0,(1-(q/(r*1.25))**2))*r*.32; s = rr.uniform(.08,.34); P.append(box('b', (s,s*rr.uniform(.4,.9),s*rr.uniform(.25,.7)), (math.cos(a)*q,math.sin(a)*q*.85,z), rr.choice((LADRILLO,YESO,GRIS,(.30,.26,.19))), .012, (rr.uniform(-.8,.8),rr.uniform(-.8,.8),rr.uniform(0,3)), .85, .4))
    for k in range(5): a = rr.uniform(0,6.28); P.append(tabla((rr.uniform(.9,1.8),.10,.07), (math.cos(a)*r*.5,math.sin(a)*r*.4,r*.30), (.085,.06,.04), (rr.uniform(-.4,.4),rr.uniform(-.5,.5),a), .008))
    fin(name, P, .5, .8, 16)
escombro('Escombro_a', 1.5, 70, 5); escombro('Escombro_b', .8, 34, 6)
fin('Poste', [ruta('p', [(0,0,-.3),(.05,0,2.5),(.16,.03,6.6)], [.12,.105,.085], (.15,.12,.09), 11, .4, .08), tabla((1.5,.09,.10), (.15,0,6.1), MOJADA, (0,.06,0))] + [ruta('c', [(x,0,6.15),(x-1.5,.5,4.2),(x-1.9,.9,1.2),(x-2.6,1.2,.05)], [.012]*4, BLACK, 5) for x in (-.4,.6)] + [cyl('a', .03,.022,.09, (x,0,6.2), (.42,.44,.40), n=10) for x in (-.45,.05,.7)], .4)
def sac(x, y, z, r): 
    o = ball('s', .5, (0,0,0), SAND, (.62,.36,.20), 18, 12, jitter=.3, shape=lambda v: V3((v.x*(1-.10*abs(v.y)*3), v.y, v.z*(1 - .5*max(0,abs(v.x)-.22)*2) + .012*noise.noise(v*9)))); o.location = (x,y,z); o.rotation_euler = (U(-.06,.06),U(-.06,.06),r); return o
fin('Trinchera', [sac(-1.3+.52*i+(.26 if j%2 else 0)+U(-.03,.03), U(-.04,.04)+.02*j, .09+.155*j, U(-.12,.12)) for j in range(6) for i in range(6 if j%2 == 0 else 5)] + [sac(-1.1+.55*i, .34, .09, U(-.2,.2)) for i in range(4)], .4, .85)
gate = fachada('f', 11.0, 7.0, [(0,0,3.2,4.3)], 33, .10, (.30,.27,.21), 1.6, sills=False); fin('Puerta_ciudadela', gate + [box('t', (12.0,2.3,.45), (0,0,7.05), GRIS, .05), box('m', (5.2,1.9,2.2), (0,0,8.2), (.34,.24,.15), .04)] + [cyl('c', .14,.13,2.2, (x,1.05,8.2), (.24,.07,.045), n=14) for x in (-2.2,-.8,.8,2.2)] + [q for s in (-1,1) for q in tejas(6.8, 1.8, 9.3, 1.1, 50+s, s)], 1.2, .8, 16)
fin('Ciclotaxi', [ruta('r', [(math.cos(6.2832*k/24)*.33+x, y, .34+math.sin(6.2832*k/24)*.33) for k in range(25)], [.018]*25, BLACK, 7) for x, y in ((-.85,0),(.55,-.42),(.55,.42))] + [ruta('ra', [(x,y,.34),(x+math.cos(a)*.32,y,.34+math.sin(a)*.32)], [.003,.003], STEEL, 4) for x, y in ((-.85,0),(.55,-.42),(.55,.42)) for a in [6.2832*k/12 for k in range(12)]] + [ruta('c', p, [.016]*len(p), (.05,.09,.13), 7) for p in ([(-.85,0,.34),(-.55,0,.82),(-.1,0,.45),(-.85,0,.34)],[(-.55,0,.82),(-.50,0,1.0)],[(-.1,0,.45),(.55,-.42,.34)],[(-.1,0,.45),(.55,.42,.34)],[(-.1,0,.9),(-.1,0,.45)])] + [box('a', (.55,.72,.10), (.45,0,.55), (.20,.06,.05), .03), box('e', (.10,.72,.55), (.14,0,.84), (.20,.06,.05), .03, (0,-.18,0)), box('s', (.22,.12,.06), (-.52,0,1.03), BLACK, .02)], .4)
# ================= OFICINA
def cajon(x, z, w, h): return [box('c', (w,.022,h), (x,.012,z), (.135,.075,.04), .006), cyl('j', .010,.014,.03, (x,.035,z), BRASS, (math.pi/2,0,0), 12)]
fin('Escritorio', [box('t', (1.95,.95,.05), (0,0,.755), (.125,.068,.036), .012), box('ho', (.92,.60,.008), (0,-.08,.784), (.045,.075,.045), .003)] + [box('b', (.46,.82,.68), (s*.68,0,.39), (.115,.063,.034), .008) for s in (-1,1)] + [box('f', (.92,.03,.42), (0,.36,.54), (.115,.063,.034), .006)] + [box('z', (.48,.84,.06), (s*.68,0,.03), (.07,.04,.025), .006) for s in (-1,1)], .4)
def tel(name, col):
    b = ball('b', .5, (0,0,0), col, (.21,.20,.20), 28, 16, cut=0, jitter=.1, shape=lambda v: V3((v.x*(1.05 if v.z < .02 else 1), v.y*(1.1 if v.z < .02 else 1), v.z*(1.05 if v.y < 0 else .85)))); P = [b, cyl('d', .036,.034,.012, (0,.055,.066), (.40,.38,.32), (-.75,0,0), 24, .002), cyl('d2', .024,.024,.014, (0,.057,.069), BLACK, (-.75,0,0), 20, .002)]
    P += [box('h', (.016,.022,.030), (s*.052,-.018,.100), col, .004) for s in (-1,1)] + [ruta('au', [(-.105,-.018,.112),(-.075,-.018,.130),(0,-.018,.138),(.075,-.018,.130),(.105,-.018,.112)], [.018,.015,.0125,.015,.018], col, 14, .1)] + [cyl('q', .027,.022,.030, (s*.100,-.018,.100), col, n=20, bevel=.004) for s in (-1,1)]
    P.append(ruta('ca', [(-.10+.012*math.cos(k*1.1)-.0014*k,-.03-.0045*k+.012*math.sin(k*1.1)*0,.006+.010*(1+math.sin(k*1.1))) for k in range(46)], [.0028]*46, col, 5)); fin(name, P, .10, .7)
tel('Telefono_rojo', (.26,.022,.018)); tel('Telefono_negro', (.018,.018,.019)); tel('Telefono_verde', (.06,.085,.055))
fin('Lampara_mesa', [cyl('b', .085,.080,.022, (0,0,.011), BRASS, n=28, bevel=.004), ruta('t', [(0,0,.02),(0,0,.22),(0,.02,.33)], [.008,.007,.007], BRASS, 10), tube('p', [(0,.02,.33,.10,.06),(0,.02,.36,.12,.075),(0,.02,.395,.10,.055),(0,.02,.41,.03,.02)], (0,0,0), (.025,.11,.055), 28)], .2)
fin('Silla', [box('a', (.50,.48,.08), (0,0,.47), (.10,.045,.028), .03), box('r', (.48,.07,.58), (0,-.25,.84), (.10,.045,.028), .03, (.12,0,0)), cyl('e', .028,.028,.38, (0,0,.26), STEEL)] + [ruta('p', [(0,0,.10),(math.cos(a)*.28,math.sin(a)*.28,.05)], [.022,.018], STEEL, 8) for a in (0,1.257,2.513,3.77,5.027)], .3)
fin('Archivero', [box('a', (.46,.62,1.34), (0,0,.68), (.115,.125,.095), .008)] + [q for k in range(4) for q in (box('c', (.42,.02,.30), (0,.315,.20+.325*k), (.125,.135,.10), .006), box('j', (.12,.02,.018), (0,.34,.24+.325*k), STEEL, .004), box('e', (.09,.006,.045), (0,.328,.30+.325*k), PAPER, .002))], .3)
fin('Papeles', [box('p', (.215,.28,.004+.001*(k%3)), (U(-.02,.02),U(-.02,.02),.004*k), (.52,.48,.38), .0005, (0,0,U(-.12,.12)), 1, .08) for k in range(9)], 0)
fin('Cenicero', [tube('c', [(0,0,0,.055,.055),(0,0,.012,.070,.070),(0,0,.032,.072,.072),(0,0,.030,.058,.058),(0,0,.012,.045,.045)], (0,0,0), (.12,.10,.07), 26)] + [ruta('g', [(.02*k-.03,0,.022),(.05,.02*k-.02,.030)], [.004,.004], PAPER, 7) for k in range(3)], 0)
# ================= BIRD DOG: vista del piloto sin postes ni marco (mira a +y; el ojo está en el origen)
GR = (.075,.080,.070); DZ = -.235
P = [loft('nariz', [(.66,-.66,.36,.13),(.95,-.74,.35,.15),(1.30,-.84,.31,.17),(1.52,-.90,.23,.17),(1.60,-.92,.12,.10)], (.125,.130,.110), 40, .72)]
P += [box('linea', (.004,.60,.006), (s*.17,1.02,-.600), (.04,.042,.036), .001, (-.24,0,0)) for s in (-1,1)] + [box('ta', (.92,.05,.24), (0,.60,-.30+DZ), (.030,.031,.032), .02, (-.12,0,0)), box('vi', (.98,.20,.028), (0,.62,-.165+DZ), (.022,.022,.022), .013, (-.10,0,0))]
P += [cyl('to', .007,.007,.006, (-.40+.114*k,.585,-.149+DZ), (.10,.10,.09), (-.10,0,0), 10, .001) for k in range(8)]
for k, (x, z, r) in enumerate(((-.30,-.25,.043),(-.19,-.25,.043),(-.08,-.25,.043),(.03,-.25,.043),(-.30,-.355,.040),(-.19,-.355,.040),(-.08,-.355,.040),(.03,-.355,.040),(.16,-.26,.034),(.25,-.26,.034),(.34,-.26,.034),(.16,-.35,.034))):
    z += DZ; y = .572; P += [cyl('bz', r,r,.018, (x,y,z), (.05,.05,.05), (math.pi/2-.12,0,0), 26, .003), cyl('ca', r*.86,r*.86,.020, (x,y-.002,z), (.012,.012,.013), (math.pi/2-.12,0,0), 24), box('ag', (.0035,.003,r*.72), (x+math.sin(k*1.9)*r*.3,y-.014,z+math.cos(k*1.9)*r*.3), (.60,.58,.50), 0, (-.12,k*1.9,0))]
    for q in range(8): a = q*.7-2.4; P.append(box('ma', (.0028,.002,.008), (x+math.sin(a)*r*.72,y-.0135,z+math.cos(a)*r*.72), (.55,.53,.46), 0, (-.12,a,0)))
for s in (-1,1):                                                # bordes bajos de la cabina, a la altura de la cintura
    P += [ruta('bo', [(s*.46,.66,-.41),(s*.50,.40,-.42),(s*.515,.0,-.43),(s*.51,-.5,-.42),(s*.47,-.95,-.38)], [.022,.026,.027,.026,.022], (.045,.043,.038), 12, .25), box('lat', (.012,1.55,.50), (s*.515,-.15,-.69), GR, .005, (0,0,0), 1, .3)] + [box('cos', (.016,.03,.46), (s*.503,y,-.69), (.10,.105,.092), .003) for y in (-.55,-.15,.25)]
P += [ruta('pal', [(0,.30,-1.05),(0,.26,-.80),(0,.24,-.66)], [.014,.013,.013], STEEL, 10), ball('pu', .030, (0,.235,-.62), BLACK, (1,1,1.7), 16, 12), box('gu', (.05,.02,.12), (-.44,.30,-.52), STEEL, .006), ball('gb', .022, (-.40,.30,-.46), (.22,.03,.02), (1,1,1), 14, 10)]
fin('Cabina', P, .15, .75, 18)
fin('Avioneta', [loft('f', [(-4.3,.15,.05,.12),(-3.0,.10,.14,.20),(-1.2,.05,.34,.42),(0,.10,.40,.62),(.9,.0,.40,.50),(1.6,-.02,.34,.36),(1.9,-.02,.16,.18)], (.17,.175,.155), 26, .85), box('a', (10.6,1.45,.14), (0,.25,.74), (.17,.175,.155), .05), box('e', (3.1,.75,.06), (0,-4.0,.20), (.17,.175,.155), .02), box('d', (.06,.85,1.1), (0,-4.1,.72), (.17,.175,.155), .02)] + [cyl('r', .24,.24,.14, (s*.95,.75,-.95), BLACK, (0,math.pi/2,0), 20, .03) for s in (-1,1)] + [ruta('p', [(s*.35,.55,-.35),(s*.92,.75,-.95)], [.03,.03], GR, 8) for s in (-1,1)] + [ruta('m', [(s*.42,.4,-.25),(s*2.7,.3,.68)], [.03,.03], GR, 8) for s in (-1,1)], .8, .6)
# ================= LAREDO: la puerta de Elena
def tablas_pared(L, H): return [box('t', (L,.030,.128), (0,.006*(k%2),.06+k*.115), tuple(c*U(.92,1.05) for c in (.40,.37,.29)), .006, (.10,0,0), 1, .10) for k in range(int(H/.115))]
fac = [q for x, w in ((-1.95,2.8),(1.95,2.8)) for q in tablas_pared(w, 2.9)]
for i, q in enumerate(fac): q.location.x += -1.95 if i < len(fac)//2 else 1.95
arr = tablas_pared(1.1, .75)
for q in arr: q.location.z += 2.16
fin('Laredo_pared', fac + arr + [box('m', (.10,.09,2.22), (s*.52,.03,1.10), CAL, .008) for s in (-1,1)] + [box('m', (1.16,.09,.11), (0,.03,2.20), CAL, .008), box('p', (4.0,1.9,.12), (0,1.0,-.07), (.20,.15,.10), .01), box('e', (1.7,.34,.12), (0,2.08,-.20), (.20,.15,.10), .01), box('te', (7.0,2.3,.10), (0,.95,2.95), (.33,.30,.24), .01, (-.06,0,0))] + [box('c', (.11,.11,2.9), (s*1.85,1.85,1.38), CAL, .012) for s in (-1,1)] + [box('b', (.30,.09,.18), (.95,.06,1.35), (.055,.065,.075), .02), box('n', (.10,.012,.055), (.74,.045,1.62), BRASS, .003)] + [box('v', (.95,.05,1.15), (s*2.15,.02,1.45), (.40,.30,.15), .004) for s in (-1,1)] + [box('mv', s, l, CAL, .006) for q in (-1,1) for s, l in (((1.12,.08,.08),(q*2.15,.04,2.06)),((1.12,.12,.08),(q*2.15,.05,.84)),((.08,.08,1.2),(q*2.15-.53,.04,1.45)),((.08,.08,1.2),(q*2.15+.53,.04,1.45)),((.04,.07,1.15),(q*2.15,.035,1.45)))], .5, .75)
fin('Laredo_puerta', [box('p', (.94,.045,2.10), (.47,0,1.06), (.075,.12,.115), .006)] + [box('t', (.32,.02,h), (.47+s*.20,.024,z), (.062,.10,.098), .012) for s in (-1,1) for z, h in ((.45,.62),(1.30,.80))] + [ball('pe', .030, (.86,.055,1.02), BRASS, (1,1,1), 18, 12), cyl('pl', .034,.034,.006, (.86,.026,1.02), BRASS, (math.pi/2,0,0), 18)], .2, .6)
fin('Farol_porche', [box('b', (.09,.05,.14), (0,.02,0), BLACK, .008), ruta('g', [(0,.04,.03),(0,.13,.08),(0,.15,.0)], [.007]*3, BLACK, 8), tube('v', [(0,.15,-.17,.035,.035),(0,.15,-.10,.055,.055),(0,.15,-.02,.045,.045),(0,.15,.0,.02,.02)], (0,0,0), (.62,.50,.30), 18)], 0)
fin('Rocadora', [tabla((.55,.50,.035), (0,0,.42)), tabla((.55,.035,.70), (0,-.26,.80), MADERA, (.18,0,0))] + [ruta('r', [(s*.25,-.55,.12),(s*.25,-.2,.03),(s*.25,.2,.03),(s*.25,.50,.10)], [.02]*4, MADERA, 8) for s in (-1,1)] + [ruta('p', [(s*.25,y,.05),(s*.25,y,.62 if y > 0 else 1.15)], [.018,.018], MADERA, 8) for s in (-1,1) for y in (-.22,.22)] + [tabla((.06,.52,.03), (s*.27,0,.63)) for s in (-1,1)], .3)
for o in done: o.location = (0,0,0)
bpy.ops.export_scene.gltf(filepath=SAL, export_format='GLB', export_yup=True, export_apply=True, export_animations=False, export_materials='NONE', export_texcoords=False, export_vertex_color='ACTIVE')
print('\n'.join(f'{o.name} {len(o.data.polygons)}' for o in done)); print('total', sum(len(o.data.polygons) for o in done))
