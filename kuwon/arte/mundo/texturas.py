"""Azulejos nuevos para el mundo (4 m, repeticion espejada) + brillo medio de cada textura, para poder tenirlas."""
from kit import *; from PIL import Image
from taller import _nt, _noise, _ramp, _math, _mix; from piezas_fabrica import bump
bpy.ops.wm.read_factory_settings(use_empty=True); M = {}; T.MATS = PF.MATS = M; TAM = 768; s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.samples = 2; s.render.bake.margin = 0
def voro(nt, e, rasgo='F1', st=None):
    n = nt.nodes.new('ShaderNodeTexVoronoi'); n.feature = rasgo; n.inputs['Scale'].default_value = e; g = nt.nodes.new('ShaderNodeNewGeometry').outputs['Position']; a = nt.nodes.new('ShaderNodeVectorMath'); a.operation = 'ADD'; w = nt.nodes.new('ShaderNodeTexNoise'); w.inputs['Scale'].default_value = e*1.7; k = nt.nodes.new('ShaderNodeVectorMath'); k.operation = 'SCALE'; k.inputs['Scale'].default_value = .55/e; nt.links.new(g, w.inputs['Vector']); nt.links.new(w.outputs['Color'], k.inputs[0]); nt.links.new(g, a.inputs[0]); nt.links.new(k.outputs[0], a.inputs[1]); v = a.outputs[0]
    if st: mp = nt.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = st; nt.links.new(v, mp.inputs['Vector']); v = mp.outputs[0]
    nt.links.new(v, n.inputs['Vector']); return n
def base(n, a, b, c, rug, esc=(1.2, 6, 40), alto=.03, f=.7, st=None, extra=None):
    nt, p = _nt(n); L = nt.links; g, m, h = _noise(nt, esc[0], 6, .6, st), _noise(nt, esc[1], 9, .68, st), _noise(nt, esc[2], 6, .75, st); col = _mix(nt, _ramp(nt, m, .3, .7), a, b); col = _mix(nt, _ramp(nt, _math(nt, 'ADD', _math(nt, 'MULTIPLY', h, .6), _math(nt, 'MULTIPLY', g, .4)), .52, .68), col, c); al = _math(nt, 'ADD', _math(nt, 'MULTIPLY', m, .6), _math(nt, 'MULTIPLY', h, .4))
    if extra: col, al = extra(nt, col, al)
    L.new(col, p.inputs['Base Color']); L.new(_math(nt, 'ADD', rug-.12, _math(nt, 'MULTIPLY', m, .24)), p.inputs['Roughness']); bump(nt, p, al, alto, f)
def grietas(e, osc, w=.05, st=None, k=.6):
    def x(nt, col, al): v = voro(nt, e, 'DISTANCE_TO_EDGE', st).outputs['Distance']; r = _ramp(nt, v, 0, w); return _mix(nt, r, osc, col), _math(nt, 'ADD', _math(nt, 'MULTIPLY', al, 1-k), _math(nt, 'MULTIPLY', r, k))
    return x
def estratos(nt, col, al):
    r = _noise(nt, 3.2, 5, .6, (.12, .12, 1.6)); return _mix(nt, _ramp(nt, r, .44, .56), _mix(nt, r, (.05, .036, .028), (.12, .088, .066)), col), _math(nt, 'ADD', _math(nt, 'MULTIPLY', al, .5), _math(nt, 'MULTIPLY', _ramp(nt, r, .4, .6), .5))
def guijas(nt, col, al): v = voro(nt, 7).outputs['Distance']; r = _ramp(nt, v, .42, .2); q = _ramp(nt, _noise(nt, 2.1, 3), .5, .62); r = _math(nt, 'MULTIPLY', r, q); return _mix(nt, r, col, (.16, .13, .105)), _math(nt, 'ADD', _math(nt, 'MULTIPLY', al, .5), _math(nt, 'MULTIPLY', r, .5))
def tejas(nt, col, al): r = _ramp(nt, _noise(nt, 30, 2, .5, (1, 1, .03)), .35, .65); return _mix(nt, r, tuple([.4*x for x in (.2, .115, .06)]), col), _math(nt, 'ADD', _math(nt, 'MULTIPLY', al, .3), _math(nt, 'MULTIPLY', r, .7))
base('madera', (.13, .072, .036), (.26, .155, .083), (.33, .22, .13), .62, (1, 9, 34), .012, .7, (1, 1, .07), tejas)
base('adobe', (.35, .185, .095), (.47, .26, .14), (.55, .33, .19), .88, (.8, 5, 34), .02, .7, None, grietas(2.2, (.24, .12, .06), .02, None, .35))
base('roca', (.15, .118, .094), (.25, .20, .162), (.31, .26, .215), .82, (.7, 3, 22), .09, .9, None, estratos)
base('tierra', (.082, .052, .032), (.145, .097, .061), (.19, .135, .09), .92, (.8, 6, 36), .035, .8, None, guijas)
base('arena', (.45, .30, .175), (.55, .385, .24), (.60, .44, .29), .9, (.6, 4, 60), .012, .6)
base('pasto', (.050, .068, .017), (.105, .13, .036), (.17, .165, .06), .9, (.9, 7, 46), .05, .9)
base('nieve', (.72, .78, .87), (.86, .90, .95), (.92, .94, .97), .62, (.6, 3, 30), .03, .5)
base('marfil', (.70, .66, .59), (.80, .765, .70), (.84, .81, .755), .32, (.5, 2.2, 26), .003, .35)
base('corteza', (.048, .034, .026), (.115, .084, .064), (.15, .12, .095), .9, (1, 7, 30), .04, 1, (1, 1, .22), grietas(5, (.018, .012, .009), .16, (1, 1, .25)))
base('tela', (.33, .295, .245), (.43, .39, .33), (.47, .43, .37), .95, (.8, 5, 90), .008, .8)
base('concha', (.40, .31, .275), (.58, .49, .44), (.66, .58, .53), .38, (.7, 3, 20), .03, .6, (1, 1, 2.5), grietas(1.6, (.27, .185, .165), .06))
bpy.ops.mesh.primitive_plane_add(size=4, location=(37, 0, 51), rotation=(PI/2, 0, 0)); pv = bpy.context.object; bpy.ops.mesh.primitive_plane_add(size=4, location=(11, 5, 0)); ph = bpy.context.object
def hornear(o, m, tipo, ent=None, rgb=False):
    o.data.materials.clear(); o.data.materials.append(m); nt = m.node_tree; im = bpy.data.images.new('t', TAM, TAM); im.colorspace_settings.name = 'sRGB' if rgb else 'Non-Color'; nd = nt.nodes.new('ShaderNodeTexImage'); nd.image = im; nt.nodes.active = nd; p = nt.nodes['Principled BSDF']; out = next(n for n in nt.nodes if n.type == 'OUTPUT_MATERIAL')
    if ent: e = nt.nodes.new('ShaderNodeEmission'); nt.links.new(p.inputs[ent].links[0].from_socket, e.inputs[0]); nt.links.new(e.outputs[0], out.inputs[0])
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o; bpy.ops.object.bake(type=tipo); a = np.empty(TAM*TAM*4, 'f'); im.pixels.foreach_get(a); nt.nodes.remove(nd)
    if ent: nt.nodes.remove(e); nt.links.new(p.outputs[0], out.inputs[0])
    return a.reshape(TAM, TAM, 4)[::-1, :, :3]
X = os.path.join(OUT, '..', 'tex'); g = lambda a: Image.fromarray((np.clip(a, 0, 1)*255+.5).astype('uint8'))
for n, m in M.items():
    o = ph if n in ('tierra', 'arena', 'pasto', 'nieve') else pv; c = hornear(o, m, 'EMIT', 'Base Color', True); r = hornear(o, m, 'EMIT', 'Roughness'); q = hornear(o, m, 'NORMAL'); g(c).save(f'{X}/{n}_c.webp', quality=86); g(np.stack([q[..., 0], q[..., 1], r[..., 0]], -1)).save(f'{X}/{n}_d.webp', quality=88); di(n)
med = {}
for f in sorted(os.listdir(X)):
    if f.endswith('_c.webp'): a = np.asarray(Image.open(f'{X}/{f}').convert('RGB')).astype('f')/255; a = np.where(a <= .04045, a/12.92, ((a+.055)/1.055)**2.4); med[f[:-7]] = round(float((a@np.array([.2126, .7152, .0722])).mean()), 4)
json.dump(med, open(OUT+'/medias.json', 'w')); print(med)
