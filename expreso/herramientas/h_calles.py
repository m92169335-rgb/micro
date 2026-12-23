# Hornea en Blender (Cycles) las calles y banquetas de cada ciudad, vistas desde arriba. Uso: h_calles.py <salida.png> <la|pa|to> <calle|acera> [muestras]
# Calle: lámina de 41×57 m con dos medios tramos (41×18), y dos cruces (18×18). Acera: losa de 6×6 m que se repite.
import bpy, math, random, sys
SAL, EST, QUE = sys.argv[1:4]; MU = int(sys.argv[4]) if len(sys.argv) > 4 else 12
bpy.ops.wm.read_factory_settings(use_empty=True); S = bpy.context.scene; rr = random.Random({'la': 3, 'pa': 5, 'to': 9}[EST])
def col(h): h = h.lstrip('#'); return tuple(((int(h[i:i+2], 16)/255+.055)/1.055)**2.4 for i in (0, 2, 4))+(1,)
class N:
    """Material por nodos, escrito corto."""
    def __init__(s, n): s.m = bpy.data.materials.new(n); s.m.use_nodes = True; s.t = s.m.node_tree; s.t.nodes.clear(); s.g = s.n('NewGeometry').outputs['Position']
    def n(s, tipo, **k):
        x = s.t.nodes.new('ShaderNode'+tipo)
        for a, b in k.items(): setattr(x, a, b)
        return x
    def u(s, a, b):
        if hasattr(a, 'outputs'): a = a.outputs[0]
        s.t.links.new(a, b) if hasattr(a, 'is_linked') or hasattr(a, 'links') else setattr(b, 'default_value', a)
    def ruido(s, esc, det=4, rug=.55, dist=0, v=None, est=None):
        x = s.n('TexNoise'); s.u(s.estira(est) if est else (v or s.g), x.inputs['Vector']); x.inputs['Scale'].default_value = esc; x.inputs['Detail'].default_value = det; x.inputs['Roughness'].default_value = rug; x.inputs['Distortion'].default_value = dist; return x.outputs[0]
    def estira(s, e): x = s.n('Mapping'); s.u(s.g, x.inputs['Vector']); x.inputs['Scale'].default_value = e; return x.outputs[0]
    def rampa(s, f, a, b, x=0, y=1): r = s.n('MapRange', clamp=True); s.u(f, r.inputs[0]); [s.u(q, r.inputs[i+1]) for i, q in enumerate((a, b, x, y))]; return r.outputs[0]
    def mat(s, op, a, b=0): x = s.n('Math', operation=op); s.u(a, x.inputs[0]); s.u(b, x.inputs[1]); return x.outputs[0]
    def mez(s, f, a, b, modo='MIX'):
        x = s.n('MixRGB', blend_type=modo); s.u(f, x.inputs[0]); s.u(a, x.inputs[1]); s.u(b, x.inputs[2]); return x.outputs[0]
    def eje(s, i): x = s.n('SeparateXYZ'); s.u(s.g, x.inputs[0]); return x.outputs[i]
    def grieta(s, esc, an, masc=.5, dist=.35):
        d = s.n('VectorMath', operation='ADD'); no = s.n('TexNoise'); s.u(s.g, no.inputs['Vector']); no.inputs['Scale'].default_value = 1.6; no.inputs['Detail'].default_value = 6; e = s.n('VectorMath', operation='SCALE'); s.u(no.outputs[1], e.inputs[0]); e.inputs['Scale'].default_value = dist*2; s.u(s.g, d.inputs[0]); s.u(e.outputs[0], d.inputs[1])
        v = s.n('TexVoronoi', feature='DISTANCE_TO_EDGE'); s.u(d.outputs[0], v.inputs['Vector']); v.inputs['Scale'].default_value = esc; return s.mat('MULTIPLY', s.rampa(v.outputs[0], an*esc, 0), s.rampa(s.ruido(.16, 2), masc, masc+.12))
    def fin(s, c, h=None, fuerza=.4, alfa=None, rug=.9):
        b = s.n('BsdfDiffuse'); s.u(c, b.inputs['Color'])
        if h is not None: q = s.n('Bump'); q.inputs['Strength'].default_value = fuerza; q.inputs['Distance'].default_value = .02; s.u(h, q.inputs['Height']); s.u(q.outputs[0], b.inputs['Normal'])
        o = s.n('OutputMaterial'); r = b.outputs[0]
        if alfa is not None: t = s.n('BsdfTransparent'); x = s.n('MixShader'); s.u(alfa, x.inputs[0]); s.u(t.outputs[0], x.inputs[1]); s.u(r, x.inputs[2]); r = x.outputs[0]
        s.t.links.new(r, o.inputs['Surface']); return s.m
def malla(vs, fs, m, z=0, n='o'):
    me = bpy.data.meshes.new(n); me.from_pydata([(*v, z) if len(v) == 2 else v for v in vs], [], fs); me.materials.append(m); o = bpy.data.objects.new(n, me); S.collection.objects.link(o); return o
def rect(x0, y0, x1, y1, m, z=0): return malla([(x0, y0), (x1, y0), (x1, y1), (x0, y1)], [(0, 1, 2, 3)], m, z)
def bloque(x, y, a, b, h, m, z=0, bis=.012, rot=0):
    bpy.ops.mesh.primitive_cube_add(size=1, location=(x, y, z+h/2), rotation=(0, 0, rot)); o = bpy.context.object; o.scale = (a, b, h); bpy.ops.object.transform_apply(location=False, rotation=False, scale=True); o.data.materials.append(m)
    if bis: q = o.modifiers.new('b', 'BEVEL'); q.width = bis; q.segments = 2
    return o
def disco(x, y, r, h, m, z=0, n=40): bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=h, location=(x, y, z+h/2), vertices=n); o = bpy.context.object; o.data.materials.append(m); q = o.modifiers.new('b', 'BEVEL'); q.width = .01; q.segments = 2; return o
def mancha(x, y, a, b, n=9, irr=.18):  # contorno irregular
    q = []
    for i in range(n*4):
        t = i/(n*4)*2*math.pi; k = max(abs(math.cos(t)), abs(math.sin(t))); q.append((x+a*math.cos(t)/k*(1+rr.uniform(-irr, irr)*.25), y+b*math.sin(t)/k*(1+rr.uniform(-irr, irr)*.25)))
    return q
# ---------- asfalto ----------
BASE = {'la': ('#66645f', '#514f4c'), 'pa': ('#55565a', '#434449'), 'to': ('#47494f', '#383a40')}[EST]
def asfalto(claro, oscuro, gr=.5, centros=()):
    a = N('asf'); g = a.ruido(.35, 5); f = a.ruido(46, 2, .7); c = a.mez(a.rampa(g, .36, .66), col(claro), col(oscuro)); c = a.mez(.55, c, a.mez(a.rampa(f, .34, .66), (.35, .35, .35, 1), (1, 1, 1, 1)), 'MULTIPLY')
    pi = a.n('TexVoronoi'); a.u(a.g, pi.inputs['Vector']); pi.inputs['Scale'].default_value = 34; c = a.mez(a.mat('MULTIPLY', a.rampa(pi.outputs['Distance'], .3, .12), .32), c, col('#a39d92'))
    y = a.eje(1); x = a.eje(0)
    for cy, fz in centros:   # huella de llantas y aceite de cada carril
        d = a.mat('ABSOLUTE', a.mat('SUBTRACT', y, cy)); h = a.mat('ABSOLUTE', a.mat('SUBTRACT', d, .82)); c = a.mez(a.mat('MULTIPLY', a.rampa(h, .5, .05), a.rampa(a.ruido(.5, 4, est=(.25, 1, 1)), .3, .7, .12*fz, .42*fz)), c, col('#2c2c2e')); c = a.mez(a.mat('MULTIPLY', a.rampa(d, .42, 0), a.rampa(a.ruido(1.1, 5, est=(.35, 1.4, 1)), .46, .68, 0, .62*fz)), c, col('#211f1e'))
    c = a.mez(a.rampa(a.ruido(.8, 6, .7, 1.2), .62, .8, 0, .5), c, col('#2d2b29')); k = a.mat('MAXIMUM', a.grieta(.42, .012, gr), a.grieta(2.3, .016, gr+.12, .16)); c = a.mez(a.mat('MULTIPLY', k, .85), c, col('#17171a'))
    return a.fin(c, a.mat('SUBTRACT', a.mat('MULTIPLY', f, .35), a.mat('MULTIPLY', k, .8)), .5)
def pintura(h, gasto=.52, esc=5):
    a = N('pin'); w = a.mat('ADD', a.mat('MULTIPLY', a.ruido(esc, 8, .74), .62), a.mat('MULTIPLY', a.ruido(38, 3, .7), .38)); al = a.rampa(w, gasto-.13+.17, gasto-.13, 0, .93); al = a.mat('MULTIPLY', al, a.rampa(a.grieta(2.6, .02, .3, .2), 0, 1, 1, .1)); c = a.mez(a.rampa(a.ruido(1.3, 5), .35, .7, 0, .45), col(h), col('#77736a')); return a.fin(c, alfa=al)
def fierro(h='#3a3734'):
    a = N('fie'); return a.fin(a.mez(a.rampa(a.ruido(5, 6), .4, .7), col(h), col('#5a4433')))
def concreto(h, o='#77736b', esc=1.0, gr=.62):
    a = N('con'); oi = a.n('ObjectInfo'); c = a.mez(a.rampa(a.ruido(.9*esc, 6, .65), .35, .72), col(h), col(o)); c = a.mez(1, c, a.mez(oi.outputs['Random'], (.8, .8, .8, 1), (1.1, 1.08, 1.05, 1)), 'MULTIPLY'); f = a.ruido(60, 3, .7); c = a.mez(.3, c, a.mez(a.rampa(f, .35, .65), (.55, .55, .55, 1), (1.15, 1.15, 1.15, 1)), 'MULTIPLY'); k = a.grieta(.5, .008, gr); c = a.mez(a.mat('MULTIPLY', k, .8), c, col('#3a3630')); c = a.mez(a.rampa(a.ruido(2.2, 7, .7, .8), .6, .78, 0, .5), c, col('#5d584f')); return a.fin(c, a.mat('SUBTRACT', f, k), .25)
def cesped(): a = N('c'); return a.fin(col('#444'))
def coladera(x, y, r=.36):
    g = fierro(); disco(x, y, r+.13, .012, asfalto('#3f3f42', '#333336', .9)); disco(x, y, r+.05, .02, fierro('#2c2a28')); disco(x, y, r, .026, g)
    for i in range(-4, 5):
        for j in range(-4, 5):
            if math.hypot(i, j)*.078 < r-.05: bloque(x+i*.078, y+j*.078, .05, .05, .008, g, .026, .004, .785)
def rejilla(x, y):
    g = fierro('#33312e'); rect(x-.5, y-.2, x+.5, y+.2, N('n').fin(col('#0b0b0b')), .005)
    for i in range(15): bloque(x-.47+i*.067, y, .028, .4, .02, g, .005, .004)
    for s in (-1, 1): bloque(x, y+s*.2, 1.04, .04, .022, g, .005, .004)
def parche(x, y, a, b, sello=True, t=.3):
    q = mancha(x, y, a, b, 9, .05); m = asfalto(*((BASE[1], '#2e2f32') if t < .6 else ('#6b6863', '#5b5853')), .8); malla(q, [tuple(range(len(q)))], m, .004)
    if sello:
        n = len(q); an = .035; d = [(p[0]+(p[0]-x)/a*an, p[1]+(p[1]-y)/b*an) for p in q]; malla(q+d, [(i, (i+1) % n, n+(i+1) % n, n+i) for i in range(n)], BREA, .006)
def serpiente(x, y, L, eje=0, an=.04):  # grieta sellada con chapopote
    p, q = [], []; w = 0
    for i in range(int(L/.18)):
        w = w*.9+rr.uniform(-.05, .05); u, v = (x+i*.18, y+w*2) if eje == 0 else (x+w*2, y+i*.18); e = an*(1+rr.uniform(-.35, .5))
        p.append((u, v-e) if eje == 0 else (u-e, v)); q.append((u, v+e) if eje == 0 else (u+e, v))
    n = len(p); malla(p+q, [(i, i+1, n+i+1, n+i) for i in range(n-1)], BREA, .007)
def calle():
    global BREA; a = N('brea'); BREA = a.fin(a.mez(a.rampa(a.ruido(3, 5), .4, .7), col('#1b1b1d'), col('#343436'))); X0, Y0 = -20.5, -28.5; bl = {'la': '#d9d6cc', 'pa': '#dcdad2', 'to': '#d4d6d8'}[EST]; BL, AM, ZE = pintura(bl, .6), pintura('#d9a02c', .62), pintura(bl, .63, 3.4)
    cu = {'la': ('#a19b8f', '#837d72'), 'pa': ('#85817a', '#6b6862'), 'to': ('#7b7c7f', '#63656a')}[EST]
    for v in (0, 1):
        y0 = Y0+9+v*19; carr = [(y0-5.4, .5), (y0-2.0, 1), (y0+2.0, 1), (y0+5.4, .5)] if EST == 'la' else [(y0-2.7, 1), (y0+2.7, 1)]
        rect(X0-.5, y0-9.5, -X0+.5, y0+9.5, asfalto(*BASE, .47 if EST == 'la' else .56, carr), 0)
        # cuneta de concreto con juntas
        for s in (-1, 1):
            t = X0
            while t < -X0: bloque(t+1.5, y0+s*8.76, 2.985, .47, .01, concreto(*cu) if t == X0 else bpy.data.materials['cun%d' % v], 0, .006); bpy.context.object.data.materials[0].name = 'cun%d' % v; t += 3
        for x in (X0+12+v*9, -X0-5-v*4): rejilla(x, y0+(8.72 if v else -8.72))
        for q in range(4 if v else 3): coladera(X0+9+q*9+rr.uniform(0, 5), y0+rr.choice((-3.8, -.9, 1.2, 4.2))+rr.uniform(-.3, .3), rr.choice((.33, .36)))
        for q in range(4): parche(X0+9+q*8+rr.uniform(-1, 3), y0+rr.uniform(-6.6, 6.6), rr.uniform(.8, 3.2), rr.uniform(.4, 1.1), t=.8 if q == 1 else .2)
        parche(X0+20+v*7, y0, .45, 8.4)  # zanja que cruza la calle
        for _ in range(5): serpiente(rr.uniform(X0+5, 6), y0+rr.uniform(-7, 7), rr.uniform(5, 14))
        for _ in range(3): serpiente(rr.uniform(X0+8, 19), y0+rr.uniform(-7, -1), rr.uniform(3, 7), 1)
        # pintura: paso de cebra, alto, centro, carriles y cajones
        if EST == 'la':
            for s in (-1, 1): rect(X0+(.5 if s < 0 else 3.5), y0-8.3, X0+(.5 if s < 0 else 3.5)+.32, y0+8.3, ZE, .009)
            for i in range(9): rect(X0+.95, y0-7.9+i*1.9, X0+3.35, y0-7.4+i*1.9, ZE, .009)
        else:
            for i in range(13 if EST == 'to' else 11): p = 16.4/(13 if EST == 'to' else 11); rect(X0+.6, y0-8.2+i*p+.05, X0+3.7, y0-8.2+i*p+p*.5+.05, ZE, .009)
        rect(X0+4.75, y0-8.2 if EST != 'to' else y0, X0+5.2, y0-.25 if EST != 'to' else y0+8.2, BL, .009) if EST != 'pa' else rect(X0+4.7, y0-8.2, X0+5.0, y0-.1, BL, .009)
        if EST == 'la': [rect(X0+5.2, y0+s*.14-.055, -X0+.1, y0+s*.14+.055, AM, .009) for s in (-1, 1)]
        t = X0+(9 if EST == 'pa' else 7)
        while t < -X0:
            if EST == 'la': [rect(t, y0+s*3.75-.06, min(-X0, t+2.4), y0+s*3.75+.06, BL, .009) for s in (-1, 1)]
            else: rect(t, y0-.07, min(-X0, t+3), y0+.07, BL, .009)
            t += 6.83 if EST == 'la' else 6.4
        for s in (-1, 1):   # cajones de estacionamiento
            t = X0+8.5
            while t < -X0:
                if EST == 'la': rect(t-.05, min(y0+s*6.5, y0+s*8.3), t+.05, max(y0+s*6.5, y0+s*8.3), BL, .009); rect(t-.45, y0+s*6.5-.05, t+.45, y0+s*6.5+.05, BL, .009)
                elif EST == 'pa': rect(t, y0+s*6.75-.05, t+1.1, y0+s*6.75+.05, BL, .009)
                else: rect(t-.05, y0+s*8.3-.05, t+4, y0+s*8.3+.05, BL, .009)
                t += 6.5 if EST == 'la' else 2.4 if EST == 'pa' else 6
        if EST == 'la' and v == 0:   # flecha
            f = [(9, -.07), (11.2, -.07), (11.2, -.36), (12.6, 0), (11.2, .36), (11.2, .07), (9, .07)]; malla([(X0+21.5-p, y0-2-q) for p, q in f], [tuple(range(7))], BL, .009)
    for v in (0, 1):  # cruces
        x, y = X0+9+v*20, Y0+38+9; rect(x-(9.5 if v == 0 else 10.5), y-9.5, x+(9.5 if v == 0 else 14), y+10, asfalto(*BASE, .45, [(y, .7)]), 0); coladera(x+1.3-v*3, y+2.1, .38); coladera(x-3+v, y-3.4, .33); coladera(x+5, y+4.6-v*2, .3)
        parche(x-3+v*5, y+4, 2.2, 1.1); parche(x+4-v*8, y-4, 1.2, 2.4); [serpiente(x-8.6, y+rr.uniform(-7, 7), 16.5) for _ in range(3)]; [serpiente(x+rr.uniform(-7, 7), y-8.6, 16.5, 1) for _ in range(3)]
        if EST == 'to' and not v:
            for i in range(7): t = -5+i*1.55; malla([(x+t, y-t-.32), (x+t+.32, y-t), (x+t+.3-.62, y-t+1.0-.4), (x+t-.62, y-t+.3)], [(0, 1, 2, 3)], BL, .009)
    return 41, 57, 2048
def acera():
    L = 6.0
    if EST == 'la':
        rect(-4, -4, 4, 4, N('j').fin(col('#5b564e')), 0); ms = [concreto('#b8b1a4', '#9a9387', 1, .56), concreto('#c1bbad', '#a39c8f', 1.3, .7), concreto('#aaa396', '#8c857a', .8, .6)]
        for i in range(-1, 5):
            for j in range(-1, 5): bloque(-3+.75+i*1.5, -3+.75+j*1.5, 1.478, 1.478, .04, ms[((i % 4)*7+(j % 4)*5) % 3], 0, .018)
    elif EST == 'pa':
        rect(-4, -4, 4, 4, N('j').fin(col('#4c4944')), 0); ms = [concreto(a, b, 1.6, .7) for a, b in (('#94908a', '#7d7974'), ('#a09b92', '#868179'), ('#86837f', '#716e6a'), ('#9a958f', '#827d76'))]
        for j in range(-1, 11):
            for i in range(-1, 8): bloque(-3+.5+i*1.0+(.5 if j % 2 else 0), -3+.3+j*.6, .986, .586, .04, ms[((i % 6)*5+(j % 10)*3) % 4], 0, .012)
    else:
        rect(-4, -4, 4, 4, N('j').fin(col('#3c3d42')), 0); ms = [concreto(a, b, 2, .8) for a, b in (('#7d7f86', '#696b72'), ('#8a8b90', '#74757b'), ('#72747c', '#5f6168'), ('#83797a', '#6e6566'))]
        for j in range(-2, 32):
            for i in range(-2, 17): bloque(-3+.2+i*.4+(.2 if j % 2 else 0), -3+.1+j*.2, .392, .192, .04, ms[((i % 15)*7+(j % 30)*11) % 4], 0, .008)
    g = N('chicle').fin(col('#4a4742'))
    for _ in range(26 if EST != 'to' else 8): disco(rr.uniform(-2.9, 2.9), rr.uniform(-2.9, 2.9), rr.uniform(.014, .03), .003, g, .04, 9)
    return L, L, 1024
def ladrillo():  # muro de ladrillo de 2 × 2 m
    rect(-2, -2, 2, 2, N('j').fin(col('#8d877c')), 0); ms = [concreto(a, b, 3, .9) for a, b in (('#9a9a9a', '#808080'), ('#b0aeac', '#969492'), ('#868482', '#6e6c6a'), ('#a29e9a', '#8a8682'), ('#747270', '#5c5a58'))]
    for j in range(-1, 27):
        for i in range(-2, 10): bloque(-1+.125+i*.25+(.125 if j % 2 else 0)+rr.uniform(-.002, .002), -1+.0385+j*.0769, .238, .0665, .012, ms[((i % 8)*7+(j % 26)*11+(i % 8)*(j % 26)) % 5], 0, .004)
    return 2, 2, 512
def estuco():
    a = N('e'); f = a.ruido(28, 6, .7); g = a.ruido(1.2, 6, .65); c = a.mez(a.rampa(g, .3, .7), col('#b4b4b4'), col('#a4a3a1')); c = a.mez(a.mat('MULTIPLY', a.grieta(.9, .006, .56, .3), .5), c, col('#6f6d6a')); rect(-4, -4, 4, 4, a.fin(c, f, .9), 0); return 3, 3, 512
W, H, px = globals()[QUE](); c = bpy.data.cameras.new('c'); c.type = 'ORTHO'; c.ortho_scale = max(W, H); o = bpy.data.objects.new('c', c); S.collection.objects.link(o); o.location = (0, 0, 20); S.camera = o
w = bpy.data.worlds.new('w'); w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (1, 1, 1, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .8; S.world = w
l = bpy.data.lights.new('s', 'SUN'); l.energy = .75; l.angle = .2; lo = bpy.data.objects.new('s', l); lo.rotation_euler = (.7, .35, 0); S.collection.objects.link(lo)
S.render.engine = 'CYCLES'; S.cycles.samples = MU; S.cycles.use_denoising = False; S.cycles.max_bounces = 3; S.cycles.transparent_max_bounces = 12; S.view_settings.view_transform = 'Standard'; S.render.resolution_x = px; S.render.resolution_y = round(px*H/W); S.render.filepath = SAL; S.render.image_settings.file_format = 'PNG'; bpy.ops.render.render(write_still=True)
