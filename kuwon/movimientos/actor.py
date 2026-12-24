"""Pasa el esqueleto de un video (33 puntos por cuadro) a las articulaciones del robot.
uso: python3 actor.py pose.json inicio fin salida.json [pie_apoyo I|D|auto]
Ejes del robot: X izquierda, -Y frente, Z arriba. Sale: cuaterniones (w,x,y,z) por articulacion y posicion de cadera."""
import json, sys, numpy as np
N = np.linalg.norm
def uni(v): return v/np.maximum(N(v, axis=-1, keepdims=True), 1e-9)
REST = {  # posicion en reposo, padre  (igual que robot.py)
 'cadera': ((0, 0, .985), None), 'espina': ((0, 0, 1.10), 'cadera'), 'pecho': ((0, 0, 1.25), 'espina'), 'cuello': ((0, .005, 1.555), 'pecho'), 'cabeza': ((0, 0, 1.591), 'cuello')}
for s, L in ((1, 'I'), (-1, 'D')):
    REST.update({'hombro'+L: ((s*.208, .005, 1.455), 'pecho'), 'codo'+L: ((s*.238, .01, 1.17), 'hombro'+L), 'muneca'+L: ((s*.244, 0, .905), 'codo'+L),
                 'pierna'+L: ((s*.102, 0, .945), 'cadera'), 'rodilla'+L: ((s*.112, -.004, .525), 'pierna'+L), 'tobillo'+L: ((s*.114, .012, .105), 'rodilla'+L)})
ORD = list(REST); P0 = {k: np.array(v[0]) for k, v in REST.items()}

def suave(x, fps, corte):
    """Pasa-bajos sin retraso (ida y vuelta)."""
    k = 1-np.exp(-2*np.pi*corte/fps); y = np.array(x, float)
    for _ in range(2):
        for i in range(1, len(y)): y[i] = y[i-1]+k*(y[i]-y[i-1])
        y = y[::-1].copy()
        for i in range(1, len(y)): y[i] = y[i-1]+k*(y[i]-y[i-1])
        y = y[::-1].copy()
    return y
def base(x, z):
    """Marco con eje z exacto y eje x lo mas cercano posible (columnas = ejes)."""
    z = uni(z); x = uni(x-(x*z).sum(-1, keepdims=True)*z); return np.stack([x, np.cross(z, x), z], -1)
def T(m): return np.swapaxes(m, -1, -2)
def rx(a):
    c, s = np.cos(a), np.sin(a); o, z = np.ones_like(a), np.zeros_like(a)
    return np.stack([np.stack([o, z, z], -1), np.stack([z, c, -s], -1), np.stack([z, s, c], -1)], -2)
def expm(v):
    a = N(v, axis=-1)[..., None, None]; k = uni(v); z = np.zeros(k.shape[:-1])
    K = np.stack([np.stack([z, -k[..., 2], k[..., 1]], -1), np.stack([k[..., 2], z, -k[..., 0]], -1), np.stack([-k[..., 1], k[..., 0], z], -1)], -2)
    return np.eye(3)+np.sin(a)*K+(1-np.cos(a))*(K@K)
def logm(R):
    a = np.arccos(np.clip((np.trace(R, axis1=-2, axis2=-1)-1)/2, -1, 1)); v = np.stack([R[..., 2, 1]-R[..., 1, 2], R[..., 0, 2]-R[..., 2, 0], R[..., 1, 0]-R[..., 0, 1]], -1)
    return uni(v)*a[..., None]
def cuat(R):
    q = logm(R); a = N(q, axis=-1, keepdims=True); q = np.concatenate([np.cos(a/2), uni(q)*np.sin(a/2)], -1)
    for i in range(1, len(q)):
        if (q[i]*q[i-1]).sum() < 0: q[i] *= -1
    return q

def cargar(ruta, t0, t1, fps=30):
    d = json.load(open(ruta)); t = np.array([e['t'] for e in d]); m = (t > t0-.5) & (t < t1+.5)
    W = np.array([e['w'] for e in d])[m]; I2 = np.array([e['p'] for e in d])[m]; vis = I2[:, :, 2]; t = t[m]; I2 = I2[..., :2]*np.array([.75, 1])   # imagen 3:4
    W = np.stack([W[..., 0], W[..., 2], -W[..., 1]], -1)
    n = np.arange(t0, t1, 1/fps); S = np.empty((len(n), 33, 3)); Q = np.empty((len(n), 33, 2))
    for j in range(33):
        ok = vis[:, j] > .35
        if ok.sum() < 4: ok[:] = True
        for c in range(3): S[:, j, c] = np.interp(n, t[ok], W[ok, j, c])
        for c in range(2): Q[:, j, c] = np.interp(n, t[ok], I2[ok, j, c])
    return estirar(S, Q), fps

def estirar(S, Q):
    """Una pierna que apunta a la camara sale doblada en 3D; la altura del pie en la imagen dice cuanto se estiro."""
    esc = np.median([N(Q[i, 11:13].mean(0)-Q[i, 23:25].mean(0)) for i in range(len(Q))])/np.median(N(S[:, 11:13].mean(1)-S[:, 23:25].mean(1), axis=-1))
    for h, k, a, ta, pu in ((23, 25, 27, 29, 31), (24, 26, 28, 30, 32)):
        mu = uni(S[:, k]-S[:, h]); w = np.clip((mu[:, 2]+.75)/.45, 0, 1)*(mu[:, 1] < 0); w = (w*w*(3-2*w))[:, None]
        esp = S[:, a]-S[:, k]; L = np.median(N(esp, axis=-1)); z = np.clip((Q[:, k, 1]-Q[:, a, 1])/(esc*L*1.12), -1, .55); x = np.clip((Q[:, a, 0]-Q[:, k, 0])/(esc*L*1.12), -.35, .35)
        nu = uni(np.stack([x, -np.sqrt(np.maximum(1-z*z-x*x, .0)), z], -1)); viejo = S[:, a].copy(); S[:, a] = S[:, k]+uni(uni(esp)*(1-w)+nu*w)*L
        dm = S[:, a]-viejo; S[:, ta] += dm; S[:, pu] += dm
    return S

def resolver(S, fps, apoyo='auto', nivelar=True):
    lim = {j: 5.5 for j in range(33)}; lim.update({j: 8 for j in (13, 14, 15, 16, 25, 26, 27, 28)}); lim.update({j: 3.5 for j in (0, 7, 8, 29, 30, 31, 32)})
    S = np.stack([suave(S[:, j], fps, lim[j]) for j in range(33)], 1)
    if nivelar:   # corrige la inclinacion de la camara: de pie (primeros y ultimos cuadros) = vertical
        q = np.r_[0:4, len(S)-4:len(S)]; up = uni(((S[q][:, [11, 12]].mean(1)-S[q][:, [27, 28]].mean(1))).mean(0))
        ax = np.cross(up, [0, 0, 1.]); R = expm(uni(ax)*np.arccos(np.clip(up[2], -1, 1))); S = S@R.T
    G = {}; cad, hom = S[:, [23, 24]].mean(1), S[:, [11, 12]].mean(1); tronco = hom-cad
    # mira al frente en promedio
    f = suave(S[:, 11]-S[:, 12], fps, 3); g = suave(S[:, 23]-S[:, 24], fps, 3); y0 = np.arctan2((f+g)[:, 1].mean(), (f+g)[:, 0].mean()); c, s = np.cos(-y0), np.sin(-y0)
    Rz = np.array([[c, -s, 0], [s, c, 0], [0, 0, 1.]]); S = S@Rz.T; f, g, tronco = f@Rz.T, g@Rz.T, tronco@Rz.T
    pech, pel = base(f, tronco), base(g, tronco*.45+np.array([0, 0, .55])*N(tronco, axis=-1, keepdims=True))
    G['cadera'] = pel; G['pecho'] = pech; G['espina'] = pel@expm(logm(T(pel)@pech)*.5)
    # cabeza: nariz contra orejas, limitada
    ore = S[:, 7]-S[:, 8]; fr = S[:, 0]-S[:, [7, 8]].mean(1); ub = uni(np.cross(fr, ore)); ub = ub*np.sign(ub[:, 2:3]+1e-9)
    c = logm(T(pech)@base(ore, ub)); c = c-np.median(c[:6], 0)*np.array([1, .5, .5]); c = suave(c, fps, 3); c *= np.minimum(1, .7/np.maximum(N(c, axis=-1, keepdims=True), 1e-6))
    G['cuello'] = pech@expm(c*.4); G['cabeza'] = pech@expm(c)
    ang = {}
    for L, (h, k, a, e, w, o, ta, pu) in dict(I=(23, 25, 27, 13, 15, 11, 29, 31), D=(24, 26, 28, 14, 16, 12, 30, 32)).items():
        for sup, inf, A, B, C, marco, sg, nom in ((S[:, k]-S[:, h], S[:, a]-S[:, k], 0, 0, 0, pel, 1, ('pierna', 'rodilla')), (S[:, e]-S[:, o], S[:, w]-S[:, e], 0, 0, 0, pech, -1, ('hombro', 'codo'))):
            d, f2 = uni(sup), uni(inf); cr = np.cross(d, f2)*sg; dob = N(cr, axis=-1, keepdims=True)
            ref = marco[..., 0]; ref = ref-(ref*d).sum(-1, keepdims=True)*d     # bisagra: eje del doblez, o lateral si va recto
            cr = np.where((cr*ref).sum(-1, keepdims=True) < 0, -cr*.0+ref*.3, cr) if sg > 0 else cr
            m = np.clip((dob-.15)/.35, 0, 1); m = m*m*(3-2*m)*(1. if sg < 0 else .6); x = suave(uni(cr*m/np.maximum(dob, .05)+uni(ref)*(1-m)), fps, 5)
            g1 = base(x, -d); th = np.arccos(np.clip((d*f2).sum(-1), -1, 1)); th = np.clip(th, 0, 2.45); ang[nom[1]+L] = th*sg
            G[nom[0]+L] = g1; G[nom[1]+L] = g1@rx(th*sg)
        ab = pech@expm(np.tile([0, np.radians(-13 if L == 'I' else 13), 0], (len(S), 1)))@T(pech)   # el robot es mas ancho: brazos un poco afuera
        G['hombro'+L], G['codo'+L] = ab@G['hombro'+L], ab@G['codo'+L]; G['muneca'+L] = G['codo'+L]
        pie = uni(S[:, pu]-S[:, ta]); esp = -G['rodilla'+L][..., 2]; fl = np.pi/2-np.arccos(np.clip((pie*esp).sum(-1), -1, 1))   # + = punta abajo
        G['tobillo'+L] = G['rodilla'+L]@rx(np.clip(suave(fl, fps, 3), -.45, .7))
    # pie de apoyo plano: su orientacion sigue al piso
    def fk(G):
        W = {'cadera': np.zeros((len(S), 3))}
        for j in ORD[1:]:
            p = REST[j][1]; W[j] = W[p]+np.einsum('nij,j->ni', G[p], P0[j]-P0[p])
        return W
    W = fk(G); alt = {L: W['tobillo'+L][:, 2] for L in 'ID'}; dif = suave(alt['D']-alt['I'], fps, 6)
    plano = {'I': 1/(1+np.exp(-(dif+.07)/.02)), 'D': 1/(1+np.exp((dif-.07)/.02))}     # 1 = apoyado
    if apoyo in 'ID' and apoyo != 'auto': plano[apoyo][:] = 1
    for L in 'ID':
        g = G['tobillo'+L]; fx = G['rodilla'+L][..., 0]*np.array([1, 1, 0]); piso = base(fx, np.broadcast_to([0, 0, 1.], fx.shape)); w = plano[L][:, None]
        G['tobillo'+L] = g@expm(logm(T(g)@piso)*w)
    # cadera: el pie mas bajo toca el piso y el de apoyo no resbala
    suela = {L: np.stack([W['tobillo'+L]+np.einsum('nij,j->ni', G['tobillo'+L], np.array(o)) for o in ((0, .07, -.105), (0, -.10, -.105), (0, -.195, -.103))], 1) for L in 'ID'}
    z = -np.minimum(suela['I'][..., 2].min(1), suela['D'][..., 2].min(1)); z = suave(z, fps, 8)
    raiz = np.zeros((len(S), 3)); raiz[:, 2] = z; xy = np.zeros(2); peso = {L: np.clip(1-(suela[L][..., 2].min(1)+z)/.05, 0.001, 1) for L in 'ID'}
    if apoyo in ('I', 'D'): peso = {L: np.full(len(S), 1. if L == apoyo else .0) for L in 'ID'}
    for i in range(1, len(S)):
        v = sum(peso[L][i]*(W['tobillo'+L][i, :2]-W['tobillo'+L][i-1, :2]) for L in 'ID')/(peso['I'][i]+peso['D'][i]); xy = xy-v; raiz[i, :2] = xy
    raiz[:, :2] -= raiz[:3, :2].mean(0)
    loc = {j: cuat(G[j] if REST[j][1] is None else T(G[REST[j][1]])@G[j]) for j in ORD}
    desliza = {L: float(np.ptp((W['tobillo'+L]+raiz)[:, :2], axis=0).max()) for L in 'ID'}
    return dict(fps=fps, cuadros=len(S), raiz=raiz.round(4).tolist(), giros={j: q.round(4).tolist() for j, q in loc.items()}), W, raiz, desliza, ang

if __name__ == '__main__':
    S, fps = cargar(sys.argv[1], float(sys.argv[2]), float(sys.argv[3])); r, W, raiz, desliza, ang = resolver(S, fps, sys.argv[5] if len(sys.argv) > 5 else 'auto')
    json.dump(r, open(sys.argv[4], 'w'), separators=(',', ':'))
    al = W['tobilloD'][:, 2]+raiz[:, 2]; ai = W['tobilloI'][:, 2]+raiz[:, 2]
    print('cuadros', r['cuadros'], 'altura max tobillo D %.2f I %.2f' % (al.max(), ai.max()), 'cadera z', raiz[:, 2].min().round(3), raiz[:, 2].max().round(3), 'deslizamiento', desliza, 'rodillaD max %.0f' % np.degrees(ang['rodillaD'].max()))
