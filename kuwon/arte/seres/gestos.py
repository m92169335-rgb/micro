"""Movimientos de personas y criaturas. Caminar y quieto son los de Claude; platicar usa la actuacion de Miguel."""
from escultor import *
import re; _src = open(os.path.join(D_, '..', '..', 'movimientos', 'clips.py')).read().split('# ------------------------------------------------------------ capturas del actor')[0]
_g = dict(__name__='x'); exec(compile(_src, 'clips', 'exec'), _g); globals().update({k: _g[k] for k in ('RX', 'RY', 'RZ', 'mez', 'suav', 'amat', 'piernas', 'parado', 'andar', 'guardar', 'PA', 'ORD', 'P0', 'C', 'SOL', 'T')}); TT = _g['T']; D = np.radians
HUM = {j: (tuple(P0[j]*((.88 if j[:-1] in ('hombro', 'codo', 'muneca') else 1), 1, 1)), PA[j]) for j in ORD}
def glob(raiz, loc, esq=HUM):
    """rotaciones locales -> globales + posicion"""
    G, W = {}, {}
    for j, (p, q) in esq.items():
        L = loc.get(j, np.broadcast_to(np.eye(3), (len(raiz), 3, 3)))
        if q is None: G[j] = L; W[j] = raiz+A3(p)
        else: G[j] = G[q]@L; W[j] = W[q]+np.einsum('nij,j->ni', G[q], A3(p)-A3(esq[q][0]))
    return G, W
O = lambda n, v=0.: np.full(n, float(v))
def brazos(G, I, D_r, codoI, codoD, tw=(0, 0)):
    """I/D = (adelante, afuera) en grados; codo = doblez; tw gira el antebrazo hacia adentro"""
    for s, L, (a, o), c, w in ((1, 'I', I, codoI, tw[0]), (-1, 'D', D_r, codoD, tw[1])): G['hombro'+L] = G['pecho']@RY(-s*D(o))@RX(-D(a)); G['codo'+L] = G['hombro'+L]@RZ(-s*D(w))@RX(-D(c)); G['muneca'+L] = G['codo'+L]
def torso(G, n, inc=2., gir=0., cab=(0, 0)): G['espina'] = G['cadera']@RX(D(inc*.4)+O(n))@RZ(D(gir)*.4+O(n)); G['pecho'] = G['espina']@RX(D(inc*.6)+O(n))@RZ(D(gir)*.6+O(n)); G['cuello'] = G['pecho']@RX(D(cab[0])*.4-D(inc)*.35+O(n)); G['cabeza'] = G['cuello']@RX(D(cab[0])*.6-D(inc)*.4+O(n))@RZ(D(cab[1])+O(n))
def persona(nom, n, fps=30, baja=.014, inc=2., gir=0., cab=(0, 0), bI=(2, 9), bD=(2, 9), cI=15., cD=15., tw=(0, 0), mece=.012, sep=.115, ciclo=True, pel=0.):
    p = np.arange(n)/n*2*np.pi; pies, yaw, cb = parado(n, sep=(sep, sep)); r = np.zeros((n, 3)); r[:, 0] = mece*np.sin(p); r[:, 2] = -baja; r[:, 1] = pel; G = piernas(r, RZ(D(2)*np.sin(p)), pies, yaw, cb, D(4)); torso(G, n, inc, gir, cab); brazos(G, bI, bD, cI, cD, tw); guardar(nom, r, G, fps=fps, ciclo=ciclo)
def pers():
    """Arma todos los gestos de persona sobre C."""
    n = 120; p = np.arange(n)/n*2*np.pi; s, c = np.sin, np.cos; ab = lambda x: np.clip(x, 0, 1)
    persona('espera', n, bI=(28+s(p), 12), bD=(26+s(p), 13), cI=112, cD=108, tw=(62, 58), inc=1.5+.6*s(2*p), cab=(2, 16*s(p)*np.abs(s(p*.5))), mece=.02)       # brazos cruzados
    persona('trabaja', 90, bI=(38+9*s(p[:90]/.75*1), 12), bD=(40-10*s(2*p[:90]/.75), 10+4*s(p[:90]/.75)), cI=58+8*c(p[:90]/.75), cD=60+12*s(2*p[:90]/.75+.6), tw=(24, 26), inc=11+2*s(p[:90]/.75), cab=(20, 4*s(p[:90]/.75)))
    q = np.arange(80)/80*2*np.pi; persona('siembra', 80, baja=.12, sep=.17, inc=46+9*s(q), bI=(62+10*s(q), 8), bD=(66+14*s(q+.5), 6), cI=22, cD=18+8*s(q), cab=(10, 0), pel=.07)
    q = np.arange(64)/64*2*np.pi; persona('barre', 64, inc=13, gir=15*s(q), bI=(46, 6), bD=(30, 10), cI=44+8*s(q), cD=66-6*s(q), tw=(34, 30), cab=(18, 0), sep=.14)
    q = np.arange(48)/48*2*np.pi; w = suav(np.arange(48), 0, 9)*suav(47-np.arange(48), 0, 9); persona('saluda', 48, ciclo=False, bD=(2+30*w, 9+92*w), cD=15+62*w+16*w*s(4*q), tw=(0, -80*w), cab=(-3*w, 0), inc=2-3*w)
    q = np.arange(100)/100*2*np.pi; persona('ofrece', 100, bI=(20+6*s(q), 16+4*c(q)), bD=(34+16*s(q), 18+8*s(2*q)), cI=66+10*s(q+1), cD=58+18*s(q+.4), tw=(-10, -24), gir=7*s(q), cab=(3+3*s(2*q), 10*s(q)))
    persona('mira', n, bI=(4, 9), bD=(4, 9), inc=-3, cab=(-24+2*s(p), 14*s(p)))
    persona('platica2', n, bI=(24+14*ab(s(p)), 14), bD=(16+20*ab(s(p+2.4))+5*s(3*p), 13+5*s(2*p)), cI=48+26*ab(s(p))+7*s(4*p), cD=40+36*ab(s(p+2.4)), tw=(14, 10), gir=5*s(p), cab=(3*s(3*p), 8*s(p+.7)), mece=.018)
    persona('escucha', n, bI=(6, 9), bD=(8, 9), cI=26, cD=30, tw=(16, 18), cab=(4+3.5*s(3*p)*ab(s(p)), 5*s(p)), mece=.02)
    # sentado: cadera a .46 m, pies al frente
    for nom, ex in (('sentado', 0), ('sentado2', 1)):
        r = np.zeros((n, 3)); r[:, 2] = .50-P0['cadera'][2]; pies = {L: np.tile([k*.125, -.40-.04*k*ex, SOL], (n, 1)) for k, L in ((1, 'I'), (-1, 'D'))}; G = piernas(r, RX(D(-4)+O(n)), pies, {L: O(n, D(k*7)) for k, L in ((1, 'I'), (-1, 'D'))}, {L: O(n) for L in 'ID'}, D(7)); torso(G, n, 13+1.2*s(p)+9*ex, 4*s(p)*ex, (4+3*s(2*p)*ex, 15*s(p)*(1-ex))); brazos(G, (26, 7), (24+ex*26*ab(s(p)), 7), 52, 54+ex*22*ab(s(p)), (20, 20)); guardar(nom, r, G, ciclo=True)
    r = np.zeros((n, 3)); r[:, 2] = .14-P0['cadera'][2]; pies = {L: np.tile([-k*.05, -.30-.05*k, SOL-.02], (n, 1)) for k, L in ((1, 'I'), (-1, 'D'))}; G = piernas(r, RX(D(-6)+O(n)), pies, {L: O(n, D(k*50)) for k, L in ((1, 'I'), (-1, 'D'))}, {L: O(n) for L in 'ID'}, D(62)); torso(G, n, 15+1.4*s(p), 5*s(p), (2+2*s(2*p), 14*s(p))); brazos(G, (28, 14), (26+18*ab(s(p)), 14), 56, 58+22*ab(s(p)), (24, 24)); guardar('piso', r, G, ciclo=True)
    andar('lento', 1.30, .62, .66, .055, .045, .012, 9, D(14), D(20), D(4), .4, mira=3)
    andar('carga', 1.12, .70, .63, .075, .050, .014, 3, D(2), D(82), D(3), .5); andar('trota', .72, .80, .42, .16, .05, .03, 10, D(36), D(78), D(7), 1.1, mira=-3)
def capturas(ruta, tramos):
    """Gestos de brazos del actor, sobre piernas quietas."""
    from actor import cargar, resolver
    for nom, vid, a, b in tramos:
        S, fps = cargar(f'{ruta}/pose{vid}.json', a, b); r = resolver(S, fps, 'auto')[0]; Lc = {j: amat(q) for j, q in r['giros'].items()}; n = len(Lc['pecho']); i = np.arange(n); w = suav(i, 0, 10)*suav(n-1-i, 0, 10); q0 = {j: amat(q) for j, q in C['quieto']['giros'].items()}; loc = {}
        for j in q0:
            base = q0[j][np.arange(n) % len(q0[j])]; k = .9 if j[:-1] in ('hombro', 'codo') else .45 if j in ('espina', 'pecho', 'cuello', 'cabeza') else 0; loc[j] = mez(base, Lc[j], w*k) if k else base
        guardar(nom, np.array(C['quieto']['raiz'])[np.arange(n) % 120], loc=loc, fps=fps, ciclo=True)
def poner_persona(ser, nombres):
    for k in nombres: c = C[k]; G, W = glob(np.array(c['raiz']), {j: amat(q) for j, q in c['giros'].items()}, ser.esq_h if hasattr(ser, 'esq_h') else ser.esq); ser.clip(k, G, W, c['fps'], c['ciclo'], c['vel'])

# ---------- criaturas: patas de dos huesos hacia un punto del piso
uni = lambda v: v/np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)
def _marco(d, polo): z = uni(d); x = uni(np.cross(np.broadcast_to(polo, z.shape), z)); return np.stack([x, np.cross(z, x), z], -1)
def pata(h, meta, a, b, c, polo):
    """a,b,c = reposo de cadera, rodilla y tobillo. Devuelve giros globales de los dos huesos."""
    a, b, c, polo = map(A3, (a, b, c, polo)); la, lb = np.linalg.norm(b-a), np.linalg.norm(c-b); v = meta-h; d = np.clip(np.linalg.norm(v, axis=1), abs(la-lb)+.002, (la+lb)*.999); u = uni(v); lado = uni(polo-u*(u@polo)[:, None]); al = np.arccos(np.clip((la*la+d*d-lb*lb)/(2*la*d), -1, 1))[:, None]; k = h+(u*np.cos(al)+lado*np.sin(al))*la; t = h+u*d[:, None]
    nr = uni(np.cross(b-a, c-b)) ; np_ = uni(np.cross(k-h, t-k)); sg = np.sign((np_*nr).sum(-1).mean()) or 1; F = lambda d_, nn: np.stack([uni(d_), np.broadcast_to(nn, d_.shape), np.cross(uni(d_), np.broadcast_to(nn, d_.shape))], -1)
    return F(k-h, np_)@F((b-a)[None], nr).transpose(0, 2, 1), F(t-k, np_)@F((c-b)[None], nr).transpose(0, 2, 1)
def bicho(ser, nom, n, raiz, loc, patas, fps=30, ciclo=True, vel=0.):
    """patas: {(muslo, canilla, pie): (posicion del pie n x 3, giro del pie n x 3 x 3, polo)}; el 'pie' es la articulacion del tobillo"""
    G, W = glob(raiz, loc, ser.esq); E = {j: ser.esq[j][0] for j in ser.J}
    for (a, b, c), (pt, R, polo) in patas.items():
        pa = ser.esq[a][1]; h = W[pa]+np.einsum('nij,j->ni', G[pa], E[a]-E[pa]); G[a], G[b] = pata(h, pt, E[a], E[b], E[c], polo); G[c] = R; W[a] = h; W[b] = h+np.einsum('nij,j->ni', G[a], E[b]-E[a]); W[c] = W[b]+np.einsum('nij,j->ni', G[b], E[c]-E[b])
        for j, (p, q) in ser.esq.items():
            if q == c: G[j] = G[c]; W[j] = W[c]+np.einsum('nij,j->ni', G[c], E[j]-E[c])
    ser.clip(nom, G, W, fps, ciclo, vel)
def pisada(n, fase, duty, largo, alza, reposo, suelta=22, dir=(0, -1, 0)):
    """Trayectoria del tobillo: apoya, empuja, vuela."""
    p = (np.arange(n)/n+fase) % 1; ap = p < duty; u = p/duty; v = (p-duty)/(1-duty); e = v-np.sin(2*np.pi*v)/(2*np.pi)*.8; x = np.where(ap, .5-u, -.5+e)*largo; z = np.where(ap, 0, alza*np.sin(np.pi*np.clip(v, 0, 1)**.85)); c = np.where(ap, D(suelta)*suav(u, .7, 1), D(suelta)*(1-suav(v, .1, .9))); return A3(reposo)+x[:, None]*A3(dir)+z[:, None]*A3((0, 0, 1)), RX(c)
