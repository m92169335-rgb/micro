"""Taller de mundos KUWON: terreno, piezas repetidas, choques y exportacion ligera.
Ejes de Blender (x, y, z arriba). En el juego: (x, z, -y)."""
import sys, os, math, json, time, random; D = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [D, os.path.dirname(D)]; sys.dont_write_bytecode = True
import bpy, bmesh, numpy as np
from mathutils import Matrix, Vector
import taller as T, piezas_fabrica as PF
from taller import box, cyl, lathe, ring, tube, text
from piezas_fabrica import rot, placa, barra, grupo, PROTO
PI, OUT, T0 = math.pi, os.path.join(D, '..', '..', 'juego', 'modelos', 'mundo'), time.time(); os.makedirs(OUT, exist_ok=True)
def di(*a): print(*a, '%.0fs' % (time.time()-T0), flush=True)

# ---------- materiales por nombre: 'base', 'base|color', 'luz|color|fuerza', 'luzn|..' (solo noche), 'vent|tipo|muro|luz', 'hoja|color', 'vidrio|color'
BASE = dict(muro=(.05, .046, .042), viga=(.034, .031, .029), laca=(.013, .011, .01), porcelana=(.5, .45, .37), ocre_ind=(.46, .135, .022), bronce=(.36, .205, .105), acero_v=(.26, .245, .23), tubo=(.115, .1, .088), goma_v=(.012, .011, .01), concreto=(.17, .155, .135), piedra=(.095, .088, .08),
  madera=(.20, .115, .06), adobe=(.44, .24, .125), roca=(.21, .17, .14), tierra=(.12, .08, .05), arena=(.52, .36, .22), pasto=(.10, .125, .035), nieve=(.82, .86, .92), marfil=(.78, .74, .67), corteza=(.09, .065, .05), tela=(.40, .36, .30), concha=(.50, .42, .38))
def lin(h): c = [int(h[i:i+2], 16)/255 for i in (0, 2, 4)]; return tuple(x/12.92 if x <= .04045 else ((x+.055)/1.055)**2.4 for x in c)
class Mats(dict):
    def __missing__(s, k):
        p = k.split('|'); m = bpy.data.materials.new(k); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; b.inputs['Roughness'].default_value = .7
        if p[0] in ('luz', 'luzn', 'papel'): c, f = lin(p[1]), float(p[2])
        elif p[0] == 'vent': c, f = lin(p[3]), .22
        else: c, f = (lin(p[1]) if len(p) > 1 else BASE.get(p[0], (.3, .3, .3))), 0
        b.inputs['Base Color'].default_value = (*(lin(p[2]) if p[0] == 'vent' else c), 1)
        if f: b.inputs['Emission Color'].default_value = (*c, 1); b.inputs['Emission Strength'].default_value = f
        s[k] = m; return m
MATS = Mats(); T.MATS = PF.MATS = MATS

# ---------- ruido (numpy)
class Ruido:
    def __init__(s, semilla): r = np.random.default_rng(semilla); a = r.random(256)*2*PI; s.g = np.stack([np.cos(a), np.sin(a)], -1); p = r.permutation(256); s.p = np.concatenate([p, p, p])
    def __call__(s, x, y):
        xi, yi = np.floor(x).astype(int), np.floor(y).astype(int); fx, fy = x-xi, y-yi; xi &= 255; yi &= 255; u, v = fx**3*(fx*(fx*6-15)+10), fy**3*(fy*(fy*6-15)+10)
        def e(i, j): g = s.g[s.p[s.p[xi+i]+yi+j]]; return g[..., 0]*(fx-i)+g[..., 1]*(fy-j)
        a, b = e(0, 0), e(1, 0); c, d = e(0, 1), e(1, 1); return (a+(b-a)*u+((c+(d-c)*u)-(a+(b-a)*u))*v)*1.5
    def fbm(s, x, y, o=6, g=.5):
        t, a = 0, 1.
        for i in range(o): t = t+a*s(x+i*17.3, y-i*9.1); x, y, a = x*1.6-y*1.2, x*1.2+y*1.6, a*g
        return t
    def cresta(s, x, y, o=6, g=.5):
        """Montanas con filos y laderas talladas."""
        t, a, w = 0, 1., 1.
        for i in range(o): n = (1-np.abs(s(x+i*31.7, y+i*11.9)))**2*w; t = t+a*n; w = np.clip(n*1.4, 0, 1); x, y, a = x*1.6-y*1.2, x*1.2+y*1.6, a*g
        return t
def _der(s, x, y, e=.02): n = s(x, y); return n, (s(x+e, y)-n)/e, (s(x, y+e)-n)/e
def monte(s, x, y, o=9, filo=.65):
    """Montana erosionada: las laderas empinadas pierden detalle y los valles lo ganan, como con el agua real."""
    wx, wy = s.fbm(x*.8+5, y*.8, 3)*.35, s.fbm(x*.8, y*.8+8, 3)*.35; x, y = x+wx, y+wy; t, a, dx, dy, f = 0., 1., 0., 0., 1.
    for i in range(o):
        n, u, v = _der(s, x*f+i*13.7, y*f-i*7.9); r = 1-np.abs(n)*1.25; sg = -np.sign(n)*1.25; k = filo if i < 5 else filo*.6; h = r*k+(n*.5+.5)*(1-k); dx = dx+a*(sg*u*k+u*.5*(1-k)); dy = dy+a*(sg*v*k+v*.5*(1-k)); t = t+a*h/(1+.55*(dx*dx+dy*dy)); c, q = .8, .6; x, y = x*c-y*q, x*q+y*c; dx, dy = dx*c-dy*q, dx*q+dy*c; f *= 1.95; a *= .47
    return t
def suave(a, b, x): t = np.clip((x-a)/(b-a), 0, 1); return t*t*(3-2*t)
def camino(X, Y, pts):
    """Distancia a una linea y avance 0..1 (para caminos, rios y canones)."""
    d = np.full(np.shape(X), 1e9); q = np.zeros(np.shape(X)); n = len(pts)-1
    for i, (a, b) in enumerate(zip(pts, pts[1:])):
        ax, ay, bx, by = *a[:2], *b[:2]; L = (bx-ax)**2+(by-ay)**2+1e-9; t = np.clip(((X-ax)*(bx-ax)+(Y-ay)*(by-ay))/L, 0, 1); e = np.hypot(X-ax-t*(bx-ax), Y-ay-t*(by-ay)); m = e < d; d = np.where(m, e, d); q = np.where(m, (i+t)/n, q)
    return d, q
def curva(pts, k=8):
    o = []; P = [pts[0], *pts, pts[-1]]
    for a, b, c, d in zip(P, P[1:], P[2:], P[3:]):
        for i in range(k): o.append(tuple(T._cat(a[j], b[j], c[j], d[j], i/k) for j in range(len(a))))
    return o+[tuple(pts[-1])]

class Zona:
    def __init__(s, id, lado=1024, n=512, semilla=1, **ajustes):
        bpy.ops.wm.read_factory_settings(use_empty=True); MATS.clear(); PROTO.clear(); s.id, s.L, s.n, s.aj = id, lado, n, ajustes; s.R = random.Random(semilla); s.ru = Ruido(semilla); s.inst, s.sol, s.lug, s.low, s.H = {}, {}, [], {}, None; T.JUEGO = True; s.sonda = None
    # terreno
    def terreno(s, f, mascara=None, lejos=0):
        """f(X, Y) -> altura.  mascara(X, Y, H) -> (camino, cultivo, humedo)"""
        s.f = f; a = np.linspace(-s.L/2, s.L/2, s.n+1); s.X, s.Y = np.meshgrid(a, a); s.H = f(s.X, s.Y); s.K = [np.clip(np.broadcast_to(k, s.X.shape), 0, 1) for k in (mascara(s.X, s.Y, s.H) if mascara else (0, 0, 0))]; s.lejos = lejos
    def alto(s, x, y):
        if s.H is None: return 0.
        u, v = min(max((x/s.L+.5)*s.n, 0), s.n-1e-4), min(max((y/s.L+.5)*s.n, 0), s.n-1e-4); i, j = int(u), int(v); u -= i; v -= j; H = s.H
        return float((H[j, i]*(1-u)+H[j, i+1]*u)*(1-v)+(H[j+1, i]*(1-u)+H[j+1, i+1]*u)*v)
    def pend(s, x, y, d=2): return math.hypot(s.alto(x+d, y)-s.alto(x-d, y), s.alto(x, y+d)-s.alto(x, y-d))/(2*d)
    def masc(s, k, x, y): i, j = int((x/s.L+.5)*s.n), int((y/s.L+.5)*s.n); return float(s.K[k][min(max(j, 0), s.n), min(max(i, 0), s.n)])
    # piezas
    def poner(s, n, x, y, z=None, g=0, e=1, inc=(0, 0), hundir=0.):
        """z=None: sobre el terreno."""
        z = s.alto(x, y)-hundir if z is None else z; e = (e, e, e) if isinstance(e, (int, float)) else e
        M = Matrix.Translation((x, y, z)) @ rot(inc[0], inc[1], g) @ Matrix.Diagonal((*e, 1)); s.inst.setdefault(n, []).append(M); return M
    def solido(s, n, *f):
        """caja: ('c', cx, cy, z0, z1, sx, sy[, giro])  cilindro: ('o', cx, cy, z0, z1, r)  rampa hacia +y: ('r', cx, cy, z0, z1, sx, sy[, giro])"""
        s.sol.setdefault(n, []).extend(f)
    def lugar(s, id, nombre, texto, x, y, r=14, z=None): s.lug.append(dict(id=id, nombre=nombre, texto=texto, p=[round(x, 1), round(s.alto(x, y) if z is None else z, 1), round(-y, 1)], r=r))
    def regar(s, n, cuantos, area, cond=lambda x, y: True, e=(.8, 1.3), sep=0, inc=4, hundir=.1, intentos=8):
        """Siembra piezas al azar en area=(x0,y0,x1,y1) donde se cumpla cond."""
        P = []; ns = n if isinstance(n, (list, tuple)) else [n]
        for _ in range(cuantos*intentos):
            if len(P) >= cuantos: break
            x, y = s.R.uniform(area[0], area[2]), s.R.uniform(area[1], area[3])
            if not cond(x, y) or (sep and any((x-a)**2+(y-b)**2 < sep*sep for a, b in P)): continue
            P.append((x, y)); k = s.R.uniform(*e); s.poner(s.R.choice(ns), x, y, g=s.R.uniform(0, 360), e=k, inc=(s.R.uniform(-inc, inc), s.R.uniform(-inc, inc)), hundir=hundir*k)
        return P
    # ---------- salida
    def exportar(s, sondas=None, muestras=24, ao=True):
        """sondas=((x0,y0,z0),(x1,y1,z1),(nx,ny,nz)) en ejes de Blender"""
        for n in list(PROTO):
            if n not in s.inst and not (n.endswith('~') and n[:-1] in s.inst): PROTO.pop(n)
        obs = {n: bpy.data.objects.new(n, me) for n, me in PROTO.items()}; [bpy.context.collection.objects.link(o) for o in obs.values()]; sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.world = bpy.data.worlds.new('w'); sc.world.use_nodes = True
        for o in obs.values(): o.data.validate()
        lo = {}
        for n, o in obs.items():
            if n.endswith('~') or n+'~' in obs: continue
            k = sum(len(p.vertices)-2 for p in o.data.polygons); q = s.low.get(n)
            if isinstance(q, str): continue
            if k > 260:
                m = o.modifiers.new('d', 'DECIMATE'); m.ratio = q or max(.05, min(.4, 420/k+.07)); me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); o.modifiers.clear(); me.name = n+'~'; lo[n+'~'] = me
        if ao:
            tam = [max(o.dimensions)+4 for o in obs.values()]; x = 0
            sc.cycles.samples = 20; sc.world.light_settings.distance = 2.2
            for o, t in zip(obs.values(), tam): o.location = (x+t/2, 0, 0); x += t+8; o.data.color_attributes.new('oc', 'BYTE_COLOR', 'POINT'); o.data.color_attributes.active_color_index = o.data.color_attributes.render_color_index = 0
            bpy.ops.object.select_all(action='SELECT'); bpy.context.view_layer.objects.active = next(iter(obs.values())); bpy.ops.object.bake(type='AO', target='VERTEX_COLORS')
            for o in obs.values(): o.location = (0, 0, 0)
        di('sombra de contacto'); s._binario({**{n: o.data for n, o in obs.items()}, **lo})
        for o in obs.values(): bpy.data.objects.remove(o)
        j = dict(id=s.id, lado=s.L, n=s.n, **s.aj, lugares=s.lug, solidos={n: [[a[0]]+[round(float(v), 3) for v in a[1:]] for a in f] for n, f in s.sol.items() if n in s.inst}, inst={})
        C = Matrix(((1, 0, 0, 0), (0, 0, 1, 0), (0, -1, 0, 0), (0, 0, 0, 1))); Ci = C.inverted()
        for n, L in s.inst.items():
            a = []
            for M in L: p, q, e = (C @ M @ Ci).decompose(); a += [round(p.x, 2), round(p.y, 2), round(p.z, 2)]+[round(v, 4) for v in (q.x, q.y, q.z, q.w)]+[round(v, 3) for v in (e.x, e.y, e.z)]
            j['inst'][n] = a
        if s.H is not None: s._terreno(j)
        viejo = f'{OUT}/{s.id}.json'
        if sondas and os.environ.get('SONDAS') == 'igual': j['sondas'] = json.load(open(viejo))['sondas']      # la luz ya horneada sigue sirviendo si solo se agrega una pieza
        elif sondas: s._sondas(j, sondas, muestras)
        json.dump(j, open(f'{OUT}/{s.id}.json', 'w'), separators=(',', ':'), ensure_ascii=False); tri = sum(s.tri.get(n, 0)*len(L) for n, L in s.inst.items()); di('LISTO', s.id, 'piezas', len(PROTO), 'copias', sum(map(len, s.inst.values())), 'tri %.1fM' % (tri/1e6), 'KB', {e: os.path.getsize(f'{OUT}/{s.id}.{e}')//1024 for e in ('bin', 'json', 'alt', 'luz') if os.path.exists(f'{OUT}/{s.id}.{e}')})
    def _binario(s, mallas):
        """Formato propio: posicion u16x3 + sombra u8 + normal i8x3 = 12 bytes por vertice."""
        cab, blo, off, s.tri = {}, [], 0, {}
        for n, me in mallas.items():
            me.calc_loop_triangles(); nl = len(me.loops); co = np.empty(len(me.vertices)*3, 'f'); me.vertices.foreach_get('co', co); co = co.reshape(-1, 3); li = np.empty(nl, 'i'); me.loops.foreach_get('vertex_index', li); no = np.empty(nl*3, 'f'); me.corner_normals.foreach_get('vector', no); no = no.reshape(-1, 3)
            tr = np.empty(len(me.loop_triangles)*3, 'i'); me.loop_triangles.foreach_get('loops', tr); mi = np.empty(len(me.loop_triangles), 'i'); me.loop_triangles.foreach_get('material_index', mi); oc = np.ones(len(co), 'f')
            if me.color_attributes:
                a = me.color_attributes[0]; t = np.empty(len(a.data)*4, 'f'); a.data.foreach_get('color', t); t = t.reshape(-1, 4)[:, 0]
                if a.domain == 'POINT': oc = t
                else: oc = np.zeros(len(co), 'f'); np.maximum.at(oc, li, t)
            co = co[:, [0, 2, 1]]*(1, 1, -1); no = no[:, [0, 2, 1]]*(1, 1, -1); mn, mx = co.min(0), co.max(0); ex = np.maximum(mx-mn, 1e-4); q = np.round((co-mn)/ex*65535).astype('u2'); s.tri[n] = len(mi); partes = []
            for m in np.unique(mi):
                L = tr.reshape(-1, 3)[mi == m].ravel(); reg = np.zeros(len(L), dtype=[('p', '<u2', 3), ('o', '<u2'), ('n', 'i1', 4)]); v = li[L]; reg['p'] = q[v]; reg['o'] = np.round(np.clip(oc[v], 0, 1)**.5*65535); reg['n'][:, :3] = np.round(no[L]*127); u, inv = np.unique(reg, return_inverse=True); b = u.tobytes(); ix = inv.ravel().astype('<u2' if len(u) < 65536 else '<u4').tobytes(); ix += b'\0'*(-len(ix) % 4)
                partes.append([me.materials[m].name if m < len(me.materials) and me.materials[m] else 'muro', off, len(u), off+len(b), len(L), 2 if len(u) < 65536 else 4]); blo += [b, ix]; off += len(b)+len(ix)
            cab[n] = dict(min=[round(float(x), 4) for x in mn], ex=[round(float(x), 4) for x in ex], p=partes)
        h = json.dumps(cab, separators=(',', ':')).encode(); h += b' '*(-len(h) % 4); open(f'{OUT}/{s.id}.bin', 'wb').write(len(h).to_bytes(4, 'little')+h+b''.join(blo))
    def _terreno(s, j):
        def cod(H): a, b = float(H.min()), float(H.max())+1e-3; return [round(a, 3), round(b, 3)], np.round((H[::-1]-a)/(b-a)*65535).astype('<u2').tobytes()      # filas: de z- a z+
        r, a = cod(s.H); H = s.H; b = H.copy()          # luz de cielo aproximada del terreno: cuanto sobresale contra su entorno
        for _ in range(12): b = (np.roll(b, 1, 0)+np.roll(b, -1, 0)+np.roll(b, 1, 1)+np.roll(b, -1, 1)+b)/5
        ao = np.clip(.82+(H-b)*.10, .3, 1); k = np.stack([*s.K, ao], -1)[::-1]; o = a+(np.clip(k, 0, 1)*255+.5).astype('u1').tobytes(); j['alt'] = r
        if s.lejos: m = 420; q = np.linspace(-s.lejos/2, s.lejos/2, m+1); X, Y = np.meshgrid(q, q); r2, c = cod(s.f(X, Y)); o += c; j['lejos'] = dict(lado=s.lejos, n=m, alt=r2)
        open(f'{OUT}/{s.id}.alt', 'wb').write(o)
    def _sondas(s, j, caja, muestras):
        """Cubos ambientales: RGB = luz de lamparas (con rebotes), A = cuanto cielo se ve."""
        A, B, N = caja
        for n, L in s.inst.items():
            me = PROTO.get(n+'~') or bpy.data.meshes.get(n+'~') or PROTO[n]
            for M in L: o = bpy.data.objects.new(n, me); bpy.context.collection.objects.link(o); o.matrix_world = M
        if s.H is not None:
            k = max(1, s.n//200); X, Y, H = (q[::k, ::k] for q in (s.X, s.Y, s.H)); h, w = X.shape; i = np.arange((h-1)*(w-1)); i = i+i//(w-1); me = bpy.data.meshes.new('suelo'); me.from_pydata(np.stack([X, Y, H], -1).reshape(-1, 3).tolist(), [], np.stack([i, i+1, i+w+1, i+w], -1).tolist()); me.materials.append(MATS['tierra']); o = bpy.data.objects.new('suelo', me); bpy.context.collection.objects.link(o)
        g = [np.linspace(A[k], B[k], N[k]) if N[k] > 1 else np.array([A[k]]) for k in range(3)]; P = np.stack(np.meshgrid(*g, indexing='ij'), -1).reshape(-1, 3)
        if s.aj.get('sondaSuelo'): P[:, 2] += np.array([s.alto(x, y) for x, y in P[:, :2]])
        V = []; e = .004
        for d in ((1, 0, 0), (-1, 0, 0), (0, 1, 0), (0, -1, 0), (0, 0, 1), (0, 0, -1)): d = np.array(d, float); u = np.abs(np.array([d[1], d[2], d[0]])); w = np.cross(d, u); q = P+d*.01; V.append(np.stack([q+u*e, q-u*e*.5+w*e*.87, q-u*e*.5-w*e*.87], 1))
        V = np.stack(V, 1).reshape(-1, 3); me = bpy.data.meshes.new('sondas'); me.from_pydata(V.tolist(), [], np.arange(len(V)).reshape(-1, 3).tolist()); o = bpy.data.objects.new('sondas', me); bpy.context.collection.objects.link(o); m = bpy.data.materials.new('blanco'); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; b.inputs['Specular IOR Level'].default_value = 0; b.inputs['Roughness'].default_value = 1; b.inputs['Base Color'].default_value = (1, 1, 1, 1); me.materials.append(m)
        me.color_attributes.active_color = me.color_attributes.new('luz', 'FLOAT_COLOR', 'POINT'); bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o; sc = bpy.context.scene; c = sc.cycles; c.samples = muestras; c.max_bounces = 5; c.diffuse_bounces = 4; c.sample_clamp_indirect = 4; res = []; fondo = sc.world.node_tree.nodes['Background']; fondo.inputs[0].default_value = (1, 1, 1, 1)
        for fase in (0, 1):
            fondo.inputs[1].default_value = fase
            if fase:
                for q in bpy.data.materials: 
                    p = q.node_tree and q.node_tree.nodes.get('Principled BSDF')
                    if p: p.inputs['Emission Strength'].default_value = 0
            elif not any(k.startswith(('luz', 'vent')) for k in MATS): res.append(np.zeros((*N, 6, 3), 'f')); continue
            bpy.ops.object.bake(type='DIFFUSE', pass_filter={'DIRECT', 'INDIRECT'}, target='VERTEX_COLORS'); a = np.empty(len(V)*4, 'f'); me.color_attributes['luz'].data.foreach_get('color', a); res.append(a.reshape(*N, 6, 3, 4)[..., :3].mean(-2)); di('sondas', fase, 'media %.3f' % res[-1].mean())
        L = np.concatenate([np.minimum(res[0], max(np.percentile(res[0], 99.9), 1e-6)), res[1].mean(-1, keepdims=True)], -1); t = L.sum((-1, -2)); W = (t > np.percentile(t, 60)*.03).astype('f')[..., None, None]; Q = L*W
        for _ in range(5):
            a, b = Q.copy(), W.copy()
            for ax in range(3):
                for d in (1, -1):
                    if N[ax] > 2: a += np.roll(Q, d, ax); b += np.roll(W, d, ax)
            f = (W == 0) & (b > 0); Q = np.where(f, a/np.maximum(b, 1), Q); W = np.where(f, 1, W)
        h = Q.astype('f')[:, ::-1][:, :, :, [0, 1, 4, 5, 3, 2]].transpose(1, 2, 3, 0, 4); h.astype(np.float16).tofile(f'{OUT}/{s.id}.luz'); j['sondas'] = dict(n=[N[0], N[2], N[1]], min=[A[0], A[2], -B[1]], max=[B[0], B[2], -A[1]])

# ---------- piezas naturales compartidas
def malla(nombre, V, F, mat, suav=60): me = bpy.data.meshes.new(nombre); me.from_pydata([tuple(v) for v in V], [], F); me.update(); return T.finish(me, nombre, None, mat, None, suav)
def roca(nombre, r=1., mat='roca', semilla=1, achatar=.7, corte=8, sub=3):
    """Pena facetada: esfera recortada por planos y desgastada."""
    with grupo(nombre):
        q = random.Random(semilla); bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=sub, radius=1); pl = [(Vector((q.gauss(0, 1), q.gauss(0, 1), q.gauss(0, .7))).normalized(), q.uniform(.55, .85)) for _ in range(corte)]; ru = Ruido(semilla)
        for v in bm.verts:
            for n, d in pl:
                e = v.co.dot(n)-d
                if e > 0: v.co -= n*e*.94
            v.co *= 1+.10*float(ru(np.array(v.co.x*2.3+v.co.z), np.array(v.co.y*2.3-v.co.z*1.7))); v.co.z *= achatar; v.co *= r
        me = bpy.data.meshes.new(nombre); bm.to_mesh(me); bm.free(); T.finish(me, nombre, None, mat, None, 32)
def hojas(q, centros, tam, mat, porc=20, plano=.4):
    """Manojos de hojas de geometria real; la normal sale del centro del manojo para que la luz envuelva la copa."""
    V, F = [], []; nor = []
    for c, r in centros:
        c = Vector(c)
        for _ in range(porc):
            d = Vector((q.gauss(0, 1), q.gauss(0, 1), q.gauss(0, 1)*(1-plano)+.15)).normalized(); p = c+Vector((d.x*r, d.y*r, d.z*r*.75))*q.uniform(.55, 1); a = d.cross(Vector((q.gauss(0, 1), q.gauss(0, 1), q.gauss(0, 1)))).normalized(); b = (d.cross(a)*.6+d*.6).normalized(); t = tam*q.uniform(.7, 1.3); i = len(V); V += [p-a*t*.4, p+b*t, p+a*t*.4, p-b*t*.55]; F.append((i, i+1, i+2, i+3)); nor += [(d+Vector((0, 0, .35))).normalized()]*4
    me = bpy.data.meshes.new('hojas'); me.from_pydata(V, [], F); me.materials.append(MATS[mat]); me.shade_smooth(); me.normals_split_custom_set_from_vertices(nor); o = bpy.data.objects.new('hojas', me); bpy.context.collection.objects.link(o); return o
def tronco(q, pts, r0, r1, mat='corteza', sec=8):
    """Tronco organico con grosor que cambia y ondulado."""
    P = [Vector(p) for p in curva(pts, 4)]; V, F = [], []; n = len(P); f = q.uniform(0, 6)
    for i, p in enumerate(P):
        d = (P[min(i+1, n-1)]-P[max(i-1, 0)]).normalized(); a = d.cross(Vector((.3, 1, .1))).normalized(); b = d.cross(a); t = i/(n-1); r = r0+(r1-r0)*t**.7
        for k in range(sec): w = 2*PI*k/sec; rr = r*(1+.12*math.sin(k*2.4+f+i*.6)); V.append(p+a*math.cos(w)*rr+b*math.sin(w)*rr)
    for i in range(n-1):
        for k in range(sec): e = (k+1) % sec; F.append((i*sec+k, i*sec+e, (i+1)*sec+e, (i+1)*sec+k))
    F.append(tuple(range((n-1)*sec, n*sec))); o = malla('tronco', V, F, mat); return P
def arbol(nombre, semilla, alto, copa, hoja, tam=.4, ramas=9, porc=26, mat='corteza', forma='copa', lo=.22):
    for nn, porc, tam in ((nombre, porc, tam), (nombre+'~', max(4 if lo > .2 else 2, round(porc*lo)), tam*(2.05 if lo > .2 else 2.9))): _arbol(nn, semilla, alto, copa, hoja, tam, ramas, porc, mat, forma)
def _arbol(nombre, semilla, alto, copa, hoja, tam, ramas, porc, mat, forma):
    with grupo(nombre):
        q = random.Random(semilla); r = alto*.028; P = tronco(q, [(0, 0, -.3), (q.uniform(-.03, .03)*alto, q.uniform(-.03, .03)*alto, alto*.35), (q.uniform(-.07, .07)*alto, q.uniform(-.07, .07)*alto, alto*.7), (q.uniform(-.06, .06)*alto, 0, alto*.96)], r*1.5, r*.25, mat); C = []
        for i in range(ramas):
            t = (i+.5)/ramas; h = .30+.66*t if forma == 'copa' else .14+.84*t; b = P[min(int(h*len(P)), len(P)-1)]; a = i*2.4+q.uniform(-.4, .4); L = copa*(math.sin((.25+.7*t)*PI) if forma == 'copa' else (1.02-t)); e = b+Vector((math.cos(a)*L, math.sin(a)*L, (L*.45 if forma == 'copa' else -L*.16)))
            if r > .05: tronco(q, [b, (b+e)/2+Vector((0, 0, L*.12)), e], r*.45*(1.1-t), r*.1, mat, 5)
            if forma == 'copa': C += [(e, copa*.42), ((b+e)/2+Vector((0, 0, copa*.2)), copa*.34)]
            else: C += [(b.lerp(e, k), L*.22+.12*copa) for k in (.35, .65, 1.)]
        C.append((P[-1], copa*(.4 if forma == 'copa' else .15))); hojas(q, C, tam, hoja, porc)
