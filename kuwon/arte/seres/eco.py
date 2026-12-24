"""El rostro de Eco: doscientos anos sin sol. Craneo marcado, arrugas, barba y melena mechon por mechon, y la mascara que lo mantiene vivo."""
from nilo import *

PIEL, SOMBRA, ROJO = 'd9b7a0', 'a37f6c', 'c48672'

def boca(P):          # labios finos y secos, en el mismo lugar que mueve el juego al hablar
    return unir(.0020, linea([X(-.0255, -.0735, 1.6312), X(-.0095, -.0875, 1.6350), X(0, -.0888, 1.6342), X(.0095, -.0875, 1.6350), X(.0255, -.0735, 1.6312)], (.0010, .0024, .0023, .0024, .0010)),
                linea([X(-.0230, -.0750, 1.6296), X(-.008, -.0862, 1.6264), X(.008, -.0862, 1.6264), X(.0230, -.0750, 1.6296)], (.0011, .0033, .0033, .0011)))(P)

def arrugas(P):
    x = np.abs(P[:, 0]); Q = np.stack([x, P[:, 1], P[:, 2]], 1); r = []
    for z, a in ((1.7420, .040), (1.7535, .046), (1.7650, .040)): r.append(np.abs(P[:, 2]-z-.0016*np.sin(P[:, 0]*95+z*900))+np.maximum(0, x-a)*.5+np.maximum(0, P[:, 1]+.02))          # frente
    r.append(linea([X(.0055, -.095, 1.7060), X(.0068, -.095, 1.7220)], (0, 0))(Q))                                      # entrecejo
    for d in (-.0065, 0, .0065): r.append(linea([X(.0495, -.0655, 1.6985+d*.5), X(.0640, -.046, 1.6985+d*2.1)], (0, 0))(Q))   # patas de gallo
    r.append(linea([X(.0165, -.0960, 1.6660), X(.0265, -.0850, 1.6500), X(.0320, -.0740, 1.6330)], (0, 0, 0))(Q))         # de la nariz a la boca
    r.append(linea([X(.0180, -.0880, 1.6865), X(.0310, -.0880, 1.6815), X(.0450, -.0740, 1.6860)], (0, 0, 0))(Q))         # ojeras
    return np.min(r, 0)

def rostro_eco():
    f = unir(.032, esf(X(0, .016, 1.728), (.0725, .094, .092)), esf(X(0, -.026, 1.665), (.0545, .058, .062)))
    f = unir(.022, f, linea([X(-.0560, .006, 1.656), X(-.0500, -.012, 1.617), X(-.018, -.056, 1.598), X(.018, -.056, 1.598), X(.0500, -.012, 1.617), X(.0560, .006, 1.656)], (.012, .0140, .0165, .0165, .0140, .012)))
    f = unir(.018, f, esf(X(0, -.055, 1.607), (.022, .022, .018)))
    f = unir(.012, f, *[linea([X(s*.030, -.0640, 1.6790), X(s*.0500, -.0440, 1.6830), X(s*.0640, -.008, 1.6900)], (.0110, .0105, .0080)) for s in (1, -1)])          # pomulos
    f = quitar(.020, f, *[esf(X(s*.0590, -.052, 1.6480), (.0130, .030, .0200), (0, 0, s*28)) for s in (1, -1)])                                              # mejillas hundidas
    f = quitar(.020, f, *[esf(X(s*.0800, -.030, 1.7230), (.0110, .026, .022)) for s in (1, -1)])                                                              # sienes
    f = unir(.014, f, *[linea([X(s*.009, -.0815, 1.7175), X(s*.030, -.0815, 1.7215), X(s*.050, -.0600, 1.7160)], (.0088, .0096, .0080)) for s in (1, -1)])
    f = quitar(.013, f, *[esf(X(s*.0315, -.1015, 1.6975), (.0195, .0180, .0125)) for s in (1, -1)])
    f = unir(.008, f, linea([X(0, -.0855, 1.7120), X(0, -.1010, 1.6960), X(0, -.1075, 1.6830), X(0, -.1105, 1.6700)], (.0070, .0082, .0080, .0086)))          # nariz con caballete
    f = unir(.0050, f, esf(X(0, -.1120, 1.6655), (.0092, .0092, .0088)), *[esf(X(s*.0128, -.0955, 1.6625), (.0060, .0115, .0070), (0, 0, s*-14)) for s in (1, -1)])
    f = quitar(.0020, f, *[esf(X(s*.0072, -.1020, 1.6568), (.0038, .0068, .0040), (0, 0, s*20)) for s in (1, -1)]); f = unir(.0045, f, boca); f = quitar(.0008, f, raya); f = quitar(.010, f, esf(X(0, -.0880, 1.6150), (.018, .0075, .0045)))
    def orj(s):
        c = X(s*.0755, .012, 1.688); g = (9, 0, s*24)
        return unir(.003, quitar(.003, esf(c, (.0078, .0200, .0325), g), esf(c+(s*.0085, -.003, .003), (.0070, .0130, .0220), g)), quitar(.002, esf(c+(s*.0015, -.0015, .001), (.0050, .0110, .0175), g), esf(c+(s*.0065, -.005, .000), (.0050, .0062, .0100), g)), esf(c+(-s*.001, -.007, -.0265), (.0058, .0085, .0110)))
    def ojo(s):
        c = EO(s); return lambda P: quitar(.0008, esf(c, .0149), lambda Q: np.where((Q[:, 1] < c[1]) & (np.abs(Q[:, 0]-c[0]) < .0138), np.maximum(Q[:, 2]-c[2]-parpado(Q, s, 1)*.88, c[2]+parpado(Q, s, 0)-Q[:, 2]), .004))(P)
    cue = unir(.010, cap(X(0, .036, 1.47), X(0, .022, 1.665), .046, .043), *[cap(X(s*.020, -.012, 1.490), X(s*.052, .020, 1.652), .0085, .0080) for s in (1, -1)], esf(X(0, -.016, 1.572), (.008, .013, .013)))
    g = quitar(.0018, unir(.0035, unir(.012, f, cue), unir(0, orj(1), orj(-1)), unir(0, ojo(1), ojo(-1))), lambda P: arrugas(P)-.0001)
    return lambda P: g(P)+.0009*np.clip(1-arrugas(P)/.0045, 0, 1)*(arrugas(P) > .0016)*-1

def pintar_eco(P):
    c = np.tile(cs(PIEL), (len(P), 1)); m = lambda c, k, w: c+(cs(k)-c)*np.clip(w, 0, 1); dos = lambda x, y, z, r: sum(G(P, (s*x, y, z), r) for s in (1, -1))
    c = m(c, ROJO, .60*G(P, (0, -.114, 1.666), (.012, .014, .011))+.34*dos(.047, -.052, 1.678, (.016, .03, .012))+.5*dos(.082, .014, 1.684, (.012, .024, .028)))
    c = m(c, '8d6a63', .75*dos(.030, -.086, 1.6875, (.017, .02, .0065))+.45*dos(.030, -.086, 1.7085, (.017, .02, .006)))           # parpados cansados
    c = m(c, SOMBRA, .55*dos(.058, -.040, 1.648, (.018, .03, .017))+.35*dos(.074, -.030, 1.724, (.014, .03, .018)))
    c = m(c, '8c98a0', .28*np.clip(1-np.abs(np.sin(P[:, 2]*150+P[:, 1]*120+3*ruido3(P, 25)))/.10, 0, 1)[:, None]*(dos(.070, -.020, 1.735, (.016, .03, .022))+.7*(P[:, 2:3] < 1.59)))   # venas: piel que no ve el sol
    c = m(c, '8a6552', .42*np.clip(1-arrugas(P)/.0024, 0, 1)[:, None]); l = boca(P); c = m(c, 'b07f76', (np.clip((.0010-l)/.0014, 0, 1)*(P[:, 1] < -.066))[:, None]*.75); c = m(c, '5e3431', (np.clip(1-raya(P)/.0016, 0, 1)*(P[:, 1] < -.066))[:, None]*.9)
    for s in (1, -1): q = P-EO(s); b = np.abs(np.where(q[:, 2] > 0, q[:, 2]-parpado(P, s, 1)*.88, q[:, 2]-parpado(P, s, 0))); c = m(c, 'b0605a', (np.clip(1-b/.0018, 0, 1)*(np.abs(q[:, 0]) < .0138)*(q[:, 1] < 0)*(np.linalg.norm(q, axis=1) < .0168))[:, None]*.65)
    man = np.clip((ruido3(P, 95)-.62)/.10, 0, 1)*(P[:, 2] > 1.69); c = m(c, 'a9805f', man[:, None]*.4)
    return c+(ruido3(P, 260)*5+ruido3(P, 60)*5)[:, None]*A3((.7, 1., .9))

class Relieve:
    """Donde toca la cara un rayo de frente, calculado una sola vez para todos los pelos."""
    def __init__(s, f, paso=.0012):
        from scipy.interpolate import RegularGridInterpolator as I
        x, z = np.arange(-.078, .0781, paso), np.arange(1.56, 1.80, paso); A, B = np.meshgrid(x, z, indexing='ij'); P = np.stack([A.ravel(), np.full(A.size, -.16), B.ravel()], 1)
        for _ in range(26): P[:, 1] = np.minimum(P[:, 1]+f(P)*.75, .02)
        s.i = I((x, z), P[:, 1].reshape(A.shape), bounds_error=False, fill_value=0.)
    def en(s, x, z): return X(x, float(s.i((np.clip(x, -.077, .077), z))), z)

# ---------- pelo: cintas finas que siguen un camino y nunca atraviesan el craneo ni el manto
MANTO = A3([(1.30, .216, .152), (1.40, .211, .144), (1.47, .150, .116), (1.50, .128, .106), (1.535, .098, .094), (1.60, .062, .058)])
def fuera_manto(p, m):
    if p[2] > 1.60: return p
    a, b = np.interp(p[2], MANTO[:, 0], MANTO[:, 1])+m, np.interp(p[2], MANTO[:, 0], MANTO[:, 2])+m; k = math.hypot(p[0]/a, p[1]/b); return p if k >= 1 else X(p[0]/max(k, .05), p[1]/max(k, .05), p[2])
class Pelaje:
    def __init__(s): s.V, s.N, s.F, s.Q, s.K = [], [], [], [], []
    def mecha(s, pts, W, col, centro, afina=.5, cara=0.):
        i0, n = len(s.V), len(pts); pts = A3(pts)
        for j, p in enumerate(pts):
            t = j/(n-1); q = uni(pts[min(j+1, n-1)]-pts[max(j-1, 0)]); d = p-centro(p); d = uni(d-q*(d@q)); b = uni(np.cross(q, d)); g = W*(.6+.4*math.sin(min(1, t*3)*PI/2))*(1-max(0, (t-afina)/(1-afina))**1.5*.94)
            for e, h in ((-1, 0), (0, .25), (1, 0)): s.V.append(p+b*g*e+d*g*h); s.N.append(uni(d+b*e*.8)); s.Q.append(col(t)); s.K.append(cara)
        for j in range(n-1):
            for e in (0, 1): a = i0+j*3+e; s.F += [(a, a+1, a+4), (a, a+4, a+3)]
    def lista(s, ser, mat, rig): tira(ser, s.V, s.N, s.F, mat, A3(s.Q), np.round(A3(s.K)), rig)
def cana(claro=1.):          # plata sucia: raiz oscura, puntas claras, unas mechas amarillentas
    a, b = cs('756d63')*claro, cs('d2cbbf')*claro*rn.uniform(.84, 1.08); a = a if rn.random() > .16 else cs('4a443e'); b = b if rn.random() > .20 else cs('b3a48c')*claro
    return lambda t: a+(b-a)*min(1, .18+t*1.5)
def melena_eco(s):
    c0, R0 = X(0, .018, 1.732), A3((.0735, .0950, .0925)); H_ = Pelaje(); cen = lambda p: X(0, .018, min(1.732, p[2])) if p[2] > 1.60 else X(0, .01, p[2])
    for i in range(600):
        capa_ = i % 3; k = 1 if i % 2 else -1; u = rn.random()**.85; az_ = math.radians(33+147*u+rn.normal()*4)*k           # 42 = junto a la cara, 180 = nuca
        d0 = uni(X(k*rn.uniform(.0, .10), -.80+1.28*u*rn.uniform(.75, 1.1), 1.)); de = uni(X(math.sin(az_)*1.02, -math.cos(az_), -.10)); w = math.acos(np.clip(d0@de, -1, 1)); alza = .0035+.0032*capa_+.004*rn.random(); pts = []
        for t in np.linspace(0, 1, 6): d = (math.sin((1-t)*w)*d0+math.sin(t*w)*de)/math.sin(w); pts.append(c0+d*(R0+alza*(.5+.5*math.sin(min(1, t*1.4)*PI/2))))
        largo = rn.uniform(.17, .30)*(1-.38*math.exp(-((u-.36)/.20)**2)); fa, on = rn.uniform(0, 6.28), rn.uniform(.0025, .0085); p = pts[-1]; sal = X(math.sin(az_), -math.cos(az_), 0); lat = X(math.cos(az_), math.sin(az_), 0)
        for t in np.linspace(.14, 1, 7): q = p+sal*(.005*t-.022*t*t)+lat*on*math.sin(fa+t*8)*t*2+X(-k*.012*t*(1-u), .004*t, -largo*t); pts.append(fuera_manto(q, .006+.003*capa_+.004*rn.random()*t))
        pts = A3(pts)
        for _ in range(2): pts[1:-1] = pts[1:-1]*.5+(pts[:-2]+pts[2:])*.25
        pts = [fuera_manto(q, .006) for q in pts]; H_.mecha(pts, rn.uniform(.0034, .0070)*(1-.14*capa_), cana(.80+.13*capa_), cen, .62)
    for i in range(12): k = 1 if i % 2 else -1; a = rn.uniform(.25, .75); x = k*(.020+.045*a); H_.mecha([X(k*.008, -.045, 1.822), X(k*.018, -.074, 1.802), X(x*.75, -.097, 1.765), X(x, -.103+.02*a, 1.725), X(x*1.12, -.098+.03*a, 1.680), X(x*1.18+rn.normal()*.004, -.088+.03*a, 1.680-rn.uniform(.03, .10))], .0010, cana(), cen, .3)       # mechas sueltas sobre la cara
    H_.lista(s, 'pelo|a59e94', ['cabeza', 'cuello', 'pecho'])
    cara_ = esf(X(0, -.112, 1.672), (.0690, .100, .130)); raya_ = esf(X(0, -.085, 1.792), (.034, .085, .060)); s.forma(lambda P: np.maximum.reduce([esf(c0, R0+.0030)(P), -cara_(P), -raya_(P), 1.655-P[:, 2]]), (-.1, -.11, 1.62), (.1, .13, 1.84), .0045, 'pelo|8a8278', (900, 200), ['cabeza'], dureza=3)
    # de lejos: una sola masa con la misma silueta
    v = len(s.P); s.forma(cortar(perfil([(1.42, .140, .118, 0, .012), (1.50, .118, .108, 0, .014), (1.60, .088, .092, 0, .016), (1.70, .084, .098, 0, .018), (1.76, .070, .085, 0, .018)]), lambda P: -unir(0, cara_, esf(X(0, -.10, 1.52), (.075, .11, .16)))(P)), (-.17, -.13, 1.40), (.17, .15, 1.80), .008, 'pelo|a59e94', (10, 260), ['cabeza', 'cuello', 'pecho'], dureza=3); del s.P[v]
def barba_eco(s, f, mascara):
    H_ = Pelaje(); cen = lambda p: X(0, -.02, p[2]); n = 0
    while n < 330:
        u = rn.uniform(-1, 1); a = abs(u); zq = 1.600+.052*a**1.8; z = zq+rn.uniform(-.012, .016)*(1-.3*a); x = .058*math.copysign(a**.8, u)
        if mascara and z > 1.592+.030*a**2: z = 1.590+.030*a**2-rn.random()*.006
        p = f.en(x, z); n += 1
        if a < .42 and 1.622 < z: continue
        L = rn.uniform(.055, .125)*(1-.62*a**1.5); fa = rn.uniform(0, 6.28); on = rn.uniform(.001, .0038); o = X(0, -.0015, 0); pts = [p, p+X(x*.06, -.007, -.006)]
        for t in np.linspace(.2, 1, 6): pts.append(p+X(-x*.38*t+on*math.sin(fa+t*7)*2, -.010-.010*math.sin(t*2.2)+.018*t*t, -.006-L*t))
        pts = [fuera_manto(q, .005) if q[2] < 1.53 else q for q in pts]; H_.mecha(pts, rn.uniform(.0020, .0040), cana(1.02), cen, .4, 255 if a < .7 else 128+127*max(0, 1-(a-.7)/.3))
    if not mascara:
        for i in range(170):          # bigote: nace bajo la nariz y cae a los lados
            k = 1 if i % 2 else -1; u = rn.random(); p = f.en(k*(.002+.026*u), 1.6470-.0085*u+rn.uniform(-.0035, .0040)); L = rn.uniform(.010, .024)*(.75+.7*u); d = X(k*(.35+.75*u), -.12, -.85); H_.mecha([p, p+d*L*.35+X(0, -.0028, .0004), p+d*L*.7+X(0, -.0026, 0), p+d*L+X(k*.001, -.0002, -L*.25)], rn.uniform(.0010, .0021), cana(.98), cen, .4)
    H_.lista(s, 'pelo|a59e94', ['cabeza', 'cuello'])
    v = len(s.P); s.forma(linea([X(0, -.078, 1.606), X(0, -.090, 1.560), X(0, -.086, 1.500)], (.030, .026, .008)), (-.06, -.13, 1.47), (.06, -.03, 1.65), .006, 'pelo|a59e94', (10, 90), ['cabeza'], dureza=3); del s.P[v]
    if not mascara: v = len(s.P); s.forma(par(lambda k: linea([X(k*.004, -.094, 1.647), X(k*.028, -.080, 1.625)], (.006, .004))), (-.04, -.11, 1.61), (.04, -.06, 1.66), .004, 'pelo|a59e94', (10, 40), ['cabeza'], dureza=3); del s.P[v]
def cejas_eco(s, f):
    H_ = Pelaje(); cen = lambda p: X(p[0]*.6, 0, p[2])
    for k in (1, -1):
        for i in range(170): u = rn.random()**.9; p = f.en(k*(.0115+.0430*u), 1.7135+.0060*math.sin(min(1, u*1.35)*PI*.62)-.0050*max(0, u-.6)/.4+rn.normal()*.0023); a = 1.0-1.2*u+rn.normal()*.3; L = rn.uniform(.006, .0125); d = uni(X(k*math.cos(a), -.35+.9*u, math.sin(a))); H_.mecha([p, p+d*L*.55+X(0, -.0018, 0), p+d*L+X(0, -.0004, -L*.25)], .00062, cana(.96), cen, .3)
    H_.lista(s, 'pelo|a59e94', ['cabeza'])
def mascara_eco(s, f):
    """Respirador de porcelana vieja: calca la cara, con reparaciones de oro y dos filtros."""
    Z = lambda P: P[:, 2]; ax = lambda P: np.abs(P[:, 0]); borde = lambda P: np.maximum.reduce([Z(P)-(1.6830-.62*np.maximum(0, ax(P)-.010)+.10*np.maximum(0, ax(P)-.04)), 1.5930+.55*np.maximum(0, ax(P)-.018)-Z(P), P[:, 1]+.030, ax(P)-.062])
    liso = unir(.030, f, esf(X(0, -.066, 1.640), (.036, .040, .034)), esf(X(0, -.1090, 1.666), (.0135, .0135, .0135)), linea([X(0, -.098, 1.678), X(0, -.100, 1.625), X(0, -.078, 1.600)], (.012, .016, .018))); fuera = lambda P: liso(P)-.0052; pieza = lambda P: np.maximum(np.maximum(fuera(P), .0036-liso(P)-0), borde(P)*.85)
    s.forma(pieza, (-.075, -.145, 1.580), (.075, -.02, 1.69), .0017, 'porcelana|d8d2c4', (4200, 160), ['cabeza'], dureza=6)
    R_ = Relieve(fuera); en = R_.en; g = lambda *q: [tuple(en(x, z)) for x, z in q]
    oro = [((.004, 1.668), (.010, 1.655), (.007, 1.644), (.017, 1.632), (.026, 1.629)), ((.017, 1.632), (.015, 1.618), (.021, 1.608)), ((-.036, 1.662), (-.028, 1.650), (-.031, 1.640))]
    def duras():
        for q in oro: tube('o', g(*q), .00085, None, 'bronce|e0b04c')
        for k in (1, -1):
            c = Vector(tuple(en(k*.0365, 1.6270)))+Vector((k*.003, -.001, 0)); M = Matrix.Translation(c) @ rot(90, 0, k*42)
            lathe('f', [(0, .013), (.0095, .013), (.0120, .0105), (.0128, .0045), (.0140, .003), (.0140, -.006), (0, -.006)], (0, 0, 0), None, 'acero_v|5b5f63', seg=28, M=M); ring('l', .0072, .0009, (0, 0, .0131), None, 'luz|ffb060|2.2', seg=24, sec=5, M=M)
            for j in range(3): ring('a', .0098-.0024*j, .0005, (0, 0, .0132), None, 'laca|16181a', seg=20, sec=4, M=M)
            tube('c', [tuple(en(k*.0560, 1.652)), (k*.0665, -.030, 1.664), (k*.0745, -.008, 1.6700), (k*.0730, .050, 1.690), (k*.045, .1050, 1.705), (0, .1130, 1.708)], .0028, None, 'goma_v|1b1d1f')
        for i in range(5): tube('r', [tuple(en(x, 1.6330-.0052*i)) for x in np.linspace(-.0105+.0012*abs(i-2), .0105-.0012*abs(i-2), 6)], .00095, None, 'laca|14110f')
        tube('b', g(*[(x, 1.6815-.62*max(0, abs(x)-.010)+.10*max(0, abs(x)-.04)) for x in np.linspace(-.050, .050, 23)]), .0013, None, 'goma_v|2a2724')
    s.dura('cabeza', duras, dureza=6)
def cabeza_eco(s, mascara):
    f = rostro_eco(); s.forma(f, (-.11, -.135, 1.455), (.11, .13, 1.835), .00170, 'piel|'+PIEL, (15000, 420), ['cuello', 'cabeza'], dureza=6, cara=_quij, col=pintar_eco)
    for k in (1, -1): ojo_(s, k, iris=('c3d3d8', '8fa6b0', '46565f'))
    s.forma(esf((0, -.070, 1.6303), (.0200, .0120, .0024)), (-.026, -.092, 1.624), (.026, -.05, 1.637), .0018, 'laca|1c0807', (80, 0), ['cabeza'], lejos=False); R_ = Relieve(f); cejas_eco(s, R_); melena_eco(s); barba_eco(s, R_, mascara)
    if mascara: mascara_eco(s, f)
from nilo import _quij
