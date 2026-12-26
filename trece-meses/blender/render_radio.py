"""Trece Meses: piezas del radio que se ve en el teléfono (imágenes con transparencia).
Uso:  blender -b -P render_radio.py -- <carpeta> <pieza>"""
import bpy, math, sys, os
from mathutils import Vector
OUT, WHICH = sys.argv[-2], sys.argv[-1]
bpy.ops.wm.read_factory_settings(use_empty=True); S = bpy.context.scene
def nodes(name):
    m = bpy.data.materials.new(name); m.use_nodes = True; n = m.node_tree; b = next(x for x in n.nodes if x.type == 'BSDF_PRINCIPLED'); return m, n, b
def painted(name, paint, bare=(.20,.19,.17), wear=.5, rough=.55, edge=1.0, scale=1.0, grime=.6):
    """Pintura militar gastada: rayones, bordes pelados y mugre."""
    m, t, b = nodes(name); N, L = t.nodes, t.links
    co = N.new('ShaderNodeTexCoord').outputs['Object']
    def noise(sc, det=6, stretch=None, ro=.6):
        n = N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = sc*scale; n.inputs['Detail'].default_value = det; n.inputs['Roughness'].default_value = ro; v = co
        if stretch:
            mp = N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = stretch[:3]; mp.inputs['Rotation'].default_value = (0,0,stretch[3]); L.new(co, mp.inputs['Vector']); v = mp.outputs[0]
        L.new(v, n.inputs['Vector']); return n.outputs['Fac'] if 'Fac' in n.outputs else n.outputs[0]
    def ramp(v, a, z, inv=False):
        r = N.new('ShaderNodeMapRange'); r.inputs['From Min'].default_value = a; r.inputs['From Max'].default_value = z; r.inputs['To Min'].default_value = 1 if inv else 0; r.inputs['To Max'].default_value = 0 if inv else 1; L.new(v, r.inputs['Value']); return r.outputs[0]
    def mth(op, a, c):
        x = N.new('ShaderNodeMath'); x.operation = op; x.use_clamp = True
        for i, v in enumerate((a, c)):
            if isinstance(v, (int, float)): x.inputs[i].default_value = v
            else: L.new(v, x.inputs[i])
        return x.outputs[0]
    def mix(f, a, c):
        x = N.new('ShaderNodeMix'); x.data_type = 'RGBA'; L.new(f, x.inputs[0])
        for i, v in ((6, a), (7, c)):
            if isinstance(v, tuple): x.inputs[i].default_value = (*v, 1)
            else: L.new(v, x.inputs[i])
        return x.outputs[2]
    bev = N.new('ShaderNodeBevel'); bev.samples = 8; bev.inputs['Radius'].default_value = .045; geo = N.new('ShaderNodeNewGeometry')
    dot = N.new('ShaderNodeVectorMath'); dot.operation = 'DOT_PRODUCT'; L.new(bev.outputs[0], dot.inputs[0]); L.new(geo.outputs['Normal'], dot.inputs[1])
    e = mth('MULTIPLY', ramp(dot.outputs['Value'], .80, .995, True), ramp(noise(5), .36, .56)); e = mth('MULTIPLY', e, edge)
    scr = ramp(noise(3.2, 3, (.35,26,1,.5), .5), .70, .735); scr2 = ramp(noise(2.6, 3, (24,.4,1,.25), .5), .72, .745); gate = ramp(noise(1.1), .47, .62)
    chips = ramp(noise(7, 8, None, .7), .665, .69)
    w = mth('MAXIMUM', mth('MULTIPLY', mth('MAXIMUM', scr, scr2), gate), mth('MULTIPLY', chips, gate)); w = mth('MAXIMUM', mth('MULTIPLY', w, wear), e)
    var = mix(ramp(noise(1.6), .35, .68), tuple(c*.78 for c in paint), tuple(c*1.18 for c in paint)); dirt = mix(mth('MULTIPLY', ramp(noise(2.4, 9, None, .72), .50, .74), grime), var, (.055,.040,.022))
    col = mix(w, dirt, bare); L.new(col, b.inputs['Base Color']); L.new(mth('MULTIPLY', w, .85), b.inputs['Metallic'])
    L.new(mth('ADD', mth('MULTIPLY', noise(9), .35), rough - .17), b.inputs['Roughness'])
    bp = N.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = .22; bp.inputs['Distance'].default_value = .02
    L.new(mth('SUBTRACT', mth('ADD', mth('MULTIPLY', noise(46, 2), .5), .5), mth('MULTIPLY', w, .5)), bp.inputs['Height']); L.new(bp.outputs[0], b.inputs['Normal']); return m
OLIVE = painted('oliva', (.075,.082,.038)); OLIVE2 = painted('oliva2', (.055,.060,.030), edge=1.2); BLACK = painted('negro', (.012,.012,.012), (.13,.12,.11), .35, .42, .8, 1.5, .35); STEEL = painted('acero', (.16,.155,.14), (.36,.34,.30), .8, .42, 1, 2, .8)
RUB = painted('hule', (.017,.017,.016), (.05,.048,.043), .5, .72, .9, 2, .5); BLOOD = painted('rojo', (.115,.012,.010), (.16,.12,.10), .45, .45, 1, 1.6, .5); CREAM = painted('crema', (.50,.43,.29), (.25,.2,.13), .3, .6, .4, 2, .5)
def flat(name, col, r=.9): m, t, b = nodes(name); b.inputs['Base Color'].default_value = (*col,1); b.inputs['Roughness'].default_value = r; return m
HOLE = flat('hoyo', (.004,.004,.004), 1)
def put(ob, m, bev=0, seg=4):
    ob.data.materials.append(m)
    if bev: b = ob.modifiers.new('b','BEVEL'); b.width = bev; b.segments = seg; b.limit_method = 'ANGLE'
    for p in ob.data.polygons: p.use_smooth = True
    n = ob.modifiers.new('n','WEIGHTED_NORMAL'); n.keep_sharp = False; return ob
def cyl(r, h, z, m, bev=.03, n=96, r2=None, at=(0,0)): bpy.ops.mesh.primitive_cone_add(vertices=n, radius1=r, radius2=r if r2 is None else r2, depth=h, location=(*at, z+h/2)); return put(bpy.context.object, m, bev)
def box(x, y, h, z, m, bev=.03, at=(0,0), rot=0):
    bpy.ops.mesh.primitive_cube_add(size=1, location=(*at, z+h/2), rotation=(0,0,rot)); o = bpy.context.object; o.scale = (x,y,h); bpy.ops.object.transform_apply(location=False, rotation=False); return put(o, m, bev)
def tor(r, t, z, m): bpy.ops.mesh.primitive_torus_add(major_radius=r, minor_radius=t, major_segments=96, minor_segments=20, location=(0,0,z)); return put(bpy.context.object, m)
def screw(at=(0,0), a=.5, s=1): cyl(.17*s, .06*s, 0, STEEL, .025*s, 48, at=at); box(.27*s, .035*s, .012*s, .055*s, HOLE, 0, at, a)
def hexnuts(r, n=6):
    for i in range(n): t = 2*math.pi*(i+.5)/n; screw((r*math.cos(t), r*math.sin(t)), t*3, .42)
def cut(o, tools):
    for t in tools: m = o.modifiers.new('c','BOOLEAN'); m.operation = 'DIFFERENCE'; m.object = t; m.solver = 'EXACT'; t.hide_render = True; o.modifiers.move(len(o.modifiers)-1, 0)
W, H, px = 2.3, 2.3, 520
def button(top, down):
    z = -.10 if down else 0
    cyl(1.06, .10, 0, OLIVE2, .04); hexnuts(.94); tor(.83, .07, .10, BLACK); cyl(.80, .02, .10, HOLE, 0)
    cyl(.72, .30, .10+z, top, .09, r2=.69); o = tor(.42, .022, .405+z, CREAM); o.scale.z = .3
def frame(w, h, m, inner, down=False):
    z = -.06 if down else 0
    box(w, h, .10, 0, OLIVE2, .05); box(w-.20, h-.20, .06, .08, BLACK, .03); box(w-.27, h-.27, .10, .09+z, inner, .025)
    for a in (-1,1):
        for b in (-1,1): screw((a*(w/2-.10), b*(h/2-.10)), a+b*2, .32)
if WHICH == 'placa':
    W, H, px = 13.0, 6.2, 1900; box(40, 20, .2, -.2, OLIVE, 0)
elif WHICH in ('gatillo','gatillo_b'): button(BLOOD, WHICH[-1] == 'b')
elif WHICH == 'aro':
    cyl(1.08, .04, 0, OLIVE2, .02); tor(1.0, .055, .05, BLACK); cyl(.97, .03, .03, RUB, 0)
    for i in range(4): t = i*math.pi/2; cyl(.045, .02, .06, CREAM, .005, 24, at=(.84*math.cos(t), .84*math.sin(t)))
elif WHICH == 'palanca':
    W = H = 1.7; cyl(.72, .22, 0, RUB, .10)
    for r in (.60,.48,.36,.24): tor(r, .032, .215, RUB)
    cyl(.10, .02, .215, CREAM, .008, 40)
elif WHICH in ('placa_boton','placa_boton_b'): W, H, px = 3.7, 1.55, 820; frame(3.6, 1.45, OLIVE2, CREAM, WHICH[-1] == 'b')
elif WHICH == 'ventana':
    W, H, px = 5.0, 1.35, 1100; frame(4.9, 1.25, OLIVE2, HOLE)
elif WHICH == 'bocina':
    W, H, px = 3.4, 2.0, 760; o = box(3.3, 1.9, .10, 0, OLIVE2, .05); ts = []
    for j in range(7): bpy.ops.mesh.primitive_cube_add(size=1, location=(0, (j-3)*.215, .1)); t = bpy.context.object; t.scale = (2.7,.10,.5); ts.append(t)
    cut(o, ts); box(3.0, 1.6, .01, -.04, HOLE, 0)
    for a in (-1,1):
        for b in (-1,1): screw((a*1.5, b*.80), a*b, .38)
elif WHICH == 'perilla':
    W = H = 1.9; cyl(.88, .05, 0, OLIVE2, .02); cyl(.70, .12, .04, BLACK, .03); cyl(.52, .34, .12, BLACK, .05, r2=.48)
    for i in range(24): t = 2*math.pi*i/24; box(.05, .05, .30, .12, BLACK, .012, (.52*math.cos(t), .52*math.sin(t)), t)
    box(.05, .36, .02, .455, CREAM, .005, (0,.25))
elif WHICH == 'tornillo': W, H, px = .44, .44, 110; screw()
if WHICH.startswith('placa_boton') is False and WHICH != 'placa' and px == 520: H = W
cam = bpy.data.objects.new('c', bpy.data.cameras.new('c')); S.collection.objects.link(cam); S.camera = cam; cam.location = (0,0,10); cam.data.type = 'ORTHO'; cam.data.ortho_scale = max(W, H)
def area(loc, size, e, col):
    l = bpy.data.objects.new('l', bpy.data.lights.new('l','AREA')); l.data.size = size; l.data.energy = e; l.data.color = col; l.location = loc; l.rotation_euler = (-Vector(loc)).to_track_quat('-Z','Y').to_euler(); S.collection.objects.link(l)
k = 6 if WHICH == 'placa' else 1
area((-3.5*k**.5, 5*k**.5, 5*k**.5), 1.6*k**.5, 620*k, (1,.95,.86)); area((5,-3,4), 5, 120*k**.5, (.75,.85,1))
w = bpy.data.worlds.new('w'); S.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.30,.33,.33,1)
S.render.engine = 'CYCLES'; S.cycles.samples = 40; S.cycles.use_denoising = True; S.render.film_transparent = WHICH != 'placa'; S.view_settings.view_transform = 'AgX'; S.view_settings.look = 'AgX - Medium High Contrast'
S.render.resolution_x = px; S.render.resolution_y = round(px*H/W); S.render.image_settings.file_format = 'PNG'; S.render.image_settings.color_mode = 'RGB' if WHICH == 'placa' else 'RGBA'
S.render.filepath = os.path.join(OUT, WHICH + '.png'); bpy.ops.render.render(write_still=True)
