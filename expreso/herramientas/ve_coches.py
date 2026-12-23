# Foto de estudio de un coche: ve_coches.py archivo.glb salida.png [color] [vistas f,t,l,i]
import bpy, sys, math; from mathutils import Vector as V
F, OUT = sys.argv[1:3]; C = sys.argv[3] if len(sys.argv) > 3 else '#c8282f'; VI = (sys.argv[4] if len(sys.argv) > 4 else 'f,t').split(',')
lin = lambda h: [((int(h[i:i+2], 16)/255+.055)/1.055)**2.4 for i in (1, 3, 5)]
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=F); sc = bpy.context.scene
P = dict(laca=(.22, .15), laca2=(.3, 0), cristal=(.06, .35), metal=(.28, .85), vidrioC=(.04, .2), mate=(.7, 0), cuero=(.5, 0), tela=(.9, 0))
for m in bpy.data.materials:
    n = m.name.split('.')[0]; m.use_nodes = True; t = m.node_tree; b = t.nodes.get('Principled BSDF'); a = t.nodes.new('ShaderNodeVertexColor'); a.layer_name = ''; s = a.outputs[0]
    if n == 'laca': x = t.nodes.new('ShaderNodeMix'); x.data_type = 'RGBA'; x.blend_type = 'MULTIPLY'; x.inputs[0].default_value = 1; x.inputs[7].default_value = (*lin(C), 1); t.links.new(s, x.inputs[6]); s = x.outputs[2]
    t.links.new(s, b.inputs['Base Color']); r, me = P.get(n, (.6, 0)); b.inputs['Roughness'].default_value = r; b.inputs['Metallic'].default_value = me
    if n == 'vidrioC': b.inputs['Alpha'].default_value = .5
    if n in ('faroB', 'faroR', 'foco', 'neonA', 'neonR'): t.links.new(a.outputs[0], b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value = .8
bpy.ops.mesh.primitive_plane_add(size=60); g = bpy.data.materials.new('p'); g.use_nodes = True; g.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (.16, .17, .18, 1); bpy.context.object.data.materials.append(g)
cam = bpy.data.objects.new('c', bpy.data.cameras.new('c')); sc.collection.objects.link(cam); sc.camera = cam; cam.data.lens = 50
for d, e in (((48, 0, 60), 3.), ((60, 0, 200), .8)): l = bpy.data.objects.new('l', bpy.data.lights.new('l', 'SUN')); l.data.energy = e; l.data.angle = .1; l.rotation_euler = [math.radians(x) for x in d]; sc.collection.objects.link(l)
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; t = w.node_tree; b = t.nodes['Background']; c = t.nodes.new('ShaderNodeTexCoord'); s = t.nodes.new('ShaderNodeSeparateXYZ'); r = t.nodes.new('ShaderNodeValToRGB'); t.links.new(c.outputs['Generated'], s.inputs[0]); t.links.new(s.outputs[2], r.inputs[0]); t.links.new(r.outputs[0], b.inputs[0]); r.color_ramp.elements[0].color = (.75, .8, .88, 1); r.color_ramp.elements[1].color = (.12, .28, .62, 1); r.color_ramp.elements[1].position = .6
sc.render.engine = 'CYCLES'; sc.cycles.samples = 8; sc.cycles.use_denoising = False; sc.render.resolution_x = 760; sc.render.resolution_y = 440; sc.view_settings.view_transform = 'Standard'
for v in VI:
    p, q = dict(f=((6.6, 5.6, 2.3), (0, 0, .62)), t=((-6.6, 5.2, 2.6), (0, 0, .62)), l=((0, 9.4, 1.2), (0, 0, .7)), i=((-.42, .37, 1.12), (3, .2, .85)), a=((.5, .1, 10), (.4, 0, 0)), z=((3.1, 2.6, .9), (1.2, .7, .45)))[v]
    if v == 'i': cam.data.lens = 22
    cam.location = p; cam.rotation_euler = (V(q)-V(p)).to_track_quat('-Z', 'Y').to_euler(); sc.render.filepath = OUT.replace('.png', f'_{v}.png'); bpy.ops.render.render(write_still=True)
