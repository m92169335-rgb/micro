"""Taller de personajes KUWON: esculpe con campos de distancia (formas que se funden como barro), viste, pone huesos y exporta.
Ejes de Blender: x = izquierda del personaje, frente = -y, z arriba. En el juego: (x, z, -y)."""
import sys, os, math, json; D_ = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [D_, os.path.join(D_, '..', 'mundo'), os.path.join(D_, '..'), os.path.join(D_, '..', '..', 'movimientos')]; sys.dont_write_bytecode = True
import kit; _lin = kit.lin; kit.lin = lambda h: (.35, .35, .35) if h.startswith('@') else _lin(h)
from kit import *; from skimage.measure import marching_cubes; from scipy.spatial import cKDTree
SAL = os.path.join(D_, '..', '..', 'juego', 'modelos', 'seres'); os.makedirs(SAL, exist_ok=True); A3 = lambda v: np.asarray(v, float)
CAPAS = ['tela', 'porcelana', 'ocre_ind', 'acero_v', 'concha', 'corteza', 'marfil', 'goma_v', 'laca', 'bronce', 'madera', 'piedra']; METAL = dict(bronce=1, acero_v=.9, laca=0, ocre_ind=.1)
_ru = Ruido(7)
def ruido3(P, e): return _ru(P[:, 0]*e+P[:, 2]*e*.7, P[:, 1]*e-P[:, 2]*e*.6)*.6+_ru(P[:, 2]*e*1.3+7, P[:, 0]*e*.8-P[:, 1]*e)*.4
# ---------- formas (cada una devuelve f(P) = distancia)
def esf(c, r, giro=None):
    c = A3(c); r = np.broadcast_to(A3(r), 3).copy(); R = None if giro is None else np.array(rot(*giro).to_3x3())
    def f(P):
        q = P-c; q = q@R if R is not None else q; k = np.sqrt(((q/r)**2).sum(1)); g = np.sqrt(((q/r**2)**2).sum(1)); return np.where(k < 1e-6, -r.min(), k*(k-1)/np.maximum(g, 1e-9))
    return f
def cap(a, b, ra, rb=None, pl=1.):
    """Capsula conica; pl aplasta en y."""
    a, b = A3(a), A3(b); rb = ra if rb is None else rb; d = b-a; L = d@d+1e-12
    def f(P):
        t = np.clip((P-a)@d/L, 0, 1); q = P-a-t[:, None]*d; q = q*(1, 1/pl, 1) if pl != 1 else q; return np.sqrt((q*q).sum(1))-(ra+(rb-ra)*t)
    return f
def linea(pts, rs, pl=1.):
    fs = [cap(p, q, a, b, pl) for p, q, a, b in zip(pts, pts[1:], rs, rs[1:])]; return lambda P: np.min([g(P) for g in fs], 0)
def caja(c, h, r=.01, giro=None):
    c, h = A3(c), A3(h)-r; R = None if giro is None else np.array(rot(*giro).to_3x3())
    def f(P): q = P-c; q = np.abs(q@R if R is not None else q)-h; return np.sqrt((np.maximum(q, 0)**2).sum(1))+np.minimum(q.max(1), 0)-r
    return f
def perfil(T_, pl=None, ex=2.):
    """Forma torneada: filas (z, rx, ry, cx, cy). pl(z, angulo) -> factor del radio (pliegues)."""
    T_ = np.array([[*t, *(0,)*(5-len(t))] for t in T_], float); T_ = T_[T_[:, 0].argsort()]; from scipy.interpolate import PchipInterpolator as PI_; g = PI_(T_[:, 0], T_[:, 1:]); z0, z1 = T_[0, 0], T_[-1, 0]
    def f(P):
        z = np.clip(P[:, 2], z0, z1); v = g(z); x, y = P[:, 0]-v[:, 2], P[:, 1]-v[:, 3]; k = 1. if pl is None else pl(z, np.arctan2(x, -y)); rx, ry = v[:, 0]*k, v[:, 1]*k
        return np.maximum(((np.abs(x/rx)**ex+np.abs(y/ry)**ex)**(1/ex)-1)*np.minimum(rx, ry), np.maximum(z0-P[:, 2], P[:, 2]-z1))
    return f
def unir(k, *fs):
    def f(P):
        d = fs[0](P)
        for g in fs[1:]:
            e = g(P)
            if k > 0: h = np.clip(.5+.5*(e-d)/k, 0, 1); d = e+(d-e)*h-k*h*(1-h)
            else: d = np.minimum(d, e)
        return d
    return f
def quitar(k, a, *bs):
    def f(P):
        d = a(P)
        for b in bs:
            e = -b(P); h = np.clip(.5-.5*(e-d)/max(k, 1e-6), 0, 1) if k > 0 else 0; d = (e+(d-e)*h+k*h*(1-h)) if k > 0 else np.maximum(d, e)
        return d
    return f
def cortar(a, b): return lambda P: np.maximum(a(P), b(P))
def concha(a, t): return lambda P: np.maximum(a(P), -(a(P)+t))
def plano(n, d): n = A3(n)/np.linalg.norm(n); return lambda P: P@n-d
def par(fn): return unir(0, fn(1), fn(-1))
def rugoso(a, amp, esc, *o): return lambda P: a(P)+amp*ruido3(P, esc)
def pliegues(n, amp, z0, z1, fase=0., irr=.35):
    """Pliegues de tela: nacen en z1 y crecen hasta z0."""
    def g(z, a): t = np.clip((z1-z)/(z1-z0), 0, 1)**.8; return 1+amp*t*(np.sin(n*a+fase+1.3*np.sin(2*a+z*3))*(1-irr)+irr*np.sin(round(n*1.7)*a-fase*2+z*5))
    return g

class Ser:
    """esq: {hueso: (posicion, padre)} en orden de padre a hijo."""
    def __init__(s, nombre, esq, **info): bpy.ops.wm.read_factory_settings(use_empty=True); MATS.clear(); PROTO.clear(); s.n, s.esq, s.info, s.P, s.clips = nombre, {k: (A3(p), q) for k, (p, q) in esq.items()}, info, [], []; s.J = list(esq); T.JUEGO = True
    def hueso_seg(s, j):
        p = s.esq[j][0]; h = [k for k, (q, pa) in s.esq.items() if pa == j]; return [(p, s.esq[k][0]) for k in h] if h else [(p, p+(p-s.esq[s.esq[j][1]][0])*.5 if s.esq[j][1] else p)]
    def _pesos(s, V, rig, dureza):
        rig = rig or s.J
        if isinstance(rig, str): rig = [rig]
        if len(rig) == 1: return np.tile([s.J.index(rig[0]), 0, 0], (len(V), 1)), np.tile([255, 0, 0], (len(V), 1))
        d = np.stack([np.min([cap(a, b, 0)(V) for a, b in s.hueso_seg(j)], 0) for j in rig], 1); w = 1/np.maximum(d, .004)**dureza; k = np.argsort(-w, 1)[:, :3]
        if k.shape[1] < 3: k = np.pad(k, ((0, 0), (0, 3-k.shape[1])), mode='edge'); u = np.take_along_axis(w, k, 1); u[:, len(rig):] = 0
        else: u = np.take_along_axis(w, k, 1)
        u = u/u.sum(1, keepdims=True); u[u < .04] = 0; u = u/u.sum(1, keepdims=True); q = np.floor(u*255).astype(int); q[:, 0] += 255-q.sum(1); return np.array([s.J.index(j) for j in rig])[k], q
    def forma(s, f, lo, hi, paso, mat, tri, rig=None, dureza=4, lejos=True, cara=None, tono=0, col=None):
        """tri=(cerca, lejos). La normal sale del campo: se ve suave aun con pocos triangulos."""
        lo, hi = A3(lo), A3(hi); n = np.ceil((hi-lo)/paso).astype(int)+1; ax = [lo[i]+np.arange(n[i])*paso for i in range(3)]; G = np.stack(np.meshgrid(*ax, indexing='ij'), -1).reshape(-1, 3); v = np.concatenate([f(G[i:i+300000]) for i in range(0, len(G), 300000)]).reshape(n)
        v = np.pad(v, 1, constant_values=paso); V, F, _, _ = marching_cubes(v, 0, spacing=(paso,)*3); V = V+lo-paso; e = paso*.6; k = len(F)
        for q, t in enumerate(tri if lejos else tri[:1]):
            me = bpy.data.meshes.new('f'); me.from_pydata(V.tolist(), [], F[:, ::-1].tolist()); o = bpy.data.objects.new('f', me); bpy.context.collection.objects.link(o)
            if k > t: m = o.modifiers.new('d', 'DECIMATE'); m.ratio = t/k; me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get()))
            me.calc_loop_triangles(); X = np.empty(len(me.vertices)*3); me.vertices.foreach_get('co', X); X = X.reshape(-1, 3); I = np.empty(len(me.loop_triangles)*3, 'i'); me.loop_triangles.foreach_get('vertices', I); I = I.reshape(-1, 3); bpy.data.objects.remove(o)
            N_ = np.stack([f(X+d)-f(X-d) for d in np.eye(3)*e], 1); N_ /= np.maximum(np.linalg.norm(N_, axis=1, keepdims=True), 1e-9); g = np.cross(X[I[:, 1]]-X[I[:, 0]], X[I[:, 2]]-X[I[:, 0]])
            if (g*N_[I[:, 0]]).sum() < 0: I = I[:, ::-1]
            s.P.append((q, X, I, N_, mat, *s._pesos(X, rig, dureza), None, cara(X) if cara else 0, tono, *([col(X)] if col else [])))
    def dura(s, rig, fn, lejos=.25, dureza=4):
        """Piezas mecanicas hechas con las herramientas de siempre (box, lathe, tube...)."""
        with grupo('tmp'): fn()
        me = PROTO.pop('tmp'); k = sum(len(p.vertices)-2 for p in me.polygons)
        for q in (0, 1):
            if q:
                if not lejos: continue
                o = bpy.data.objects.new('d', me); bpy.context.collection.objects.link(o); m = o.modifiers.new('d', 'DECIMATE'); m.ratio = max(lejos, min(1, 30/k)); me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(o)
            me.calc_loop_triangles(); nl = len(me.loops); X = np.empty(len(me.vertices)*3); me.vertices.foreach_get('co', X); X = X.reshape(-1, 3); li = np.empty(nl, 'i'); me.loops.foreach_get('vertex_index', li); no = np.empty(nl*3); me.corner_normals.foreach_get('vector', no); no = no.reshape(-1, 3); tr = np.empty(len(me.loop_triangles)*3, 'i'); me.loop_triangles.foreach_get('loops', tr); tr = tr.reshape(-1, 3); mi = np.empty(len(me.loop_triangles), 'i'); me.loop_triangles.foreach_get('material_index', mi)
            for u in np.unique(mi): L = tr[mi == u].ravel(); a = X[li[L]]; s.P.append((q, a, np.arange(len(L)).reshape(-1, 3), no[L], me.materials[u].name, *s._pesos(a, rig, dureza)))
    def laminas(s, V, F, N_, mat, rig, nivel=(0, 1), dureza=4, ao=False):
        V, N_, F = A3(V), A3(N_), np.array(F); g = np.cross(V[F[:, 1]]-V[F[:, 0]], V[F[:, 2]]-V[F[:, 0]]); m = (g*N_[F[:, 0]]).sum(1) < 0; F[m] = F[m][:, ::-1]
        for q in nivel: s.P.append((q, A3(V), np.array(F), A3(N_), mat, *s._pesos(A3(V), rig, dureza), None if ao else .86))
    # ---------- movimientos: matriz de cada hueso ya lista para deformar la malla
    def clip(s, nom, G, W, fps=30, ciclo=True, vel=0., **ex):
        n = len(next(iter(G.values()))); M = np.zeros((n, len(s.J), 3, 4)); C = np.array([[1, 0, 0], [0, 0, 1], [0, -1, 0.]])
        for i, j in enumerate(s.J): r = s.esq[j][0]; M[:, i, :, :3] = C@G[j]@C.T; M[:, i, :, 3] = (W[j]-np.einsum('nij,j->ni', G[j], r))@C.T
        s.clips.append((dict(n=nom, c=n, fps=fps, ciclo=ciclo, vel=round(float(vel), 3), **ex), M))
    def exportar(s):
        nv = {}; blo, off, cab = [], 0, []
        for q in (0, 1):
            ps = [p for p in s.P if p[0] == q]; V = np.concatenate([p[1] for p in ps]); o = np.cumsum([0]+[len(p[1]) for p in ps]); F = np.concatenate([p[2]+a for p, a in zip(ps, o)]); N_ = np.concatenate([p[3] for p in ps]); B = np.concatenate([p[5] for p in ps]); W = np.concatenate([p[6] for p in ps]); mt = np.concatenate([[i]*len(p[1]) for i, p in enumerate(ps)]); fijo = [(i, p[7]) for i, p in enumerate(ps) if len(p) > 7 and p[7]]; suelta = np.isin(mt, [i for i, _ in fijo])
            if q == 0:
                me = bpy.data.meshes.new('ao'); me.from_pydata(V.tolist(), [], F[~suelta[F[:, 0]]].tolist()); ob = bpy.data.objects.new('ao', me); bpy.context.collection.objects.link(ob); me.materials.append(MATS['tela|c0c0c0']); sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.samples = 24; sc.world = sc.world or bpy.data.worlds.new('w'); sc.world.light_settings.distance = .45*s.info.get('alto', 1.8)/1.8
                me.color_attributes.new('oc', 'BYTE_COLOR', 'POINT'); bpy.ops.object.select_all(action='DESELECT'); ob.select_set(True); bpy.context.view_layer.objects.active = ob; bpy.ops.object.bake(type='AO', target='VERTEX_COLORS'); t = np.empty(len(V)*4, 'f'); me.color_attributes[0].data.foreach_get('color', t); oc = t.reshape(-1, 4)[:, 0]; ar = cKDTree(V); ob.hide_render = True; k = ar.query(V, 6)[1]; oc = oc[k].mean(1)*.5+oc*.5; oc[suelta] = .86; oc0 = oc
            else: oc = oc0[ar.query(V, 4)[1]].mean(1); oc[suelta] = .86
            X = V[:, [0, 2, 1]]*(1, 1, -1); Y = N_[:, [0, 2, 1]]*(1, 1, -1); mn, mx = X.min(0), X.max(0); ex = np.maximum(mx-mn, 1e-4); reg = np.zeros(len(V), dtype=[('p', '<u2', 3), ('o', '<u2'), ('n', 'i1', 3), ('m', 'u1'), ('c', 'u1', 3), ('e', 'u1'), ('k', 'u1', 4), ('b', 'u1', 4), ('w', 'u1', 4)])
            reg['p'] = np.round((X-mn)/ex*65535); reg['o'] = np.round(np.clip(oc, 0, 1)*65535); reg['n'] = np.round(np.clip(Y, -1, 1)*127); reg['b'][:, :3] = B; reg['w'][:, :3] = W
            for i, p in enumerate(ps):
                if len(p) > 8: reg['w'][mt == i, 3] = p[8]
                m = mt == i; a = p[4].split('|'); tin = int(a[1][1:]) if len(a) > 1 and a[1].startswith('@') else 0; c = [200]*3 if tin else [int(a[1][j:j+2], 16) for j in (0, 2, 4)] if len(a) > 1 else [min(255, int(255*x**(1/2.2))) for x in BASE.get(a[0], (.3, .3, .3))]; reg['c'][m] = c
                if a[0] == 'luz': reg['e'][m] = min(255, int(float(a[2])*25)); reg['k'][m] = (0, tin, 0, 0)
                else: b = {'piel': 'marfil', 'pelo': 'tela'}.get(a[0], a[0]); reg['k'][m] = (CAPAS.index(b if b in CAPAS else 'tela'), tin, {'piel': 1, 'pelo': 2, 'membrana': 3}.get(a[0], 0), 0); reg['m'][m] = int(255*METAL.get(a[0], 0))
            for i, p in enumerate(ps):
                if len(p) > 9: reg['k'][mt == i, 3] = p[9]
                if len(p) > 10: reg['c'][mt == i] = np.clip(np.round(p[10]), 0, 255)
            u, inv = np.unique(reg, return_inverse=True); ix = inv.ravel()[F.ravel()].astype('<u2').tobytes(); ix += b'\0'*(-len(ix) % 4); b = u.tobytes(); assert len(u) < 65536; cab.append(dict(min=mn.round(4).tolist(), ex=ex.round(4).tolist(), v=[off, len(u)], i=[off+len(b), F.size])); blo += [b, ix]; off += len(b)+len(ix); nv[q] = len(F)
        cl = []
        for c, M in s.clips: b = M.astype('<f2').tobytes(); b += b'\0'*(-len(b) % 4); cl.append({**c, 'o': off}); blo.append(b); off += len(b)
        C = lambda p: [round(float(p[0]), 4), round(float(p[2]), 4), round(float(-p[1]), 4)]
        h = json.dumps(dict(n=s.n, huesos=s.J, reposo=[C(s.esq[j][0]) for j in s.J], niveles=cab, clips=cl, **s.info), separators=(',', ':')).encode(); h += b' '*(-len(h) % 4); open(f'{SAL}/{s.n}.bin', 'wb').write(len(h).to_bytes(4, 'little')+h+b''.join(blo)); di('SER', s.n, 'tri', nv, 'KB', off//1024, 'clips', len(cl))
