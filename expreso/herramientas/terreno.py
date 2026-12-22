# Hornea el mundo: vía, relieve, luz y bosque. Uso: python terreno.py <carpeta expreso>
import sys, json, numpy as np
from scipy.interpolate import CubicSpline, PchipInterpolator
from scipy.ndimage import gaussian_filter, map_coordinates
from scipy.spatial import cKDTree
from PIL import Image
OUT = sys.argv[1]
W, D, CELL = 8192, 4096, 4
SUN = np.array([.52, .47, .71]); SUN /= np.linalg.norm(SUN)
sm = lambda a, b, x: (lambda t: t*t*(3-2*t))(np.clip((x-a)/(b-a), 0, 1))
# ---------- vía ----------
P = np.array([(520,2420),(700,2420),(900,2420),(1100,2420),(1480,2330),(1850,2020),(2300,1800),(2720,1890),(3020,2090),
  (3260,2300),(3500,2450),(3800,2560),(4120,2560),(4480,2390),(4820,2090),(5250,1900),(5700,1900),(6120,2060),
  (6480,2340),(6800,2540),(7000,2580),(7200,2580),(7400,2580)], float)
u = np.r_[0, np.cumsum(np.hypot(*np.diff(P, axis=0).T))]
cs = CubicSpline(u, P); uu = np.linspace(0, u[-1], 20000); q = cs(uu)
s = np.r_[0, np.cumsum(np.hypot(*np.diff(q, axis=0).T))]; L = s[-1]
STEP = 4; S = np.arange(0, L, STEP)
X, Z = np.interp(S, s, q[:,0]), np.interp(S, s, q[:,1])
X, Z = gaussian_filter(X, 6, mode='nearest'), gaussian_filter(Z, 6, mode='nearest')
S = np.r_[0, np.cumsum(np.hypot(np.diff(X), np.diff(Z)))]; L = S[-1]
at = lambda x: S[np.argmin(np.where((X < x), 9e9, X))]
mk = dict(ini=at(700), sal=at(1130), vacas=at(2020), via0=at(3060), via1=at(3335), tun0=at(3425), tun1=at(4090),
          ava0=at(4700), gal0=at(5560), gal1=at(5700), lago=at(6250), fin0=at(6860), fin=at(7120))
prof = PchipInterpolator([0, mk['sal'], mk['vacas'], mk['via0'], mk['via1'], mk['tun1'], mk['ava0'], mk['gal1'], mk['lago'], mk['fin0'], L],
                         [100, 100, 142, 196, 206, 238, 262, 312, 338, 370, 370])
Y = gaussian_filter(prof(S), 8, mode='nearest')
tx, tz = np.gradient(X, S), np.gradient(Z, S); ang = np.unwrap(np.arctan2(tz, tx)); curv = np.gradient(ang, S)
print('largo', round(L), 'radio min', round(1/np.abs(curv).max()), 'pend max', np.abs(np.gradient(Y, S)).max().round(3), {k: round(float(v)) for k, v in mk.items()})
json.dump(dict(p=[[round(float(a), 3) for a in t] for t in zip(X, Y, Z)], k={k: round(float(v), 1) for k, v in mk.items()}, sun=SUN.round(4).tolist()),
          open(OUT+'/via.json', 'w'), separators=(',', ':'))
# ---------- ruido ----------
rng = np.random.default_rng(7); PERM = rng.random((256, 256))
def vn(x, z):
    i, j = np.floor(x).astype(int), np.floor(z).astype(int); fx, fz = x-i, z-j
    ux, uz = fx**3*(fx*(fx*6-15)+10), fz**3*(fz*(fz*6-15)+10); dux, duz = 30*fx*fx*(fx*(fx-2)+1), 30*fz*fz*(fz*(fz-2)+1)
    g = lambda a, b: PERM[a & 255, b & 255]; a, b, c, d = g(i, j), g(i+1, j), g(i, j+1), g(i+1, j+1)
    k1, k2, k3 = b-a, c-a, a-b-c+d
    return a+k1*ux+k2*uz+k3*ux*uz, dux*(k1+k3*uz), duz*(k2+k3*ux)
AN = rng.random((256, 256))*2*np.pi; GX, GZ = np.cos(AN), np.sin(AN)
def gn(x, z):          # ruido de gradiente, -1..1
    i, j = np.floor(x).astype(int), np.floor(z).astype(int); fx, fz = x-i, z-j
    ux, uz = fx**3*(fx*(fx*6-15)+10), fz**3*(fz*(fz*6-15)+10)
    g = lambda a, b: GX[(i+a) & 255, (j+b) & 255]*(fx-a)+GZ[(i+a) & 255, (j+b) & 255]*(fz-b)
    a, b, c, d = g(0, 0), g(1, 0), g(0, 1), g(1, 1); return 1.5*(a+(b-a)*ux+(c-a)*uz+(a-b-c+d)*ux*uz)
def fbm(x, z, o):
    s = 0; a = .3
    for k in range(o): s = s+a*gn(x, z); a *= .5; x, z = 1.6*x-1.2*z+17, 1.2*x+1.6*z-9
    return s
def mont(x, z, o):     # cordillera de crestas afiladas con espolones
    wx, wz = fbm(x/1300+4, z/1300, 2)*420, fbm(x/1300, z/1300+9, 2)*420; x, z = (x+wx)/2100+3.3, (z+wz)/2100+8.1
    s = 0; w = 1; a = .55; n = 0
    for k in range(o):
        r = np.clip(1-np.abs(gn(x, z)), 0, 1)**1.7; r = r*w; w = np.clip(r*1.7, 0, 1); s = s+a*r; n += a; a *= .44
        x, z = 1.62*x-1.18*z+7.1, 1.18*x+1.62*z-3.7
    return np.clip(s/n*1.25-.22, 0, 2)
def pico(x, z, cx, cz, alto, R, giro):   # pirámide tipo Matterhorn
    dx, dz = x-cx+fbm(x/420, z/420, 5)*260, z-cz+fbm(x/420+7, z/420, 5)*260; r = np.hypot(dx, dz)/R; a = np.arctan2(dz, dx)+giro
    return alto*np.clip(1-r*(1-.27*np.abs(np.cos(2*a))**.7), 0, 1)**1.25
tree = cKDTree(np.c_[X, Z])
RIV = np.array([(3560,-9000),(3480,900),(3330,1700),(3190,2200),(3060,2700),(2860,3400),(2700,12000)], float)
rz = np.linspace(-9000, 12000, 9000); rx = PchipInterpolator(RIV[:,1], RIV[:,0])(rz)
def relieve(gx, gz, oct_, cell):
    d, i = tree.query(np.c_[gx.ravel(), gz.ravel()], workers=-1); d = d.reshape(gx.shape); i = i.reshape(gx.shape)
    ty = Y[i]; sd = (gx-X[i])*-tz[i]+(gz-Z[i])*tx[i]            # + = sur
    sg = gaussian_filter(np.sign(sd)*np.minimum(d, 400), max(24/cell, .6)); tyb = gaussian_filter(ty, max(90/cell, 1))
    tyb = tyb+(ty-tyb)*(1-sm(60, 260, d))
    sur = sm(-60, 60, sg); M = mont(gx, gz, oct_)
    nor = tyb+.2*np.minimum(d, 700)*sm(10, 200, d)+sm(60, 1300, d)*M*1080
    s_ = tyb-125*sm(25, 420, d)+sm(520, 1900, d)*M*1080
    h = nor*(1-sur)+s_*sur
    h = np.maximum(h, 150+pico(gx, gz, 10300, 2050, 2050, 2700, .5))+0*h; h = np.maximum(h, 60+pico(gx, gz, 4700, 6500, 1900, 2500, .2))
    h += fbm(gx/210, gz/210, 5)*46*sm(16, 130, d)+fbm(gx/38, gz/38, 3)*7*sm(8, 40, d)
    # cerro del túnel
    h += 185*np.exp(-((gx-3790)/235)**2-((gz-2470)/330)**2)*(.8+.6*fbm(gx/90, gz/90, 4))
    # garganta del viaducto
    dr = np.abs(gx-np.interp(gz, rz, rx)); fl = 122-.03*(gz-2230)*(gz > 2230)+.34*(2230-gz)*(gz < 2230)
    w = sm(26, 140, dr+fbm(gx/60, gz/60, 3)*34); act = sm(900, 1500, gz)*(1-sm(3000, 3700, gz))
    h = h*(1-act)+act*(np.minimum(h, fl)*(1-w)+h*w)
    return h, d, ty, S[i], dr
gx, gz = np.meshgrid(np.arange(0, W+1, CELL, float), np.arange(0, D+1, CELL, float))
h, d, ty, si, dr = relieve(gx, gz, 9, CELL)
# erosión por gotas (en lote)
def gotas(h, n, pasos=44):
    H, Wd = h.shape
    for lote in range(n):
        m = 60000; px, pz = rng.random(m)*(Wd-3)+1, rng.random(m)*(H-3)+1; vx = vz = np.zeros(m); sed = np.zeros(m); v = np.ones(m); agua = 1.
        gz_, gx_ = np.gradient(h); dh = np.zeros(h.size)
        for _ in range(pasos):
            k = pz.astype(int)*Wd+px.astype(int); ax, az = gx_.ravel()[k], gz_.ravel()[k]
            vx, vz = vx*.35-ax*.65, vz*.35-az*.65; nn = np.hypot(vx, vz)+1e-6
            nx, nz = np.clip(px+vx/nn, 1, Wd-2), np.clip(pz+vz/nn, 1, H-2); k2 = nz.astype(int)*Wd+nx.astype(int)
            dy = h.ravel()[k]-h.ravel()[k2]; v = np.sqrt(np.clip(v*v*.9+dy*.3, .02, 30)); cap = np.clip(dy, .02, 6)*v*agua*.5
            q_ = np.where(sed > cap, (sed-cap)*.3, -np.minimum((cap-sed)*.25, np.maximum(dy, 0)*.4)); sed -= q_
            dh += np.bincount(k, q_, h.size); px, pz = nx, nz; agua *= .97
        h = h+gaussian_filter(np.clip(dh.reshape(h.shape), -5, 4), .8)
    return h
h0 = h; h = gotas(h, 7); h = h0+(h-h0)*sm(20, 160, d)
# lago helado
LX, LZ = 6215, 2330; lr = np.hypot(gx-LX, (gz-LZ)*1.2)+fbm(gx/70, gz/70, 3)*40; ly = 338-17
h = np.where(True, h*sm(104, 190, lr)+ly*(1-sm(104, 190, lr)), h)
# explanadas de los pueblos
def plano(cx, cz, rx_, rz_, y, borde):
    global h
    e = np.maximum(np.abs(gx-cx)-rx_, 0)**2+np.maximum(np.abs(gz-cz)-rz_, 0)**2; m = 1-sm(0, borde, np.sqrt(e)); 
    h = h*(1-m)+(y+fbm(gx/45, gz/45, 2)*1.1*sm(9, 30, d))*m; return m
pl1 = plano(900, 2340, 210, 100, 99.4, 190); pl2 = plano(7110, 2520, 170, 80, 369.4, 170)
# corredor de la vía
f = 1-((si > mk['via0']) & (si < mk['via1'])); t_ = ((si > mk['tun0']+1) & (si < mk['tun1']-1)); f = f*(1-t_)
c = (1-sm(4.5, 46, d))*f; h = h*(1-c)+(ty-.62)*c
# mapas
gy, gxn = np.gradient(h, CELL); nn = np.sqrt(gxn**2+gy**2+1)
sh = np.ones_like(h); ho = np.hypot(SUN[0], SUN[2]); jj, ii = np.mgrid[0:h.shape[0], 0:h.shape[1]].astype(np.float32)
hs = h.astype(np.float32); r = 5.
while r < 1900:
    a = map_coordinates(hs, [jj+SUN[2]/ho*r/CELL, ii+SUN[0]/ho*r/CELL], order=1, mode='nearest')
    sh = np.minimum(sh, np.clip(.5+(hs+r*SUN[1]/ho-a)/(r*.05+1.2), 0, 1)); r *= 1.07
sh = gaussian_filter(sh, .8)
ao = np.clip(1-(gaussian_filter(h, 5)-h)/22-(gaussian_filter(h, 22)-h)/150, .25, 1)
slope = np.sqrt(gxn**2+gy**2)
ladera = np.exp(-((gx-5180)/340)**2)*(gz < np.interp(gx, X, Z)+90)
bos = sm(-.06, .1, fbm(gx/260+5, gz/260, 4))*(1-sm(.75, 1.1, slope))*(1-sm(110, 230, h-ty+fbm(gx/120, gz/120, 3)*90))*sm(13, 24, d)
bos *= (1-pl1)*(1-pl2)*sm(18, 40, dr)*sm(120, 170, lr)*(1-sm(.15, .5, ladera))
bos *= 1-np.exp(-((gx-2020)/210)**2-((gz-1960)/200)**2)     # pradera de las vacas
img = lambda *c: Image.fromarray(np.dstack([np.clip(x*255+.5, 0, 255).astype(np.uint8) for x in c]))
v = np.clip((h+100)/1800*65535, 0, 65535).astype(np.uint32)
Image.fromarray(np.dstack([v >> 8, v & 255, np.zeros_like(v)]).astype(np.uint8)).save(OUT+'/tex/altura.png', optimize=True)
img(.5-gxn/nn*.5, .5-gy/nn*.5, sh).save(OUT+'/tex/luz.jpg', quality=93, subsampling=0)
img(ao, bos, (1-sm(3, 9, d))*f).save(OUT+'/tex/mascara.jpg', quality=88)
# montañas lejanas
FC = 128; fx, fz = np.meshgrid(np.arange(-10240, 18433, FC, float), np.arange(-11264, 15361, FC, float))
fh = relieve(fx, fz, 6, FC)[0]; dentro = (fx > 250) & (fx < W-250) & (fz > 250) & (fz < D-250); fh = np.where(dentro, -60, fh)
v = np.clip((fh+100)/2600*65535, 0, 65535).astype(np.uint32)
Image.fromarray(np.dstack([v >> 8, v & 255, np.zeros_like(v)]).astype(np.uint8)).save(OUT+'/tex/lejos.png', optimize=True)
print('h', h.min().round(), h.max().round(), 'lejos', fh.max().round(), fx.shape, 'recorte', (h > 1700).mean())
if len(sys.argv) > 2:   # vista previa
    col = np.dstack([sh*.75*np.clip((-gxn*SUN[0]-gy*SUN[2]+SUN[1])/nn, 0, 1)+.25*ao]*3); col[bos > .5] *= [.45, .6, .5]; col[slope > .95] *= [.7, .66, .62]; col[d < 7] = [1, 0, 0]
    im = np.clip(col*255, 0, 255).astype(np.uint8); Image.fromarray(im).save(sys.argv[2])
    sys.stdout.write('tapa del túnel: '+str([int(h[int(np.interp(s_, S, Z)/CELL), int(np.interp(s_, S, X)/CELL)]-np.interp(s_, S, Y)) for s_ in np.linspace(mk['tun0']+6, mk['tun1']-6, 12)])+'\n')
    sys.stdout.write('viaducto: '+str([int(h[int(np.interp(s_, S, Z)/CELL), int(np.interp(s_, S, X)/CELL)]-np.interp(s_, S, Y)) for s_ in np.linspace(mk['via0'], mk['via1'], 14)])+'\n')
