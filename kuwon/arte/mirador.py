"""El mirador: la terraza y la fachada de afuera de la nave 07, detras de la puerta de luna. -> juego/modelos/mirador.glb
Coordenadas de Blender: la pared esta en y=-26 y afuera es -y; el piso, z=.555."""
import sys, os, math, random; D = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, D); sys.dont_write_bytecode = True
import bpy
from mathutils import Matrix, Vector
import taller as T
from piezas_fabrica import *
import piezas_fabrica as PF
PI = math.pi; AZ = random.Random(7); T.JUEGO = True
bpy.ops.wm.read_factory_settings(use_empty=True); PF.MATS.clear(); PF.materiales()
Y0, Z0, CY = -26.25, .555, -26.6; RT = 9.2   # la terraza es media luna de radio 9.2
V = rot(90, 0, 0)                              # plano XY -> pared que mira a -Y (afuera)
def ar(r0, r1, a0, a1, n=5, g=.012):          # sector de anillo con junta
    q = lambda r, s: (a0+s*g/r, a1-s*g/r); A, B = q(r1, 1), q(r0, 1)
    o = [(r1*math.cos(A[0]+(A[1]-A[0])*k/n), r1*math.sin(A[0]+(A[1]-A[0])*k/n)) for k in range(n+1)]
    return o+[(r0*math.cos(B[1]+(B[0]-B[1])*k/n), r0*math.sin(B[1]+(B[0]-B[1])*k/n)) for k in range(n+1)] if r0 > .01 else o+[(0, 0)]
C = Matrix.Translation((0, -31, 0))            # el centro del dibujo es donde baila
with PF.grupo('mirador'):
    # losa y dibujo del piso: una luna de anillos con las doce hojas de la puerta
    contorno = [(-9.6, 5.2), (-9.6, 1.2)]+[(9.6*math.cos(PI+PI*k/28), 1.2+7.0*math.sin(PI+PI*k/28)) for k in range(1, 28)]+[(9.6, 1.2), (9.6, 5.2)]
    placa('losa', contorno, Z0-.62, .585, 'concreto', C, .04)
    aros = [(.0, .62, 1), (.70, 1.55, 12), (1.63, 2.6, 12), (2.68, 3.75, 24), (3.83, 5.0, 24)]
    for i, (a, b, n) in enumerate(aros):
        for k in range(n):
            if n == 1: placa('centro', [(b*math.cos(2*PI*j/28), b*math.sin(2*PI*j/28)) for j in range(28)], Z0-.05, .05, 'bronce', C, .012); continue
            t = i*.13; placa('losa', ar(a, b, 2*PI*k/n+t, 2*PI*(k+1)/n+t), Z0-.05, .05, ('piedra', 'laca', 'piedra', 'porcelana', 'piedra')[i] if (k+i) % 2 or i != 1 else 'piedra', C, .008)
        T.lathe('junta', [(b+.012, Z0-.05), (b+.012, Z0+.003), (b+.068, Z0+.003), (b+.068, Z0-.05)], C @ Vector((0, 0, 0)), None, 'bronce', seg=96)
    for x in range(-9, 9):                     # losetas alrededor
        for y in range(-7, 6):
            cx, cy = x*1.05+.525, y*1.05+.1
            if math.hypot(cx, cy) < 5.0 or abs(cx) > 9.3 or cy > 4.6 or (cy < 1.2 and (cx/9.3)**2+((cy-1.2)/6.6)**2 > .86): continue
            box('loseta', (1.035, 1.035, .05), C @ Vector((cx, cy, Z0-.025+AZ.uniform(-.002, .001))), None, 'piedra', .008)
    # baranda baja de bronce con faroles
    P = [(-9.35, 4.6), (-9.35, 1.2)]+[(9.35*math.cos(PI+PI*k/22), 1.2+6.75*math.sin(PI+PI*k/22)) for k in range(1, 22)]+[(9.35, 1.2), (9.35, 4.6)]
    P = [C @ Vector((x, y, 0)) for x, y in P]
    for h, r in ((.98, .045), (.80, .016), (.30, .022)): T.tube('riel', [p+Vector((0, 0, Z0+h)) for p in P], r, None, 'bronce', 10, 4)
    for i, p in enumerate(P):
        T.lathe('poste', [(.075, 0), (.075, .05), (.035, .09), (.030, .86), (.05, .92), (.05, 1.02), (0, 1.04)], p+Vector((0, 0, Z0)), None, 'bronce', seg=14)
        if i % 4 == 2:
            T.lathe('farol', [(.05, 1.02), (.17, 1.08), (.17, 1.12), (.12, 1.13)], p+Vector((0, 0, Z0)), None, 'bronce', seg=20); T.lathe('luz', [(.10, 1.13), (.125, 1.24), (.10, 1.36), (0, 1.37)], p+Vector((0, 0, Z0)), None, 'ambar', seg=20); T.lathe('tapa', [(.17, 1.35), (.15, 1.39), (.04, 1.45), (0, 1.52)], p+Vector((0, 0, Z0)), None, 'bronce', seg=20)
    for p, q in zip(P, P[1:]):
        d = q-p; n = max(2, int(d.length/.26))
        for k in range(1, n): e = p+d*k/n; barra(e+Vector((0, 0, Z0+.30)), e+Vector((0, 0, Z0+.80)), .014, .014, 'bronce', .003)
    # marco exterior de la puerta
    cen = (0, Y0, 4.9); L = lambda pr, m, s=112: T.lathe('aro', pr, cen, None, m, M=V, seg=s)
    L([(4.36, -.6), (4.36, .30), (4.46, .46), (4.75, .52), (5.05, .46), (5.15, .30), (5.15, -.3)], 'porcelana'); L([(5.15, .10), (5.22, .34), (5.40, .34), (5.46, .10)], 'bronce'); L([(5.46, .02), (5.46, .16), (6.10, .16), (6.16, .02)], 'laca'); L([(6.16, .02), (6.2, .26), (6.32, .26), (6.36, .02)], 'bronce')
    for i in range(36):
        q = 2*PI*i/36; T.lathe('perno', [(0, 0), (.075, 0), (.075, .02), (.05, .025), (.05, .05), (.04, .06), (0, .06)], Matrix.Translation(cen) @ V @ Vector((4.78*math.cos(q), 4.78*math.sin(q), .50)), None, 'acero_v', M=V, seg=8)
        if i % 3 == 0: box('grapa', (.62, .16, .10), Matrix.Translation(cen) @ V @ Vector((5.80*math.cos(q), 5.80*math.sin(q), .2)), None, 'bronce', .02, V @ rot(0, 0, math.degrees(q)))
        if i % 3 == 1: box('luz', (.30, .07, .03), Matrix.Translation(cen) @ V @ Vector((5.80*math.cos(q), 5.80*math.sin(q), .17)), None, 'ambar_t', .01, V @ rot(0, 0, math.degrees(q)))
    # fachada: paneles de ceramica entre costillas, con el hueco redondo
    def hueco(x0, x1, z0, z1, R=6.30, n=26):   # rectangulo menos circulo, por rebanadas
        o = []
        for k in range(n):
            a, b = x0+(x1-x0)*k/n, x0+(x1-x0)*(k+1)/n; f = lambda x: math.sqrt(max(0, R*R-x*x)); lo = max(z0, 0); ha, hb = f(a), f(b)
            if z1 > 4.9+min(ha, hb): o.append([(a, max(z0, 4.9+ha)), (b, max(z0, 4.9+hb)), (b, z1), (a, z1)])
            if z0 < 4.9-max(ha, hb)+2 and 4.9-ha > z0 and 4.9-hb > z0: o.append([(a, z0), (b, z0), (b, 4.9-hb), (a, 4.9-ha)])
        return o
    M = Matrix.Translation((0, Y0, 0)) @ V
    for q in hueco(-6.3, 6.3, .3, 12.4):
        bm = bmesh.new(); bm.faces.new([bm.verts.new((x, z, .03)) for x, z in q]); me = bpy.data.meshes.new('pared'); bm.to_mesh(me); bm.free(); T.finish(me, 'pared', None, 'muro', M, 30)
    for s in (-1, 1):
        for i in range(13):
            x = s*(7.75+2.9*i)
            for j in range(6):
                z = 1.75+2.45*j; h = 2.33; box('panel', (2.72, .16, h), (x, Y0-.02-.05*((i+j) % 2), z), None, ('muro', 'muro', 'laca', 'muro', 'porcelana')[(i*2+j*3) % 5], .05)
                if (i+j) % 3 == 0 and i < 6: [box('rendija', (1.9, .05, .05), (x, Y0-.14, z-.5+.22*k), None, 'viga', .01) for k in range(5)]
                for a in (-1.2, 1.2) if i < 4 else ():
                    for b in (-1.02, 1.02): perno((x+a, Y0-.13, z+b), .03, 'y')
            box('costilla', (.34, .62, 15.2), (s*(6.30+2.9*i), Y0-.22, 7.9), None, 'viga', .05); box('filo', (.10, .10, 15.2), (s*(6.30+2.9*i), Y0-.56, 7.9), None, 'bronce', .02)
        for k in range(3): T.tube('tubo', [(s*(6.9+.24*k), Y0-.45, .5), (s*(6.9+.24*k), Y0-.45, 9+.5*k), (s*(7.6+.24*k), Y0-.45, 11+.4*k), (s*43, Y0-.45, 11.2+.4*k)], .075, None, ('tubo', 'bronce', 'tubo')[k], 12, 6)
        # estandarte de luz con el sello de la fabrica: tres barras y un circulo
        box('caja', (1.5, .34, 5.6), (s*9.2, Y0-.62, 8.4), None, 'laca', .06); box('marco', (1.62, .20, 5.72), (s*9.2, Y0-.60, 8.4), None, 'bronce', .04)
        for k in range(3): box('barra', (.86, .05, .16), (s*9.2, Y0-.80, 7.0+.42*k), None, 'ambar_t', .02)
        T.ring('sello', .38, .05, (s*9.2, Y0-.80, 9.6), None, 'ambar_t', 'y', 40)
    for z in (12.55, 15.4): box('cornisa', (86, .9, .36), (0, Y0-.35, z), None, 'viga', .06); box('filo', (86, .08, .10), (0, Y0-.82, z), None, 'bronce', .02)
    for i in range(29): box('panel', (2.9, .16, 2.4), (-42+3*i, Y0-.02, 14.0), None, 'muro' if i % 3 else 'laca', .05)
    for i in range(-3, 4): box('alero', (.30, 2.4, .22), (i*2.7, Y0-1.3, 12.95), None, 'viga', .04, rot(-7)); T.lathe('foco', [(.0, .0), (.14, .0), (.16, -.12), (.0, -.13)], (i*2.7, Y0-2.3, 12.72), None, 'ambar', seg=20)
me = PF.PROTO['mirador']
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
while me.uv_layers: me.uv_layers.remove(me.uv_layers[0])
o = bpy.data.objects.new('mirador', me); bpy.context.collection.objects.link(o)
s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.samples = 24; s.world = bpy.data.worlds.new('w'); s.world.light_settings.distance = .8
me.color_attributes.new('oc', 'BYTE_COLOR', 'POINT'); me.color_attributes.active_color_index = me.color_attributes.render_color_index = len(me.color_attributes)-1
bpy.ops.object.select_all(action='SELECT'); bpy.context.view_layer.objects.active = o; bpy.ops.object.bake(type='AO', target='VERTEX_COLORS')
F = os.path.join(D, '..', 'juego', 'modelos', 'mirador.glb')
bpy.ops.export_scene.gltf(filepath=F, use_selection=True, export_format='GLB', export_yup=True, export_animations=False, export_image_format='NONE', export_vertex_color='ACTIVE', export_all_vertex_colors=False, export_active_vertex_color_when_no_material=True, export_texcoords=False)
print('MIRADOR', sum(len(p.vertices)-2 for p in me.polygons), 'tri', os.path.getsize(F)//1024, 'KB', [m.name for m in me.materials])
