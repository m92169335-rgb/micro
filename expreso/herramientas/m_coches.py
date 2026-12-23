# Coches de Sin Fronteras y la vuelta al mundo, modelados en Blender. Uso: python m_coches.py <salida> [sedan,taxi,…]
# La carrocería es una sola piel: cada corte transversal (x) va de los bajos al techo; la rueda recorta el borde inferior.
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
from math import sin, cos, pi, sqrt, exp
import numpy as np
OUT, QUE = sys.argv[1], (sys.argv[2].split(',') if len(sys.argv) > 2 else None)
def ambos(f): f(1); f(-1)
def cur(P):
    """Curva suave (monótona) por puntos (x, valor)."""
    X = [p[0] for p in P]; Y = [p[1] for p in P]; n = len(X); d = [(Y[i+1]-Y[i])/(X[i+1]-X[i]) for i in range(n-1)]
    m = [d[0]]+[0 if d[i-1]*d[i] <= 0 else 2*d[i-1]*d[i]/(d[i-1]+d[i]) for i in range(1, n-1)]+[d[-1]]
    def f(x):
        if x <= X[0]: return Y[0]
        if x >= X[-1]: return Y[-1]
        i = max(k for k in range(n-1) if X[k] <= x); h = X[i+1]-X[i]; t = (x-X[i])/h
        return (2*t**3-3*t*t+1)*Y[i]+(t**3-2*t*t+t)*h*m[i]+(-2*t**3+3*t*t)*Y[i+1]+(t**3-t*t)*h*m[i+1]
    return f
MAT = {'cuero': 'mate', 'tela': 'mate', 'laca2': 'mate', 'foco': 'faroB', 'cristal': 'metal'}
_m0 = Pieza._mete
def _mete(s, bm, mat, col, var=.05, fn=None): return _m0(s, bm, {'metal': 'mate', 'faroB': 'mate', 'faroR': 'mate', 'neonA': 'neonA', 'neonR': 'neonR', 'vidrioC': 'mate', 'cristal': 'mate'}.get(mat, MAT.get(mat, mat)) if s.n.endswith('_m') else MAT.get(mat, mat) if not (mat == 'cristal' and s.n.endswith('_l')) else mat, col, var, fn)
Pieza._mete = _mete
class Auto:
    def __init__(s, n, det=1, **k):
        s.n, s.det = n, det; s.__dict__.update(k); s.p = Pieza(n if det == 1 else n+('_m' if det < 0 else '_l')); s.fino = det == 1; det = s.det = det == 1; s.min = not s.fino and s.p.n.endswith('_m'); s.fB, s.fW, s.fT = cur(s.hombro), cur(s.ancho), cur(s.techo); s.x0, s.x1 = s.hombro[0][0], s.hombro[-1][0]; s.piel()
    def bajo(s, x, lado=0):
        z = s.zb
        for xr in s.ejes:
            a = s.ra; d = x-xr
            if abs(d) < a-1e-6 or (abs(abs(d)-a) < 1e-6 and lado == (-1 if d > 0 else 1)): z = max(z, s.r+sqrt(max(0, a*a-d*d)))
        return z
    def Y(s, x, z, w, b):
        t = (z-s.zb)/(b-s.zb); y = w*(1-.10*max(0, .42-t)**1.6*3-.085*max(0, t-.55)**2*5)
        y += .012*(1/(1+exp(-(t-.60)*42))-1)*(1 if t < .9 else 1)  # línea de carácter
        for xr in s.ejes: y += s.salpica*exp(-((sqrt((x-xr)**2+(z-s.r)**2)-s.ra)/.13)**2)
        return y
    def corte(s, x, lado, enc):
        """Mitad izquierda del corte: lista de puntos y sus zonas."""
        b, w, H = s.fB(x), s.fW(x)-enc, s.fT(x); h = max(0, H-b) if s.techo[0][0] < x < s.techo[-1][0] else 0; zb = s.bajo(x, lado)+enc*.7; b2 = b-enc; P = []
        nl = 9 if s.det else 2 if s.min else 3
        for i in range(nl+1): z = zb+(b2-.02-zb)*i/nl; P.append((s.Y(x, z, w, b), z))
        wb = P[-1][0]-.028; P.append((wb+.012, b2-.004)); P.append((wb, b2+.004)); k = min(1, h/(s.alto-s.fB(0))); wt = wb-(s.cierra)*k; r = .075*min(1, h/.25)
        for t in s.vv: P.append((wb+(wt-wb)*t*(1-.10*(1-t)), b2+.004+(h-r)*t))
        for a in ((30, 60) if s.det else () if s.min else (45,)): a = math.radians(a); P.append((wt-r*(1-cos(a)), b2+.004+h-r+r*sin(a)))
        we = wt-r; cr = s.corona*(1 if k > .02 else .75)
        for t in s.vt: P.append((we*(1-t), b2+.004+h+cr*(1-(1-t)**2)))
        return P
    def dobla(s, x, y): # nariz y cola curvas vistas desde arriba
        q = min(1, abs(y)/s.fW(0)); a = max(0, (x-s.x1+1.3)/1.3); c = max(0, (s.x0+.9-x)/.9); return x-s.cn*a*q**2.6+s.cc*c*q**2.8-s.cp*q*q*(1 if s.par[1]-.05 < x < s.par[0]+.05 else 0)*0
    def piel(s):
        D = s.det; X = {s.x0+.10, s.x1-.10}
        for a, b, c, d in s.vent: X |= {a, b, a-.022, b+.022} if D else {a, b}
        X |= {s.par[0], s.par[1], s.med[0], s.med[1]}|({s.par[0]+.03, s.par[1]-.05, s.med[0]+.05, s.med[1]-.03} if D else set()); paso = .13 if D else 1.6 if s.min else .55; L = []
        for x in s.ejes: X |= {x+s.ra*cos(pi*i/(14 if D else 2 if s.min else 4)) for i in range((14 if D else 2 if s.min else 4)+1)}
        t = s.x0+.10
        while t < s.x1-.1:
            if all(abs(t-q) > paso*.45 for q in X): X.add(t)
            t += paso
        for x in sorted(X):
            if L and x-L[-1] < 1e-4: continue
            L.append(x)
        s.vv = [.07, .11, .9, .94, 1] if D else [.09, .92, 1]; s.vt = [.0, .06, .22, .45, .72, 1] if D else [0, 1] if s.min else [0, .5, 1]
        est = []; e = .10
        for a in ((80, 55, 30) if D else () if s.min else (60,)): a = math.radians(a); est.append((s.x0+e-e*sin(a), 0, e*(1-cos(a))))
        for x in L:
            borde = any(abs(abs(x-q)-s.ra) < 1e-5 for q in s.ejes)
            if borde: izq = any(abs(x-(q-s.ra)) < 1e-5 for q in s.ejes); est += [(x, 0, 0), (x, 1 if izq else -1, 0)] if False else ([(x, 0, 0), (x, 9, 0)] if izq else [(x, 9, 0), (x, 0, 0)])
            else: est.append((x, 0, 0))
        for a in ((30, 55, 80) if D else () if s.min else (60,)): a = math.radians(a); est.append((s.x1-e+e*sin(a), 0, e*(1-cos(a))))
        def corte(x, l, c):
            if l == 9:
                f = s.bajo; s.bajo = lambda *_: s.r+.0; P = s.corte(x, 0, c); s.bajo = f; return P
            return s.corte(x, 0, c)
        C = [(x, corte(x, l, c)) for x, l, c in est]; n = len(C[0][1]); nl = 9 if D else 2 if s.min else 3; iV = nl+3; nv = len(s.vv); iC = iV+nv; iT = iC+(2 if D else 0 if s.min else 1)
        caras = {}
        def zona(xa, xb, j):
            x = (xa+xb)/2
            if xb-xa < 1e-6: return 'laca', '#ffffff'
            if iV-1 <= j < iV+nv-1: # costado de la cabina
                i = j-(iV-1); 
                for a, b, c, d in s.vent:
                    if a < x < b and (1 < i < 3 if D else i == 1): return 'vidrioC' if D else 'cristal', '#0f161c'
                    if D and a-.03 < x < b+.03 and 0 < i < 4: return 'mate', '#0d0f11'
            if j >= iT-1+(1 if D else 0):
                if s.par[1] < x < s.par[0] or s.med[0] < x < s.med[1]:
                    return ('mate', '#0d0f11') if D and j == iT else ('vidrioC' if D else 'cristal', '#0f161c')
                if D and (s.par[0] < x < s.par[0]+.03 or s.par[1]-.05 < x < s.par[1] or s.med[0] < x < s.med[0]+.05 or s.med[1]-.03 < x < s.med[1]): return 'mate', '#0d0f11'
            if j == 0 and D: return 'mate', '#15171a'
            return 'laca', '#ffffff'
        for (xa, A), (xb, B) in zip(C, C[1:]):
            for j in range(n-1):
                f = [(xa, *A[j]), (xb, *B[j]), (xb, *B[j+1]), (xa, *A[j+1])]; caras.setdefault(zona(xa, xb, j), []).append(f)
        for (x, P), sg in ((C[0], -1), (C[-1], 1)): # tapas: anillos hacia el centro
            P = [(0, P[0][1])]+P; zc = (P[0][1]+P[-1][1])/2; ks = [1, .97, .8, .55, .28, 0] if D else [1, 0]
            for ka, kb, i in zip(ks, ks[1:], range(9)):
                xa, xb = x+sg*(.012*(1-ka)**.5), x+sg*(.012*(1-kb)**.5)
                for j in range(n):
                    q = lambda p, k, X: (X, p[0]*k, zc+(p[1]-zc)*k); f = [q(P[j], ka, xa), q(P[j+1], ka, xa), q(P[j+1], kb, xb), q(P[j], kb, xb)]; caras.setdefault(('laca', '#ffffff'), []).append(f if sg < 0 else f[::-1])
            f = [(x, 0, P[-1][1]), (x, 0, zc), (x, 0, P[0][1])]; 
            for j, (za, zb) in enumerate([(P[0], (0, P[0][1]))]): pass
        todo = bmesh.new()
        for (m, c), F in caras.items():
            bm = bmesh.new()
            for f in F:
                for sg in (1, -1):
                    v = [bm.verts.new((s.dobla(x, y), sg*y, z)) for x, y, z in f]
                    try: bm.faces.new(v if sg < 0 else v[::-1])
                    except ValueError: pass
            bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-4); bmesh.ops.dissolve_degenerate(bm, dist=1e-4, edges=bm.edges)
            for f in bm.faces: f.smooth = True
            me = bpy.data.meshes.new('t'); bm.to_mesh(me); todo.from_mesh(me); s.p._mete(bm, m, c, 0)
        s.arbol = BVHTree.FromBMesh(todo); s.todo = todo; bmesh.ops.remove_doubles(s.p.bm, verts=s.p.bm.verts, dist=1e-4)
        s.p.bm.normal_update()
    def golpe(s, o, d, off):
        h, n, i, t = s.arbol.ray_cast(V(o), V(d)); 
        if h is None: return None
        if n.dot(V(d)) > 0: n = -n
        return h+n*off
    def parche(s, Q, de, m='mate', c='#0d0f11', off=.004, n=6, k=3, hondo=.012, lados=True, var=0):
        """Calca un cuadrilátero sobre la piel. de: 'f' frente (y,z) · 't' cola (y,z) · 'l' costado izquierdo (x,z) · 'r' derecho · 'a' arriba (x,y)."""
        if not s.fino: n, k, lados = 1 if s.min else 2, 1, False
        O = {'f': (lambda a, b: (9, a, b), (-1, 0, 0)), 't': (lambda a, b: (-9, a, b), (1, 0, 0)), 'l': (lambda a, b: (a, 9, b), (0, -1, 0)), 'r': (lambda a, b: (a, -9, b), (0, 1, 0)), 'a': (lambda a, b: (a, b, 9), (0, 0, -1))}[de]; bm = bmesh.new(); G = []
        for i in range(n+1):
            f = []
            for j in range(k+1):
                u, v = i/n, j/k; a = [(Q[0][q]*(1-u)+Q[1][q]*u)*(1-v)+(Q[3][q]*(1-u)+Q[2][q]*u)*v for q in (0, 1)]; h = s.golpe(O[0](*a), O[1], off); f.append(bm.verts.new(h) if h else None)
            G.append(f)
        for i in range(n):
            for j in range(k):
                v = [G[i][j], G[i+1][j], G[i+1][j+1], G[i][j+1]]
                if all(v): bm.faces.new(v).smooth = True
        if not bm.faces: bm.free(); return
        d = V(O[1])
        for f in bm.faces: f.normal_update()
        if sum((f.normal.dot(d) for f in bm.faces)) > 0: bmesh.ops.reverse_faces(bm, faces=bm.faces)
        if lados:
            e = [e for e in bm.edges if len(e.link_faces) == 1]; r = bmesh.ops.extrude_edge_only(bm, edges=e); bmesh.ops.translate(bm, verts=[v for v in r['geom'] if isinstance(v, bmesh.types.BMVert)], vec=d*(hondo+off))
        s.p._mete(bm, m, c, var)
    def linea(s, pts, de, g=.007, c='#15171a', n=5):
        for a, b in zip(pts, pts[1:]):
            t = V((b[0]-a[0], b[1]-a[1])); L = t.length; q = V((-t.y, t.x))/L*g/2; s.parche([(a[0]-q.x, a[1]-q.y), (b[0]-q.x, b[1]-q.y), (b[0]+q.x, b[1]+q.y), (a[0]+q.x, a[1]+q.y)], de, 'mate', c, .0015, max(2, int(L/.09)), 1, 0, False)
def rueda(n, r, w, o, padre, est=0, rin='#c3c8ce', det=1):
    det = int(det); x, y, z = o; s = 1 if y > 0 else -1; q = Pieza(n, o, padre) if det else padre; e = (0, s, 0); b = (x, y-s*w/2, z); G = '#17181a'; R = r*.70
    if det != 1: N = 8 if q.n.endswith('_m') else 12; q.torno(b, e, [(r, 0), (r, w), (R, w)], N, 'mate', G, tapas=False); q.torno((x, y+s*w*.42, z), e, [(R, 0), (0, .02)], N, 'metal' if N > 8 else 'mate', '#8b9198', tapas=False); return
    q.torno(b, e, [(R, .0), (r*.93, .004), (r*.985, .02), (r, .045), (r, w-.045), (r*.985, w-.02), (r*.93, w-.004), (R*1.02, w-.006), (R, w-.02)], 32, 'mate', G, tapas=False)
    for k in (.3, .5, .7): q.torno((x, y-s*w/2+s*(w*k-.004), z), e, [(r+.0012, 0), (r+.0012, .008)], 32, 'mate', '#08090a', tapas=False, var=0)
    q.torno(b, e, [(R, .01), (R*.96, .03), (R*.9, .05), (R*.9, w-.05), (R*.95, w-.018), (R*1.0, w-.012)], 32, 'metal', '#8b9198', tapas=False)
    q.torno((x, y-s*w*.12, z), e, [(0, 0), (R*.80, 0), (R*.80, .018), (0, .018)], 26, 'metal', '#6b7178'); q.caja((x-R*.62, y+s*.0, z+R*.28), (R*.3, .07, R*.62), 'laca2', '#b3202a', .015, (0, -24, 0), 2)
    f = y+s*(w/2-.035); q.torno((x, f-s*.03, z), e, [(0, 0), (R*.26, 0), (R*.24, .045), (R*.12, .052), (0, .05)], 20, 'metal', rin); N = [5, 10, 7, 6][est]
    for i in range(N):
        a = 2*pi*i/N
        for da in ((-.13, .13) if est in (0, 3) else (0,)):
            bm = bmesh.new(); an = [.052, .034, .05, .045][est]*r/.33; P = []
            for u, an_, pr in ((R*.18, an*1.1, .004), (R*.6, an*.8, -.004), (R*.95, an*.95, -.012)):
                aa = a+da*(u/R if da else 1)+(.10*(u/R) if est == 2 else 0); c_, s_ = cos(aa), sin(aa); P.append([bm.verts.new((x+c_*u-s_*t, f+s*(pr+d), z+s_*u+c_*t)) for t, d in ((-an_/2, -.026), (-an_/2, .002), (-an_*.28, .012), (an_*.28, .012), (an_/2, .002), (an_/2, -.026))])
            for A, B in zip(P, P[1:]):
                for j in range(5): bm.faces.new([A[j], A[j+1], B[j+1], B[j]]).smooth = True
            bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
            if sum(g.normal.y*s for g in bm.faces) < 0: bmesh.ops.reverse_faces(bm, faces=bm.faces)
            q._mete(bm, 'metal', rin, 0)
    for i in range(5): a = 2*pi*(i+.5)/5; q.cil((x+cos(a)*R*.17, f+s*.012, z+sin(a)*R*.17), (x+cos(a)*R*.17, f+s*.026, z+sin(a)*R*.17), .011, seg=6, mat='metal', col='#5b6168')
def interior(a, asiento='#2a2420', tablero='#17191c', x=0, z=.0, filas=2):
    """Piso, tablero, volante, asientos y consola. x: respaldo delantero."""
    p = a.p; zf = a.zb+.09; w = a.fW(0)-.13; b = a.fB(a.par[1]-.1); xt = a.par[0]-.42
    p.caja(((xt+a.med[0]+.2)/2, 0, zf), (xt-a.med[0]-.0, w*2, .05), 'tela', '#1b1c1f', .01); ambos(lambda s: p.caja(((xt+a.med[1])/2-.1, s*(w-.03), (zf+b)/2), (xt-a.med[1]+.1, .06, b-zf-.02), 'tela', asiento, .02, seg=2))
    p.prisma([(xt+.42, b-.05), (xt+.15, b+.015), (xt-.02, b-.0), (xt-.09, b-.09), (xt-.02, b-.26), (xt+.3, b-.4)], -w, w, 'y', 'mate', tablero, .02, 2)
    p.caja((xt-.075, .37, b-.055), (.02, .3, .1), 'foco', '#16384a', .008, (0, -20, 0)); p.caja((xt-.075, 0, b-.09), (.02, .24, .13), 'foco', '#0f3a52', .008, (0, -16, 0)); p.caja((xt-.55, 0, zf+.16), (.9, .17, .22), 'mate', '#101215', .03, seg=2); p.cil((xt-.38, 0, zf+.26), (xt-.36, 0, zf+.37), .014, seg=8, mat='metal', col='#c9ced4')
    q = Pieza(a.n+'_vol', (xt-.24, .37, b-.045), a.n); B = V((-.86, 0, .5)).normalized(); c = V((xt-.24, .37, b-.045)); e1 = V((0, 1, 0)); e2 = B.cross(e1)
    pt = [c+e1*cos(t)*.178+e2*sin(t)*.178 for t in (2*pi*i/22 for i in range(23))]
    for u, v in zip(pt, pt[1:]): q.cil(u, v, .0155, seg=8, mat='cuero', col='#141517', var=0)
    q.torno(c-B*.02, B, [(0, 0), (.06, .0), (.055, .035), (0, .045)], 16, 'cuero', '#1b1d20'); [q.cil(c, c+(e1*cos(t)+e2*sin(t))*.17, .012, seg=6, mat='metal', col='#8b9198') for t in (0, pi, -pi/2 if e2.z > 0 else pi/2)]; q.cil(c, c-B*.2, .022, seg=8, col='#141517')
    def silla(x, y, an=.5):
        p.caja((x+.24, y, zf+.19), (.5, an, .15), 'cuero', asiento, .05, (0, -5, 0), 3); p.caja((x-.06, y, zf+.50), (.13, an*.94, .60), 'cuero', asiento, .05, (0, -13, 0), 3); p.caja((x-.02, y, zf+.86), (.09, .25, .16), 'cuero', asiento, .035, (0, -10, 0), 3)
        for s in (-1, 1): p.caja((x+.0, y+s*an*.44, zf+.44), (.17, .07, .42), 'cuero', '#1d1b1a', .03, (0, -13, 0), 2)
    ambos(lambda s: silla(x, s*.37))
    if filas > 1: p.caja((x-.78, 0, zf+.20), (.5, w*1.75, .16), 'cuero', asiento, .05, (0, -4, 0), 3); p.caja((x-1.06, 0, zf+.50), (.14, w*1.75, .58), 'cuero', asiento, .05, (0, -16, 0), 3)
def pozos(a):
    """Salpicaderas por dentro, borde de la rueda y bajos."""
    p = a.p
    for xr in a.ejes:
        for s in (1, -1):
            bm = bmesh.new(); N = 14; A = []
            for i in range(N+1): t = pi*i/N; x, z = xr+a.ra*cos(t), a.r+a.ra*sin(t); y = a.Y(x, z, a.fW(x), a.fB(x)); x2 = a.dobla(x, y); A.append([bm.verts.new(q) for q in ((x2, s*y, z), (x2, s*(y-.05), z), (x, s*(y-.34), z))])
            for P, Q in zip(A, A[1:]):
                for j in (0, 1): bm.faces.new([P[j], Q[j], Q[j+1], P[j+1]])
            bm.faces.new([q[2] for q in A]); bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
            for f in bm.faces:
                c = f.calc_center_median(); d = V((xr, c.y, a.r))-c
                if len(f.verts) == 4 and f.normal.dot(d) < 0 or len(f.verts) > 4 and f.normal.y*s < 0: f.normal_flip()
            p._mete(bm, 'mate', '#0c0d0f', 0)
    e0, e1 = a.ejes[1]+a.ra, a.ejes[0]-a.ra; w = a.fW(0); p.caja((0, 0, a.zb+.05), (e1-e0, w*1.8, .07), 'mate', '#0c0d0f', .01); p.caja(((a.x1+a.ejes[0]+a.ra)/2-.06, 0, a.zb+.06), (a.x1-a.ejes[0]-a.ra-.1, w*1.55, .07), 'mate', '#0c0d0f', .01); p.caja(((a.x0+a.ejes[1]-a.ra)/2+.06, 0, a.zb+.08), (a.ejes[1]-a.ra-a.x0-.1, w*1.55, .07), 'mate', '#0c0d0f', .01); [p.caja((x, 0, a.r+.05), (a.ra*2, w*1.15, .3), 'mate', '#0c0d0f', .01) for x in a.ejes]
def espejos(a, x, col='laca'):
    y, z = a.Y(x, a.fB(x)-.04, a.fW(x), a.fB(x)), a.fB(x)+.03; p = a.p
    def f(s): p.cil((x, s*(y-.05), z), (x-.03, s*(y+.07), z+.05), .016, seg=8, mat='mate', col='#15171a'); p.bola((x-.03, s*(y+.13), z+.07), (.065, .10, .07), col, '#ffffff', 14); p.torno((x-.075, s*(y+.13), z+.07), (-1, 0, 0), [(.052, -.02), (.054, .008), (0, .012)], 14, 'cristal', '#9fb4c4')
    ambos(f)
def puertas(a, cortes, z1=None, manijas=()):
    for s in 'lr':
        zb = a.zb+.10
        for x in cortes: a.linea([(x, a.bajo(x)+.05 if a.bajo(x) > a.zb+.01 else zb), (x, a.fB(x)-.03)], s)
        a.linea([(cortes[-1], zb), (cortes[0], zb)], s)
        for x in manijas: z = a.fB(x)-.115; a.parche([(x, z), (x+.17, z+.004), (x+.17, z+.034), (x, z+.03)], s, 'laca', '#ffffff', .016, 4, 2, .015)
def placa(a, y=0, zf=.42, zt=.62, w=.26, h=.10): a.parche([(-w, zf), (w, zf), (w, zf+h), (-w, zf+h)], 'f', 'mate', '#e9ecef', .02, 4, 1, .02) if zf else 0; a.parche([(-w, zt), (w, zt), (w, zt+h), (-w, zt+h)], 't', 'mate', '#e9ecef', .02, 4, 1, .02)
def rejilla(a, Q, n=4, c='#0b0d0f', cromo='#aeb6bd', v=False):
    a.parche(Q, 'f', 'mate', c, .006, 10, 3); (y0, z0), (y1, z0b), (y2, z1), (y3, z1b) = Q
    for i in range(1, n): t = i/n; L = lambda p, q: (p[0]*(1-t)+q[0]*t, p[1]*(1-t)+q[1]*t); A, B = L(Q[0], Q[3]), L(Q[1], Q[2]); g = .006; a.parche([(A[0], A[1]-g), (B[0], B[1]-g), (B[0], B[1]+g), (A[0], A[1]+g)], 'f', 'metal', cromo, .016, 10, 1, .012)
def faros(a, F, T, drl=None):
    """F y T: polígonos del lado izquierdo (y,z). Se espejan."""
    for s in (1, -1):
        m = lambda Q: [(s*y, z) for y, z in Q]; a.parche(m(F), 'f', 'mate', '#0b0d10', .006, 7, 4); c = V((sum(q[0] for q in F)/4, sum(q[1] for q in F)/4)); E = [(c.x+(y-c.x)*.86, c.y+(z-c.y)*.72) for y, z in F]
        for k in ((.02, .46), (.54, .98)): L = lambda u, A, B: (A[0]*(1-u)+B[0]*u, A[1]*(1-u)+B[1]*u); a.parche(m([L(k[0], E[0], E[1]), L(k[1], E[0], E[1]), L(k[1], E[3], E[2]), L(k[0], E[3], E[2])]), 'f', 'faroB', '#fff6dd', .013, 3, 3, .008)
        if drl: a.parche(m(drl), 'f', 'faroB', '#eaf4ff', .014, 6, 1, .01)
        a.parche(m(T), 't', 'mate', '#1a0708', .006, 7, 4); c = V((sum(q[0] for q in T)/4, sum(q[1] for q in T)/4)); a.parche(m([(c.x+(y-c.x)*.92, c.y+(z-c.y)*.74) for y, z in T]), 't', 'faroR', '#ff2a1a', .014, 6, 2, .01)
def ruedas(a, w, est, rin, dy=.0):
    for i, (x, s) in enumerate(((a.ejes[0], 1), (a.ejes[0], -1), (a.ejes[1], 1), (a.ejes[1], -1))): rueda(f'{a.n}_r{i}', a.r, w, (x, s*(a.fW(x)-w/2-.015+dy), a.r), a.n if a.det else a.p, est, rin, a.det)
SED = dict(zb=.22, r=.335, ra=.385, ejes=(1.36, -1.34), alto=1.44, salpica=.018, cierra=.19, corona=.028, cn=.20, cc=.13, cp=.0,
    hombro=[(-2.27, .90), (-1.9, .95), (-1.2, .955), (0, .935), (.9, .90), (1.6, .82), (2.05, .76), (2.27, .715)], ancho=[(-2.27, .84), (-1.7, .90), (-.6, .925), (.5, .925), (1.4, .905), (2.27, .82)],
    techo=[(-1.72, .94), (-1.02, 1.36), (-.5, 1.435), (0, 1.44), (.32, 1.40), (1.12, .885)], par=(1.09, .36), med=(-1.66, -1.02), vent=[(-1.28, -.42, 0, 0), (-.30, .98, 0, 0)])
def sedan(n='sedan', det=1, **k):
    a = Auto(n, det, **{**SED, **k})
    if det != 1: faros(a, [(.42, .60), (.80, .62), (.80, .72), (.42, .69)], [(.42, .74), (.80, .74), (.80, .88), (.42, .88)]); ruedas(a, .21, 0, '#c3c8ce'); return a
    interior(a, x=-.02); pozos(a); ruedas(a, .215, 0, '#c3c8ce'); puertas(a, [.93, -.36, -1.12], manijas=(-.30, -1.05)); espejos(a, .80)
    rejilla(a, [(-.42, .48), (.42, .48), (.46, .66), (-.46, .66)], 5); a.parche([(-.62, .27), (.62, .27), (.56, .40), (-.56, .40)], 'f', 'mate', '#0d0f11', .006, 10, 2); faros(a, [(.52, .575), (.80, .60), (.81, .705), (.50, .665)], [(.40, .73), (.82, .72), (.82, .87), (.40, .85)], [(.56, .545), (.78, .565), (.78, .58), (.55, .56)]); placa(a, zf=.40, zt=.60)
    a.linea([(1.10, -.72), (2.12, -.60)], 'a'); a.linea([(1.10, .72), (2.12, .60)], 'a'); a.linea([(2.12, -.60), (2.12, .60)], 'a'); a.linea([(-1.78, -.70), (-1.78, .70)], 'a'); a.parche([(-.70, .26), (.70, .26), (.66, .40), (-.66, .40)], 't', 'mate', '#101214', .008, 8, 2); ambos(lambda s: a.p.torno((-2.18, s*.52, .29), (-1, 0, 0), [(.03, 0), (.042, 0), (.042, .1), (.034, .1), (.03, .02)], 14, 'metal', '#c9ced4')); ambos(lambda s: a.p.cil((1.13, s*.1, .915), (.92, s*.52, .965), .007, seg=6, col='#0d0f11'))
    for s in 'lr': a.linea([(-1.0, .40), (1.0, .40)], s, .014, '#aeb6bd')
    return a
def taxi(det=1):
    a = sedan('taxi', det); p = a.p; p.caja((-.12, 0, 1.52), (.20, .52, .13), 'foco' if det == 1 else 'mate', '#ffd84a', .035, seg=2)
    if det == 1: p.caja((-.12, 0, 1.465), (.26, .60, .03), 'mate', '#15171a', .01)
    for s in 'lr':
        for i in range(18 if det == 1 else 0): x = -1.02+i*.105; [a.parche([(x+(j % 2)*.0525, .70+j*.05), (x+(j % 2)*.0525+.052, .70+j*.05), (x+(j % 2)*.0525+.052, .75+j*.05), (x+(j % 2)*.0525, .75+j*.05)], s, 'mate', '#101214', .003, 1, 1, 0, False) for j in (0, 1)]
def patrulla(det=1):
    a = sedan('patrulla', det, r=.345, ra=.395); p = a.p; p.caja((-.12, 0, 1.505), (.30, 1.12, .05), 'mate', '#15171a', .015)
    for y, c, m in ((.38, '#ff2030', 'neonR'), (.19, '#ff2030', 'neonR'), (-.19, '#2060ff', 'neonA'), (-.38, '#2060ff', 'neonA')): p.caja((-.12, y, 1.565), (.22, .17, .085), m, c, .03, seg=2)
    if det != 1: return
    p.caja((-.12, 0, 1.56), (.18, .17, .07), 'metal', '#c9ced4', .02)
    for s in 'lr': a.parche([(-.98, .44), (.96, .44), (.90, .80), (-1.05, .80)], s, 'mate', '#14264a', .003, 22, 5, 0, False); a.parche([(-1.0, .405), (.96, .405), (.96, .435), (-1.0, .435)], s, 'mate', '#e8c23c', .004, 22, 1, 0, False); a.parche([(.1, .55), (.34, .55), (.34, .74), (.1, .74)], s, 'mate', '#e8c23c', .005, 3, 2, 0, False)
    p.tubo([(2.20, -.55, .34), (2.36, -.50, .62), (2.36, .50, .62), (2.20, .55, .34)], .028, 10, 'mate', '#101214'); p.tubo([(2.22, -.5, .46), (2.37, -.42, .46), (2.37, .42, .46), (2.22, .5, .46)], .022, 8, 'mate', '#101214'); p.cil((-1.75, .5, .97), (-1.86, .5, 1.75), .006, seg=5, col='#101214'); ambos(lambda s: p.torno((.98, s*.80, .98), (1, 0, .1), [(.0, 0), (.05, .02), (.065, .08), (.06, .09), (0, .095)], 12, 'faroB', '#fff6dd'))
def compacto(det=1):
    a = Auto('compacto', det, zb=.22, r=.315, ra=.36, ejes=(1.16, -1.16), alto=1.50, salpica=.022, cierra=.15, corona=.03, cn=.20, cc=.12, cp=0, hombro=[(-1.86, .93), (-1.4, .97), (0, .955), (.8, .92), (1.35, .85), (1.72, .79), (1.88, .745)], ancho=[(-1.86, .78), (-1.2, .84), (0, .86), (.9, .85), (1.88, .76)],
        techo=[(-1.80, .96), (-1.52, 1.36), (-1.1, 1.47), (-.2, 1.50), (.15, 1.46), (.98, .905)], par=(.95, .20), med=(-1.76, -1.50), vent=[(-1.36, -.60, 0, 0), (-.46, .85, 0, 0)])
    if det != 1: faros(a, [(.40, .58), (.72, .60), (.72, .74), (.40, .70)], [(.56, .66), (.76, .66), (.76, .92), (.56, .92)]); ruedas(a, .19, 0, '#c3c8ce'); return
    interior(a, '#4a3b30', x=-.18); pozos(a); ruedas(a, .195, 2, '#d6dade'); puertas(a, [.80, -.52], manijas=(-.45,)); espejos(a, .66); rejilla(a, [(-.40, .34), (.40, .34), (.46, .47), (-.46, .47)], 4); a.parche([(-.30, .565), (.30, .565), (.30, .60), (-.30, .60)], 'f', 'metal', '#c9ced4', .01, 8, 1); faros(a, [(.42, .555), (.72, .57), (.70, .74), (.44, .70)], [(.58, .66), (.77, .66), (.77, .92), (.60, .92)]); placa(a, zf=.48, zt=.58, w=.24)
    a.parche([(-.60, .25), (.60, .25), (.56, .40), (-.56, .40)], 't', 'mate', '#101214', .008, 8, 2); a.linea([(-.60, .50), (.60, .50)], 't'); a.linea([(.98, -.64), (1.66, -.52)], 'a'); a.linea([(.98, .64), (1.66, .52)], 'a'); ambos(lambda s: a.p.cil((.98, s*.1, .93), (.80, s*.48, .985), .007, seg=6, col='#0d0f11'))
def deportivo(det=1):
    a = Auto('deportivo', det, zb=.14, r=.35, ra=.395, ejes=(1.38, -1.32), alto=1.16, salpica=.042, cierra=.24, corona=.03, cn=.34, cc=.16, cp=0, hombro=[(-2.25, .84), (-1.85, .90), (-1.3, .90), (-.5, .82), (.3, .79), (1.0, .785), (1.5, .745), (2.0, .64), (2.28, .54)], ancho=[(-2.25, .90), (-1.4, .985), (-.6, .945), (.2, .925), (1.2, .955), (2.28, .84)],
        techo=[(-1.95, .90), (-1.1, 1.06), (-.55, 1.15), (-.2, 1.165), (.12, 1.13), (.98, .79)], par=(.94, .16), med=(-1.55, -.78), vent=[(-.92, -.50, 0, 0), (-.42, .82, 0, 0)])
    p = a.p
    if det != 1: faros(a, [(.52, .46), (.84, .52), (.82, .60), (.52, .52)], [(.30, .72), (.86, .70), (.86, .78), (.30, .79)]); ruedas(a, .25, 0, '#3a3e44'); p.caja((-2.02, 0, 1.13), (.34, 1.66, .04), 'mate', '#15171a', .01); return
    interior(a, '#7d1f22', x=-.12, filas=1); pozos(a); ruedas(a, .26, 0, '#33373d'); puertas(a, [.82, -.46], manijas=(-.40,)); espejos(a, .60)
    a.parche([(-.44, .19), (.44, .19), (.52, .39), (-.52, .39)], 'f', 'mate', '#0a0b0d', .006, 12, 4); [a.parche([(-.47, z), (.47, z), (.47, z+.008), (-.47, z+.008)], 'f', 'mate', '#2c3036', .016, 12, 1, .01) for z in (.24, .29, .34)]; ambos(lambda s: a.parche([(s*.56, .20), (s*.86, .24), (s*.86, .37), (s*.60, .37)], 'f', 'mate', '#0a0b0d', .006, 5, 3))
    faros(a, [(.50, .435), (.86, .50), (.85, .585), (.52, .495)], [(.24, .715), (.87, .70), (.87, .775), (.24, .785)], [(.54, .42), (.86, .485), (.86, .497), (.54, .432)]); placa(a, zf=0, zt=.52, w=.24)
    a.parche([(-.80, .17), (.80, .17), (.74, .42), (-.74, .42)], 't', 'mate', '#0d0f11', .008, 10, 3); [p.caja((-2.22, y, .24), (.16, .02, .14), 'mate', '#0d0f11', .005) for y in (-.45, -.27, -.09, .09, .27, .45)]; ambos(lambda s: [p.torno((-2.12, s*(.52+k*.13), .37), (-1, 0, 0), [(.036, 0), (.052, 0), (.052, .15), (.044, .15), (.036, .03)], 18, 'metal', '#c9ced4') for k in (0, 1)])
    ambos(lambda s: (p.caja((-1.93, s*.56, 1.0), (.18, .03, .24), 'mate', '#15171a', .008, (0, 16, 0)), p.caja((-2.02, s*.87, 1.13), (.36, .02, .12), 'mate', '#15171a', .006))); p.prisma([(-1.84, 1.115), (-1.90, 1.145), (-2.08, 1.15), (-2.20, 1.175), (-2.19, 1.155), (-2.0, 1.12)], -.88, .88, 'y', 'mate', '#15171a', .004)
    for s in 'lr': a.parche([(-.98, .46), (-.62, .40), (-.66, .62), (-.94, .70)], s, 'mate', '#0a0b0d', .005, 4, 4); a.parche([(-.98, .175), (.98, .175), (.98, .225), (-.98, .225)], s, 'mate', '#101214', .025, 16, 1, .02)
    for y in (-.36, .36): a.parche([(1.12, y-.12), (1.42, y-.10), (1.42, y+.10), (1.12, y+.12)], 'a', 'mate', '#0a0b0d', .004, 4, 3)
    a.linea([(1.0, -.74), (1.98, -.56)], 'a'); a.linea([(1.0, .74), (1.98, .56)], 'a'); [a.parche([(x, -.42), (x+.05, -.42), (x+.05, .42), (x, .42)], 'a', 'mate', '#0a0b0d', .006, 2, 10) for x in (-1.92, -1.82, -1.72)]; ambos(lambda s: p.cil((.96, s*.1, .82), (.80, s*.5, .885), .007, seg=6, col='#0d0f11'))
def suv(det=1):
    a = Auto('suv', det, zb=.33, r=.40, ra=.455, ejes=(1.46, -1.44), alto=1.80, salpica=.03, cierra=.15, corona=.03, cn=.16, cc=.09, cp=0, hombro=[(-2.42, 1.10), (-2.0, 1.15), (0, 1.13), (.9, 1.11), (1.7, 1.06), (2.2, 1.02), (2.42, .97)], ancho=[(-2.42, .92), (-1.6, .98), (0, 1.0), (1.4, .985), (2.42, .92)],
        techo=[(-2.34, 1.13), (-2.10, 1.62), (-1.7, 1.75), (-.4, 1.80), (.16, 1.77), (.98, 1.105)], par=(.95, .20), med=(-2.30, -2.06), vent=[(-1.90, -1.28, 0, 0), (-1.16, -.30, 0, 0), (-.18, .85, 0, 0)]); p = a.p
    if det != 1: faros(a, [(.52, .78), (.86, .80), (.86, .94), (.52, .92)], [(.72, .84), (.92, .84), (.92, 1.12), (.72, 1.12)]); ruedas(a, .26, 0, '#8b9198'); return
    interior(a, '#3a332c', x=-.02); pozos(a); ruedas(a, .265, 3, '#9aa1a8'); puertas(a, [.82, -.24, -1.22], manijas=(-.18, -1.14)); espejos(a, .66, 'mate'); rejilla(a, [(-.46, .68), (.46, .68), (.48, .94), (-.48, .94)], 5); faros(a, [(.54, .76), (.87, .78), (.87, .93), (.54, .92)], [(.72, .82), (.93, .82), (.93, 1.12), (.74, 1.12)], [(.56, .72), (.86, .74), (.86, .755), (.56, .735)]); placa(a, zf=.52, zt=.70)
    a.parche([(-.86, .37), (.86, .37), (.80, .49), (-.80, .49)], 'f', 'mate', '#15171a', .02, 12, 2, .02); a.parche([(-.86, .38), (.86, .38), (.82, .60), (-.82, .60)], 't', 'mate', '#15171a', .02, 12, 2, .02); a.parche([(-.4, .39), (.4, .39), (.34, .45), (-.34, .45)], 'f', 'metal', '#9aa1a8', .03, 6, 1, .01)
    ambos(lambda s: (p.tubo([(-1.72, s*.70, 1.80), (-1.60, s*.70, 1.86), (-.05, s*.70, 1.87), (.10, s*.70, 1.80)], .018, 8, 'metal', '#9aa1a8'), p.caja((0, s*1.0, .37), (1.95, .18, .05), 'mate', '#15171a', .02, seg=2), p.cil((.98, s*.1, 1.14), (.80, s*.55, 1.19), .008, seg=6, col='#0d0f11')))
    for s in 'lr': a.parche([(-.95, .40), (.97, .40), (.97, .52), (-.95, .52)], s, 'mate', '#15171a', .012, 18, 2, .012)
    a.linea([(1.0, -.78), (2.24, -.70)], 'a'); a.linea([(1.0, .78), (2.24, .70)], 'a')
if __name__ == '__main__':
    for n in QUE or ['sedan', 'taxi', 'patrulla', 'compacto', 'deportivo', 'suv']:
        if os.environ.get('SOLO') != 'm': limpiar(); globals()[n](); terminar(f'{OUT}/co_{n}.glb', .5, 14, .5); limpiar(); globals()[n](det=0); terminar(f'{OUT}/co_{n}_l.glb', .5, 10, .5)
        limpiar(); globals()[n](det=-1); terminar(f'{OUT}/co_{n}_m.glb', .5, 10, .5)
