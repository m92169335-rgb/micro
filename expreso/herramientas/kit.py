# Caja de herramientas para modelar en Blender por código (Z arriba, +X adelante).
import bpy, bmesh, math, random
from mathutils import Vector as V, Matrix, Euler
from mathutils.bvhtree import BVHTree
R = random.Random(4)
def lin(h):
    h = h.lstrip('#'); c = [int(h[i:i+2], 16)/255 for i in (0, 2, 4)]
    return [x/12.92 if x <= .04045 else ((x+.055)/1.055)**2.4 for x in c]
def limpiar(): bpy.ops.wm.read_factory_settings(use_empty=True)
def material(n):
    m = bpy.data.materials.get(n)
    if not m: m = bpy.data.materials.new(n)
    return m
class Pieza:
    todas = []
    def __init__(s, nombre, origen=(0, 0, 0), padre=None):
        s.n, s.o, s.p, s.bm, s.mats = nombre, V(origen), padre, bmesh.new(), []; s.cl = s.bm.loops.layers.float_color.new('Col'); Pieza.todas.append(s)
    def _mete(s, bm, mat, col, var=.05, fn=None):
        if mat not in s.mats: s.mats.append(mat)
        mi = s.mats.index(mat); mp = {}; c = lin(col); k = 1+R.uniform(-var, var); bm.normal_update()
        for v in bm.verts: mp[v] = s.bm.verts.new(v.co)
        for f in bm.faces:
            try: g = s.bm.faces.new([mp[v] for v in f.verts])
            except ValueError: continue
            g.material_index = mi; g.smooth = f.smooth
            for l, l0 in zip(g.loops, f.loops):
                q = c if fn is None else lin(fn(l0.vert.co, f.normal)); l[s.cl] = (q[0]*k, q[1]*k, q[2]*k, 1)
        bm.free(); return s
    def caja(s, c, t, mat='mate', col='#888888', b=.015, rot=(0, 0, 0), seg=1, var=.05, fn=None):
        bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); bmesh.ops.scale(bm, vec=t, verts=bm.verts)
        if b: bmesh.ops.bevel(bm, geom=bm.edges[:], offset=min(b, min(t)*.45), segments=seg, affect='EDGES', profile=.5)
        for f in bm.faces: f.smooth = seg > 1
        bmesh.ops.transform(bm, matrix=Matrix.Translation(c) @ Euler([math.radians(a) for a in rot]).to_matrix().to_4x4(), verts=bm.verts)
        return s._mete(bm, mat, col, var, fn)
    def torno(s, base, eje, perfil, seg=20, mat='mate', col='#888888', var=.03, fn=None, tapas=True):
        """perfil: [(radio, avance)] a lo largo de eje."""
        bm = bmesh.new(); e = V(eje).normalized(); a = e.orthogonal().normalized(); b_ = e.cross(a); ani = []
        for r, h in perfil:
            p = V(base)+e*h
            ani.append([bm.verts.new(p)] if r < 1e-4 else [bm.verts.new(p+(a*math.cos(t)+b_*math.sin(t))*r) for t in (2*math.pi*i/seg for i in range(seg))])
        for A, B in zip(ani, ani[1:]):
            for i in range(seg):
                j = (i+1) % seg; vs = [A[i % len(A)], A[j % len(A)], B[j % len(B)], B[i % len(B)]]; vs = list(dict.fromkeys(vs))
                if len(vs) > 2: bm.faces.new(vs).smooth = True
        for A, inv in ((ani[0], 1), (ani[-1], 0)):
            if tapas and len(A) > 1: bm.faces.new(A[::-1] if inv else A).smooth = False
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces); return s._mete(bm, mat, col, var, fn)
    def cil(s, p0, p1, r, r1=None, seg=16, mat='mate', col='#888888', b=0, var=.03):
        p0, p1 = V(p0), V(p1); L = (p1-p0).length; r1 = r if r1 is None else r1
        pf = [(r-b, 0), (r, b), (r1, L-b), (r1-b, L)] if b else [(r, 0), (r1, L)]
        return s.torno(p0, p1-p0, pf, seg, mat, col, var)
    def bola(s, c, r, mat='mate', col='#888888', seg=16, rot=(0, 0, 0), var=.03, fn=None):
        r = (r, r, r) if not hasattr(r, '__len__') else r; bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=max(6, seg*2//3), radius=1)
        bmesh.ops.transform(bm, matrix=Matrix.Translation(c) @ Euler([math.radians(a) for a in rot]).to_matrix().to_4x4() @ Matrix.Diagonal((*r, 1)), verts=bm.verts)
        for f in bm.faces: f.smooth = True
        return s._mete(bm, mat, col, var, fn)
    def prisma(s, pts, a, b, eje='y', mat='mate', col='#888888', bis=0, seg=1, var=.04, fn=None):
        """Extruye un polígono 2D. eje y: pts=(x,z); eje x: pts=(y,z); eje z: pts=(x,y)."""
        m = {'y': lambda p, t: (p[0], t, p[1]), 'x': lambda p, t: (t, p[0], p[1]), 'z': lambda p, t: (p[0], p[1], t)}[eje]
        bm = bmesh.new(); A = [bm.verts.new(m(p, a)) for p in pts]; B = [bm.verts.new(m(p, b)) for p in pts]; n = len(pts)
        bm.faces.new(A); bm.faces.new(B[::-1])
        for i in range(n): bm.faces.new([A[i], A[(i+1) % n], B[(i+1) % n], B[i]])
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        if bis: bmesh.ops.bevel(bm, geom=bm.edges[:], offset=bis, segments=seg, affect='EDGES', profile=.5)
        for f in bm.faces: f.smooth = seg > 1
        return s._mete(bm, mat, col, var, fn)
    def tubo(s, pts, r, seg=8, mat='mate', col='#888888'):
        for p, q in zip(pts, pts[1:]): s.cil(p, q, r, seg=seg, mat=mat, col=col)
        for p in pts[1:-1]: s.bola(p, r, mat, col, 8)
        return s
    def organico(s, bolas, fn, vox=.03, caras=1500, mat='pelo'):
        """Une elipsoides [(c, r, rot)] en una sola piel suave."""
        bm = bmesh.new()
        for c, r, rot in bolas:
            t = bmesh.new(); bmesh.ops.create_uvsphere(t, u_segments=20, v_segments=14, radius=1)
            bmesh.ops.transform(t, matrix=Matrix.Translation(c) @ Euler([math.radians(a) for a in rot]).to_matrix().to_4x4() @ Matrix.Diagonal((*r, 1)), verts=t.verts)
            me = bpy.data.meshes.new('t'); t.to_mesh(me); t.free(); bm.from_mesh(me)
        me = bpy.data.meshes.new('o'); bm.to_mesh(me); bm.free(); ob = bpy.data.objects.new('o', me); bpy.context.scene.collection.objects.link(ob)
        m = ob.modifiers.new('r', 'REMESH'); m.mode = 'VOXEL'; m.voxel_size = vox
        m = ob.modifiers.new('s', 'SMOOTH'); m.factor = .5; m.iterations = 7
        dg = bpy.context.evaluated_depsgraph_get(); n = len(ob.evaluated_get(dg).data.polygons)
        m = ob.modifiers.new('d', 'DECIMATE'); m.ratio = min(1, caras/max(1, n*2)); dg = bpy.context.evaluated_depsgraph_get()
        bm = bmesh.new(); bm.from_mesh(ob.evaluated_get(dg).to_mesh()); bpy.data.objects.remove(ob)
        for f in bm.faces: f.smooth = True
        return s._mete(bm, mat, '#ffffff', 0, fn)
def terminar(ruta, ao=1.2, rayos=18, fuerza=.75, angulo=38):
    vs, ps = [], []
    for p in Pieza.todas:
        k = len(vs); p.bm.verts.index_update(); vs += [v.co.copy() for v in p.bm.verts]; vid = [i for i, m in enumerate(p.mats) if m.startswith('vidrio') or m in ('foco', 'fuego', 'ventana')]
        ps += [[k+v.index for v in f.verts] for f in p.bm.faces if f.material_index not in vid]
    arbol = BVHTree.FromPolygons(vs, ps); rr = random.Random(1); dirs = []
    while len(dirs) < rayos:
        d = V((rr.uniform(-1, 1), rr.uniform(-1, 1), rr.uniform(-1, 1)))
        if .1 < d.length < 1: dirs.append(d.normalized())
    obs = {}
    for p in Pieza.todas:
        bm = p.bm; bm.normal_update(); uv = bm.loops.layers.uv.new('UVMap'); ca = {}
        for e in bm.edges:
            if len(e.link_faces) == 2: e.smooth = e.calc_face_angle(0) < math.radians(angulo)
        for f in bm.faces:
            n = f.normal; ax = max(range(3), key=lambda i: abs(n[i]))
            for l in f.loops:
                c = l.vert.co; l[uv].uv = [(c.y, c.z), (c.x, c.z), (c.x, c.y)][ax]
                if ao:
                    k = (l.vert.index, round(n.x, 1), round(n.y, 1), round(n.z, 1))
                    if k not in ca:
                        o = c+n*.012+(f.calc_center_median()-c)*.06; t = 0
                        for d in dirs:
                            q = (d+n*1.02).normalized(); h = arbol.ray_cast(o, q, ao)[3]; t += 1 if h is None else min(1, h/ao)**.6
                        ca[k] = 1-fuerza*(1-t/rayos)
                    a = ca[k]; q = l[p.cl]; l[p.cl] = (q[0]*a, q[1]*a, q[2]*a, 1)
        bmesh.ops.translate(bm, verts=bm.verts, vec=-p.o); me = bpy.data.meshes.new(p.n); bm.to_mesh(me); bm.free()
        for m in p.mats: me.materials.append(material(m))
        me.color_attributes.active_color_index = 0; me.color_attributes.render_color_index = 0
        ob = bpy.data.objects.new(p.n, me); bpy.context.scene.collection.objects.link(ob); obs[p.n] = ob
        ob.location = p.o
        if p.p: ob.parent = obs[p.p]; ob.location = p.o-next(x.o for x in Pieza.todas if x.n == p.p)
    bpy.ops.export_scene.gltf(filepath=ruta, export_format='GLB', export_yup=True, export_vertex_color='ACTIVE', export_animations=False, export_apply=False)
    t = sum(len(o.data.polygons) for o in obs.values()); print(ruta.split('/')[-1], 'caras', t); Pieza.todas.clear(); return obs
