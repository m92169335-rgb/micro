"""Foto de revision: python3 foto_seres.py salida.png nombre[:clip:cuadro] ..."""
from escultor import *
def leer(n): b = open(f'{SAL}/{n}.bin', 'rb').read(); L = int.from_bytes(b[:4], 'little'); return json.loads(b[4:4+L]), b[4+L:]
def montar(n, clip=None, cuadro=0, x=0., g=0., nivel=0, tono=0, esc=1.):
    h, b = leer(n); q = h['niveles'][nivel]; dt = np.dtype([('p', '<u2', 3), ('o', '<u2'), ('n', 'i1', 3), ('m', 'u1'), ('c', 'u1', 3), ('e', 'u1'), ('k', 'u1', 4), ('b', 'u1', 4), ('w', 'u1', 4)]); r = np.frombuffer(b, dt, q['v'][1], q['v'][0]); I = np.frombuffer(b, '<u2', q['i'][1], q['i'][0]).reshape(-1, 3); X = A3(q['min'])+r['p']/65535*A3(q['ex']); No = r['n']/127.
    if clip:
        c = next(k for k in h['clips'] if k['n'] == clip); J = len(h['huesos']); M = np.frombuffer(b, '<f2', c['c']*J*12, c['o']).reshape(c['c'], J, 3, 4)[cuadro % c['c']].astype(float); Y = np.zeros_like(X); Z_ = np.zeros_like(X)
        for i in range(3): w = r['w'][:, i:i+1]/255.; m = M[r['b'][:, i]]; Y += w*(np.einsum('nij,nj->ni', m[:, :, :3], X)+m[:, :, 3]); Z_ += w*np.einsum('nij,nj->ni', m[:, :, :3], No)
        X, No = Y, Z_
    X = np.stack([X[:, 0], -X[:, 2], X[:, 1]], 1)*esc; No = np.stack([No[:, 0], -No[:, 2], No[:, 1]], 1); a = math.radians(g); R = A3([[math.cos(a), -math.sin(a), 0], [math.sin(a), math.cos(a), 0], [0, 0, 1]]); X = X@R.T+(x, 0, 0); No = No@R.T
    me = bpy.data.meshes.new(n); me.from_pydata(X.tolist(), [], I.tolist()); me.validate(); me.shade_smooth(); me.normals_split_custom_set_from_vertices(uni_(No).tolist()); co = r['c']/255.; ro = h.get('ropa', {})
    for t, k in ((1, 'c1'), (2, 'c2'), (3, 'piel'), (4, 'pelo')):
        L = ro.get(k)
        if L: m = r['k'][:, 1] == t; c = L[tono % len(L)]; co = np.where(m[:, None], [int(c[i:i+2], 16)/255 for i in (0, 2, 4)], co)
    lin_ = np.where(co < .04, co/12.92, ((co+.055)/1.055)**2.4)*(.35+.65*(r['o']/65535.)[:, None]); at = me.color_attributes.new('c', 'FLOAT_COLOR', 'POINT'); at.data.foreach_set('color', np.concatenate([lin_, r['e'][:, None]/25.], 1).astype('f').ravel()); at2 = me.color_attributes.new('m', 'FLOAT_COLOR', 'POINT'); at2.data.foreach_set('color', np.repeat(r['m'][:, None]/255., 4, 1).astype('f').ravel()); me.materials.append(mat_()); o = bpy.data.objects.new(n, me); bpy.context.collection.objects.link(o); return len(I)
def uni_(v): return v/np.maximum(np.linalg.norm(v, axis=1, keepdims=True), 1e-9)
def mat_():
    m = bpy.data.materials.get('ser')
    if m: return m
    m = bpy.data.materials.new('ser'); m.use_nodes = True; t = m.node_tree; b = t.nodes['Principled BSDF']; a = t.nodes.new('ShaderNodeVertexColor'); a.layer_name = 'c'; q = t.nodes.new('ShaderNodeVertexColor'); q.layer_name = 'm'; t.links.new(a.outputs[0], b.inputs['Base Color']); t.links.new(a.outputs[0], b.inputs['Emission Color']); t.links.new(a.outputs[1], b.inputs['Emission Strength']); t.links.new(q.outputs[0], b.inputs['Metallic']); b.inputs['Roughness'].default_value = .6; return m
def foto(sal, ancho, alto_, px, piso=True, cam=(0, -6, 1.3), mira=1.0, ort=None):
    sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.samples = 14; sc.cycles.use_denoising = True; w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.55, .6, .68, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .8; L = bpy.data.lights.new('s', 'SUN'); L.energy = 3.2; L.angle = .05; o = bpy.data.objects.new('s', L); o.rotation_euler = (.85, .15, -.6); bpy.context.collection.objects.link(o); c = bpy.data.cameras.new('c'); c.type = 'ORTHO'; c.ortho_scale = ort or max(ancho, alto_*px[0]/px[1]); q = bpy.data.objects.new('c', c); q.location = cam; q.rotation_euler = (Vector((cam[0], 0, mira))-Vector(cam)).to_track_quat('-Z', 'Y').to_euler(); bpy.context.collection.objects.link(q); sc.camera = q; sc.render.resolution_x, sc.render.resolution_y = px; sc.view_settings.view_transform = 'AgX'; bpy.ops.mesh.primitive_plane_add(size=80); sc.render.filepath = sal; bpy.ops.render.render(write_still=True)
if __name__ == '__main__':
    bpy.ops.wm.read_factory_settings(use_empty=True); L = sys.argv[2:]; P = float(os.environ.get('PASO', '.95')); E_ = float(os.environ.get('ESC', '1'))
    for i, a in enumerate(L): p = a.split(':'); montar(p[0], p[1] if len(p) > 1 and p[1] else None, int(p[2]) if len(p) > 2 else 0, (i-(len(L)-1)/2)*P, float(p[3]) if len(p) > 3 else 22, int(p[4]) if len(p) > 4 else 0, i, E_)
    foto(sys.argv[1], len(L)*P, 2.2*E_, (int(os.environ.get('PX', 1600)), int(os.environ.get('PY', 620))), mira=1.0*E_, cam=(0, -8, 1.5*E_))
