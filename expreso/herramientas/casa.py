# Piezas para armar edificios completos en Blender: muros con huecos de verdad, ventanas, vitrinas, cornisas, azoteas, tejas y letras.
# Cada edificio se hace dos veces con la misma receta: completo (de cerca) y ligero (nombre_l, de lejos).
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
import importlib.util
G = lambda p: (p[0], -p[2], p[1]); rr = random.Random(7)
def HM(h, k): return '#%02x%02x%02x' % tuple(max(0, min(255, int(int(h[i:i+2], 16)*k))) for i in (1, 3, 5))
def cual(*L): return rr.choice(L)
HI, VI, MA, MC = '#24282c', '#3c4a55', '#8a5a34', '#b98350'
def mugre(col, alto=2.2, f=.26):  # el muro se ensucia abajo
    return lambda c, n: HM(col, 1-f*max(0, 1-c.z/alto)**1.6)
class Edif:
    def __init__(s, n, det): s.D = det; s.a = Pieza(n if det else n+'_l'); s.lote = {}
    def cara(s, pts, mat, col, fn=None): s.lote.setdefault((mat, col, fn), []).append([G(p) for p in pts])
    def cierra(s):
        for (mat, col, fn), L in s.lote.items():
            bm = bmesh.new()
            for q in L: bm.faces.new([bm.verts.new(p) for p in q])
            s.a._mete(bm, mat, col, .02, fn)
        s.lote = {}; return s
    def lado(s, i, d, cu=0): return Lado(s, i, d, cu)
    def lados(s, w, d): return [Lado(s, 0, d/2), Lado(s, 1, w/2), Lado(s, 2, d/2), Lado(s, 3, w/2)]
    def b(s, w, h, d, col, x=0, y=0, z=0, mat='mate', bis=.015, yaw=0, inc=0): s.a.caja(G((x, y+h/2, z)), (w, d, h), mat, col, bis if s.D else 0, (inc, 0, yaw)); return s
    def techo(s, w, d, y, col='#8f8a80', x=0, z=0): s.cara([(x-w/2, y, z+d/2), (x+w/2, y, z+d/2), (x+w/2, y, z-d/2), (x-w/2, y, z-d/2)], 'concreto', col)
    def pretil(s, w, d, y, h, col, mat='yeso', g=.3, copa=None, x=0, z=0):
        for l, an in ((0, w), (2, w), (1, d), (3, d)):
            L = Lado(s, l, (d if l in (0, 2) else w)/2, 0, x, z); L.b(an-(2*g+.01 if l % 2 else 0), h, g, col, 0, y, -g/2, mat, .0); L.b(an+.16-(2*g+.36 if l % 2 else 0), .14, g+.18, copa or HM(col, .9), 0, y+h, -g/2, 'concreto', .02)
    def azotea(s, w, d, y, x=0, z=0, n=4, tanque=False):
        s.techo(w, d, y, cual('#9b958a', '#87827a', '#a8a295'), x, z)
        if not s.D: s.b(2.2, 1.3, 1.8, '#a9adad', x+w*.18, y, z-d*.15); return
        for _ in range(n):
            u, v = x+rr.uniform(-.34, .34)*w, z+rr.uniform(-.34, .34)*d; t = rr.random()
            if t < .5:   # clima
                yw = cual(0, 90); s.b(1.9, .14, 1.5, '#6c6a66', u, y, v, yaw=yw); s.b(1.7, 1.05, 1.3, '#b4b7b5', u, y+.14, v, 'metal', .04, yw); s.a.torno(G((u, y+1.19, v)), (0, 0, 1), [(.46, 0), (.48, .08), (.42, .08), (.4, .02), (0, .02)], 16, 'mate', '#4a4e50')
                for k in range(5): s.b(1.72, .04, 1.32, '#8d9190', u, y+.3+k*.16, v, 'mate', 0, yw)
            elif t < .75: s.a.torno(G((u, y, v)), (0, 0, 1), [(.14, 0), (.14, .7), (.26, .74), (.3, .95), (.2, 1.1), (0, 1.14)], 12, 'metal', '#a7acab')
            else: s.b(1.6, .3, 1.2, '#dfe4e4', u, y, v, 'mate', .03); s.b(1.4, .12, 1.0, '#4a6a7a', u, y+.3, v, 'cristal', .05)
        for _ in range(3): u, v = x+rr.uniform(-.4, .4)*w, z+rr.uniform(-.4, .4)*d; s.a.cil(G((u, y, v)), G((u, y+rr.uniform(.4, .9), v)), .06, seg=7, mat='mate', col='#6f7271')
        v = z+rr.uniform(-.3, .3)*d; s.a.cil(G((x-w*.45, y+.12, v)), G((x+w*.3, y+.12, v)), .05, seg=6, mat='metal', col='#9aa0a0')
        if tanque: s.tanque(x-w*.2, y, z+d*.1)
    def tanque(s, x, y, z):
        s.a.torno(G((x, y+2.2, z)), (0, 0, 1), [(0, 0), (1.5, 0), (1.5, 2.6), (1.62, 2.62), (0, 3.7)], 18 if s.D else 8, 'madera', '#6f5138')
        if s.D: [s.a.cil(G((x+sx*1.1, y, z+sz*1.1)), G((x+sx*1.0, y+2.2, z+sz*1.0)), .08, seg=6, mat='metal', col=HI) for sx in (-1, 1) for sz in (-1, 1)]; [s.a.torno(G((x, y+2.2+k*.75, z)), (0, 0, 1), [(1.51, .1), (1.54, .12), (1.54, .17), (1.51, .19)], 18, 'metal', HI, tapas=False) for k in range(4)]
    def tejado(s, w, d, y, h, vuelo=.6, col='#b5613c', x=0, z=0):
        """Techo de cuatro aguas con hileras de teja."""
        W, Z = w/2+vuelo, d/2+vuelo; k = min(W, Z); cr = [(x-(W-k), z-(Z-k)), (x+(W-k), z+(Z-k))]; y0 = y
        A = [(x-W, y0, z+Z), (x+W, y0, z+Z), (x+W, y0, z-Z), (x-W, y0, z-Z)]; P0 = (x-(W-k), y0+h, z+(Z-k)); P1 = (x+(W-k), y0+h, z+(Z-k)); P2 = (x+(W-k), y0+h, z-(Z-k)); P3 = (x-(W-k), y0+h, z-(Z-k))
        for q in ([A[0], A[1], P1, P0], [A[1], A[2], P2, P1], [A[2], A[3], P3, P2], [A[3], A[0], P0, P3]):
            q = [p for i, p in enumerate(q) if i == 0 or math.dist(p, q[i-1]) > .02]; s.cara(q, 'teja', HM(col, .82 if s.D else 1))
        s.cara([A[3], A[2], A[1], A[0]], 'madera', '#6b4a32')
        if not s.D: return
        for l, (an, fo) in enumerate(((W, Z), (Z, W), (W, Z), (Z, W))):
            n = int(an*2/.34)
            for i in range(n):
                u = -an+(i+.5)*an*2/n; t = min(1, (an-abs(u))/k); 
                if t < .06: continue
                f = lambda v, e=0: {0: (x+u, y0+h*v+e, z+fo-k*v), 1: (x+fo-k*v, y0+h*v+e, z-u), 2: (x-u, y0+h*v+e, z-fo+k*v), 3: (x-fo+k*v, y0+h*v+e, z+u)}[l]
                s.a.cil(G(f(-.012, .03)), G(f(t, .03)), .115, seg=6, mat='teja', col=HM(col, rr.uniform(.86, 1.12)), var=.05)
        for a, b in ((A[0], P0), (A[1], P1), (A[2], P2), (A[3], P3), (P0, P1), (P1, P2)):
            if math.dist(a, b) > .1: s.a.cil(G((a[0], a[1]+.06, a[2])), G((b[0], b[1]+.06, b[2])), .16, seg=8, mat='teja', col=HM(col, .95))
        for l, an in ((0, W), (2, W), (1, Z), (3, Z)):
            L = Lado(s, l, Z if l in (0, 2) else W, 0, x, z); n = int(an*2/.8); [L.b(.09, .14, .55, '#5f4029', -an+(i+.5)*an*2/n, y0-.15, -.28, 'madera', 0) for i in range(n)]
class Lado:
    """Una cara del edificio: u a la derecha viéndola de frente, y arriba, n hacia afuera."""
    def __init__(s, e, i, d, cu=0, ox=0, oz=0): s.e, s.i, s.d, s.cu, s.x, s.z = e, i, d, cu, ox, oz
    def p(s, u, y, n=0): u += s.cu; q = s.d+n; return {0: (s.x+u, y, s.z+q), 1: (s.x+q, y, s.z-u), 2: (s.x-u, y, s.z-q), 3: (s.x-q, y, s.z+u)}[s.i]
    def cara(s, q, mat, col, fn=None): s.e.cara([s.p(*c) for c in q], mat, col, fn)
    def b(s, w, h, d, col, u=0, y=0, n=0, mat='mate', bis=.012): s.e.a.caja(G(s.p(u, y+h/2, n)), (w, d, h), mat, col, bis if s.e.D else 0, (0, 0, 90*s.i)); return s
    def c(s, a, b, r, col=HI, mat='metal', seg=6): s.e.a.cil(G(s.p(*a)), G(s.p(*b)), r, seg=seg, mat=mat, col=col); return s
    def tubo(s, L, r, col=HI, mat='metal', seg=5): s.e.a.tubo([G(s.p(*q)) for q in L], r, seg, mat, col); return s
    def o(s, u, y, n, r, col, mat='mate', seg=8): s.e.a.bola(G(s.p(u, y, n)), r, mat, col, seg); return s
    def t(s, u, y, n, perfil, col, mat='mate', seg=12, **k): s.e.a.torno(G(s.p(u, y, n)), (0, 0, 1), perfil, seg, mat, col, **k); return s
    def perfil(s, pts, a, b, col, mat='yeso'):  # (n,y) corrido a lo largo de u
        for (n0, y0), (n1, y1) in zip(pts, pts[1:]): s.cara([(a, y0, n0), (b, y0, n0), (b, y1, n1), (a, y1, n1)], mat, col)
        s.cara([(a, y, n) for n, y in pts][::-1], mat, col); s.cara([(b, y, n) for n, y in pts], mat, col)
    def cornisa(s, an, y, col, k=1, mat='yeso'):
        q = [(0, y-.35*k), (.07*k, y-.33*k), (.09*k, y-.2*k), (.2*k, y-.14*k), (.24*k, y-.03*k), (.32*k, y), (.32*k, y+.07*k), (0, y+.1*k)]; s.perfil(q if s.e.D else [(0, y-.35*k), (.3*k, y), (.3*k, y+.07*k), (0, y+.1*k)], -an/2-(.3*k if s.i % 2 == 0 else 0), an/2+(.3*k if s.i % 2 == 0 else 0), col, mat)
    def muro(s, an, y0, y1, H, col, mat='yeso', prof=.2, fn=None, arco=False):
        """Muro con huecos H=[(u,y,ancho,alto,tipo,...)]: tipo v ventana, d vitrina, p puerta, h hueco abierto."""
        D = s.e.D; fn = fn or mugre(col)
        if not D and H and not any(h[4] == 'h' for h in H):  # de lejos: pared lisa con las ventanas encima
            s.cara([(-an/2, y0), (an/2, y0), (an/2, y1), (-an/2, y1)], mat, col, fn); C = {'v': None, 'd': '#a8905e', 'p': '#5a4634'}
            for h in H: s.cara([(h[0]+a*h[2]/2, h[1]+b*h[3], .09) for a, b in ((-1, 0), (1, 0), (1, 1), (-1, 1))], 'ventana', C[h[4]] or cual('#5b6f7c', '#44545f', '#6d7a80', '#c9b48a', '#38464f'))
            return
        us = sorted({-an/2, an/2, *[round(q, 4) for h in H for q in (h[0]-h[2]/2, h[0]+h[2]/2)]}); ys = sorted({y0, y1, *[round(q, 4) for h in H for q in (h[1], h[1]+h[3])]})
        if D and y1-y0 > 2 and y0 < 1.2 and len(ys) > 1 and ys[1]-ys[0] > 1.1: ys = sorted({*ys, y0+.6})
        dentro = lambda u, y: any(abs(u-h[0]) < h[2]/2 and h[1] < y < h[1]+h[3] for h in H)
        for b0, b1 in zip(ys, ys[1:]):
            a = None
            for u0, u1 in zip(us, us[1:]):   # junta lo que va seguido
                d = dentro((u0+u1)/2, (b0+b1)/2)
                if not d and a is None: a = u0
                if d and a is not None: s.cara([(a, b0), (u0, b0), (u0, b1), (a, b1)], mat, col, fn); a = None
                elif not D: continue
                elif not d: s.cara([(a, b0), (u1, b0), (u1, b1), (a, b1)], mat, col, fn); a = None
            if a is not None: s.cara([(a, b0), (us[-1], b0), (us[-1], b1), (a, b1)], mat, col, fn)
        for h in H: s.hueco(*h[:5], col, mat, prof, *h[5:])
    def hueco(s, u, y, w, h, tipo, col, mat, prof, est=None):
        D = s.e.D; a, b, t = u-w/2, u+w/2, y+h; q = prof if tipo != 'd' else .1; q = q if D else .06; vc = cual('#5b6f7c', '#44545f', '#6d7a80', '#c9b48a', '#38464f')
        if D or tipo == 'h':
            f = prof if tipo != 'h' else (est or 2.2)
            if tipo == 'd': f = .1
            for r in ([(a, y, 0), (a, y, -f), (a, t, -f), (a, t, 0)], [(b, y, -f), (b, y, 0), (b, t, 0), (b, t, -f)], [(a, t, -f), (b, t, -f), (b, t, 0), (a, t, 0)], [(a, y, 0), (b, y, 0), (b, y, -f), (a, y, -f)]): s.cara(r, mat, HM(col, .86))
        if tipo == 'h': return
        m = est or '#e9e5da'
        if tipo == 'v':
            s.cara([(a, y, -q), (b, y, -q), (b, t, -q), (a, t, -q)], 'ventana', vc)
            if not D: return
            [s.b(.06, h, .07, m, x, y, -q+.03, bis=0) for x in (a+.03, b-.03, *( [u] if w > .9 else []), *([u-w/4, u+w/4] if w > 2.4 else []))]; [s.b(w, .06, .07, m, u, z, -q+.03, bis=0) for z in (y, t-.06, y+h*.5 if h < 1.9 else y+h*.68)]
            s.b(w+.24, .09, .2, HM(col, 1.06), u, y-.09, .05, 'concreto', .015)
            if rr.random() < .5: k = rr.uniform(.2, .55); s.b(w-.12, h*k, .02, cual('#e6ddc8', '#cfc6b2', '#d9d9d4'), u, t-h*k, -q+.012, 'tela', 0)
        elif tipo == 'd':
            if not D: s.cara([(a, y, -q), (b, y, -q), (b, t, -q), (a, t, -q)], 'ventana', '#a8905e'); return
            f = 1.9; pi, pa = cual('#8a7a62', '#6f6a64', '#a08a6a'), cual('#e8dcc2', '#d8c4a4', '#cfd8d4', '#e2b99a')
            for r, c in (([(a, y, -f), (b, y, -f), (b, t, -f), (a, t, -f)], pa), ([(a, y, -q), (a, y, -f), (a, t, -f), (a, t, -q)], HM(pa, .8)), ([(b, y, -f), (b, y, -q), (b, t, -q), (b, t, -f)], HM(pa, .8)), ([(a, t, -f), (b, t, -f), (b, t, -q), (a, t, -q)], HM(pa, .9)), ([(a, y, -q), (b, y, -q), (b, y, -f), (a, y, -f)], pi)): s.cara(r, 'mate', c)
            n = max(1, int(w/1.5)); C = ['#c8504a', '#e8b04a', '#4a86a8', '#5f9a5a', '#e8e2d2', '#8f5a9a', '#ef8a3a']
            for i in range(n):
                x = a+(i+.5)*w/n; tp = rr.random()
                if tp < .55:
                    s.b(1.25, 1.7, .32, MA, x, y, -f+.2, 'madera', 0); [s.b(rr.uniform(.12, .22), rr.uniform(.16, .36), .16, cual(*C), x-.5+j*.25, y+.12+k*.52, -f+.44, bis=0) for k in range(3) for j in range(5) if rr.random() < .85]
                elif tp < .8: s.b(1.1, .9, .5, cual(MA, '#e8e2d2'), x, y, -.8, 'madera', .02); [s.b(.18, .22, .18, cual(*C), x-.36+j*.24, y+.9, -.8+rr.uniform(-.1, .1), bis=0) for j in range(4)]
                else: s.t(x, y, -.7, [(0, 0), (.2, 0), (.05, .06), (.04, .55), (.2, .8), (.19, 1.05), (.25, 1.32), (.2, 1.45), (.06, 1.5), (.1, 1.62), (.09, 1.78), (0, 1.84)], cual(*C), 'tela', 10)
            [s.b(1.1, .04, .18, '#fff1d0', a+(i+.5)*w/n, t-.06, -.9, 'foco', 0) for i in range(n)]; s.cara([(a, y, -q), (b, y, -q), (b, t, -q), (a, t, -q)], 'vidrioV', '#9fc0c8')
            n = max(1, round(w/1.7)); [s.b(.07, h, .1, m, a+.035+i*(w-.07)/n, y, -q+.03, 'metal', 0) for i in range(n+1)]; [s.b(w, .07, .1, m, u, z, -q+.03, 'metal', 0) for z in (y, t-.07, t-.62)]
        elif tipo == 'p':
            s.cara([(a, y, -q), (b, y, -q), (b, t, -q), (a, t, -q)], 'madera', m)
            if D: s.b(w-.24, h*.36, .04, HM(m, 1.12), u, y+.16, -q+.02, 'madera', .015); s.cara([(a+.16, y+h*.5, -q+.02), (b-.16, y+h*.5, -q+.02), (b-.16, t-.2, -q+.02), (a+.16, t-.2, -q+.02)], 'ventana', '#8a7a5a'); s.o(b-.14, y+1.02, -q+.07, .045, '#c9a24a', 'metal', 7); s.b(w+.5, .14, .7, '#9d968a', u, y-.12, .3, 'concreto', .02); [s.b(.12, h+.1, .12, HM(col, 1.08), x, y, .03, mat, .015) for x in (a-.04, b+.04)]; s.b(w+.4, .16, .16, HM(col, 1.08), u, t, .05, mat, .02)
    def toldo(s, u, y, w, c1, c2='#f4efe2', sale=1.25, h=.8):
        n = max(2, round(w/.42)) if s.e.D else 1
        for i in range(n):
            a, b = u-w/2+i*w/n, u-w/2+(i+1)*w/n; c = c1 if i % 2 == 0 else c2; m = (a+b)/2
            s.cara([(a, y, sale), (b, y, sale), (b, y+h, .02), (a, y+h, .02)], 'planta', c)
            if s.e.D: s.cara([(a, y-.2, sale), (m, y-.27, sale), (b, y-.2, sale), (b, y, sale), (a, y, sale)], 'planta', HM(c, .92))
        if s.e.D: s.c((u-w/2, y, sale), (u+w/2, y, sale), .018, '#c9ccca'); [s.c((x, y, sale-.02), (x, y+.25, .02), .014, '#c9ccca') for x in (u-w/2+.05, u+w/2-.05)]
    def letras(s, txt, u, y, alto, col, mat='laca', n=.06, prof=.08, an=None):
        if not s.e.D: w = (an or len(txt)*alto*.62); s.b(w*.8, alto*.5, .05, col, u, y+alto*.1, n+.1, mat, 0); return w
        c = bpy.data.curves.new('t', 'FONT'); c.body = txt; c.size = alto*1.38; c.extrude = prof/2; c.align_x = 'CENTER'; c.resolution_u = 2; o = bpy.data.objects.new('t', c); bpy.context.scene.collection.objects.link(o); dg = bpy.context.evaluated_depsgraph_get(); bm = bmesh.new(); bm.from_mesh(o.evaluated_get(dg).to_mesh()); bpy.data.objects.remove(o)
        xs = [v.co.x for v in bm.verts]; w = max(xs)-min(xs); k = min(1, an/w) if an else 1; f = -1
        for v in bm.verts: q = s.p(v.co.x*k, y+v.co.y*k, n+prof/2+v.co.z); v.co = V(G(s.p(u+v.co.x*k, y+v.co.y*k, n+prof/2+v.co.z)))
        s.e.a._mete(bm, mat, col, 0); return w*k
    def rotulo(s, txt, u, y, w, h, fondo, col, luz=False): s.b(w, h, .16, fondo, u, y, .08, 'laca', .03); s.letras(txt, u, y+h*.24, h*.56, col, 'neonA' if luz else 'laca', .16, .05, w*.86)
    def baranda(s, a, b, y, n, col=HI, h=1.0, paso=.16):
        s.b(b-a, .05, .05, col, (a+b)/2, y+h, n, 'metal', 0)
        if not s.e.D: s.cara([(a, y, n), (b, y, n), (b, y+h, n), (a, y+h, n)], 'metal', col) if 0 else None; return
        s.b(b-a, .04, .04, col, (a+b)/2, y+.1, n, 'metal', 0); k = int((b-a)/paso); [s.c((a+(i+.5)*(b-a)/k, y+.1, n), (a+(i+.5)*(b-a)/k, y+h, n), .011, col, seg=4) for i in range(k)]
    def balcon(s, u, y, w, f, col, reja=HI):
        s.b(w, .16, f, col, u, y-.16, f/2, 'concreto', .02); s.baranda(u-w/2+.04, u+w/2-.04, y, f-.06, reja)
        if s.e.D:
            for x in (u-w/2+.05, u+w/2-.05): s.b(.045, .05, f, reja, x, y+1.0, f/2, 'metal', 0); [s.c((x, y, .1+i*.17), (x, y+1, .1+i*.17), .011, reja, seg=4) for i in range(int((f-.15)/.17))]
            if rr.random() < .7: s.maceta(u+rr.uniform(-.3, .3)*w, y, f*.6)
    def maceta(s, u, y, n, k=1):
        s.t(u, y, n, [(0, 0), (.17*k, 0), (.23*k, .34*k), (.26*k, .35*k), (.26*k, .42*k), (.2*k, .42*k), (0, .36*k)], cual('#a8583a', '#c9bda6', '#5f6a6a'), 'mate', 10); s.mata(u, y+.62*k, n, .27*k, 60)
    def bajante(s, u, h, col='#8f8a80'):
        if s.e.D: s.c((u, .1, .1), (u, h, .1), .055, col, 'mate', 7); [s.b(.18, .05, .14, col, u, y, .07, bis=0) for y in [.8+i*2.4 for i in range(int(h/2.4))]]
    def lampara(s, u, y):
        if s.e.D: s.tubo([(u, y, 0), (u, y+.16, .16), (u, y+.08, .34)], .018); s.t(u, y-.12, .34, [(.13, 0), (.11, .08), (.03, .2), (0, .21)], HI, 'metal', 10); s.o(u, y-.09, .34, .06, '#ffe2a8', 'foco', 7)
    def mata(s, u, y, n, r, k=50, plano=1, flor=None):
        """Follaje de hojas sueltas, no de bolas."""
        if not s.e.D: s.b(r*1.5, r*1.4, r*1.5*plano, '#4f7a35', u, y-r*.7, n, 'hoja', 0); return
        for c in ('#3f6a2c', '#54803a', '#6f9a48', flor or '#4a7532'):
            bm = bmesh.new()
            for _ in range(max(2, k//4)):
                d = V((rr.gauss(0, 1), rr.gauss(0, 1), rr.gauss(0, 1))).normalized(); R_ = r*rr.uniform(.6, 1.05); c0 = (u+d.x*R_, y+d.y*R_*.9, max(.01, n+d.z*R_*plano)); g = rr.uniform(.07, .13)*(r/.27)**.4; e1 = d.orthogonal().normalized(); e2 = d.cross(e1); an = rr.uniform(0, 6.3); a = (e1*math.cos(an)+e2*math.sin(an)+d*rr.uniform(-.2, .5)).normalized(); b = d.cross(a).normalized()
                bm.faces.new([bm.verts.new(G(s.p(*[c0[i]+a[i]*x*g+b[i]*z*g for i in range(3)]))) for x, z in ((-1, 0), (0, -.5), (1, 0), (0, .5))])
            s.e.a._mete(bm, 'planta', c, .1)
    def vid(s, u, y, w, h):  # enredadera
        if s.e.D: [s.mata(u+rr.gauss(0, .26)*w, y+h*rr.random()**1.3, .08, rr.uniform(.2, .36), 16, .3, flor=cual(None, None, '#c04a7a')) for _ in range(int(w*h*3.2))]
        else: s.b(w*.7, h*.7, .1, '#4f7a35', u, y, .08, 'hoja', 0)
    def incendios(s, u, y0, pisos, alto, w=3.4):  # escalera de incendios
        for i in range(pisos):
            y = y0+i*alto; s.b(w, .06, 1.15, HI, u, y, .6, 'metal', 0); s.baranda(u-w/2, u+w/2, y, 1.15, HI, .95, .3)
            if s.e.D: [s.baranda and s.b(.04, .04, 1.1, HI, x, y+.95, .58, 'metal', 0) for x in (u-w/2, u+w/2)]
            if s.e.D and i < pisos-1: [s.c((u-w*.36, y, n), (u+w*.36, y+alto, n), .035) for n in (.35, .85)]; [s.b(.22, .03, .5, HI, u-w*.36+w*.72*k/11, y+alto*k/11, .6, 'metal', 0) for k in range(1, 11)]
    def tuberias(s, u):  # medidores y cables
        if s.e.D: [s.b(.32, .42, .16, '#9aa09e', u+i*.42, 1.25, .08, 'metal', .02) for i in range(3)]; [s.o(u+i*.42, 1.52, .17, .08, '#cfd6d4', 'cristal', 8) for i in range(3)]; s.c((u, 1.6, .06), (u, 4.2, .06), .03, '#8a8f8d', 'metal'); s.c((u+.42, 1.6, .06), (u+.42, 3.4, .06), .025, '#8a8f8d', 'metal')
def termina(ruta, ao=1.4, rayos=9, fuerza=.62, paso=90):
    for p in Pieza.todas:  # las versiones de lejos usan pocos materiales
        if not p.n.endswith('_l') or p.n[:3] not in ('la_', 'pa_', 'to_', 'es_', 'ib_'): continue
        base = {'pa_': 'piedra', 'to_': 'concreto', 'es_': 'piedra', 'ib_': 'yeso', 'la_': 'yeso'}[p.n[:3]]
        if p.n.startswith('la_torre'): base = 'concreto'
        f = lambda m: m if m == 'ventana' else 'neonA' if m.startswith('neon') or m in ('foco', 'faroR') else base if m in ('yeso', 'ladrillo', 'piedra', 'concreto') else 'mate'
        viejo = [f(m) for m in p.mats]; nuevo = list(dict.fromkeys(viejo))
        for q in p.bm.faces: q.material_index = nuevo.index(viejo[q.material_index])
        p.mats = nuevo
    for i, p in enumerate(Pieza.todas): p.o = V((i*paso, 0, 0)); bmesh.ops.translate(p.bm, verts=p.bm.verts, vec=p.o); print(p.n, len(p.bm.faces))
    terminar(ruta, ao, rayos, fuerza, 40)
