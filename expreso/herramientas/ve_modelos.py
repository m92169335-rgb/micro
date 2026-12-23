# Hoja de fotos de los modelos de un .glb: ve_modelos.py archivo.glb salida.png [columnas] [filtro]
import bpy, sys, math; from mathutils import Vector as V
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=sys.argv[1]); sc = bpy.context.scene; nc = int(sys.argv[3]) if len(sys.argv) > 3 else 6; fi = sys.argv[4].split(',') if len(sys.argv) > 4 else None
for m in bpy.data.materials:
    m.use_nodes = True; m.use_backface_culling = False; t = m.node_tree; b = t.nodes.get('Principled BSDF'); a = t.nodes.new('ShaderNodeVertexColor'); a.layer_name = ''; t.links.new(a.outputs[0], b.inputs['Base Color']); b.inputs['Roughness'].default_value = .6
    if m.name in ('foco', 'neonA', 'neonR', 'neonY'): t.links.new(a.outputs[0], b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value = 1
R = [o for o in sc.objects if not o.parent and (not fi or o.name in fi)]
for o in sc.objects:
    r = o
    while r.parent: r = r.parent
    if r not in R: o.hide_render = True
for i, o in enumerate(R):
    K = [q.matrix_world @ V(c) for q in [o, *o.children_recursive] if q.type == 'MESH' for c in q.bound_box]; lo = V([min(k[j] for k in K) for j in range(3)]); hi = V([max(k[j] for k in K) for j in range(3)]); s = 1.55/max(hi-lo); c = (lo+hi)/2; f = bpy.data.objects.new('f', None); sc.collection.objects.link(f); f.scale = (s,)*3; f.rotation_euler = (0, 0, math.radians(28)); f.location = ((i % nc)*2, 0, -(i//nc)*2); o.location = o.location-c; o.parent = f
nf = math.ceil(len(R)/nc); cam = bpy.data.objects.new('c', bpy.data.cameras.new('c')); sc.collection.objects.link(cam); sc.camera = cam; cam.data.type = 'ORTHO'; cam.data.ortho_scale = max(nc, nf)*2; cam.rotation_euler = (math.radians(76), 0, 0); cam.location = V((nc-1, 0, -(nf-1)))+V((0, -20, 5)); L = bpy.data.objects.new('l', bpy.data.lights.new('l', 'SUN')); L.data.energy = 3.2; L.rotation_euler = (.8, .3, -.5); sc.collection.objects.link(L); w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.75, .85, 1, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .7
sc.render.engine = 'CYCLES'; sc.cycles.samples = 12; sc.cycles.use_denoising = False; sc.render.resolution_x = nc*220; sc.render.resolution_y = nf*220; sc.view_settings.view_transform = 'Standard'; sc.render.filepath = sys.argv[2]; bpy.ops.render.render(write_still=True); print([o.name for o in R])
