"""CLAUDE: robot de la linea 7 de la fabrica Jiun. Mira hacia -Y, mide 1.88 m."""
import math, bpy
from mathutils import Matrix, Vector
from taller import *

DX = .024   # hombros hacia adentro

def fino(secs, k):
    """Adelgaza una extremidad sin mover su eje."""
    return [(z, rx*k, ry*k, cx, cy, n) for z, rx, ry, cx, cy, n in secs]

def materiales():
    painted('ceramica', (.60, .54, .44), (.17, .075, .035), wear=1.5, grime=1)
    painted('ocre', (.50, .155, .030), (.10, .085, .07), wear=1.8, grime=1)
    painted('oscuro', (.055, .052, .05), (.30, .28, .25), rough=.5, wear=.6, coat=0)
    metal('acero', (.42, .40, .37), .36)
    metal('hierro', (.13, .12, .115), .46)
    metal('cobre', (.72, .33, .16), .27, dirt_col=(.035, .06, .045))
    plain('goma', (.018, .017, .016), .72)
    plain('visor', (.004, .004, .005), .07, coat=1)
    plain('tinta', (.035, .03, .028), .6)
    plain('esfera', (.62, .56, .44), .5)
    plain('ojo', (0, 0, 0), .9, emit=((1, .40, .0), 1.25))
    plain('halo', (.012, .008, .004), .25, emit=((1, .30, 0), .045), coat=1)
    plain('agua', (.01, .22, .28), .1, emit=((.012, .42, .55), 1.5)); plain('burbuja', (.3, .9, 1), .1, emit=((.25, .9, 1), 4))
    plain('vidrio', (.75, .93, .95), .03, trans=1, ior=1.3)

def esqueleto():
    joint('cadera', (0, 0, .985)); joint('espina', (0, 0, 1.10), 'cadera'); joint('pecho', (0, 0, 1.25), 'espina')
    joint('cuello', (0, .005, 1.555), 'pecho'); joint('cabeza', (0, 0, 1.625), 'cuello')
    for s, L in ((1, 'I'), (-1, 'D')):
        joint('hombro'+L, (s*(.232-DX), .005, 1.455), 'pecho'); joint('codo'+L, (s*(.262-DX), .01, 1.170), 'hombro'+L); joint('muneca'+L, (s*(.268-DX), 0, .905), 'codo'+L)
        joint('pierna'+L, (s*.102, 0, .945), 'cadera'); joint('rodilla'+L, (s*.112, -.004, .525), 'pierna'+L); joint('tobillo'+L, (s*.114, .012, .105), 'rodilla'+L); joint('punta'+L, (s*.116, -.115, .04), 'tobillo'+L)

# ---------------------------------------------------------------- cabeza
CASCO = [(1.632, .060, .066, 0, .006, 2.2), (1.650, .083, .094, 0, .002, 2.4), (1.690, .096, .112, 0, 0, 2.6), (1.745, .101, .118, 0, .002, 2.6),
         (1.800, .098, .115, 0, .005, 2.5), (1.842, .082, .098, 0, .008, 2.3), (1.868, .052, .063, 0, .011, 2.1), (1.879, .004, .005, 0, .012, 2)]
CASCO = [(z, rx*.94, ry, cx, cy, n) for z, rx, ry, cx, cy, n in CASCO]
def cabeza():
    H = CASCO
    core('craneo', H, 'cabeza', 'oscuro', inset=.009)
    # casco: nuca, copete y sienes (deja libre la cara)
    shell('nuca', H, 'cabeza', 'ceramica', a=(-18, 198), t=(.10, .70), gap=.002, nu=56, rc=.016)
    shell('coronilla', H, 'cabeza', 'ceramica', t=(.712, .985), nu=64, nv=14)
    shell('frente', H, 'cabeza', 'ocre', a=(203, 337), t=(.60, .70), gap=.002, rc=.008, nv=8)
    shell('menton', H, 'cabeza', 'ceramica', a=(203, 337), t=(.08, .185), gap=.002, rc=.008, nv=8)
    shell('visor', H, 'cabeza', 'visor', a=(204, 336), t=(.198, .59), th=.004, rc=.026, inset=.0035, nu=48)
    P = surf(H)
    for s in (1, -1):   # ojos: capsulas de luz pegadas al visor
        ang = -90+s*22
        shell('ojo'+('I' if s > 0 else 'D'), H, 'cabeza', 'ojo', a=(ang-7.5, ang+7.5), t=(.325, .50), th=.002, rc=.0125, inset=.0018, bev=.0006, nu=14, nv=14)
    for s in (1, -1):
        ang = -90+s*22; shell('ojo_halo', H, 'cabeza', 'halo', a=(ang-11, ang+11), t=(.292, .533), th=.0015, rc=.018, inset=.0027, bev=0, nu=16, nv=14)
    for s in (1, -1):   # oidos de cobre
        x = s*.092
        cyl('oido_base', .040, .022, (x, .012, 1.728), 'cabeza', 'hierro', 'x', .003)
        ring('oido_aro', .034, .0055, (x+s*.012, .012, 1.728), 'cabeza', 'cobre', 'x')
        cyl('oido_disco', .024, .012, (x+s*.012, .012, 1.728), 'cabeza', 'ceramica', 'x', .004)
        cyl('oido_centro', .009, .010, (x+s*.018, .012, 1.728), 'cabeza', 'cobre', 'x', .003)
        for k in range(6):
            q = k*math.pi/3; screw((x+s*.012, .012+.0285*math.cos(q), 1.728+.0285*math.sin(q)), 'cabeza', 'x', .0022)
    # antena quebrada (solo un lado: asimetria con historia)
    cyl('ant_base', .010, .018, (.101, .040, 1.765), 'cabeza', 'acero', 'z', .002)
    tube('antena', [(.101, .040, 1.77), (.103, .046, 1.84), (.106, .060, 1.905)], .0024, 'cabeza', 'cobre')
    cyl('ant_punta', .0048, .014, (.1065, .062, 1.910), 'cabeza', 'ocre', 'z', .002)
    # cuello: eje fino, cables y pistones a la vista, gola alta en la nuca
    cyl('cuello_eje', .024, .115, (0, .010, 1.588), 'cuello', 'hierro')
    for i in range(6): ring('fuelle', .0275, .0058, (0, .010, 1.553+i*.0115), 'cuello', 'goma')
    for s in (1, -1):
        a, b = Vector((s*.052, -.020, 1.538)), Vector((s*.036, -.030, 1.650)); m = a.lerp(b, .5)
        tube('camisa', [a, a.lerp(m, .5), m], .0068, 'cuello', 'hierro'); tube('vastago', [m, m.lerp(b, .5), b], .0038, 'cuello', 'acero'); cyl('camisa_aro', .0082, .006, m, 'cuello', 'cobre', b=.0015, seg=20)
        tube('manguera_cuello', [(s*.048, .050, 1.525), (s*.054, .056, 1.57), (s*.048, .052, 1.62), (s*.040, .044, 1.66)], .0058, 'cuello', 'cobre')
        tube('cable', [(s*.056, .012, 1.535), (s*.046, .004, 1.58), (s*.048, .012, 1.66)], .0036, 'cuello', 'goma')
        tube('cable', [(s*.024, -.046, 1.535), (s*.018, -.028, 1.585), (s*.022, -.036, 1.655)], .0030, 'cuello', 'goma')
    N = [(1.540, .078, .070, 0, .012, 2.2), (1.562, .072, .068, 0, .014, 2.2), (1.590, .070, .070, 0, .018, 2.2)]
    shell('gola', N, 'cuello', 'ceramica', a=(-28, 208), t=(0, 1), rc=.016, nu=48, nv=6)
    shell('gola_f', N, 'cuello', 'ocre', a=(62, 118), t=(.30, .80), rc=.006, inset=-.0012, th=.003, nu=20, nv=4)

# ---------------------------------------------------------------- torso
T = [(1.235, .098, .080, 0, .004, 2.5), (1.275, .130, .100, 0, .002, 2.6), (1.340, .166, .120, 0, -.002, 2.7), (1.405, .180, .126, 0, -.003, 2.7),
     (1.460, .178, .120, 0, .002, 2.6), (1.505, .150, .100, 0, .008, 2.4), (1.535, .100, .076, 0, .010, 2.2), (1.548, .062, .060, 0, .010, 2)]
def torso():
    core('caja', T, 'pecho', 'oscuro', inset=.013)
    g = .0035
    # pecho: dos petos y banda central ocre
    shell('peto_I', T, 'pecho', 'ceramica', a=(-78, -8), t=(.10, .80), gap=g, rc=.022)
    shell('peto_D', T, 'pecho', 'ceramica', a=(188, 258), t=(.10, .80), gap=g, rc=.022)
    shell('banda', T, 'pecho', 'ocre', a=(259, 281), t=(.52, .80), gap=g, rc=.008, nu=16)
    shell('cuello_placa', T, 'pecho', 'ceramica', t=(.815, .985), nu=64, nv=8)
    shell('costado_I', T, 'pecho', 'oscuro', a=(-8, 30), t=(.10, .55), gap=g, rc=.014, nu=20)
    shell('costado_D', T, 'pecho', 'oscuro', a=(150, 188), t=(.10, .55), gap=g, rc=.014, nu=20)
    shell('espalda_I', T, 'pecho', 'ceramica', a=(30, 58), t=(.10, .80), gap=g, rc=.018, nu=24)
    shell('espalda_D', T, 'pecho', 'ceramica', a=(122, 150), t=(.10, .80), gap=g, rc=.018, nu=24)
    shell('aro_bajo', T, 'pecho', 'hierro', t=(.0, .075), nu=64, nv=5, inset=-.001)
    # rejilla central con laminas de cobre
    for i in range(9):
        z = 1.283+i*.0125; y = -.106-(z-1.283)*.20 if z < 1.36 else -.1215
        box('lamina', (.050-.0012*abs(i-4), .013, .0042), (0, y+.004, z), 'pecho', 'cobre', .0015, Matrix.Rotation(-.5, 4, 'X'))
    # manometro de agua (izquierda del pecho)
    c = Vector((.088, -.1165, 1.415)); R = Matrix.Rotation(math.radians(20), 4, 'Z') @ Matrix.Rotation(math.radians(0), 4, 'X') @ AX['y']
    n = (R @ Vector((0, 0, 1, 0))).to_3d()
    cyl('man_caja', .0335, .022, c, 'pecho', 'hierro', M=R, b=.003, seg=48)
    ring('man_aro', .0305, .0045, c+n*.012, 'pecho', 'cobre', M=R)
    cyl('man_cara', .029, .003, c+n*.0105, 'pecho', 'esfera', M=R, b=.0005, seg=48)
    def en(x, y, z=0): return Matrix.Translation(c+n*(.0126+z)) @ R @ Matrix.Translation((x, y, 0))
    for k in range(13):
        q = math.radians(225-k*22.5); L = .0055 if k % 3 == 0 else .0032
        box('marca', (L, .0009 if k % 3 else .0014, .0006), (0, 0, 0), None, 'ocre' if k > 9 else 'tinta', .0001, en(.0235*math.cos(q), .0235*math.sin(q)) @ Matrix.Rotation(q, 4, 'Z'))
    q = math.radians(150)
    box('aguja', (.024, .0014, .0008), (0, 0, 0), None, 'ocre', .0002, en(.007*math.cos(q), .007*math.sin(q), .001) @ Matrix.Rotation(q, 4, 'Z'))
    cyl('aguja_eje', .003, .003, c+n*.0135, 'pecho', 'cobre', M=R, b=.0008)
    lathe('man_vidrio', [(.029, 0), (.024, .0032), (.014, .0052), (0, .006)], c+n*.0132, 'pecho', 'vidrio', M=R, seg=40)
    for o in bpy.data.objects:
        if o.name.startswith(('marca', 'aguja')) and not o.parent:
            o.parent = JOINTS['pecho'][0]; o.matrix_parent_inverse = Matrix.Translation(-JOINTS['pecho'][1])
    # marcas de fabrica
    peto = bpy.data.objects['peto_D']; F = Matrix.Rotation(math.pi/2, 4, 'X')
    project(text('JIUN', .023, 'pecho', 'tinta', Matrix.Translation((-.098, -.16, 1.437)) @ F), peto)
    project(text('07-2024', .0125, 'pecho', 'tinta', Matrix.Translation((-.098, -.16, 1.412)) @ F), peto)
    for i in range(4):
        project(box('barra', (.008, .0012, .014), (-.119+i*.014, -.16, 1.386), 'pecho', 'ocre', .0003), peto)
    P = surf(T)
    for a in (-72, -14, 194, 252):
        for t in (.17, .72):
            p = P(t, math.radians(a)); d = Vector((p.x*.6, p.y, 0)).normalized()
            screw(p+d*.0005, 'pecho', r=.0042, M=d.to_track_quat('Z', 'Y').to_matrix().to_4x4())
    # cintura: columna de vertebras a la vista, pistones y tubos
    cyl('columna', .034, .20, (0, .006, 1.155), 'espina', 'hierro')
    for i in range(6):
        z = 1.092+i*.0265; k = abs(i-2.5)/2.5; a, b = .054+.013*k, .047+.010*k
        core('vertebra', [(z-.0090, a*.86, b*.86, 0, .006, 2.6), (z-.006, a, b, 0, .006, 2.6), (z+.006, a, b, 0, .006, 2.6), (z+.0090, a*.86, b*.86, 0, .006, 2.6)], 'espina', 'hierro' if i % 2 else 'oscuro', nv=6)
        box('apofisis', (.013, .030, .011), (0, .006+b+.006, z-.002), 'espina', 'acero', .003, Matrix.Rotation(-.35, 4, 'X'))
        core('hule', [(z+.0090, a*.7, b*.7, 0, .006, 2.4), (z+.0175, a*.74, b*.74, 0, .006, 2.4)], 'espina', 'goma', nv=2)
    for s in (1, -1):
        tube('tubo_abd', [(s*.050, -.070, 1.262), (s*.036, -.056, 1.215), (s*.034, -.055, 1.135), (s*.042, -.056, 1.095), (s*.044, -.054, 1.055)], .0075, 'espina', 'cobre')
        for z in (1.215, 1.135): cyl('abraz', .0100, .009, (s*.035, -.0555, z), 'espina', 'acero', b=.002)
        # piston lateral: camisa + vastago
        a, b = Vector((s*.098, .004, 1.262)), Vector((s*.088, .004, 1.062)); m = a.lerp(b, .55)
        tube('camisa', [a, a.lerp(m, .5), m], .0105, 'espina', 'hierro'); tube('vastago', [m, m.lerp(b, .5), b], .0060, 'espina', 'acero')
        cyl('camisa_aro', .0125, .008, m, 'espina', 'cobre', b=.002)
        tube('cable', [(s*.070, .050, 1.255), (s*.078, .062, 1.19), (s*.070, .058, 1.12), (s*.058, .050, 1.068)], .0042, 'espina', 'goma')

# ---------------------------------------------------------------- tanque de agua
def tanque():
    y = .172
    core('mochila', [(1.262, .068, .030, 0, .122, 4), (1.30, .080, .036, 0, .126, 4), (1.46, .080, .036, 0, .126, 4), (1.495, .066, .030, 0, .122, 4)], 'pecho', 'hierro')
    for z in (1.262, 1.478):
        lathe('tapa', [(0, -.017), (.050, -.017), (.059, -.010), (.060, .010), (.052, .017), (.030, .020), (0, .020)], (0, y+.012, z), 'pecho', 'ceramica')
        ring('tapa_aro', .0595, .0036, (0, y+.012, z), 'pecho', 'cobre')
    cyl('agua', .0455, .150, (0, y+.012, 1.352), 'pecho', 'agua', b=.004, seg=48)
    import random; R = random.Random(7)
    for i in range(26):
        q = R.uniform(0, 6.28); rr = R.uniform(.0015, .0042); core('burbuja', [(-rr, rr*.2, rr*.2), (-rr*.6, rr*.8, rr*.8), (0, rr, rr), (rr*.6, rr*.8, rr*.8), (rr, rr*.2, rr*.2)], 'pecho', 'burbuja', Matrix.Translation((.0458*math.cos(q), y+.012+.0458*math.sin(q), R.uniform(1.285, 1.42))), 10, 6)
    lathe('vidrio', [(.0525, -.098), (.0525, .098), (.050, .098), (.050, -.098), (.0525, -.098)], (0, y+.012, 1.370), 'pecho', 'vidrio', seg=48)
    for k in range(6):
        q = math.radians(-60+k*60+30); tube('jaula', [(.058*math.cos(q), y+.012+.058*math.sin(q), z) for z in (1.27, 1.37, 1.47)], .0032, 'pecho', 'acero')
    for z in (1.33, 1.41): ring('jaula_aro', .0585, .0026, (0, y+.012, z), 'pecho', 'acero')
    cyl('valvula', .013, .034, (0, y+.012, 1.512), 'pecho', 'cobre', b=.003); ring('volante', .022, .0036, (0, y+.012, 1.530), 'pecho', 'ocre')
    for k in range(3):
        q = k*math.pi/3; box('radio', (.044, .004, .003), (0, y+.012, 1.530), 'pecho', 'ocre', .001, Matrix.Rotation(q, 4, 'Z'))
    for s in (1, -1):
        tube('tubo_tanque', [(s*.030, y+.012, 1.496), (s*.060, .165, 1.535), (s*.092, .118, 1.535), (s*.108, .080, 1.500)], .0082, 'pecho', 'cobre')
        tube('tubo_bajo', [(s*.036, y+.010, 1.246), (s*.056, .165, 1.205), (s*.060, .110, 1.170), (s*.050, .070, 1.15)], .0078, 'pecho', 'cobre')

# ---------------------------------------------------------------- pelvis
def pelvis():
    V = [(.925, .062, .070, 0, .002, 2.4), (.950, .092, .088, 0, .002, 2.6), (1.000, .128, .100, 0, .002, 2.8), (1.045, .132, .098, 0, .004, 2.7), (1.075, .114, .084, 0, .004, 2.5)]
    core('pelvis', V, 'cadera', 'oscuro', inset=.010)
    shell('hebilla', V, 'cadera', 'ocre', a=(246, 294), t=(.22, .93), gap=.003, rc=.012, nu=24)
    shell('cad_FI', V, 'cadera', 'ceramica', a=(-65, -4), t=(.50, .95), gap=.003, rc=.014, nu=28)
    shell('cad_FD', V, 'cadera', 'ceramica', a=(184, 245), t=(.50, .95), gap=.003, rc=.014, nu=28)
    shell('cad_T', V, 'cadera', 'ceramica', a=(42, 138), t=(.30, .95), gap=.003, rc=.018, nu=40)
    cyl('sello', .017, .012, (0, -.099, 1.018), 'cadera', 'cobre', 'y', .003); cyl('sello2', .010, .016, (0, -.099, 1.018), 'cadera', 'hierro', 'y', .003)

# ---------------------------------------------------------------- brazo
def disco(pos, r, w, jnt, s, cara='ceramica'):
    """Articulacion de tambor con cara exterior."""
    x, y, z = pos
    cyl('tambor', r, w, pos, jnt, 'hierro', 'x', .003, 40)
    for k in (-1, 1): ring('t_aro', r*.93, r*.085, (x+k*w*.5, y, z), jnt, 'acero', 'x')
    for k in (-1, 1):
        cyl('t_cara', r*.72, .008, (x+k*(w*.5+.002), y, z), jnt, cara if k == s else 'oscuro', 'x', .003, 36)
        cyl('t_eje', r*.26, .010, (x+k*(w*.5+.005), y, z), jnt, 'cobre', 'x', .003, 20)
        for i in range(5):
            q = i*2*math.pi/5+.3; screw((x+k*(w*.5+.006), y+r*.5*math.cos(q), z+r*.5*math.sin(q)), jnt, 'x', .0026)

def brazo(s, L):
    h, c, m = 'hombro'+L, 'codo'+L, 'muneca'+L; X = lambda x: s*(x-DX)
    A = (lambda a0, a1: (a0, a1)) if s > 0 else (lambda a0, a1: (180-a1, 180-a0))   # angulos espejo
    # hombro: esfera + hombrera en dos laminas
    lathe('bola', [(0, -.050), (.022, -.045), (.040, -.030), (.050, 0), (.040, .030), (.022, .045), (0, .050)], (X(.232), .005, 1.455), h, 'hierro')
    cyl('h_union', .036, .075, (X(.188), .005, 1.455), 'pecho', 'goma', 'x', .006)
    ring('h_aro', .040, .006, (X(.197), .005, 1.455), 'pecho', 'cobre', 'x')
    D = [(1.375, .060, .070, X(.262), .005, 2.4), (1.410, .068, .078, X(.262), .005, 2.4), (1.455, .069, .080, X(.257), .005, 2.4), (1.500, .058, .070, X(.247), .005, 2.2), (1.527, .033, .042, X(.237), .005, 2), (1.536, .003, .004, X(.232), .005, 2)]
    col = 'ocre' if s > 0 else 'ceramica'     # hombrera izquierda reemplazada
    shell('hombrera', D, h, col, a=A(-112, 112), t=(.30, .97), nu=56, rc=.02)
    shell('hombrera2', D, h, 'ceramica', a=A(-88, 88), t=(.0, .285), inset=.003, rc=.018, nu=40)
    # brazo superior
    U = [(1.205, .036, .038, X(.262), .008, 2.3), (1.245, .043, .046, X(.262), .007, 2.4), (1.300, .048, .052, X(.261), .005, 2.4), (1.360, .046, .050, X(.258), .005, 2.3), (1.40, .036, .040, X(.254), .005, 2.2)]; U = fino(U, .87)
    core('hueso_b', U, h, 'oscuro', inset=.010)
    shell('biceps', U, h, 'ceramica', a=(196, 344), t=(.12, .92), rc=.016, gap=.003, nu=36)
    shell('triceps', U, h, 'ceramica', a=(18, 162), t=(.12, .92), rc=.016, gap=.003, nu=36)
    tube('piston_b', [(X(.300), .008, 1.365), (X(.302), .008, 1.30), (X(.296), .009, 1.205)], .0055, h, 'cobre')
    disco((X(.262), .01, 1.170), .038, .056, h, s)
    # antebrazo: mas grueso, de obrero
    F = [(.930, .030, .030, X(.268), 0, 2.2), (.965, .037, .039, X(.268), 0, 2.4), (1.030, .047, .051, X(.267), .003, 2.5), (1.090, .051, .056, X(.265), .006, 2.5), (1.135, .043, .050, X(.263), .010, 2.4), (1.155, .030, .036, X(.262), .010, 2.2)]; F = fino(F, .90)
    core('hueso_a', F, c, 'oscuro', inset=.011)
    shell('ante_f', F, c, 'ceramica', a=(188, 352), t=(.13, .90), rc=.018, gap=.003, nu=44)
    tornillos(F, c, [(t, a) for t in (.22, .80) for a in (206, 334)]); ranuras(F, c, 270, (.60, .65, .70), 16)
    shell('ante_t', F, c, 'ceramica', a=(8, 172), t=(.32, .90), rc=.018, gap=.003, nu=44)
    shell('ante_o', F, c, 'ocre', a=(8, 172), t=(.13, .30), rc=.010, gap=.003, nu=44, nv=8)
    shell('puno', F, c, 'acero', t=(.02, .10), nu=48, nv=4, inset=-.001)
    for k in (-1, 1): tube('tendon', [(X(.268)+k*.012, .037, .955), (X(.267)+k*.016, .055, 1.03), (X(.265)+k*.014, .054, 1.11), (X(.262)+k*.008, .040, 1.15)], .0036, c, 'cobre')
    mano(s, m)

def mano(s, m):
    x0 = s*(.268-DX); z0 = .905
    ring('mun_aro', .025, .006, (x0, 0, z0+.012), m, 'cobre'); cyl('mun', .023, .040, (x0, 0, z0+.006), m, 'goma', b=.004)
    # palma mira hacia el cuerpo: ancho en Y, grosor en X
    core('palma', [(z0-.095, .013, .036, x0, -.002, 3.2), (z0-.080, .016, .041, x0, -.002, 3.2), (z0-.045, .017, .040, x0, -.001, 3), (z0-.012, .015, .028, x0, 0, 2.6)], m, 'oscuro')
    shell('dorso', [(z0-.092, .017, .039, x0, -.002, 3), (z0-.075, .021, .044, x0, -.002, 3), (z0-.040, .022, .042, x0, -.001, 2.8), (z0-.010, .019, .030, x0, 0, 2.5)], m, 'ceramica', a=(-62, 62) if s > 0 else (118, 242), rc=.010, th=.005, nu=28, nv=10)
    LL = m[-1]
    def dedo(n, base, seglen, r, direc=Vector((0, 0, -1))):
        pj = m; p = Vector(base)
        for k, l in enumerate(seglen):
            jn = f'dedo{n}{k}{LL}'; joint(jn, p, pj); q = p+direc*l
            cyl('nudillo', r*1.02, r*1.9, p, jn, 'acero', 'y' if n else 'x', .0015, 18)
            R = (-direc).to_track_quat('Z', 'Y').to_matrix().to_4x4(); l2 = l-r*1.1
            f = [(0, r*.72, r*.72, 0, 0, 2.4), (.3*l2, r*.95, r*.98, 0, 0, 2.6), (.85*l2, r*.98, r*1.0, 0, 0, 2.6), (l2, r*.8, r*.8, 0, 0, 2.4)]
            core('falange', f, jn, 'ceramica' if k < 2 else 'goma', Matrix.Translation(q) @ R, 18, 8)
            pj = jn; p = q
    for i in range(4):
        y = -.033+i*.0218; L = (.042, .047, .043, .035)[i]
        dedo(i+1, (x0, y, z0-.101), (L, L*.72, L*.62), .0100-.0008*(i == 3))
    d = Vector((-s*.30, -.62, -.72)).normalized()
    dedo(0, (x0-s*.006, -.036, z0-.034), (.042, .035, .029), .0112, d)

# ---------------------------------------------------------------- pierna
def pierna(s, L):
    p, r, t, q = 'pierna'+L, 'rodilla'+L, 'tobillo'+L, 'punta'+L; X = lambda x: s*x
    A = (lambda a0, a1: (a0, a1)) if s > 0 else (lambda a0, a1: (180-a1, 180-a0))
    disco((X(.118), 0, .945), .050, .060, p, s)
    M = [(.565, .046, .050, X(.112), -.004, 2.4), (.620, .057, .064, X(.112), -.002, 2.5), (.720, .068, .078, X(.112), 0, 2.5), (.820, .073, .084, X(.113), .002, 2.5), (.890, .066, .078, X(.116), .002, 2.4), (.925, .050, .062, X(.118), .002, 2.2)]; M = fino(M, .86)
    core('hueso_m', M, p, 'oscuro', inset=.014)
    mf = shell('muslo_f', M, p, 'ceramica', a=A(200, 340), t=(.255, .90), rc=.024, gap=.003, nu=44)
    shell('muslo_fb', M, p, 'ceramica', a=A(200, 340), t=(.06, .24), rc=.016, gap=.003, nu=44, nv=8)
    tornillos(M, p, [(t, a) for t in (.32, .84) for a in A(214, 326)]+[(.15, a) for a in A(214, 326)])
    ranuras(M, p, 270, (.66, .70, .74, .78), 13)
    if s < 0: project(text('07', .042, p, 'tinta', Matrix.Translation((X(.112), -.12, .735)) @ Matrix.Rotation(math.pi/2, 4, 'X')), mf)
    else: grieta(M, [(.82, 305), (.76, 298), (.70, 303), (.62, 292), (.55, 296), (.48, 287)], p, (1, 3))
    shell('muslo_o', M, p, 'ceramica', a=A(-18, 62), t=(.30, .90), rc=.020, gap=.003, nu=28)
    shell('muslo_ob', M, p, 'ocre', a=A(-18, 62), t=(.06, .285), rc=.012, gap=.003, nu=28, nv=8)
    shell('muslo_t', M, p, 'ceramica', a=A(64, 160), t=(.06, .82), rc=.022, gap=.003, nu=30)
    tube('tubo_m', [(X(.058), .012, .86), (X(.052), .016, .76), (X(.058), .014, .64), (X(.070), .010, .585)], .0070, p, 'cobre')
    # rodilla
    disco((X(.112), -.004, .525), .044, .074, p, s, 'ocre')
    K = [(.478, .030, .034, X(.112), -.026, 2.4), (.500, .042, .042, X(.112), -.024, 2.6), (.530, .046, .045, X(.112), -.022, 2.6), (.562, .040, .040, X(.112), -.022, 2.5), (.582, .026, .030, X(.112), -.022, 2.3)]
    shell('rotula', K, r, 'ceramica', a=(212, 328), t=(.02, .98), rc=.018, nu=30)
    # pantorrilla
    B = [(.135, .036, .040, X(.114), .012, 2.3), (.180, .040, .046, X(.114), .012, 2.4), (.270, .051, .061, X(.114), .014, 2.5), (.370, .060, .074, X(.113), .016, 2.5), (.440, .058, .070, X(.112), .010, 2.4), (.485, .044, .052, X(.112), .002, 2.3)]; B = fino(B, .84)
    core('hueso_p', B, r, 'oscuro', inset=.013)
    shell('espinilla', B, r, 'ceramica', a=(196, 344), t=(.385, .93), rc=.022, gap=.003, nu=44)
    shell('espinilla_b', B, r, 'ceramica', a=(196, 344), t=(.10, .37), rc=.018, gap=.003, nu=44)
    shell('franja', B, r, 'ocre', a=(258, 282), t=(.46, .86), rc=.010, nu=12, inset=-.0035, th=.004)
    tornillos(B, r, [(t, a) for t in (.45, .86, .32, .16) for a in (212, 328)])
    shell('gemelo', B, r, 'ceramica', a=(20, 160), t=(.42, .90), rc=.026, gap=.003, nu=40)
    shell('tobillera', B, r, 'ocre', a=(20, 160), t=(.10, .22), rc=.010, gap=.003, nu=36, nv=8)
    tube('aquiles', [(X(.114), .069, .30), (X(.114), .062, .23), (X(.114), .056, .15), (X(.114), .052, .105)], .0085, r, 'cobre')
    for k in (-1, 1): tube('tubo_p', [(X(.113)+k*.030, .060, .33), (X(.114)+k*.028, .056, .25), (X(.114)+k*.026, .050, .17)], .0045, r, 'acero')
    # pie
    disco((X(.114), .012, .105), .030, .060, r, s, 'oscuro')
    G = Matrix.Rotation(math.pi/2, 4, 'X')   # loft hacia el frente (-Y)
    pie = [(-.078, .026, .022, X(.114), .040, 2.6), (-.062, .036, .034, X(.114), .046, 2.8), (-.015, .042, .046, X(.114), .056, 2.8), (.045, .045, .042, X(.115), .052, 2.8), (.106, .047, .027, X(.116), .040, 3)]
    core('pie', pie, t, 'oscuro', G, inset=.006)
    shell('empeine', pie, t, 'ceramica', a=(-8, 188), t=(.03, .985), M=G, rc=.018, nu=44)
    dedos = [(.112, .047, .026, X(.116), .039, 3), (.150, .046, .022, X(.116), .035, 3), (.182, .036, .016, X(.116), .030, 2.6), (.196, .016, .009, X(.116), .025, 2.2)]
    core('puntera_i', dedos, q, 'oscuro', G, inset=.004); shell('puntera', dedos, q, 'ceramica', a=(-10, 190), t=(.02, .96), M=G, rc=.016, nu=36)
    core('suela', [(-.082, .026, .010, X(.114), .011, 5), (-.066, .040, .011, X(.114), .011, 5), (.040, .046, .011, X(.115), .011, 5), (.106, .049, .011, X(.116), .011, 5)], t, 'goma', G)
    core('suela_p', [(.110, .049, .011, X(.116), .011, 5), (.155, .047, .011, X(.116), .011, 5), (.188, .034, .011, X(.116), .011, 4), (.200, .016, .010, X(.116), .012, 3)], q, 'goma', G)

# ---------------------------------------------------------------- detalles
def en_sup(secs, t, ang, off=0.):
    """Punto y normal sobre una superficie."""
    P = surf(secs); a = math.radians(ang); p = P(t, a); e = 1e-3
    n = (P(t, a+e)-P(t, a-e)).cross(P(t+e, a)-P(t-e, a)).normalized()
    if secs[0][0] > secs[-1][0]: n = -n
    return p+n*off, n

def grieta(secs, pts, jnt, grapas):
    """Grieta de ceramica cosida con grapas de cobre (tecnica juci)."""
    tube('grieta', [en_sup(secs, t, a, .0002)[0] for t, a in pts], .0011, jnt, 'tinta', res=3)
    for i in grapas:
        (t0, a0), (t1, a1) = pts[i], pts[i+1]; t, a = (t0+t1)/2, (a0+a1)/2
        p, n = en_sup(secs, t, a); q = en_sup(secs, t1, a1)[0]-en_sup(secs, t0, a0)[0]; d = n.cross(q).normalized(); w = .0095
        tube('grapa', [p-d*w-n*.002, p-d*w*.92+n*.0016, p+n*.0022, p+d*w*.92+n*.0016, p+d*w-n*.002], .0017, jnt, 'cobre', res=5)
        for k in (-1, 1): cyl('grapa_p', .0030, .0022, p+d*w*k+n*.0004, jnt, 'cobre', M=n.to_track_quat('Z', 'Y').to_matrix().to_4x4(), b=.0008, seg=12)

def tornillos(secs, jnt, lugares, r=.0036, mat='acero'):
    for t, a in lugares:
        p, n = en_sup(secs, t, a, .0003); screw(p, jnt, r=r, mat=mat, M=n.to_track_quat('Z', 'Y').to_matrix().to_4x4())

def ranuras(secs, jnt, ang, ts, ancho):
    for t in ts: shell('ranura', secs, jnt, 'tinta', a=(ang-ancho, ang+ancho), t=(t, t+.020), th=.002, rc=.004, inset=-.0006, bev=0, nu=16, nv=4)

def construir(limpiar=True):
    if limpiar: bpy.ops.wm.read_factory_settings(use_empty=True); MATS.clear()
    JOINTS.clear()
    materiales(); esqueleto(); cabeza(); torso(); tanque(); pelvis()
    for s, L in ((1, 'I'), (-1, 'D')): brazo(s, L); pierna(s, L)
    grieta(T, [(.13, -64), (.17, -56), (.215, -59), (.26, -48), (.31, -50), (.35, -40), (.40, -37)], 'pecho', (1, 3, 5))
    grieta(CASCO, [(.70, 40), (.60, 34), (.52, 39), (.43, 30), (.36, 33), (.30, 24)], 'cabeza', (1, 3))
    JOINTS['cabeza'][0].location.z -= .034
    bpy.context.view_layer.update()

def pose(d):
    """d: {articulacion: (x, y, z) en grados}. X negativo = hacia el frente."""
    for k, v in d.items():
        e = JOINTS[k][0]; e.rotation_euler = [math.radians(a) for a in v]
def puno_cerrado(L, f=1.):
    q = 1 if L == 'I' else -1
    for k, (a, b) in enumerate(((34, 22), (22, 38), (10, 46))): JOINTS[f'dedo0{k}{L}'][0].rotation_euler = (math.radians(a*f), math.radians(b*f)*q, 0)
    for n in range(1, 5):
        for k, a in enumerate((70, 85, 60)): JOINTS[f'dedo{n}{k}{L}'][0].rotation_euler = (0, math.radians(a*f)*(1 if L == 'I' else -1), 0)
RELAJADO = dict(cabeza=(4, 5, -14), pecho=(0, 0, 4), hombroI=(6, -7, 0), codoI=(-16, 0, 0), hombroD=(-4, 7, 0), codoD=(-20, 0, 0), piernaI=(-6, -4, 6), rodillaI=(10, 0, 0), tobilloI=(-4, 0, 0), piernaD=(3, 3, -6), rodillaD=(3, 0, 0), tobilloD=(-6, 0, 0))
PATADA = dict(cadera=(16, 0, 14), espina=(6, 0, -6), pecho=(4, 0, -12), cabeza=(-22, 0, 2), piernaD=(-104, 6, 0), rodillaD=(14, 0, 0), tobilloD=(-14, 0, 0), piernaI=(-10, -4, 0), rodillaI=(16, 0, 0), tobilloI=(-22, 0, 0),
              hombroI=(-38, -26, 0), codoI=(-95, 0, 0), hombroD=(24, 34, 0), codoD=(-55, 0, 0))
