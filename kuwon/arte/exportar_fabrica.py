"""Pasa la nave al juego.  partes: mallas | texturas | sondas | entorno
uso: exportar_fabrica.py parte carpeta_con_nave.blend"""
import sys, os, math, json, time, struct; D = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, D); sys.dont_write_bytecode = True
import bpy, bmesh, numpy as np
from mathutils import Matrix, Vector
OUT = os.path.join(D, '..', 'juego', 'modelos'); parte, SAL = sys.argv[1], sys.argv[2]; T0 = time.time()
sol_dir = Vector((11, -5.5, -11.9)).normalized()
def di(*a): print(*a, '%.0fs' % (time.time()-T0), flush=True)

if parte == 'mallas':
    bpy.ops.wm.open_mainfile(filepath=SAL+'/nave.blend'); inst = {}; fuente = {}
    C = Matrix(((1, 0, 0, 0), (0, 0, 1, 0), (0, -1, 0, 0), (0, 0, 0, 1))); Ci = C.inverted()     # Blender -> three
    # mallas propias por cada objeto suelto; letreros a malla
    dg = bpy.context.evaluated_depsgraph_get()
    for o in [o for o in bpy.data.objects if o.type == 'FONT']: me = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); q = bpy.data.objects.new(o.name, me); bpy.context.collection.objects.link(q); q.matrix_world = o.matrix_world; bpy.data.objects.remove(o)
    obs = [o for o in bpy.data.objects if o.type == 'MESH']; cables = [o for o in obs if o.data.name.startswith('cable')]
    bpy.context.view_layer.update()
    for o in obs:
        if o in cables: continue
        p, q, s = (C @ o.matrix_world @ Ci).decompose(); clave = 'p_'+o.data.materials[0].name if o.data.name.startswith('Plane') else o.data.name.replace('.', '_') if o.data.name.startswith('letrero') else o.data.name.split('.')[0]; fuente.setdefault(clave, o.data.name); inst.setdefault(clave, []).append([round(x, 4) for x in (*p, q.x, q.y, q.z, q.w, s.x, s.y, s.z)])
    prot = {n: bpy.data.meshes[fuente[n]].copy() for n in inst if not n.startswith(('dormido', 'cabeza_suelta', 'brazo_suelto', 'aire'))}
    bm = bmesh.new()
    for o in cables: m = o.data.copy(); m.transform(o.matrix_world); bm.from_mesh(m)
    me = bpy.data.meshes.new('cables'); bm.to_mesh(me); bm.free(); me.materials.append(bpy.data.materials['goma_v']); prot['cables'] = me; inst['cables'] = [[0, 0, 0, 0, 0, 0, 1, 1, 1, 1]]
    for o in list(bpy.data.objects): bpy.data.objects.remove(o)
    R = dict(percha=.42, muro=.55, tuberia=.55, columna=1, farol=.5, nicho=.36, banda=.5, cercha=.5, cubierta=.6, pasarela=.7, canal=.7, reliquia=.6, mesa=.6, cables=.35, viga_l=.5, barril=.6, mensula=.7, aro_cuna=.8, manip0=.85, manip1=.85, manip2=.85, tarima=.7)
    # robot dormido y cabeza suelta: salen del robot del juego, con sus mismas texturas
    sys.path.insert(0, D); import robot, taller
    def de_robot(nombre, pose, ratio, solo=None):
        antes = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=OUT+'/robot.glb'); nu = [o for o in bpy.data.objects if o not in antes]; ar = next(o for o in nu if o.type == 'ARMATURE'); ms = [o for o in nu if o.type == 'MESH' and o.vertex_groups]
        for j, a in pose.items(): b = ar.pose.bones[j]; e = Matrix.Rotation(math.radians(a[2]), 3, 'Z') @ Matrix.Rotation(math.radians(a[1]), 3, 'Y') @ Matrix.Rotation(math.radians(a[0]), 3, 'X'); r = b.bone.matrix_local.to_3x3(); b.rotation_mode = 'QUATERNION'; b.rotation_quaternion = (r.inverted() @ e @ r).to_quaternion()
        if solo:
            for o in ms:
                g = o.vertex_groups.get(solo); bb = bmesh.new(); bb.from_mesh(o.data); l = bb.verts.layers.deform.verify(); bmesh.ops.delete(bb, geom=[v for v in bb.verts if g is None or v[l].get(g.index, 0) < .5], context='VERTS'); bb.to_mesh(o.data); bb.free()
        bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get(); out = []
        for o in ms:
            if not len(o.data.polygons): continue
            me = bpy.data.meshes.new_from_object(o.evaluated_get(dg), preserve_all_data_layers=True, depsgraph=dg); me.transform(o.matrix_world); q = bpy.data.objects.new(nombre, me); bpy.context.collection.objects.link(q); out.append(q)
        piv = ar.matrix_world @ ar.pose.bones[solo].head if solo else Vector()
        for o in nu: bpy.data.objects.remove(o)
        bpy.ops.object.select_all(action='DESELECT')
        for q in out: q.select_set(True)
        bpy.context.view_layer.objects.active = out[0]; bpy.ops.object.join(); o = out[0]; o.data.transform(Matrix.Translation(-piv)); m = o.modifiers.new('d', 'DECIMATE'); m.ratio = ratio; dg = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); bpy.data.objects.remove(o); me.validate(); me.name = nombre; prot[nombre] = me; R[nombre] = 1
    P = dict(cabeza=(20, 4, 6), cuello=(14, 0, 0), pecho=(3, 0, 0), hombroI=(-3, -5, 0), hombroD=(2, 6, 0), codoI=(-9, 0, 0), codoD=(-6, 0, 0), piernaI=(-7, 0, 0), piernaD=(-2, 0, 0), rodillaI=(15, 0, 0), rodillaD=(9, 0, 0), tobilloI=(34, 0, 0), tobilloD=(30, 0, 0))
    de_robot('dormido', P, .22); de_robot('cabeza_suelta', {}, .07, 'cabeza'); inst['dormido'] += inst.pop('dormido_b', [])+inst.pop('dormido_c', []); inst.pop('brazo_suelto', 0); inst.pop('aire', 0); di('robots')
    tot = 0; col = {}
    for i, (n, me) in enumerate(prot.items()):
        o = bpy.data.objects.new(n, me); bpy.context.collection.objects.link(o)
        if R.get(n, 1) < 1: m = o.modifiers.new('d', 'DECIMATE'); m.ratio = R[n]; dg = bpy.context.evaluated_depsgraph_get(); nm = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); o.data = nm
        if n not in ('dormido', 'cabeza_suelta'):
            while o.data.uv_layers: o.data.uv_layers.remove(o.data.uv_layers[0])
        k = sum(len(p.vertices)-2 for p in o.data.polygons); tot += k*len(inst[n]); col[n] = (k, len(inst[n])); o.data.name = n; o.name = n
    for m in bpy.data.materials:    # solo importa el nombre; las texturas van aparte
        if m.node_tree and m.name.split('.')[0] in ('cuerpo', 'visor', 'ojo', 'halo', 'tinta', 'agua', 'burbuja', 'vidrio'): m.node_tree.nodes.clear()
    di('triangulos en escena', tot); print(sorted(((a*b, n, a, b) for n, (a, b) in col.items()), reverse=True)[:14])
    # sombra de contacto por vertice
    s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.samples = 24; s.world = s.world or bpy.data.worlds.new('w'); s.world.light_settings.distance = .7
    if len(sys.argv) < 4:
        for i, o in enumerate(bpy.data.objects): o.location = (60*(i % 9), 60*(i//9), 0)
        for o in list(bpy.data.objects): o.data.color_attributes.new('oc', 'BYTE_COLOR', 'POINT'); o.data.color_attributes.active_color_index = len(o.data.color_attributes)-1; o.data.color_attributes.render_color_index = len(o.data.color_attributes)-1
        bpy.ops.object.select_all(action='SELECT'); bpy.context.view_layer.objects.active = bpy.data.objects[0]; bpy.ops.object.bake(type='AO', target='VERTEX_COLORS'); di('sombra de contacto')
        for o in bpy.data.objects: o.location = (0, 0, 0)
    bpy.ops.object.select_all(action='SELECT'); bpy.ops.export_scene.gltf(filepath=OUT+'/fabrica.glb', use_selection=True, export_format='GLB', export_yup=True, export_animations=False, export_image_format='NONE', export_vertex_color='ACTIVE', export_all_vertex_colors=False, export_active_vertex_color_when_no_material=True, export_texcoords=True)
    json.dump(inst, open(OUT+'/fabrica.json', 'w'), separators=(',', ':')); di('listo', os.path.getsize(OUT+'/fabrica.glb')//1024, 'KB', {k: len(v) for k, v in inst.items()})

elif parte == 'texturas':    # azulejos de 4 m por material, en repeticion espejada
    import piezas_fabrica as PF; from PIL import Image
    bpy.ops.wm.read_factory_settings(use_empty=True); PF.MATS.clear(); PF.materiales(); s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.samples = 2; s.render.bake.margin = 0; TAM = 768; os.makedirs(OUT+'/tex', exist_ok=True)
    bpy.ops.mesh.primitive_plane_add(size=4, location=(37, 0, 51), rotation=(math.pi/2, 0, 0)); par = bpy.context.object; bpy.ops.mesh.primitive_plane_add(size=4, location=(11, 5, 0)); pis = bpy.context.object
    def hornear(o, m, tipo, ent=None, w=TAM, h=TAM, rgb=False):
        o.data.materials.clear(); o.data.materials.append(m); nt = m.node_tree; im = bpy.data.images.new('t', w, h, float_buffer=False); im.colorspace_settings.name = 'sRGB' if rgb else 'Non-Color'; nd = nt.nodes.new('ShaderNodeTexImage'); nd.image = im; nt.nodes.active = nd; p = nt.nodes['Principled BSDF']; out = next(n for n in nt.nodes if n.type == 'OUTPUT_MATERIAL'); e = None
        if ent:
            e = nt.nodes.new('ShaderNodeEmission'); k = p.inputs[ent] if isinstance(ent, str) else None
            if k is None: nt.links.new(ent, e.inputs[0])
            elif k.is_linked: nt.links.new(k.links[0].from_socket, e.inputs[0])
            else: v = k.default_value; e.inputs[0].default_value = tuple(v) if hasattr(v, '__len__') else (v, v, v, 1)
            nt.links.new(e.outputs[0], out.inputs[0])
        bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o; bpy.ops.object.bake(type=tipo); a = np.empty(w*h*4, 'f'); im.pixels.foreach_get(a); nt.nodes.remove(nd)
        if e: nt.nodes.remove(e); nt.links.new(p.outputs[0], out.inputs[0])
        return a.reshape(h, w, 4)[::-1, :, :3]
    g = lambda a: Image.fromarray((np.clip(a, 0, 1)*255+.5).astype('uint8'))
    for n in ('muro', 'viga', 'laca', 'porcelana', 'ocre_ind', 'bronce', 'acero_v', 'tubo', 'goma_v', 'concreto', 'piedra', 'piso'):
        m = PF.MATS[n]; o = pis if n == 'piso' else par; c = hornear(o, m, 'EMIT', 'Base Color', rgb=True); r = hornear(o, m, 'EMIT', 'Roughness'); me = hornear(o, m, 'EMIT', 'Metallic'); nm = hornear(o, m, 'NORMAL')
        g(c).save(f'{OUT}/tex/{n}_c.webp', quality=86); d = np.stack([nm[..., 0], nm[..., 1], r[..., 0]], -1); g(d).save(f'{OUT}/tex/{n}_d.webp', quality=88); print(n, 'met %.2f' % me.mean(), 'rug %.2f' % r.mean(), end=' | ', flush=True)
    # mapa de charcos de toda la nave
    pis.scale = (7, 11, 1); pis.location = (0, -4, 0); nt = PF.MATS['piso'].node_tree; mix = next(l.from_node for l in nt.links if l.to_node.type == 'BSDF_PRINCIPLED' and l.to_socket.name == 'Roughness'); ch = mix.inputs['Factor'].links[0].from_socket; g(hornear(pis, PF.MATS['piso'], 'EMIT', ch, 560, 880)[..., 0]).save(OUT+'/tex/charcos.webp', quality=90); di('texturas')

elif parte in ('sondas', 'entorno'):
    import fabrica as FB; bpy.ops.wm.open_mainfile(filepath=SAL+'/nave.blend'); s = bpy.context.scene
    for o in [o for o in bpy.data.objects if o.data and o.data.name.split('.')[0] == 'aire']: bpy.data.objects.remove(o)
    FB.luces(0); SPOT = [o for o in bpy.data.objects if o.type == 'LIGHT' and o.data.type == 'SPOT']
    for o in SPOT:
        if o.data.energy > 9000: bpy.data.objects.remove(o)       # sol y haz principal: en el juego son luces vivas
    l = bpy.data.lights.new('sol', 'SUN'); l.energy = 20; l.color = (1, .60, .28); l.angle = .012; so = bpy.data.objects.new('sol', l); bpy.context.collection.objects.link(so); so.rotation_euler = sol_dir.to_track_quat('-Z', 'Y').to_euler()
    s.render.engine = 'CYCLES'; c = s.cycles; c.max_bounces = 7; c.diffuse_bounces = 5; c.caustics_reflective = c.caustics_refractive = False; c.sample_clamp_indirect = 6
if parte == 'sondas':     # cubo ambiental en cada punto: 6 triangulitos que miden la luz
    N = (32, 49, 17); A = Vector((-13.5, -25.4, .12)); B = Vector((13.5, 17.1, 14.4)); g = [np.linspace(A[k], B[k], N[k]) for k in range(3)]; X, Y, Z = np.meshgrid(*g, indexing='ij'); P = np.stack([X, Y, Z], -1).reshape(-1, 3)
    di_ = [(1, 0, 0), (-1, 0, 0), (0, 1, 0), (0, -1, 0), (0, 0, 1), (0, 0, -1)]; V = []; e = .002
    for d in di_:
        d = np.array(d, float); u = np.array([d[1], d[2], d[0]]); u = np.abs(u); w = np.cross(d, u); q = P+d*.004
        V.append(np.stack([q+u*e, q-u*e*.5+w*e*.87, q-u*e*.5-w*e*.87], 1))
    V = np.stack(V, 1).reshape(-1, 3); me = bpy.data.meshes.new('sondas'); me.from_pydata(V.tolist(), [], np.arange(len(V)).reshape(-1, 3).tolist()); o = bpy.data.objects.new('sondas', me); bpy.context.collection.objects.link(o); m = bpy.data.materials.new('blanco'); m.use_nodes = True; m.node_tree.nodes['Principled BSDF'].inputs['Specular IOR Level'].default_value = 0; m.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value = 1; me.materials.append(m)
    n0 = me.polygons[0].normal; assert n0.x > .9, n0
    at = me.color_attributes.new('luz', 'FLOAT_COLOR', 'POINT'); me.color_attributes.active_color = at; bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o; res = []; c.samples = int(sys.argv[3])
    for fase in ('todo', 'rebote_sol'):
        for q in bpy.data.objects:
            if q.type == 'LIGHT': q.hide_render = (q is so) == (fase == 'todo')
        if fase == 'rebote_sol':
            s.world.node_tree.nodes['Background'].inputs[1].default_value = 0
            for mm in bpy.data.materials:
                pp = mm.node_tree and mm.node_tree.nodes.get('Principled BSDF')
                if pp: 
                    for k in list(pp.inputs['Emission Strength'].links): mm.node_tree.links.remove(k)
                    pp.inputs['Emission Strength'].default_value = 0
        bpy.ops.object.bake(type='DIFFUSE', pass_filter={'DIRECT', 'INDIRECT'} if fase == 'todo' else {'INDIRECT'}, target='VERTEX_COLORS'); a = np.empty(len(V)*4, 'f'); at = me.color_attributes['luz']; at.data.foreach_get('color', a); r = a.reshape(*N, 6, 3, 4)[..., :3].mean(-2); np.save(f'{SAL}/{fase}.npy', r); di(fase, r.mean(), np.percentile(r, (5, 50, 95, 99.9)))
        res.append(r)
    L = res[0]+res[1]
    # puntos atrapados dentro de muebles: se rellenan con sus vecinos
    tot = L.mean((-1, -2)); mal = tot < np.percentile(tot, 50)*.02; di('tapados %.1f%%' % (mal.mean()*100)); W = (~mal).astype('f')[..., None, None]; Q = L*W
    for _ in range(4):
        a, b = Q.copy(), W.copy()
        for ax in range(3):
            for d in (1, -1): a += np.roll(Q, d, ax); b += np.roll(W, d, ax)
        f = (W == 0) & (b > 0); Q = np.where(f, a/np.maximum(b, 1), Q); W = np.where(f, 1, W)
    L = np.minimum(Q, np.percentile(Q, 99.95)); h = np.ones((*L.shape[:-1], 4), 'f'); h[..., :3] = L   # x,y,z,cara,rgba
    # three: x=x, y=z, z=-y ; caras +x -x +y(arriba) -y +z(-Y) -z(+Y)
    h = h[:, ::-1][:, :, :, [0, 1, 4, 5, 3, 2]]; h = h.transpose(1, 2, 3, 0, 4)   # z, y, cara, x, rgba -> cada fila junta las 6 caras
    h.astype(np.float16).tofile(OUT+'/luz.bin'); json.dump(dict(n=[N[0], N[2], N[1]], min=[A.x, A.z, -B.y], max=[B.x, B.z, -A.y], centro_env=[0, 2.2, 3.0]), open(OUT+'/luz.json', 'w')); di('luz.bin', os.path.getsize(OUT+'/luz.bin')//1024, 'KB')
if parte == 'entorno':    # reflejos: panoramica HDR desde el centro
    cam = bpy.data.cameras.new('p'); cam.type = 'PANO'; cam.panorama_type = 'EQUIRECTANGULAR'; o = bpy.data.objects.new('p', cam); bpy.context.collection.objects.link(o); o.location = (0, -3, 2.2); o.rotation_euler = (math.pi/2, 0, 0); s.camera = o
    s.render.resolution_x, s.render.resolution_y = 1024, 512; c.samples = int(sys.argv[3]); c.use_denoising = True; s.render.image_settings.file_format = 'HDR'; s.render.filepath = OUT+'/entorno.hdr'; bpy.ops.render.render(write_still=True); di('entorno', os.path.getsize(OUT+'/entorno.hdr')//1024)
