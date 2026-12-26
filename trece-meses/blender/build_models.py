"""Trece Meses: campo de entrenamiento y manos de Ramiro.
Uso:  blender -b -P build_models.py -- <carpeta_de_salida> [patio|ramiro]
Los colores van en los vértices, con la sombra de contacto horneada."""
import bpy, bmesh, math, random, sys, os
from mathutils import Vector, Matrix, noise
OUT = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else (sys.argv + ['.'])[1]
R = random.Random(13)

OLIVE=(.115,.125,.055); OLIVE_D=(.062,.07,.034); CANVAS=(.20,.19,.10); SKIN=(.40,.215,.125); HAIR=(.018,.013,.01)
LEATHER=(.035,.026,.02); STEEL=(.05,.053,.055); WOOD=(.22,.135,.07); WOOD_D=(.115,.07,.04); SAND=(.36,.29,.175)
DIRT=(.235,.125,.07); TIN=(.38,.38,.36); RED=(.33,.05,.035); BLACK=(.012,.012,.013); BRASS=(.42,.28,.09); PAPER=(.62,.55,.40)
GRASS=(.10,.135,.04); LEAF=(.05,.095,.03); LEAF2=(.085,.13,.04)

def reset(): bpy.ops.wm.read_factory_settings(use_empty=True)
def mat():
    m = bpy.data.materials.get('pintura')
    if m: return m
    m = bpy.data.materials.new('pintura'); m.use_nodes = True
    n = m.node_tree; b = next(x for x in n.nodes if x.type == 'BSDF_PRINCIPLED'); b.inputs['Roughness'].default_value = .85
    a = n.nodes.new('ShaderNodeVertexColor'); a.layer_name = 'Col'; n.links.new(a.outputs['Color'], b.inputs['Base Color'])
    return m
def finish(ob, color, jitter=.12, bevel=0, smooth=True, seg=2):
    bpy.context.view_layer.objects.active = ob
    if bevel:
        b = ob.modifiers.new('b', 'BEVEL'); b.width = bevel; b.segments = seg; b.limit_method = 'ANGLE'; b.angle_limit = .6
        bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get()
        me = bpy.data.meshes.new_from_object(ob.evaluated_get(dg)); ob.modifiers.clear(); ob.data = me
    me = ob.data; me.materials.clear(); me.materials.append(mat())
    for p in me.polygons: p.use_smooth = smooth
    c = me.color_attributes.new('Col', 'FLOAT_COLOR', 'CORNER'); me.color_attributes.active_color = c
    for i, l in enumerate(me.loops):
        v = me.vertices[l.vertex_index].co
        k = 1 + jitter * (noise.noise(v * 9 + Vector((len(me.vertices), 0, 0))) + .5 * noise.noise(v * 31))
        c.data[i].color = (color[0]*k, color[1]*k, color[2]*k, 1)
    return ob
def obj(name, bm, loc=(0,0,0)):
    me = bpy.data.meshes.new(name); bm.normal_update(); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(name, me); o.location = loc; bpy.context.collection.objects.link(o); return o
def box(name, size, loc, color, bevel=.01, rot=(0,0,0), taper=1, jitter=.12):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
    for v in bm.verts:
        k = taper if v.co.z < 0 else 1
        v.co = Vector((v.co.x*size[0]*k, v.co.y*size[1]*k, v.co.z*size[2]))
    bmesh.ops.rotate(bm, verts=bm.verts, cent=(0,0,0), matrix=Matrix.Rotation(rot[2],3,'Z') @ Matrix.Rotation(rot[1],3,'Y') @ Matrix.Rotation(rot[0],3,'X'))
    return finish(obj(name, bm, loc), color, jitter, bevel)
def cyl(name, r1, r2, h, loc, color, rot=(0,0,0), n=16, bevel=0, scale=(1,1), jitter=.12):
    bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=n, radius1=r1, radius2=r2, depth=h)
    for v in bm.verts: v.co.x *= scale[0]; v.co.y *= scale[1]
    bmesh.ops.rotate(bm, verts=bm.verts, cent=(0,0,0), matrix=Matrix.Rotation(rot[2],3,'Z') @ Matrix.Rotation(rot[1],3,'Y') @ Matrix.Rotation(rot[0],3,'X'))
    return finish(obj(name, bm, loc), color, jitter, bevel)
def ball(name, r, loc, color, scale=(1,1,1), u=20, v=12, cut=None, jitter=.12, shape=None):
    bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=u, v_segments=v, radius=r)
    for x in bm.verts:
        x.co = Vector((x.co.x*scale[0], x.co.y*scale[1], x.co.z*scale[2]))
        if shape: x.co = shape(x.co.copy())
    if cut is not None:
        g = bmesh.ops.bisect_plane(bm, geom=bm.verts[:]+bm.edges[:]+bm.faces[:], plane_co=(0,0,cut), plane_no=(0,0,-1), clear_outer=True)
        e = [x for x in g['geom_cut'] if isinstance(x, bmesh.types.BMEdge)]
        if e: bmesh.ops.holes_fill(bm, edges=e)
    return finish(obj(name, bm, loc), color, jitter)
def tube(name, rings, loc, color, n=16, jitter=.14, wrinkle=0):
    """Tubo por anillos (x,y,z,rx,ry): sirve para ropa y extremidades."""
    bm = bmesh.new(); prev = None; first = None
    dense = []
    for a, b in zip(rings, rings[1:]):
        for k in range(4): dense.append([a[i] + (b[i]-a[i])*k/4 for i in range(5)])
    dense.append(list(rings[-1]))
    for x, y, z, rx, ry in dense:
        ring = []
        for i in range(n):
            t = 2*math.pi*i/n; w = 1 + wrinkle*noise.noise(Vector((math.cos(t)*1.5, math.sin(t)*1.5, z*22)))
            c, s = math.cos(t), math.sin(t)
            ring.append(bm.verts.new((x+rx*w*math.copysign(abs(c)**.85, c), y+ry*w*math.copysign(abs(s)**.85, s), z)))
        if prev:
            for i in range(n): bm.faces.new((prev[i], prev[(i+1)%n], ring[(i+1)%n], ring[i]))
        else: first = ring
        prev = ring
    bm.faces.new(first[::-1]); bm.faces.new(prev); bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return finish(obj(name, bm, loc), color, jitter)
def join(name, parts, origin):
    bpy.ops.object.select_all(action='DESELECT')
    for p in parts: p.select_set(True)
    bpy.context.view_layer.objects.active = parts[0]; bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    if len(parts) > 1: bpy.ops.object.join()
    o = bpy.context.view_layer.objects.active; o.name = o.data.name = name
    m = Matrix.Translation(Vector(origin)); o.data.transform(m.inverted()); o.location = origin
    return o
def bake_ao(objs, dist=.5, strength=.8, samples=48, ground=None):
    """Sombra de contacto por rayos, por vértice; se multiplica en el color."""
    from mathutils.bvhtree import BVHTree
    vs, fs = [], []
    for o in objs + ([ground] if ground else []):
        b = len(vs); vs += [o.matrix_world @ v.co for v in o.data.vertices]; fs += [[b+i for i in p.vertices] for p in o.data.polygons]
    tree = BVHTree.FromPolygons(vs, fs); rr = random.Random(7); dirs = []
    while len(dirs) < samples:
        d = Vector((rr.gauss(0,1), rr.gauss(0,1), rr.gauss(0,1)))
        if d.length > .1: dirs.append(d.normalized())
    for o in objs:
        me = o.data; ao = []
        for v in me.vertices:
            p = o.matrix_world @ v.co; n = (o.matrix_world.to_3x3() @ v.normal).normalized(); hit = tot = 0
            for d in dirs:
                w = d.dot(n)
                if w <= .05: continue
                tot += w; h = tree.ray_cast(p + n*.004, d, dist)
                if h[0] is not None: hit += w*(1 - .5*h[3]/dist)
            ao.append(1 - strength*hit/max(tot, 1e-6))
        c = me.color_attributes['Col']
        for i, l in enumerate(me.loops):
            k = ao[l.vertex_index]; q = c.data[i].color; c.data[i].color = (q[0]*k, q[1]*k*.98, q[2]*k*.96, 1)
def export(path):
    bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', export_yup=True, export_vertex_color='ACTIVE', export_all_vertex_colors=False, export_animations=False)
    print(path, os.path.getsize(path)//1024, 'KB')

# ---------------------------------------------------------------- manos y rifle (primera persona; el cañón apunta a -Y)
def loft(name, st, color, n=20, sq=.75, jitter=.15):
    """Cuerpo por secciones (y, z, medio ancho, medio alto)."""
    bm = bmesh.new(); prev = None; rows = []
    for a, b in zip(st, st[1:]):
        for k in range(5):
            t = k/5; t = t*t*(3-2*t); rows.append([a[i]+(b[i]-a[i])*t for i in range(4)])
    rows.append(st[-1])
    for y, z, w, h in rows:
        r = []
        for i in range(n):
            t = 2*math.pi*i/n; c, s = math.cos(t), math.sin(t)
            r.append(bm.verts.new((w*math.copysign(abs(c)**sq, c), y, z + h*math.copysign(abs(s)**sq, s))))
        if prev:
            for i in range(n): bm.faces.new((prev[i], prev[(i+1)%n], r[(i+1)%n], r[i]))
        else: bm.faces.new(r[::-1])
        prev = r
    bm.faces.new(prev); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); return finish(obj(name, bm), color, jitter)
def limb(bm, pts, rad):
    """Cápsulas encadenadas; luego se funden en una sola piel."""
    for p, r in zip(pts, rad): bmesh.ops.create_uvsphere(bm, u_segments=14, v_segments=10, radius=r, matrix=Matrix.Translation(Vector(p)))
    for (p, r), (q, t) in zip(zip(pts, rad), list(zip(pts, rad))[1:]):
        p, q = Vector(p), Vector(q); d = q - p
        bmesh.ops.create_cone(bm, cap_ends=True, segments=14, radius1=r, radius2=t, depth=d.length, matrix=Matrix.Translation((p+q)/2) @ d.to_track_quat('Z','Y').to_matrix().to_4x4())
def skin(name, limbs, faces=9000):
    bm = bmesh.new()
    for p, r in limbs: limb(bm, p, r)
    o = obj(name, bm); bpy.context.view_layer.objects.active = o
    m = o.modifiers.new('r','REMESH'); m.mode = 'VOXEL'; m.voxel_size = .0016
    m = o.modifiers.new('s','SMOOTH'); m.factor = .5; m.iterations = 5
    bpy.context.view_layer.update(); k = len(o.evaluated_get(bpy.context.evaluated_depsgraph_get()).data.polygons)*2
    m = o.modifiers.new('d','DECIMATE'); m.ratio = min(1, faces/k)
    bpy.context.view_layer.update(); me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); o.modifiers.clear(); o.data = me
    finish(o, SKIN, .10); c = me.color_attributes['Col']
    for i, l in enumerate(me.loops):       # lodo y piel enrojecida
        v = me.vertices[l.vertex_index].co; g = max(0, noise.noise(v*38)*1.3 + noise.noise(v*110)*.6 - .05); r = max(0, noise.noise(v*60 + Vector((4,4,4))))
        q = c.data[i].color; c.data[i].color = (q[0]*(1-.62*g)*(1+.10*r), q[1]*(1-.60*g)*(1-.12*r), q[2]*(1-.55*g)*(1-.12*r), 1)
    return o
def sleeve(name, a, b, r0, r1, seed):
    a, b = Vector(a), Vector(b); d = b - a; q = d.to_track_quat('Z','Y').to_matrix(); bm = bmesh.new(); prev = None; N, M = 40, 34
    for j in range(-3, M):
        t = max(0, j)/(M-1); r = r0 + (r1-r0)*t
        if j < 0: r = r0*(1 + .02*j) - .004*(-j)          # borde doblado hacia adentro
        zz = (max(0,j) + (0 if j >= 0 else (-j)*.7))/(M-1); row = []
        for i in range(N):
            u = 2*math.pi*i/N; n = Vector((math.cos(u), math.sin(u), 0))
            w = .0065*noise.noise(Vector((n.x*1.3+seed, n.y*1.3, zz*13 + 1.2*n.x))) + .0045*noise.noise(Vector((n.x*2.4, n.y*2.4+seed, zz*26)))
            cuff = .004 if .0 <= t < .17 else 0
            row.append(bm.verts.new(a + q @ (n*(r + w*min(1, .3+t*4) + cuff) + Vector((0,0,d.length*zz)))))
        if prev:
            for i in range(N): bm.faces.new((prev[i], prev[(i+1)%N], row[(i+1)%N], row[i]))
        prev = row
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); return finish(obj(name, bm), OLIVE, .22)
def firstperson():
    reset(); X = (math.pi/2,0,0); WD = (.150,.072,.034)
    stock = join('madera', [loft('st', [(.435,-.052,.0195,.064),(.30,-.034,.0205,.050),(.20,-.020,.0200,.037),(.135,-.018,.0185,.030),(.085,-.004,.0205,.031),(.02,.012,.0250,.028),(-.12,.014,.0260,.026),(-.30,.024,.0215,.021),(-.395,.028,.0180,.017)], WD, 24, .8, .4),
        loft('hg', [(-.115,.050,.0190,.012),(-.25,.050,.0180,.012),(-.375,.047,.0155,.011)], (.050,.026,.016), 18, .8, .3)], (0,0,0))
    steel = join('acero', [box('butt', (.040,.008,.128), (0,.438,-.052), STEEL, .003), box('rec', (.040,.200,.030), (0,.0,.047), STEEL, .006), box('rec2', (.030,.10,.016), (0,.035,.066), STEEL, .005),
        box('bolt', (.017,.085,.014), (.006,-.045,.064), (.11,.11,.11), .004), box('oprod', (.008,.19,.013), (.0245,-.10,.044), STEEL, .003), cyl('opk', .0055,.0045,.026, (.034,-.012,.050), STEEL, (0,math.pi/2,0), 12, .0015),
        box('rs', (.034,.024,.018), (0,.075,.076), STEEL, .003), *[cyl('kn', .009,.009,.008, (s*.022,.075,.074), BLACK, (0,math.pi/2,0), 16, .001) for s in (-1,1)],
        *[box('ap', (.0035,.004,.017), (s*.0062,.070,.091), BLACK, .001) for s in (-1,1)], *[box('ap2', (.016,.004,.0035), (0,.070,z), BLACK, .001) for z in (.0835,.099)],
        cyl('bar', .0095,.0080,.30, (0,-.50,.050), STEEL, X, 18), cyl('gas', .0085,.0085,.11, (0,-.44,.029), STEEL, X, 16, .002), box('gb', (.022,.022,.040), (0,-.475,.040), STEEL, .004),
        cyl('fh', .0115,.0105,.075, (0,-.675,.050), BLACK, X, 16, .002), *[box('sl', (.003,.045,.024), (0,-.685,.050), (.004,.004,.004), 0, (0,k*math.pi/3,0)) for k in range(3)],
        box('fsb', (.012,.022,.016), (0,-.632,.064), STEEL, .002), box('fs', (.0022,.004,.020), (0,-.632,.080), BLACK, .0005), *[box('fe', (.002,.012,.018), (s*.0095,-.632,.078), STEEL, .0005, (0,s*.25,0)) for s in (-1,1)],
        box('mag', (.026,.078,.118), (0,-.055,-.058), STEEL, .004, (.07,0,0)), box('tgb', (.012,.10,.005), (0,.045,-.042), STEEL, .001), box('tgf', (.012,.004,.026), (0,-.005,-.030), STEEL, .001),
        box('trg', (.006,.007,.024), (0,.045,-.030), STEEL, .002, (.35,0,0)), cyl('swv', .003,.003,.03, (0,-.36,.004), STEEL, (0,math.pi/2,0), 8)], (0,0,0))
    # derecha: empuñadura y dedo en el gatillo
    L = [([(.030,.165,-.022),(.032,.128,-.024),(.030,.095,-.022)], [.024,.022,.015]), ([(.044,.20,-.034),(.034,.155,-.020)], [.025,.025]), ([(.062,.262,-.066),(.046,.205,-.036)], [.0265,.0255])]
    for i, y in enumerate((.098,.119,.139)):
        k = 1 - .06*i; L.append(([(.031,y,-.030),(.024,y-.004,-.055),(.002,y-.008,-.0625),(-.021,y-.008,-.050),(-.0285,y-.006,-.028)], [.0118*k,.0108*k,.0102*k,.0096*k,.0082*k]))
    L += [([(.030,.090,-.018),(.0285,.066,-.028),(.016,.048,-.0325),(.003,.042,-.034)], [.0118,.0104,.0093,.0080]), ([(.030,.158,-.004),(.018,.138,.018),(-.002,.118,.0245),(-.018,.103,.020)], [.0155,.0128,.0108,.0088])]
    rh = skin('manoD', L); rs = sleeve('mangaD', (.066,.275,-.071), (.150,.66,-.235), .045, .064, 3)
    # izquierda: sostiene la madera por abajo
    L = [([(-.012,-.165,-.030),(.004,-.205,-.030),(.006,-.232,-.026)], [.022,.021,.016]), ([(-.040,-.105,-.062),(-.016,-.160,-.034)], [.0255,.025]), ([(-.070,-.045,-.105),(-.040,-.105,-.062)], [.027,.0255])]
    F = {}
    for i, y in enumerate((-.247,-.226,-.205,-.185)):
        k = (.97,1,.97,.88)[i]; pts = [(.010,y,-.026),(.0325,y-.004,-.010),(.0375,y-.006,.014),(.0310,y-.006,.036),(.0205,y-.005,.0475)]; F[i] = pts; L.append((pts, [.0118*k,.0106*k,.0100*k,.0093*k,.0080*k]))
    L.append(([(-.022,-.160,-.022),(-.0335,-.184,-.004),(-.0365,-.208,.016),(-.0310,-.230,.034)], [.0150,.0125,.0108,.0088]))
    lh = skin('manoI', L); ls = sleeve('mangaI', (-.075,-.036,-.112), (-.235,.27,-.36), .046, .066, 8)
    p, q = Vector(F[2][1]), Vector(F[2][2]); bm = bmesh.new(); d = (q-p).normalized(); fr = d.to_track_quat('Z','Y').to_matrix(); g = []
    for i in range(28):
        u = 2*math.pi*i/28; c = fr @ Vector((math.cos(u), math.sin(u), 0)); g.append([bm.verts.new(p.lerp(q,.30) + c*(.0112 + a) + d*b) for a, b in ((0,-.0021),(.0011,-.0013),(.0011,.0013),(0,.0021))])
    for i in range(28):
        for j in range(3): bm.faces.new((g[i][j], g[(i+1)%28][j], g[(i+1)%28][j+1], g[i][j+1]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); ring = finish(obj('anillo', bm), (.72,.47,.13), 0)
    A = [stock, steel, rh, lh, rs, ls, ring]
    for o in A:                            # el jugador mira hacia -Y: su derecha es -X
        o.data.transform(o.matrix_world); o.matrix_world = Matrix(); o.data.transform(Matrix.Scale(-1, 4, (1,0,0))); o.data.flip_normals()
    bpy.context.view_layer.update(); bake_ao(A, .09, .85, 40)
    export(os.path.join(OUT, 'ramiro.glb'))

# ---------------------------------------------------------------- patio de pruebas
def height(x, y):
    d = max(0, math.hypot(x, y) - 13)
    return .05*noise.noise(Vector((x*.35, y*.35, 0))) + .02*noise.noise(Vector((x*1.6, y*1.6, 3))) + d*.10 + d*.05*noise.noise(Vector((x*.12, y*.12, 9)))
def ground():
    bm = bmesh.new(); bmesh.ops.create_grid(bm, x_segments=130, y_segments=130, size=1)
    for v in bm.verts:
        q = Vector((v.co.x, v.co.y)); v.co.x = 13*q.x + 27*q.x**3; v.co.y = 13*q.y + 27*q.y**3; v.co.z = height(v.co.x, v.co.y)
    o = finish(obj('suelo', bm), DIRT, 0); me = o.data; c = me.color_attributes['Col']
    for i, l in enumerate(me.loops):
        v = me.vertices[l.vertex_index].co; d = math.hypot(v.x, v.y)
        g = max(0, min(1, (d - 8.5 + 3.2*noise.noise(Vector((v.x*.32, v.y*.32, 5))))/5)); k = 1 + .30*noise.noise(Vector((v.x*.8, v.y*.8, 1))) + .16*noise.noise(Vector((v.x*3, v.y*3, 2)))
        # huellas de llantas
        t = min(abs(v.x + 2.6 + .5*math.sin(v.y*.3)), abs(v.x + 1.0 + .5*math.sin(v.y*.3))); k *= 1 - .28*max(0, 1 - t/.28)*(1-g)
        c.data[i].color = tuple((DIRT[j]*(1-g) + GRASS[j]*g)*k for j in range(3)) + (1,)
    return o
def bag(loc, rz):
    def sh(v): v.z = math.copysign(abs(v.z/.085)**.7*.085, v.z); return v
    o = ball('bag', 1, loc, SAND, (.255,.145,.085), 16, 10, jitter=.22, shape=sh); o.rotation_euler = (R.uniform(-.06,.06), R.uniform(-.05,.05), rz + R.uniform(-.08,.08)); return o
def wall(name, pts, rows):
    parts = []
    for r in range(rows):
        for (x0,y0), (x1,y1) in zip(pts, pts[1:]):
            L = math.hypot(x1-x0, y1-y0); a = math.atan2(y1-y0, x1-x0); n = int(L/.47); off = .235*(r % 2)
            for i in range(n):
                t = (i*.47 + off + .235)/L
                if t < 1.02: parts.append(bag((x0+(x1-x0)*t, y0+(y1-y0)*t, .08 + r*.142 + height(x0,y0)), a))
    return join(name, parts, (0,0,0))
def palm(name, h, seed):
    rr = random.Random(seed); parts = []; lean = rr.uniform(.4,1.1); rings = []
    for i in range(9):
        t = i/8; rings.append((lean*t*t, 0, h*t, .16 - .07*t, .16 - .07*t))
    parts.append(tube('trunk', rings, (0,0,0), WOOD_D, 10, .3, .12)); top = Vector((lean,0,h))
    for i in range(13):
        a = i*2.399 + rr.uniform(-.2,.2); L = rr.uniform(1.9,2.7); droop = rr.uniform(.5,1.25); up = rr.uniform(.2,.75); bm = bmesh.new(); prev = None
        for k in range(9):
            t = k/8; r = L*t; z = up*r - droop*r*r*.42; w = .36*math.sin(min(1, t*1.15+.08)*math.pi)**.7 + .015; teeth = w*(1 if k % 2 else .62)
            row = [bm.verts.new((r, s*teeth, z - abs(s)*w*.45)) for s in (-1,0,1)]
            if prev:
                for j in (0,1): bm.faces.new((prev[j], row[j], row[j+1], prev[j+1]))
            prev = row
        bmesh.ops.rotate(bm, verts=bm.verts, cent=(0,0,0), matrix=Matrix.Rotation(a,3,'Z')); parts.append(finish(obj('leaf', bm, top), LEAF2 if i % 3 else LEAF, .35))
    return join(name, parts, (0,0,0))
def bush(name, seed):
    rr = random.Random(seed); bm = bmesh.new()
    for i in range(46):
        a = rr.uniform(0, 6.283); L = rr.uniform(.6,1.5); w = rr.uniform(.05,.13); up = rr.uniform(.6,1.8); b = Vector((rr.uniform(-.4,.4), rr.uniform(-.4,.4), -.05)); d = Vector((math.cos(a), math.sin(a), 0)); s = Vector((-d.y, d.x, 0)); prev = None
        for k in range(5):
            t = k/4; p = b + d*L*t*.65 + Vector((0,0,up*t - up*.42*t*t*1.3)); ww = w*(1 - t)**.6 + .004; row = [bm.verts.new(p - s*ww), bm.verts.new(p + s*ww)]
            if prev: bm.faces.new((prev[0], row[0], row[1], prev[1]))
            prev = row
    return join(name, [finish(obj('b', bm), LEAF2, .5)], (0,0,0))
def crate(name, loc, s, rz):
    x, y, z = s; p = [box('c', (x-.04,y-.04,z-.02), (0,0,z/2), WOOD_D, .004)]
    for k in range(3):
        h = z*(k+.5)/3
        p += [box('s', (x,.024,z/3-.012), (0,q*y/2,h), WOOD, .005, jitter=.3) for q in (-1,1)] + [box('s', (.024,y,z/3-.012), (q*x/2,0,h), WOOD, .005, jitter=.3) for q in (-1,1)]
        p.append(box('l', (x+.02, y/3-.01, .024), (0, y*((k+.5)/3-.5), z), WOOD, .005, jitter=.3))
    p += [box('post', (.05,.05,z), (a*(x/2),b*(y/2),z/2), WOOD_D, .006) for a in (-1,1) for b in (-1,1)]
    o = join(name, p, (0,0,0)); o.rotation_euler.z = rz; o.location = loc; return o
def yard():
    reset(); G = ground(); S = []; hz = height
    S.append(wall('sacos', [(-5.6,-4.2),(-2.6,-5.6),(1.2,-5.7)], 5)); S.append(wall('sacos2', [(4.6,-4.0),(6.2,-1.2),(6.1,2.2)], 6))
    c1 = crate('caja1', (3.3,-2.6,hz(3.3,-2.6)), (.95,.62,.62), .2); c2 = crate('caja2', (3.75,-3.55,hz(3.75,-3.5)), (.8,.6,.5), -.3); S += [c1, c2]
    # viga con latas (tiro al blanco)
    z0 = hz(-1.4,-9)
    S.append(join('viga', [box('beam', (3.6,.16,.10), (-1.4,-9,z0+1.05), WOOD, .012, jitter=.35)] + [cyl('po', .07,.06,1.15, (x,-9,z0+.48), WOOD_D, n=10, bevel=.01) for x in (-2.9,-1.4,.1)], (0,0,0)))
    # tambos
    for i, (x,y,col) in enumerate([(-6.3,-.6,OLIVE_D),(-6.75,.25,RED),(-5.95,.45,OLIVE)]):
        S.append(join('tambo%d' % i, [cyl('d', .29,.29,.88, (x,y,hz(x,y)+.44), col, n=28, bevel=.018, jitter=.35)] + [tube('r', [(x,y,h,.296,.296),(x,y,h+.022,.304,.304),(x,y,h+.044,.296,.296)], (0,0,hz(x,y)), col, 28) for h in (.28,.57)], (0,0,0)))
    # tienda de campaña abierta
    bm = bmesh.new(); prof = [(-2.0,.0),(-1.95,1.25),(-1.0,1.95),(0,2.45),(1.0,1.95),(1.95,1.25),(2.0,.0)]; pr = None
    for j in range(13):
        yy = -2 + j*4/12; sag = .07*math.sin(j*math.pi/4)**2
        row = [bm.verts.new((x, yy, z - (sag if 0 < z else 0) + .015*noise.noise(Vector((x*3,yy*3,z))))) for x, z in prof]
        if pr:
            for k in range(6): bm.faces.new((pr[k], row[k], row[k+1], pr[k+1]))
        pr = row
    bm.faces.new(pr); bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    sol = obj('t', bm); m = sol.modifiers.new('s','SOLIDIFY'); m.thickness = .03; sol = finish(sol, CANVAS, .25, bevel=.004, smooth=False)
    tent = join('tienda', [sol] + [cyl('pole', .04,.04,2.45, (0,y,1.2), WOOD, n=10) for y in (-1.95,1.8)] + [box('cot', (.75,1.8,.06), (-1.1,.3,.42), OLIVE, .02)] + [box('cl', (.05,.05,.42), (-1.1+a*.33,.3+b*.8,.2), WOOD_D, .006) for a in (-1,1) for b in (-1,1)], (0,0,0))
    tent.location = (1.6,6.6,hz(1.6,6.6)-.03); tent.rotation_euler.z = -.15; S.append(tent)
    # radio de campaña sobre la caja 1
    top = c1.location.z + .635; rx, ry = 3.2,-2.62
    radio = join('radio', [box('b', (.30,.12,.36), (0,0,.18), OLIVE_D, .014, jitter=.2), box('lid', (.31,.13,.075), (0,0,.385), OLIVE, .012), box('face', (.26,.008,.05), (0,-.066,.39), STEEL, .003)] +
        [cyl('k', .021,.018,.026, (x,-.078,.39), BLACK, (math.pi/2,0,0), 14, .003) for x in (-.09,-.03)] + [cyl('dial', .017,.017,.006, (.06,-.071,.39), PAPER, (math.pi/2,0,0), 14)] +
        [cyl('ant', .006,.003,1.15, (.12,0,.99), BLACK, n=6), cyl('antb', .013,.013,.06, (.12,0,.44), BLACK, n=10),
         box('hs', (.045,.20,.04), (.24,-.03,.022), BLACK, .014), box('h1', (.052,.055,.055), (.24,-.11,.03), BLACK, .016), box('h2', (.052,.055,.055), (.24,.05,.03), BLACK, .016)] +
        [box('bk', (.02,.128,.05), (s*.10,0,.335), STEEL, .003) for s in (-1,1)], (0,0,0)); radio.location = (rx,ry,top); radio.rotation_euler.z = 1.1; S.append(radio)
    # lámpara (el vidrio va aparte para poder encenderlo)
    lx, ly = 3.62,-2.75
    lamp = join('lampara', [cyl('b', .075,.06,.055, (0,0,.028), RED, n=20, bevel=.008, jitter=.3), cyl('n', .035,.035,.03, (0,0,.07), BRASS, n=16), cyl('t', .05,.028,.05, (0,0,.235), RED, n=18, bevel=.005), cyl('t2', .03,.022,.025, (0,0,.272), STEEL, n=14)] +
        [cyl('w', .004,.004,.19, (s*.062,0,.155), STEEL, n=6) for s in (-1,1)] + [box('hd', (.13,.005,.005), (0,0,.33), STEEL, .001)] + [cyl('hw', .003,.003,.09, (s*.064,0,.29), STEEL, n=6) for s in (-1,1)], (0,0,0)); lamp.location = (lx,ly,top); S.append(lamp)
    bpy.context.view_layer.update()
    print('AO...'); bake_ao(S, .55, .85, 40, G)
    bpy.context.view_layer.update(); 
    # el suelo recibe sombra de los objetos solo cerca de ellos
    bake_ao([G], .8, .9, 24, join_copy(S))
    glass = ball('vidrio', .042, (lx,ly,top+.15), PAPER, (1,1,1.5), 16, 12, jitter=0)
    can = join('lata', [cyl('l', .05,.05,.15, (0,0,.075), TIN, n=22, bevel=.004, jitter=.2), cyl('lb', .0512,.0512,.085, (0,0,.075), RED, n=22, jitter=.35)], (0,0,0)); can.location = (0,0,-5)
    pls = [palm('palma%d' % i, h, 20+i) for i, h in enumerate((5.6,7.2,6.3))]; bs = [bush('mata%d' % i, 40+i) for i in range(3)]
    bake_ao(pls, .6, .7, 16); bake_ao(bs, .5, .8, 16)
    for o in pls + bs: o.location = (0,0,-20)
    export(os.path.join(OUT, 'patio.glb'))
def join_copy(objs):
    vs, fs = [], []
    for o in objs:
        b = len(vs); vs += [o.matrix_world @ v.co for v in o.data.vertices]; fs += [[b+i for i in p.vertices] for p in o.data.polygons]
    class M: pass
    m = M(); m.data = M(); m.data.vertices = [type('v', (), {'co': v})() for v in vs]; m.data.polygons = [type('p', (), {'vertices': f})() for f in fs]; m.matrix_world = Matrix(); return m
if __name__ == '__main__':
    which = sys.argv[-1]
    if which != 'patio': firstperson()
    if which != 'ramiro': yard()
