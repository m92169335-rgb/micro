# Edificios completos de París, Tokio, España e Ibiza, modelados en Blender. Uso: m_ciudad2.py <carpeta> <grupo>
from casa import *
OUT, CUAL = sys.argv[1], sys.argv[2]
def fila(an, n, y, w, h, t, est=None, me=0): p = (an-2*me)/n; return [(-an/2+me+p*(i+.5), y, w, h, t, est) for i in range(n)]
# ---------- París: 26 de frente, 15 de fondo ----------
ZI, CRE = '#59646d', ['#dccfae', '#e6dabd', '#d3c4a0']
def balaustre(l, a, b, y, n):  # herrería de París
    l.b(b-a, .05, .06, HI, (a+b)/2, y+.95, n, 'metal', 0); l.b(b-a, .04, .04, HI, (a+b)/2, y+.12, n, 'metal', 0)
    if not l.e.D: l.b(b-a, .55, .02, HI, (a+b)/2, y+.25, n, 'metal', 0); return
    k = max(2, int((b-a)/.34)); q = lambda u0, v0, u1, v1, g=.011: l.cara([(u0-g, v0, n), (u0+g, v0, n), (u1+g, v1, n), (u1-g, v1, n)], 'metal', HI)
    for i in range(k+1): x = a+i*(b-a)/k; q(x, y+.12, x, y+.95, .014)
    for i in range(k): x = a+(i+.5)*(b-a)/k; q(x-.14, y+.18, x+.14, y+.9); q(x+.14, y+.18, x-.14, y+.9); l.cara([(x-.07, y+.54, n+.004), (x, y+.45, n+.004), (x+.07, y+.54, n+.004), (x, y+.63, n+.004)], 'metal', HI)
def haussmann(e, col, tiendas, pisos=5, corrido=(1, 4), W=26, D=15, cupula=False, persianas=None, est='#eef0ea'):
    al = 3.35; y0 = 4.6; H = y0+pisos*al
    for l, an in zip(e.lados(W, D), (W, D, W, D)):
        f = l.i == 0; n = 7 if an > 20 else 4
        if f:   # comercios
            hs = []; w = (an-1.6)/len(tiendas); us = [-an/2+.8+w*(i+.5) for i in range(len(tiendas))]
            for u, (tx, c, to) in zip(us, tiendas): hs.append((u, .55, w-1.1, 2.75, 'd', c) if tx != '|' else (u, .12, 1.9, 3.3, 'p', '#27453d'))
            l.muro(an, 0, y0, hs, HM(col, .92), 'piedra')
            for u, (tx, c, to) in zip(us, tiendas):
                if tx == '|': l.perfil([(0, 3.45), (.3, 3.6), (.34, 3.8), (0, 3.95)], u-1.4, u+1.4, HM(col, 1.02)); l.lampara(u-1.5, 2.6); continue
                l.b(w-.3, .62, .22, c, u, 3.52, .11, 'laca', .03); l.letras(tx, u, 3.66, .36, '#f3dfa6', 'metal', .22, .05, w-1); l.b(w-.3, .5, .16, c, u, .02, .08, 'laca', .02)
                [l.b(.34, 3.5, .2, c, u+s*(w/2-.32), .02, .1, 'laca', .02) for s in (-1, 1)]
                if to: l.toldo(u, 2.7, w-.7, to, HM(to, 1.0) if rr.random() < .5 else '#f1e9d6', 1.5, .62)
        else: l.muro(an, 0, y0, fila(an, n, 1.0, 1.3, 2.4, 'v', est, .8), HM(col, .92), 'piedra')
        l.cornisa(an, y0-.02, HM(col, 1.04), .8)
        for k in range(pisos):
            y = y0+k*al; h = 2.55 if k < pisos-1 else 2.15; H_ = fila(an, n, y+.32, 1.24, h, 'v', est, .9); l.muro(an, y, y+al, H_, col, 'piedra', .24, lambda c, nn: col)
            for (u, _, w, _, _, _) in H_:
                if e.D:
                    l.b(w+.5, .13, .16, HM(col, 1.05), u, y+.32+h+.08, .08, 'yeso', .02); [l.b(.16, h, .07, HM(col, 1.05), u+s*(w/2+.1), y+.32, .03, 'yeso', 0) for s in (-1, 1)]
                    if k in corrido: [l.b(.2, .32, .5, HM(col, .97), u+s*.7, y-.2, .25, 'yeso', .03) for s in (-1, 1)]
                    if persianas: [l.b(.6, h-.04, .05, persianas, u+s*(w/2+.34), y+.33, .05, 'madera', 0) for s in (-1, 1)]
                    if f and rr.random() < .25: l.b(.95, .2, .24, '#8d4f38', u, y+.36, .3, 'mate', .02); l.mata(u, y+.66, .3, .2, 20, 1, flor=cual('#c8375a', '#d95a7a', '#e8a0b8'))
                if k not in corrido: balaustre(l, u-w/2-.1, u+w/2+.1, y+.2, .2) if e.D or k == 2 else None
            if k in corrido: l.b(an+(1.3 if l.i % 2 == 0 else 0), .15, .68, HM(col, 1.02), 0, y+.02, .33, 'piedra', .02); balaustre(l, -an/2-(.6 if l.i % 2 == 0 else 0), an/2+(.6 if l.i % 2 == 0 else 0), y+.17, .62)
        l.cornisa(an, H, HM(col, 1.05), 1.15); f and [l.bajante(s*(an/2-.25), H-.3, ZI) for s in (-1, 1)]
    # mansarda con buhardillas
    y = H+.1; m = [(W/2, D/2, 0), (W/2-1.0, D/2-1.0, 3.4), (W/2-3.2, D/2-3.2, 4.6)]
    for (a, b, u), (c, d, v) in zip(m, m[1:]):
        for q in (((-a, b), (a, b), (c, d), (-c, d)), ((a, b), (a, -b), (c, -d), (c, d)), ((a, -b), (-a, -b), (-c, -d), (c, -d)), ((-a, -b), (-a, b), (-c, d), (-c, -d))): e.cara([(q[0][0], y+u, q[0][1]), (q[1][0], y+u, q[1][1]), (q[2][0], y+v, q[2][1]), (q[3][0], y+v, q[3][1])], 'mate', ZI if u else HM(ZI, .88))
    e.techo(2*m[2][0], 2*m[2][1], y+4.6, '#6b757d')
    for l, an in zip(e.lados(W, D), (W, D, W, D)):
        for u, *_ in fila(an, 7 if an > 20 else 3, 0, 1, 1, 'v', None, 1.2):
            l.b(1.35, 1.9, 1.5, HM(col, 1.02) if l.i == 0 else ZI, u, y+.35, -1.0, 'yeso', .02); l.cara([(u-.46, y+.6, -.24), (u+.46, y+.6, -.24), (u+.46, y+2.05, -.24), (u-.46, y+2.05, -.24)], 'ventana', cual('#4c5a64', '#5d6d76', '#c9b27a'))
            if e.D: [l.b(.06, 1.45, .06, est, u+s, y+.6, -.22, bis=0) for s in (-.43, 0, .43)]; l.e.a.caja(G(l.p(u, y+2.38, -.9)), (1.7, 1.9, .16) if 1 else 0, 'mate', HM(ZI, 1.12), .03, (0, 0, 90*l.i))
            if e.D: [l.b(.03, 3.4, .03, HM(ZI, 1.15), u+s*.95, y+.05, -.45, 'metal', 0) for s in ()]
    for x in (-W/2+.7, W/2-.7, -W/6, W/6): 
        z = rr.uniform(-1, 1); e.b(.75, 3.2, 3.6, '#b98a6a', x, y+2.6, z, 'ladrillo', .02); e.b(.95, .2, 3.8, '#c9bda2', x, y+5.8, z, 'concreto', .02)
        if e.D: [e.a.torno(G((x, y+6, z-1.4+k*.56)), (0, 0, 1), [(.15, 0), (.11, .75), (.14, .8), (.1, .8), (.1, .6), (0, .6)], 8, 'teja', '#b5613c') for k in range(6)]
    if cupula: 
        for sx in (-1, 1): e.a.torno(G((sx*(W/2-2.7), H-.2, D/2-2.7)), (0, 0, 1), [(3, 0), (3, .4), (2.8, .5), (2.75, 3.6), (2.95, 3.8), (2.6, 4.6), (2, 6.4), (1.1, 7.7), (.5, 8.2), (.5, 9), (.6, 9.1), (.1, 10.6), (0, 10.7)], 20 if e.D else 8, 'mate', HM(ZI, 1.05))
def pa_cafe(e): haussmann(e, CRE[0], [('CAFÉ DE LA GARE', '#7a1f22', '#a3282c'), ('|', 0, 0), ('BOULANGERIE', '#234a63', '#d8a53c')])
def pa_libreria(e): haussmann(e, CRE[1], [('LIBRAIRIE', '#1f4a3a', '#2f6a4a'), ('FLEURS', '#6a3a5a', None), ('|', 0, 0), ('FROMAGERIE', '#8a5a22', '#e0b050')], corrido=(1, 3), persianas='#c9cdc8')
def pa_hotel(e): haussmann(e, CRE[1], [('BRASSERIE', '#2a2622', '#7a1f22'), ('|', 0, 0), ('HÔTEL LUTÈCE', '#2a2622', '#7a1f22')], 6, (1, 5), cupula=True)
def pa_ladrillo(e): haussmann(e, '#d3b7a4', [('BISTRO', '#1f3a5a', '#2a5a8a'), ('PHARMACIE', '#1f6a42', None), ('|', 0, 0)], 5, (2,), est='#f4f1e8')
def pa_viejo(e): haussmann(e, '#cfc6b4', [('|', 0, 0), ('ÉPICERIE', '#5a2f22', '#c8553a'), ('ANTIQUITÉS', '#3a3a4a', None)], 4, (1,), persianas='#7d8f94')
# ---------- Tokio ----------
def to_casa(e):  # casa de campo japonesa
    W, D = 12, 10
    for l, an in zip(e.lados(W, D), (W, D, W, D)):
        l.muro(an, 0, 3.3, [(u, .7, an/3-.35, 2.0, 'v', '#4a3222') for u in (-an/3, an/3)]+[(0, .3, an/3-.4, 2.4, 'v', '#4a3222')], '#e4dcc8', 'yeso', .16)
        [l.b(.2, 3.3, .14, '#4a3222', max(-an/2+.1, min(an/2-.1, -an/2+i*an/3)), 0, .05, 'madera', .01) for i in range(4)]; l.b(an, .2, .16, '#4a3222', 0, 3.05, .06, 'madera', .01); l.b(an+1.6, .16, .9, '#6a4a30', 0, .34, .5, 'madera', .02); l.i == 0 and [l.maceta(u, .5, .5) for u in (-5, 5)]
        l.muro(an-4, 4.6, 6.6, fila(an-4, 3, 5, 1.3, 1.1, 'v', '#4a3222', .3), '#d8cdb4', 'yeso', .12) if 0 else None
    e.tejado(W, D, 3.3, 2.9, 1.3, '#5b666e'); e.b(W*.34, .3, .5, '#4a545a', 0, 6.5, 0, 'teja', .05)
NEO = ['neonR', 'neonA', 'faroR']
def jp(l, txt, u, y, w, h, c1, c2, n=.0, luz='neonA'):  # letrero vertical
    k = len(txt); l.b(w, h, .5, c1, u, y, n+.25, 'laca', .04)
    if l.e.D:
        t = min(w*.8, h*.92/k); [l.letras(q, u, y+h-(i+1)*h/k+(h/k-t*.72)/2, t*.74, c2, luz, n+.5, .05) for i, q in enumerate(txt)]; l.b(w+.08, .06, .56, c2, u, y+h, n+.25, luz, 0); l.b(w+.08, .06, .56, c2, u, y-.06, n+.25, luz, 0)
    else: l.b(w*.55, h*.8, .04, c2, u, y+h*.1, n+.52, luz, 0)
def clima(l, u, y):
    if l.e.D: l.b(.85, .6, .34, '#d5d6d2', u, y, .2, 'mate', .02); l.t(u, y+.3, .37, [(0, 0)], '#888') if 0 else l.b(.5, .5, .02, '#5a5e60', u-.12, y+.05, .38, 'metal', 0)
def cables(e, w, y):
    if e.D: [e.a.tubo([G((-w/2+i*w/6, y+k*.25-.5*math.sin(math.pi*i/6), w/2+.5+k*.1)) for i in range(7)], .018, 4, 'mate', '#1c1e20') for k in range(3)]
def to_izakaya(e):  # taberna de madera de 3 pisos
    W = D = 21; al = 3.1
    for l in e.lados(W, D):
        f = l.i == 0; l.muro(W, 0, 3.4, [(-6.5, .7, 6, 2.1, 'd', '#4a2f1c'), (0, .1, 2.6, 2.7, 'd', '#4a2f1c'), (6.5, .7, 6, 2.1, 'd', '#4a2f1c')] if f else fila(W, 5, 1.1, 1.5, 1.4, 'v', '#4a2f1c'), '#5f4632', 'madera')
        for k in (1, 2): y = 3.4+(k-1)*al; l.muro(W, y, y+al, fila(W, 5, y+.8, 2.3, 1.5, 'v', '#4a2f1c', .6), '#d8cdb4' if k == 1 else '#cbbf a5'.replace(' ', ''), 'yeso', .16)
        for u in [-W/2+i*W/6 for i in range(7)]: l.b(.24, 9.6, .16, '#4a3222', max(-W/2+.12, min(W/2-.12, u)), 0, .06, 'madera', .01)
        [l.b(W, .22, .16, '#4a3222', 0, y, .07, 'madera', .01) for y in (3.3, 6.4, 9.4)]
        if f:
            for u in (-6.5, 0, 6.5): 
                n = 5; [l.cara([(u-1.7+i*.7, 2.0, .3), (u-1.05+i*.7, 2.0, .3), (u-1.05+i*.7, 2.95, .28), (u-1.7+i*.7, 2.95, .28)], 'tela', '#24406a' if u else '#a3282c') for i in range(n)]
            for i in range(9): l.t(-W/2+1.3+i*(W-2.6)/8, 2.35, .8, [(0, 0), (.16, .02), (.28, .2), (.3, .42), (.28, .62), (.16, .8), (0, .82)], '#ff7a4a', 'foco', 12 if e.D else 5)
            jp(l, '居酒屋', -W/2+1.2, 4.2, 1.3, 4.6, '#7a1f1c', '#fff0c8'); l.rotulo('ラーメン', 4.6, 3.55, 6.5, 1.5, '#a3282c', '#fff4d8', True)
        if l.i % 2: [clima(l, u, 4.4+3.1*k) for u in (-7, 3) for k in (0, 1)]
    e.tejado(W, D, 9.6, 3.4, 1.1, '#5f6a70'); 
    for l in e.lados(W, D): l.perfil([(0, 3.9), (1.5, 3.35), (1.5, 3.22), (0, 3.5)], -W/2-.4, W/2+.4, '#59646b', 'teja')
def to_konbini(e):
    W = D = 21
    for l in e.lados(W, D):
        f = l.i == 0; l.muro(W, 0, 4, [(-6, .3, 8, 2.7, 'd', '#e9ecec'), (.2, .1, 3, 2.9, 'd', '#e9ecec'), (6.2, .3, 7.6, 2.7, 'd', '#e9ecec')] if f else ([(0, 1.2, 8, 1.6, 'd', '#e9ecec')] if l.i != 2 else [(-6, .1, 1.3, 2.3, 'p', '#8a9296')]), '#e6e8e6', 'yeso')
        l.b(W+.3, .9, .5, '#f4f6f4', 0, 3.25, .25, 'laca', .04); [l.b(W+.32, .16, .52, c, 0, y, .25, 'neonA' if f else 'laca', 0) for y, c in ((3.32, '#ff7a2a'), (3.55, '#28b060'), (3.9, '#e03a3a'))]
        for k in range(3): y = 4+k*3.1; l.muro(W, y, y+3.1, fila(W, 6, y+.9, 2, 1.5, 'v', '#c9cdcf', .5), '#c9cfcc', 'yeso', .18); l.b(W, .12, .1, '#a9b0ae', 0, y, .03, bis=0); l.i % 2 and [clima(l, u, y+.35) for u in (-8.6, -1.7, 5.2)]
        if f: l.rotulo('コンビニ 24', 0, 4.15, 9, 1.4, '#1f7a4a', '#ffffff', True); jp(l, 'カラオケ', W/2-1, 5.8, 1.5, 7, '#5a1f8a', '#ffe06a'); jp(l, '歯科', -W/2+.9, 6, 1.3, 3.4, '#e9f2f4', '#2a7ac0', luz='laca')
        l.pretil if 0 else None
    e.pretil(W, D, 13.3, .8, '#b9bfbc'); e.azotea(W-1, D-1, 13.3, n=7, tanque=True); cables(e, W, 7)
def to_zakkyo(e):  # edificio angosto lleno de negocios
    W = D = 21.5; al = 3.3; pi = 8
    for l in e.lados(W, D):
        f = l.i == 0; l.muro(W, 0, 3.8, [(-6.8, .4, 6.4, 2.6, 'd', HI), (0, .1, 2.4, 2.9, 'h', None), (6.8, .4, 6.4, 2.6, 'd', HI)] if f else fila(W, 4, 1, 1.6, 1.6, 'v', HI), '#8f8a84', 'concreto')
        for k in range(pi):
            y = 3.8+k*al; l.muro(W, y, y+al, [(2.2, y+.5, W-7, 2.3, 'd' if k < 3 else 'v', '#4a5054')] if f else fila(W, 5, y+.8, 1.7, 1.6, 'v', '#5a6064', 1), '#a7a39c' if k % 2 else '#9d9992', 'concreto', .2)
            if l.i % 2: [clima(l, u, y+.2) for u in (-5.8, 6.4)]
            if f: q = [('寿司', '#c8202e', '#fff'+'4d8'), ('焼肉', '#1a1a1c', '#ffb03a'), ('ゲーム', '#4a1f9a', '#7dffc0'), ('コーヒー', '#4a2a16', '#ffd9a0'), ('マンガ', '#0f5a8a', '#ffffff'), ('ビール', '#e0a01c', '#7a1f12'), ('ホテル', '#e03a7a', '#ffffff'), ('東京', '#101418', '#ff5a9a')][k]; l.rotulo(q[0], -W/2+3.1, y+.35, 4.6, 2.3, q[1], q[2], True)
        if f: l.b(2.4, .2, 2.2, '#5f5b56', 0, .05, -1.2, 'concreto', 0)
        if l.i == 1: e.D and l.incendios(4, 3.8, pi, al)
    H = 3.8+pi*al; e.pretil(W, D, H, 1.1, '#9d9992', 'concreto'); e.azotea(W-1, D-1, H, n=8, tanque=True); l = e.lado(0, D/2-1.4)
    [e.b(.2, 5, .2, HI, x, H, D/2-1.8, 'metal', 0) for x in (-8, -3, 3, 8)]; l.rotulo('ようこそ東京', 0, H+1.6, 18, 4, '#c8202e', '#ffffff', True)
def to_depas(e):  # departamentos con balcones y ropa tendida
    W = D = 21; al = 2.95; pi = 11
    for l in e.lados(W, D):
        f = l.i == 0; l.muro(W, 0, 3.6, [(-7, .5, 5, 2.4, 'd', '#8a9296'), (0, .1, 2.6, 2.8, 'd', '#8a9296'), (7, .5, 5, 2.4, 'd', '#8a9296')] if f else fila(W, 4, 1, 1.4, 1.5, 'v', '#dfe2e0'), '#b9aa98', 'ladrillo')
        for k in range(pi):
            y = 3.6+k*al; l.muro(W, y, y+al, fila(W, 5, y+.12, 2.5, 2.1, 'v', '#dfe2e0', .3) if f or l.i == 2 else fila(W, 3, y+.9, 1.1, 1.2, 'v', '#dfe2e0', 2), '#d9d2c4', 'yeso', .2, lambda c, n: '#d9d2c4')
            if f or l.i == 2:
                l.b(W-.3, .16, 1.3, '#e6e2d8', 0, y-.05, .65, 'concreto', .02); l.b(W-.3, 1.0, .1, '#cfd8d8' if k % 2 else '#c3cccc', 0, y+.1, 1.25, 'yeso', .02)
                if e.D: 
                    [l.b(.08, 2.7, 1.2, '#cfcabf', -W/2+.15+i*(W-.3)/5, y+.1, .62, 'yeso', 0) for i in range(6)]
                    for i in range(5):
                        u = -W/2+2.1+i*(W-.3)/5
                        if rr.random() < .45: l.c((u-1.4, y+2.2, 1.0), (u+1.4, y+2.2, 1.0), .02, '#c9ccca'); [l.b(.42, rr.uniform(.6, .95), .03, cual('#ffffff', '#5a86b0', '#d86a6a', '#e8c05a', '#7aa07a'), u-1.1+j*.52, y+1.3, 1.0, 'tela', 0) for j in range(rr.randint(2, 5))]
                        elif rr.random() < .4: l.maceta(u, y+.1, .8)
                        if rr.random() < .5: l.b(.8, .55, .3, '#d5d6d2', u+1, y+.1, .3, 'mate', .02)
    H = 3.6+pi*al; e.pretil(W, D, H, 1, '#d2cabb'); e.azotea(W-1, D-1, H, n=6, tanque=True)
def to_pachinko(e):
    W = D = 21.5
    for l in e.lados(W, D):
        f = l.i == 0; l.muro(W, 0, 5, [(-6, .2, 7.6, 3.6, 'd', '#d9b04a'), (6, .2, 7.6, 3.6, 'd', '#d9b04a')] if f else fila(W, 3, 1.2, 3, 2, 'v', HI), '#7a1f3a', 'laca')
        l.muro(W, 5, 19, [(u, 6+k*4.4, 3.4, 3, 'v', '#c9a24a') for u in (-6.5, 0, 6.5) for k in range(3)] if not f else [], '#3a2a4a', 'laca')
        if f:
            l.rotulo('パチンコ', 0, 13.2, 19, 5, '#e02a5a', '#ffe85a', True); l.rotulo('ゲームセンター', 0, 9.8, 19, 2.7, '#1f2f8a', '#7df0ff', True); l.rotulo('SLOT  7 7 7', 0, 6.2, 14, 2.8, '#101014', '#ff5a3a', True)
            for y in (5.3, 9.3, 12.8, 18.5): l.b(W, .14, .3, '#ffd84a' if y < 9 or y > 18 else '#5af0ff', 0, y, .2, 'neonA', 0)
            if e.D: [l.o(-W/2+.5+i*.62, 5.0, .35, .11, cual('#ffe9a0', '#ff8ab0', '#8af0ff'), 'neonA', 6) for i in range(34)]
        for s in (-1, 1): l.b(.3, 14, .3, '#ff4a9a', s*(W/2-.3), 5, .15, 'neonA', 0)
    e.pretil(W, D, 19, 1.4, '#3a2a4a', 'laca'); e.azotea(W-1, D-1, 19, n=8)
def to_oficina(e):
    W = D = 21.5; al = 3.7; pi = 12
    for l in e.lados(W, D):
        f = l.i == 0; l.muro(W, 0, 4.6, fila(W, 4, .3, 4.4, 3.6, 'd', '#6a7276', .4) if l.i != 2 else [(5, .1, 3, 3, 'p', '#6a7276')], '#5f666a', 'piedra')
        for k in range(pi): y = 4.6+k*al; l.muro(W, y, y+al, fila(W, 7, y+.8, 2.35, 2.3, 'v', '#3a4246', .6), '#b7b2a8', 'ladrillo', .26, lambda c, n: '#b7b2a8')
        [l.b(.34, pi*al, .34, '#cfcac0', -W/2+.6+i*(W-1.2)/7, 4.6, .12, 'concreto', .02) for i in range(8)]
        if f: l.rotulo('SOL NACIENTE', 0, 4.7, 12, 1.5, '#0b1c33', '#ffffff', True)
    H = 4.6+pi*al; e.pretil(W, D, H, 1.4, '#a9a49a', 'concreto'); e.azotea(W-1, D-1, H, n=9); e.b(8, 4, 7, '#a9a49a', -4, H, -3, 'concreto', .05)
VID = lambda t: cual(HM(t, rr.uniform(.8, 1.15)), HM(t, rr.uniform(.8, 1.1)), HM(t, .95), '#d9c48a')
def piel(e, w, d, y0, al, pi, col, t, mod=2.9, x=0, z=0):
    for i in range(4):
        an = w if i in (0, 2) else d; l = Lado(e, i, (d if i in (0, 2) else w)/2, 0, x, z); n = round(an/mod)
        for k in range(pi):
            y = y0+k*al
            for j in range(n if e.D else max(2, n//3)): m = n if e.D else max(2, n//3); a, b = -an/2+j*an/m, -an/2+(j+1)*an/m; l.cara([(a, y+.8, 0), (b, y+.8, 0), (b, y+al, 0), (a, y+al, 0)], 'ventana', VID(t))
            l.b(an+.3, .8, .32, col, 0, y, 0, 'metal', 0) if e.D else l.cara([(-an/2, y, .05), (an/2, y, .05), (an/2, y+.8, .05), (-an/2, y+.8, .05)], 'metal', col)
        if e.D: [l.b(.14, pi*al, .24, HM(col, 1.2), -an/2+j*an/n, y0, .06, 'metal', 0) for j in range(n+1)]
def zocalo(e, W, h, col, est):
    for l in e.lados(W, W): l.muro(W, 0, h, fila(W, 6, .3, W/6-.7, h-1.6, 'd', est, .3), col, 'piedra'); l.cornisa(W, h, HM(col, .9), .8)
    e.techo(W, W, h+.05, '#8d9093')
def pantalla(l, u, y, w, h, tx, c1, c2, c3):  # pantalla gigante
    l.b(w+.7, h+.7, .6, '#16181b', u, y-.35, .3, 'metal', .05); l.b(w, h, .06, c1, u, y, .62, 'neonA', 0)
    if l.e.D: l.b(w, h*.3, .07, c3, u, y, .63, 'neonR', 0); l.t(u+w*.24, y+h*.4, .7, [(0, 0)], c2) if 0 else None; l.letras(tx, u-w*.02, y+h*.42, h*.3, c2, 'neonA', .67, .06, w*.86)
def to_torreA(e): zocalo(e, 34, 8, '#5f666c', '#c9d0d4'); piel(e, 30, 30, 8, 3.9, 26, '#8f9aa4', '#5f8098'); y = 8+26*3.9; e.b(31, 3, 31, '#4a535a', 0, y, 0, 'metal', .1); e.b(14, 5, 12, '#6b747a', 0, y+3, 0, 'metal', .1); [e.lado(i, 15.2).b(24, 1.4, .3, '#7df0ff', 0, y+.8, .4, 'neonA', 0) for i in range(4)]; pantalla(e.lado(0, 15), 0, 14, 18, 11, '未来', '#1f6ae0', '#ffffff', '#ff4a9a')
def to_torreB(e):  # cápsulas
    W = 34; zocalo(e, W, 6, '#7a756c', HI)
    for x in (-7.5, 7.5):
        e.b(5, 64+x, 5, '#7a746a', x, 6, 0, 'concreto', .1)
        for k in range(20 if x > 0 else 17):
            for i in range(4):
                l = Lado(e, i, 2.5, 0, x, 0)
                for s in (-1, 1):
                    n = rr.uniform(1.6, 2.4); y = 6.4+k*3.1; l.b(3.3, 2.8, 4.4, cual('#d6d0c4', '#cbc4b6', '#ded9ce'), s*1.75, y, n, 'yeso', .22)
                    a, b = s*1.75, y+1.4; m = 14 if e.D else 6; l.cara([(a+.85*math.cos(q), b+.85*math.sin(q), n+2.215) for q in [2*math.pi*j/m for j in range(m)]], 'ventana', cual('#44545f', '#5a6a74', '#e0b860'))
    l = e.lado(0, W/2-1); l.rotulo('カプセル', 0, 6.4, 14, 3, '#e0482a', '#fff4d8', True)
def to_centro(e):  # almacén con pantallas
    W = 34; zocalo(e, W, 7, '#e4e0d6', '#2c3034')
    for l in e.lados(W, W):
        l.muro(W, 7, 38, fila(W, 9, 9, 1.6, 26, 'v', '#aab2b4', 1), '#dcd8ce', 'concreto', .5, lambda c, n: '#dcd8ce') if l.i else l.muro(W, 7, 38, [], '#23262b', 'metal')
        if l.i == 0: pantalla(l, -5, 17, 21, 14, '渋い', '#ff3f86', '#ffffff', '#ffd23c'); pantalla(l, 11.4, 17, 8, 14, '夏', '#1fb0a0', '#ffffff', '#1f5ae0'); l.rotulo('DEPATO 109', 0, 10, 30, 3.6, '#101418', '#ffe85a', True); jp(l, '大安売り', W/2-1.2, 12, 1.8, 20, '#c8202e', '#ffffff', 1)
        l.cornisa(W, 38, '#cfcabf', 1.4)
    e.azotea(W-1, W-1, 38.1, n=12, tanque=True); e.b(12, 5, 12, '#c3bfb4', 5, 38, -6, 'concreto', .1)
def to_torreC(e): 
    zocalo(e, 34, 9, '#3a4046', '#c9a86a'); y = 9
    for w, pi in ((31, 14), (26, 14), (20, 12)): piel(e, w, w, y, 3.9, pi, '#c2bcb0', '#6f7f88'); y += pi*3.9; e.b(w+.5, 1.4, w+.5, '#8f8a80', 0, y, 0, 'concreto', .05); e.techo(w, w, y+1.41, '#7d7a72'); y += 1.4
    e.a.cil(G((0, y, 0)), G((0, y+26, 0)), .6, .1, 8, 'metal', '#d8402c'); [e.b(.4, 40, .4, '#ff5a9a', s*13.1, 65, 13.1, 'neonA', 0) for s in (-1, 1)]
# ---------- España: 13 de frente, 12 de fondo ----------
def ajimez(l, u, y, w, h, c='#c9bda2'): l.b(w+.55, .3, .12, c, u, y+h, .04, 'concreto', .03); [l.b(.26, h, .1, c, u+s*(w/2+.13), y, .03, 'concreto', .02) for s in (-1, 1)]
def aldea(e, W, D, pi, col, mat, marco, tj='#565f68', post=None, bal=True, tejas=3.6):
    al = 3; H = pi*al+1
    for l, an in zip(e.lados(W, D), (W, D, W, D)):
        for k in range(pi+0):
            y0 = 0 if k == 0 else k*al+.6; y1 = (k+1)*al+.6 if k < pi-1 else H; n = 4 if an > 11 else 3; hs = fila(an, n, y0+(1.6 if k == 0 else .75), 1.05, 1.45, 'v', marco, .5)
            if k == 0 and l.i % 2 == 0: hs[1 if l.i == 0 else 2] = (hs[1 if l.i == 0 else 2][0], .62, 1.6, 2.5, 'p', '#6a4428')
            l.muro(an, y0, y1, hs, col, mat, .34)
            for i, (u, y, w, h, t, _) in enumerate(hs):
                if e.D: ajimez(l, u, y, w, h)
                if t == 'v' and post and e.D: [l.b(.55, h, .06, post, u+s*(w/2+.42), y, .06, 'madera', 0) for s in (-1, 1)]
                if t == 'v' and e.D and rr.random() < .6: l.b(1.0, .2, .26, '#6a4428', u, y-.24, .2, 'madera', .02); l.mata(u, y+.08, .2, .24, 26, 1, flor=cual('#c8303a', '#d95a7a', '#e8c04a'))
            if l.i == 0 and k == 1 and bal:
                l.b(an-1.5, .16, 1.2, '#6a4a30', 0, y0+.45, .6, 'madera', .02); l.baranda(-an/2+.8, an/2-.8, y0+.6, 1.14, '#5a3a22', .95, .2); [l.b(.18, .18, 1.1, '#5a3a22', u, y0+.27, .55, 'madera', 0) for u in (-an/2+1.2, 0, an/2-1.2)]
        [l.b(.5, H, .5, HM('#a89c86', 1), s*(an/2-.2), 0, -.17, 'piedra', .03) for s in (-1, 1)] if mat == 'yeso' else None
    e.tejado(W, D, H, tejas, .8, tj); e.b(1.1, 3.6, .9, col, W*.22, H+.9, -D*.1, mat, .03); e.b(1.4, .16, 1.2, '#6f675a', W*.22, H+4.5, -D*.1, 'concreto', .02)
    if e.D: l = e.lado(0, D/2); [l.b(1.1, .22, .22, '#7a5a3a', W/2-1.2+rr.uniform(-.1, .1), .62+i*.22, .3+.05*(i % 2), 'madera', .05) for i in range(5)]; l.lampara(-W/4+1.4, 3.1); l.maceta(-W/4-1.5, .62, .5, 1.2)
def es_piedra(e): aldea(e, 13, 12, 2, '#a59a86', 'piedra', '#6a4a30')
def es_granja(e): aldea(e, 13, 12, 2, '#d8ccb4', 'yeso', '#5a3a22', '#8a5a44', '#4a6a4a')
def es_alta(e): aldea(e, 13, 12, 3, '#b3a894', 'piedra', '#e6ddc8', '#4f5860', '#7a2f2a')
def es_posada(e): aldea(e, 13, 12, 3, '#e2d2b0', 'yeso', '#6a4a30', '#9a5a40', '#2f4a63'); l = e.lado(0, 6); l.letras('POSADA', 2, 3.25, .5, '#4a3222', 'madera', .06, .06)
# ---------- Ibiza: 11 de frente, 12 de fondo ----------
def cubo(e, W, D, y0, h, x=0, z=0, col='#f7f3ea', post='#2f74b0', puerta=True, fr=0):
    for l, an in zip([Lado(e, i, (D if i % 2 == 0 else W)/2, 0, x, z) for i in range(4)], (W, D, W, D)):
        n = 3 if an > 7 else 2; hs = fila(an, n, y0+(1.15 if y0 < .5 else .9), 1.0, 1.3, 'v', post, .6)
        if puerta and l.i % 2 == 0: k = n//2; hs[k] = (hs[k][0], y0+.6 if y0 < .5 else y0+.1, 1.25, 2.3, 'p', post)
        l.muro(an, y0, y0+h, hs, col, 'yeso', .36)
        if e.D:
            for u, y, w, q, t, _ in hs:
                if t == 'v': [l.b(.52, q+.06, .06, post, u+s*(w/2+.3), y-.03, .05, 'madera', .01) for s in (-1, 1)]
                if t == 'v' and rr.random() < .4: l.maceta(u, y0+.6 if y0 < .5 else y0, .4, 1.1)
    e.pretil(W, D, y0+h, .55, col, x=x, z=z, g=.34); e.techo(W, D, y0+h+.02, '#d9cfbc', x, z)
def escal(e, x, z, h, col='#f7f3ea'):
    n = 12; [e.b(1.1, h*(i+1)/n, .34, col, x, 0, z-i*.32, 'yeso', .015) for i in range(n if e.D else 0)]
def ib_casa(e):
    cubo(e, 11, 11.5, 0, 4.2); l = e.lado(0, 5.75); l.vid(-3.6, .6, 2.2, 3.4); l.lampara(1.2, 3); 
    if e.D: [e.a.cil(G((x, 4.7, z)), G((x, 7, z)), .08, seg=7, mat='madera', col='#8a6a48') for x in (-4.4, 0) for z in (-4, 0)]; [e.b(5, .1, .1, '#8a6a48', -2.2, 7, -4.2+i*.6, 'madera', 0) for i in range(8)]; e.b(2.2, .4, .9, '#f3ead6', -2.2, 4.3, -3, 'tela', .1); e.b(1.4, .4, .7, '#8a6a48', -2.2, 4.3, -1.4, 'madera', .03)
def ib_dos(e): cubo(e, 11, 11.5, 0, 3.8, post='#3f8f8a'); cubo(e, 7, 7.5, 3.85, 3.2, -1.7, -1.7, post='#3f8f8a'); l = e.lado(0, 5.75); l.vid(3.8, .6, 2, 3.6); escal(e, 6.05, 4.2, 3.9); [Lado(e, 0, 5.4).maceta(u, 4.3, 0, 1.3) for u in (1, 3.4)]
def ib_arcos(e):
    cubo(e, 11, 9, 0, 4, 0, -1.2, post='#8a5a34'); l = e.lado(0, 5.6); 
    for u in (-5.1, -1.7, 1.7, 5.1): l.b(.6, 2.5, .6, '#f7f3ea', u, 0, -.3, 'yeso', .04)
    for u in (-3.4, 0, 3.4):
        m = 10 if e.D else 4; q = [(u+1.4*math.cos(math.pi*k/m), 2.5+1.0*math.sin(math.pi*k/m)) for k in range(m+1)]
        for n in (0, -.6): l.cara([(a, b, n) for a, b in q][::-1] + [] if 0 else [(u+1.4, 2.5, n), (u+1.4, 4, n), (u-1.4, 4, n), (u-1.4, 2.5, n)] + [(a, b, n) for a, b in q[::-1]][1:-1], 'yeso', '#f7f3ea')
        for (a, b), (c, d) in zip(q, q[1:]): l.cara([(a, b, 0), (c, d, 0), (c, d, -.6), (a, b, -.6)], 'yeso', '#e6e0d2')
    [l.b(.6, 1.5, .6, '#f7f3ea', u, 2.5, -.3, 'yeso', 0) for u in (-5.1, -1.7, 1.7, 5.1)]; e.b(11, .3, 2.6, '#f3ece0', 0, 3.98, 4.4, 'yeso', .04); l.vid(4.6, 1, 1.4, 3.2); [l.maceta(u, 0, .4, 1.4) for u in (-5, 5)]
def ib_tres(e): cubo(e, 11, 11.5, 0, 4, post='#2f74b0'); cubo(e, 10, 9, 4.05, 3.3, -.4, -1.1, post='#2f74b0'); cubo(e, 6, 6, 7.4, 3, 1.2, -2, post='#2f74b0'); escal(e, -6.05, 4.2, 4); e.lado(0, 5.75).vid(-4, .6, 1.8, 4.6)
GR = {'pa1': [pa_cafe, pa_libreria, pa_hotel], 'pa2': [pa_ladrillo, pa_viejo], 'to1': [to_casa, to_izakaya, to_konbini, to_zakkyo], 'to2': [to_depas, to_pachinko, to_oficina], 'to3': [to_torreA, to_torreB, to_centro, to_torreC], 'es1': [es_piedra, es_granja, es_alta, es_posada], 'ib1': [ib_casa, ib_dos, ib_arcos, ib_tres]}
limpiar()
for f in GR[CUAL]:
    for d in (True, False): rr.seed(f.__name__); e = Edif(f.__name__, d); f(e); e.cierra()
termina(OUT+'/ep_'+CUAL+'.glb', 1.4 if CUAL != 'to3' else 2.5, 8 if CUAL != 'to3' else 6)
