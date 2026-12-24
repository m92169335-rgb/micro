"""Nilo: personaje unico, esculpido a mano con detalle de protagonista (piel pintada punto por punto, cabello por mechones).   uso: python3 nilo.py"""
from gente import *
from gestos import *
from scipy.spatial.transform import Slerp, Rotation
C.update(json.load(open(D_+'/gestos.json'))); rn = np.random.default_rng(7)
X = lambda *p: A3(p); cs = lambda h: A3([int(h[i:i+2], 16) for i in (0, 2, 4)]); EO = lambda s: X(s*.0315, -.0765, 1.6985)
def G(P, c, r): return np.exp(-(((P-A3(c))/A3(r))**2).sum(1))[:, None]
def parpado(P, s, sup):
    """Borde del ojo: almendra con el lagrimal un poco mas bajo."""
    u = np.clip((P[:, 0]*s-.0315)/.0138, -1, 1); return (.0056*np.sqrt(np.clip(1-u**2, 0, 1))*(1-.10*u) if sup else -.0050*np.sqrt(np.clip(1-u**2, 0, 1))*(1+.12*u))+.0007*u
def labios(P):
    x = np.abs(P[:, 0]); return unir(.0022, linea([X(-.0262, -.0745, 1.6318), X(-.0095, -.0895, 1.6362), X(0, -.0910, 1.6349), X(.0095, -.0895, 1.6362), X(.0262, -.0745, 1.6318)], (.0012, .0036, .0033, .0036, .0012)), linea([X(-.0235, -.0765, 1.6296), X(-.008, -.0880, 1.6252), X(.008, -.0880, 1.6252), X(.0235, -.0765, 1.6296)], (.0014, .0048, .0048, .0014)))(P)
def raya(P): return linea([X(-.0268, -.0765, 1.6315), X(-.010, -.0935, 1.6306), X(0, -.0948, 1.6301), X(.010, -.0935, 1.6306), X(.0268, -.0765, 1.6315)], (.0006, .0010, .0011, .0010, .0006))(P)
def rostro():
    f = unir(.034, esf(X(0, .016, 1.728), (.0740, .094, .091)), esf(X(0, -.026, 1.665), (.0590, .060, .062)))
    f = unir(.026, f, linea([X(-.0570, .004, 1.658), X(-.0500, -.014, 1.622), X(-.020, -.056, 1.603), X(.020, -.056, 1.603), X(.0500, -.014, 1.622), X(.0570, .004, 1.658)], (.014, .0165, .0195, .0195, .0165, .014)))
    f = unir(.022, f, esf(X(0, -.050, 1.622), (.036, .034, .028)), *[esf(X(s*.0370, -.050, 1.662), (.0235, .0250, .0230)) for s in (1, -1)])          # mejillas llenas
    f = unir(.018, f, *[linea([X(s*.010, -.0800, 1.7165), X(s*.030, -.0780, 1.7190), X(s*.048, -.0590, 1.7150)], (.0085, .0085, .0075)) for s in (1, -1)]); f = quitar(.015, f, *[esf(X(s*.0315, -.1005, 1.6985), (.0185, .0165, .0115)) for s in (1, -1)])
    f = unir(.010, f, linea([X(0, -.0835, 1.710), X(0, -.0950, 1.690), X(0, -.1060, 1.6705)], (.0078, .0088, .0108))); f = unir(.0055, f, esf(X(0, -.1085, 1.6665), (.0105, .0100, .0092)), *[esf(X(s*.0138, -.0945, 1.6632), (.0066, .0112, .0072), (0, 0, s*-14)) for s in (1, -1)]); f = unir(.004, f, linea([X(0, -.107, 1.6610), X(0, -.0925, 1.6568)], (.0044, .0050)))
    f = quitar(.0022, f, *[esf(X(s*.0076, -.1010, 1.6572), (.0040, .0066, .0040), (0, 0, s*20)) for s in (1, -1)]); f = quitar(.005, f, cap(X(0, -.0925, 1.6530), X(0, -.0940, 1.6440), .0024)); f = unir(.0045, f, labios); f = quitar(.0009, f, raya); f = quitar(.012, f, esf(X(0, -.0915, 1.6120), (.017, .0075, .0045)))
    def orj(s): c = X(s*.0775, .012, 1.688); g = (9, 0, s*24); return unir(.003, quitar(.003, esf(c, (.0078, .0190, .0300), g), esf(c+(s*.0085, -.003, .003), (.0070, .0125, .0205), g)), quitar(.002, esf(c+(s*.0015, -.0015, .001), (.0050, .0110, .0175), g), esf(c+(s*.0065, -.005, .000), (.0050, .0062, .0100), g)), esf(c+(-s*.001, -.007, -.0235), (.0058, .0085, .0095)))
    def ojo(s): c = EO(s); return lambda P: quitar(.0008, esf(c, .0148), lambda Q: np.where((Q[:, 1] < c[1]) & (np.abs(Q[:, 0]-c[0]) < .0138), np.maximum(Q[:, 2]-c[2]-parpado(Q, s, 1), c[2]+parpado(Q, s, 0)-Q[:, 2]), .004))(P)
    def pliegue(P): return np.minimum(*[linea([EO(s)+(s*a, y, z) for a, y, z in ((-.0135, -.0085, .0030), (-.004, -.0140, .0090), (.006, -.0130, .0092), (.0155, -.0060, .0045))], (.0004, .0008, .0008, .0004))(P) for s in (1, -1)])
    cue = unir(.012, cap(X(0, .036, 1.47), X(0, .022, 1.665), .050, .046), *[cap(X(s*.022, -.008, 1.490), X(s*.054, .022, 1.655), .010, .009) for s in (1, -1)], esf(X(0, -.018, 1.570), (.008, .010, .010)))
    return quitar(.0010, unir(.0035, unir(.014, f, cue), unir(0, orj(1), orj(-1)), unir(0, ojo(1), ojo(-1))), pliegue)
def pintar(P):
    c = np.tile(cs('e2b59c'), (len(P), 1)); m = lambda c, k, w: c+(cs(k)-c)*np.clip(w, 0, 1)
    c = m(c, 'd98f7e', .62*sum(G(P, (s*.043, -.056, 1.664), (.020, .03, .017)) for s in (1, -1))+.60*G(P, (0, -.112, 1.666), (.013, .014, .011))+.35*G(P, (0, -.07, 1.597), (.022, .03, .012))); c = m(c, 'dd9480', .55*sum(G(P, (s*.083, .014, 1.682), (.012, .024, .026)) for s in (1, -1)))
    c = m(c, 'b98672', .55*sum(G(P, (s*.030, -.086, 1.6875), (.016, .02, .0055)) for s in (1, -1))+.40*sum(G(P, (s*.030, -.086, 1.7090), (.017, .02, .006)) for s in (1, -1))+.35*sum(G(P, (s*.0165, -.088, 1.665), (.0035, .012, .009)) for s in (1, -1)))
    c = m(c, 'c98f78', .45*np.clip((1.585-P[:, 2:3])/.05, 0, 1)*np.clip((.03-P[:, 1:2])/.04, 0, 1)); l = labios(P); w = np.clip((.0010-l)/.0014, 0, 1)*(P[:, 1] < -.066); c = m(c, 'c07a76', w[:, None]*.85); c = m(c, '8a4446', (np.clip(1-raya(P)/.0016, 0, 1)*(P[:, 1] < -.066))[:, None]*.9)
    for s in (1, -1): q = P-EO(s); b = np.abs(np.where(q[:, 2] > 0, q[:, 2]-parpado(P, s, 1), q[:, 2]-parpado(P, s, 0))); w = np.clip(1-b/.0016, 0, 1)*(np.abs(q[:, 0]) < .0138)*(q[:, 1] < 0)*(np.linalg.norm(q, axis=1) < .0165); c = m(c, 'a8605a', w[:, None]*.55)
    return c+(ruido3(P, 260)*4.5+ruido3(P, 60)*3.5)[:, None]*A3((.7, 1., .9))
def tira(s, V, N_, F, mat, col, cara=0, rig='cabeza', ao=.86):
    V, N_, F = A3(V), A3(N_), np.array(F); g = np.cross(V[F[:, 1]]-V[F[:, 0]], V[F[:, 2]]-V[F[:, 0]]); m = (g*N_[F].sum(1)).sum(1) < 0; F[m] = F[m][:, ::-1]; s.P.append((0, V, F, N_, mat, *s._pesos(V, rig, 4), ao, cara, 0, np.broadcast_to(col, V.shape)))
def ojo_(s, k, K=40, iris=('9aa088', '66736a', '39423f'), solo=False):
    c = EO(k); th = np.concatenate([np.linspace(0, .16, 4), np.linspace(.19, .50, 9), np.linspace(.53, 1.75, 12)]); a = np.arange(K)*2*PI/K; V, Q = [], []
    for t in th: d = np.stack([math.sin(t)*np.cos(a), np.full(K, -math.cos(t)), math.sin(t)*np.sin(a)], 1); r = .0131+.0007*max(0, 1-(t/.52)**2); V.append(c+d*r); fib = .5+.5*np.sin(a*17+3*np.sin(a*5))*np.sin(a*7+1); u = (t-.17)/.33; ir = (cs(iris[0])*(1-u)+cs(iris[1])*u)*(.80+.34*fib[:, None]) if t < .47 else np.tile(cs(iris[2]), (K, 1)); Q.append(np.tile(cs('0a0a0b'), (K, 1)) if t < .175 else ir if t < .515 else np.tile(cs('eee9e4'), (K, 1))*(1-.10*min(1, (t-.5)))+A3((8, -16, -16))*max(0, t-.75))
    n = len(th); F = [(i*K+j, i*K+(j+1) % K, (i+1)*K+j) for i in range(n-1) for j in range(K)]+[(i*K+(j+1) % K, (i+1)*K+(j+1) % K, (i+1)*K+j) for i in range(n-1) for j in range(K)]; V = np.concatenate(V); tira(s, V, (V-c)/np.linalg.norm(V-c, axis=1, keepdims=True), F, 'laca|ffffff', np.concatenate(Q), ao=.95)
    s.dura('cabeza', lambda: lathe('b', [(0, .0004), (.0011, .0002), (.0013, 0)], (0, 0, 0), None, 'luz|ffffff|1.1', seg=10, M=Matrix.Translation(tuple(c+(.0026, -.01405, .0030))) @ rot(80)), lejos=0)
    if solo: return
    # parpado movil y pestanas: suben y bajan juntos
    s.forma(lambda P: np.maximum(quitar(.0002, esf(c, .01455), esf(c, .01365))(P), c[2]+parpado(P, k, 1)-.0004-P[:, 2]), c-.018, c+.018, .0009, 'piel|dba890', (420, 0), ['cabeza'], lejos=False, cara=lambda P: np.full(len(P), 100), col=lambda P: np.tile(cs('dba893'), (len(P), 1)))
    for sup, n, L in ((1, 30, .0072), (0, 20, .0038)):
        V, N_, F = [], [], []
        for u in np.linspace(-.90, .97, n): x = c[0]+k*u*.0138; z = c[2]+parpado(A3([[x, 0, 0]]), k, sup)[0]; r = .0147; y = c[1]-math.sqrt(max(1e-7, r*r-(x-c[0])**2-(z-c[2])**2)); p = X(x, y, z); d = X(k*(.25+.75*u)*.8, -1, .75 if sup else -.55); d /= np.linalg.norm(d); l = L*(.7+.5*max(0, u)); i = len(V); V += [p-(.00035, 0, 0), p+(.00035, 0, 0), p+d*l*.6+(0, 0, 0), p+d*l+(0, 0, l*.35*(1 if sup else -.4))]; N_ += [(0, -.6, .8)]*4; F += [(i, i+1, i+2), (i, i+2, i+3)]
        tira(s, V, N_, F, 'pelo|1c1512', cs('1c1512'), 100 if sup else 0)
def cejas(s, f):
    V, N_, F, Q = [], [], [], []
    for k in (1, -1):
        for i in range(330): u = rn.random()**.9; h = rn.normal()*.0021*(1-.55*u); x = .0125+.0420*u; z = 1.7128+.0070*math.sin(min(1, u*1.35)*PI*.62)-.0035*max(0, u-.62)/.38+h; p = pegar(f, X(k*x, -.13, z)); a = 1.15-1.05*u+rn.normal()*.18-h*70; L = .0072*(1-.25*u)*rn.uniform(.8, 1.2); d = X(k*math.cos(a), .10+.75*u, math.sin(a)); d /= np.linalg.norm(d); g = X(-k*math.sin(a), 0, math.cos(a))*.00062; o = X(0, -.0015, 0); i0 = len(V); V += [p+o*.2-g, p+o*.2+g, p+d*L*.55+o*1.5+g*.8, p+d*L*.55+o*1.5-g*.8, p+d*L+o]; N_ += [(k*.25*u, -1, .25)]*5; F += [(i0, i0+1, i0+2), (i0, i0+2, i0+3), (i0+3, i0+2, i0+4)]; Q += [cs('33271f')*rn.uniform(.75, 1.25)]*5
    tira(s, V, N_, F, 'pelo|33271f', A3(Q))
def pegar(f, p, d=(0, 1, 0)):
    p, d = A3(p), A3(d); t = 0.
    for _ in range(60): t += float(f((p+d*t)[None])[0])*.7
    return p+d*t
def melena(s):
    c0, R0 = X(0, .018, 1.732), A3((.0745, .0945, .0915)); V, N_, F, Q = [], [], [], []
    def mechon(d0, d1, sube, W, o0, o1, curva=0., punta=1., n=9):
        d0, d1 = uni(A3(d0)), uni(A3(d1)); w = math.acos(np.clip(d0@d1, -1, 1)); i0 = len(V); tono = rn.uniform(.74, 1.22); claro = rn.random() < .22
        eje = uni(np.cross(d0, d1)); pts = []
        for t in np.linspace(0, 1, n): d = (math.sin((1-t)*w)*d0+math.sin(t*w)*d1)/math.sin(w); d = uni(d+eje*curva*math.sin(t*PI)); o = o0+(o1-o0)*t+sube*math.sin(min(1, t*1.15)*PI)**.8; pts.append((c0+d*(R0+o), d))
        for j, (p, d) in enumerate(pts):
            t = j/(n-1); q = pts[min(j+1, n-1)][0]-pts[max(j-1, 0)][0]; b = uni(np.cross(q, d)); g = W*(.55+.45*math.sin(min(1, t*2)*PI/2))*(1-max(0, (t-.55)/.45)**1.6*punta*.93)
            for e, h in ((-1, 0), (0, .22), (1, 0)): V.append(p+b*g*e+d*g*h); N_.append(uni(d+b*e*.75)); k = cs('4d3a30')*tono*(.72+.38*math.sin(min(1, t*1.2)*PI)); Q.append(k+(cs('8a7060')-k)*(.30*math.exp(-((t-.38)/.17)**2)*(1.7 if claro else .7)))
        for j in range(n-1):
            for e in (0, 1): a = i0+j*3+e; F.extend([(a, a+1, a+4), (a, a+4, a+3)])
    # dos caidas desde la raya, luego la nuca
    for capa_, nn in ((0, 230), (1, 260), (2, 150)):
        for i in range(nn):
            k = 1 if i % 2 else -1; u = rn.random(); yr = -1.02+1.43*u; d0 = X(.13+k*.05+rn.normal()*.02, yr, 1.02-.30*max(0, -yr-.35)); az_ = math.radians(38+92*u+rn.normal()*5); el = -.42-.10*rn.random()-.10*math.exp(-((u-.05)/.12)**2)+.10*math.exp(-((u-.62)/.16)**2); d1 = X(k*math.sin(az_), -math.cos(az_), el)
            mechon(d0, d1, .0050+.0035*capa_*rn.random(), rn.uniform(.0036, .0068)*(1-.22*capa_), .003+.002*capa_, .004+.004*capa_+.004*rn.random(), curva=k*rn.uniform(-.02, .16)*(1-u))
    for i in range(300): a = rn.uniform(-1, 1); az_ = math.radians(180+a*78); d0 = X(.10+rn.normal()*.12, .30+rn.normal()*.12, 1); el = -.95-.20*rn.random()+.62*abs(a)**2.2; d1 = X(math.sin(az_), -math.cos(az_), el); mechon(d0, d1, .010+.004*rn.random(), rn.uniform(.0040, .0072), .004, .003+.008*rn.random(), curva=rn.normal()*.05)
    for i in range(16): k = 1 if i % 3 else -1; d1 = X(k*rn.uniform(.30, .75), -.86, rn.uniform(-.02, .22)); mechon((.13, -.80, .72), d1, .006, .0011, .003, .004, curva=k*.12, n=8)        # cabellos sueltos en la frente
    tira(s, V, N_, F, 'pelo|4d3a30', A3(Q)); dentro = lambda P: np.maximum(np.maximum(esf(c0, R0+.0035)(P), -esf(X(.004, -.110, 1.668), (.066, .082, .121))(P)), 1.672-.075*np.clip((P[:, 1]-.03)/.06, 0, 1)-P[:, 2])
    s.forma(dentro, (-.1, -.11, 1.58), (.1, .13, 1.84), .0040, 'pelo|2e231d', (900, 260), ['cabeza'], dureza=3)
def nilo():
    s = nuevo('nilo', dict(c1=['e9e6e0'], c2=['2b3240'], piel=['dda88f'], pelo=['4d3a30']), esc=.955); f = rostro()
    s.forma(f, (-.11, -.135, 1.455), (.11, .13, 1.835), .00175, 'piel|e2b59c', (17000, 420), ['cuello', 'cabeza'], dureza=6, cara=lambda P: _quij(P), col=pintar)
    for k in (1, -1): ojo_(s, k)
    s.forma(esf((0, -.072, 1.6305), (.0205, .0125, .0026)), (-.026, -.092, 1.624), (.026, -.05, 1.637), .0018, 'laca|1c0807', (80, 0), ['cabeza'], lejos=False); cejas(s, f); melena(s)
    foto_ = lambda px, py: X((px-715)*.0001465, -.14, 1.6985-(py-860)*.0001465)          # lunares, en su lugar
    for p, d, r in ([(foto_(*q), (0, 1, 0), r) for q, r in (((585, 1030), .0011), ((1018, 1180), .0014), ((808, 588), .0009), ((645, 1545), .0011), ((505, 1058), .0008), ((935, 1322), .0008))]+[(X(-.15, .020, 1.640), (1, 0, 0), .0019), (X(-.15, -.022, 1.655), (1, 0, 0), .0009), (X(.15, -.030, 1.682), (-1, 0, 0), .0013), (X(.15, -.018, 1.676), (-1, 0, 0), .0010), (X(.15, .004, 1.683), (-1, 0, 0), .0010), (X(-.15, .030, 1.545), (1, 0, 0), .0017)]): q = pegar(f, p, d); s.forma(esf(q, r*.95), q-.004, q+.004, .0007, 'piel|6e4030', (40, 0), ['cuello', 'cabeza'], lejos=False, dureza=6)
    botas(s, 'tela|d9d6cf', 'goma_v|f0ede6', alto=.10); pantalon(s, 'tela|@2', (.106, .082, .068), plg=.013, tri=(2200, 130)); camisa(s, 'tela|@1', 1.05, corto=True, mang=(.078, .082, .07), plg=.012, faldon=.12, tri=(4200, 150), escote=lambda P: np.minimum(1.4965+(P[:, 1]-.01)*.12-P[:, 2], cap(X(0, .012, 1.535), X(0, .012, 1.65), .072)(P)))
    s.forma(unir(0, *[brazo(k, (.046, .038, .030)) for k in (1, -1)]), (-.42, -.16, .82), (.42, .16, 1.5), .008, 'piel|@3', (1300, 130), ['hombroI', 'codoI', 'munecaI', 'hombroD', 'codoD', 'munecaD']); manos(s)
    s.dura('pecho', lambda: [ring('cu', .0850, .0098, (0, 0, 0), None, 'tela|f1eeea', seg=48, sec=10, M=Matrix.Translation((0, .010, 1.4975)) @ rot(7) @ Matrix.Diagonal((1, .92, 1.5, 1))), ring('co', .0965, .0008, (0, 0, 0), None, 'tela|c9c5bd', seg=48, sec=5, M=Matrix.Translation((0, .010, 1.4860)) @ rot(7) @ Matrix.Diagonal((1, .92, 1, 1)))]); s.dura('munecaI', lambda: [ring('p', .034, .006, tuple(H['munecaI']+(0, 0, .03)), None, 'goma_v|1c2024', seg=26, sec=8), box('l', (.020, .006, .014), tuple(H['munecaI']+(0, -.036, .03)), None, 'luz|7fe0c8|2', .002)])
    poner_persona(s, TODO+['trota', 'mira', 'saluda', 'escucha']); return s
def _quij(P):
    z = P[:, 2]+.0051; w = np.clip((1.6365-z)/.0013, 0, 1)*np.clip((z-1.560)/.030, 0, 1)*np.clip((.012-P[:, 1])/.05, 0, 1); la = np.clip(1.35-np.abs(P[:, 0])/.042, 0, 1); al = np.clip((1.6365-z)/.016, 0, 1); w = w*(la*(1-al)+al); return np.round(np.where(w > .01, 128+127*w, 0))
if __name__ == '__main__': nilo().exportar()
