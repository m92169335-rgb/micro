# Cuadras y edificios completos, modelados en Blender. Uso: m_ciudad.py <carpeta> <cuadras|la1|la2|la3|la4>
from casa import *
OUT, CUAL = sys.argv[1], sys.argv[2]
# ---------- calles y banquetas ----------
def cuadras():
    # lámina horneada: x de −20.5 a 20.5, z de −28.5 a 28.5 (la imagen va con y de Blender hacia arriba)
    def losa(n, x0, x1, z0, z1):
        a = Pieza(n, G(((x0 if x1-x0 > 20 else (x0+x1)/2), 0, (z0+z1)/2))); bm = bmesh.new(); f = bm.faces.new([bm.verts.new(G(p)) for p in ((x0, 0, z1), (x1, 0, z1), (x1, 0, z0), (x0, 0, z0))]); a._mete(bm, 'asfalto', '#ffffff', 0)
    losa('v_calleA', -20.5, 20.5, 10.5, 28.5); losa('v_calleB', -20.5, 20.5, -8.5, 9.5); losa('v_cruceA', -20.5, -2.5, -27.5, -9.5); losa('v_cruceB', -.5, 17.5, -27.5, -9.5)
    for est, lar, cg, r in (('la', 3.0, '#b3aca0', 2.6), ('pa', 1.2, '#a29f9a', 1.6), ('to', 2.0, '#94969b', 2.0)):
        a = Pieza('v_acera_'+est, (200, 0, 0)); m, hh, g = 41, .16, .3; bm = bmesh.new()
        def anillo(d, y, n=5):
            q = []
            for sx, sz, a0 in ((1, 1, 0), (-1, 1, 90), (-1, -1, 180), (1, -1, 270)):
                R_ = max(.05, r-d)
                for i in range(n+1): t = math.radians(a0+90*i/n); q.append(((m-r)*sx+R_*math.cos(t), y, (m-r)*sz+R_*math.sin(t)))
            return q
        A = anillo(g, hh); bm.faces.new([bm.verts.new(G((x+200, y, z))) for x, y, z in A][::-1]); a._mete(bm, 'acera', '#ffffff', 0)
        bm = bmesh.new(); capas = [anillo(0, -.25), anillo(0, hh-.025), anillo(.025, hh), anillo(g-.02, hh), anillo(g, hh-.01)]
        for q0, q1 in zip(capas, capas[1:]):
            n = len(q0)
            for i in range(n): bm.faces.new([bm.verts.new(G((p[0]+200, p[1], p[2]))) for p in (q0[i], q1[i], q1[(i+1) % n], q0[(i+1) % n])])
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces); a._mete(bm, 'concreto', cg, .0)
        for l in range(4):     # juntas del cordón y losetas de los cruces
            L = lambda u, y, d: {0: (u, y, m-d), 1: (m-d, y, -u), 2: (-u, y, -m+d), 3: (-m+d, y, u)}[l]; k = int((m*2-2*r)/lar)
            bm = bmesh.new()
            for i in range(k+1):
                u = -m+r+i*(m*2-2*r)/k; e = .008 if est != 'la' else .006
                for q in ([(u-e, hh+.002, .0), (u+e, hh+.002, .0), (u+e, hh+.002, g), (u-e, hh+.002, g)], [(u-e, 0, -.003), (u+e, 0, -.003), (u+e, hh, -.003), (u-e, hh, -.003)]): bm.faces.new([bm.verts.new(G((c[0]+200, c[1], c[2]))) for c in (L(*p) for p in q)])
            a._mete(bm, 'mate', HM(cg, .45), 0)
            for sg in (-1, 1):
                bm = bmesh.new(); u0 = sg*(m-r-1.1); w = 1.1 if est != 'pa' else .9; ct = {'la': '#c9a23a', 'pa': '#cfcbc2', 'to': '#d9b23a'}[est]
                bm.faces.new([bm.verts.new(G((c[0]+200, c[1], c[2]))) for c in (L(u0-w, hh+.006, g+.12), L(u0+w, hh+.006, g+.12), L(u0+w, hh+.006, g+.8), L(u0-w, hh+.006, g+.8))]); a._mete(bm, 'concreto', ct, 0)
        # tierra de los árboles y rejas de ventilación no van aquí: las pone la ciudad
    a = Pieza('alcorque', (400, 0, 0)); A_ = lambda x, y, z: G((x+400, y, z)); a.caja(A_(0, .004, 0), (1.5, 1.5, .02), 'mate', '#3a2c20', 0)   # reja de fierro al pie de cada árbol
    for s in (-1, 1): a.caja(A_(s*.78, .012, 0), (.08, 1.64, .04), 'metal', '#3a3d40', .008); a.caja(A_(0, .012, s*.78), (1.64, .08, .04), 'metal', '#3a3d40', .008)
    for i in range(24):
        t = i/24*2*math.pi; k = .74/max(abs(math.cos(t)), abs(math.sin(t))); a.cil(A_(.3*math.cos(t), .025, .3*math.sin(t)), A_(k*math.cos(t), .025, k*math.sin(t)), .022, seg=4, mat='metal', col='#44484c')
    for q in (.3, .52): [a.cil(A_(q*math.cos(i*math.pi/10), .027, q*math.sin(i*math.pi/10)), A_(q*math.cos((i+1)*math.pi/10), .027, q*math.sin((i+1)*math.pi/10)), .02, seg=4, mat='metal', col='#44484c') for i in range(20)]
    terminar(OUT+'/ep_ciudad.glb', 0, 1, 0, 40)
# ---------- Los Ángeles, bajos: lote de 18 × 18, el frente mira a +z ----------
W = 18
def huecos(an, n, y, w, h, tipo='v', est=None, sin=()): return [(-an/2+(i+.5)*an/n, y, w, h, tipo, est) for i in range(n) if i not in sin]
def mercado(e):
    c = '#ffffff'; H = 4.9; L = e.lados(W, W); L[0].muro(W, 0, H, [(-5.6, .5, 5.4, 2.7, 'd', '#2f3a40'), (0, .12, 1.9, 2.9, 'p', '#2f5f4a'), (5.6, .5, 5.4, 2.7, 'd', '#2f3a40')], c); L[1].muro(W, 0, H, [(5.6, .5, 5.0, 2.7, 'd', '#2f3a40')]+[(x, 2.4, 1.3, .9, 'v') for x in (-6, -3, 0)], c); L[3].muro(W, 0, H, [(-5.6, .5, 5.0, 2.7, 'd', '#2f3a40'), (4, .12, 1.0, 2.2, 'p', '#7a3b2a')], c); L[2].muro(W, 0, H, [(-4, .12, 1.1, 2.2, 'p', '#5a6468'), (3, 2.2, 1.6, .9, 'v')], c)
    e.azotea(W-.6, W-.6, H-.1, n=5); e.pretil(W, W, H, .8, c, copa='#a5563a'); f = L[0]; f.b(8, 1.5, .5, c, 0, H+.8, -.1, 'yeso', .03); f.b(8.4, .2, .7, '#a5563a', 0, H+2.3, -.1, 'concreto', .02); f.rotulo('MERCADO', 0, H+.95, 6.6, 1.15, '#1f5a46', '#ffe9b0', True)
    f.toldo(-5.6, 3.35, 5.8, '#2f7f5a'); f.toldo(5.6, 3.35, 5.8, '#2f7f5a'); L[1].toldo(5.6, 3.35, 5.4, '#2f7f5a'); L[3].toldo(-5.6, 3.35, 5.4, '#2f7f5a')
    for l in L: l.cornisa(W, H-.1, '#a5563a', .8, 'concreto')
    if e.D:
        for x in (-7, -5.8, 4.4, 5.6, 6.8):   # cajas de fruta en la banqueta
            f.b(1.05, .5, .7, MA, x, 0, .55, 'madera', .01); c2 = cual('#d8402c', '#ef9a28', '#86b53a', '#efcf45'); [f.o(x-.4+i*.2, .56+rr.uniform(0, .05), .35+j*.2, .09, c2, 'laca', 6) for i in range(5) for j in range(3)]
        f.b(1.0, 1.7, .55, '#dfe8ec', 2.0, 0, .4, 'laca', .04); f.letras('HIELO', 2.0, 1.2, .24, '#1c62d6', 'laca', .68, .02); L[1].tuberias(-7.6); L[3].bajante(7.8, H); L[1].bajante(-8.6, H); [f.lampara(x, 4.2) for x in (-7.6, -3.4, 3.4, 7.6)]; L[2].b(2.0, 1.3, 1.1, '#3f6a4a', 5, 0, .7, 'laca', .03); L[2].b(2.05, .1, 1.15, '#2a2f2c', 5, 1.3, .7, 'mate', .02)
def mision(e):
    c = '#ffffff'; H = 7.4; L = e.lados(W-2, W-3); d = '#5f3a24'
    A = [(-6, .1, 2.5, 3.1, 'h', 2.4), (-2.9, .1, 2.5, 3.1, 'h', 2.4), (.2, .1, 2.5, 3.1, 'h', 2.4), (3.3, .1, 2.5, 3.1, 'h', 2.4), (6.4, .1, 2.2, 3.1, 'h', 2.4)]; f = Lado(e, 0, 7.5+1.2); f.muro(W-2, 0, 3.9, A, c)
    e.techo(W-2, 1.4, 3.9, '#a5714e', 0, 8.0); f2 = L[0]; f2.muro(W-2, 0, H, [(x, 4.6, 1.2, 1.7, 'v', d) for x in (-6, -3, 3, 6)]+[(0, 4.0, 1.5, 2.4, 'p', d)], c); Lado(e, 0, 7.5-1.15).muro(W-2, 0, 3.9, [(-5.2, .6, 3.2, 2.2, 'd', d), (0, .1, 1.6, 2.6, 'p', d), (5.0, .6, 3.2, 2.2, 'd', d)], HM('#f3e2c4', 1))
    for l in (1, 3): L[l].muro(W-3, 0, H, [(x, .95, 1.2, 1.6, 'v', d) for x in (-5, -1, 3)]+[(x, 4.6, 1.2, 1.7, 'v', d) for x in (-5, -1, 3, 6)], c)
    L[2].muro(W-2, 0, H, [(x, y, 1.1, 1.5, 'v', d) for x in (-6, -2, 2, 6) for y in (1.0, 4.6)], c); e.tejado(W-2, W-3, H, 2.3, .75)
    if e.D:
        for x, *_ in A:    # medio arco y columnas
            for s in (-1, 1): f.cara([(x+s*1.27, 3.21, .004), (x+s*1.27, 2.0, .004), (x+s*1.16, 2.45, .004), (x+s*.9, 2.85, .004), (x+s*.5, 3.1, .004), (x, 3.21, .004)][::-s], 'yeso', c)
        for x in (-7.55, -4.45, -1.35, 1.75, 4.85, 7.7): f.b(.75, .2, .55, HM('#d9c6a4', 1), x, 1.9, 0, 'concreto', .03); f.b(.8, .3, .6, HM('#c9b794', 1), x, 0, 0, 'concreto', .03)
        f2.balcon(0, 4.02, 4.2, 1.2, '#d9c6a4'); [f2.b(1.5, .12, .3, '#b5613c', x, 6.42, .1, 'teja', .03) for x in (-6, -3, 3, 6)]; [f.lampara(x, 3.0) for x in (-4.45, 1.75)]; L[1].vid(6.4, 0, 1.6, 6); f.maceta(-1.35, .0, .5, 1.6); f.maceta(1.75, 0, .5, 1.6); L[3].vid(-3, 0, 1.4, 5); f.letras('GALERÍA', -5.2, 3.35, .42, '#5f3a24', 'madera', .03, .05)
    e.b(3.4, 3.6, 3.4, c, -5.6, H+1.0, -2, 'yeso', .02); e.tejado(3.4, 3.4, H+4.6, 1.3, .35, x=-5.6, z=-2)
    if e.D: t = Lado(e, 0, 1.7, 0, -5.6, -2); [Lado(e, i, 1.7, 0, -5.6, -2).cara([(-.6, H+2.6, .01), (.6, H+2.6, .01), (.6, H+3.8, .01), (.35, H+4.15, .01), (-.35, H+4.15, .01), (-.6, H+3.8, .01)], 'mate', '#33241a') for i in range(4)]
def motel(e):
    c = '#ffffff'; H = 6.4; f = e.lado(0, 1.5); an = W; D = '#e2674a'
    for y in (0, 3.2): f.muro(an, y, y+3.2, [q for i in range(4) for q in ((-6.75+i*4.5-.9, y+.08, 1.0, 2.2, 'p', D), (-6.75+i*4.5+.85, y+.9, 1.5, 1.3, 'v'))], c)
    for i, d in ((1, 9), (3, 9)): Lado(e, i, d, 3.75 if i == 1 else -3.75).muro(10.5, 0, H, [(0, y, 1.1, 1.1, 'v') for y in (1.3, 4.4)], c)
    e.lado(2, 9).muro(an, 0, H, [(x, y, .9, .7, 'v') for x in (-7.5, -3, 1.5, 6) for y in (1.9, 5.0)], c)
    e.b(an, .22, 1.9, '#d9d2c4', 0, 3.1, 2.4, 'concreto', .02); e.b(an+.8, .3, 13.2, '#f1ece0', 0, H, -2.9, 'concreto', .03); e.b(an+.84, .16, 13.24, '#3fa7a0', 0, H+.08, -2.9, 'laca', .02); f2 = e.lado(0, 3.3); f2.baranda(-9, 9, 3.32, 0, '#3fa7a0', 1.0, .22)
    [e.b(.14, 3.1+(3.0 if y else 0)*0, .14, '#3fa7a0', x, y, 3.25, 'metal', .01) for x in (-8.8, -4.4, 0, 4.4, 8.8) for y in (0, 3.3)]
    e.techo(W, 5.6, .03, '#6b6862', 0, 6.2)
    if e.D:
        for i in range(13): e.b(.32, .05, 1.2, '#c9c2b4', 8.9+0, .24+i*.25, 5.0-i*.12, 'concreto', 0, 90) if 0 else e.b(1.2, .06, .3, '#c9c2b4', 7.9, .24+i*.255, 7.2-i*.3, 'concreto', .01)
        [e.a.cil(G((x, .2, 7.35)), G((x, 3.3, 3.5)), .05, seg=6, mat='metal', col='#3fa7a0') for x in (7.3, 8.5)]; [f.lampara(-6.75+i*4.5-.05, y+2.5) for i in range(4) for y in (0, 3.2)]; [f.b(.7, .5, .35, '#cfd2cf', -6.75+i*4.5+.85, y+.35, .16, 'metal', .02) for i in range(4) for y in (0, 3.2)]
        [e.b(.1, .02, 4.2, '#e9e5da', -8.6+i*2.9, .035, 6.4, 'mate', 0) for i in range(6)]
        for x in (-7.2, 1.6): e.b(1.6, .09, .16, '#c9c2b4', x, 0, 4.4, 'concreto', .02)
    e.b(.4, 8.2, .4, '#e2674a', -7.6, 0, 8.3, 'metal', .03); s = Lado(e, 1, 0, 0, -7.6, 8.3)
    for i in (1, 3): s = Lado(e, i, .12, 0, -7.6, 8.3); s.b(2.6, 3.2, .2, '#163f58', -.1, 5.2, -.02, 'laca', .06); s.letras('MOTEL', -.1, 7.1, .62, '#ff6b8a', 'neonA', .1, .05, 2.2); s.letras('ALBERCA', -.1, 6.4, .34, '#7fe8ff', 'neonA', .1, .04, 2.0); s.letras('HAY LUGAR', -.1, 5.6, .32, '#ffe08a', 'neonY', .1, .04, 2.1)
def cafeteria(e):
    R_ = 3.4; H = 4.0; cr = '#d6dde0'; n = 8 if e.D else 3; Z0 = 2
    def anillo(y0, y1, mat, col, inf=0, esp=0):
        q = []
        for sx, sz, a0 in ((1, 1, 90), (-1, 1, 180)):
            for i in range(n+1): t = math.radians(a0-90+90*i/n) if sx > 0 else math.radians(a0-90+90*i/n); q.append(((8.2-R_)*sx+(R_+inf)*math.cos(t), (7.5-R_)+(R_+inf)*math.sin(t)))
        q = [(8.2+inf, -6.5-inf)]+q+[(-8.2-inf, -6.5-inf)]; m = len(q)
        for i in range(m): (x0, z0), (x1, z1) = q[i], q[(i+1) % m]; e.cara([(x1, y0, z1), (x0, y0, z0), (x0, y1, z0), (x1, y1, z1)], mat, col)
        return q
    anillo(0, .95, 'laca', '#c8322f'); [anillo(.18+i*.2, .25+i*.2, 'metal', cr, .03) for i in range(4 if e.D else 1)]; anillo(.95, 2.75, 'ventana', '#b89a62', -.08); anillo(2.75, H, 'laca', '#eef2f2'); [anillo(3.0+i*.24, 3.08+i*.24, 'neonA', c, .06) for i, c in enumerate(('#ff5a5a', '#48d8ff'))]; q = anillo(H, H+.3, 'metal', cr, .28); anillo(2.7, 2.78, 'metal', cr, .1)
    e.cara([(x, H+.3, z) for x, z in q], 'concreto', '#c9c4ba'); e.cara([(x, H, z) for x, z in q][::-1], 'metal', cr); f = e.lado(0, 7.5)
    f.b(2.4, 2.75, .5, '#eef2f2', 0, 0, .1, 'laca', .08); f.b(1.7, 2.35, .06, '#8a7a5a', 0, .08, .37, 'ventana', 0); [f.b(.07, 2.35, .1, cr, x, .08, .39, 'metal', 0) for x in (-.85, 0, .85)]; f.b(3, .3, 1.2, '#c8322f', 0, 2.75, .6, 'laca', .1)
    if e.D: [e.b(.09, 1.8, .1, cr, x, .95, 7.48, 'metal', 0) for x in (-4.6, -3.2, -1.8, 1.8, 3.2, 4.6)]; [e.b(.1, 1.8, .09, cr, s*8.18, .95, z, 'metal', 0) for s in (-1, 1) for z in (3.6, 1.6, -.4, -2.4, -4.4)]
    f.b(7.4, 1.7, .3, '#1f3f6a', 0, H+.5, -1.2, 'laca', .12); f.letras('CAFETERÍA', 0, H+.95, .95, '#ffe08a', 'neonY', -1.02, .06, 6.6); e.b(1.1, 3.4, .5, '#c8322f', 0, H+2.2, 6.3, 'laca', .1); f.o(0, H+5.9, -1.2, .6, '#ffd23c', 'neonY', 10)
    e.b(9, .8, 6, '#dfe3e2', 0, H+.3, -1.5, 'concreto', .05)
    if e.D: e.azotea(8, 5, H+1.1, 0, -1.5, 3); [Lado(e, 2, 6.5).b(1.1, 2.2, .08, '#7a8488', 3, .1, .03, 'metal', .02)]; Lado(e, 2, 6.5).b(2, 1.2, 1, '#3f6a4a', -4, 0, .6, 'laca', .03); [f.maceta(x, 0, .6, 1.3) for x in (-2, 2)]
def depas(e):
    c = '#ffffff'; H = 9.6; L = e.lados(W, W-3); m = '#3f4a50'; f = L[0]; pal = cual('#2f8f9a', '#c8583f')
    for l in (1, 3): L[l].muro(W-3, 0, H, [(x, y, 1.6, 1.3, 'v', m) for x in (-4.6, 0, 4.6) for y in (.95, 4.0, 7.0)], c)
    L[2].muro(W, 0, H, [(x, y, 1.4, 1.2, 'v', m) for x in (-7, -3.5, 0, 3.5, 7) for y in (4.0, 7.0)]+[(0, .1, 1.1, 2.2, 'p', '#5a6468')], c)
    f.muro(W, 3.0, H, [q for y in (3.35, 6.45) for q in ((-6.3, y, 2.4, 2.2, 'v', m), (-2, y+.6, 1.6, 1.3, 'v', m), (2, y+.6, 1.6, 1.3, 'v', m), (6.3, y, 2.4, 2.2, 'v', m))], c); Lado(e, 0, 2.6).muro(W, 0, 3.0, [(-7.4+i*3.7, .08, 3.0, 2.3, 'p', HM('#d9d2c4', .9)) for i in range(4)]+[(7.4, .1, 1.2, 2.4, 'p', pal)], HM('#d9d0be', 1)); e.cara([(-9, 3.0, 2.6), (9, 3.0, 2.6), (9, 3.0, 7.5), (-9, 3.0, 7.5)], 'yeso', '#d9d2c4'); e.techo(W, 5, .02, '#8f8a80', 0, 5.1)
    [e.b(.3, 3.0, .3, pal, x, 0, 7.2, 'mate', .02) for x in (-8.8, -4.4, 0, 4.4, 8.8)]
    for y in (3.35, 6.45): f.balcon(-6.3, y, 3.4, 1.3, '#e6e0d2', pal); f.balcon(6.3, y, 3.4, 1.3, '#e6e0d2', pal)
    f.b(5.2, H-3.4, .12, pal, 0, 3.4, .0, 'laca', .02) if 0 else None; f.letras('LAS PALMAS', 0, 8.45, .7, pal, 'laca', .04, .08, 6.4); f.b(1.0, 1.0, .06, '#ffd23c', 3.95, 8.35, .05, 'neonY', .05) if e.D else None
    e.pretil(W, W-3, H, .5, c, copa='#d9d2c4'); e.azotea(W-.6, W-3.6, H+.05, n=5)
    if e.D: L[1].bajante(7.2, H); L[3].bajante(-7.2, H); L[1].tuberias(5.4); [f.lampara(x, 3.05-.35) for x in ()]; [L[3].b(.8, .5, .4, '#cfd2cf', x, y, .2, 'metal', .02) for x, y in ((-4.6, 3.35), (0, 6.35), (4.6, 3.35))]; L[1].vid(-6.6, 0, 1.2, 7); [f.b(3.4, .06, .05, '#e9e5da', x, .03, -.6, 'mate', 0) for x in ()]
def ladrillo(e):
    c, p = '#ffffff', '#e6dcc6'; H = 8.6; L = e.lados(W, W); m = '#2f3a36'
    L[0].muro(W, 0, 4.1, [(-6, .55, 4.4, 2.75, 'd', m), (-2.6, .1, 1.3, 2.7, 'p', '#3a5a4a'), (2.6, .1, 1.3, 2.7, 'p', '#3a5a4a'), (6, .55, 4.4, 2.75, 'd', m)], '#a8705a', 'ladrillo'); L[0].muro(W, 4.1, H, [(x, 5.1, 1.35, 2.1, 'v', m) for x in (-7.2, -4.3, -1.45, 1.45, 4.3, 7.2)], '#a8705a', 'ladrillo')
    for l in (1, 3): L[l].muro(W, 0, H, [(x, y, 1.3, 1.9, 'v', m) for x in (-6.5, -2.2, 2.2, 6.5) for y in (1.1, 5.1)], '#a26a55', 'ladrillo')
    L[2].muro(W, 0, H, [(x, 5.1, 1.2, 1.7, 'v', m) for x in (-6, -2, 2, 6)]+[(0, .1, 1.3, 2.3, 'p', '#5a6468'), (-5, 1.6, 1.4, 1.2, 'v')], '#96624e', 'ladrillo')
    for l in L: l.cornisa(W, H+.05, p, 1.5, 'concreto')
    L[0].b(W, .42, .22, p, 0, 3.75, .08, 'concreto', .03); e.pretil(W, W, H, .7, '#a8705a', 'ladrillo', copa=p); e.azotea(W-.6, W-.6, H-.1, n=5, tanque=True)
    f = L[0]; f.rotulo('LIBRERÍA', -6, 3.35, 4.6, .72, '#22384f', '#f4e6c0'); f.rotulo('BARBERÍA', 6, 3.35, 4.6, .72, '#6a1f24', '#f4e6c0'); f.toldo(-6, 3.0-.55, 4.6, '#22384f', '#22384f', 1.0, .7) if e.D else None
    if e.D:
        [(f.b(1.7, .22, .18, p, x, 7.2, .05, 'concreto', .02), f.b(.3, .34, .22, p, x, 7.16, .07, 'concreto', .02)) for x in (-7.2, -4.3, -1.45, 1.45, 4.3, 7.2)]; f.t(4.05, 1.5, .28, [(.0, 0), (.13, 0), (.13, .1), (.1, .12), (.1, .9), (.13, .92), (.13, 1.02), (0, 1.1)], '#f4f4f2', 'laca', 12); [f.b(.03, .8, .21, cc, 4.05+dx, 1.64, .28, 'laca', 0) for dx, cc in ((-.05, '#c8282f'), (.05, '#1c4fa0'))]
        L[1].incendios(0, 4.5, 2, 3.6); L[3].bajante(8.4, H); [f.lampara(x, 4.6) for x in (-6, 0, 6)]; L[3].letras('PAN FRESCO', 0, 7.35, .8, '#e6dcc6', 'mate', .0, .01, 9); L[2].tuberias(3); [f.b(.5, .5, 2.2, '#a8705a', x, 0, 1, 'ladrillo', 0) for x in ()]
def moderna(e):
    H = 7.2; bl, mo, md = '#ffffff', '#3a4044', '#9a6a40'; e1 = [e.lado(0, 7), e.lado(1, 8), e.lado(2, 8), e.lado(3, 8)]
    e1[0].muro(16, 0, 3.6, [(-4.6, .1, 6.2, 3.1, 'd', '#23282c'), (.4, .1, 1.5, 2.9, 'p', md), (5, 1.9, 4.6, .9, 'v', '#23282c')], '#d9d4ca', 'concreto'); e1[2].muro(16, 0, H, [(-5, .1, 4.5, 2.7, 'v', '#23282c'), (4, 4.2, 5, 1.9, 'v', '#23282c')], bl); [Lado(e, l, 8, -.5 if l == 1 else .5).muro(15, 0, H, [(-3*(1 if l == 1 else -1), 4.3, 5.2, 1.7, 'v', '#23282c'), (4*(1 if l == 1 else -1), .9, 1.2, 2.2, 'v', '#23282c')], bl) for l in (1, 3)]
    f = e.lado(0, 8.6); f.muro(18, 3.6, H, [(-4.4, 4.1, 7.4, 2.5, 'v', '#23282c'), (5.2, 4.1, 5.6, 2.5, 'h', 1.6)], bl); [Lado(e, l, 9, 7.7*(-1 if l == 1 else 1)).cara([(-.95, 3.6), (.95, 3.6), (.95, H), (-.95, H)], 'yeso', bl) for l in (1, 3)]; e.cara([(-9, 3.6, 6.7), (9, 3.6, 6.7), (9, 3.6, 8.6), (-9, 3.6, 8.6)], 'yeso', '#e6e2d8'); [e.lado(2, -6.7).cara([(a, 3.6), (b, 3.6), (b, H), (a, H)], 'yeso', bl) for a, b in ((-9, -7.9), (7.9, 9))]
    e.b(18.3, .35, 17, '#f3f0e8', 0, H, .1, 'yeso', .02); e.azotea(15, 14, H+.36, n=3); e.cara([(2.4, 4.1, 7.0), (8, 4.1, 7.0), (8, 6.6, 7.0), (2.4, 6.6, 7.0)], 'ventana', '#8a7a5a')
    if e.D: [e.b(.07, 3.3, .12, md, 1.6+i*.22, .15, 7.06, 'madera', 0) for i in range(3)]; [e.b(.06, 2.5, .1, md, 2.6+i*.24, 4.1, 8.5, 'madera', 0) for i in range(9)]; g = e.lado(0, 7); g.b(6.6, .5, .9, '#4a5054', 5, 0, .9, 'concreto', .03); [g.mata(2.1+i*.42, .7+rr.uniform(0, .15), .9+rr.uniform(-.1, .1), rr.uniform(.26, .36), 44) for i in range(15)]; g.letras('ESTUDIO', 5, 3.0, .4, mo, 'metal', .03, .05)
    else: e.b(6, .6, .9, '#5f7a45', 5, 0, 7.9, 'hoja', 0)
def gasolinera(e):
    H = 4.2; L = [Lado(e, 0, -1.6, 0), Lado(e, 1, 8), Lado(e, 2, 8.4), Lado(e, 3, 8)]; ro = '#d8402c'
    L[0].muro(16, 0, H, [(-3.6, .5, 7.4, 2.5, 'd', '#e8ecec'), (1.6, .1, 1.7, 2.7, 'p', '#c9d2d4'), (5.4, .5, 4.2, 2.5, 'd', '#e8ecec')], '#ffffff'); [Lado(e, l, 8, 5*(1 if l == 1 else -1)).muro(6.8, 0, H, [(0, 1.8, 2.4, .8, 'v')], '#ffffff') for l in (1, 3)]; L[2].muro(16, 0, H, [(4, .1, 1.1, 2.2, 'p', '#6b7478')], '#ffffff'); e.b(16.5, .8, 7.3, ro, 0, H-.2, -5, 'laca', .06); e.b(16.55, .2, 7.35, '#f4f4f2', 0, H, -5, 'laca', .02); e.azotea(15, 6, H+.62, 0, -5, 3); L[0].letras('TIENDA 24 H', 0, H-.05, .5, '#ffffff', 'neonA', .36, .04)
    e.b(16.5, .85, 8.4, '#f4f4f2', 0, 5.2, 4.4, 'laca', .08); e.b(16.56, .3, 8.46, ro, 0, 5.45, 4.4, 'laca', .02); [e.b(.55, 5.2, .55, '#eceeec', x, 0, 4.4, 'laca', .05) for x in (-5, 5)]; Lado(e, 0, 8.6).letras('GASOLINA', 0, 5.42, .42, '#ffffff', 'neonA', .05, .04); [e.b(1.1, .03, 1.1, '#fff6dc', x, 5.18, z, 'foco', 0) for x in (-6, -2, 2, 6) for z in (2.6, 6.2)]; e.techo(18, 10, .025, '#9b968c', 0, 3.6)
    for x in (-5, 5):
        e.b(1.5, .2, 5.4, '#c9c4b8', x, .0, 4.4, 'concreto', .06)
        for z in (2.7, 6.1):
            e.b(.62, 1.75, .95, '#f4f4f2', x, .2, z, 'laca', .05); e.b(.66, .5, .98, ro, x, 1.5, z, 'laca', .04)
            if e.D: [e.b(.02, .3, .55, '#16202a', x+s*.32, 1.12, z, 'cristal', 0) for s in (-1, 1)]; [e.a.tubo([G((x+s*.34, 1.0, z+.36)), G((x+s*.55, .5, z+.42)), G((x+s*.36, .3, z+.3)), G((x+s*.34, .9, z-.3))], .022, 6, 'mate', '#15181a') for s in (-1, 1)]; e.b(.25, .7, .25, '#2f3a40', x, .2, z+1.0 if z < 4 else z-1.0, 'mate', .03)
    e.b(.35, 7.5, .35, '#dfe3e2', 7.9, 0, 8.4, 'metal', .02); [(Lado(e, i, .1, 0, 7.9, 8.4).b(2.4, 2.4, .12, ro, 0, 5.6, 0, 'laca', .05), Lado(e, i, .1, 0, 7.9, 8.4).letras('1.89', 0, 5.95, .55, '#ffe08a', 'neonY', .08, .03), Lado(e, i, .1, 0, 7.9, 8.4).letras('SOL', 0, 6.95, .75, '#ffffff', 'neonA', .08, .03)) for i in (1, 3)]
# ---------- Los Ángeles, medianos: lote de 31 × 31 ----------
Q = 31
def piso_rep(L, an, y0, alto, pisos, n, w, h, col, mat, est, ye=.95, extra=None):
    for k in range(pisos): L.muro(an, y0+k*alto, y0+(k+1)*alto, huecos(an, n, y0+k*alto+ye, w, h, 'v', est), col, mat, .22)
def deco(e):
    H = 19.4; L = e.lados(Q-1, Q-1); c, o = '#ffffff', '#3f8f86'; an = Q-1; n = 8
    for i, l in enumerate(L):
        l.muro(an, 0, 4.6, [(-an/2+(k+.5)*an/5, .5, 4.6, 3.1, 'd', '#8a6a34') for k in range(5) if not (i == 0 and k == 2)]+([(0, .1, 3.2, 3.6, 'p', '#8a6a34')] if i == 0 else []), '#cfc3ae', 'concreto'); piso_rep(l, an, 4.6, 3.6, 4, n, 1.9, 2.2, c, 'yeso', '#4a5a58'); l.b(an+.2, .5, .5, o, 0, 4.45, .1, 'laca', .04)
        for k in range(n+1): l.b(.55, 15.4+(1.6 if k in (3, 4, 5) else .5), .42, c, -an/2+k*an/n, 4.6, .12, 'yeso', .04)
        if e.D: [l.b(.24, 14.6, .12, o, -an/2+k*an/n, 5.0, .36, 'laca', .02) for k in range(n+1)]; [l.b(2.2, .7, .1, HM(o, 1.15), -an/2+(k+.5)*an/n, 4.75+3.6*q, .04, 'laca', .02) for k in range(n) for q in range(4)]
        l.b(an, .5, .3, o, 0, H-.5, .05, 'laca', .03)
    e.pretil(an, an, H, .8, c); e.azotea(an-1, an-1, H, n=8); e.b(13, 4.2, 13, c, 0, H, -1, 'yeso', .1); e.b(9, 3.2, 9, c, 0, H+4.2, -1, 'yeso', .1); e.b(13.2, .4, 13.2, o, 0, H+3.8, -1, 'laca', .04); e.b(9.2, .4, 9.2, o, 0, H+7, -1, 'laca', .04); e.a.torno(G((0, H+7.4, -1)), (0, 0, 1), [(2.6, 0), (2.2, 1.6), (.5, 3), (.12, 3.2), (.08, 8), (0, 8.1)], 16 if e.D else 8, 'metal', '#c9a24a')
    L[0].b(6, .35, 2.4, '#8a6a34', 0, 3.9, 1.2, 'metal', .05); L[0].letras('TEATRO IMPERIO', 0, 4.35, 1.0, '#ffd98a', 'neonY', 2.3, .08, 9)
    if e.D: [L[0].o(-2.8+i*.4, 3.92, 2.42, .06, '#ffe2a8', 'foco', 6) for i in range(15)]
def loft(e):
    H = 20; an = Q-1; L = e.lados(an, an); p = '#d9cfb8'; br = '#8f604e'
    for i, l in enumerate(L):
        l.muro(an, 0, 4.4, [(-an/2+(k+.5)*an/6, .5, 3.9, 3.1, 'd', '#23302c') for k in range(6) if k != 3 or i]+([(2.5, .1, 2.0, 3.2, 'p', '#23302c')] if i == 0 else []), '#765244', 'ladrillo'); piso_rep(l, an, 4.4, 3.9, 4, 7, 2.7, 2.6, br, 'ladrillo', '#23302c', .8); l.cornisa(an, H+.1, p, 2.2, 'concreto'); l.b(an, .4, .24, p, 0, 4.2, .1, 'concreto', .03)
        if e.D: [l.b(3.1, .26, .16, p, -an/2+(k+.5)*an/7, 7.82+3.9*q, .04, 'concreto', .02) for k in range(7) for q in range(4)]; [l.b(.5, H-4.6, .16, HM(br, .94), -an/2+k*an/7, 4.5, .05, 'ladrillo', 0) for k in range(8)]
    e.pretil(an, an, H, 1.0, br, 'ladrillo', copa=p); e.azotea(an-1, an-1, H-.05, n=8, tanque=True); L[1].incendios(-2.15, 5.0, 4, 3.9, 3.8); L[0].incendios(-10.7, 5.0, 4, 3.9, 3.8); e.b(5, 3, 4, br, 8, H, -8, 'ladrillo', .02)
    if e.D: [L[0].toldo(-an/2+(k+.5)*an/6, 3.55, 4.1, cc, cc, 1.1, .7) for k, cc in ((0, '#2f4f6a'), (1, '#7a2f2a'), (4, '#3f6a4a'), (5, '#7a2f2a'))]; L[2].letras('BODEGAS DEL SUR', 0, 17.9, 1.0, '#e6dcc6', 'mate', .1, .01, 18); L[3].bajante(14.6, H); [l.lampara(x, 4.0) for l in L[:2] for x in (-10, -5, 5, 10)]
def oficina(e):
    H = 24.2; an = Q-1; L = e.lados(an, an); c = '#ffffff'
    for i, l in enumerate(L):
        l.muro(an, 0, 4.8, [(-an/2+(k+.5)*an/4, .2, 6.6, 3.9, 'd', '#aeb4b8') for k in range(4)], '#8f8b84', 'concreto')
        for k in range(5):
            y = 4.8+k*3.8; l.b(an+.5, 1.35, .5, c, 0, y, .02, 'concreto', .04); l.muro(an, y+1.35, y+3.8, [(-an/2+(j+.5)*an/6, y+1.36, an/6-.12, 2.4, 'v', '#5a6468') for j in range(6)], '#5a6468', 'mate')
            if e.D: [l.b(.12, 2.45, .5, '#dfe3e2', -an/2+j*an/12, y+1.35, .06, 'metal', 0) for j in range(13)]
        l.b(an+.5, .9, .5, c, 0, H-.4, .02, 'concreto', .04)
    e.azotea(an, an, H+.1, n=9); e.b(9, 3.4, 7, '#cfcac0', 3, H, -4, 'concreto', .04); [e.a.cil(G((x, H, -9)), G((x, H+h, -9)), .1, .03, 6, 'metal', '#d8402c') for x, h in ((-8, 9), (-6, 6))]; f = L[0]; f.b(12, .4, 3.2, '#3a4044', 0, 4.3, 1.6, 'metal', .04); [f.c((x, 0, 2.9), (x, 4.3, 2.9), .14, '#aeb4b8', seg=10) for x in (-5.5, 5.5)]; f.letras('CENTRO MÉDICO', 0, H-.35, .95, '#1c62a0', 'neonA', .3, .1)
    if e.D: [f.maceta(x, 0, 1.6, 2.4) for x in (-4, 4)]
# ---------- rascacielos: planta de 32 × 32 ----------
T_ = 32
def paneles(l, an, y0, alto, pisos, n, tono, D, luz=.35, prof=0):
    """Muro cortina: un vidrio por módulo, cada uno con su tono; de noche prenden unos sí y otros no."""
    if not D: n = max(3, n//3)
    for k in range(pisos):
        y = y0+k*alto; j = 0
        while j < n:
            m = 1 if D else 1; a, b = -an/2+j*an/n, -an/2+(j+m)*an/n; t = rr.random(); c = HM(tono, rr.uniform(.75, 1.25)) if t > luz else cual('#d9b87a', '#cfc6a8', '#b8c4cc'); l.cara([(a+.05, y+.75, prof), (b-.05, y+.75, prof), (b-.05, y+alto-.05, prof), (a+.05, y+alto-.05, prof)], 'ventana', c); j += m
    l.cara([(-an/2, y0, prof-.35), (an/2, y0, prof-.35), (an/2, y0+pisos*alto, prof-.35), (-an/2, y0+pisos*alto, prof-.35)], 'mate', HM(tono, .6)); [l.cara([(-an/2, y0+k*alto-.06, prof), (an/2, y0+k*alto-.06, prof), (an/2, y0+k*alto+.76, prof), (-an/2, y0+k*alto+.76, prof)], 'metal', HM(tono, .8)) for k in range(pisos)]
def base(e, an, H, col, met):
    for i, l in enumerate(e.lados(an, an)):
        l.muro(an, 0, H, [(-an/2+(k+.5)*an/5, .15, an/5-1.0, H-1.6, 'd', met) for k in range(5)], col, 'concreto'); l.b(an+.5, .5, .6, met, 0, H-.3, .1, 'metal', .04)
        if e.D and i == 0: l.b(9, .35, 3.4, met, 0, H-2.0, 1.7, 'metal', .05); [l.maceta(x, 0, 1.5, 2.6) for x in (-6, 6)]
def torreA(e):   # aletas y corona escalonada, 150 m
    base(e, 32, 9, '#b8b2a6', '#6b7074'); y = 9
    for an, pi in ((30, 22), (25, 10), (19, 6)):
        for l in e.lados(an, an): paneles(l, an, y, 3.75, pi, 12, '#6f8a9a', e.D); [l.b(.5, pi*3.75+1.2, .7, '#cfc8ba', -an/2+k*an/6, y, .25, 'concreto', .03) for k in range(7)]
        y += pi*3.75; e.techo(an+.5, an+.5, y, '#8f8b82')
    e.b(12, 5, 12, '#cfc8ba', 0, y, 0, 'concreto', .1); e.a.cil(G((0, y+5, 0)), G((0, y+24, 0)), .35, .06, 8, 'metal', '#c9cdd0')
def torreB(e):   # vidrio azul con esquinas cortadas, 180 m
    base(e, 32, 8, '#3a4046', '#aeb6ba'); y = 8; pi = 44; al = 3.8; an = 30; k = 5
    for l in e.lados(an, an): paneles(l, an-2*k, y, al, pi, 10, '#4a7a9a', e.D, .28)
    q = [(an/2-k, an/2), (an/2, an/2-k)]
    for sx, sz in ((1, 1), (1, -1), (-1, -1), (-1, 1)):
        a, b = (sx*q[0][0], sz*q[0][1]), (sx*q[1][0], sz*q[1][1]); a, b = (a, b) if sx*sz > 0 else (b, a)
        for i in range(0, pi, 1 if e.D else 4): h = al*(1 if e.D else 4); y0 = y+i*al; e.cara([(a[0], y0+.5, a[1]), (b[0], y0+.5, b[1]), (b[0], y0+h-.05, b[1]), (a[0], y0+h-.05, a[1])], 'ventana', HM('#7ab0cc', rr.uniform(.8, 1.2))); e.cara([(a[0], y0, a[1]), (b[0], y0, b[1]), (b[0], y0+.5, b[1]), (a[0], y0+.5, a[1])], 'metal', '#c9d2d6')
    if e.D: [l.b(an-2*k, .5, .16, '#c9d2d6', 0, y+i*al, .06, 'metal', 0) for l in e.lados(an, an) for i in range(0, pi+1, 2)]
    y += pi*al; e.cara([(x, y, z) for x, z in ((10, 15), (15, 10), (15, -10), (10, -15), (-10, -15), (-15, -10), (-15, 10), (-10, 15))], 'concreto', '#6b7074'); [e.b(16-i*3, 3, 16-i*3, '#aeb6ba', 0, y+i*3, 0, 'metal', .1) for i in range(3)]
def torreC(e):   # concreto claro con ventanas hundidas, 105 m
    base(e, 32, 7, '#a59d8e', '#5a5048'); pi = 26; al = 3.8; an = 31
    for l in e.lados(an, an):
        paneles(l, an-1, 7, al, pi, 9, '#5a6a72', e.D, .4, -.5) 
        [l.b(.95, pi*al+2, .9, '#ffffff', -an/2+k*an/9, 7, 0, 'concreto', .05) for k in range(10)]; [l.b(an, 1.05, .62, '#f3efe6', 0, 7+i*al-.3, -.1, 'concreto', 0) for i in range(0, pi+1)]
    y = 7+pi*al; e.azotea(an-1, an-1, y+.6, n=8); e.b(14, 5, 10, '#d9d3c6', 0, y+.6, 0, 'concreto', .1); l = e.lado(0, 5); l.letras('PACÍFICO', 0, y+2.2, 2.4, '#ff8a5a', 'neonR', .1, .2, 13)
def torreD(e):   # torre redonda, 135 m
    base(e, 30, 7, '#cfcac0', '#8a9094'); n = 36 if e.D else 14; R_ = 14.6; al = 3.7; pi = 34; paso = 1 if e.D else 2
    for i in range(0, pi, paso):
        y = 7+i*al; h = al*paso
        for k in range(n):
            a, b = 2*math.pi*k/n, 2*math.pi*(k+1)/n; q = [(R_*math.cos(b), R_*math.sin(b)), (R_*math.cos(a), R_*math.sin(a))]; c = HM('#7a94a0', rr.uniform(.75, 1.2)) if rr.random() > .33 else cual('#d9b87a', '#cfc6a8'); e.cara([(q[0][0], y+.9, q[0][1]), (q[1][0], y+.9, q[1][1]), (q[1][0], y+h, q[1][1]), (q[0][0], y+h, q[0][1])], 'ventana', c)
        e.a.torno(G((0, y, 0)), (0, 0, 1), [(R_, 0), (R_+.45, .05), (R_+.45, .85), (R_, .9)], n, 'concreto', '#f1ede4', tapas=False)
    y = 7+pi*al; e.a.torno(G((0, y, 0)), (0, 0, 1), [(R_+.6, 0), (R_+.6, 2.4), (R_-.2, 2.4), (R_-.2, 1), (0, 1)], n, 'concreto', '#e6e1d6'); e.a.torno(G((0, y+1, 0)), (0, 0, 1), [(6, 0), (6, 4), (0, 4)], n//2, 'concreto', '#cfcac0'); e.a.torno(G((0, y+5, 0)), (0, 0, 1), [(7.5, 0), (7.5, .4), (0, .4)], n//2, 'concreto', '#8f8b82')
def torreE(e):   # dos cuerpos unidos, 210 m
    base(e, 32, 10, '#4a4f54', '#c9a86a')
    for x, z, w, d, pi, t in ((-6.5, 0, 17, 30, 52, '#5a7486'), (8.5, 0, 14, 24, 40, '#8a7a5a')):
        for i in range(4): an = w if i in (0, 2) else d; l = Lado(e, i, (d if i in (0, 2) else w)/2, 0, x, z); paneles(l, an, 10, 3.8, pi, round(an/2.5), t, e.D, .3); [l.b(.22, pi*3.8, .4, '#c9b48a' if x > 0 else '#c9d2d6', -an/2+k*an/(4 if an < 20 else 7), 10, .15, 'metal', 0) for k in range(5 if an < 20 else 8)]
        y = 10+pi*3.8; e.b(w+.6, 3.2, d+.6, '#3a4046', x, y, z, 'metal', .1); e.techo(w, d, y+3.21, '#6b7074', x, z)
    e.a.cil(G((-6.5, 210, 0)), G((-6.5, 236, 0)), .4, .08, 8, 'metal', '#d8402c')
GR = {'la1': [mercado, mision, motel, cafeteria], 'la2': [depas, ladrillo, moderna, gasolinera], 'la3': [deco, loft, oficina], 'la4': [torreA, torreB, torreC, torreD, torreE]}
limpiar()
if CUAL in GR:
    for f in GR[CUAL]:
        for d in (True, False): rr.seed(f.__name__); e = Edif('la_'+f.__name__, d); f(e); e.cierra()
    termina(OUT+'/ep_'+CUAL+'.glb', 1.4 if CUAL != 'la4' else 2.5, 8 if CUAL != 'la4' else 6)
else: globals()[CUAL]()
