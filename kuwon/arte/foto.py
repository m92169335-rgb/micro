"""Estudio fotografico para revisar modelos."""
import bpy, math
from mathutils import Vector
def area(pos, to, size, power, col):
    l = bpy.data.lights.new('luz', 'AREA'); l.size = size; l.energy = power; l.color = col
    o = bpy.data.objects.new('luz', l); bpy.context.collection.objects.link(o); o.location = pos
    o.rotation_euler = (Vector(to)-Vector(pos)).to_track_quat('-Z', 'Y').to_euler(); return o
def studio(bg=(.0015, .0013, .0012)):
    s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.use_denoising = True; s.cycles.max_bounces = 6
    w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (*bg, 1); w.node_tree.nodes['Background'].inputs[1].default_value = 1.5
    area((-2.2, -2.8, 2.9), (0, 0, 1.1), 1.6, 170, (1, .90, .78))
    area((2.6, -1.6, 1.4), (0, 0, 1), 1.8, 38, (.62, .80, 1))
    area((1.7, 2.3, 2.6), (0, 0, 1.2), 1.0, 230, (1, .52, .18))
    area((-2.2, 2.0, 1.7), (0, 0, 1.1), .8, 110, (1, .60, .28))
    bpy.ops.mesh.primitive_plane_add(size=400); f = bpy.context.object
    m = bpy.data.materials.new('piso'); m.use_nodes = True; p = m.node_tree.nodes['Principled BSDF']; p.inputs['Base Color'].default_value = (.03, .027, .025, 1); p.inputs['Roughness'].default_value = .32; f.data.materials.append(m)
    s.view_settings.view_transform = 'AgX'; s.view_settings.look = 'AgX - Medium High Contrast'
def shot(path, pos, to, lens=70, res=(700, 1000), samples=40):
    s = bpy.context.scene; c = bpy.data.cameras.new('c'); c.lens = lens; c.sensor_fit = 'VERTICAL'; c.sensor_height = 36; o = bpy.data.objects.new('c', c); bpy.context.collection.objects.link(o)
    o.location = pos; o.rotation_euler = (Vector(to)-Vector(pos)).to_track_quat('-Z', 'Y').to_euler(); s.camera = o
    s.render.resolution_x, s.render.resolution_y = res; s.cycles.samples = samples; s.render.filepath = path; bpy.ops.render.render(write_still=True)

def brillo(path):
    """Resplandor de luces (en el juego se hace en tiempo real)."""
    import numpy as np
    from PIL import Image, ImageFilter
    im = Image.open(path).convert('RGB'); a = np.asarray(im).astype(float)/255
    mx, mn = a.max(2), a.min(2); m = ((mx > .86) & (mx-mn > .5)).astype(float)[..., None]
    b = Image.fromarray((a*m*255).astype('uint8')); w = im.width
    g = sum(np.asarray(b.filter(ImageFilter.GaussianBlur(w*k))).astype(float)/255*p for k, p in ((.006, .5), (.02, .7), (.06, .6)))
    Image.fromarray(((1-(1-a)*(1-np.clip(g, 0, 1)))*255).astype('uint8')).save(path)
