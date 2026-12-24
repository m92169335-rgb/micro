"""Movimientos de aventura: saltar, trepar, nadar, rodar, cubrirse, combos, gestos. Agrega a movimientos.json.
Cada accion se escribe con posturas clave (grados); los golpes de la otra mano son el espejo de los del actor.
uso: python3 acciones.py [hoja.png]"""
import sys, json
src = open('clips.py').read().split('# ------------------------------------------------------------ capturas del actor')[0]
exec(src)
from scipy.interpolate import PchipInterpolator
V = json.load(open('movimientos.json'))
# muslo + = pierna al frente, rod + = dobla, brazo + = al frente, abre + = hacia afuera, codo + = dobla, torsion + = hacia su izquierda
BASE = dict(z=-.014, y=0, x=0, cab=0, gir=0, lad=0, esp=1, pec=1, tor=0, cue=2, cabz=3, mira=0,
  mI=2, mD=2, maI=4, maD=4, rI=4, rD=4, tI=0, tD=0, bI=2, bD=2, aI=9, aD=9, cI=15, cD=15, gI=0, gD=0,
  pIx=.115, pDx=.115, pIy=0, pDy=0, pIz=0, pDz=0, pIc=0, pDc=0)
def par(d):    # 'm','r','b'... sin lado valen para los dos
    o = {}
    for k, v in d.items():
        if k in ('m', 'ma', 'r', 't', 'b', 'a', 'c', 'g'): o[k+'I'] = o[k+'D'] = v
        elif k in ('py', 'pz', 'pc', 'px'): o['pI'+k[1]] = o['pD'+k[1]] = v
        else: o[k] = v
    return o
def accion(nom, K, n, ik=True, ciclo=False, fps=30, vel=0, **ex_):
    est = dict(BASE); T_, F = [], []
    for f, d in K: est = {**est, **par(d)}; T_.append(f); F.append(est)
    if len(T_) == 1: T_.append(T_[0]+1); F.append(F[0])
    if ciclo: T_.append(n); F.append(F[0]); T_ = [T_[-2]-n]+T_+[T_[1]+n]; F = [F[-2]]+F+[F[1]]
    i = np.arange(n); q = {k: PchipInterpolator(T_, [f[k] for f in F])(np.clip(i, T_[0], T_[-1])) for k in BASE}
    r = np.stack([q['x'], q['y'], q['z']], -1); cad = RZ(D(q['gir']))@RX(D(q['cab']))@RY(D(q['lad']))
    if ik:
        pies = {L: np.stack([s*q[f'p{L}x'], q[f'p{L}y'], SOL+q[f'p{L}z']], -1) for s, L in ((1, 'I'), (-1, 'D'))}
        G = piernas(r, cad, pies, {'I': np.full(n, D(8)), 'D': np.full(n, D(-8))}, {L: D(q[f'p{L}c']) for L in 'ID'}, D(6))
    else:
        G = {'cadera': cad}
        for s, L in ((1, 'I'), (-1, 'D')):
            G['pierna'+L] = cad@RY(-s*D(q['ma'+L]))@RX(-D(q['m'+L])); G['rodilla'+L] = G['pierna'+L]@RX(D(q['r'+L])); G['tobillo'+L] = G['rodilla'+L]@RX(D(q['t'+L])); G['punta'+L] = G['tobillo'+L]
    G['espina'] = G['cadera']@RZ(D(q['tor'])*.4)@RX(D(q['esp'])); G['pecho'] = G['espina']@RZ(D(q['tor'])*.6)@RX(D(q['pec']))
    G['cuello'] = G['pecho']@RZ(D(q['mira'])*.4)@RX(D(q['cue'])); G['cabeza'] = G['cuello']@RZ(D(q['mira'])*.6)@RX(D(q['cabz']))
    for s, L in ((1, 'I'), (-1, 'D')):
        G['hombro'+L] = G['pecho']@RY(-s*D(q['a'+L]))@RX(-D(q['b'+L])); G['codo'+L] = G['hombro'+L]@RZ(s*D(q['g'+L]))@RX(-D(q['c'+L])); G['muneca'+L] = G['codo'+L]
    guardar(nom, r, G, fps=fps, ciclo=ciclo, vel=vel, **ex_)
def espejo(de, a):
    c = V[de]; g = {}
    for j, q in c['giros'].items():
        k = j[:-1]+{'I': 'D', 'D': 'I'}[j[-1]] if j[-1] in 'ID' else j; q = np.array(q); g[k] = np.round(q*[1, 1, -1, -1], 4).tolist()
    C[a] = {**c, 'giros': g, 'raiz': [[-x, y, z] for x, y, z in c['raiz']]}
C.clear()
espejo('punetazo', 'punetazo2'); espejo('patada', 'patada2')
FL = dict(cab=22, esp=14, pec=10, cue=-10, cabz=-10)     # flexionado
accion('salta', [(0, {}), (5, dict(z=-.30, **FL, b=-35, c=25)), (9, dict(z=.0, cab=6, esp=2, pec=0, cue=0, cabz=0, b=120, a=16, c=20, pc=50, pz=.02))], 10, queda=True)
accion('aire', [(0, dict(z=0, cab=10, esp=6, pec=4, cabz=8, mI=52, rI=74, tI=20, mD=6, rD=40, tD=30, bI=20, bD=62, a=34, c=38)), (15, dict(mI=46, rI=66, mD=12, rD=48, bI=34, bD=50, a=40))], 30, ik=False, ciclo=True)
accion('aterriza', [(0, dict(z=-.05, b=70, a=34, c=30, cab=6)), (5, dict(z=-.33, **FL, b=10, a=30, c=40)), (15, dict(z=-.014, cab=0, esp=1, pec=1, cue=2, cabz=3, b=2, a=9, c=15))], 16)
accion('rueda', [(0, dict(z=-.10, cab=18, esp=16, pec=14, m=30, r=50, b=50, c=30)), (6, dict(z=-.34, cab=95, esp=34, pec=30, cue=26, cabz=26, m=105, r=120, b=96, c=70)), (14, dict(z=-.36, cab=230, m=120, r=130, b=80, c=90)), (20, dict(z=-.40, cab=335, esp=26, pec=16, cue=4, cabz=0, m=100, r=118, t=10, b=60, c=60)), (27, dict(z=-.014, cab=360, esp=1, pec=1, cue=2, cabz=3, m=2, r=4, t=0, b=2, a=9, c=15))], 28, ik=False)
# trepar: el juego sube el cuerpo; manos fijas en el borde
accion('trepa', [(0, dict(z=0, cab=4, m=8, r=24, b=168, a=10, c=8, cabz=-18)), (8, dict(mI=70, rI=95, mD=10, rD=40, b=135, c=70, esp=8)), (17, dict(cab=38, esp=18, mI=112, rI=122, mD=8, rD=30, b=42, c=34, a=22, cabz=-20)), (24, dict(cab=26, mI=88, rI=92, mD=70, rD=112, b=12, c=20, z=-.24)), (33, dict(z=-.014, cab=0, esp=1, pec=1, m=2, r=4, b=2, a=9, c=15, cabz=3))], 34, ik=False)
accion('escala', [(0, dict(z=0, cab=3, esp=2, mI=78, rI=96, mD=24, rD=36, bI=112, cI=62, bD=158, cD=24, a=12, cabz=-14)), (16, dict(mI=24, rI=36, mD=78, rD=96, bI=158, cI=24, bD=112, cD=62))], 32, ik=False, ciclo=True)
accion('nada', [(0, dict(z=-.62, cab=78, esp=-6, pec=-10, cue=-24, cabz=-26, mI=14, mD=-10, r=16, t=50, b=172, a=8, c=6)), (14, dict(mI=-10, mD=14, r=22, b=96, a=62, c=36)), (24, dict(mI=14, mD=-10, r=16, b=30, a=24, c=70)), (34, dict(mI=-10, mD=14, b=120, a=10, c=80))], 44, ik=False, ciclo=True, vel=1.5)
accion('flota', [(0, dict(z=-.62, cab=8, esp=4, cabz=-6, mI=46, rI=60, mD=14, rD=50, t=36, b=46, a=52, c=40)), (22, dict(mI=14, rI=50, mD=46, rD=60, b=58, a=76, c=26, z=-.58))], 44, ik=False, ciclo=True)
accion('bloquea', [(0, {}), (5, dict(z=-.10, cab=6, esp=8, pec=6, b=84, a=-6, c=118, g=16, cabz=8, pIy=-.16, pDy=.16))], 8, queda=True)
accion('recibe', [(0, {}), (3, dict(z=-.06, y=.06, cab=-8, esp=-10, pec=-12, tor=18, cabz=-14, b=30, a=34, c=50, pDy=.18, pDc=10)), (14, dict(z=-.014, y=0, cab=0, esp=1, pec=1, tor=0, cabz=3, b=2, a=9, c=15, pDy=0, pDc=0))], 15)
accion('derribo', [(0, {}), (8, dict(z=-.42, cab=14, esp=14, pec=10, cabz=26, m=62, r=112, t=20, b=10, a=26, c=24)), (15, dict(z=-.53, cab=20, m=40, r=122, t=44, b=24, cabz=34)), (27, dict(z=-.80, cab=86, esp=2, pec=0, cue=-4, cabz=-8, mI=6, mD=16, rI=8, rD=34, t=50, b=128, a=40, c=24))], 30, ik=False, queda=True)
accion('levanta', [(0, dict(z=-.80, cab=86, esp=2, pec=0, cue=-4, cabz=-8, mI=6, mD=16, rI=8, rD=34, t=50, b=128, a=40, c=24)), (12, dict(z=-.62, cab=64, esp=-8, pec=-8, b=70, a=26, c=16, m=60, r=112, cabz=-16)), (24, dict(z=-.42, cab=26, esp=10, pec=8, mI=96, rI=104, tI=0, mD=30, rD=112, tD=44, bI=40, bD=30, cabz=0)), (39, dict(z=-.014, cab=0, esp=1, pec=1, cue=2, cabz=3, m=2, r=4, t=0, b=2, a=9, c=15))], 40, ik=False)
SEN = dict(z=-.43, y=.02, cab=-4, esp=4, pec=3, cabz=2, b=34, a=8, c=42, py=-.36, px=.13)
accion('siente', [(0, {}), (9, dict(z=-.26, y=.04, cab=30, esp=12, py=-.30, b=20)), (18, SEN)], 20, queda=True)
accion('sentado', [(0, SEN), (45, dict(pec=1, cabz=5, mira=12)), (75, dict(mira=-8, pec=3))], 120, ciclo=True)
accion('parase', [(0, SEN), (9, dict(z=-.26, cab=32, esp=14)), (19, dict(z=-.014, y=0, cab=0, esp=1, pec=1, cabz=3, b=2, a=9, c=15, py=0, px=.115))], 20)
ROD = dict(z=-.46, cab=6, esp=16, pec=12, cabz=14, pIy=-.24, pDy=.34, pDc=62, pDz=-.02, pIx=.14)
accion('rodilla', [(0, {}), (12, {**ROD, 'bI': 40, 'bD': 40, 'c': 60})], 16, queda=True)
accion('repara', [(0, {**ROD, 'bI': 62, 'cI': 66, 'aI': 4, 'bD': 52, 'cD': 92, 'gD': 34, 'aD': 14}), (8, dict(bD=60, cD=74, tor=4)), (16, dict(bD=50, cD=96, tor=-3, mira=6)), (30, dict(bD=64, cD=70))], 44, ciclo=True)
accion('lanza', [(0, {}), (8, dict(z=-.08, cab=-6, gir=-26, tor=-30, bD=150, aD=46, cD=96, bI=66, aI=20, cI=20, pIy=-.14, pDy=.16, mira=30)), (13, dict(z=-.10, cab=10, gir=22, tor=26, bD=112, aD=14, cD=8, bI=-10, cI=50, pDc=30, mira=-20, pec=10)), (18, dict(bD=46, tor=34, pec=16)), (29, dict(z=-.014, cab=0, gir=0, tor=0, b=2, a=9, c=15, mira=0, pec=1, pIy=0, pDy=0, pDc=0))], 30, impacto=12)
accion('silencioso', [(0, dict(z=-.24, **FL, b=30, c=60)), (7, dict(z=-.10, cab=8, gir=-14, b=70, a=30, c=70)), (13, dict(gir=14, tor=20, bD=92, aD=-14, cD=100, bI=80, aI=0, cI=80, pIy=-.2)), (26, dict(z=-.30, cab=20, tor=6, b=50, c=60)), (35, dict(z=-.014, cab=0, gir=0, tor=0, esp=1, pec=1, cue=2, cabz=3, b=2, a=9, c=15, pIy=0))], 36, impacto=13)
accion('corta', [(0, {}), (6, dict(z=-.07, gir=-20, tor=-34, bD=104, aD=62, cD=84, bI=40, cI=70, pIy=-.16, pDy=.14, mira=28)), (11, dict(z=-.12, gir=20, tor=38, bD=84, aD=-26, cD=22, mira=-24)), (17, dict(tor=44, aD=-34, bD=60)), (27, dict(z=-.014, gir=0, tor=0, b=2, a=9, c=15, mira=0, pIy=0, pDy=0))], 28, impacto=9)
accion('saluda', [(0, {}), (10, dict(bD=20, aD=112, cD=66, mira=0, lad=2)), (17, dict(aD=128, cD=34)), (24, dict(aD=108, cD=70)), (31, dict(aD=128, cD=34)), (38, dict(aD=108, cD=66)), (52, dict(bD=2, aD=9, cD=15, lad=0))], 53)
accion('niega', [(0, {}), (7, dict(mira=26)), (15, dict(mira=-26)), (23, dict(mira=22)), (31, dict(mira=-14)), (38, dict(mira=0))], 39)
accion('asiente', [(0, {}), (6, dict(cabz=24)), (12, dict(cabz=-4)), (18, dict(cabz=20)), (27, dict(cabz=3))], 28)
accion('senala', [(0, {}), (10, dict(bD=88, aD=6, cD=4, tor=12)), (44, dict(bD=90)), (56, dict(bD=2, aD=9, cD=15, tor=0))], 57)
accion('toca', [(0, {}), (8, dict(bD=70, cD=92, aD=6)), (12, dict(bD=84, cD=52)), (16, dict(bD=70, cD=92)), (20, dict(bD=84, cD=52)), (30, dict(bD=2, aD=9, cD=15))], 31, impacto=12)
accion('abraza', [(0, {}), (16, dict(b=72, a=20, c=54, g=30, cab=4, pec=6, cabz=12)), (70, dict(b=74, cabz=16)), (88, dict(b=2, a=9, c=15, g=0, cab=0, pec=1, cabz=3))], 89)
accion('ofrece', [(0, {}), (14, dict(b=52, a=2, c=46, g=10, cab=5, cabz=14)), (60, dict(b=54)), (74, dict(b=2, a=9, c=15, g=0, cab=0, cabz=3))], 75)
accion('desliza', [(0, dict(z=-.40, cab=-20, m=60, r=60)), (4, dict(z=-.66, cab=-46, esp=12, pec=14, cue=16, cabz=14, mI=62, rI=16, mD=44, rD=96, bI=-46, cI=20, bD=30, a=30, tI=-10)), (24, dict(cab=-42))], 26, ik=False, queda=True)
# posturas para poner encima de caminar o correr (solo torso y brazos)
accion('cargar', [(0, dict(b=48, a=6, c=78, g=14, pec=-3))], 2, queda=True)
accion('empujar', [(0, dict(b=72, a=6, c=34, cab=10, pec=8))], 2, queda=True)
accion('pistola', [(0, dict(bD=88, aD=-4, cD=6, bI=76, aI=-22, cI=26, gI=20, tor=6, mira=-4))], 2, queda=True)
accion('monta', [(0, dict(z=-.30, m=74, ma=26, r=84, cab=10, esp=6, b=44, a=10, c=34)), (12, dict(z=-.27, cab=13))], 24, ik=False, ciclo=True)
accion('maneja', [(0, dict(z=-.43, m=84, ma=8, r=70, cab=-4, esp=4, b=56, a=8, c=34)), (20, dict(pec=2))], 40, ik=False, ciclo=True)
# ------------------------------------------------------------ la caminata: 16 cuadros por pulso
_a = src[src.index('def andar('):]; _a = _a[:_a.index("fps=round(n/T_, 3)")]+_a[_a.index("fps=round(n/T_, 3)"):].split('\n')[0]
exec(_a.replace('def andar(', 'def pasarela(').replace('.022*np.cos', '.050*np.cos').replace('RY(-D(3)*', 'RY(-D(9)*').replace("RX(D(incl)+D(1.2)*np.cos(2*w*p))", "RY(D(6)*np.cos(w*(p-duty/2)))@RX(D(incl)+D(3)*np.cos(2*w*p))").replace("D(1)*np.sin(2*w*p)", "D(5)*np.sin(2*w*p+.6)").replace("s*D(11 if incl < 30 else 20)", "s*D(17)"))
pasarela('actitud', 1.112, .79, .62, .100, .040, .022, -2, D(33), D(30), D(9), .5, n=64)
Q = 16; hip = dict(bI=-20, aI=46, cI=74, gI=-72)
accion('giro', [(0, dict(z=-.09, tor=-24, b=30, a=28, c=80, pIx=.20, pDx=.20)), (5, dict(z=-.02, tor=18, b=34, a=4, c=112, pIx=.03, pIc=22, pDx=.02, pDz=.13, pDc=30)), (24, dict(z=-.01, tor=10, a=2, c=116)), (32, dict(z=-.10, tor=0, b=8, a=38, c=30, pIx=.20, pIc=0, pDx=.20, pDz=0, pDc=0, cabz=8))], 33, queda=True)
accion('baile', [
  (0, dict(z=-.06, x=0, b=26, a=20, c=78, tor=0, pc=0, pIx=.13, pDx=.13)),
  (Q//2, dict(z=-.02, x=.05, pIz=.09, pIx=.27, pIc=14, tor=-10)),
  (Q, dict(z=-.10, x=.14, pIz=0, pIx=.38, pIc=0, lad=7, tor=20, bI=8, bD=46, aI=34, aD=8, mira=14)),
  (Q*3//2, dict(z=-.03, x=.22, pDz=.08, pDx=-.02, pDc=24)),
  (Q*2, dict(z=-.07, x=.27, pDz=0, pDx=-.12, pDc=30, lad=-7, tor=-18, b=30, a=46, c=58, mira=-10)),
  (Q*5//2, dict(z=-.02, x=.18, pDz=.08, pDx=.04, pDc=16)),
  (Q*3, dict(z=-.10, x=.06, pDz=0, pDx=.16, pDc=0, lad=-7, tor=-20, bI=46, bD=8, aI=8, aD=34, c=78, mira=-14)),
  (Q*7//2, dict(z=-.03, x=0, pIz=.08, pIx=.22, pIc=24)),
  (Q*4, dict(z=-.07, x=-.02, pIz=0, pIx=.13, pIc=28, lad=7, tor=16, b=30, a=46, c=58, mira=10)),
  (Q*9//2, dict(z=-.12, x=0, pIc=0, pIx=.20, pDx=.20, tor=22, lad=0, bD=52, aD=-12, cD=48, **hip, mira=8, cabz=10)),
  (Q*5, dict(z=-.03, x=-.05, pIc=26, lad=-9, tor=-22, bD=152, aD=34, cD=6, mira=-26, cabz=-10)),
  (Q*11//2, dict(z=-.12, x=0, pIc=0, lad=0, tor=22, bD=52, aD=-12, cD=48, mira=8, cabz=10)),
  (Q*6, dict(z=-.03, x=-.05, pIc=26, lad=-9, tor=-22, bD=152, aD=34, cD=6, mira=-26, cabz=-10)),
  (Q*13//2, dict(z=-.14, x=0, pIc=0, lad=5, tor=14, b=58, a=14, c=96, g=20, mira=0, cabz=6)),
  (Q*7, dict(z=-.08, lad=-6, tor=-16, bI=72, bD=44)),
  (Q*15//2, dict(z=-.14, lad=6, tor=16, bI=44, bD=72, g=0)),
], Q*8, ciclo=True)
remate = dict(z=-.10, x=-.06, pIx=.27, pIy=-.06, pIc=30, pDx=.24, lad=-10, tor=-24, bD=160, aD=30, cD=3, mira=-24, cabz=-14, cue=-4, **hip)
accion('remate', [(0, dict(z=-.15, tor=22, bD=50, aD=-12, cD=52, pIx=.2, pDx=.2, **hip)), (9, remate), (16, {**remate, 'z': -.085})], 17, queda=True)
fin_ = {**remate, 'z': -.085}
accion('pillado', [(0, fin_), (34, fin_), (40, dict(mira=-6, cabz=4, cue=6)), (58, dict(mira=-6, cabz=4)), (84, dict(mira=62, tor=-6)), (112, dict(mira=62)), (128, dict(mira=0, cabz=2)), (150, dict(z=-.05, tor=0, lad=-2, bD=96, aD=30, cD=96, gD=26, pIc=4, bI=2, aI=12, cI=22, gI=0, x=0)), (178, dict(z=-.03, bD=30, aD=12, cD=70, gD=8, cabz=12, cue=10, pIc=0)), (200, dict(bD=6, cD=20))], 201, queda=True)

V.update(C); json.dump(V, open('movimientos.json', 'w'), separators=(',', ':'))
def mundo_(c):
    G = {j: amat(q) for j, q in c['giros'].items()}; R = np.array(c['raiz']); W, GG = {'cadera': R+P0['cadera']}, {'cadera': G['cadera']}
    for j in ORD[1:]: W[j] = W[PA[j]]+np.einsum('nij,j->ni', GG[PA[j]], P0[j]-P0[PA[j]]); GG[j] = GG[PA[j]]@G[j]
    return W, GG
from PIL import Image, ImageDraw
N_, H_ = 6, 150; col = 3; fil = -(-len(C)//col); im = Image.new('RGB', (col*N_*105, fil*H_), (20, 20, 20)); d = ImageDraw.Draw(im)
for f, (k, c) in enumerate(C.items()):
    W, GG = mundo_(c); X0, Y0 = (f % col)*N_*105, (f//col)*H_; y0 = Y0+H_-14; d.text((X0+4, Y0+2), k, fill=(255, 255, 255)); d.line((X0, y0, X0+N_*105-8, y0), fill=(80, 80, 80))
    br = max(np.degrees(N(logm(T(G[:-1])@G[1:]), axis=-1)).max() for G in GG.values()); so = min(float(W[j][:, 2].min()) for j in ORD); print('%-10s %3d br %3.0f min %.2f' % (k, c['cuadros'], br, so), end=' | ' if f % 4 < 3 else '\n')
    for m, i in enumerate(np.linspace(0, c['cuadros']-1, N_).astype(int)):
        q = lambda v: (X0+m*105+50-v[1]*66, y0-v[2]*66)
        for j in ORD[1:]: d.line((*q(W[j][i]), *q(W[PA[j]][i])), fill=(255, 170, 50) if j[-1] == 'D' else (90, 190, 255) if j[-1] == 'I' else (230, 230, 230), width=2)
        for L in 'ID': d.line((*q(W['tobillo'+L][i]+GG['tobillo'+L][i]@[0, .07, -.1]), *q(W['tobillo'+L][i]+GG['tobillo'+L][i]@[0, -.19, -.1])), fill=(180, 180, 180), width=2)
        hx, hy = q(W['cabeza'][i]+GG['cabeza'][i]@[0, 0, .12]); d.ellipse((hx-7, hy-9, hx+7, hy+9), outline=(230, 230, 230)); a, b = q(W['cabeza'][i]+GG['cabeza'][i]@[0, -.13, .12]); d.line((hx, hy, a, b), fill=(255, 80, 80))
im.save(sys.argv[1] if len(sys.argv) > 1 else '/dev/null', 'PNG')
