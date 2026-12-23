# Pisos, orillas y bloques modelados en Blender: adoquín, tablas, losas, pasto. Todo mide 8×8 m y va hacia abajo desde y=0. Uso: m_suelos.py <carpeta>
from casa import *
from mathutils import noise
OUT = sys.argv[1]; limpiar(); rr.seed(5); PZ = []
def pieza(n): a = Pieza(n); PZ.append(a); return a
def cuadro(a, x0, x1, z0, z1, h, col, bis=.03, mat='piedra', inc=0):  # losa con canto redondeado, sin fondo
    bm = bmesh.new(); r = [(x0, z0), (x1, z0), (x1, z1), (x0, z1)]; q = [(x0+bis, z0+bis), (x1-bis, z0+bis), (x1-bis, z1-bis), (x0+bis, z1-bis)]
    A = [bm.verts.new(G((x, h-bis*.7-.01, z))) for x, z in r]; B = [bm.verts.new(G((x, h+inc*(x-x0-(x1-x0)/2), z))) for x, z in q]; bm.faces.new(B[::-1]); [bm.faces.new([A[i], B[i], B[(i+1) % 4], A[(i+1) % 4]][::1]) for i in range(4)]; bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    if sum(f.normal.z for f in bm.faces) < 0: bmesh.ops.reverse_faces(bm, faces=bm.faces)
    a._mete(bm, mat, col, 0)
gris = lambda b=.92, d=.09: '#%02x%02x%02x' % ((lambda k: (int(255*k), int(253*k), int(248*k)))(min(1, b+rr.uniform(-d, d))))
def fondo(a, col, mat='piedra'): bm = bmesh.new(); bm.faces.new([bm.verts.new(G(p)) for p in ((-4, -.03, 4), (4, -.03, 4), (4, -.03, -4), (-4, -.03, -4))]); a._mete(bm, mat, col, 0)
a = pieza('suelo_piedra'); fondo(a, '#8d887e'); y = -4.   # losetas de tres tamaños, cuatrapeadas
for f in range(8):
    x = -4.; k = f % 3
    while x < 3.99:
        w = min(4-x, (1.0, 1.5, .75)[(k+int(rr.random()*3)) % 3]); w = 4-x if 4-x-w < .4 else w; cuadro(a, x+.006, x+w-.006, y+.006, y+.994, rr.uniform(-.004, .004), gris(), .013, 'piedra', rr.uniform(-.002, .002)); x += w
    y += 1
a = pieza('suelo_tabla'); fondo(a, '#4a3a28', 'madera')
for i in range(32):
    z0 = -4+i*.25; x = -4.; L = [rr.uniform(1.4, 3.4), rr.uniform(2, 3.2)]
    for w in L+[9]:
        x1 = min(4, x+w); x1 = 4 if 4-x1 < .5 else x1; cuadro(a, x+.004, x1-.004, z0+.007, z0+.243, rr.uniform(-.004, .003), gris(.86, .13), .012, 'madera', 0); 
        for e in (x+.09, x1-.09): cuadro(a, e-.012, e+.012, z0+.11, z0+.134, .004, '#6b665c', .004, 'madera')
        x = x1
        if x >= 4: break
a = pieza('suelo_losas'); fondo(a, '#77756f')
for i in range(2):
    for j in range(2): cuadro(a, -4+i*4+.016, i*4-.016, -4+j*4+.016, j*4-.016, 0, gris(.93, .05), .02, 'concreto')
a = pieza('suelo_pasto'); bm = bmesh.new(); n = 16; h = lambda x, z: (0 if max(abs(x), abs(z)) > 3.9 else .035*noise.noise(V((x*.9, z*.9, 3)))+.012*noise.noise(V((x*3, z*3, 1))))
v = [[bm.verts.new(G((-4+i*.5, h(-4+i*.5, -4+j*.5), -4+j*.5))) for j in range(n+1)] for i in range(n+1)]; [setattr(bm.faces.new([v[i][j], v[i][j+1], v[i+1][j+1], v[i+1][j]]), 'smooth', True) for i in range(n) for j in range(n)]; a._mete(bm, 'planta', '#ffffff', 0)
for _ in range(110):   # matitas
    x, z = rr.uniform(-3.9, 3.9), rr.uniform(-3.9, 3.9); q = rr.random()*6.28; bm = bmesh.new()
    for k in range(3): d = q+k*2.1; w, l = .018, rr.uniform(.06, .13); bm.faces.new([bm.verts.new(G(p)) for p in ((x-w*math.sin(d), 0, z+w*math.cos(d)), (x+w*math.sin(d), 0, z-w*math.cos(d)), (x+math.cos(d)*l*.5, l, z+math.sin(d)*l*.5))])
    a._mete(bm, 'planta', gris(.95, .1), 0)
def lejano(n, mat, F):   # versión de lejos: las mismas losas, sin cantos
    a = pieza(n+'_l')
    for x0, x1, z0, z1, c in F: bm = bmesh.new(); bm.faces.new([bm.verts.new(G(p)) for p in ((x0, -.01, z1), (x1, -.01, z1), (x1, -.01, z0), (x0, -.01, z0))]); a._mete(bm, mat, c, 0)
lejano('suelo_piedra', 'piedra', [(-4+i*4, i*4, -4+j*2, -2+j*2, gris(.9, .05)) for i in range(2) for j in range(4)]); lejano('suelo_tabla', 'madera', [(-4, 4, -4+j*2, -2+j*2, gris(.8, .06)) for j in range(4)]); lejano('suelo_pasto', 'planta', [(-4, 4, -4, 4, '#fafafa')])
a = pieza('bordillo')   # 8 m a lo largo de x; alto 1 hacia abajo; el frente mira a +z
for i in range(6): w = 8/6; a.caja(G((-4+w*(i+.5), -.49, -.16)), (w-.014, .34, 1.02), 'piedra', gris(.96, .05), .02, (0, 0, 0))
a = pieza('bloque'); a.caja(G((0, .5, 0)), (1, 1, 1), 'mate', '#ffffff', .035, (0, 0, 0))
a = pieza('foco_b'); a.bola(G((0, .5, 0)), .5, 'mate', '#ffffff', 10)
a = pieza('lona')   # tela que cubre una estatua, con pliegues
bm = bmesh.new(); n, m = 40, 14; rad = lambda k, j: (.35+1.0*min(1, k*3.2) if k < .3 else 1.3+.95*((k-.3)/.7)**1.25)*(1+(.13*k)*math.sin(j*9/n*6.283)+.05*k*math.sin(j*4/n*6.283+1))
R = [[bm.verts.new(G((math.cos(j/n*6.283)*rad(k/m, j), 5.7*(1-k/m)-.25*(k/m)*(1-k/m), math.sin(j/n*6.283)*rad(k/m, j)))) for j in range(n)] for k in range(m+1)]
for k in range(m):
    for j in range(n): bm.faces.new([R[k][j], R[k][(j+1) % n], R[k+1][(j+1) % n], R[k+1][j]]).smooth = True
bm.faces.new(R[0][::-1]); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); a._mete(bm, 'tela', '#b3202a', 0)
terminar(OUT+'/ep_suelos.glb', .25, 8, .35, 20)
