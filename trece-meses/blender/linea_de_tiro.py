"""LA LÍNEA DE TIRO, etapa 1: bloqueo (formas, proporciones y cámara). Medidas en metros.
Uso: python linea_de_tiro.py <carpeta_salida> [render: camara|cerca|silueta]"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from build_models import *
from build_models import reset, finish, obj, box, cyl, ball, tube, loft, R, noise, join_copy, bake_ao, export
SAL, VISTA = sys.argv[1], sys.argv[2]
reset(); S = bpy.context.scene; S.unit_settings.system = 'METRIC'
def col(name):
    c = bpy.data.collections.new(name); S.collection.children.link(c); return c
C = {n: col(n) for n in ('01_Terreno','02_Radio_estrella','03_Refugio','04_Historia','05_Campo_de_tiro','06_Fondo','07_Luz_y_camara')}
def to(c, *obs):
    for o in obs:
        for k in list(o.users_collection): k.objects.unlink(o)
        C[c].objects.link(o)
def pose(o, loc, rot=(0,0,0)): o.location = loc; o.rotation_euler = rot; return o
def group(name, parts, loc, rz=0, rx=0, ry=0): return pose(join(name, parts, (0,0,0)), loc, (rx, ry, rz))
def gz(x, y):
    h = .035*noise.noise(Vector((x*.9, y*.9, 2))) + .02*noise.noise(Vector((x*3.1, y*3.1, 7)))
    for tx in (-1.55, -2.75): h -= .075*math.exp(-((x - tx - .25*math.sin(y*.35))/.17)**2)        # rodadas
    h -= .05*math.exp(-((x-1.12)**2 + (y-.16)**2)/.05)                                                # hoyo de la bota
    h += 2.6*max(0, min(1, (y-24)/5))**2*(3-2*max(0, min(1, (y-24)/5)))                              # terraplén
    return h + .9*max(0, abs(x)-9)*.06
# --- terreno
bm = bmesh.new(); bmesh.ops.create_grid(bm, x_segments=170, y_segments=190, size=1)
for v in bm.verts:
    a, b = v.co.x, v.co.y; x = 5*a + 25*a**3; y = 5*b + 32*b**3 + 2; v.co = (x, y, gz(x, y))
SU = finish(obj('Suelo_lodo', bm), DIRT, 0); c = SU.data.color_attributes['Col']
def pasto(x, y): return max(0, min(1, (noise.noise(Vector((x*.33, y*.33, 4)))*1.5 + .55*noise.noise(Vector((x*1.3, y*1.3, 6))) + max(0, abs(x+.4)-2.4)*.16 + max(0, y-10)*.05 - .30)*2.4))
for i, l in enumerate(SU.data.loops):
    v = SU.data.vertices[l.vertex_index].co; g = pasto(v.x, v.y); k = .62*(1 + .35*noise.noise(v*1.1) + .25*noise.noise(v*4.7)) * (1 + max(-.5, min(.4, (v.z if v.y < 20 else 0)*5))); c.data[i].color = tuple((DIRT[j]*(1-g) + GRASS[j]*g)*k for j in range(3)) + (1,)
def mata_pasto(name, seed):
    rr = random.Random(seed); bm = bmesh.new()
    for i in range(34):
        a = rr.uniform(0,6.283); d = Vector((math.cos(a), math.sin(a), 0)); L = rr.uniform(.05,.20); h = rr.uniform(.16,.42); b = d*rr.uniform(0,.09); sd = Vector((-d.y,d.x,0))*rr.uniform(.003,.006); prev = None
        for k in range(5):
            t = k/4; p = b + d*L*t*t + Vector((0,0,h*(t - .28*t**3) - .02)); row = [bm.verts.new(p - sd*(1-t*.9)), bm.verts.new(p + sd*(1-t*.9))]
            if prev: bm.faces.new((prev[0],row[0],row[1],prev[1]))
            prev = row
    return finish(obj(name, bm), LEAF2, .45)
MA = [mata_pasto('Pasto_%d' % i, 60+i) for i in range(4)]; to('01_Terreno', SU, *MA); nn = 0
for i in range(6000):
    y = -2.2 + 27*R.random()**1.5; x = R.uniform(-1,1)*(3.2 + (y+2)*.62)
    if pasto(x,y) < .35 + .5*R.random() or (-.1 < x < 1.5 and -.6 < y < 2.2): continue
    o = bpy.data.objects.new('Mata_%04d' % nn, MA[i%4].data); C['01_Terreno'].objects.link(o); q = R.uniform(.55,1.25); pose(o, (x,y,gz(x,y)), (R.uniform(-.15,.15),R.uniform(-.15,.15),R.uniform(0,6.28))); o.scale = (q,q,q*R.uniform(.7,1.2)); nn += 1
for o in MA: bpy.data.objects.remove(o)
# --- caja de municiones 7.62 (0.47 x 0.36 x 0.23), dos apiladas y chuecas
def ammo(name, loc, rz, ry=0):
    X, Y, Z = .50, .36, .235; p = [box('f', (X-.03,Y-.03,.02), (0,0,.012), WOOD_D, .003)]
    for q in (-1,1):
        for k, h in enumerate((.0,.079,.158)): p.append(box('t', (X, .019, .074-.003*(k==1)), (R.uniform(-.004,.004), q*(Y/2-.01), .040+h), WOOD, .004+.002*k, jitter=.35))
        p.append(box('l', (.022, Y-.04, .225), (q*(X/2-.035), 0, .118), WOOD, .005, jitter=.3)); p.append(box('a', (.026, Y*.62, .032), (q*(X/2-.004), 0, .165), WOOD_D, .008))
    for k in (-1,0,1): p.append(box('tp', (X+.012, .117, .018), (R.uniform(-.004,.004), k*.120, .243), WOOD, .005, jitter=.35))
    return group(name, p, loc, rz, 0, ry)
b = gz(.45, 1.1)
A = ammo('Caja_abajo', (.45,1.1,b-.018), .16, .02); B = ammo('Caja_arriba', (.43,1.08,b+.235), -.07, .02); D = ammo('Caja_suelta', (1.18,1.42,gz(1.18,1.42)-.03), .75, -.05)
top = b + .235 + .254
# --- radio PRC-25 (0.28 x 0.11 x 0.38) con antena de cinta y auricular colgando
rad = [loft('cu', [(-.055,.10,.138,.098),(-.050,.10,.142,.101),(.050,.10,.142,.101),(.055,.10,.138,.098)], OLIVE_D, 36, .12), loft('ba', [(-.055,.29,.138,.083),(-.050,.29,.142,.086),(.050,.29,.142,.086),(.055,.29,.138,.083)], OLIVE, 36, .12),
    box('la', (.012,.02,.07), (.146,0,.2), STEEL, .003), box('lb', (.012,.02,.07), (-.146,0,.2), STEEL, .003), box('pa', (.25,.012,.10), (0,-.058,.315), OLIVE_D, .005)]
rad += [cyl('pk', .024,.021,.026, (x,-.074,.325), BLACK, (math.pi/2,0,0), 20, .004) for x in (-.075,-.005)] + [cyl('pd', .013,.012,.02, (x,-.072,.285), BLACK, (math.pi/2,0,0), 14, .003) for x in (.045,.085)] + [box('win', (.06,.006,.022), (.065,-.066,.337), PAPER, .002)]
rad += [cyl('ab', .016,.012,.05, (-.105,.01,.40), BLACK, n=16, bevel=.003)]
ac = bpy.data.curves.new('Antena_cinta','CURVE'); ac.dimensions = '3D'; ac.bevel_depth = .0036; ac.bevel_resolution = 3; sp = ac.splines.new('BEZIER'); sp.bezier_points.add(3)
for q, (w, k) in zip(sp.bezier_points, (((-.105,.01,.42),1.5),((-.135,-.13,.60),1.3),((-.25,-.66,.86),1),((-.33,-.84,1.33),.45))): q.co = w; q.radius = k; q.handle_left_type = q.handle_right_type = 'AUTO'
ac.materials.append(mat()); ANT = bpy.data.objects.new('Antena_cinta', ac); S.collection.objects.link(ANT)
RAD = group('Radio_PRC25', rad, (.40,1.165,top-.004), .20, .0, .02); ANT.location = RAD.location; ANT.rotation_euler = RAD.rotation_euler
hs = group('Auricular', [loft('m', [(-.10,0,.026,.022),(-.075,.006,.028,.022),(-.045,.012,.015,.012),(.045,.012,.015,.012),(.075,.006,.028,.022),(.10,0,.026,.022)], BLACK, 20, .7)], (.60,.935,top-.115), .4, 1.42, 0)
cu = bpy.data.curves.new('Cable_auricular','CURVE'); cu.dimensions = '3D'; cu.bevel_depth = .0045; sp = cu.splines.new('NURBS'); pts = [(.43,1.06,top+.29),(.47,.98,top+.22),(.51,.925,top+.05),(.545,.89,top-.10),(.60,.895,top-.245),(.625,.90,top-.225),(.612,.92,top-.20)]
sp.points.add(len(pts)-1); sp.use_endpoint_u = True
for q, w in zip(sp.points, pts): q.co = (*w,1)
CAB = bpy.data.objects.new('Cable_auricular', cu); S.collection.objects.link(CAB); cu.materials.append(mat())
to('02_Radio_estrella', A, B, D, RAD, ANT, hs, CAB)
# --- lámpara de petróleo
lamp = group('Lampara', [tube('ba', [(0,0,0,.058,.058),(0,0,.012,.066,.066),(0,0,.045,.064,.064),(0,0,.062,.034,.034)], (0,0,0), RED, 28), tube('vi', [(0,0,.07,.030,.030),(0,0,.115,.047,.047),(0,0,.165,.036,.036),(0,0,.185,.027,.027)], (0,0,0), PAPER, 24), tube('ch', [(0,0,.185,.044,.044),(0,0,.20,.040,.040),(0,0,.225,.024,.024),(0,0,.25,.028,.028),(0,0,.256,.016,.016)], (0,0,0), RED, 24)] + [tube('br', [(s*.060,0,.03,.004,.006),(s*.070,0,.11,.004,.006),(s*.060,0,.19,.004,.006),(s*.03,0,.215,.004,.006)], (0,0,0), STEEL, 8) for s in (-1,1)], (.628,1.115,top), .4)
to('02_Radio_estrella', lamp)
# --- casco M1 (0.28 x 0.24 x 0.17) sobre la carta
def shell(v):
    f = max(0, -v.y/.142)
    if v.z < .03: v.x *= 1.05; v.y *= 1.05
    v.z -= .012*f*f if v.z < .03 else 0; return v
helm = ball('h', .13, (0,0,.004), OLIVE, (.94,1.10,1.22), 36, 22, cut=0, jitter=.2, shape=shell); band = tube('bd', [(0,0,.026,.130,.151),(0,0,.050,.128,.148)], (0,0,0), LEATHER, 36)
HE = group('Casco_M1', [helm, band], (.255,.965,top+.012), -.75, -.10, .07)
bm = bmesh.new(); bmesh.ops.create_grid(bm, x_segments=10, y_segments=14, size=1)
for v in bm.verts: v.co = Vector((v.co.x*.075, v.co.y*.105, .003 + .006*max(0,-v.co.y-.5)**2*4 + .0012*noise.noise(v.co*2)))
CA = pose(finish(obj('Carta_a_Elena', bm), PAPER, .06), (.385,.925,top+.002), (0,0,-.55))
# --- bota tragada por el lodo
bo = [loft('pie', [(-.175,.040,.030,.026),(-.14,.048,.047,.040),(-.06,.058,.049,.050),(.03,.066,.038,.060),(.09,.060,.036,.056),(.125,.050,.030,.040)], LEATHER, 26, .85), tube('ca', [(0,.055,.07,.040,.060),(0,.060,.16,.042,.055),(.006,.066,.235,.050,.060),(.022,.070,.262,.046,.052)], (0,0,0), LEATHER, 26, .2, .09), loft('su', [(-.185,.008,.040,.013),(-.12,.008,.054,.014),(-.02,.008,.044,.014),(.06,.008,.041,.016),(.13,.008,.036,.016)], BLACK, 26, .7)]
BO = group('Bota_hundida', bo, (1.12,.16,gz(1.12,.16)-.045), 1.05, .20, .20)
to('04_Historia', HE, CA, BO)
# --- poncho amarrado como refugio: superficie colgada de 4 puntos, con comba y pliegues
c0, c1, c2, c3 = Vector((-.62,.62,1.78)), Vector((1.75,.35,1.60)), Vector((1.95,2.25,.62)), Vector((-.45,2.35,.78)); bm = bmesh.new(); N = 44; g = []
for i in range(N+1):
    row = []
    for j in range(N+1):
        u, v = i/N, j/N; p = c0.lerp(c1,u).lerp(c3.lerp(c2,u),v); hang = math.sin(math.pi*u)*(.13 + .10*v) + math.sin(math.pi*v)*(.10 + .08*abs(2*u-1))
        fold = .030*math.sin(u*21 + 3*v)*(1-v)**2*math.sin(math.pi*u) + .02*noise.noise(Vector((u*5, v*5, 1)))
        edge = Vector(((.5-u)*.22*math.sin(math.pi*v), (.5-v)*.24*math.sin(math.pi*u), 0)); row.append(bm.verts.new(p + edge + Vector((0,0,-hang+fold))))
    g.append(row)
for i in range(N):
    for j in range(N): bm.faces.new((g[i][j], g[i+1][j], g[i+1][j+1], g[i][j+1]))
PO = finish(obj('Poncho', bm), OLIVE, .22); m = PO.modifiers.new('Grosor','SOLIDIFY'); m.thickness = .004
def pole(name, x, y, h, lean, r=.024): 
    z = gz(x,y); return pose(tube(name, [(0,0,-.18,r*1.1,r*1.1),(lean[0]*.4,lean[1]*.4,h*.5,r,r*.95),(lean[0],lean[1],h,r*.85,r*.85)], (0,0,0), WOOD_D, 12, .3, .12), (x,y,z))
P1 = pole('Palo_izq', -.66, .58, 1.86-gz(-.66,.58), (.04,.03)); P2 = pole('Palo_der', 1.80, .30, 1.68-gz(1.80,.30), (-.05,.04))
def rope(name, a, b, sag=.03):
    k = bpy.data.curves.new(name,'CURVE'); k.dimensions = '3D'; k.bevel_depth = .0035; s = k.splines.new('BEZIER'); s.bezier_points.add(2); a, b = Vector(a), Vector(b)
    for q, w in zip(s.bezier_points, (a, (a+b)/2 - Vector((0,0,sag)), b)): q.co = w; q.handle_left_type = q.handle_right_type = 'AUTO'
    k.materials.append(mat()); o = bpy.data.objects.new(name, k); S.collection.objects.link(o); return o
def stake(name, x, y, dx, dy): return pose(tube(name, [(0,0,-.15,.008,.008),(dx*.1,dy*.1,.02,.016,.016),(dx*.35,dy*.35,.15,.018,.018)], (0,0,0), WOOD_D, 10, .3), (x,y,gz(x,y)))
RO = [stake('Estaca_1', -1.55,-.25,-.3,-.3), stake('Estaca_2', 2.75,-.45,.3,-.3), stake('Estaca_3', 2.35,2.85,.3,.3), stake('Estaca_4', -.8,2.95,-.3,.3)]
RO += [rope('Cuerda_1', (-.62,.61,1.80), (-1.60,-.30,gz(-1.55,-.25)+.10)), rope('Cuerda_2', (1.75,.34,1.62), (2.80,-.50,gz(2.75,-.45)+.10)), rope('Cuerda_3', c2, (2.40,2.90,gz(2.35,2.85)+.10), .01), rope('Cuerda_4', c3, (-.85,3.0,gz(-.8,2.95)+.10), .01)]
to('03_Refugio', PO, P1, P2, *RO)
# --- costales en primer plano (cortan la esquina) 
def sack(name, x, y, z, rz, s=1):
    seed = R.uniform(-.4,1); o = ball(name, 1, (0,0,0), SAND, (1,1,1), 40, 24, jitter=.25); q = lambda a, e: math.copysign(abs(a)**e, a)
    for v in o.data.vertices:
        c = v.co.copy(); m = max(abs(c.x)**4 + abs(c.y)**4, 1e-9)**.25; f = math.hypot(c.x, c.y)/m if m > 1e-3 else 1        # planta casi rectangular
        X, Y, Z = c.x*f**.75, c.y*f**.75, q(c.z, .55); pin = 1 - .42*max(0, abs(X)-.55)**1.4*2 ; n = Vector((x*7+X*2.2, y*7+Y*2.2, Z*1.5))
        wr = .010*noise.noise(n) + .006*noise.noise(Vector((X*9, Y*3, seed*9)))*max(0, abs(X)-.35)*1.6
        v.co = Vector((X*.245*s, Y*.150*s, (Z*.066*pin - .020*max(0, 1-X*X*2)*(Z > 0)*seed)*s)) + v.normal*wr
    return pose(o, (x,y,z), (R.uniform(-.09,.09), R.uniform(-.07,.07), rz))
k = 0; SA = []
for r, n in enumerate((5,4,4,2)):
    for i in range(n):
        x = -2.75 + i*.44 + .22*(r%2); y = .15 + .10*i; SA.append(sack('Costal_%02d' % k, x, y + R.uniform(-.02,.02), gz(x,y) + .055 + r*.122, .22 + R.uniform(-.14,.14), R.uniform(.95,1.06))); k += 1
SA += [sack('Costal_caido', -.62, -.30, gz(-.62,-.30)+.045, 1.1, 1.0)]
to('04_Historia', *SA)
# --- campo de tiro: viga con latas y tablas numeradas en el terraplén
VI = [group('Viga_latas', [box('v', (3.4,.14,.09), (0,0,1.02), WOOD, .012, jitter=.35)] + [tube('po', [(x,0,-.3,.055,.055),(x+.02,0,.98,.048,.048)], (0,0,0), WOOD_D, 12, .3, .1) for x in (-1.45,.05,1.5)], (-1.1,8.6,gz(-1.1,8.6)), .05, 0, .02)]
for i, x in enumerate((-1.35,-.95,-.62,.05,.42,1.05)): VI.append(pose(cyl('Lata_%d' % i, .033,.033,.12, (0,0,0), TIN, n=22, bevel=.003, jitter=.3), (-1.1+x, 8.6+x*.05, gz(-1.1,8.6)+1.125-x*.02), (R.uniform(-.05,.05),0,R.uniform(0,6))))
for i in range(7):
    x = -9 + i*3.05 + R.uniform(-.15,.15); y = 24.2; z = gz(x,y); h = 2.5 + R.uniform(-.12,.12)
    VI.append(group('Blanco_%d' % (i+1), [box('t', (1.25,.05,1.25), (0,0,h), PAPER, .01, jitter=.3)] + [tube('p', [(s*.5,.05,-.4,.05,.05),(s*.5,.05,h+.3,.045,.045)], (0,0,0), WOOD_D, 10) for s in (-1,1)], (x,y,z), R.uniform(-.06,.06), R.uniform(-.05,.05), R.uniform(-.05,.05) if i != 4 else .19))
to('05_Campo_de_tiro', *VI)
# --- fondo: torre de vigilancia y palmas
tw = [box('pi', (2.3,2.3,.14), (0,0,5.0), WOOD_D, .02), box('te', (2.9,2.9,.10), (0,0,7.2), STEEL, .02, (.10,0,0))]
for a in (-1,1):
    for q in (-1,1): tw.append(tube('p', [(a*1.45,q*1.45,-.5,.09,.09),(a*1.02,q*1.02,5,.08,.08),(a*1.0,q*1.0,7.15+q*.14,.06,.06)], (0,0,0), WOOD_D, 10))
    tw += [box('x', (3.4,.05,.12), (0,a*1.26,2.5), WOOD_D, .01, (0,a*.62,0)), box('x2', (.05,3.4,.12), (a*1.26,0,2.5), WOOD_D, .01, (a*.62,0,0)), box('b', (2.2,.04,.75), (0,a*1.06,5.55), WOOD, .01), box('b2', (.04,2.2,.75), (a*1.06,0,5.55), WOOD, .01)]
to('06_Fondo', group('Torre', tw, (5.9,26.5,gz(5.9,26.5)), .55))
for i, (x, y, h) in enumerate(((-9.5,27,7.5),(-11.8,29,9.2),(-7.2,31,6.6),(2.2,33,7.8),(14.5,29,8.6),(12.6,33,7))): o = palm('Palma_%d' % i, h, 20+i); o.location = (x,y,gz(x,y)); o.rotation_euler.z = R.uniform(0,6); to('06_Fondo', o)
# --- cámara y luz de bloqueo
cd = bpy.data.cameras.new('Camara'); cam = bpy.data.objects.new('Camara', cd); C['07_Luz_y_camara'].objects.link(cam); S.camera = cam
def look(p, t, lens): cam.location = p; cam.rotation_euler = (Vector(t)-Vector(p)).to_track_quat('-Z','Y').to_euler(); cd.lens = lens
look((-.80,-2.95,1.16), (.22,1.2,.90), 35)
sun = bpy.data.objects.new('Sol_contraluz', bpy.data.lights.new('Sol_contraluz','SUN')); sun.data.energy = 2.2; sun.data.angle = .35; sun.rotation_euler = (-.95,-.45,0); C['07_Luz_y_camara'].objects.link(sun)
ll = bpy.data.objects.new('Luz_lampara', bpy.data.lights.new('Luz_lampara','POINT')); ll.data.energy = 9; ll.data.color = (1,.58,.25); ll.data.shadow_soft_size = .03; ll.location = (.60,1.02,top+.13); C['07_Luz_y_camara'].objects.link(ll)
w = bpy.data.worlds.new('Cielo'); S.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.40,.45,.48,1); w.node_tree.nodes['Background'].inputs[1].default_value = .75
S.view_settings.view_transform = 'AgX'; S.render.engine = 'CYCLES'; S.cycles.samples = 28; S.cycles.use_denoising = True; S.render.resolution_x, S.render.resolution_y = (1200, 675) if VISTA == 'camara' else (900, 506); S.render.image_settings.file_format = 'PNG'
if VISTA == 'juego':            # mapa para el juego: sombra horneada, pasto por instancias y alturas del suelo
    import json, struct
    ob = bpy.data.objects; matas = [o for o in ob if o.name.startswith('Mata_')]
    lst = [[int(o.data.name.split('_')[1].split('.')[0])] + [round(q, 3) for q in (*o.location, o.rotation_euler.z, o.scale.x, o.scale.z)] for o in matas]; tipos = {o.data.name: o.data for o in matas}
    for o in matas: bpy.data.objects.remove(o)
    dg = bpy.context.evaluated_depsgraph_get(); objs = []
    for o in [o for o in ob if o.type in ('MESH','CURVE')]:
        me = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); n = o.name; m = bpy.data.objects.new(n + '_', me); m.matrix_world = o.matrix_world.copy(); S.collection.objects.link(m); bpy.data.objects.remove(o); m.name = n
        if 'Col' not in me.color_attributes:
            a = me.color_attributes.new('Col','FLOAT_COLOR','CORNER'); q = (.02,.018,.015,1) if 'Cuerda' not in n else (.24,.19,.11,1)
            for d in a.data: d.color = q
        me.color_attributes.active_color = me.color_attributes['Col']; me.materials.clear(); me.materials.append(mat()); objs.append(m)
    bpy.context.view_layer.update(); fijos = [o for o in objs if not o.name.startswith('Suelo')]; su = [o for o in objs if o.name.startswith('Suelo')]
    bake_ao([o for o in fijos if not o.name.startswith(('Palma','Lata'))], .45, .8, 24, su[0]); bake_ao(su, .7, .85, 20, join_copy([o for o in fijos if not o.name.startswith(('Palma','Torre','Poncho'))]))
    for n, me in tipos.items(): o = bpy.data.objects.new('Tipo_' + n.split('.')[0], me); S.collection.objects.link(o)
    export(os.path.join(SAL, 'linea_de_tiro.glb')); X0, Y0, NX, NY, D = -24, -14, 193, 185, .25
    open(os.path.join(SAL, 'suelo.bin'), 'wb').write(struct.pack('<%df' % (NX*NY), *[gz(X0+i*D, Y0+j*D) for j in range(NY) for i in range(NX)]))
    json.dump({'suelo': [X0, Y0, NX, NY, D], 'pasto': lst}, open(os.path.join(SAL, 'linea_de_tiro.json'), 'w'), separators=(',',':')); print('pasto', len(lst)); sys.exit()
if VISTA == 'camara': bpy.ops.wm.save_as_mainfile(filepath=os.path.join(SAL, 'linea_de_tiro_v01_bloqueo.blend'))
if VISTA == 'cerca': look((-.02,.02,1.06), (.46,1.1,.78), 45)
if VISTA == 'silueta':
    k = bpy.data.materials.new('negro'); k.use_nodes = True; next(x for x in k.node_tree.nodes if x.type == 'BSDF_PRINCIPLED').inputs['Base Color'].default_value = (0,0,0,1); S.view_layers[0].material_override = k; S.cycles.samples = 6
    w.node_tree.nodes['Background'].inputs[1].default_value = 2; sun.hide_render = ll.hide_render = True; bpy.data.objects['Suelo_lodo'].hide_render = True; bpy.data.objects['Suelo_lodo'].visible_camera = False
S.render.filepath = os.path.join(SAL, 'etapa1_%s.png' % VISTA); bpy.ops.render.render(write_still=True)
