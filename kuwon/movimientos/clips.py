"""Arma todos los movimientos del juego -> movimientos.json
Capturados del actor: patada, punetazo, agacharse, apuntar.  Animados por codigo: quieto, caminar, correr, sigilo.
uso: python3 clips.py carpeta_con_poseN.json"""
import sys, json, numpy as np
sys.dont_write_bytecode = True
from actor import *
D = np.radians; C = {}
def ex(*a): return expm(np.stack(np.broadcast_arrays(*[np.asarray(x, float) for x in a]), -1))
def RX(a): return ex(a, 0*np.asarray(a, float), 0*np.asarray(a, float))
def RY(a): return ex(0*np.asarray(a, float), a, 0*np.asarray(a, float))
def RZ(a): return ex(0*np.asarray(a, float), 0*np.asarray(a, float), a)
def mez(A, B, w): return A@expm(logm(T(A)@B)*np.asarray(w)[..., None])
def suav(x, a, b): u = np.clip((x-a)/(b-a), 0, 1); return u*u*(3-2*u)
def amat(q): q = np.array(q); a = 2*np.arccos(np.clip(q[:, :1], -1, 1)); return expm(uni(q[:, 1:])*a)
SOL = .105   # tobillo sobre el piso

def piernas(raiz, cad, pies, guinada, cabeceo, abre):
    """Dos huesos con IK. pies[L]=(n,3) tobillo; cabeceo + = talon arriba."""
    o = {'cadera': cad}
    for s, L in ((1, 'I'), (-1, 'D')):
        h = raiz+P0['cadera']+np.einsum('nij,j->ni', cad, P0['pierna'+L]-P0['cadera']); a = P0['rodilla'+L]-P0['pierna'+L]; b = P0['tobillo'+L]-P0['rodilla'+L]; la, lb = N(a), N(b)
        v = pies[L]-h; d = np.clip(N(v, axis=-1), .2, (la+lb)*.9985); u = uni(v)
        fr = RZ(guinada[L]+s*abre)@np.array([0, -1., 0]); x = uni(np.cross(u, fr)); x = x*np.sign((x*np.array([1, 0, 0])).sum(-1, keepdims=True)+1e-9)
        al = np.arccos(np.clip((la*la+d*d-lb*lb)/(2*la*d), -1, 1)); th = np.pi-np.arccos(np.clip((la*la+lb*lb-d*d)/(2*la*lb), -1, 1))
        z = -u; M = np.stack([x, np.cross(z, x), z], -1); m = M@RX(-al); k = m@RX(th); f = RZ(guinada[L])@RX(cabeceo[L])
        o['pierna'+L] = m; o['rodilla'+L] = k; o['tobillo'+L] = f; o['punta'+L] = RZ(guinada[L])@RX(np.minimum(cabeceo[L], 0))
    return o
PA = {j: REST[j][1] for j in ORD}; PA.update(puntaI='tobilloI', puntaD='tobilloD')
def guardar(nom, raiz, G=None, loc=None, fps=30, ciclo=False, vel=0, **ex_):
    loc = dict(loc or {})
    for j in (G or {}): loc[j] = G[j] if PA[j] is None else T(G[PA[j]])@G[j]
    C[nom] = dict(fps=fps, cuadros=len(raiz), ciclo=ciclo, vel=round(float(vel), 3), raiz=np.round(raiz, 4).tolist(), giros={j: cuat(m).round(4).tolist() for j, m in loc.items()}, **ex_)

# ------------------------------------------------------------ locomocion
def andar(nom, T_, dist, duty, alza, baja, bote, incl, brazo, codo, gir, talon, abre=D(4), sep=.085, mira=0., n=32):
    p = np.arange(n)/n; pies, cab, yaw = {}, {}, {}; w = 2*np.pi
    for s, L, f in ((1, 'I', 0.), (-1, 'D', .5)):
        q = (p+f) % 1; ap = q < duty; u = q/duty; v = (q-duty)/(1-duty)
        y = np.where(ap, -dist/2+dist*u, 0); e = v-np.sin(2*np.pi*v)/(2*np.pi)*.75; y = np.where(ap, y, dist/2-dist*e)
        c = np.where(ap, -D(20)*(1-suav(u, 0, .22))*(talon < 1)+D(38)*suav(u, .62, 1), D(38)*(1-suav(v, .05, .55))+D(24)*np.sin(np.pi*np.clip(v*1.3, 0, 1))*(talon-.4)-D(20)*suav(v, .6, 1)*(talon < 1))
        zz = np.where(ap, 0, alza*np.sin(np.pi*np.clip(v, 0, 1)**.85)**1.3)
        piv = np.where(c > 0, -.105, .06); dy = -piv; dz = SOL       # gira sobre punta o talon
        yy = y+piv+(dy*np.cos(c)-dz*np.sin(c)); z = zz+dy*np.sin(c)+dz*np.cos(c)
        pies[L] = np.stack([np.full(n, s*sep), yy, z], -1); cab[L] = c; yaw[L] = np.full(n, s*D(5))
    fase = w*(2*p-duty*.5); raiz = np.zeros((n, 3)); raiz[:, 2] = -baja-bote*np.cos(fase-w*.02)*(1 if duty > .5 else 1); raiz[:, 0] = .022*np.cos(w*(p-duty/2))*(1 if duty > .5 else .4)
    lado = np.cos(w*p)      # +1: pie izquierdo adelante
    cad = RZ(-gir*lado)@RX(D(incl)*.35)@RY(-D(3)*np.cos(w*(p-duty/2)))
    G = piernas(raiz, cad, pies, yaw, cab, abre)
    G['espina'] = RZ(0*p)@RX(D(incl)*np.full(n, .75)); G['pecho'] = RZ(gir*1.15*lado)@RX(D(incl)+D(1.2)*np.cos(2*w*p))
    G['cuello'] = RX(np.full(n, D(incl*.4+mira))); G['cabeza'] = RX(D(incl*.12+mira)+D(1)*np.sin(2*w*p))
    for s, L in ((1, 'I'), (-1, 'D')):
        a = brazo*np.cos(w*p-.25)*s; G['hombro'+L] = G['pecho']@RY(np.full(n, -s*D(11 if incl < 30 else 20)))@RX(a-D(incl)*.6-D(4)); G['codo'+L] = G['hombro'+L]@RX(-codo-np.maximum(-a, 0)*.55); G['muneca'+L] = G['codo'+L]
    guardar(nom, raiz, G, fps=round(n/T_, 3), ciclo=True, vel=dist/(duty*T_))
andar('caminar', 1.04, .80, .61, .085, .030, .016, 4, D(25), D(16), D(5), .5)
andar('correr', .66, 1.02, .34, .24, .075, .035, 14, D(46), D(82), D(8), 1.3, mira=-4)
andar('sigilo', 1.25, .62, .64, .075, .285, .010, 34, D(13), D(62), D(5), .6, abre=D(14), sep=.115, mira=-6)

def parado(n, baja=.012, sep=(.115, .115), y=(0, 0), gu=(8, -8), giro=0.):
    pies = {L: np.tile([s*sp, yy, SOL], (n, 1)) for s, L, sp, yy in ((1, 'I', sep[0], y[0]), (-1, 'D', sep[1], y[1]))}
    return pies, {L: np.full(n, D(g)) for L, g in zip('ID', gu)}, {L: np.zeros(n) for L in 'ID'}
n = 120; p = np.arange(n)/n*2*np.pi; pies, yaw, cab = parado(n); r = np.zeros((n, 3)); r[:, 0] = .016*np.sin(p); r[:, 2] = -.014-.003*np.cos(2*p)
G = piernas(r, RZ(D(2)*np.sin(p))@RY(D(1.2)*np.sin(p)), pies, yaw, cab, D(4)); br = np.sin(2*p)
G['espina'] = RX(D(1)+D(.5)*br); G['pecho'] = RX(D(1)-D(1.1)*br); G['cuello'] = RX(D(2)*np.ones(n)); G['cabeza'] = RZ(D(9)*np.sin(p+.6)*suav(np.abs(np.sin(p*.5)), .2, .9))@RX(D(3)+D(1)*br)
for s, L in ((1, 'I'), (-1, 'D')): G['hombro'+L] = G['pecho']@RY(-s*(D(9)+D(.8)*br))@RX(D(-2)*np.ones(n)); G['codo'+L] = G['hombro'+L]@RX(-D(15)-D(1)*br); G['muneca'+L] = G['codo'+L]
guardar('quieto', r, G, ciclo=True)
quieto = {j: amat(q) for j, q in C['quieto']['giros'].items()}

# ------------------------------------------------------------ capturas del actor
ALTO = ['espina', 'pecho', 'cuello', 'cabeza']+[a+b for a in ('hombro', 'codo', 'muneca') for b in 'ID']
def captura(ruta, a, b, apoyo='auto'):
    S, fps = cargar(ruta, a, b); r = resolver(S, fps, apoyo)[0]; return {j: amat(q) for j, q in r['giros'].items()}, np.array(r['raiz'])
def retiempo(M, t): i = np.clip(t.astype(int), 0, len(M)-2); return mez(M[i], M[i+1], np.clip(t-i, 0, 1))
def tramo(*k): return np.concatenate([np.linspace(a, b, m, endpoint=False) for a, b, m in k])
def cerrar(loc, raiz, ini, fin):   # entra y sale de la postura quieta sin salto
    n = len(raiz); i = np.arange(n); w = suav(i, 0, ini)*suav(n-1-i, 0, fin)
    return {j: mez(np.broadcast_to(quieto[j][0], m.shape), m, w) for j, m in loc.items() if j in quieto}, np.array(C['quieto']['raiz'][0])*(1-w[:, None])+raiz*w[:, None]
B = sys.argv[1]

# punetazo derecho: torso y brazos del actor; el brazo termina de estirarse en el impacto
M, _ = captura(B+'/pose3.json', 28.9, 29.95); t = tramo((7, 14, 8), (14, 20, 4), (20, 21, 3), (21, 29, 16)); n = len(t); i = np.arange(n); loc = {j: retiempo(M[j], t) for j in ALTO}
g = np.exp(-((i-12.6)/2.6)**2); ant = np.exp(-((i-7)/3.)**2); gp = RZ(D(-20)*ant+D(30)*g)@RX(D(5)*g+D(2))
pec = loc['espina']@loc['pecho']; loc['pecho'] = loc['pecho']@RZ(D(-8)*ant+D(16)*g)
glob = gp@loc['espina']@loc['pecho']; meta = T(glob)@(RZ(D(3)*np.ones(n))@RX(-D(88)*np.ones(n)))
loc['hombroD'] = mez(loc['hombroD'], meta, g); loc['codoD'] = mez(loc['codoD'], RX(-D(5)*np.ones(n)), g)
r = np.zeros((n, 3)); r[:, 1] = .035*ant-.085*g; r[:, 2] = -.045-.02*g
pies, yaw, cab = parado(n, sep=(.12, .13), y=(-.17, .17), gu=(4, -34)); cab['D'] = D(24)*g; yaw['D'] = yaw['D']+D(24)*g; pies['D'][:, 2] += .10*np.sin(cab['D'])+SOL*(np.cos(cab['D'])-1); pies['D'][:, 1] -= .045*g
P = piernas(r, gp, pies, yaw, cab, D(8)); lp = {j: (P[j] if PA[j] is None else T(P[PA[j]])@P[j]) for j in P}; loc.update(lp)
loc['cuello'] = mez(loc['cuello'], RZ(-D(12)*g), .6*np.ones(n)); loc['cabeza'] = mez(loc['cabeza'], RZ(-D(18)*g), .6*np.ones(n))
loc, r = cerrar(loc, r, 4, 9); guardar('punetazo', r, loc=loc, fps=30, impacto=12)

# patada: actuacion completa, golpe rapido y rodilla estirada
M, R = captura(B+'/pose4.json', 25.7, 28.0, 'I'); alt = -logm(M['piernaD'])[:, 0]; pk = int(alt.argmax())
t = tramo((pk-20, pk-9, 8), (pk-9, pk, 5), (pk, pk+3, 4), (pk+3, pk+14, 15)); n = len(t); i = np.arange(n); loc = {j: retiempo(M[j], t) for j in M}; r = np.stack([np.interp(t, np.arange(len(R)), R[:, c]) for c in range(3)], 1)
x = logm(loc['rodillaD'])[:, 0]; g = np.exp(-((i-14.2)/2.3)**2); ca = np.exp(-((i-10.5)/2.2)**2); loc['rodillaD'] = RX((x+D(28)*ca)*(1-g)+D(6)*g)
sb = np.exp(-((i-13)/5.)**2); loc['hombroD'] = RY(D(24)*sb)@loc['hombroD']; loc['codoD'] = loc['codoD']@RX(-D(22)*sb)
r -= P0['cadera']; r[:, :2] -= r[0, :2]; loc, r = cerrar(loc, r, 5, 12); guardar('patada', r, loc=loc, fps=30, impacto=14)

# agacharse: la cuclilla del actor (bajada 16.9-17.4 s); los brazos bajan a postura de alerta
M, R = captura(B+'/pose4.json', 16.5, 18.0); k = int(R[:, 2].argmin()); t = np.linspace(max(k-13, 0), k, 14); n = 14; i = np.arange(n); w = suav(i, 0, n-1)
sig = {j: amat(q) for j, q in C['sigilo']['giros'].items()}; q0 = {j: quieto[j][:1] for j in quieto}
pies, yaw, cab = parado(n, sep=(.17, .17), gu=(16, -16)); r = np.interp(t, np.arange(len(R)), R[:, 2]); r = (r-r[0])/(r[-1]-r[0]); r = np.stack([0*r, .03*r, -.014-.30*r], -1); sp = .115+(.17-.115)*w; pies['I'][:, 0] = sp; pies['D'][:, 0] = -sp
P = piernas(r, mez(np.broadcast_to(q0['cadera'], (n, 3, 3)), RX(D(16)*np.ones(n)), w), pies, yaw, cab, D(12)); loc = {j: (P[j] if PA[j] is None else T(P[PA[j]])@P[j]) for j in P}
for j in ALTO:
    fin = sig[j][:1]; m = np.broadcast_to(q0[j], (n, 3, 3)); m = mez(m, retiempo(M[j], t), w) if j in ('espina', 'pecho') else m; loc[j] = mez(m, np.broadcast_to(fin, (n, 3, 3)), w)
guardar('agacharse', r, loc=loc, fps=30, queda=True)

# apuntar: postura del actor (47.6-48.4 s), brazo alineado con la mirada
M, _ = captura(B+'/pose3.json', 47.3, 49.0); t = tramo((4, 16, 9), (16, 22, 4)); n = len(t); w = suav(np.arange(n), 0, 8); loc = {j: mez(np.broadcast_to(q0[j], (n, 3, 3)), retiempo(M[j], t), w) for j in ALTO}
gp = RZ(D(26)*w); loc['espina'] = mez(np.broadcast_to(np.eye(3), (n, 3, 3)), loc['espina'], .4*np.ones(n)); loc['pecho'] = RZ(D(12)*w)@mez(np.broadcast_to(np.eye(3), (n, 3, 3)), loc['pecho'], .4*np.ones(n)); gl = gp@loc['espina']@loc['pecho']
loc['hombroD'] = mez(loc['hombroD'], T(gl)@RZ(D(4)*np.ones(n))@RX(-D(91)*np.ones(n)), w); loc['codoD'] = mez(loc['codoD'], RX(-D(4)*np.ones(n)), w); loc['cuello'] = T(gl)@RZ(D(16)*(1-w*.6)*w); loc['cabeza'] = T(gl@loc['cuello'])@RX(D(3)*w)
pies, yaw, cab = parado(n, sep=(.13, .13), y=(.12, -.12), gu=(38, -2)); r = np.zeros((n, 3)); r[:, 2] = -.014-.03*w; P = piernas(r, gp, pies, yaw, cab, D(6)); loc.update({j: (P[j] if PA[j] is None else T(P[PA[j]])@P[j]) for j in P})
guardar('apuntar', r, loc=loc, fps=30, queda=True)

json.dump(C, open('movimientos.json', 'w'), separators=(',', ':'))
# ------------------------------------------------------------ revision automatica
def mundo(c):
    G = {j: amat(q) for j, q in c['giros'].items()}; R = np.array(c['raiz']); W, GG = {'cadera': R+P0['cadera']}, {'cadera': G['cadera']}
    for j in ORD[1:]: W[j] = W[PA[j]]+np.einsum('nij,j->ni', GG[PA[j]], P0[j]-P0[PA[j]]); GG[j] = GG[PA[j]]@G[j]
    return W, GG
if __name__ == '__main__':
    for k, c in C.items():
        W, GG = mundo(c); so = min(float((W['tobillo'+L][:, None]+np.einsum('nij,kj->nki', GG['tobillo'+L], np.array([[0, .07, -.105], [0, -.105, -.105]])))[..., 2].min()) for L in 'ID')
        brusco = max(np.degrees(N(logm(T(G[:-1])@G[1:]), axis=-1)).max() for G in GG.values()); cierre = max(np.degrees(N(logm(T(G[-1:])@G[:1]), axis=-1)).max() for G in GG.values()) if c['ciclo'] else 0
        print('%-10s cuadros %3d  %.2fs  vel %.2f  suela mas baja %+.3f  giro max/cuadro %4.0f  cierre %3.0f' % (k, c['cuadros'], c['cuadros']/c['fps'], c['vel'], so, brusco, cierre))
    from PIL import Image, ImageDraw
    im = Image.new('RGB', (10*150, len(C)*300), (20, 20, 20)); d = ImageDraw.Draw(im)
    for f, (k, c) in enumerate(C.items()):
        W, GG = mundo(c); d.text((6, f*300+4), k, fill=(255, 255, 255)); y0 = f*300+280; d.line((0, y0, 1500, y0), fill=(80, 80, 80))
        for m, i in enumerate(np.linspace(0, c['cuadros']-1-(c['cuadros']//10 if c['ciclo'] else 0), 10).astype(int)):
            for a, sg, ox in ((1, -1, 85),):
                q = lambda v: (ox+m*150+sg*v[a]*125, y0-v[2]*140)
                for j in ORD[1:]: d.line((*q(W[j][i]), *q(W[PA[j]][i])), fill=(255, 170, 50) if j[-1] == 'D' else (90, 190, 255) if j[-1] == 'I' else (230, 230, 230), width=3)
                for L in 'ID': d.line((*q(W['tobillo'+L][i]+GG['tobillo'+L][i]@[0, .07, -.1]), *q(W['tobillo'+L][i]+GG['tobillo'+L][i]@[0, -.19, -.1])), fill=(180, 180, 180), width=3)
    im.save(sys.argv[2] if len(sys.argv) > 2 else '/dev/null', 'PNG')
