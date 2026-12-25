"""Revisa el mundo en Blender. uso: python3 ver.py salida.png "x,y,d,mx,my,md,fov" ..."""
import sys, math, bpy, mathutils
from mundo import PIEZAS
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
M = {}
def mat(q):
    k = (q['color'], q['mat'], q['trans'])
    if k in M: return M[k]
    m = bpy.data.materials.new('m'); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; c = [(v / 255) ** 2.2 for v in q['color']] + [1]
    b.inputs['Base Color'].default_value = c; b.inputs['Roughness'].default_value = {'Metal': .4, 'DiamondPlate': .45, 'Glass': .1, 'SmoothPlastic': .35}.get(q['mat'], .85); b.inputs['Metallic'].default_value = .6 if q['mat'] in ('Metal', 'DiamondPlate') else 0
    if q['mat'] in ('Neon', 'CrackedLava'): b.inputs['Emission Color'].default_value = c; b.inputs['Emission Strength'].default_value = 2.2 if q['mat'] == 'Neon' else .7
    if q['trans']: b.inputs['Alpha'].default_value = 1 - q['trans']
    M[k] = m; return m
def base(f):
    if f == 'Ball': bpy.ops.mesh.primitive_uv_sphere_add(radius=.5, segments=20, ring_count=12)
    elif f == 'Cylinder': bpy.ops.mesh.primitive_cylinder_add(radius=.5, depth=1, vertices=20, rotation=(0, math.pi / 2, 0)); bpy.ops.object.transform_apply(rotation=True)
    else: bpy.ops.mesh.primitive_cube_add(size=1)
    o = bpy.context.object; me = o.data; bpy.data.objects.remove(o); return me
B = {f: base(f) for f in ('Block', 'Ball', 'Cylinder')}; C = mathutils.Matrix(((1, 0, 0, 0), (0, 0, -1, 0), (0, 1, 0, 0), (0, 0, 0, 1)))  # y arriba -> z arriba
copias = {}
for q in PIEZAS:
    if q['trans'] >= 1: continue
    k = (q['forma'], q['color'], q['mat'], q['trans'])
    if k not in copias: copias[k] = B[q['forma']].copy(); copias[k].materials.append(mat(q))
    o = bpy.data.objects.new('p', copias[k]); g, ca, la = map(math.radians, q['r']); R = mathutils.Matrix.Rotation(g, 4, 'Y') @ mathutils.Matrix.Rotation(ca, 4, 'X') @ mathutils.Matrix.Rotation(la, 4, 'Z')
    s = q['s']; s = (min(s),) * 3 if q['forma'] == 'Ball' else s
    o.matrix_world = C @ mathutils.Matrix.Translation(q['p']) @ R @ mathutils.Matrix.Diagonal((*s, 1)); sc.collection.objects.link(o)
    if q['luz']:
        l = bpy.data.lights.new('l', 'POINT'); l.color = [(v / 255) ** 2.2 for v in q['luz'][0]]; l.energy = q['luz'][1] ** 2 * q['luz'][2] * 9; l.shadow_soft_size = 1.5; a = bpy.data.objects.new('l', l); a.location = (C @ mathutils.Vector((q['p'][0], q['p'][1] - 1.6, q['p'][2], 1))).xyz; sc.collection.objects.link(a)
w = sc.world = bpy.data.worlds.new('w'); w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.62, .36, .26, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .5
sc.render.engine = 'CYCLES'; sc.cycles.samples = 24; sc.cycles.use_denoising = True; sc.cycles.max_bounces = 4; sc.render.resolution_x, sc.render.resolution_y = 640, 360; sc.view_settings.view_transform = 'AgX'
cam = bpy.data.objects.new('c', bpy.data.cameras.new('c')); cam.data.clip_end = 6000; sc.collection.objects.link(cam); sc.camera = cam
for i, t in enumerate(sys.argv[2:]):
    x, y, d, mx, my, md, f = map(float, t.split(',')); a = mathutils.Vector((x, d, y)); b = mathutils.Vector((mx, md, my)); cam.location = a; cam.rotation_euler = (b - a).to_track_quat('-Z', 'Y').to_euler(); cam.data.angle = math.radians(f); sc.render.filepath = sys.argv[1].replace('.png', f'_{i}.png'); bpy.ops.render.render(write_still=True)
