"""Piezas compartidas por los tres niveles de la megaciudad. Estilo: ceramica china de 27 mil anos despues; nada de neon."""
from kit import *
def cornisa(w, d, z, v, mat, h=.5): box('cor', (w+v*2, d+v*2, h), (0, 0, z), None, mat, min(.12, h*.3), seg=1)
def alero(w, d, z, v, h, mat):
    """Techo de aleros levantados."""
    a, b = w/2, d/2; P = []; F = []; N = 6
    for t, zz in ((0, 0), (.35, .16), (.7, .45), (1, 1)):
        x, y = a+v-(v+a*.45)*t, b+v-(v+b*.45)*t
        for s in range(4):
            for i in range(N): k = i/N*2-1; e = abs(k)**5*v*.55*(1-t)**2; c = [(k*x, -y), (x, k*y), (-k*x, y), (-x, -k*y)][s]; P.append((c[0]*(1+e*.06), c[1]*(1+e*.06), z+h*zz+e))
    m = 4*N
    for r in range(3): F += [(r*m+i, r*m+(i+1) % m, (r+1)*m+(i+1) % m, (r+1)*m+i) for i in range(m)]
    F += [tuple(3*m+i for i in range(m)), tuple(m-1-i for i in range(m))]; malla('alero', P, F, mat, 30)
def costillas(w, d, h, x, y, z, n, g, mat, sale=.35):
    """Nervios en las cuatro caras, sin tapar las ventanas."""
    for i in range(n+1): [box('r', (g, sale*2, h), (x-w/2+w*i/n, y+s*d/2, z), None, mat, .04, seg=1) for s in (-1, 1)]
    m = max(2, round(n*d/w)); [box('r', (sale*2, g, h), (x+s*w/2, y-d/2+d*i/m, z), None, mat, .04, seg=1) for i in range(1, m) for s in (-1, 1)]
def pagoda(n, w, H, muro, techo, luz, cada=22, mengua=.86):
    with grupo(n):
        z = 0; box('b', (w+4, w+4, 1.2), (0, 0, .4), None, 'piedra', .1, seg=1)
        while z < H: h = cada*(.8+.2*w/30); box('c', (w, w, h), (0, 0, z+h/2+.8), None, f'vent|viv|{muro}|{luz}', .05, seg=1); costillas(w, w, h, 0, 0, z+h/2+.8, max(2, round(w/7)), .9, 'laca|7c2f22'); z += h; alero(w, w, z+.6, 3.2+w*.05, 3+w*.06, techo); w *= mengua; z += 1.8
        lathe('punta', [(w*.24, z), (w*.26, z+2), (.8, z+4), (1.2, z+6), (.4, z+8), (.3, z+16), (0, z+17)], (0, 0, 0), None, 'bronce', seg=14)
def calabaza(n, r, H, muro, luz, anillos=5):
    """Torre redonda de ceramica: un jarron habitado."""
    with grupo(n):
        P = [(r*(.78+.30*math.sin(i/24*PI*2.1+.5)*(1-i/40)), i/24*H) for i in range(25)]; q = lambda z: float(np.interp(z, [p[1] for p in P], [p[0] for p in P]))
        lathe('c', P+[(q(H)*.6, H+3), (0, H+4)], (0, 0, 0), None, f'vent|cap|{muro}|{luz}', seg=36)
        for i in range(anillos): z = H*(i+.6)/anillos; ring('a', q(z)+.4, .8, (0, 0, z), None, 'bronce', seg=36, sec=6); lathe('terraza', [(q(z-3)+.2, z-3.4), (q(z-3)+3, z-2.6), (q(z-3)+3, z-1.6), (q(z-3)+2.7, z-1.6), (q(z-3)+2.7, z-2.3), (q(z-3)+.2, z-2.3)], (0, 0, 0), None, 'porcelana', seg=36); [hoj((q(z-3)+2.1)*math.cos(a), (q(z-3)+2.1)*math.sin(a), z-1.8, 1.0) for a in np.linspace(0, 6.0, 9)]
        lathe('base', [(r*1.35, 0), (r*1.3, 1.5), (r*1.05, 4), (r*.9, 7)], (0, 0, 0), None, 'piedra', seg=36); [box('nerv', (.5, .9, H*.98), ((r*.62)*math.cos(a), (r*.62)*math.sin(a), H/2), None, 'bronce', .05, rot(0, 0, math.degrees(a)), seg=1) for a in ()]
_H = random.Random(3)
def hoj(x, y, z, r, c='hoja|5c7d42'): hojas(_H, [((x, y, z+r*.38), r*.72)], r*.42, c, 16)
def ladrillo(n, w, d, H, muro, luz, tipo='of', piel='bronce', cortes=3):
    """Torre con escalones, costillas y jardines en los retranqueos."""
    q = random.Random(n)
    with grupo(n):
        z = 0; box('b', (w+2, d+2, 5), (0, 0, 2.5), None, 'piedra', .15, seg=1); box('ent', (w*.5, d+2.6, 3.6), (0, 0, 1.9), None, f'luz|{luz}|1.1', .05, seg=1); [box('co', (.7, .7, 5), (x, s*(d/2+1.6), 2.5), None, piel, .06, seg=1) for s in (-1, 1) for x in np.linspace(-w*.4, w*.4, 6)]
        for k in range(cortes):
            h = H*(.5, .3, .2)[k] if cortes == 3 else H/cortes; ox, oy = q.uniform(-.06, .06)*w*k, q.uniform(-.06, .06)*d*k; box('c', (w, d, h), (ox, oy, z+h/2+4), None, f'vent|{tipo}|{muro}|{luz}', .1, seg=1); m = max(3, int(w/5)); costillas(w, d, h+1.5, ox, oy, z+h/2+4, m, .5, piel)
            for i in range(1, int(h/18)+1): cornisa(w, d, z+4+i*18, .7, piel, .6) if i*18 < h-4 else None
            z += h; cornisa(w, d, z+4.3, .5, 'piedra', .9); [hoj(ox+q.uniform(-.48, .48)*w, oy+s*d*.46, z+4.8, q.uniform(1, 1.9)) for _ in range(5) for s in (-1, 1)]; w *= .78; d *= .8
        [box('eq', (q.uniform(2, 5), q.uniform(2, 5), 3), (q.uniform(-.3, .3)*w, q.uniform(-.3, .3)*d, z+5.5), None, 'tubo', .1, seg=1) for _ in range(3)]; cyl('tq', 2.4, 5, (w*.2, 0, z+7), None, 'bronce', seg=16); cyl('an', .14, 16, (-w*.3, 0, z+12), None, 'acero_v', seg=6)
def concha(n, r, H, c, sem):
    """Edificio que los Kirks no construyen: lo cultivan."""
    q = random.Random(sem)
    with grupo(n):
        N, M = 40, 96; P = []; F = []
        for j in range(M):
            t = j/(M-1); a0 = t*2*PI*2.6; rr = r*(1-t)**.72+.3; cx, cy = math.cos(a0)*r*.38*(1-t), math.sin(a0)*r*.38*(1-t); z = H*(t**.86)
            for i in range(N): a = i/N*2*PI; e = 1+.10*math.cos(5*(a-a0*.4))+.045*math.sin(j*.9)*(1-t); P.append((cx+math.cos(a)*rr*e, cy+math.sin(a)*rr*e, z))
        F = [(j*N+i, j*N+(i+1) % N, (j+1)*N+(i+1) % N, (j+1)*N+i) for j in range(M-1) for i in range(N)]; malla('concha', P, F+[tuple((M-1)*N+i for i in range(N))], f'concha|{c}', 50)
        for k in range(34):
            j = q.randrange(5, int(M*.8)); i = q.randrange(N); p = Vector(P[j*N+i]); u = Vector(P[j*N+(i+1) % N])-p; v = Vector(P[(j+1)*N+i])-p; nn = u.cross(v).normalized(); s = q.uniform(.5, 1.25)*(1.6 if j < 14 else 1); W = Matrix.Translation(p) @ nn.to_track_quat('Z', 'Y').to_matrix().to_4x4(); lathe('poro', [(s*.8, -.5), (s*1.25, .1), (s*1.1, .5), (s*.8, .35), (s*.75, 0)], (0, 0, 0), None, f'concha|{c}', seg=14, M=W); cyl('luz', s*.76, .1, (0, 0, .08), None, 'luz|7fe0c8|.9' if q.random() < .4 else 'luz|ffc58a|1', seg=12, M=W)
def calle(Z):
    R = Z.R
    with grupo('farol'): lathe('p', [(.32, 0), (.3, .3), (.12, .6), (.09, 5.2), (0, 5.3)], (0, 0, 0), None, 'bronce', seg=12); tube('b', [(0, 0, 5.1), (0, -.5, 5.9), (0, -1.2, 5.8)], .05, None, 'bronce'); lathe('g', [(0, -.55), (.28, -.42), (.36, -.1), (.2, .14), (0, .16)], (0, -1.2, 5.5), None, 'luzn|ffd09a|11', seg=14); [ring('a', .345-.09*abs(k), .018, (0, -1.2, 5.32+k*.18), None, 'bronce', seg=14, sec=5) for k in (-1, 0, 1)]
    Z.solido('farol', ('o', 0, 0, 0, 5, .2))
    with grupo('banca'): box('a', (2.2, .5, .1), (0, 0, .46), None, 'madera', .03); [box('p', (.12, .46, .44), (s*.85, 0, .22), None, 'bronce', .02) for s in (-1, 1)]; box('r', (2.2, .06, .4), (0, .26, .8), None, 'madera', .02)
    Z.solido('banca', ('c', 0, 0, 0, .5, 2.2, .6))
    with grupo('auto'):
        T.core('c', [(-2.3, .5, .3, 0, .62, 4), (-1.9, .92, .42, 0, .68, 5), (0, 1.0, .48, 0, .7, 5), (1.7, .92, .42, 0, .66, 5), (2.3, .5, .26, 0, .58, 4)], None, 'porcelana|b9bfae', M=rot(-90) @ rot(0, 0, 0), nu=28, nv=16) if 0 else None
        S = [(-2.3, .7, .52, .80), (-1.9, .95, .36, 1.0), (-1.0, 1.0, .30, 1.12), (0, 1.0, .3, 1.12), (1.2, 1.0, .32, 1.02), (2.0, .92, .38, .88), (2.35, .6, .5, .74)]; P = [(s*w, y, z) for y, w, a, b in S for s, z in ((-.8, a), (-1, (a+b)/2), (-.86, b), (.86, b), (1, (a+b)/2), (.8, a))]; F = [(j*6+i, j*6+(i+1) % 6, (j+1)*6+(i+1) % 6, (j+1)*6+i) for j in range(6) for i in range(6)]+[(5, 4, 3, 2, 1, 0), tuple(36+i for i in range(6))]; malla('casco', P, F, 'porcelana|a8482f', 40)
        G = [(-1.5, .84, 1.05), (-.9, .72, 1.58), (.3, .72, 1.6), (1.25, .82, 1.05)]; malla('cab', [(s*w, y, z) for y, w, z in G for s in (-1, 1)], [(0, 2, 3, 1), (2, 4, 5, 3), (4, 6, 7, 5), (0, 6, 4, 2), (1, 3, 5, 7)], 'laca|11181a', 30); [box('f', (.36, .05, .08), (s*.55, 2.3, .66), None, 'luzn|fff0d8|14', .01) for s in (-1, 1)]; box('t', (1.3, .05, .06), (0, -2.33, .7), None, 'luzn|ff3a22|8', .01); [cyl('co', .42, .16, (s*.62, y, .22), None, 'bronce', seg=18) for s in (-1, 1) for y in (-1.45, 1.45)]; [cyl('l', .3, .03, (s*.62, y, .13), None, 'luz|7fd4e8|1.4', seg=14) for s in (-1, 1) for y in (-1.45, 1.45)]
    Z.solido('auto', ('c', 0, 0, 0, 1.5, 2, 4.7))
    for i, (c, p) in enumerate((('c8653a', 'e8dcc0'), ('2f6f6a', 'd8a048'), ('8e3b46', 'efe3c8'))):
        with grupo(f'puesto{i}'):
            for x in (-1.7, 1.7):
                for y in (-1.1, 1.1): cyl('p', .05, 2.7, (x, y, 1.35), None, 'madera', seg=7)
            N = 8; malla('toldo', [(-2.1+4.2*a/N, y, 2.75+(.5 if y == 0 else 0)-.12*math.sin(a/N*PI)) for y in (-1.6, 0, 1.6) for a in range(N+1)], [(j*(N+1)+a, j*(N+1)+a+1, (j+1)*(N+1)+a+1, (j+1)*(N+1)+a) for j in range(2) for a in range(N)], 'tela|'+c, 40); [box('fr', (.46, .02, .28), (-1.85+k*.53, -1.6, 2.62), None, 'tela|'+(c if k % 2 else p), .005) for k in range(8)]
            box('mesa', (3.4, .9, .1), (0, -.9, .95), None, 'madera', .02); box('fal', (3.3, .06, .9), (0, -1.3, .48), None, 'tela|'+p, .01); q = random.Random(i)
            for k in range(26): x, y = q.uniform(-1.55, 1.55), q.uniform(-1.2, -.6); lathe('m', [(0, 0), (.09, .02), (.12, .1), (.05, .2), (0, .2)], (x, y, 1.0), None, 'concha|'+q.choice(('e0a040', 'b8432e', '7f9a4a', 'd8d0b0', '6a4a7a')), seg=8)
            [lathe('jar', [(0, 0), (.16, 0), (.2, .25), (.1, .45), (.12, .5), (0, .5)], (-1.4+k*.45, .7, 0), None, 'porcelana|'+q.choice(('d8d0bc', '4a7a86', '8a4a32')), seg=12) for k in range(7)]; lathe('foco', [(0, -.2), (.14, -.12), (.14, .05), (0, .14)], (0, 0, 2.45), None, 'luz|ffc27a|4', seg=10)
        Z.solido(f'puesto{i}', ('c', 0, -.9, 0, 1, 3.4, .9), ('c', 0, .7, 0, .6, 3.2, .4))
    with grupo('jardinera'): lathe('m', [(1.4, 0), (1.6, .1), (1.7, .6), (1.5, .62), (1.45, .5), (0, .5)], (0, 0, 0), None, 'porcelana|c8bea6', seg=24)
    Z.solido('jardinera', ('o', 0, 0, 0, .65, 1.7))
