"""Taller KUWON: herramientas de modelado para Blender (sin biblioteca de modelos: todo nace aqui)."""
import bpy, bmesh, math
from mathutils import Matrix, Vector

MATS, JOINTS = {}, {}
JUEGO = False      # True = version ligera para el videojuego
def _q(n, k, m): return max(m, int(round(n*k))) if JUEGO else n

# ---------- articulaciones ----------
def joint(name, pos, parent=None):
    e = bpy.data.objects.new(name, None)
    e.empty_display_size = .04
    bpy.context.collection.objects.link(e)
    e.matrix_world = Matrix.Translation(pos)
    if parent:
        p = JOINTS[parent][0]
        e.parent = p
        e.matrix_parent_inverse = Matrix.Translation(-JOINTS[parent][1])
    JOINTS[name] = (e, Vector(pos))
    return e

def finish(me, name, jnt, mat, M=None, smooth=35, mods=()):
    if M is not None: me.transform(M)
    o = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(o)
    me.materials.append(MATS[mat])
    for kind, kw in mods:
        m = o.modifiers.new(kind, kind)
        for k, v in kw.items(): setattr(m, k, v)
    me.shade_auto_smooth(angle=math.radians(smooth)) if hasattr(me, 'shade_auto_smooth') else None
    for p in me.polygons: p.use_smooth = True
    if mods or True:
        w = o.modifiers.new('wn', 'WEIGHTED_NORMAL'); w.keep_sharp = True; w.weight = 60
    if jnt:
        e, pos = JOINTS[jnt]
        o.parent = e
        o.matrix_parent_inverse = Matrix.Translation(-pos)
    return o

# ---------- superficies ----------
def _cat(p0, p1, p2, p3, u):
    return .5*((2*p1)+(-p0+p2)*u+(2*p0-5*p1+4*p2-p3)*u*u+(-p0+3*p1-3*p2+p3)*u**3)

def surf(secs):
    """secs: [(z, rx, ry, cx, cy, n)] de abajo a arriba. Devuelve P(t, angulo)."""
    S = [tuple(s)+(0, 0, 2.0)[len(s)-3:] if len(s) < 6 else tuple(s) for s in secs]
    n = len(S)-1
    def at(t):
        f = min(max(t, 0), 1)*n; i = min(int(f), n-1); u = f-i
        g = lambda k: S[min(max(k, 0), n)]
        a, b, c, d = g(i-1), g(i), g(i+1), g(i+2)
        if i == 0: a = tuple(2*b[k]-c[k] for k in range(6))
        if i == n-1: d = tuple(2*c[k]-b[k] for k in range(6))
        return [_cat(a[k], b[k], c[k], d[k], u) for k in range(6)]
    def P(t, ang, inset=0.):
        z, rx, ry, cx, cy, e = at(t)
        c, s = math.cos(ang), math.sin(ang); q = 2/max(e, 1.2)
        rx, ry = max(rx-inset, .0005), max(ry-inset, .0005)
        return Vector((cx+rx*math.copysign(abs(c)**q, c), cy+ry*math.copysign(abs(s)**q, s), z))
    return P

def shell(name, secs, jnt, mat, a=(0, 360), t=(0, 1), th=.007, nu=48, nv=18, rc=.012, inset=0., gap=0., bev=.0022, M=None):
    """Placa curva con grosor, esquinas redondeadas y canto biselado."""
    P = surf(secs) if not callable(secs) else secs
    if JUEGO: nu, nv = _q(nu*min(1, (a[1]-a[0])/360*1.7), .52, 5)+(a[1]-a[0] >= 360), _q(nv*min(1, (t[1]-t[0])*1.25), .42, 3)
    full = a[1]-a[0] >= 360
    t0, t1 = t; a0, a1 = math.radians(a[0]), math.radians(a[1])
    mid = lambda tt: P(tt, (a0+a1)/2, inset)
    L = max(sum((mid(t0+(t1-t0)*(i+1)/12)-mid(t0+(t1-t0)*i/12)).length for i in range(12)), 1e-4)
    t0 += gap/L*(t1-t0)/2; t1 -= gap/L*(t[1]-t[0])/2
    k = min(rc/L, .45)
    vs = sorted(({0, .3*k, k, 1-k, 1-.3*k, 1} if JUEGO else {0, .15*k, .4*k, .7*k, k, 1-k, 1-.7*k, 1-.4*k, 1-.15*k, 1}) | {k+(1-2*k)*i/nv for i in range(1, nv)}) if not full else [i/nv for i in range(nv+1)]
    bm = bmesh.new(); rows = []
    for v in vs:
        tt = t0+(t1-t0)*v
        W = sum((P(tt, a0+(a1-a0)*(i+1)/10, inset)-P(tt, a0+(a1-a0)*i/10, inset)).length for i in range(10))+1e-6
        e = gap/2/W
        if not full:
            d = min(v, 1-v)*L; r = min(rc, L*.45)
            if d < r: e += (r-math.sqrt(max(r*r-(r-d)**2, 0)))/W
        e = min(e, .48)
        cnt = nu if full else nu+1
        rows.append([bm.verts.new(P(tt, a0+(a1-a0)*(i/nu if full else e+(1-2*e)*i/nu), inset)) for i in range(cnt)])
    for r0, r1 in zip(rows, rows[1:]):
        m = len(r0)
        for i in range(m if full else m-1):
            j = (i+1) % m
            bm.faces.new((r0[i], r0[j], r1[j], r1[i]))
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    mods = []
    if th: mods.append(('SOLIDIFY', dict(thickness=th, offset=-1, use_even_offset=True, use_rim_only=JUEGO)))
    if bev: mods.append(('BEVEL', dict(width=bev, segments=1 if JUEGO else 2, limit_method='ANGLE', angle_limit=math.radians(50))))
    return finish(me, name, jnt, mat, M, 40, mods)

def core(name, secs, jnt, mat, M=None, nu=40, nv=16, inset=0.):
    """Volumen cerrado (interior)."""
    P = surf(secs); bm = bmesh.new()
    if JUEGO: nu, nv = _q(nu, .5, 8), _q(nv, .5, 2)
    rows = [[bm.verts.new(P(v/nv, 2*math.pi*i/nu, inset)) for i in range(nu)] for v in range(nv+1)]
    for r0, r1 in zip(rows, rows[1:]):
        for i in range(nu): bm.faces.new((r0[i], r0[(i+1) % nu], r1[(i+1) % nu], r1[i]))
    bm.faces.new(rows[0][::-1]); bm.faces.new(rows[-1])
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    return finish(me, name, jnt, mat, M, 45)

# ---------- piezas mecanicas ----------
AX = {'z': Matrix.Identity(4), 'x': Matrix.Rotation(math.pi/2, 4, 'Y'), 'y': Matrix.Rotation(math.pi/2, 4, 'X')}  # 'y' mira al frente (-Y)

def lathe(name, prof, pos, jnt, mat, axis='z', seg=40, M=None):
    """Torno: prof=[(radio, altura)] cerrado en el eje."""
    if JUEGO: seg = _q(seg, .55, 8)
    bm = bmesh.new(); rows = []
    for r, h in prof:
        rows.append([bm.verts.new((0, 0, h))] if r < 1e-6 else [bm.verts.new((r*math.cos(2*math.pi*i/seg), r*math.sin(2*math.pi*i/seg), h)) for i in range(seg)])
    for r0, r1 in zip(rows, rows[1:]):
        for i in range(seg):
            j = (i+1) % seg
            if len(r0) == 1 and len(r1) == 1: break
            if len(r0) == 1: bm.faces.new((r0[0], r1[j], r1[i]))
            elif len(r1) == 1: bm.faces.new((r0[i], r0[j], r1[0]))
            else: bm.faces.new((r0[i], r0[j], r1[j], r1[i]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    R = M if M is not None else AX[axis]
    return finish(me, name, jnt, mat, Matrix.Translation(pos) @ R, 32)

def cyl(name, r, h, pos, jnt, mat, axis='z', b=.002, seg=32, M=None):
    b = min(b, r*.4, h*.4)
    return lathe(name, [(0, -h/2), (r-b, -h/2), (r-b*.3, -h/2+b*.3), (r, -h/2+b), (r, h/2-b), (r-b*.3, h/2-b*.3), (r-b, h/2), (0, h/2)], pos, jnt, mat, axis, seg, M)

def ring(name, R, r, pos, jnt, mat, axis='z', seg=48, sec=12, M=None):
    if JUEGO: sec = 6
    p = [(R+r*math.cos(2*math.pi*i/sec), r*math.sin(2*math.pi*i/sec)) for i in range(sec+1)]
    o = lathe(name, p, pos, jnt, mat, axis, seg, M)
    bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(o.data); bm.free()
    return o

def screw(pos, jnt, axis='y', r=.0045, mat='acero', M=None):
    R = M if M is not None else AX[axis]
    if JUEGO: return lathe('tornillo', [(r, -r*.3), (r, r*.35), (r*.7, r*.6), (0, r*.45)], pos, jnt, mat, axis, 10, R)
    lathe('tornillo', [(0, -r), (r, -r), (r, r*.35), (r*.8, r*.6), (r*.52, r*.6), (r*.5, r*.1), (0, r*.1)], pos, jnt, mat, axis, 12, R)

def box(name, size, pos, jnt, mat, b=.004, R=None, seg=3):
    if JUEGO: seg = 1
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
    bmesh.ops.scale(bm, vec=size, verts=bm.verts)
    bmesh.ops.bevel(bm, geom=bm.edges[:], offset=min(b, min(size)*.45), segments=seg, profile=.5, affect='EDGES')
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    return finish(me, name, jnt, mat, Matrix.Translation(pos) @ (R or Matrix.Identity(4)), 40)

def tube(name, pts, r, jnt, mat, sec=10, res=8):
    """Tubo suave por puntos."""
    if JUEGO: sec, res = 5, 4
    cu = bpy.data.curves.new(name, 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = r; cu.bevel_resolution = max(sec//4, 1); cu.resolution_u = res; cu.use_fill_caps = True
    sp = cu.splines.new('BEZIER'); sp.bezier_points.add(len(pts)-1)
    for bp, p in zip(sp.bezier_points, pts):
        bp.co = p; bp.handle_left_type = bp.handle_right_type = 'AUTO'
    return _curve(cu, name, jnt, mat)

def _curve(cu, name, jnt, mat, M=None):
    o = bpy.data.objects.new('tmp', cu); bpy.context.collection.objects.link(o)
    dg = bpy.context.evaluated_depsgraph_get(); dg.update()
    me = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); me.name = name
    bpy.data.objects.remove(o); me.materials.clear()
    return finish(me, name, jnt, mat, M, 40)

def text(s, size, jnt, mat, M, depth=.0006, spacing=1.05):
    cu = bpy.data.curves.new('texto', 'FONT'); cu.body = s; cu.size = size; cu.extrude = depth; cu.align_x = 'CENTER'; cu.align_y = 'CENTER'; cu.space_character = spacing; cu.resolution_u = 1 if JUEGO else 4
    return _curve(cu, 'texto', jnt, mat, M)

def project(o, target, off=.0006):
    """Pega una calcomania a una superficie."""
    m = o.modifiers.new('sw', 'SHRINKWRAP'); m.target = target; m.offset = off; m.wrap_method = 'PROJECT'; m.use_project_y = True; m.use_negative_direction = m.use_positive_direction = True
    return o

# ---------- materiales ----------
def _nt(name):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; MATS[name] = m
    return nt, nt.nodes['Principled BSDF']

def _noise(nt, scale, detail=6, rough=.6, stretch=None):
    n = nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = scale; n.inputs['Detail'].default_value = detail; n.inputs['Roughness'].default_value = rough
    g = nt.nodes.new('ShaderNodeNewGeometry'); v = g.outputs['Position']
    if stretch:
        mp = nt.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = stretch; nt.links.new(v, mp.inputs['Vector']); v = mp.outputs[0]
    nt.links.new(v, n.inputs['Vector']); return n.outputs['Fac']

def _ramp(nt, src, lo, hi):
    r = nt.nodes.new('ShaderNodeMapRange'); r.inputs['From Min'].default_value = lo; r.inputs['From Max'].default_value = hi; r.interpolation_type = 'SMOOTHSTEP'
    nt.links.new(src, r.inputs['Value']); return r.outputs[0]

def _math(nt, op, a, b):
    n = nt.nodes.new('ShaderNodeMath'); n.operation = op; n.use_clamp = True
    for i, x in enumerate((a, b)):
        if hasattr(x, 'links'): nt.links.new(x, n.inputs[i])
        else: n.inputs[i].default_value = x
    return n.outputs[0]

def _mix(nt, f, a, b):
    n = nt.nodes.new('ShaderNodeMix'); n.data_type = 'RGBA'; nt.links.new(f, n.inputs['Factor'])
    for s, x in ((n.inputs[6], a), (n.inputs[7], b)):
        if hasattr(x, 'links'): nt.links.new(x, s)
        else: s.default_value = (*x, 1)
    return n.outputs[2]

def _edge(nt, w):
    b = nt.nodes.new('ShaderNodeBevel'); b.samples = 6; b.inputs['Radius'].default_value = w
    g = nt.nodes.new('ShaderNodeNewGeometry'); d = nt.nodes.new('ShaderNodeVectorMath'); d.operation = 'DOT_PRODUCT'
    nt.links.new(b.outputs[0], d.inputs[0]); nt.links.new(g.outputs['Normal'], d.inputs[1])
    return _math(nt, 'SUBTRACT', 1., d.outputs['Value'])

def _cavity(nt, dist):
    a = nt.nodes.new('ShaderNodeAmbientOcclusion'); a.samples = 6; a.inputs['Distance'].default_value = dist
    return _ramp(nt, a.outputs['AO'], .75, .15)

def painted(name, col, under, rough=.34, wear=.5, grime=.75, coat=.35):
    """Ceramica o pintura: desgaste en cantos, mugre en rincones, vetas y rayones."""
    nt, p = _nt(name); big = _noise(nt, 7); fine = _noise(nt, 60); drip = _noise(nt, 22, stretch=(1, 1, .12))
    tone = _mix(nt, _ramp(nt, big, .3, .75), tuple(c*.86 for c in col), col)
    dirt = _math(nt, 'MULTIPLY', _math(nt, 'ADD', _cavity(nt, .05), _math(nt, 'MULTIPLY', _ramp(nt, drip, .56, .8), .45)), grime)
    c = _mix(nt, dirt, tone, tuple(x*.16+.012 for x in col))
    e = _math(nt, 'ADD', _edge(nt, .009), _math(nt, 'MULTIPLY', _ramp(nt, fine, .66, .72), .02))
    chip = _ramp(nt, _math(nt, 'ADD', _math(nt, 'MULTIPLY', e, 2.2*wear), _math(nt, 'MULTIPLY', _math(nt, 'SUBTRACT', fine, .5), .5)), .1, .16)
    pits = _ramp(nt, _math(nt, 'ADD', _math(nt, 'MULTIPLY', fine, .5), _math(nt, 'MULTIPLY', big, .5)), .635, .65)
    chip = _math(nt, 'MAXIMUM', chip, pits)
    nt.links.new(_mix(nt, chip, c, under), p.inputs['Base Color'])
    rr = _math(nt, 'ADD', _math(nt, 'MULTIPLY', _ramp(nt, big, .3, .7), .14), _math(nt, 'ADD', rough-.07, _math(nt, 'MULTIPLY', dirt, .4)))
    nt.links.new(_math(nt, 'ADD', rr, _math(nt, 'MULTIPLY', chip, .25)), p.inputs['Roughness'])
    p.inputs['Coat Weight'].default_value = coat; p.inputs['Coat Roughness'].default_value = .18
    bp = nt.nodes.new('ShaderNodeBump'); bp.invert = True; bp.inputs['Strength'].default_value = .35; bp.inputs['Distance'].default_value = .0015
    nt.links.new(chip, bp.inputs['Height']); nt.links.new(bp.outputs[0], p.inputs['Normal'])

def metal(name, col, rough=.35, dirt_col=(.02, .015, .01), dirt=.8, brush=None):
    nt, p = _nt(name); p.inputs['Metallic'].default_value = 1
    big = _noise(nt, 14); fine = _noise(nt, 90, stretch=brush)
    d = _math(nt, 'MULTIPLY', _math(nt, 'ADD', _cavity(nt, .025), _math(nt, 'MULTIPLY', _ramp(nt, big, .52, .78), .5)), dirt)
    hi = _ramp(nt, _edge(nt, .002), .02, .2)
    c = _mix(nt, hi, col, tuple(min(1, x*1.5+.08) for x in col))
    nt.links.new(_mix(nt, d, c, dirt_col), p.inputs['Base Color'])
    nt.links.new(_math(nt, 'ADD', _math(nt, 'MULTIPLY', fine, .25), _math(nt, 'ADD', rough-.12, _math(nt, 'MULTIPLY', d, .35))), p.inputs['Roughness'])

def plain(name, col, rough, metallic=0, coat=0, emit=None, trans=0, ior=1.45):
    nt, p = _nt(name); p.inputs['Base Color'].default_value = (*col, 1); p.inputs['Roughness'].default_value = rough; p.inputs['Metallic'].default_value = metallic
    p.inputs['Coat Weight'].default_value = coat; p.inputs['Transmission Weight'].default_value = trans; p.inputs['IOR'].default_value = ior
    if emit: p.inputs['Emission Color'].default_value = (*emit[0], 1); p.inputs['Emission Strength'].default_value = emit[1]
