"""Piezas fisicas de la interfaz: porcelana reparada con oro, vidrio con agua, laton. Cada una sale en PNG con fondo transparente.
uso: python3 piezas.py carpeta [pieza...]"""
import bpy, sys, math, random, os
from mathutils import Vector
SAL = sys.argv[1]; SOLO = sys.argv[2:]; AQ = os.path.dirname(os.path.abspath(__file__))
def limpia():
    bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene; s.render.engine = 'CYCLES'; s.view_settings.exposure = .55; s.cycles.samples = 20; s.cycles.use_denoising = True; s.render.film_transparent = True; s.view_settings.view_transform = 'AgX'; s.view_settings.look = 'AgX - Medium High Contrast'; s.cycles.max_bounces = 8
    w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True; N = w.node_tree; e = N.nodes.new('ShaderNodeTexEnvironment'); e.image = bpy.data.images.load(AQ + '/../../juego/modelos/entorno.hdr'); b = N.nodes['Background']; N.links.new(e.outputs[0], b.inputs[0]); b.inputs[1].default_value = .55
    for p, t, en, c in [((-3, 3.4, 4.5), 3, 260, (1, .93, .84)), ((4, -2, 5), 4, 90, (.72, .84, 1))]:
        l = bpy.data.lights.new('l', 'AREA'); l.energy = en; l.size = t; l.color = c; o = bpy.data.objects.new('l', l); s.collection.objects.link(o); o.location = p; o.rotation_euler = (-Vector(p)).to_track_quat('-Z', 'Y').to_euler()
def mat(n, **k):
    m = bpy.data.materials.new(n); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']
    for a, v in k.items(): b.inputs[a.replace('_', ' ')].default_value = v
    return m, m.node_tree, b
def mats():
    M = {}; m, N, b = mat('porc', Base_Color=(.86, .83, .77, 1), Roughness=.2, Coat_Weight=.6, Coat_Roughness=.05); M['porc'] = m
    n = N.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = 2.2; n.inputs['Detail'].default_value = 6; r = N.nodes.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].color = (.74, .69, .60, 1); r.color_ramp.elements[1].color = (.90, .88, .83, 1); r.color_ramp.elements[0].position = .34; r.color_ramp.elements[1].position = .55; N.links.new(n.outputs[0], r.inputs[0]); N.links.new(r.outputs[0], b.inputs['Base Color'])
    v = N.nodes.new('ShaderNodeTexVoronoi'); v.feature = 'DISTANCE_TO_EDGE'; v.inputs['Scale'].default_value = 9; q = N.nodes.new('ShaderNodeValToRGB'); q.color_ramp.elements[1].position = .012; bu = N.nodes.new('ShaderNodeBump'); bu.inputs['Strength'].default_value = .10; bu.inputs['Distance'].default_value = .01; N.links.new(v.outputs[0], q.inputs[0]); N.links.new(q.outputs[0], bu.inputs['Height']); N.links.new(bu.outputs[0], b.inputs['Normal'])
    M['oro'] = mat('oro', Base_Color=(1, .60, .17, 1), Metallic=1, Roughness=.24)[0]; M['naranja'] = mat('naranja', Base_Color=(.80, .22, .02, 1), Roughness=.3, Coat_Weight=.5)[0]
    M['oscuro'] = mat('oscuro', Base_Color=(.025, .024, .026, 1), Roughness=.35, Metallic=.6)[0]; M['vidrio'] = mat('vidrio', Base_Color=(1, 1, 1, 1), Roughness=.02, Transmission_Weight=1, IOR=1.3)[0]
    m, N, b = mat('agua', Roughness=.05, Coat_Weight=1, Emission_Strength=.55); M['agua'] = m; v = N.nodes.new('ShaderNodeTexVoronoi'); v.feature = 'SMOOTH_F1'; v.inputs['Scale'].default_value = 5; q = N.nodes.new('ShaderNodeValToRGB'); q.color_ramp.elements[0].color = (.003, .085, .14, 1); q.color_ramp.elements[1].color = (.05, .50, .60, 1); q.color_ramp.elements[0].position = .12; q.color_ramp.elements[1].position = .85; N.links.new(v.outputs[0], q.inputs[0]); N.links.new(q.outputs[0], b.inputs['Base Color']); N.links.new(q.outputs[0], b.inputs['Emission Color']); bu = N.nodes.new('ShaderNodeBump'); bu.inputs['Strength'].default_value = .35; bu.inputs['Distance'].default_value = .05; N.links.new(v.outputs[0], bu.inputs['Height']); N.links.new(bu.outputs[0], b.inputs['Normal'])
    M['tinta'] = mat('tinta', Base_Color=(.03, .09, .24, 1), Roughness=.25, Coat_Weight=.6)[0]
    return M
def malla(n, V, F, m, bisel=0, seg=5):
    me = bpy.data.meshes.new(n); me.from_pydata(V, [], F); me.materials.append(m); o = bpy.data.objects.new(n, me); bpy.context.scene.collection.objects.link(o); me.validate()
    if bisel:
        b = o.modifiers.new('b', 'BEVEL'); b.width = bisel; b.segments = seg; b.limit_method = 'ANGLE'; b.angle_limit = math.radians(50)
    for p in me.polygons: p.use_smooth = True
    return o
def contorno(w, h, r, n=14): return [(sx * (w / 2 - r) + r * math.cos(a), sy * (h / 2 - r) + r * math.sin(a)) for sx, sy, a0 in [(1, 1, 0), (-1, 1, 90), (-1, -1, 180), (1, -1, 270)] for a in [math.radians(a0 + 90 * i / n) for i in range(n + 1)]]
def prisma(C, z0, z1, m, bisel=.03, n='p'): k = len(C); return malla(n, [(x, y, z0) for x, y in C] + [(x, y, z1) for x, y in C], [list(range(k))[::-1], list(range(k, 2 * k))] + [[i, (i + 1) % k, k + (i + 1) % k, k + i] for i in range(k)], m, bisel)
def aro(R, r, z, m, a=0, b=360, n=96): cerr = b - a >= 360; return tubo([(R * math.cos(math.radians(a + (b - a) * i / n)), R * math.sin(math.radians(a + (b - a) * i / n)), z) for i in range(n + (0 if cerr else 1))], r, m, cerr)
def tubo(P, r, m, cerr=False, radios=None):
    c = bpy.data.curves.new('t', 'CURVE'); c.dimensions = '3D'; c.bevel_depth = r; c.bevel_resolution = 4; s = c.splines.new('POLY'); s.points.add(len(P) - 1); s.use_cyclic_u = cerr
    for i, p in enumerate(P): s.points[i].co = (*p, 1); s.points[i].radius = radios[i] if radios else 1
    c.materials.append(m); o = bpy.data.objects.new('t', c); bpy.context.scene.collection.objects.link(o); return o
def disco(R, z0, z1, m, bisel=.03, n=96): return prisma([(R * math.cos(2 * math.pi * i / n), R * math.sin(2 * math.pi * i / n)) for i in range(n)], z0, z1, m, bisel)
def grieta(x, y, a, L, z, m, rnd, r=.010, dentro=lambda x, y: True, prof=0):
    P = [(x, y, z)]; d = a
    while L > 0:
        p = rnd.uniform(.025, .07); d += rnd.uniform(-.6, .6); d += (a - d) * .25; x += math.cos(d) * p; y += math.sin(d) * p; L -= p
        if not dentro(x, y): break
        P.append((x, y, z))
        if prof < 2 and rnd.random() < .11: grieta(x, y, d + rnd.choice([-1, 1]) * rnd.uniform(.6, 1.1), L * rnd.uniform(.3, .6), z, m, rnd, r * .72, dentro, prof + 1)
    if len(P) > 1: tubo(P, r, m, radios=[1.15 - .8 * i / (len(P) - 1) for i in range(len(P))])
def saca(n, w, h, ppu, inclina=0):
    s = bpy.context.scene; c = bpy.data.cameras.new('c'); c.type = 'ORTHO'; c.ortho_scale = max(w, h); o = bpy.data.objects.new('c', c); s.collection.objects.link(o); o.location = (0, -6 * math.sin(inclina), 6 * math.cos(inclina)); o.rotation_euler = (inclina, 0, 0); s.camera = o; s.render.resolution_x = int(w * ppu); s.render.resolution_y = int(h * ppu); s.render.filepath = f'{SAL}/{n}.png'; bpy.ops.render.render(write_still=True); print('PIEZA', n)
def placa(n, w, h, semilla, oro=False, grietas=2, ppu=300):
    limpia(); M = mats(); R = random.Random(semilla); r = min(.16, h * .3); prisma(contorno(w + .035, h + .035, r + .015), -.03, .03, M['oro' if oro else 'oscuro'], .02); prisma(contorno(w, h, r), 0, .085, M['porc'], .035)
    d = lambda x, y: abs(x) < w / 2 - .05 and abs(y) < h / 2 - .05
    for i in range(grietas): lado = R.choice([-1, 1]) if i else 1; x = lado * (w / 2 - .06); y = R.uniform(-.3, .3) * h; grieta(x, y, math.pi if lado > 0 else 0, R.uniform(.35, .6) * min(w, 2.4), .086, M['oro'], R, .009, d)
    if oro: prisma(contorno(.05, h * .46, .024), .08, .10, M['naranja'], .006).location.x = -w / 2 + .11
    saca(n, w + .16, h + .16, ppu)
def tanque(lleno=True, n_='tanque'):
    limpia(); M = mats(); R = random.Random(4); prisma(contorno(.62, 2.3, .30), -.06, .02, M['oscuro'], .03)
    for s in (1, -1): prisma([(x, y + s * .98) for x, y in contorno(.66, .36, .16)], 0, .24, M['porc'], .05); tubo([(-.30, s * .79, .13), (.30, s * .79, .13)], .022, M['oro'])
    grieta(.2, 1.05, math.pi, .5, .245, M['oro'], R, .009, lambda x, y: abs(x) < .28)
    if lleno: n = 24; ola = lambda x: .22 + .05 * math.sin(x * 9 + .6); C = [(-.215, -.78), (.215, -.78)] + [(.215 - .43 * i / n, ola(.215 - .43 * i / n)) for i in range(n + 1)]; prisma(C, .03, .15, M['agua'], .02); [malla('b', *esfera(R.uniform(-.15, .15), R.uniform(-.7, .1), .16, R.uniform(.010, .026)), M['vidrio']) for _ in range(9)]
    prisma(contorno(.50, 1.62, .10), .02, .20, M['vidrio'], .05)
    for x in (-.29, .29): tubo([(x, -.8, .1), (x, .8, .1)], .020, M['oro'])
    for i in range(5): tubo([(.20, -.55 + i * .28, .205), (.13, -.55 + i * .28, .205)], .006, M['porc'])
    saca(n_, .82, 2.5, 300)
def esfera(cx, cy, cz, r, a=12, b=8):
    V = [(cx + r * math.sin(math.pi * j / b) * math.cos(2 * math.pi * i / a), cy + r * math.sin(math.pi * j / b) * math.sin(2 * math.pi * i / a), cz + r * math.cos(math.pi * j / b)) for j in range(b + 1) for i in range(a)]; return V, [[j * a + i, j * a + (i + 1) % a, (j + 1) * a + (i + 1) % a, (j + 1) * a + i] for j in range(b) for i in range(a)]
MUNDOS = [(-1.15, .75), (-.62, 1.05), (-.10, .62), (-.55, .10), (.10, -.05), (.62, .30), (1.12, .72), (.95, -.35), (.25, -.75), (-.55, -.85), (-1.20, -.25)]
def mapa(oro=True, sal='mapa'):
    limpia(); M = mats(); R = random.Random(11); disco(1.94, -.08, .02, M['oscuro'], .04); disco(1.86, 0, .10, M['porc'], .05); aro(1.90, .03, .07, M['oro']); aro(1.66, .007, .101, M['tinta'])
    for i in range(72): a = 2 * math.pi * i / 72; k = 1.55 if i % 6 == 0 else 1.61; tubo([(k * math.cos(a), k * math.sin(a), .101), (1.655 * math.cos(a), 1.655 * math.sin(a), .101)], .0055, M['tinta'])
    for a, b in zip(MUNDOS, MUNDOS[1:]) if oro else []:
        P = []; n = 14; q = R.uniform(-.13, .13); dx, dy = b[0] - a[0], b[1] - a[1]
        for i in range(n + 1): t = i / n; f = math.sin(math.pi * t) * q + (R.uniform(-.016, .016) if 0 < i < n else 0); P.append((a[0] + dx * t - dy * f, a[1] + dy * t + dx * f, .102))
        tubo(P, .016, M['oro'])
    for i, (x, y) in enumerate(MUNDOS):
        o = disco(.185, .09, .135 if oro else .105, M['oro' if oro else 'porc'], .02, 40); o.location = (x, y, 0); o = aro(.195, .016 if oro else .008, .115, M['oro' if oro else 'tinta']); o.location = (x, y, 0)
    d = lambda x, y: math.hypot(x, y) < 1.8
    for a in (.5, 2.6, 4.4): grieta(1.8 * math.cos(a), 1.8 * math.sin(a), a + math.pi, .6, .102, M['oro'], R, .008, d)
    saca(sal, 4, 4, 270)
def palanca():
    limpia(); M = mats(); R = random.Random(3); prisma_r = 1.0; V = []; F = []; pr = [(1.0, 0), (1.0, .10), (.95, .16), (.86, .16), (.80, .10), (.74, .02), (.5, -.03), (0.001, -.04)]; n = 96
    for r, z in pr: V += [(r * math.cos(2 * math.pi * i / n), r * math.sin(2 * math.pi * i / n), z) for i in range(n)]
    for j in range(len(pr) - 1): F += [[j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i] for i in range(n)]
    malla('cuenco', V, F, M['porc']); disco(.77, .0, .062, M['agua'], .004); aro(1.0, .022, .10, M['oro'])
    for r, g in ((.34, .010), (.50, .007), (.66, .004)): aro(r, g, .064, M['agua'])
    a = .9; grieta(.95 * math.cos(a), .95 * math.sin(a), a + 1.9, .5, .163, M['oro'], R, .009, lambda x, y: .85 < math.hypot(x, y) < .97); saca('cuenco', 2.12, 2.12, 260); limpia(); M = mats(); disco(.30, 0, .24, M['porc'], .09); aro(.20, .010, .243, M['oro']); saca('perilla', .64, .64, 420)
def boton(n, borde, s):
    limpia(); M = mats(); R = random.Random(s); disco(.54, -.05, .02, M['oscuro'], .02); disco(.49, 0, .17, M['porc'], .10); aro(.515, .020, .03, M[borde]); a = s * 1.7; grieta(.40 * math.cos(a), .40 * math.sin(a), a + math.pi + .5, .34, .171, M['oro'], R, .007, lambda x, y: math.hypot(x, y) < .39); saca(n, 1.14, 1.14, 260)
T = dict(placa_chica=lambda: placa('placa_chica', 1.9, .42, 5, grietas=1), placa_ancha=lambda: placa('placa_ancha', 4.4, .78, 9, grietas=2), placa_a=lambda: placa('placa_a', 2.5, .5, 21, True, 2), placa_b=lambda: placa('placa_b', 2.5, .5, 33, False, 1), placa_alta=lambda: placa('placa_alta', 2.5, 3.5, 41, False, 4, 260), tanque=tanque, tanque_vacio=lambda: tanque(False, 'tanque_vacio'), mapa_oro=lambda: mapa(True, 'mapa_oro'), mapa_vacio=lambda: mapa(False, 'mapa_vacio'), palanca=palanca, boton1=lambda: boton('boton1', 'oro', 1), boton2=lambda: boton('boton2', 'naranja', 2), boton3=lambda: boton('boton3', 'oro', 3))
for k, f in T.items():
    if not SOLO or k in SOLO: f()
