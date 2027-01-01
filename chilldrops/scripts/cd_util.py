"""Utilidades: constructor de mallas con pesos, colecciones, nodos."""
import bpy, math, random
from mathutils import Matrix, Vector, Euler
from mathutils.bvhtree import BVHTree
from cd_config import PAL

V = Vector


def lin(c):
    """'#rrggbb' o clave de PAL -> RGBA lineal."""
    c = PAL.get(c, c).lstrip("#")
    f = lambda v: v / 12.92 if v <= .04045 else ((v + .055) / 1.055) ** 2.4
    return tuple(f(int(c[i:i + 2], 16) / 255) for i in (0, 2, 4)) + (1.0,)


def smooth(a, b, x):
    t = max(0, min(1, (x - a) / (b - a)))
    return t * t * (3 - 2 * t)


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    return bpy.context.scene


def coll(name, parent=None):
    c = bpy.data.collections.get(name) or bpy.data.collections.new(name)
    parent = parent or bpy.context.scene.collection
    if c.name not in parent.children:
        parent.children.link(c)
    return c


def empty(name, loc=(0, 0, 0), col=None, size=.15, kind="PLAIN_AXES"):
    o = bpy.data.objects.new(name, None)
    o.location, o.empty_display_size, o.empty_display_type = loc, size, kind
    (col or bpy.context.scene.collection).objects.link(o)
    return o


def node(tree, kind, inputs=None, **props):
    """Crea un nodo; `inputs` acepta valores o sockets de salida (los conecta)."""
    n = tree.nodes.new(kind)
    for k, v in props.items():
        setattr(n, k, v)
    for k, v in (inputs or {}).items():
        link(tree, v, n.inputs[k])
    return n


def link(tree, v, sock):
    if isinstance(v, bpy.types.NodeSocket):
        tree.links.new(v, sock)
    elif v is not None:
        sock.default_value = v


def math_n(tree, op, *a, kind="ShaderNodeMath"):
    n = tree.nodes.new(kind)
    n.operation = op
    for i, v in enumerate(a):
        link(tree, v, n.inputs[i])
    return n.outputs[0]


class MB:
    """Mesh Builder: acumula piezas redondeadas en UNA malla con materiales y pesos de hueso."""

    def __init__(self, seed=1):
        self.v, self.f, self.fm, self.w, self.uv = [], [], [], [], {}
        self.mats, self.M, self.rng = [], Matrix.Identity(4), random.Random(seed)

    def add(self, vs, fs, mat, w=None, xf=None):
        if mat not in self.mats:
            self.mats.append(mat)
        mi, b = self.mats.index(mat), len(self.v)
        M = self.M @ xf if xf else self.M
        for p in vs:
            p = V(p)
            q = M @ p
            self.v.append(q)
            self.w.append(w(q) if callable(w) else ({w: 1.0} if w else None))
        self.f += [tuple(i + b for i in f) for f in fs]
        self.fm += [mi] * len(fs)
        return BVHTree.FromPolygons([self.v[i] for i in range(b, len(self.v))], fs) if len(fs) > 60 else None

    def rbox(self, c, size, r, mat, w=None, k=3, m=1, rot=None, deform=None):
        """Caja redondeada. k=segmentos de esquina, m=segmentos planos, deform(p)->p en espacio local."""
        h = [s / 2 for s in size]
        r = min(r, *[x * .999 for x in h])
        ax = []
        for a in h:
            e = [-a + r * (1 - math.tan(math.pi / 4 * (1 - i / k))) for i in range(k + 1)]
            mid = [(-a + r) + (2 * (a - r)) * i / m for i in range(1, m)]
            ax.append(e + mid + [-x for x in reversed(e)])
        idx, vs, fs = {}, [], []

        def vid(key):
            if key not in idx:
                p = V(ax[i][key[i]] for i in range(3))
                inner = V(max(-h[i] + r, min(h[i] - r, p[i])) for i in range(3))
                d = p - inner
                p = inner + d.normalized() * r if d.length > 1e-9 else p
                idx[key] = len(vs)
                vs.append(deform(p) if deform else p)
            return idx[key]
        for a in range(3):
            u, t = (a + 1) % 3, (a + 2) % 3
            for s in (0, len(ax[a]) - 1):
                for i in range(len(ax[u]) - 1):
                    for j in range(len(ax[t]) - 1):
                        q = []
                        for di, dj in ((0, 0), (1, 0), (1, 1), (0, 1)):
                            key = [0] * 3
                            key[a], key[u], key[t] = s, i + di, j + dj
                            q.append(vid(tuple(key)))
                        fs.append(tuple(q if s else reversed(q)))
        xf = Matrix.Translation(c) @ (Euler(rot).to_matrix().to_4x4() if rot else Matrix.Identity(4))
        return self.add(vs, fs, mat, w, xf)

    def ball(self, c, rad, mat, w=None, k=4, rot=None, deform=None):
        rad = (rad,) * 3 if isinstance(rad, (int, float)) else rad
        return self.rbox(c, (2, 2, 2), 1, mat, w, k, 1, rot,
                         lambda p: V((p.x * rad[0], p.y * rad[1], p.z * rad[2])) if not deform
                         else deform(V((p.x * rad[0], p.y * rad[1], p.z * rad[2]))))

    def tube(self, pts, rad, mat, w=None, seg=10, flat=1.0, cap=True):
        """Tubo por puntos, con puntas redondas."""
        pts = [V(p) for p in pts]
        rad = list(rad) if hasattr(rad, "__len__") else [rad] * len(pts)
        if cap:
            d0, d1 = (pts[0] - pts[1]).normalized(), (pts[-1] - pts[-2]).normalized()
            a, b = [(.95, .3), (.6, .8)], [(.6, .8), (.95, .3)]
            p0, r0, p1, r1 = pts[0], rad[0], pts[-1], rad[-1]
            pts = [p0 + d0 * r0 * x for x, _ in a] + pts + [p1 + d1 * r1 * x for x, _ in b]
            rad = [r0 * y for _, y in a] + rad + [r1 * y for _, y in b]
        vs, fs, n = [], [], None
        for i, p in enumerate(pts):
            t = (pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)]).normalized()
            n = (n - t * n.dot(t)) if n else t.orthogonal()
            n = n.normalized() if n.length > 1e-6 else t.orthogonal().normalized()
            b = t.cross(n)
            for s in range(seg):
                a = 2 * math.pi * s / seg
                vs.append(p + (n * math.cos(a) + b * math.sin(a) * flat) * rad[i])
        L = len(pts)
        for i in range(L - 1):
            for s in range(seg):
                s2 = (s + 1) % seg
                fs.append((i * seg + s, i * seg + s2, (i + 1) * seg + s2, (i + 1) * seg + s))
        fs += [tuple(reversed(range(seg))), tuple((L - 1) * seg + s for s in range(seg))]
        return self.add(vs, fs, mat, w)

    def lathe(self, prof, mat, w=None, seg=32, c=(0, 0, 0), rot=None, closed=False, deform=None):
        """Revolución de perfil [(r,z)...]. closed=True cierra el perfil (paredes de vidrio)."""
        vs, fs, n = [], [], len(prof)
        for r, z in prof:
            for s in range(seg):
                a = 2 * math.pi * s / seg
                p = V((max(r, 1e-4) * math.cos(a), max(r, 1e-4) * math.sin(a), z))
                vs.append(deform(p) if deform else p)
        for i in range(n if closed else n - 1):
            j = (i + 1) % n
            for s in range(seg):
                t = (s + 1) % seg
                fs.append((i * seg + s, i * seg + t, j * seg + t, j * seg + s))
        xf = Matrix.Translation(c) @ (Euler(rot).to_matrix().to_4x4() if rot else Matrix.Identity(4))
        return self.add(vs, fs, mat, w, xf)

    def prism(self, outline, depth, mat, w=None, xf=None, bevel=0):
        """Extruye un contorno (x,z) hacia +Y."""
        n = len(outline)
        cx, cz = sum(p[0] for p in outline) / n, sum(p[1] for p in outline) / n
        ins = [(x + (cx - x) * bevel, z + (cz - z) * bevel) for x, z in outline]
        vs = [(x, 0, z) for x, z in ins] + [(x, bevel * .5, z) for x, z in outline] + [(x, depth, z) for x, z in outline]
        fs = [tuple(range(n)), tuple(reversed(range(2 * n, 3 * n)))]
        for i in range(n):
            j = (i + 1) % n
            fs += [(i, j, n + j, n + i), (n + i, n + j, 2 * n + j, 2 * n + i)]
        return self.add(vs, fs, mat, w, xf)

    def decal(self, bvh, fn, mat, w=None, off=.008, nu=12, nv=5, puff=True):
        """Parche fn(u,v)->(x,z) proyectado sobre el frente (-Y) de una pieza: bocas, solapas, botones."""
        vs, fs = [], []
        for j in range(nv + 1):
            for i in range(nu + 1):
                x, z = fn(i / nu, j / nv)
                hit = bvh.ray_cast(V((x, -5, z)), V((0, 1, 0)))[0]
                y = hit.y if hit else -.1
                edge = puff and (i in (0, nu) or j in (0, nv))
                vs.append((x, y - (-.003 if edge else off), z))
        for j in range(nv):
            for i in range(nu):
                a = j * (nu + 1) + i
                fs.append((a, a + 1, a + nu + 2, a + nu + 1))
        self.add(vs, fs, mat, w)

    def cap(self, c, R, d, ang, mat, w=None, seg=24, rings=5):
        """Casquete esférico (iris, pupila, párpado)."""
        q = V((0, 0, 1)).rotation_difference(V(d).normalized())
        vs, fs = [V(c) + q @ V((0, 0, R))], []
        for i in range(1, rings + 1):
            t = ang * i / rings
            vs += [V(c) + q @ V((R * math.sin(t) * math.cos(2 * math.pi * s / seg),
                                 R * math.sin(t) * math.sin(2 * math.pi * s / seg), R * math.cos(t))) for s in range(seg)]
        for s in range(seg):
            fs.append((0, 1 + s, 1 + (s + 1) % seg))
            for i in range(rings - 1):
                a = 1 + i * seg
                fs.append((a + s, a + seg + s, a + seg + (s + 1) % seg, a + (s + 1) % seg))
        self.add(vs, fs, mat, w)

    def build(self, name, col, recalc=True):
        me = bpy.data.meshes.new(name)
        me.from_pydata(self.v, [], self.f)
        for m in self.mats:
            me.materials.append(m)
        me.polygons.foreach_set("material_index", self.fm)
        me.polygons.foreach_set("use_smooth", [True] * len(self.f))
        if recalc:
            import bmesh
            bm = bmesh.new(); bm.from_mesh(me)
            bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
            bm.to_mesh(me); bm.free()
        # 'rest' = posición en reposo: las telas no "nadan" al deformarse
        at = me.attributes.new("rest", "FLOAT_VECTOR", "POINT")
        at.data.foreach_set("vector", [x for p in self.v for x in p])
        o = bpy.data.objects.new(name, me)
        col.objects.link(o)
        groups = {}
        for i, w in enumerate(self.w):
            for b, k in (w or {}).items():
                if k > .001:
                    groups.setdefault(b, {}).setdefault(round(k, 3), []).append(i)
        for b, d in groups.items():
            g = o.vertex_groups.new(name=b)
            for k, ids in d.items():
                g.add(ids, k, "REPLACE")
        # aristas vivas en caras casi planas (tapas, prismas)
        me.set_sharp_from_angle(angle=math.radians(50))
        me.update()
        return o
