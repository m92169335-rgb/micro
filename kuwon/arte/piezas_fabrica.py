"""Piezas de la fabrica Jiun: materiales a escala de edificio y prototipos que se repiten por instancias."""
import bpy, bmesh, math, random, os
from mathutils import Matrix, Vector
import taller as T
from taller import MATS, _nt, _noise, _ramp, _math, _mix, _edge, box, cyl, lathe, ring, tube, text
R = random.Random(7); PI = math.pi
def rot(x=0, y=0, z=0): return Matrix.Rotation(math.radians(z), 4, 'Z') @ Matrix.Rotation(math.radians(y), 4, 'Y') @ Matrix.Rotation(math.radians(x), 4, 'X')

# ------------------------------------------------------------ materiales
def ao(nt, d):
    a = nt.nodes.new('ShaderNodeAmbientOcclusion'); a.samples = 4; a.inputs['Distance'].default_value = d; return _ramp(nt, a.outputs['AO'], .85, .2)
def bump(nt, p, h, dist, fuerza=.5):
    b = nt.nodes.new('ShaderNodeBump'); b.inputs['Strength'].default_value = fuerza; b.inputs['Distance'].default_value = dist; nt.links.new(h, b.inputs['Height']); nt.links.new(b.outputs[0], p.inputs['Normal'])
def ind(name, col, rough=.45, metal=0., oxido=.4, mugre=.8, coat=0., canto=.012, brillo_canto=None, rust=(.105, .036, .012)):
    """Pintura o metal industrial viejo: polvo, chorreados, oxido en manchas y cantos pelados."""
    nt, p = _nt(name); L = nt.links
    big, med, fino = _noise(nt, .45, 5), _noise(nt, 2.6, 8, .65), _noise(nt, 24, 6, .7); chorro = _noise(nt, 5, 6, .6, stretch=(1, 1, .06))
    tono = _mix(nt, _ramp(nt, big, .3, .7), tuple(c*.7 for c in col), tuple(min(1, c*1.12) for c in col))
    suc = _math(nt, 'MULTIPLY', _math(nt, 'ADD', ao(nt, .45), _math(nt, 'MULTIPLY', _ramp(nt, chorro, .5, .78), .6)), mugre)
    c = _mix(nt, suc, tono, tuple(x*.12+.006 for x in col))
    m = _math(nt, 'ADD', _math(nt, 'MULTIPLY', med, .62), _math(nt, 'MULTIPLY', fino, .38)); ox = _ramp(nt, m, .635-oxido*.20, .685-oxido*.20)
    c = _mix(nt, ox, c, _mix(nt, fino, tuple(x*.35 for x in rust), rust))
    can = _ramp(nt, _math(nt, 'ADD', _edge(nt, canto), _math(nt, 'MULTIPLY', _math(nt, 'SUBTRACT', fino, .5), .25)), .05, .16)
    c = _mix(nt, can, c, brillo_canto or tuple(min(1, x*1.6+.07) for x in col)); L.new(c, p.inputs['Base Color'])
    r = _math(nt, 'ADD', _math(nt, 'MULTIPLY', med, .28), rough-.14); r = _math(nt, 'ADD', r, _math(nt, 'MULTIPLY', suc, .25)); L.new(_math(nt, 'MAXIMUM', r, _math(nt, 'MULTIPLY', ox, .82)), p.inputs['Roughness'])
    if metal: L.new(_math(nt, 'SUBTRACT', metal, ox), p.inputs['Metallic'])
    p.inputs['Coat Weight'].default_value = coat; p.inputs['Coat Roughness'].default_value = .12
    bump(nt, p, _math(nt, 'ADD', _math(nt, 'MULTIPLY', ox, .6), _math(nt, 'MULTIPLY', fino, .4)), .004, .45)
def concreto(name, col, humedo=0.):
    nt, p = _nt(name); L = nt.links; big, med, fino = _noise(nt, .3, 6), _noise(nt, 3, 9, .65), _noise(nt, 38, 6, .75); chorro = _noise(nt, 3.2, 6, .6, stretch=(1, 1, .05))
    c = _mix(nt, _ramp(nt, med, .3, .72), tuple(x*.55 for x in col), col); suc = _math(nt, 'ADD', ao(nt, .7), _math(nt, 'MULTIPLY', _ramp(nt, chorro, .47, .72), .8)); c = _mix(nt, suc, c, tuple(x*.14 for x in col))
    L.new(c, p.inputs['Base Color']); L.new(_math(nt, 'SUBTRACT', _math(nt, 'ADD', _math(nt, 'MULTIPLY', med, .3), .62), _math(nt, 'MULTIPLY', _ramp(nt, chorro, .5, .7), humedo)), p.inputs['Roughness'])
    bump(nt, p, _math(nt, 'ADD', _math(nt, 'MULTIPLY', med, .6), _math(nt, 'MULTIPLY', fino, .4)), .012, .6)
def piso():
    """Placas de hierro fundido mojadas: el agua se junta en charcos continuos."""
    nt, p = _nt('piso'); L = nt.links; big, med, fino = _noise(nt, .33, 4, .5), _noise(nt, 2.4, 9, .68), _noise(nt, 42, 6, .7); ray = _noise(nt, 14, 4, .6, stretch=(1, .06, 1))
    ob = nt.nodes.new('ShaderNodeObjectInfo').outputs['Random']; ch = _ramp(nt, _math(nt, 'ADD', _math(nt, 'MULTIPLY', big, .8), _math(nt, 'MULTIPLY', med, .2)), .47, .56)
    seco = _mix(nt, _ramp(nt, med, .32, .7), (.020, .018, .017), (.085, .076, .068)); seco = _mix(nt, _math(nt, 'MULTIPLY', ob, .55), seco, (.032, .027, .023)); seco = _mix(nt, _ramp(nt, _math(nt, 'ADD', _math(nt, 'MULTIPLY', med, .7), _math(nt, 'MULTIPLY', fino, .3)), .57, .68), seco, (.085, .034, .013)); seco = _mix(nt, _ramp(nt, ray, .64, .72), seco, (.12, .105, .09))
    can = _ramp(nt, _edge(nt, .014), .05, .3); seco = _mix(nt, can, seco, (.17, .145, .12)); L.new(_mix(nt, ch, seco, _mix(nt, med, (.008, .007, .006), (.022, .018, .015))), p.inputs['Base Color'])
    r = _math(nt, 'ADD', _math(nt, 'MULTIPLY', med, .42), _math(nt, 'ADD', .18, _math(nt, 'MULTIPLY', ob, .1))); n = nt.nodes.new('ShaderNodeMix'); L.new(ch, n.inputs['Factor']); L.new(r, n.inputs[2]); n.inputs[3].default_value = .035; L.new(n.outputs[0], p.inputs['Roughness'])
    p.inputs['Metallic'].default_value = .25; inv = _math(nt, 'SUBTRACT', 1, ch); bump(nt, p, _math(nt, 'MULTIPLY', _math(nt, 'ADD', _math(nt, 'MULTIPLY', med, .5), _math(nt, 'MULTIPLY', fino, .5)), inv), .006, .7)
def agua():
    nt, p = _nt('agua_canal'); p.inputs['Base Color'].default_value = (.002, .016, .018, 1); p.inputs['Roughness'].default_value = .02; p.inputs['IOR'].default_value = 1.33
    p.inputs['Emission Color'].default_value = (.0, .16, .19, 1); n = _noise(nt, 1.3, 4); nt.links.new(_math(nt, 'MULTIPLY', _ramp(nt, n, .3, .8), .10), p.inputs['Emission Strength']); bump(nt, p, _noise(nt, 5, 3, .5, stretch=(1, .45, 1)), .02, .35)
def calca(name, col, resto=.5):
    """Pintura de piso gastada por miles de anos de pasos."""
    nt, p = _nt(name); p.inputs['Base Color'].default_value = (*col, 1); p.inputs['Roughness'].default_value = .6
    m = _math(nt, 'ADD', _math(nt, 'MULTIPLY', _noise(nt, 2.6, 8, .7), .55), _math(nt, 'MULTIPLY', _noise(nt, 30, 6, .8), .45)); nt.links.new(_ramp(nt, m, .62-resto*.2, .67-resto*.2), p.inputs['Alpha'])
def luz(name, col, f): nt, p = _nt(name); p.inputs['Base Color'].default_value = (0, 0, 0, 1); p.inputs['Emission Color'].default_value = (*col, 1); p.inputs['Emission Strength'].default_value = f
def materiales():
    ind('muro', (.050, .046, .042), .55, oxido=.42); ind('viga', (.034, .031, .029), .5, .6, oxido=.5); ind('laca', (.013, .011, .010), .16, coat=1, oxido=.02, mugre=.55, canto=.01, brillo_canto=(.10, .06, .035))
    ind('porcelana', (.50, .45, .37), .22, coat=.8, oxido=.13, mugre=1, canto=.012, brillo_canto=(.23, .10, .045)); ind('ocre_ind', (.46, .135, .022), .4, coat=.25, oxido=.36, mugre=1, brillo_canto=(.16, .14, .12))
    ind('bronce', (.36, .205, .105), .30, 1., oxido=.22, rust=(.05, .115, .085)); ind('acero_v', (.26, .245, .23), .36, 1., oxido=.3); ind('tubo', (.115, .10, .088), .42, .8, oxido=.45)
    ind('goma_v', (.012, .011, .010), .65, oxido=0, mugre=.4); concreto('concreto', (.17, .155, .135), .35); concreto('piedra', (.095, .088, .08), .3); piso(); agua(); calca('linea', (.55, .25, .03), .42); calca('blanco', (.50, .46, .40), .38)
    luz('ambar', (1, .40, .09), 9); luz('ambar_t', (1, .36, .06), 2.4); luz('cielo', (1, .56, .24), 5); luz('teal', (.03, .62, .70), .9); luz('pantalla', (1, .52, .16), 1.6); luz('led', (.1, 1, .45), 9); T.plain('cristal', (.02, .03, .028), .02); MATS['cristal'].node_tree.nodes['Principled BSDF'].inputs['Alpha'].default_value = .10

# ------------------------------------------------------------ prototipos e instancias
PROTO = {}
class grupo:
    """with grupo('x'): todo lo creado dentro se funde en una sola malla reutilizable."""
    def __init__(s, n): s.n = n
    def __enter__(s): s.a = set(bpy.data.objects); return s
    def __exit__(s, *e):
        if e[0]: return
        PROTO[s.n] = fundir([o for o in bpy.data.objects if o not in s.a and o.type == 'MESH'], s.n)
def fundir(obs, n, borrar=True):
    bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get(); nu = []
    for o in obs:
        me = bpy.data.meshes.new_from_object(o.evaluated_get(dg), preserve_all_data_layers=True, depsgraph=dg); me.transform(o.matrix_world); q = bpy.data.objects.new(n, me); nu.append(q)
    if borrar:
        for o in obs: bpy.data.objects.remove(o)
    for q in nu: bpy.context.collection.objects.link(q)
    bpy.ops.object.select_all(action='DESELECT')
    for q in nu: q.select_set(True)
    bpy.context.view_layer.objects.active = nu[0]
    if len(nu) > 1: bpy.ops.object.join()
    me = nu[0].data; me.name = n; bpy.data.objects.remove(nu[0]); return me
def poner(n, pos, r=(0, 0, 0), s=(1, 1, 1)):
    o = bpy.data.objects.new(n, PROTO[n]); bpy.context.collection.objects.link(o); o.matrix_world = Matrix.Translation(pos) @ rot(*r) @ Matrix.Diagonal((*((s,)*3 if isinstance(s, (int, float)) else s), 1)); return o
def placa(name, pts, z, th, mat, M=None, b=.012):
    """Contorno plano extruido con canto biselado."""
    bm = bmesh.new(); f = bm.faces.new([bm.verts.new((x, y, z)) for x, y in pts]); bmesh.ops.recalc_face_normals(bm, faces=[f])
    if f.normal.z < 0: f.normal_flip()
    e = bmesh.ops.extrude_face_region(bm, geom=[f]); bmesh.ops.translate(bm, verts=[v for v in e['geom'] if isinstance(v, bmesh.types.BMVert)], vec=(0, 0, th)); bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); return T.finish(me, name, None, mat, M, 35, [('BEVEL', dict(width=b, segments=2, limit_method='ANGLE', angle_limit=math.radians(40)))])
def barra(a, b, w, h, mat, bis=.006):
    a, b = Vector(a), Vector(b); d = b-a; box('barra', (w, h, d.length), (a+b)/2, None, mat, min(bis, w*.3), d.to_track_quat('Z', 'Y').to_matrix().to_4x4(), 2)
def perno(p, r=.022, eje='y', mat='acero_v'): lathe('perno', [(0, -r*.2), (r*1.5, -r*.2), (r*1.5, r*.15), (r, r*.2), (r, r*.85), (r*.8, r), (0, r)], p, None, mat, eje, 6)
def celosia(w, h, n=4, g=.05, prof=.09, mat='bronce'):
    """Celosia china 'paso a paso': marcos concentricos unidos por travesanos. Plano XZ, centrada."""
    for k in range(n):
        q = k/n; a, c = w/2*(1-q)-g/2, h/2*(1-q)-g/2*(1); x = .11*(k % 2 == 0)
        for s in (-1, 1): barra((-a, 0, s*c), (a, 0, s*c), g, prof, mat); barra((s*a, 0, -c), (s*a, 0, c), g, prof, mat)
        a2, c2 = w/2*(1-(k+1)/n)-g/2, h/2*(1-(k+1)/n)-g/2
        if k < n-1:
            for s in (-1, 1):
                for u in ((-.62, 0, .62) if k % 2 else (-.33, .33)): barra((u*a, 0, s*c), (u*a, 0, s*c2), g*.8, prof*.8, mat); barra((s*a, 0, u*c), (s*a2, 0, u*c), g*.8, prof*.8, mat)
        else: barra((-a, 0, 0), (a, 0, 0), g*.8, prof*.8, mat); barra((0, 0, -c), (0, 0, c), g*.8, prof*.8, mat)

def columna():
    with grupo('columna'):
        box('plinto', (1.75, 1.75, .30), (0, 0, .15), None, 'piedra', .03); lathe('tambor', [(.66, .30), (.80, .36), (.88, .50), (.90, .62), (.86, .76), (.74, .88), (.68, .90), (.66, .96), (0, .96)], (0, 0, 0), None, 'piedra', seg=56)
        for i in range(20): q = i*PI/10; lathe('clavo', [(.035, -.01), (.03, .015), (0, .028)], (.885*math.cos(q), .885*math.sin(q), .62), None, 'bronce', M=rot(0, 90, math.degrees(q)), seg=10)
        z = .96
        for k in range(5):   # tambores de ceramica negra unidos por aros de bronce
            h = 1.62; r0, r1 = .60-.018*k, .60-.018*(k+1); lathe('fuste', [(r0-.03, z), (r0-.008, z+.012), (r0, z+.04), (r1, z+h-.04), (r1-.008, z+h-.012), (r1-.03, z+h)], (0, 0, 0), None, 'laca', seg=56)
            lathe('aro', [(r1-.04, z+h-.08), (r1+.03, z+h-.08), (r1+.042, z+h-.06), (r1+.042, z+h+.06), (r1+.03, z+h+.08), (r1-.04, z+h+.08)], (0, 0, 0), None, 'bronce', seg=56)
            for i in range(12): q = i*PI/6; perno(((r1+.04)*math.cos(q), (r1+.04)*math.sin(q), z+h), .018, M_eje(q))
            z += h
        for j in range(4):   # grietas reparadas con cobre, como se cura la porcelana
            q = R.uniform(0, 6.28); zz = 1.2+R.uniform(0, 5.5); pts = []
            for i in range(9): r = .604-.018*(zz-.96)/1.62; pts.append((r*math.cos(q), r*math.sin(q), zz)); q += R.uniform(-.13, .15); zz += R.uniform(.05, .2)
            tube('kintsugi', pts, .007, None, 'bronce', 6, 3)
        lathe('capitel', [(.50, 9.02), (.62, 9.10), (.66, 9.26), (.60, 9.42), (0, 9.42)], (0, 0, 0), None, 'bronce', seg=48)
    with grupo('mensula'):   # dougong: brazos cruzados que crecen hacia arriba
        def brazo(L, z, giro, m):
            h, w = .26, .22; n = 6; p = [(-L, z+h), (-L, z+h*.55)]+[(-L+.30*math.sin(i/n*PI/2), z+h*.55*(1-math.sin(i/n*PI/2)**2)) for i in range(1, n+1)]; p += [(-x, y) for x, y in p[::-1]]
            placa('gong', p, -w/2, w, m, rot(0, 0, giro) @ rot(90), .012)
        def dou(x, y, z, s=.17): lathe('dou', [(0, 0), (s*.95, 0), (s*1.35, .09), (s*1.42, .10), (s*1.42, .17), (0, .17)], (x, y, z), None, 'bronce', M=rot(0, 0, 45), seg=4)
        dou(0, 0, 0, .42); z = .16
        for k in range(4):
            L = .72+.46*k
            for g in (0, 90):
                brazo(L, z, g, 'viga' if k % 2 else 'laca')
                for s in (-1, 1): e = (L-.14)*s; dou(*((e, 0) if g == 0 else (0, e)), z+.26, .13)
                if k > 1:
                    for s in (-1, 1): off = .46*(k-1)*s; d = L*.62; M0 = Matrix.Translation((0, off, 0) if g == 0 else (off, 0, 0)); o = bpy.context.collection; box('gong2', (2*d, .18, .22) if g == 0 else (.18, 2*d, .22), M0.translation+Vector((0, 0, z+.13)), None, 'viga', .02)
            z += .43
def M_eje(q): return 'x' if abs(math.cos(q)) > .7 else 'y'

def muro():
    """Modulo de muro de 7 m x 12 m; mira hacia +X."""
    with grupo('muro'):
        A = rot(0, 0, 90)
        for s in (-1, 1): box('pila', (.55, .42, 12), (.16, s*3.5, 6), None, 'viga', .03); [box('refuerzo', (.62, .50, .10), (.18, s*3.5, z), None, 'tubo', .015) for z in (.6, 3.2, 5.2, 7.7, 11.6)]
        box('zoclo', (.34, 6.6, .9), (.10, 0, .45), None, 'concreto', .03)
        for i in range(4):
            for z, h in ((2.0, 2.05), (4.12, 1.95)):
                y = -2.4+i*1.6; box('panel', (.14, 1.54, h), (.02+.035*((i+int(z)) % 2), y, z), None, 'muro', .025)
                for a in (-1, 1):
                    for b in (-1, 1): perno((.11+.035*((i+int(z)) % 2), y+a*.68, z+b*(h/2-.09)), .018, 'x')
        for i in range(26): box('acanalado', (.10, .13, 2.3), (.03+.045*(i % 2), -3.18+i*.255, 6.4), None, 'muro', .02)
        for z in (5.18, 7.62): box('cornisa', (.40, 6.6, .20), (.14, 0, z), None, 'viga', .02)
        for s in (-1, 1): box('jamba', (.5, .30, 3.7), (.10, s*3.05, 9.6), None, 'viga', .02)
        box('dintel', (.5, 6.4, .35), (.10, 0, 11.55), None, 'viga', .02)
        a = set(bpy.data.objects); celosia(5.8, 3.55, 4, .05, .10); M = Matrix.Translation((.05, 0, 9.55)) @ A
        for o in set(bpy.data.objects)-a: o.data.transform(M)
        box('tubo_h', (.02, .02, .02), (0, 0, 0), None, 'tubo', .002)
    with grupo('tuberia'):
        for r, x, z, m in ((.21, .62, 5.75, 'tubo'), (.13, .50, 6.35, 'bronce'), (.09, .46, 6.72, 'tubo'), (.30, .72, .95, 'tubo')):
            cyl('tubo', r, 7.0, (x, 0, z), None, m, 'y', .004, 28)
            for y in (-3.4, 0): cyl('brida', r*1.32, .10, (x, y, z), None, 'acero_v', 'y', .01, 28); [perno((x+r*1.18*math.cos(q), y-.055, z+r*1.18*math.sin(q)), .014, 'y') for q in [k*PI/4 for k in range(8)]]
            box('soporte', (x, .10, .08), (x/2, 1.8, z-r-.04), None, 'viga', .01)
        ring('volante', .22, .022, (1.15, -1.6, 1.25), None, 'ocre_ind', 'x', 36); cyl('husillo', .03, .42, (.98, -1.6, 1.25), None, 'acero_v', 'x')
        for q in (0, 60, 120): barra((1.15, -1.6-.21*math.cos(math.radians(q)), 1.25-.21*math.sin(math.radians(q))), (1.15, -1.6+.21*math.cos(math.radians(q)), 1.25+.21*math.sin(math.radians(q))), .022, .022, 'ocre_ind')
        cyl('manometro', .13, .07, (.98, 1.0, 1.55), None, 'bronce', 'x'); cyl('caratula', .11, .075, (.985, 1.0, 1.55), None, 'ambar_t', 'x'); cyl('cuello', .025, .4, (.86, 1.0, 1.36), None, 'bronce')

def techo():
    H = lambda x: 15.6-3.6*(abs(x)/14)**2
    with grupo('cercha'):
        n = 28; X = [-14+28*i/n for i in range(n+1)]
        for dz, w in ((0, .26), (-.95, .20)):
            for a, b in zip(X, X[1:]): barra((a, 0, H(a)+dz-.2), (b, 0, H(b)+dz-.2), w, .24, 'viga', .012)
        for i, (a, b) in enumerate(zip(X[::2], X[2::2])): m = (a+b)/2; barra((a, 0, H(a)-1.15), (m, 0, H(m)-.25), .09, .09, 'viga'); barra((m, 0, H(m)-.25), (b, 0, H(b)-1.15), .09, .09, 'viga'); box('cartela', (.42, .05, .34), (a, 0, H(a)-1.1), None, 'tubo', .02); [perno((a+u, -.03, H(a)-1.1+v), .014) for u in (-.14, .14) for v in (-.1, .1)]
    with grupo('cubierta'):   # tramo de 7 m; ranura central de luz
        for s in (-1, 1):
            for i in range(30):
                a, b = 1.9+i*.4085, 1.9+(i+1)*.4085; d = .07*(i % 2); barra((s*a, 0, H(a)+.06+d), (s*b, 0, H(b)+.06+d), 7.0, .05, 'muro', .01) if False else box('lamina', (.42, 7.0, .05), (s*(a+b)/2, 0, H((a+b)/2)+.08+d), None, 'muro', .012, rot(0, s*math.degrees(math.atan2(H(a)-H(b), .4085))))
            box('borde', (.22, 7.0, .55), (s*1.9, 0, H(1.9)+.05), None, 'viga', .02)
        for i in range(5): barra((-1.85, -3.5+i*1.4, 15.62), (1.85, -3.5+i*1.4, 15.62), .07, .12, 'bronce')
        for x in (-.95, 0, .95): barra((x, -3.5, 15.62), (x, 3.5, 15.62), .05, .10, 'bronce')
        for s in (-1, 1):
            for i in range(5): barra((s*.95, -3.5+i*1.4+.35, 15.62), (s*.95+s*.9, -3.5+i*1.4+.35, 15.62), .04, .08, 'bronce'); barra((-.95, -3.5+i*1.4+.9, 15.62), (.95, -3.5+i*1.4+.9, 15.62), .04, .08, 'bronce')

def puerta():
    """Puerta de luna: iris de 12 hojas de ceramica negra. Mira hacia +Y, centro en el origen."""
    V = rot(90, 0, 180); RR = 4.3    # plano XY -> pared, normal +Y
    def tor(p, m, seg=128): lathe('anillo', p, (0, 0, 0), None, m, M=V, seg=seg)
    with grupo('puerta'):
        tor([(4.35, -.5), (4.35, .30), (4.42, .42), (4.60, .50), (4.95, .52), (5.12, .44), (5.2, .30), (5.2, -.5)], 'porcelana'); tor([(5.2, -.5), (5.2, .22), (5.30, .26), (5.42, .22), (5.45, -.5)], 'bronce')
        for i in range(48):
            q = 2*PI*i/48; perno_M((4.78*math.cos(q), 4.78*math.sin(q), .515), .045, V)
            if i % 2 == 0: box('diente', (.26, .20, .30), V @ Vector((5.52*math.cos(q), 5.52*math.sin(q), .02)), None, 'bronce', .03, V @ rot(0, 0, math.degrees(q)))
        for i in range(8): q = 2*PI*(i+.5)/8; box('grapa', (1.15, .20, .16), V @ Vector((4.78*math.cos(q), 4.78*math.sin(q), .56)), None, 'bronce', .03, V @ rot(0, 0, math.degrees(q)))
    N = 12; r0 = .92; giro = 1.25; esp = lambda r, q: ((r)*math.cos(q+giro*(1-(r-r0)/(RR-r0))**1.25), (r)*math.sin(q+giro*(1-(r-r0)/(RR-r0))**1.25)); K = 16; gap = .022
    for i in range(2):
        with grupo(f'hoja{i}'):
            q0, q1 = 2*PI*i/N, 2*PI*(i+1)/N; rs = [r0+(RR-r0)*k/K for k in range(K+1)]
            hoja = lambda m, a, b: [esp(r, q0+(gap+m)/r) for r in rs if a <= r <= b]+[esp(b, q0+(gap+m)/b+(q1-q0-2*(gap+m)/b)*k/8) for k in range(1, 8)]+[esp(r, q1-(gap+m)/r) for r in rs[::-1] if a <= r <= b]+[esp(a, q1-(gap+m)/a-(q1-q0-2*(gap+m)/a)*k/4) for k in range(1, 4)]
            z = .02+.07*(i % 2); placa('hoja', hoja(0, r0, RR), z, .16, 'laca', V, .02); placa('realce', hoja(.10, rs[3], rs[14]), z+.15, .05, 'laca' if i % 2 else 'muro', V, .018)
            pts = [V @ Vector((*esp(r, (q0+q1)/2), z+.215)) for r in rs[3:15]]; tube('nervio', pts, .022, None, 'bronce', 8, 4)
            for r in rs[2::2]: perno_M((*esp(r, q0+.075/r+.02), z+.16), .017, V)
    with grupo('puerta_ojo'):
        tor([(.62, 0), (.62, .34), (.70, .42), (.92, .44), (1.02, .36), (1.04, .10)], 'bronce', 72); tor([(0, .16), (.40, .20), (.60, .26), (.64, .20)], 'ambar_t', 56); tor([(.30, .1), (.30, .33), (.34, .36), (.38, .33), (.38, .1)], 'bronce', 48)
        for i in range(6): q = i*PI/3; box('radio', (.34, .05, .10), V @ Vector((.48*math.cos(q), .48*math.sin(q), .30)), None, 'bronce', .012, V @ rot(0, 0, math.degrees(q)))
    with grupo('puerta_luz'): tor([(0, -.10), (RR+.04, -.10)], 'cielo', 64)
def perno_M(p, r, V): lathe('perno', [(0, 0), (r*1.5, 0), (r*1.5, r*.3), (r, r*.35), (r, r), (r*.8, r*1.2), (0, r*1.2)], V @ Vector(p), None, 'acero_v', M=V, seg=6)

def farol():
    with grupo('farol'):
        cyl('cable', .012, 3.0, (0, 0, 1.95), None, 'goma_v', seg=8); lathe('tapa', [(0, .46), (.05, .45), (.08, .36), (.24, .30), (.27, .26), (.0, .25)], (0, 0, 0), None, 'bronce', seg=32); lathe('base', [(0, -.32), (.12, -.31), (.20, -.27), (.20, -.23), (0, -.23)], (0, 0, 0), None, 'bronce', seg=32)
        lathe('luz', [(.10, -.23), (.17, -.12), (.19, .02), (.17, .15), (.10, .25)], (0, 0, 0), None, 'ambar', seg=24)
        for i in range(12): q = i*PI/6; tube('costilla', [((r)*math.cos(q), (r)*math.sin(q), z) for r, z in ((.17, -.25), (.245, -.12), (.265, .02), (.245, .15), (.18, .26))], .009, None, 'bronce', 6, 3)
        for z, r in ((-.12, .245), (.02, .265), (.15, .245)): ring('aro', r, .008, (0, 0, z), None, 'bronce', seg=36, sec=6)

def percha():
    """Carro, cadena y yugo que sostiene a cada robot por los hombros. Riel en z=0; el robot cuelga con su piso en z=-5.3."""
    with grupo('percha'):
        box('carro', (.30, .46, .22), (0, 0, -.20), None, 'tubo', .025)
        for s in (-1, 1):
            for y in (-.15, .15): cyl('rueda', .075, .05, (s*.10, y, -.02), None, 'acero_v', 'x', seg=24)
            box('oreja', (.03, .40, .24), (s*.15, 0, -.08), None, 'viga', .008)
        z = -.33
        for i in range(34):   # cadena real, eslabon por eslabon
            o = ring('eslabon', .030, .0085, (0, 0, 0), None, 'acero_v', 'y', 14, 6); o.data.transform(Matrix.Translation((0, 0, z)) @ rot(0, 0, 90*(i % 2)) @ Matrix.Diagonal((.8, 1, 1.5, 1))); z -= .082
        z = -3.18; cyl('grillete', .06, .16, (0, 0, z), None, 'bronce', seg=24); box('yugo', (.74, .09, .12), (0, .06, z-.14), None, 'viga', .02)
        for s in (-1, 1): tube('brazo', [(s*.35, .06, z-.16), (s*.385, .07, z-.34), (s*.30, .06, z-.50), (s*.20, .05, z-.56)], .022, None, 'acero_v', 10, 5); cyl('mordaza', .055, .12, (s*.20, .05, z-.57), None, 'bronce', 'x', seg=24)
        tube('cable', [(.05, .10, -.3), (.12, .22, -1.4), (-.06, .30, -2.6), (.02, .20, -3.75)], .013, None, 'goma_v', 8, 6); tube('cable', [(-.05, .10, -.3), (-.20, .16, -1.6), (.10, .26, -2.8), (-.04, .20, -3.8)], .010, None, 'goma_v', 8, 6)
