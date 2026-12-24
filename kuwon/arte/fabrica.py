"""Nave 07 de la fabrica Jiun, Beijing, 28,976. Mundo: X ancho (28 m), Y largo (y=18 a -26), Z alto (15.6 m).
uso: fabrica.py salida vista[,vista] muestras escala [niebla]"""
import sys, os, math, random, time; D = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, D); sys.dont_write_bytecode = True
import bpy
from mathutils import Matrix, Vector
import taller as T, robot
from taller import JOINTS, MATS
from piezas_fabrica import *
import piezas_fabrica as PF, utileria_fabrica as U
AZ = random.Random(2024); BAH = [14.5-7*i for i in range(6)]   # centro de cada tramo; columnas en los bordes

def robots_dormidos():
    """Tres variantes: completo, sin un brazo y torso sin casco. Fundidas para repetirlas."""
    T.JUEGO = True; vars_ = {}
    for n, quitar in (('dormido', ()), ('dormido_b', ('hombroD',)), ('dormido_c', ('rodillaI', 'cabeza'))):
        antes = set(bpy.data.objects); robot.construir(False)
        for m, col in (('ojo', (0, 0, 0)), ('halo', (0, 0, 0)), ('agua', (.03, .035, .03)), ('burbuja', (.02, .02, .02))): p = MATS[m].node_tree.nodes['Principled BSDF']; p.inputs['Emission Strength'].default_value = 0; p.inputs['Base Color'].default_value = (*col, 1)
        robot.pose(dict(cabeza=(20, 4, 6), cuello=(14, 0, 0), pecho=(3, 0, 0), hombroI=(-3, -5, 0), hombroD=(2, 6, 0), codoI=(-9, 0, 0), codoD=(-6, 0, 0), piernaI=(-7, 0, 0), piernaD=(-2, 0, 0), rodillaI=(15, 0, 0), rodillaD=(9, 0, 0), tobilloI=(34, 0, 0), tobilloD=(30, 0, 0)))
        for L in 'ID': robot.puno_cerrado(L, .22)
        bpy.context.view_layer.update(); obs = [o for o in bpy.data.objects if o not in antes]
        def cuelga(o, q):
            while o:
                if any(o is JOINTS[j][0] for j in q): return True
                o = o.parent
            return False
        if n == 'dormido':   # refacciones sueltas para estantes y banda
            for nn, j in (('cabeza_suelta', 'cabeza'), ('brazo_suelto', 'hombroI')):
                sel = [o for o in obs if o.type == 'MESH' and cuelga(o, (j,))]; me = fundir(sel, nn, False); c = JOINTS[j][0].matrix_world; me.transform(c.inverted()); PROTO[nn] = me
        PROTO[n] = fundir([o for o in obs if o.type == 'MESH' and not cuelga(o, quitar)], n, False)
        for o in obs: bpy.data.objects.remove(o)
    T.JUEGO = False

def montar():
    bpy.ops.wm.read_factory_settings(use_empty=True); MATS.clear(); robots_dormidos(); mats_r = dict(MATS); materiales()
    for f in (columna, muro, techo, puerta, farol, percha, U.cuna, U.canal, U.pasarela, U.reliquia, U.nicho, U.surtido): f()
    for i, q in enumerate(((-18, 62, 128), (22, 96, 150), (-24, 126, 172))): U.manipulador(f'manip{i}', *q)
    with grupo('losa'): box('losa', (1.738, 1.738, .10), (0, 0, -.05), None, 'piso', .014)
    # --- arquitectura
    for yc in BAH:
        for s in (-1, 1):
            g = 0 if s < 0 else 180; poner('muro', (s*14, yc, 0), (0, 0, g)); poner('tuberia', (s*13.75, yc, 0), (0, 0, g)); poner('canal', (s*4.3, yc, 0)); poner('pasarela', (s*11.4, yc, 5.0), (0, 0, 0 if s > 0 else 180))
        poner('cubierta', (0, yc, 0))
    for i in range(7):
        y = 18-7*i; poner('cercha', (0, y, 0)); poner('cercha', (0, y-3.5, 0)) if i < 6 else None
        for s in (-1, 1): poner('columna', (s*7.6, y-.01, 0)); poner('mensula', (s*7.6, y, 9.42)); 
    with grupo('viga_l'):
        for z in (0, .62): box('ala', (.55, 44, .07), (0, 0, z), None, 'viga', .01)
        box('alma', (.06, 44, .6), (0, 0, .31), None, 'viga', .005); [box('at', (.48, .04, .56), (0, -21.5+i*1.0, .31), None, 'tubo', .005) for i in range(44)]
        for s in (-1, 1): cyl('t', .09, 44, (s*.42, 0, .2), None, 'bronce', 'y', .003, 16)
    with grupo('riel'):
        for z in (0, .30): box('ala', (.30, 44, .035), (0, 0, z-.08), None, 'acero_v', .004)
        box('alma', (.03, 44, .3), (0, 0, .07), None, 'viga', .003)
        for i in range(12): barra((0, -20.5+i*3.5, .2), (0, -20.5+i*3.5, 6.4), .09, .09, 'viga'); box('p', (.36, .24, .05), (0, -20.5+i*3.5, .24), None, 'tubo', .008)
    for s in (-1, 1): poner('viga_l', (s*7.6, -4, 11.30)); poner('riel', (s*4.3, -4, 7.02))
    # --- piso de placas, cada una con su minima inclinacion (rompe los reflejos como en la realidad)
    xs = [-2.625+1.75*i for i in range(4)]+[s*(5.17+.03+.87+1.75*i) for s in (-1, 1) for i in range(5)]
    for x in xs:
        for j in range(26): poner('losa', (x, 17.6-1.75*j, AZ.uniform(-.003, .003)), (AZ.uniform(-.16, .16), AZ.uniform(-.16, .16), 90*AZ.randrange(4)))
    with grupo('fosa'): box('f', (30, 46, .1), (0, -4, -.9), None, 'concreto'); box('n', (7.05, 46, .7), (0, -4, -.46), None, 'concreto'); [box('n', (9, 46, .7), (s*9.72, -4, -.46), None, 'concreto') for s in (-1, 1)]
    poner('fosa', (0, 0, 0))
    for s in (-1, 1): bpy.ops.mesh.primitive_plane_add(size=1, location=(s*4.3, -4, -.17)); o = bpy.context.object; o.scale = (1.5, 44, 1); o.data.materials.append(MATS['agua_canal'])
    # --- fondo y frente
    with grupo('fondo'):
        n = 36   # dos mitades con el hueco redondo de la puerta
        for s in (-1, 1): placa('muro_f', [(0, -1), (s*14.3, -1), (s*14.3, 16), (0, 16)]+[(s*5.3*math.sin(PI*k/n), 4.9+5.3*math.cos(PI*k/n)) for k in range(n+1)], 0, .6, 'muro', rot(90), .001)
        for s in (-1, 1):
            for i in range(4): box('pil', (.5, .6, 15), (s*(6.4+i*2.3), .30, 7.2), None, 'viga', .03)
            for z in (1.2, 3.4, 5.6, 7.8, 10.0): box('faja', (7.6, .30, .16), (s*10.1, .22, z), None, 'tubo', .02)
            for i in range(3):
                for z in (2.3, 4.5, 6.7, 8.9): box('pan', (1.55, .14, 1.85), (s*(7.55+i*2.3), .10+.03*((i+int(z)) % 2), z), None, 'muro', .03)
        box('friso', (13.0, .50, 1.55), (0, .28, 12.1), None, 'viga', .04)
        for z in (11.38, 12.82): box('filo', (12.6, .56, .07), (0, .30, z), None, 'bronce', .012)
    poner('fondo', (0, -26.2, 0), (0, 0, 180)) if False else None
    f = poner('fondo', (0, -26.2, 0)); [poner(n, (0, -26.0, 4.9)) for n in ('puerta', 'puerta_ojo', 'puerta_luz')]; [poner(f'hoja{i % 2}', (0, -26.0, 4.9), (0, 30*(i-i % 2), 0)) for i in range(12)]
    F = os.path.join(bpy.utils.resource_path('LOCAL'), 'datafiles', 'fonts', 'Noto Sans CJK Regular.woff2'); cjk = bpy.data.fonts.load(F)
    def letrero(t, tam, M, mat, fino=.02, sep=1.25, neg=.012):
        cu = bpy.data.curves.new('letrero', 'FONT'); cu.body = t; cu.font = cjk; cu.size = tam; cu.extrude = fino; cu.offset = neg; cu.align_x = 'CENTER'; cu.align_y = 'CENTER'; cu.space_character = sep; o = bpy.data.objects.new('letrero', cu); bpy.context.collection.objects.link(o); cu.materials.append(MATS[mat]); o.matrix_world = M; return o
    letrero('七号装配厅', 1.02, Matrix.Translation((0, -25.60, 12.12)) @ rot(90, 0, 180), 'ambar', .04, 1.45, .010)
    with grupo('escalon'):
        for i in range(3): placa('e', [((5.6-.45*i)*math.cos(q), (3.1-.45*i)*math.sin(q)) for q in [k*PI/40 for k in range(41)]], .15*i, .15, 'piedra', None, .02)
        for i in range(3): tube('filo', [((5.6-.45*i-.10)*math.cos(q), (3.1-.45*i-.10)*math.sin(q), .15*(i+1)+.004) for q in [k*PI/20 for k in range(1, 20)]], .018, None, 'bronce', 6, 3)
    poner('escalon', (0, -25.7, 0))
    with grupo('espalda'): box('m', (28.6, .5, 16), (0, 18.4, 8), None, 'muro', .02); [box('p', (.5, .6, 15), (-13+i*3.25, 18.0, 7), None, 'viga', .03) for i in range(9)]
    poner('espalda', (0, 0, 0))
    for i in range(41):
        for k in range(17):
            x, z = (i-20)*.638, .50+k*.638; poner('nicho', (x, 17.5, z), s=.56)
            if AZ.random() < .9: poner('cabeza_suelta', (x, 17.46, z-.108), (AZ.gauss(5, 2), AZ.gauss(0, 2), AZ.gauss(0, 6)-x*2.6))
    # --- senales en el piso
    bpy.ops.object.select_all(action='DESELECT')
    def tira(x, y, w, l, m, g=0): bpy.ops.mesh.primitive_plane_add(size=1, location=(x, y, .0065)); o = bpy.context.object; o.scale = (w, l, 1); o.rotation_euler.z = math.radians(g); o.data.materials.append(MATS[m])
    for s in (-1, 1): tira(s*2.95, -9.5, .12, 28, 'linea'); [tira(s*3.22, 3.6-i*.62, .11, .52, 'linea', 40*s) for i in range(46)]
    letrero('07', 3.4, Matrix.Translation((0, -7.4, .006)) @ rot(0, 0, 180), 'blanco', 0, 1); letrero('觉', .01, Matrix.Translation((0, 0, -5)), 'blanco', 0, 1)
    # --- cuna, brazos, reliquia
    cy = 5.0; poner('tarima', (0, cy, 0)); poner('aro_cuna', (0, cy+.95, .30))
    poner('manip0', (-2.95, cy+.2, 0), (0, 0, 74)); poner('manip1', (2.95, cy+.6, 0), (0, 0, -80)); poner('manip2', (3.05, cy+3.4, 0), (0, 0, -62)); poner('manip2', (-3.05, cy+3.4, 0), (0, 0, 62))
    poner('reliquia', (6.4, 1.0, 0), (0, 0, -62))
    # --- robots colgados: dos filas que se pierden hasta la puerta
    for s in (-1, 1):
        for i in range(21):
            y = 13.2-i*1.72
            if (s, i) in ((1, 7), (1, 8), (-1, 12), (1, 15)): poner('percha', (s*4.3, y, 7.02), (0, 0, 90)); continue
            g = -s*90+AZ.gauss(0, 7); poner('percha', (s*4.3, y, 7.02), (0, 0, g)); poner(('dormido', 'dormido', 'dormido', 'dormido_b', 'dormido_c')[AZ.randrange(5)], (s*4.3, y, 1.72), (0, 0, g))
    # --- faroles y lateral habitado
    for i in range(6):
        for s in (-1, 1): poner('farol', (s*6.35, BAH[i]+3.0, 5.5+.25*(i % 2)), (0, 0, 15*i)) 
    for s in (-1, 1):
        for i, yc in enumerate(BAH):
            if s > 0: poner('estante', (13.0, yc+1.2, 0), (0, 0, -90)); [poner('cabeza_suelta', (12.95+AZ.uniform(-.06, .04), yc+1.2-1.25+.36*k, z), (AZ.gauss(0, 3), 0, -90+AZ.gauss(0, 22))) for z in (.255, .62, .985, 1.35, 1.715, 2.08, 2.445, 2.81) for k in range(8) if AZ.random() < .86]
            else: poner('banda', (-10.6, yc, 0)); [poner(('cabeza_suelta', 'brazo_suelto', 'cabeza_suelta')[AZ.randrange(3)], (-10.6+AZ.uniform(-.15, .15), yc-3+.85*k, .94), (0, 0, AZ.uniform(-50, 130))) for k in range(8) if AZ.random() < .0]
            if s < 0:
                for k in range(9): poner('cabeza_suelta', (-10.6+AZ.uniform(-.12, .12), yc-3.1+.78*k, .94), (0, 0, 90+AZ.gauss(0, 25)))
            for k in range(3): poner(('caja', 'barril', 'caja')[k], (s*AZ.uniform(8.8, 9.6), yc-1.4+k*1.05, 0), (0, 0, AZ.uniform(-14, 14)))
            if i % 2 == 0: poner('caja', (s*9.2, yc-1.4, .68), (0, 0, AZ.uniform(-20, 20)))
    poner('mesa', (-7.0, 1.0, 0), (0, 0, 70)); poner('mesa', (7.1, -6.0, 0), (0, 0, -90)); poner('mesa', (-7.1, -9.6, 0), (0, 0, 90))
    for i in range(34):   # cables que cruzan la nave
        y = AZ.uniform(-24, 16); a, b = Vector((-7.4, y, AZ.uniform(9.5, 11.6))), Vector((7.4, y+AZ.uniform(-3, 3), AZ.uniform(9.5, 11.6))); f_ = AZ.uniform(.5, 1.9); tube('cable', [a.lerp(b, t)-Vector((0, 0, f_*4*t*(1-t))) for t in (0, .2, .4, .6, .8, 1)], AZ.choice((.012, .018, .03)), None, 'goma_v', 6, 6)

def protagonista(postura):
    T.JUEGO = False; robot.construir(False); robot.pose(postura)
    for L, f in (('I', .30), ('D', .12)): robot.puno_cerrado(L, f)
    c = JOINTS['cadera'][0]; c.location += Vector((0, 5.0, .318)); bpy.context.view_layer.update()

def luces(niebla):
    def spot(p, a, w, ang, col, r=.15, mez=.35):
        l = bpy.data.lights.new('foco', 'SPOT'); l.energy = w; l.spot_size = math.radians(ang); l.spot_blend = mez; l.color = col; l.shadow_soft_size = r; o = bpy.data.objects.new('foco', l); bpy.context.collection.objects.link(o); o.location = p; o.rotation_euler = (Vector(a)-Vector(p)).to_track_quat('-Z', 'Y').to_euler(); return o
    def area(p, a, w, sx, sy, col):
        l = bpy.data.lights.new('area', 'AREA'); l.shape = 'RECTANGLE'; l.size, l.size_y = sx, sy; l.energy = w; l.color = col; o = bpy.data.objects.new('area', l); bpy.context.collection.objects.link(o); o.location = p; o.rotation_euler = (Vector(a)-Vector(p)).to_track_quat('-Z', 'Y').to_euler(); return o
    SOL = (1, .60, .28)
    for i, y in enumerate(BAH): spot((-25, y+5.5, 21.5), (-14, y, 9.6), 330000, 24, SOL, .16, .15)     # sol por las celosias
    for y in (14.5, 7.5, .5, -6.5, -13.5, -20.5): area((0, y, 17.2), (0, y, 0), 1500, 3.2, 6, (.66, .82, 1))
    spot((.8, 1.6, 14.6), (0, 5.0, 1.4), 17000, 14, (1, .90, .76), .10, .5)                             # el haz que lo despierta
    area((0, -24.6, 5.0), (0, 0, 3), 260, 7, 7, (1, .48, .16)); spot((3.4, -1.2, 4.2), (6.4, 1.0, 1.5), 2600, 34, (1, .84, .64), .12); area((6.4-.26, 1.0-.14, 3.22), (6.4-.3, 1.0-.16, 1), 45, .3, .5, (1, .8, .55))
    area((-3.4, -.6, 4.6), (0, 5, 1.5), 210, 1.6, 1.6, (1, .80, .60)); area((0, 15.2, 9.5), (0, 17.6, 4.5), 1500, 18, 1.5, (1, .74, .50)); area((0, 13.0, 7.5), (0, 17.6, 4.5), 1100, 14, 1.5, (1, .80, .60))
    for i in range(6):
        for s in (-1, 1): l = bpy.data.lights.new('farol', 'POINT'); l.energy = 62; l.color = (1, .50, .17); l.shadow_soft_size = .16; o = bpy.data.objects.new('farol', l); bpy.context.collection.objects.link(o); o.location = (s*6.35, BAH[i]+3.0, 5.05)
    w = bpy.data.worlds.new('w'); bpy.context.scene.world = w; w.use_nodes = True; b = w.node_tree.nodes['Background']; b.inputs[0].default_value = (1, .55, .28, 1); b.inputs[1].default_value = .05
    if niebla:
        bpy.ops.mesh.primitive_cube_add(size=1, location=(0, -4, 7.6)); o = bpy.context.object; o.name = 'aire'; o.scale = (27.8, 43.6, 15.4); m = bpy.data.materials.new('aire'); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear(); out = nt.nodes.new('ShaderNodeOutputMaterial'); v = nt.nodes.new('ShaderNodeVolumeScatter'); v.inputs['Density'].default_value = niebla; v.inputs['Anisotropy'].default_value = .45; v.inputs['Color'].default_value = (1, .93, .86, 1); nt.links.new(v.outputs[0], out.inputs['Volume']); o.data.materials.append(m)

DESPERTAR = dict(cabeza=(20, 4, 14), cuello=(10, 0, 4), pecho=(4, 0, -4), hombroD=(-34, 8, -8), codoD=(-88, 0, 20), munecaD=(-8, 0, -30), hombroI=(-3, -8, 0), codoI=(-14, 0, 0), piernaI=(-3, -3, 5), rodillaI=(5, 0, 0), tobilloI=(-2, 0, 0), piernaD=(2, 3, -5), rodillaD=(2, 0, 0), tobilloD=(-4, 0, 0))
MIRAR = dict(cabeza=(-9, 0, 0), cuello=(-4, 0, 0), hombroD=(3, 9, 0), codoD=(-13, 0, 0), hombroI=(-3, -9, 0), codoI=(-17, 0, 0), piernaI=(-3, -3, 5), rodillaI=(5, 0, 0), tobilloI=(-2, 0, 0), piernaD=(2, 3, -5), rodillaD=(2, 0, 0), tobilloD=(-4, 0, 0))
VISTAS = dict(   # camara, mira, lente, postura
    nave=((.55, 12.6, 1.55), (0, -10, 3.9), 24, MIRAR), despertar=((-1.05, 1.0, 1.30), (.10, 5.2, 1.80), 38, DESPERTAR), alto=((-6.0, 11.0, 6.7), (1.6, -8, 1.8), 25, MIRAR),
    colgados=((-1.6, -.5, 1.25), (-3.9, -12, 3.75), 25, MIRAR), reliquia=((2.5, -1.35, 1.35), (6.25, .92, 1.50), 23, MIRAR), puerta=((0, -12.5, 1.5), (0, -26, 5.2), 26, MIRAR))
def render(path, v, muestras, esc):
    s = bpy.context.scene; s.render.engine = 'CYCLES'; c = s.cycles; c.samples = muestras; c.use_adaptive_sampling = True; c.adaptive_threshold = .02; c.use_denoising = True; c.denoiser = 'OPENIMAGEDENOISE'; c.max_bounces = 6; c.diffuse_bounces = 3; c.glossy_bounces = 4; c.transmission_bounces = 5; c.volume_bounces = 0; c.sample_clamp_indirect = 4; c.sample_clamp_direct = 0; c.caustics_reflective = c.caustics_refractive = False; c.blur_glossy = .5; s.render.use_persistent_data = True
    p, t, l, _ = VISTAS[v]; cam = bpy.data.cameras.new('c'); cam.lens = l; cam.sensor_width = 36; cam.clip_end = 200; o = bpy.data.objects.new('c', cam); bpy.context.collection.objects.link(o); o.location = p; o.rotation_euler = (Vector(t)-Vector(p)).to_track_quat('-Z', 'Y').to_euler(); s.camera = o
    if v in ('despertar', 'reliquia', 'colgados'): cam.dof.use_dof = True; cam.dof.aperture_fstop = 2.2; cam.dof.focus_distance = (Vector(t)-Vector(p)).length
    s.view_settings.view_transform = 'AgX'; s.view_settings.look = 'AgX - Medium High Contrast'; s.view_settings.exposure = EXPO
    s.render.resolution_x, s.render.resolution_y = int(1920*esc), int(816*esc); s.render.filepath = path; bpy.ops.render.render(write_still=True)
EXPO = float(os.environ.get('EXPO', 0))
if __name__ == '__main__':   # "armar" guarda la nave; despues cada foto solo la abre
    t0 = time.time(); sal, vs = sys.argv[1], sys.argv[2]; BL = sal+'/nave.blend'
    if vs == 'armar': montar(); bpy.data.orphans_purge(do_recursive=True); bpy.ops.wm.save_as_mainfile(filepath=BL); print('armado %.0fs' % (time.time()-t0), 'objetos', len(bpy.data.objects), 'triangulos', sum(sum(len(p.vertices)-2 for p in m.polygons)*m.users for m in bpy.data.meshes)); sys.exit()
    bpy.ops.wm.open_mainfile(filepath=BL); mu, esc = int(sys.argv[3]), float(sys.argv[4]); ni = float(sys.argv[5]) if len(sys.argv) > 5 else .006; vs = vs.split(',')
    protagonista(VISTAS[vs[0]][3]); luces(ni); print('listo %.0fs' % (time.time()-t0), flush=True)
    for v in vs: t = time.time(); render(f'{sal}/{v}.png', v, mu, esc); print(v, '%.0fs' % (time.time()-t), flush=True)
