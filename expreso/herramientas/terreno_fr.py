# Hornea Francia: baja de los Alpes a los campos de lavanda. Uso: python terreno_fr.py <carpeta expreso> [vista.png]
import sys, json, numpy as np
from scipy.interpolate import CubicSpline, PchipInterpolator
from scipy.ndimage import gaussian_filter, map_coordinates
from scipy.spatial import cKDTree
from PIL import Image
import ruidos; from ruidos import sm, fbm, mont, pico, gotas
ruidos.rng = np.random.default_rng(23); rng = np.random.default_rng(41)
OUT = sys.argv[1]; W, D, CELL = 8192, 4096, 4
SUN = np.array([.50, .60, .62]); SUN /= np.linalg.norm(SUN)
# ---------- vía ----------
P = np.array([(520,2050),(700,2050),(900,2050),(1100,2050),(1480,1950),(1850,1720),(2200,1630),(2600,1690),(2950,1830),(3300,2080),(3620,2300),(3900,2420),
  (4200,2480),(4520,2420),(4860,2200),(5260,2000),(5700,1970),(6120,2110),(6480,2330),(6800,2470),(7000,2500),(7200,2500),(7400,2500)], float)
u = np.r_[0, np.cumsum(np.hypot(*np.diff(P, axis=0).T))]; q = CubicSpline(u, P)(np.linspace(0, u[-1], 20000))
s = np.r_[0, np.cumsum(np.hypot(*np.diff(q, axis=0).T))]; S = np.arange(0, s[-1], 4)
X, Z = [gaussian_filter(np.interp(S, s, q[:, i]), 6, mode='nearest') for i in (0, 1)]
S = np.r_[0, np.cumsum(np.hypot(np.diff(X), np.diff(Z)))]; L = S[-1]; at = lambda x: S[np.argmin(np.where(X < x, 9e9, X))]
mk = dict(ini=at(700), sal=at(1130), ovejas=at(1760), tun0=at(2420), tun1=at(2800), via0=at(3760), via1=at(4040), campos=at(4500), fuga0=at(4900), fuga1=at(6640), fin0=at(6860), fin=at(7120), gal0=1e6, gal1=1e6)
prof = PchipInterpolator([0, mk['sal'], mk['ovejas'], mk['tun0'], mk['tun1'], mk['via0'], mk['via1'], mk['campos'], mk['fuga0'], mk['fuga1'], mk['fin0'], L], [400, 400, 385, 355, 340, 292, 286, 262, 246, 180, 176, 176])
Y = gaussian_filter(prof(S), 8, mode='nearest'); tx, tz = np.gradient(X, S), np.gradient(Z, S); curv = np.gradient(np.unwrap(np.arctan2(tz, tx)), S)
print('largo', round(L), 'radio min', round(1/np.abs(curv).max()), 'pend max', np.abs(np.gradient(Y, S)).max().round(3), {k: round(float(v)) for k, v in mk.items()})
tree = cKDTree(np.c_[X, Z]); RIV = np.array([(4300,-9000),(4260,300),(4060,1200),(3930,1900),(3890,2420),(3960,3000),(3820,3700),(3700,12000)], float)
rz = np.linspace(-9000, 12000, 9000); rx = PchipInterpolator(RIV[:, 1], RIV[:, 0])(rz); AGUA = lambda z: 219-.018*(z-2420)*(z > 2420)+.03*(2420-z)*(z < 2420)
json.dump(dict(p=[[round(float(a), 3) for a in t] for t in zip(X, Y, Z)], k={k: round(float(v), 1) for k, v in mk.items()}, sun=SUN.round(4).tolist(), rio=[[round(float(np.interp(z_, rz, rx)), 1), round(float(AGUA(z_)), 2), z_] for z_ in range(700, 5001, 50)]), open(OUT+'/via_fr.json', 'w'), separators=(',', ':'))
def relieve(gx, gz, oct_, cell):
    d, i = tree.query(np.c_[gx.ravel(), gz.ravel()], workers=-1); d = d.reshape(gx.shape); i = i.reshape(gx.shape); ty = Y[i]
    sd = (gx-X[i])*-tz[i]+(gz-Z[i])*tx[i]; sg = gaussian_filter(np.sign(sd)*np.minimum(d, 400), max(24/cell, .6)); tyb = gaussian_filter(ty, max(140/cell, 1)); tyb = tyb+(ty-tyb)*(1-sm(60, 260, d))
    sur = sm(-60, 60, sg); M = mont(gx, gz, oct_); E = sm(1900, 3900, gx+fbm(gx/700, gz/700, 2)*600)          # E: 0 Alpes, 1 Provenza
    nA = tyb+.2*np.minimum(d, 700)*sm(10, 200, d)+sm(60, 1300, d)*M*1120; sA = tyb-110*sm(25, 420, d)+sm(520, 1900, d)*M*1120
    nP = tyb+.05*np.minimum(d, 900)*sm(30, 300, d)+sm(420, 2300, d)*M*560; sP = tyb-34*sm(25, 500, d)+sm(800, 2700, d)*M*430
    A = nA*(1-sur)+sA*sur; Pv = nP*(1-sur)+sP*sur; h = A*(1-E)+Pv*E
    h = np.maximum(h, 150+pico(gx, gz, -2600, 900, 2300, 3300, .5)); h = np.maximum(h, 120+1250*np.clip(1-np.hypot(gx-6600, (gz+3600)*1.25)/4600, 0, 1)**1.5*(1+.25*fbm(gx/600, gz/600, 4)))
    h += fbm(gx/210, gz/210, 5)*(46*(1-E)+20*E)*sm(16, 150, d)+fbm(gx/38, gz/38, 3)*(7*(1-E)+1.3*E)*sm(8, 40, d)
    h += 170*np.exp(-((gx-2610)/200)**2-((gz-1700)/330)**2)*(.85+.5*fbm(gx/90, gz/90, 4))
    dr = np.abs(gx-np.interp(gz, rz, rx)); ag = AGUA(gz); w = sm(20, 118, dr+fbm(gx/60, gz/60, 3)*26); act = sm(300, 1100, gz)*(1-sm(5200, 7000, gz))
    fondo = ag-3.2+sm(9, 24, dr)*5.2; h = h*(1-act)+act*(np.minimum(h, fondo)*(1-w)+h*w); return h, d, ty, S[i], dr, E
gx, gz = np.meshgrid(np.arange(0, W+1, CELL, float), np.arange(0, D+1, CELL, float)); h, d, ty, si, dr, E = relieve(gx, gz, 9, CELL)
h0 = h; h = gotas(h, 6); h = h0+(h-h0)*sm(20, 160, d)*sm(22, 60, dr)*(1-.6*E)
def plano(cx, cz, rx_, rz_, y, borde):
    global h
    e = np.maximum(np.abs(gx-cx)-rx_, 0)**2+np.maximum(np.abs(gz-cz)-rz_, 0)**2; m = 1-sm(0, borde, np.sqrt(e)); h = h*(1-m)+(y+fbm(gx/45, gz/45, 2)*1.1*sm(9, 30, d))*m; return m
pl1 = plano(900, 1970, 210, 100, 399.4, 190); pl2 = plano(7090, 2430, 190, 100, 175.4, 200)
MX, MZ = 7010, 2252; mo = np.hypot(gx-MX, gz-MZ); h = h+(195+fbm(gx/40, gz/40, 2)*.8-h)*(1-sm(16, 86, mo))       # loma del molino
f = 1-((si > mk['via0']) & (si < mk['via1'])); f = f*(1-((si > mk['tun0']+1) & (si < mk['tun1']-1))); c = (1-sm(4.5, 46, d))*f; h = h*(1-c)+(ty-.62)*c
gy, gxn = np.gradient(h, CELL); nn = np.sqrt(gxn**2+gy**2+1); sh = np.ones_like(h); ho = np.hypot(SUN[0], SUN[2]); jj, ii = np.mgrid[0:h.shape[0], 0:h.shape[1]].astype(np.float32); hs = h.astype(np.float32); r = 5.
while r < 1900:
    a = map_coordinates(hs, [jj+SUN[2]/ho*r/CELL, ii+SUN[0]/ho*r/CELL], order=1, mode='nearest'); sh = np.minimum(sh, np.clip(.5+(hs+r*SUN[1]/ho-a)/(r*.05+1.2), 0, 1)); r *= 1.07
sh = gaussian_filter(sh, .8); ao = np.clip(1-(gaussian_filter(h, 5)-h)/22-(gaussian_filter(h, 22)-h)/150, .25, 1); slope = np.sqrt(gxn**2+gy**2)
# ---------- campos: una cuadrícula girada, cada parcela con su cultivo ----------
AN = np.radians(76); cu, su = np.cos(AN), np.sin(AN); U = gx*cu+gz*su; V = -gx*su+gz*cu; LU, LV = 150, 92
iu, iv = np.floor(U/LU).astype(int), np.floor(V/LV).astype(int); fu, fv = (U/LU-iu)*LU, (V/LV-iv)*LV; borde = np.minimum(np.minimum(fu, LU-fu), np.minimum(fv, LV-fv))
tab = rng.random((512, 512)); tipo = tab[iu % 512, iv % 512]; util = sm(3990, 4120, gx)*(1-sm(.20, .30, gaussian_filter(slope, 4)))*(1-sm(620, 800, d))*sm(7, 10, d)*sm(150, 175, dr)*(1-sm(.0, .02, pl2))*sm(70, 84, mo)*(gx < 7900)
util = (util > .5)*sm(3, 6, borde); lav = util*(tipo < .56); tri = util*((tipo >= .56) & (tipo < .74)); gir = util*((tipo >= .74) & (tipo < .86)); campo = np.maximum(lav, np.maximum(tri, gir))
lomas = (1-sm(150, 200, dr)*0); bos = sm(-.06, .1, fbm(gx/260+5, gz/260, 4))*(1-sm(.75, 1.1, slope))*(1-sm(110, 230, h-ty+fbm(gx/120, gz/120, 3)*90))
bosP = sm(.10, .2, fbm(gx/210+5, gz/210, 4)+.10*sm(200, 700, d))*.7*(1-sm(.6, 1.0, slope))*(1-sm(420, 620, h)); bos = (bos*(1-E)+bosP*E)*sm(13, 24, d)*(1-pl1)*(1-pl2)*sm(26, 40, dr)*sm(40, 60, mo)
bos *= (campo < .01)*(gaussian_filter((campo > .1).astype(float), 1.5) < .12); bos *= 1-np.exp(-((gx-1760)/190)**2-((gz-1700)/200)**2)
img = lambda *c: Image.fromarray(np.dstack([np.clip(x*255+.5, 0, 255).astype(np.uint8) for x in c])); T = OUT+'/tex/fr_'
def alto(h, n, k): v = np.clip((h+100)/k*65535, 0, 65535).astype(np.uint32); Image.fromarray(np.dstack([v >> 8, v & 255, np.zeros_like(v)]).astype(np.uint8)).save(T+n+'.png', optimize=True)
alto(h, 'altura', 1800); img(.5-gxn/nn*.5, .5-gy/nn*.5, sh).save(T+'luz.jpg', quality=92, subsampling=0); img(ao, bos, (1-sm(3, 9, d))*f).save(T+'mascara.jpg', quality=88)
img(lav, tri, gir).quantize(48).convert('RGB').save(T+'campo.png', optimize=True)
FC = 128; fx, fz = np.meshgrid(np.arange(-10240, 18433, FC, float), np.arange(-11264, 15361, FC, float)); fh = relieve(fx, fz, 6, FC)[0]; dentro = (fx > 250) & (fx < W-250) & (fz > 250) & (fz < D-250); alto(np.where(dentro, -60, fh), 'lejos', 2600)
print('h', h.min().round(), h.max().round(), 'lav m2', int(lav.sum()*16), 'cerca', int((lav*(d < 120)).sum()*16), 'fin', h[int(2430/4), int(7090/4)])
if len(sys.argv) > 2:
    col = np.dstack([sh*.75*np.clip((-gxn*SUN[0]-gy*SUN[2]+SUN[1])/nn, 0, 1)+.25*ao]*3)*np.array([.75, .8, .5]); col[bos > .4] *= [.5, .7, .5]
    for m, k in ((lav, (.75, .5, 1.3)), (tri, (1.4, 1.1, .5)), (gir, (1.5, 1.2, .1))): col[m > .5] *= k
    col[slope > .95] *= [1.2, 1.1, 1.3]; col[dr < 12] = [.1, .6, .6]; col[d < 7] = [1, 0, 0]; Image.fromarray(np.clip(col*255, 0, 255).astype(np.uint8)).save(sys.argv[2]); q = lambda s_: int(h[int(np.interp(s_, S, Z)/CELL), int(np.interp(s_, S, X)/CELL)]-np.interp(s_, S, Y))
    print('túnel', [q(v) for v in np.linspace(mk['tun0']+6, mk['tun1']-6, 12)], 'puente', [q(v) for v in np.linspace(mk['via0'], mk['via1'], 14)])
