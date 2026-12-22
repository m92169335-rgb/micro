# Ruido, montañas y erosión que comparten los mundos.
import numpy as np
from scipy.ndimage import gaussian_filter
sm = lambda a, b, x: (lambda t: t*t*(3-2*t))(np.clip((x-a)/(b-a), 0, 1))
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
