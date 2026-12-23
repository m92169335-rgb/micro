# Diez personas esculpidas en Blender. Uso: python m_personas.py <carpeta de salida> <0-9|foto> ; luego junta_personas.py
# Z arriba, +X adelante, +Y izquierda. Cada prenda es una superficie propia, así los bordes quedan limpios.
import sys, json, base64, math, numpy as np, bpy, bmesh, random
from skimage.measure import marching_cubes
from mathutils import Vector
from mathutils.bvhtree import BVHTree
A = np.array
PIEL, PELO, ARRIBA, ABAJO, ZAPATO, ACENTO, BLANCO, NEGRO, IRIS, LABIO, METAL, EXTRA, CUADROS = range(13)
def lon(v): return np.sqrt((v*v).sum(-1))
def eli(p, c, r, ry=0): # elipsoide; ry gira en el plano x-z (grados)
    q = p-A(c); r = A(r, float)
    if ry: a = math.radians(ry); q = np.stack([q[..., 0]*math.cos(a)+q[..., 2]*math.sin(a), q[..., 1], -q[..., 0]*math.sin(a)+q[..., 2]*math.cos(a)], -1)
    k0 = lon(q/r); k1 = lon(q/(r*r)); return k0*(k0-1)/np.maximum(k1, 1e-9)
def cono(p, a, b, ra, rb):
    a, b = A(a, float), A(b, float); d = b-a; t = np.clip(((p-a)@d)/(d@d), 0, 1); return lon(p-a-t[..., None]*d)-(ra+(rb-ra)*t)
def curva(p, L, k=0):
    d = None
    for (a, ra), (b, rb) in zip(L, L[1:]): e = cono(p, a, b, ra, rb); d = e if d is None else np.minimum(d, e) if not k else smin(d, e, k)
    return d
def caja(p, c, t, r=.004, rz=0, ry=0):
    q = p-A(c)
    if rz: a = math.radians(rz); q = np.stack([q[..., 0]*math.cos(a)+q[..., 1]*math.sin(a), -q[..., 0]*math.sin(a)+q[..., 1]*math.cos(a), q[..., 2]], -1)
    if ry: a = math.radians(ry); q = np.stack([q[..., 0]*math.cos(a)+q[..., 2]*math.sin(a), q[..., 1], -q[..., 0]*math.sin(a)+q[..., 2]*math.cos(a)], -1)
    q = np.abs(q)-A(t, float)/2+r; return lon(np.maximum(q, 0))+np.minimum(q.max(-1), 0)-r
def smin(a, b, k): h = np.maximum(k-np.abs(a-b), 0)/k; return np.minimum(a, b)-h*h*k*.25
def smax(a, b, k): return -smin(-a, -b, k)
def une(*L, k=.02):
    d = L[0]
    for e in L[1:]: d = smin(d, e, k)
    return d
def par(p): q = p.copy(); q[..., 1] = np.abs(q[..., 1]); return q
def suave(a, b, x): t = np.clip((x-a)/(b-a), 0, 1); return t*t*(3-2*t)
def pliegue(p, f=1, s=0): x, y, z = p[..., 0], p[..., 1], p[..., 2]; return (np.sin(z*46*f+np.sin(y*19+s)*1.7+x*17)+.6*np.sin(z*83*f-y*31+x*27+s*2)+.5*np.sin((x+y)*38+z*21+s))/2.1
# ---------- cuerpo ----------
class Cuerpo:
    def __init__(s, sexo='h', hom=1, pecho=1, cint=1, cad=1, brazo=1, pierna=1, panza=0, cara=1, quij=1, nariz=1, labio=1, ojo=1, edad=0, cuello=1, ceja=1, rasgo=0):
        s.__dict__.update(locals()); s.m = sexo == 'm'; s.hx = .152*hom*(.9 if s.m else 1)
    def torso(s, p):
        m = s.m; w = s.cint*(.86 if m else 1); q = par(p)
        d = une(eli(p, (-.002, 0, 1.31), (.094*s.pecho, .128*s.hom*(.92 if m else 1), .15)), eli(p, (.004, 0, 1.12), (.078*w, .102*w, .16)), eli(p, (-.004, 0, .945), (.094*s.cad, .128*s.cad*(1.06 if m else 1), .1)), k=.08)
        d = smin(d, cono(q, (-.014, .02, 1.472), (-.008, s.hx-.004, 1.402), .034, .041), .05)
        if m: d = smin(d, eli(q, (.078, .062, 1.285), (.05, .056, .055)), .045)
        else: d = smin(d, eli(q, (.066, .062, 1.335), (.045, .072, .05)), .05)
        if s.panza: d = smin(d, eli(p, (.045, 0, 1.08), (.11*s.panza, .135*s.panza, .15)), .08)
        return d
    def codo(s): return (-.016, s.hx+.036, 1.14)
    def mun(s): return (.022, s.hx+.05, .905)
    def brazo_(s, p, e=0, puno=None):
        q = par(p); b = s.brazo*(.82 if s.m else 1); h = (-.008, s.hx+.006, 1.392)
        return une(cono(q, h, s.codo(), .044*b+e, .034*b+e), cono(q, s.codo(), s.mun(), .035*b+e, (.0255*b+e) if puno is None else puno), k=.02)
    def pierna_(s, p, e=0, bajo=None):
        q = par(p); b = s.pierna; r = .033*b+e if bajo is None else bajo
        return une(cono(q, (-.004, .083, .9), (.008, .092, .49), .073*b+e, .048*b+e), cono(q, (.008, .092, .49), (-.012, .096, .1), .048*b+e, r), k=.03) if bajo is not None else une(cono(q, (-.004, .083, .9), (.008, .092, .49), .073*b+e, .046*b+e), cono(q, (.004, .092, .49), (-.012, .096, .09), .043*b+e, r), eli(q, (-.02, .094, .36), (.041*b+e, .041*b+e, .12)), k=.03)
    def mano(s, p):
        q = par(p); x, y, z = s.mun(); g = .88 if s.m else 1; P = lambda a, b, c: (x+a*g, y+b*g, z+c*g)
        d = une(cono(q, P(-.004, 0, .03), P(.004, .001, -.03), .026*g, .024*g), caja(q, P(.01, .002, -.062), (.074*g, .026*g, .075*g), .012), k=.02)
        for i, (a, L) in enumerate(((.038, .066), (.017, .074), (-.004, .069), (-.024, .054))):
            r = .0088*g; k1 = P(a, .003, -.092); k2 = P(a+.004, -.004, -.092-L*.5); k3 = P(a+.004, -.018, -.092-L*.96); d = smin(d, np.minimum(cono(q, k1, k2, r*1.08, r), cono(q, k2, k3, r, r*.82)), .006)
        return smin(d, np.minimum(cono(q, P(.034, -.002, -.034), P(.058, -.012, -.07), .0135*g, .0105*g), cono(q, P(.058, -.012, -.07), P(.06, -.018, -.096), .0105*g, .0088*g)), .012)
    # ---------- cabeza ----------
    def craneo(s, p, e=0): return eli(p, (-.014, 0, 1.69), (.098+e, .0775+e, .088+e))
    def cabeza(s, p):
        q = par(p); m = s.m; c, j = s.cara, s.quij*(.88 if m else 1)
        d = une(s.craneo(p), eli(p, (.022, 0, 1.628), (.068, .0635*c, .086)), k=.045)
        d = smin(d, eli(p, (.034, 0, 1.572), (.05, .049*j*c, .036)), .034); d = smin(d, eli(p, (.077, 0, 1.549), (.017, .02*j, .0145)), .026)
        d = smin(d, eli(q, (.054, .041*c, 1.624), (.026, .0225, .02)), .026); d = smin(d, cono(q, (.0815, .01, 1.673), (.063, .05, 1.673), .0105*(1.0 if m else 1.25), .009), .022)
        d = smax(d, -eli(q, (.099, .0325, 1.6515), (.018, .0205, .0145)), .013)
        d = smin(d, eli(p, (.071, 0, 1.584), (.0275, .029, .021)), .018)
        n = s.nariz; d = smin(d, cono(p, (.084, 0, 1.664), (.1035+.004*n, 0, 1.622), .0068, .0092*n), .014); d = smin(d, eli(p, (.1065+.004*n, 0, 1.6165), (.0125*n, .0112*n, .0102*n)), .008); d = smin(d, eli(q, (.0975, .0125*n, 1.6125), (.0105, .0068*n, .0075)), .006)
        d = smax(d, -eli(q, (.1055, .0068*n, 1.6055), (.0052, .0036, .004)), .003); d = smax(d, -cono(p, (.107, 0, 1.6035), (.103, 0, 1.592), .0025, .003), .005)
        o = eli(q, (-.012, .0805, 1.643), (.0185, .0085, .0315), -12); o = smax(o, -eli(q, (-.008, .0895, 1.646), (.0105, .0065, .0205), -12), .004); d = smin(d, o, .007)
        if s.edad: # surcos y bolsas
            d = smax(d, -curva(q, [((.094, .02, 1.613), .002), ((.09, .033, 1.594), .003), ((.082, .036, 1.578), .0015)]), .008*s.edad); d = smax(d, -cono(q, (.0905, .02, 1.6345), (.079, .046, 1.634), .0014, .001), .006); d = d-.0012*s.edad*np.exp(-((p[..., 2]-1.705)/.016)**2)*np.sin(p[..., 2]*900)*suave(.05, .08, p[..., 0])
        # párpados
        R = lon(q-A(s.OJ)); u = (q[..., 1]-s.OJ[1])/.0155; zz = q[..., 2]-s.OJ[2]-.0012*u; ab = 1.1*s.ojo*np.maximum(1-u*u, 0); cas = np.abs(R-.0148)-.0016; up = smax(cas, (.0068*ab-zz), .0015); lo = smax(cas, (zz+.0056*ab), .0015); fr = -(q[..., 0]-s.OJ[0]-.002); d = smin(d, smax(np.minimum(up, lo), fr, .002), .0045)
        cu = .0475*s.cuello*(.84 if m else 1); return smin(d, cono(p, (-.02, 0, 1.44), (-.012, 0, 1.57), cu*1.06, cu*.97), .024)
    OJ = (.0715, .0325, 1.6505)
    def globo(s, p): return lon(par(p)-A(s.OJ))-.0143
    def labios(s, p):
        g = s.labio*(1.15 if s.m else 1); y, z = np.abs(p[..., 1])/.0265, p[..., 2]-1.5815-.0046*(p[..., 1]/.0265)**2; k = np.maximum(1-y*y, 0); arr = .0066*g*k**.75*(1-.16*np.exp(-(y/.16)**2)); aba = -.0078*g*k**.6
        d2 = np.maximum(np.maximum(z-arr, aba-z)*.8, (y-1)*.0265); gr = .0008+.0024*g*np.sqrt(np.clip(np.minimum(arr-z, z-aba)/.004, 0, 1))-.0026*np.exp(-(z/.0011)**2); return np.maximum(s.cabeza(p)-gr, d2)
    def ceja_(s, p): y, z = np.abs(p[..., 1]), p[..., 2]; u = (y-.0125)/.041; m = 1.6748+.0062*np.sin(np.clip(u, 0, 1)*2.7); g = .0038*s.ceja*(1 if not s.m else .72)*(1-.72*np.clip(u, 0, 1)**1.6); return np.maximum(s.cabeza(p)-.0016*s.ceja, np.maximum(np.abs(z-m)-g-.0005*np.sin(y*1500+z*900), np.maximum(-u, u-1)*.041)*.8)
    def pestana(s, p): # línea del párpado de arriba
        q = par(p); g = [(-.95, .001), (-.5, .0068), (0, .0082), (.5, .0072), (1.02, .0022)]; L = []
        for u, h in g: y = u*.0152; x = math.sqrt(max(.0163**2-y*y-h*h, 1e-6)); L.append(((s.OJ[0]+x, s.OJ[1]+y, s.OJ[2]+h*s.ojo*.86+.0012*u), .0013 if s.m else .0008))
        return curva(q, L)
# ---------- pelo ----------
def hebra(p, n=1, a=.0011): x, y, z = p[..., 0], p[..., 1], p[..., 2]; t = np.arctan2(y, z-1.62); return a*(np.sin(t*44*n+np.sin(x*24)*1.6)+.6*np.sin(t*83*n+x*30))
def cara_libre(p, zf=1.712, an=.062, ba=1.6): # hueco de la cara
    return smin(eli(p, (.108, 0, zf-.07), (.082, an, .072)), eli(p, (.09, 0, ba-.03), (.088, an+.008, .09)), .03)
def pelo(c, p, est):
    x, y, z = p[..., 0], p[..., 1], p[..., 2]; q = par(p)
    ore = eli(q, (.0, .087, 1.636), (.026, .03, .036))
    if est in ('corto', 'lado', 'canoso', 'rapado', 'rizo', 'bajo', 'moderno'):
        e = dict(bajo=.009, corto=.012, lado=.014, canoso=.009, rapado=.0045, rizo=.02, moderno=.0055)[est]; d = c.craneo(p, e); d = smin(d, eli(p, (-.045, 0, 1.645), (.062, .068+e*.4, .066)), .03)
        d = smax(d, -cara_libre(p, 1.722 if est == 'canoso' else 1.712, .066), .008); d = smax(d, -ore, .006); d = smax(d, 1.585+.25*np.maximum(x+.07, 0)-z, .01)
        if est == 'corto': d = smin(d, eli(p, (.05, 0, 1.757), (.05, .062, .022), 14), .022)
        if est == 'lado': d = smin(d, une(eli(p, (.048, -.018, 1.762), (.05, .05, .024), 12), eli(p, (.02, .044, 1.755), (.06, .032, .022)), k=.012), .014); d = smax(d, -cono(p, (.085, .03, 1.765), (-.02, .036, 1.792), .003, .002), .006)
        if est == 'moderno': # lados cortos y arriba más largo, peinado hacia un lado
            u = smin(eli(p, (.018, .004, 1.752), (.087, .061, .034), 7), eli(p, (.066, -.008, 1.772), (.034, .05, .021), 22), .016); s_ = y*120+x*70+np.sin(x*31+y*24)*2.6; u = u-.0026*np.sin(s_)-.0016*np.sin(s_*2.3+z*90)-.001*np.sin(x*260-y*310); return smin(d-.0006*np.sin(np.arctan2(y, z-1.62)*150+x*60), smax(u, 1.728-z-.12*x, .004), .006)
        if est == 'rizo': d = d+.005*(np.sin(x*150)*np.sin(y*150+1)*np.sin(z*150+2))-.002
        return d-(0 if est in ('rapado', 'rizo') else hebra(p))
    if est == 'bob': d = une(c.craneo(p, .015), eli(p, (-.028, 0, 1.63), (.09, .098, .1)), k=.03); d = smax(d, 1.548+.12*x-z, .012); d = smax(d, -cara_libre(p, 1.703, .058, 1.6), .006); f = eli(p, (.045, 0, 1.735), (.058, .066, .04)); d = smin(d, smax(f, 1.696-z+.25*np.abs(y), .006), .01); return smax(d, -eli(p, (.0, 0, 1.52), (.08, .06, .075)), .01)-hebra(p, 1, .001)
    if est == 'largo':
        d = une(c.craneo(p, .014), eli(p, (-.05, 0, 1.6), (.058, .088, .12)), eli(p, (-.085, 0, 1.43), (.034, .1, .15)), k=.05); lad = une(eli(q, (.012, .078, 1.655), (.046, .02, .075), -8), eli(q, (-.004, .092, 1.53), (.036, .021, .1), 6), eli(q, (.03, .098, 1.4), (.024, .024, .085), -12), k=.045); d = smin(d, lad, .035)
        d = smax(d, -cara_libre(p, 1.724, .06), .01); d = smax(d, -cono(p, (.09, .018, 1.765), (-.03, .022, 1.795), .0025, .0015), .006); d = smax(d, -eli(p, (-.004, 0, 1.45), (.06, .076, .11)), .012); on = np.sin(z*38+np.abs(y)*22)*suave(1.62, 1.46, z); ang = np.arctan2(y, -x-.0); return d+.0035*on-.0016*np.sin(ang*30+z*14)*suave(1.75, 1.6, z)
    if est in ('cola', 'chongo'):
        d = c.craneo(p, .009); d = smin(d, eli(p, (-.05, 0, 1.65), (.056, .068, .062)), .03); d = smax(d, -cara_libre(p, 1.716, .064), .008); d = smax(d, -ore, .006); d = smax(d, 1.592-.35*x-z-.03, .01)
        if est == 'cola': d = smin(d, curva(p, [((-.105, 0, 1.725), .02), ((-.15, 0, 1.715), .029), ((-.172, 0, 1.62), .031), ((-.155, 0, 1.5), .012)], .03), .012)
        else: d = smin(d, eli(p, (-.112, 0, 1.735), (.04, .046, .042)), .01)+.0012*np.sin(lon(p-A((-.112, 0, 1.735)))*500)*suave(-.06, -.09, x)
        d = smin(d, cono(q, (.05, .066, 1.7), (.052, .076, 1.63), .006, .0025), .01); return d-hebra(p, 1, .0009)
def barba(c, p, largo=.012):
    q = par(p); d = c.cabeza(p)-largo; z, x = p[..., 2], p[..., 0]; d = smin(d, eli(p, (.07, 0, 1.54), (.03, .036, .03+largo)), .02); d = smax(d, -eli(p, (.103, 0, 1.585), (.03, .023, .0095)), .004); d = smax(d, z-(1.578+.55*np.maximum(q[..., 1]-.03, 0)+.0), .008)
    d = smax(d, -x-.004, .008); d = smax(d, 1.515+.3*np.abs(p[..., 1])-z, .02); return smin(d, bigote(p, 1), .008)+.0014*(np.sin(p[..., 1]*420+z*160)+np.sin(z*300-p[..., 1]*200))
def bigote(p, k=1): q = par(p); return curva(q, [((.102, .001, 1.5985), .0052*k), ((.0985, .012, 1.5975), .0066*k), ((.086, .027, 1.588), .0048*k), ((.079, .034, 1.58), .002)])+.0007*np.sin(p[..., 1]*900+p[..., 2]*300)
# ---------- malla ----------
class Obra:
    def __init__(s, c): s.c, s.P = c, []
    def pon(s, f, zona, caja_, h=.008, caras=600, tipo=None, sua=.0, tapa=None): s.P.append(dict(f=f, z=zona, b=caja_, h=h, n=caras, t=tipo)); return f
    def malla(s, d):
        lo, hi = A(d['b'][0], float), A(d['b'][1], float); h = d['h']; n = np.ceil((hi-lo)/h).astype(int)+1; g = np.stack(np.meshgrid(*[lo[i]+h*np.arange(n[i]) for i in range(3)], indexing='ij'), -1); v = d['f'](g.reshape(-1, 3)).reshape(n)
        V, F, _, _ = marching_cubes(v, 0, spacing=(h,)*3); return V+lo, F[:, ::-1]
def decima(V, F, n):
    me = bpy.data.meshes.new('m'); me.from_pydata(V.tolist(), [], F.tolist()); ob = bpy.data.objects.new('m', me); bpy.context.scene.collection.objects.link(ob); m = ob.modifiers.new('s', 'SMOOTH'); m.factor = .4; m.iterations = 2; m = ob.modifiers.new('d', 'DECIMATE'); m.ratio = min(1, n/len(F)); m.use_collapse_triangulate = True
    e = ob.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); e.calc_loop_triangles(); W = A([v.co[:] for v in e.vertices]); G = A([t.vertices[:] for t in e.loop_triangles]); bpy.data.objects.remove(ob); return W, G
def normales(f, V, e=.0012): N = np.stack([f(V+A(d)*e)-f(V-A(d)*e) for d in np.eye(3)], -1); return N/np.maximum(lon(N), 1e-9)[:, None]
CAD, TOR, CAB, BRD, BRI, AND, ANI, PID, PII, PAD, PAI = range(11)
def pesos(c, V, tipo):
    n = len(V); W = np.zeros((n, 11)); x, y, z = V.T; iz = y > 0; Q = par(V)
    if tipo == 'cabeza': k = suave(1.47, 1.535, z); W[:, CAB] = k; W[:, TOR] = 1-k; return W
    if tipo == 'pelo': k = suave(1.36, 1.6, z); W[:, CAB] = np.where(z > 1.6, 1, k); W[:, TOR] = 1-W[:, CAB]; return W
    if tipo == 'torso': k = suave(.86, 1.0, z); W[:, TOR] = k; W[:, CAD] = 1-k; return W
    b = np.zeros(n)
    if tipo in ('todo', 'arriba', 'brazo'): dA, dT = c.brazo_(V), c.torso(V); b = suave(-.03, .035, dT-dA+(np.abs(y)-c.hx)*.45) if tipo != 'brazo' else np.ones(n); b = np.where(np.abs(y) < c.hx*.55, 0, b)
    an = suave(1.195, 1.105, z); 
    for k, a, m in ((BRI, ANI, iz), (BRD, AND, ~iz)): W[:, k] = b*m*(1-an); W[:, a] = b*m*an
    r = 1-b
    if tipo == 'falda':
        k = suave(.95, .6, z)*.8; s = suave(-.07, .07, y); W[:, PII] = k*s; W[:, PID] = k*(1-s); t = suave(.9, 1.04, z); W[:, TOR] = (1-k)*t; W[:, CAD] = (1-k)*(1-t); return W
    l = suave(.93, .8, z)*(tipo in ('todo', 'abajo')); kn = suave(.55, .43, z)
    for k, a, m in ((PII, PAI, iz), (PID, PAD, ~iz)): W[:, k] += r*l*m*(1-kn); W[:, a] += r*l*m*kn
    q = r*(1-l); t = suave(.88, 1.02, z); W[:, TOR] += q*t; W[:, CAD] += q*(1-t); return W/W.sum(1, keepdims=True)
CZ = ((-.15, -.115, 1.43), (.14, .115, 1.8))
def base(o, est, largos=1):
    c = o.c; o.pon(c.cabeza, PIEL, CZ, .0036, 3600, 'cabeza'); o.pon(c.globo, BLANCO, ((.05, -.06, 1.63), (.1, .06, 1.67)), .0028, 260, 'cabeza')
    iri = lambda r, a: (lambda p: smax(np.abs(lon(par(p)-A(c.OJ))-.0143-a)-.0006, lon(par(p)[..., 1:]-A((c.OJ[1]-.0006, c.OJ[2]+.0004)))-r, .0004)+(p[..., 0] < c.OJ[0])*.01)
    o.pon(iri(.0066, .0003), IRIS, ((.08, -.045, 1.64), (.092, .045, 1.661)), .0012, 200, 'cabeza'); o.pon(iri(.0031, .0008), NEGRO, ((.082, -.04, 1.644), (.092, .04, 1.657)), .0008, 100, 'cabeza')
    o.pon(lambda p: lon(par(p)-A((c.OJ[0]+.0146, c.OJ[1]+.0018, c.OJ[2]+.003)))-.0011, BLANCO, ((.08, -.04, 1.648), (.092, .04, 1.659)), .0006, 40, 'cabeza')
    o.pon(c.labios, LABIO, ((.07, -.03, 1.57), (.105, .03, 1.596)), .0014, 420, 'cabeza'); o.pon(c.ceja_, PELO, ((.06, -.058, 1.66), (.1, .058, 1.683)), .0014, 260, 'cabeza'); o.pon(c.pestana, NEGRO, ((.06, -.055, 1.645), (.095, .055, 1.665)), .0008, 220, 'cabeza')
    if est: o.pon(lambda p: pelo(c, p, est), PELO, ((-.215, -.14, 1.26), (.12, .14, 1.82)), .0045 if est != 'moderno' else .0029, 3000, 'pelo')
    h = c.hx+.05; o.pon(c.mano, PIEL, ((-.03, -h-.045, .73), (.1, h+.045, .97)), .0042, 1700, 'brazo')
def pantalon(o, zona=ABAJO, e=.012, bajo=.058, seg=1500):
    c = o.c; f = lambda p: smax(smin(smax(c.torso(p)-e*.8, p[..., 2]-1.02, .006), c.pierna_(p, e, bajo), .03)-.0042*pliegue(p, 1)*(suave(.25, .1, p[..., 2])+suave(.12, 0, np.abs(p[..., 2]-.5))*.8+suave(.1, 0, np.abs(p[..., 2]-.86))*.6), .055-p[..., 2], .004); o.pon(f, zona, ((-.19, -.24, .04), (.2, .24, 1.04)), .009, seg, 'abajo'); return f
def zapatos(o, tipo='zapato'):
    if tipo == 'tacon': q0 = par; o.pon(lambda p: smax(cono(q0(p), (-.058, .092, .05), (-.054, .092, .0), .017, .009), .0-p[..., 2], .002), ZAPATO, ((-.1, -.13, -.004), (0, .13, .08)), .005, 200, 'abajo')
    te = tipo == 'tenis'; bo = tipo == 'bota'; ta = tipo == 'tacon'; Y = .096; k = .9 if o.c.m else 1
    def f(p): q = par(p); d = une(eli(q, (.095*k, Y+.004, .04), (.076*k, .042*k, .037)), eli(q, (.0, Y, .054), (.075, .036*k, .05)), eli(q, (-.035, Y, .045), (.042, .034*k, .05)), k=.05); d = smin(d, cono(q, (-.02, Y-.002, .07), (-.016, Y-.003, .25 if bo else .1), .046*k, .05*k if bo else .041), .03); d = smax(d, (.012-.32*np.minimum(q[..., 0]-.05, 0) if ta else .02)-q[..., 2], .004); return d+.0008*np.sin(q[..., 0]*170)*suave(.02, .05, q[..., 0])*suave(.1, .06, q[..., 0])
    o.pon(f, ZAPATO, ((-.12, -.17, .0), (.21, .17, .3)), .0065, 1000, 'abajo')
    if ta: return
    s = lambda p: smax(lon(np.stack([(par(p)[..., 0]-.043)/(.121*k), (par(p)[..., 1]-Y-.002)/((.036+.005*np.sin(par(p)[..., 0]*16))*k)], -1)**2)**.5*.04-.04, np.abs(p[..., 2]-.0135)-.0135, .004); o.pon(s, BLANCO if te else NEGRO, ((-.12, -.17, -.01), (.21, .17, .04)), .006, 360, 'abajo')
    if te: o.pon(lambda p: np.minimum.reduce([cono(par(p), (.05+i*.018, Y-.022, .085-i*.007), (.05+i*.018, Y+.024, .085-i*.007), .0035, .0035) for i in range(4)]), BLANCO, ((.03, -.15, .04), (.13, .15, .1)), .003, 260, 'abajo')
TZ = ((-.2, -.32, .78), (.24, .32, 1.56))
def arriba(o, zona=ARRIBA, e=.014, largo=.9, manga=1, abre=None, cuello_=1.47, puno=None, falda_=0, seg=2600, pl=.0042, h=.0085):
    """Prenda de arriba. abre: ancho de la abertura al frente según la altura."""
    c = o.c
    def f(p):
        x, y, z = p.T; t = c.torso(p)-e
        if falda_: t = smin(t, smax(cono(p, (0, 0, 1.0), (0, 0, largo), .13, falda_), np.maximum(z-1.02, largo-.05-z), .01), .05)
        b = c.brazo_(p, e*.55, puno); 
        if manga < 1: b = smax(b, (1.42-manga*.5)-z, .006)
        d = smin(t, b, .022); d = smax(d, largo-z+.012*np.sin(np.arctan2(y, x)*2), .008); d = smax(d, z-1.5-.3*np.maximum(-x, 0), .008); d = smax(d, -cono(p, (-.02, 0, 1.45), (-.012, 0, 1.6), .052*c.cuello*(.85 if c.m else 1), .054), .008)
        d = d-pl*pliegue(p, 1, 1)*(suave(.13, 0, np.abs(z-1.15))*.9+suave(1.0, .9, z)*.5+.25)
        if abre: d = smax(d, -smax(np.abs(y)-abre(z), -x+.0, .004), .006)
        return d
    o.pon(f, zona, ((-.24, -.33, largo-.06), (.27, .33, 1.56)), h, seg, 'arriba' if not falda_ else 'arriba'); return f
def cuello_doblado(o, zona, r=.058, al=.034, abre=.02, z0=1.482, inc=.4):
    k = .87 if o.c.m else 1; r *= k
    def f(p): x, y, z = p.T; a = np.hypot((x+.016), y*1.02); zz = z-z0+inc*np.maximum(x, 0)*1.0; d = smax(np.abs(a-r-.35*(al/2-zz))-.0045, np.abs(zz)-al/2, .004); return smax(d, -smax(np.abs(y)-abre*(1.2+zz*12), -x, .003), .003)
    o.pon(f, zona, ((-.13, -.12, 1.42), (.12, .12, 1.54)), .0045, 700, 'torso')
def capa_pecho(o, f, zona, cond, gr=.004, caras=500, b=((0, -.2, .86), (.27, .2, 1.5))): o.pon(lambda p: smax(np.abs(f(p)-gr*.6)-gr*.6, cond(p), .002), zona, b, .0045, caras, 'torso')
def botones(o, f, zs, y=0, zona=METAL, r=.0085):
    P = []
    for z in zs:
        xs = np.linspace(0, .3, 400); d = f(np.stack([xs, 0*xs+y, 0*xs+z], -1)); i = np.where(d > 0)[0]; P.append((xs[i[i > 5][0]] if len(i[i > 5]) else .12, y, z))
    o.pon(lambda p: np.minimum.reduce([eli(p, a, (.0045, r, r)) for a in P]), zona, ((.05, y-.03, min(zs)-.03), (.29, y+.03, max(zs)+.03)), .0035, 70*len(P), 'torso')
def lentes(o, r=.0195):
    q = lambda p: par(p)
    def f(p): a = q(p); d = np.hypot(lon(np.stack([(a[..., 1]-.0335)*.92, (a[..., 2]-1.649)*1.08], -1))-r, a[..., 0]-.0985+.25*np.maximum(a[..., 1]-.03, 0))-.0014; return np.minimum(d, np.minimum(cono(a, (.0985, 0, 1.655), (.0985, .0135, 1.654), .0014, .0014), curva(a, [((.0925, .053, 1.654), .0015), ((.07, .076, 1.655), .0015), ((-.01, .085, 1.655), .0015), ((-.03, .083, 1.635), .0015)])))
    o.pon(f, METAL, ((-.04, -.095, 1.62), (.108, .095, 1.68)), .0015, 700, 'cabeza')
def falda(o, zona, z0, z1, r1, olas=9, am=.02, caras=1500):
    c = o.c
    def f(p): x, y, z = p.T; t = np.clip((z0-z)/(z0-z1), 0, 1); a = np.arctan2(y, x); r0 = .1*c.cint; R = (r0+(r1-r0)*t**.55)+am*t*np.sin(a*olas+np.sin(a*3)); d = (lon(np.stack([x*1.12, y*.93], -1))-R)*.8; return smax(smax(d, z-z0, .006), z1-z, .004)
    o.pon(f, zona, ((-r1-.08, -r1-.08, z1-.03), (r1+.08, r1+.08, z0+.03)), .009, caras, 'falda'); return f
def piernas(o, zona=PIEL, seg=1000): c = o.c; o.pon(lambda p: smax(c.pierna_(p), np.maximum(p[..., 2]-.8, .06-p[..., 2]), .004), zona, ((-.13, -.2, .03), (.13, .2, .83)), .008, seg, 'abajo')
def brazos_piel(o, desde=1.45): c = o.c; o.pon(lambda p: smax(c.brazo_(p), np.maximum(p[..., 2]-desde, .9-p[..., 2]), .004), PIEL, ((-.09, -.31, .88), (.09, .31, 1.5)), .0075, 800, 'brazo')
def pecho_piel(o): c = o.c; o.pon(lambda p: smax(c.torso(p), 1.3-p[..., 2], .01), PIEL, ((-.15, -.24, 1.28), (.17, .24, 1.54)), .0085, 700, 'torso')
def bufanda(o, zona=ACENTO, cae=True):
    def f(p):
        x, y, z = p.T; a = np.arctan2(y, x+.012); r = np.hypot(x+.012, y); d = np.minimum(np.hypot((r-.075)*.8, z-1.488+.012*np.cos(a)*1.2-.008*np.sin(a))-.021, np.hypot((r-.082)*.85, z-1.465+.02*np.cos(a)+.01*np.sin(a))-.02)+.0022*np.sin(a*26+z*150)
        if cae: d = smin(d, smin(eli(p, (.105, .02, 1.435), (.022, .027, .026)), smax(caja(p, (.143, .042, 1.3), (.022, .062, .27), .008, 0, -5)+.0016*np.sin(y*330), 1.18-z, .003), .02), .015)
        return d
    o.pon(f, zona, ((-.13, -.13, 1.15), (.18, .13, 1.53)), .0055, 1500, 'torso')
def gorra(o, tipo):
    if tipo == 'boina': f = lambda p: smin(smax(eli(p, (-.018, 0, 1.752), (.127, .112, .046), 9), 1.735-.14*p[..., 0]-p[..., 2]-.004, .006), eli(p, (.075, 0, 1.741), (.062, .066, .009), 14), .014)-.0012*np.sin(np.arctan2(p[..., 1], p[..., 0]+.018)*8)
    if tipo == 'lana': f = lambda p: smin(smax(o.c.craneo(p, .02), 1.713-.1*p[..., 0]-p[..., 2], .006)-.0016*np.sin(np.arctan2(p[..., 1], p[..., 0]+.014)*46), smax(np.abs(o.c.craneo(p, .021))-.007, np.abs(p[..., 2]-1.722-.1*p[..., 0])-.019, .006)-.0018*np.sin(np.arctan2(p[..., 1], p[..., 0]+.014)*46), .004)
    if tipo == 'jefe':
        f = lambda p: une(smax(o.c.craneo(p, .012), np.maximum(1.722-.06*p[..., 0]-p[..., 2], p[..., 2]-1.775), .004), eli(p, (-.012, 0, 1.786), (.127, .117, .02), 8), k=.02); v = lambda p: smax(np.abs(p[..., 2]-1.729+.42*(p[..., 0]-.085)-9*np.maximum(np.abs(p[..., 1])-.0, 0)**2*-.35)-.0028, np.maximum(np.hypot((p[..., 0]-.062)/.088, p[..., 1]/.082)*.085-.085, .06-p[..., 0]), .003)
        o.pon(v, NEGRO, ((.03, -.1, 1.69), (.18, .1, 1.77)), .0032, 500, 'cabeza'); o.pon(lambda p: np.minimum(smax(np.abs(o.c.craneo(p, .0135))-.003, np.abs(p[..., 2]-1.735-.06*p[..., 0])-.0065, .002), eli(p, (.1, 0, 1.77), (.008, .02, .014))), METAL, ((-.14, -.11, 1.715), (.125, .11, 1.79)), .0034, 700, 'cabeza')
    if tipo == 'sombrero': f = lambda p: smin(smax(o.c.craneo(p, .015), 1.735-.1*p[..., 0]-p[..., 2], .005), np.abs(p[..., 2]-1.74-.1*p[..., 0]*1-.018*np.sin(np.arctan2(p[..., 1], p[..., 0])*2+1.2))+np.maximum(np.hypot(p[..., 0]+.01, p[..., 1])-.185, 0)-.0035, .02); o.pon(lambda p: smax(np.abs(o.c.craneo(p, .017))-.003, np.abs(p[..., 2]-1.762-.1*p[..., 0])-.011, .002), ACENTO, ((-.15, -.13, 1.72), (.15, .13, 1.81)), .004, 500, 'cabeza')
    o.pon(f, EXTRA, ((-.23, -.21, 1.67), (.21, .21, 1.83)), .0048, 1500, 'cabeza')
def mochila(o):
    o.pon(lambda p: une(caja(p, (-.2, 0, 1.24), (.15, .28, .36), .05), caja(p, (-.285, 0, 1.17), (.06, .2, .16), .025), k=.012)-.0015*pliegue(p), EXTRA, ((-.35, -.18, 1.02), (-.1, .18, 1.46)), .008, 1100, 'torso'); c = o.c
    o.pon(lambda p: smax(np.abs(c.torso(p)-.026)-.005, np.maximum(np.abs(par(p)[..., 1]-.098-.02*(1.3-p[..., 2]))-.021, 1.1-p[..., 2]), .004), EXTRA, ((-.17, -.2, 1.08), (.2, .2, 1.54)), .007, 900, 'torso'); o.pon(lambda p: smax(caja(p, (-.2, 0, 1.405), (.158, .288, .1), .045), 1.385-p[..., 2]-.2*(p[..., 0]+.2), .004), ACENTO, ((-.3, -.17, 1.35), (-.1, .17, 1.48)), .008, 400, 'torso')
def corbata(o, f, zona=ACENTO, largo=1.02): capa_pecho(o, f, zona, lambda p: np.maximum(np.abs(p[..., 1])-(.013+.022*suave(1.43, 1.08, p[..., 2])), np.maximum(p[..., 2]-1.455, largo+1.1*np.abs(p[..., 1])-p[..., 2])), .006, 500); o.pon(lambda p: eli(p, (.066, 0, 1.462), (.016, .017, .018)), zona, ((.03, -.03, 1.43), (.1, .03, 1.49)), .004, 160, 'torso')
def solapa(o, f, zona, bajo=1.2, an=.062, grs=.007): capa_pecho(o, f, zona, lambda p: np.maximum(np.maximum(par(p)[..., 1]-(.012+(p[..., 2]-bajo)*.27+an*.55*suave(bajo, 1.42, p[..., 2])), bajo-p[..., 2]), p[..., 2]-1.47), grs, 900)
def cinturon(o, zona=NEGRO): c = o.c; o.pon(lambda p: smax(np.abs(c.torso(p)-.012)-.004, np.abs(p[..., 2]-1.0)-.018, .003), zona, ((-.18, -.2, .97), (.2, .2, 1.03)), .006, 420, 'torso'); botones(o, lambda p: c.torso(p)-.014, [1.0], 0, METAL, .019)
# ---------- los diez ----------
def p0(): # viajero: chamarra, bufanda, mochila
    o = Obra(Cuerpo(hom=1.02, ceja=1.1)); base(o, 'corto'); arriba(o, BLANCO, .008, .94, .3, seg=700); f = arriba(o, ARRIBA, .02, .9, abre=lambda z: .012+.05*suave(1.2, 1.46, z), puno=.043); cuello_doblado(o, ARRIBA, .072, .045, .03, 1.485); pantalon(o); zapatos(o, 'bota'); bufanda(o); mochila(o); botones(o, f, [.98, 1.05, 1.12, 1.19], -.026); return o
def p1(): # traje
    o = Obra(Cuerpo(hom=1.03, cara=1.02, quij=1.05)); base(o, 'lado'); s = arriba(o, BLANCO, .009, .95, .3, seg=900); cuello_doblado(o, BLANCO, .054, .036, .018, 1.49); corbata(o, s); f = arriba(o, ARRIBA, .02, .83, abre=lambda z: np.maximum(-.004+(z-1.2)*.27, np.where(z < 1.0, (1.0-z)*.2, -.004)), puno=.042, pl=.0025); solapa(o, f, ARRIBA); botones(o, f, [1.17, 1.08], .0, NEGRO); pantalon(o, e=.011, bajo=.055); zapatos(o); lentes(o); return o
def p2(): # joven con chamarra corta y jeans
    o = Obra(Cuerpo('m', ojo=1.12, cara=.98, nariz=.86)); base(o, 'bob'); arriba(o, BLANCO, .007, .96, .3, seg=700); f = arriba(o, ARRIBA, .018, .985, abre=lambda z: .02+.045*suave(1.25, 1.46, z), puno=.036); cuello_doblado(o, ARRIBA, .07, .038, .04, 1.482); pantalon(o, e=.004, bajo=.044); cinturon(o); zapatos(o, 'tenis'); return o
def p3(): # vestido de verano
    o = Obra(Cuerpo('m', labio=1.1, ojo=1.08, nariz=.92)); base(o, 'largo'); pecho_piel(o); brazos_piel(o); piernas(o); c = o.c
    f = lambda p: smax(smax(c.torso(p)-.007, 1.0-p[..., 2], .005), p[..., 2]-(1.355+.055*suave(.05, .1, np.abs(p[..., 1]))-.02*(p[..., 0] < 0)), .008)
    f0 = f; f = lambda p: smax(f0(p), np.abs(p[..., 1])-.128, .008); o.pon(f, ARRIBA, ((-.15, -.2, .98), (.18, .2, 1.47)), .0075, 1100, 'torso'); o.pon(lambda p: smax(np.abs(c.torso(p)-.005)-.004, np.maximum(np.abs(par(p)[..., 1]-.085)-.013, 1.37-p[..., 2]), .003), ARRIBA, ((-.14, -.12, 1.35), (.15, .12, 1.54)), .005, 420, 'torso'); falda(o, ARRIBA, 1.05, .5, .205, 9, .026); o.pon(lambda p: smax(np.abs(c.torso(p)-.01)-.005, np.abs(p[..., 2]-1.05)-.017, .004), ACENTO, ((-.15, -.18, 1.02), (.16, .18, 1.08)), .006, 380, 'torso'); zapatos(o); return o
def p4(): # abuelo: suéter abierto, camisa, boina
    o = Obra(Cuerpo(hom=.97, panza=.9, edad=1, nariz=1.2, ojo=.82, ceja=1.45, cuello=.95)); base(o, 'canoso'); o.pon(lambda p: bigote(p, 1.25), PELO, ((.06, -.045, 1.565), (.115, .045, 1.612)), .0018, 420, 'cabeza'); s = arriba(o, BLANCO, .01, .94, .3, seg=900); cuello_doblado(o, BLANCO, .056, .036, .02, 1.488); f = arriba(o, ARRIBA, .022, .87, abre=lambda z: np.maximum(.0+(z-1.18)*.24, -.002), puno=.046, pl=.005); botones(o, f, [1.13, 1.05, .97], .0, METAL, .01); pantalon(o, bajo=.062); zapatos(o); gorra(o, 'boina'); lentes(o, .0185); return o
def p5(): # señora mayor: abrigo largo, chongo
    o = Obra(Cuerpo('m', cint=1.14, cad=1.06, hom=.98, edad=.9, ojo=.86, nariz=1.05)); base(o, 'chongo'); lentes(o); f = arriba(o, ARRIBA, .02, .87, puno=.042, seg=2400); falda(o, ARRIBA, 1.02, .4, .2, 5, .012, 1300); botones(o, f, [1.4, 1.3, 1.2, 1.1], .0); cuello_doblado(o, ARRIBA, .074, .05, .014, 1.475); piernas(o, NEGRO); zapatos(o); bufanda(o, ACENTO, False); return o
def p6(): # barbudo con camisa de cuadros y gorro
    o = Obra(Cuerpo(hom=1.1, pecho=1.12, cint=1.12, brazo=1.18, pierna=1.08, panza=.85, cara=1.06, quij=1.14, nariz=1.15, cuello=1.12, ceja=1.4)); base(o, 'bajo'); o.pon(lambda p: barba(o.c, p, .014), PELO, ((-.02, -.085, 1.49), (.125, .085, 1.65)), .0035, 1500, 'cabeza'); f = arriba(o, CUADROS, .016, .9, abre=lambda z: np.maximum((z-1.36)*.35, -.002), puno=.046); arriba(o, BLANCO, .006, 1.2, .1, seg=400); cuello_doblado(o, CUADROS, .072, .04, .03, 1.485); botones(o, f, [1.33, 1.24, 1.15, 1.06, .97], 0, BLANCO, .0075); pantalon(o, bajo=.066); zapatos(o, 'bota'); gorra(o, 'lana'); return o
def p7(): # joven con sudadera y audífonos
    o = Obra(Cuerpo(hom=1.0, labio=1.25, nariz=1.12, ojo=1.05, quij=.95)); base(o, 'rizo'); f = arriba(o, ARRIBA, .027, .93, puno=.044, pl=.0065); c = o.c
    o.pon(lambda p: smax(une(eli(p, (-.085, 0, 1.45), (.062, .108, .062)), np.hypot(np.hypot(p[..., 0]+.02, p[..., 1])-.076, p[..., 2]-1.478+.3*np.maximum(p[..., 0], 0))-.022, k=.03), -eli(p, (-.03, 0, 1.55), (.075, .066, .08)), .012)-.002*pliegue(p), ARRIBA, ((-.17, -.13, 1.37), (.1, .13, 1.54)), .007, 1000, 'torso'); capa_pecho(o, f, ARRIBA, lambda p: np.maximum(np.abs(p[..., 1])-.105+.35*np.maximum(p[..., 2]-1.03, 0), np.abs(p[..., 2]-1.03)-.062), .008, 420); o.pon(lambda p: curva(par(p), [((.095, .035, 1.44), .0035), ((.128, .038, 1.38), .0035), ((.14, .037, 1.3), .0038)]), BLANCO, ((.06, -.05, 1.27), (.16, .05, 1.46)), .003, 260, 'torso')
    pantalon(o, e=.012, bajo=.05); zapatos(o, 'tenis'); o.pon(lambda p: np.minimum(eli(par(p), (-.01, .099, 1.645), (.034, .018, .04)), np.maximum(np.hypot(np.hypot(p[..., 1], (p[..., 2]-1.68)*.92)-.106, p[..., 0]+.012)-.009, 1.655-p[..., 2])), EXTRA, ((-.06, -.13, 1.59), (.04, .13, 1.82)), .0045, 900, 'cabeza'); o.pon(lambda p: eli(par(p), (-.01, .116, 1.645), (.02, .006, .024)), ACENTO, ((-.04, -.13, 1.61), (.02, .13, 1.68)), .004, 160, 'cabeza'); return o
def p8(): # saco y cola de caballo
    o = Obra(Cuerpo('m', cara=1.0, labio=1.05)); base(o, 'cola'); s = arriba(o, BLANCO, .007, .96, .3, seg=800); cuello_doblado(o, BLANCO, .056, .034, .03, 1.486); f = arriba(o, ARRIBA, .017, .85, abre=lambda z: np.maximum(-.004+(z-1.17)*.25, np.where(z < 1.0, (1.0-z)*.25, -.004)), puno=.036, pl=.0025); solapa(o, f, ARRIBA, 1.17, .05); botones(o, f, [1.14, 1.06], 0, METAL); bufanda(o, ACENTO, False); falda(o, ABAJO, .93, .5, .158, 2, .004, 900); piernas(o); zapatos(o, 'tacon'); return o
def p9(): # uniforme con gorra
    o = Obra(Cuerpo(hom=1.05, quij=1.08, edad=.35)); base(o, 'bajo'); s = arriba(o, BLANCO, .009, .95, .3, seg=800); cuello_doblado(o, BLANCO, .054, .036, .018, 1.49); corbata(o, s, NEGRO); f = arriba(o, ARRIBA, .02, .84, abre=lambda z: -.004+np.maximum(z-1.24, 0)*.3, puno=.043, pl=.0025); solapa(o, f, ARRIBA, 1.24); botones(o, f, [1.2, 1.1, 1.0], .045); botones(o, f, [1.2, 1.1, 1.0], -.045)
    c = o.c; o.pon(lambda p: smax(np.abs(c.brazo_(p, .015, .043))-.0035, np.minimum(np.abs(p[..., 2]-.965), np.abs(p[..., 2]-.99))-.0055, .002), METAL, ((-.05, -.31, .94), (.09, .31, 1.01)), .0042, 700, 'brazo'); o.pon(lambda p: smax(np.abs(f(p)-.003)-.004, np.maximum(np.maximum(np.abs(p[..., 0]+.012)-.024, np.abs(par(p)[..., 1]-.112)-.042), 1.38-p[..., 2]), .003), METAL, ((-.05, -.18, 1.37), (.04, .18, 1.52)), .0045, 400, 'torso'); pantalon(o, e=.011, bajo=.055); zapatos(o); gorra(o, 'jefe'); return o
def p10(): # protagonista: chamarra de piel abierta, playera, barba corta, reloj y cadena
    o = Obra(Cuerpo(hom=1.0, pecho=1.04, cint=1.12, cad=.96, brazo=1.0, pierna=.96, cara=.97, quij=1.12, nariz=.98, ojo=1.0, ceja=1.12, cuello=1.02)); o.det = 1.75; c = o.c; base(o, 'moderno')
    o.pon(lambda p: smax(smax(c.cabeza(p)-.0011, smin(p[..., 2]-(1.586+.62*np.maximum(par(p)[..., 1]-.034, 0)), np.maximum(np.abs(p[..., 2]-1.5995-.1*np.maximum(par(p)[..., 1]-.012, 0))-.0045, par(p)[..., 1]-.031), .004), .0015), np.maximum(-eli(p, (.103, 0, 1.5835), (.03, .0265, .0105)), np.maximum(.006-p[..., 0], 1.527-.1*p[..., 0]+.35*np.abs(p[..., 1])-p[..., 2])), .002)+.0005*np.sin(p[..., 1]*1500)*np.sin(p[..., 2]*1400), EXTRA, ((-.02, -.085, 1.49), (.125, .085, 1.65)), .0026, 1500, 'cabeza')
    s = arriba(o, BLANCO, .009, .95, .3, seg=900, pl=.0055); o.pon(lambda p: smax(np.abs(np.hypot(np.hypot(p[..., 0]+.014, p[..., 1])-.064, p[..., 2]-1.476+.55*np.maximum(p[..., 0], 0)))-.0045, -.01-0*p[..., 0], .001), BLANCO, ((-.1, -.09, 1.42), (.08, .09, 1.51)), .003, 420, 'torso')
    f = arriba(o, ARRIBA, .021, .935, abre=lambda z: .026+.052*suave(1.12, 1.46, z), puno=.037, seg=3000, pl=.0052, h=.0075)
    cuello_doblado(o, ARRIBA, .078, .05, .042, 1.488, .3); solapa_ = lambda lado: (lambda p: np.maximum(np.abs(p[..., 1]*lado-(.055+.075*suave(1.2, 1.44, p[..., 2])))-.034*suave(1.17, 1.36, p[..., 2]), np.maximum(1.18-p[..., 2], p[..., 2]-1.465)))
    for l in (1, -1): capa_pecho(o, f, ARRIBA, solapa_(l), .0065, 420)
    bor = lambda p: .026+.052*suave(1.12, 1.46, p[..., 2]) # cierre metálico en las dos orillas
    capa_pecho(o, f, METAL, lambda p: np.maximum(np.abs(np.abs(p[..., 1])-bor(p)-.0065)-.0038+.0016*np.sign(np.sin(p[..., 2]*900)), np.maximum(.95-p[..., 2], p[..., 2]-1.2)), .003, 520)
    capa_pecho(o, f, METAL, lambda p: np.maximum(np.abs((par(p)[..., 1]-.1)*.8+(p[..., 2]-1.09)*.6)-.0032, np.abs((p[..., 2]-1.09)*.8-(par(p)[..., 1]-.1)*.6)-.045), .003, 200)
    o.pon(lambda p: smax(np.abs(f(p)-.002)-.0055, np.abs(p[..., 2]-.958)-.021, .004)+.0012*np.sin(np.arctan2(p[..., 1], p[..., 0])*70), ARRIBA, ((-.22, -.24, .92), (.24, .24, 1.0)), .005, 900, 'torso')
    o.pon(lambda p: smax(np.abs(c.brazo_(p, .0145, .043))-.004, np.abs(p[..., 2]-.945)-.016, .003), ARRIBA, ((-.06, -.32, .92), (.1, .32, .97)), .004, 420, 'brazo')
    m = c.mun(); o.pon(lambda p: np.minimum(np.maximum(np.abs(np.hypot((p[..., 0]-m[0])*.95, p[..., 1]-m[1])-.0315)-.0035, np.abs(p[..., 2]-m[2]-.002)-.0085), eli(p, (m[0]+.002, m[1]+.034, m[2]+.002), (.0185, .006, .0185))), METAL, ((-.03, .15, .87), (.08, .3, .94)), .003, 520, 'brazo')
    o.pon(lambda p: eli(p, (m[0]+.002, m[1]+.0385, m[2]+.002), (.0145, .0035, .0145)), NEGRO, ((-.01, .2, .88), (.05, .3, .93)), .002, 120, 'brazo')
    o.pon(lambda p: np.minimum(smax(np.abs(s(p)-.002)-.0016, np.abs(p[..., 2]-1.462+.62*np.maximum(p[..., 0], 0)+.0*p[..., 1])-.0016, .001), eli(p, (.108, 0, 1.392), (.004, .008, .012))), METAL, ((-.02, -.09, 1.36), (.14, .09, 1.47)), .0024, 420, 'torso')
    pantalon(o, e=.004, bajo=.045, seg=2200); cinturon(o); o.pon(lambda p: smax(np.abs(c.pierna_(p, .004, .045)-.002)-.0025, np.maximum(np.abs(p[..., 0]+.075)-.042, np.abs(p[..., 2]-.835)-.05), .003), ABAJO, ((-.16, -.2, .76), (.0, .2, .9)), .005, 360, 'abajo')
    zapatos(o, 'tenis'); return o
CREA = [p0, p1, p2, p3, p4, p5, p6, p7, p8, p9, p10]
def b64(a): return base64.b64encode(a.tobytes()).decode()
def hace(i, cal, salida):
    o = CREA[i](); T = []; G = [(d, *o.malla(d)) for d in o.P]; k0 = .16 if cal == 'bajo' else getattr(o, 'det', 1); av, af = [], []; n = 0
    for d, V, F in G: # quita lo que nadie ve
        W, H = decima(V, F, max(d['n']*k0, 16)); T.append((d, W, H))
    R = []
    for i_, (d, W, H) in enumerate(T):
        if cal == 'bajo' and len(H) < 60 and d['z'] in (BLANCO, IRIS) and d['h'] < .001: continue
        dentro = np.zeros(len(W), bool)
        for j, (e, _, _) in enumerate(T):
            if j == i_ or e['t'] == 'brazo' and d['t'] == 'cabeza': continue
            lo, hi = A(e['b'][0])-.0, A(e['b'][1]); m = ((W > lo) & (W < hi)).all(1)
            if m.any(): v = np.zeros(len(W)); v[m] = e['f'](W[m]); dentro |= v < -.007
        H = H[~dentro[H].all(1)]
        if len(H): u, inv = np.unique(H, return_inverse=True); R.append((d, W[u], inv.reshape(-1, 3)))
    ver, tri = [], []
    for d, W, H in R: tri += (H+len(ver)).tolist(); ver += W.tolist()
    arb = BVHTree.FromPolygons([Vector(v) for v in ver], tri); rr = random.Random(2); D = []
    while len(D) < 40:
        q = Vector((rr.uniform(-1, 1), rr.uniform(-1, 1), rr.uniform(-1, 1)))
        if .1 < q.length < 1: D.append(q.normalized())
    P, N, Z, SI, SW, I = [], [], [], [], [], []; k = 0
    for d, W, H in R:
        n = normales(d['f'], W); fn = np.cross(W[H[:, 1]]-W[H[:, 0]], W[H[:, 2]]-W[H[:, 0]])
        if (fn*n[H[:, 0]]).sum() < 0: H = H[:, ::-1]
        ao = []
        for v, m in zip(W, n):
            m = Vector(m); q = Vector(v)+m*.004; t = 0
            for r in D: h = arb.ray_cast(q, (r+m*1.02).normalized(), .22)[3]; t += 1 if h is None else (h/.22)**.5
            ao.append(t/len(D))
        ao = np.clip(A(ao)*1.12, 0, 1)**1.15; rub = np.zeros(len(W))
        if d['z'] == PIEL and d['t'] == 'cabeza': # rubor en mejillas, nariz y orejas
            q = par(W); rub = np.clip(.8*np.exp(-(lon((q-A((.07, .045, 1.612)))/A((.03, .02, .016)))**2))+.7*np.exp(-(lon((q-A((.112, 0, 1.615)))/.013)**2))+.6*(np.abs(W[:, 1]) > .078)*(np.abs(W[:, 2]-1.643) < .035)*(W[:, 0] > -.04), 0, 1)
        w = pesos(o.c, W, d['t']); ix = np.argsort(-w, 1)[:, :4]; ww = np.take_along_axis(w, ix, 1); ww = np.round(ww/ww.sum(1, keepdims=True)*255).astype(int); ww[:, 0] += 255-ww.sum(1)
        P.append(W); N.append(n); Z.append(np.stack([np.full(len(W), d['z']), ao*255, rub*255, np.zeros(len(W))], -1)); SI.append(ix); SW.append(ww); I.append(H+k); k += len(W)
    P, N, Z, SI, SW, I = map(np.concatenate, (P, N, Z, SI, SW, I)); gl = lambda a: np.stack([a[:, 0], a[:, 2], -a[:, 1]], -1)
    r = dict(v=len(P), t=len(I), p=b64(np.round(gl(P)*10000).astype('<i2')), n=b64(np.round(gl(N)*127).astype('i1')), z=b64(Z.astype('u1')), si=b64(SI.astype('u1')), sw=b64(SW.astype('u1')), i=b64(I.astype('<u2')), h=[round(o.c.hx+.004, 4), round(o.c.codo()[1], 4)])
    json.dump(r, open(f'{salida}/p{i}_{cal}.json', 'w')); print(i, cal, 'vértices', len(P), 'triángulos', len(I), flush=True)
if __name__ == '__main__':
    bpy.ops.wm.read_factory_settings(use_empty=True)
    for cal in (sys.argv[3].split(',') if len(sys.argv) > 3 else ('alto', 'bajo')): hace(int(sys.argv[2]), cal, sys.argv[1])
