"""Robot para el juego: malla ligera + texturas horneadas -> ../juego/modelos/robot.glb
uso: exportar.py [tamano_textura] [muestras]"""
import sys, os; D = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, D); sys.dont_write_bytecode = True
import bpy, bmesh, math, time, numpy as np, taller; taller.JUEGO = True
import robot
from taller import JOINTS, MATS
TAM = int(sys.argv[1]) if len(sys.argv) > 1 else 2048; MU = int(sys.argv[2]) if len(sys.argv) > 2 else 8
OUT = os.path.join(D, '..', 'juego', 'modelos'); os.makedirs(OUT, exist_ok=True); T0 = time.time()
robot.construir(); APARTE = {'ojo', 'halo', 'visor', 'agua', 'burbuja', 'vidrio', 'tinta'}
# 1. aplicar modificadores y unir por articulacion
dg = bpy.context.evaluated_depsgraph_get(); grupos = {}; viejos = [o for o in bpy.data.objects if o.type == 'MESH']
for o in viejos:
    me = bpy.data.meshes.new_from_object(o.evaluated_get(dg), preserve_all_data_layers=True, depsgraph=dg); me.transform(o.matrix_world)
    j = o.parent.name if o.parent else 'pecho'; mt = o.data.materials[0].name; n = bpy.data.objects.new(o.name, me); me.materials.clear(); me.materials.append(MATS[mt]); grupos.setdefault((j, mt if mt in APARTE else 'cuerpo'), []).append(n)
for o in viejos: bpy.data.objects.remove(o)
for v in grupos.values():
    for n in v: bpy.context.collection.objects.link(n)
def unir(obs, nombre):
    bpy.ops.object.select_all(action='DESELECT')
    for o in obs: o.select_set(True)
    bpy.context.view_layer.objects.active = obs[0]
    if len(obs) > 1: bpy.ops.object.join()
    obs[0].name = nombre; return obs[0]
piezas = {k: unir(v, k[0]+'__'+k[1]) for k, v in grupos.items()}
cuerpo = [o for k, o in piezas.items() if k[1] == 'cuerpo']
for o in cuerpo:   # recordar a que articulacion pertenece cada vertice
    vg = o.vertex_groups.new(name=o.name.split('__')[0]); vg.add(range(len(o.data.vertices)), 1, 'REPLACE')
C = unir(cuerpo, 'cuerpo'); print('triangulos cuerpo', sum(len(p.vertices)-2 for p in C.data.polygons), 'otros', sum(len(p.vertices)-2 for k, o in piezas.items() if k[1] != 'cuerpo' for p in o.data.polygons))
# 2. mapa UV
while C.data.uv_layers: C.data.uv_layers.remove(C.data.uv_layers[0])
C.data.uv_layers.new(name='UVMap'); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
bpy.ops.uv.smart_project(angle_limit=math.radians(62), island_margin=.0012, area_weight=.3, scale_to_bounds=False); bpy.ops.uv.average_islands_scale(); bpy.ops.uv.pack_islands(margin=.001, rotate=True, shape_method='CONCAVE'); bpy.ops.object.mode_set(mode='OBJECT')
uv = np.empty(len(C.data.loops)*2, 'f'); C.data.uv_layers[0].data.foreach_get('uv', uv); uv = uv.reshape(-1, 2)
A = sum(abs(sum(uv[a][0]*uv[b][1]-uv[b][0]*uv[a][1] for a, b in zip(p.loop_indices, list(p.loop_indices)[1:]+[p.loop_indices[0]])))/2 for p in C.data.polygons); print('uso del mapa %.0f%%' % (A*100), 'uv %.0fs' % (time.time()-T0))
# 3. hornear
s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.samples = MU; s.render.bake.margin = max(4, TAM//256); s.render.bake.use_clear = True; s.cycles.use_denoising = False
imgs = {}
def hornear(nombre, tipo, rgb=False, entrada=None, muestras=MU):
    im = bpy.data.images.new(nombre, TAM, TAM, float_buffer=False); im.colorspace_settings.name = 'sRGB' if rgb else 'Non-Color'; rest = []
    for m in C.data.materials:
        nt = m.node_tree; nd = nt.nodes.new('ShaderNodeTexImage'); nd.image = im; nt.nodes.active = nd; rest.append((nt, nd, None, None))
        if entrada:
            p = nt.nodes['Principled BSDF']; e = nt.nodes.new('ShaderNodeEmission'); out = next(n for n in nt.nodes if n.type == 'OUTPUT_MATERIAL'); k = p.inputs[entrada]
            if k.is_linked: nt.links.new(k.links[0].from_socket, e.inputs[0])
            else:
                v = k.default_value; e.inputs[0].default_value = tuple(v) if hasattr(v, '__len__') else (v, v, v, 1)
            nt.links.new(e.outputs[0], out.inputs[0]); rest[-1] = (nt, nd, e, (p, out))
    s.cycles.samples = muestras; bpy.ops.object.bake(type=tipo, **({'normal_space': 'TANGENT'} if tipo == 'NORMAL' else {}))
    for nt, nd, e, po in rest:
        nt.nodes.remove(nd)
        if e: nt.nodes.remove(e); nt.links.new(po[0].outputs[0], po[1].inputs[0])
    a = np.empty(TAM*TAM*4, 'f'); im.pixels.foreach_get(a); imgs[nombre] = a.reshape(TAM, TAM, 4); print(nombre, '%.0fs' % (time.time()-T0), flush=True); return im
bpy.ops.object.select_all(action='DESELECT'); C.select_set(True); bpy.context.view_layer.objects.active = C
base = hornear('color', 'EMIT', True, 'Base Color'); hornear('rug', 'EMIT', entrada='Roughness'); hornear('met', 'EMIT', entrada='Metallic', muestras=1); normal = hornear('normal', 'NORMAL'); hornear('oc', 'AO', muestras=MU*3)
orm = bpy.data.images.new('orm', TAM, TAM); orm.colorspace_settings.name = 'Non-Color'; o = np.ones((TAM, TAM, 4), 'f'); o[..., 0] = imgs['oc'][..., 0]; o[..., 1] = imgs['rug'][..., 0]; o[..., 2] = imgs['met'][..., 0]; orm.pixels.foreach_set(o.ravel()); orm.update()
# 4. material final
m = bpy.data.materials.new('cuerpo'); m.use_nodes = True; nt = m.node_tree; p = nt.nodes['Principled BSDF']
def tex(im): n = nt.nodes.new('ShaderNodeTexImage'); n.image = im; return n.outputs[0]
nt.links.new(tex(base), p.inputs['Base Color']); sp = nt.nodes.new('ShaderNodeSeparateColor'); t = tex(orm); nt.links.new(t, sp.inputs[0]); nt.links.new(sp.outputs[1], p.inputs['Roughness']); nt.links.new(sp.outputs[2], p.inputs['Metallic'])
nm = nt.nodes.new('ShaderNodeNormalMap'); nt.links.new(tex(normal), nm.inputs[1]); nt.links.new(nm.outputs[0], p.inputs['Normal'])
g = bpy.data.node_groups.new('glTF Material Output', 'ShaderNodeTree'); g.interface.new_socket('Occlusion', in_out='INPUT', socket_type='NodeSocketFloat'); gn = nt.nodes.new('ShaderNodeGroup'); gn.node_tree = g; nt.links.new(sp.outputs[0], gn.inputs[0])
C.data.materials.clear(); C.data.materials.append(m)
for f in C.data.polygons: f.material_index = 0
for im in (base, orm, normal): im.pack()
# 5. huesos sencillos (sin rotacion) y exportar
bpy.ops.object.select_all(action='DESELECT'); ar = bpy.data.armatures.new('esqueleto'); ao = bpy.data.objects.new('esqueleto', ar); bpy.context.collection.objects.link(ao); bpy.context.view_layer.objects.active = ao; bpy.ops.object.mode_set(mode='EDIT')
for j, (e, pos) in JOINTS.items():
    b = ar.edit_bones.new(j); b.head = e.matrix_world.translation; b.tail = b.head+taller.Vector((0, 0, .05)); b.use_connect = False
    if e.parent: b.parent = ar.edit_bones[e.parent.name]
bpy.ops.object.mode_set(mode='OBJECT')
for (j, mt), ob in piezas.items():
    if mt != 'cuerpo': vg = ob.vertex_groups.new(name=j); vg.add(range(len(ob.data.vertices)), 1, 'REPLACE')
obs = [C]+[ob for k, ob in piezas.items() if k[1] != 'cuerpo']
for e, _ in list(JOINTS.values()): bpy.data.objects.remove(e)
for ob in obs: ob.parent = ao; ob.matrix_parent_inverse.identity(); mo = ob.modifiers.new('a', 'ARMATURE'); mo.object = ao; ob.select_set(True)
ao.select_set(True)
bpy.ops.export_scene.gltf(filepath=os.path.join(OUT, 'robot.glb'), use_selection=True, export_format='GLB', export_image_format='WEBP', export_image_quality=90, export_animations=False, export_yup=True, export_tangents=False)
print('listo %.0fs' % (time.time()-T0), os.path.getsize(os.path.join(OUT, 'robot.glb'))//1024, 'KB')
