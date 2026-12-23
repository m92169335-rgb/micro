# Versión ligera, para ver de lejos, de las piezas pesadas: aligera.py salida.glb archivo.glb… → nodos «nombre_l»
import bpy, sys
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene
for f in sys.argv[2:]: bpy.ops.import_scene.gltf(filepath=f)
for r in [o for o in sc.objects if not o.parent]:
    P = [o for o in [r, *r.children_recursive] if o.type == 'MESH' and not any(m and m.name.startswith('follaje') for m in o.data.materials)]; n = sum(len(o.data.loop_triangles) or (o.data.calc_loop_triangles() or len(o.data.loop_triangles)) for o in P)
    if n < 280 or r.name.startswith(('vent', 'balcon', 'baranda', 'tienda', 'cornisa', 'buhar', 'letrero', 'escalera', 'techo', 'mans', 'cupula', 'campa')):
        [bpy.data.objects.remove(o) for o in [*r.children_recursive, r]]; continue
    k = min(.4, max(90, min(n*.2, 420))/n); ce = r.matrix_world.translation.copy(); raiz = None
    for o in P:
        m = o.modifiers.new('d', 'DECIMATE'); m.ratio = k; bpy.context.view_layer.objects.active = o; [q.select_set(False) for q in sc.objects]; o.select_set(True); bpy.ops.object.modifier_apply(modifier='d')
    if r.type == 'MESH' and r not in P: r.data.clear_geometry()
    [bpy.data.objects.remove(o) for o in r.children_recursive if o not in P]; r.name = r.name+'_l'
for m in bpy.data.materials: m.name = m.name.split('.')[0] if m.name[-4:-3] == '.' and m.name[:-4] not in bpy.data.materials else m.name
bpy.ops.export_scene.gltf(filepath=sys.argv[1], export_format='GLB', export_yup=True, export_vertex_color='ACTIVE', export_all_vertex_colors=False, export_apply=False, export_animations=False)
