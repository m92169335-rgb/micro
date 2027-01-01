"""Pueblo mexicano procedural: plaza empedrada, ayuntamiento con balcón, casas, parroquia, fuente, plantas."""
import bpy, math, random
from mathutils import Vector as V, Matrix
from cd_util import MB, coll, node, math_n
import cd_materials as M


def arch(w, h, n=14):
    """Contorno de arco de medio punto."""
    r = w / 2
    return [(-r, 0), (r, 0), (r, h - r)] + [(r * math.cos(a), h - r + r * math.sin(a)) for a in [math.pi * i / n for i in range(1, n)]] + [(-r, h - r)]


def teja(mb, w, depth, z, y, mat, pitch=.42, step=.17):
    """Alero de teja de barro: tubos con escalones que se enciman."""
    n = int(w / step)
    for i in range(n + 1):
        x = -w / 2 + w * i / n
        P, R = [], []
        for j in range(int(depth / .22) + 1):
            d = j * .22
            for dd, r in ((0, .098), (.20, .082)):
                P.append((x, y + d + dd, z + (d + dd) * pitch + mb.rng.uniform(-.004, .004)))
                R.append(r)
        mb.tube(P, R, mat, None, 8, cap=False)


def window(mb, x, z, w, h, frame, y=0, grille=True, shut=None, pots=False):
    mb.prism([(px * (w + .22), pz) for px, pz in ((-.5, -.11), (.5, -.11), (.5, h + .11), (-.5, h + .11))], .1, M.stucco(frame), None, Matrix.Translation((x, y - .07, z)), .04)
    mb.rbox((x, y - .03, z + h / 2), (w, .1, h), .01, M.plain("#26343b", .08, coat=1.), None, 2)
    if grille:
        ir = M.plain("#1c1a1c", .45, .6)
        for i in range(5):
            mb.tube([(x - w / 2 + w * (i + .5) / 5, y - .16, z), (x - w / 2 + w * (i + .5) / 5, y - .16, z + h)], .014, ir, None, 6)
        for zz in (.12, .88):
            mb.tube([(x - w / 2, y - .16, z + h * zz), (x + w / 2, y - .16, z + h * zz)], .014, ir, None, 6)
    if shut:
        for s in (1, -1):
            mb.rbox((x + s * (w * .75 + .1), y - .07, z + h / 2), (w * .5, .06, h + .06), .02, M.cloth(shut, 30, 0, .7), None, 2)
            for j in range(5):
                mb.rbox((x + s * (w * .75 + .1), y - .105, z + h * (j + .5) / 5), (w * .38, .03, .05), .012, M.cloth(shut, 30, 0, .7), None, 2)
    if pots:
        flowers(mb, (x, y - .2, z - .06), w * .9)


def flowers(mb, c, w, colors=("rosa", "rojo", "mostaza")):
    mb.rbox((c[0], c[1], c[2]), (w, .2, .17), .04, M.stone("terracota"), None, 2)
    for i in range(int(w * 16)):
        p = (c[0] + mb.rng.uniform(-w / 2, w / 2), c[1] + mb.rng.uniform(-.12, .08), c[2] + mb.rng.uniform(.08, .26))
        mb.ball(p, mb.rng.uniform(.045, .075), M.cloth("hoja" if i % 2 else mb.rng.choice(colors), 40), None, 2)


def door(mb, x, w, h, color, frame, y=0):
    mb.prism(arch(w + .34, h + .17), .12, M.stone(frame), None, Matrix.Translation((x, y - .09, 0)), .03)
    mb.prism(arch(w, h), .1, M.cloth(color, 30, 0, .6), None, Matrix.Translation((x, y - .12, 0)), .02)
    for s in (1, -1):
        for j in range(3):
            mb.rbox((x + s * w * .24, y - .13, .28 + j * (h - .5) / 3), (w * .33, .05, (h - .6) / 3.6), .02, M.cloth(color, 30, 0, .6), None, 2)
    mb.ball((x + .07, y - .18, h * .45), .035, M.plain("oro", .25, 1.), None, 3)


def house(mb, w, h, color, trim, dcol, kind=0):
    """Fachada con frente en y=0 mirando a -Y."""
    mb.rbox((0, 2.5, h / 2), (w, 5, h), .09, M.stucco(color), None, 3)
    mb.rbox((0, 2.5, .35), (w + .07, 5.07, .70), .04, M.stucco(trim), None, 2)
    mb.rbox((0, 2.45, h - .05), (w + .24, 5.15, .18), .05, M.stucco("crema"), None, 2)
    teja(mb, w + .3, 1.0, h + .04, -.42, M.stone("teja"))
    dx = -w * .22 if kind % 2 else w * .22
    door(mb, dx, 1.15, 2.25, dcol, "piedra")
    window(mb, -dx * 1.1, 1.05, .95, 1.25, "crema", 0, True, None, True)
    if h > 4.4:
        for s in (1, -1):
            window(mb, s * w * .23, h - 2.05, .8, 1.15, "crema", 0, False, dcol, True)
    lamp = M.plain("#1c1a1c", .45, .6)
    mb.tube([(0, 0, 2.7), (0, -.3, 2.8), (0, -.32, 2.68)], .018, lamp, None, 6)
    mb.rbox((0, -.32, 2.52), (.17, .17, .25), .03, M.plain("#ffcf7a", .3, emit=3.), None, 2)
    mb.lathe([(0, .14), (.15, 0), (0, 0)], lamp, None, 8, (0, -.32, 2.65))


def town_hall(mb):
    w, h = 9.0, 6.9
    mb.rbox((0, 2.5, h / 2), (w, 5, h), .09, M.stucco("durazno"), None, 3)
    mb.rbox((0, 2.5, .4), (w + .1, 5.1, .8), .05, M.stone("piedra"), None, 2)
    for x in (-w / 2 + .1, w / 2 - .1):          # pilastras de cantera
        for j in range(11):
            mb.rbox((x, -.02, .3 + j * .6), (.62 if j % 2 else .5, .35, .56), .05, M.stone("piedra"), None, 2)
    for z in (3.25, h - .05):
        mb.rbox((0, 2.4, z), (w + .35, 5.3, .22), .07, M.stucco("crema"), None, 2)
    teja(mb, w + .5, 1.1, h + .1, -.5, M.stone("teja"))
    for x in (-3, 0, 3):
        door(mb, x, 1.5 if x else 1.7, 2.6, "madera", "piedra")
    for x in (-3, 3):
        window(mb, x, 4.2, 1.05, 1.5, "crema", 0, False, "esmeralda", True)
    # puerta y balcón del alcalde (piso z=3.6, baranda en y=-1.35)
    mb.M = Matrix.Translation((0, 0, 3.6)); door(mb, 0, 1.35, 2.35, "esmeralda", "piedra"); mb.M = Matrix.Identity(4)
    mb.rbox((0, -.7, 3.5), (3.5, 1.5, .2), .05, M.stone("piedra"), None, 2)
    for x in (-1.4, 0, 1.4):
        mb.rbox((x, -.45, 3.22), (.2, .9, .42), .08, M.stone("piedra"), None, 2, rot=(.3, 0, 0))
    ir = M.plain("#1c1a1c", .4, .7)
    for i in range(19):
        x = -1.62 + i * .18
        mb.tube([(x, -1.36, 3.6), (x, -1.36, 3.85), (x, -1.44, 4.0), (x, -1.36, 4.16), (x, -1.36, 4.36)], .016, ir, None, 6)
    mb.tube([(-1.66, -.05, 4.38), (-1.66, -1.36, 4.38), (1.66, -1.36, 4.38), (1.66, -.05, 4.38)], .035, ir, None, 8)
    for i in range(7):                            # guirnalda tricolor de tela
        x = -1.35 + i * .45
        mb.lathe([(0, -.30), (.10, -.27), (.19, -.14), (.22, 0), (.0, .0)], M.cloth(("esmeralda", "blanco", "rojo")[i % 3], sheen=.6), None, 20, (x, -1.42, 4.36),
                 deform=lambda p: V((p.x, p.y * .28, p.z)))
    mb.prism(arch(2.2, 1.5), .5, M.stucco("durazno"), None, Matrix.Translation((0, .3, h)), .03)   # espadaña con campana
    mb.prism(arch(1.0, 1.0), .2, M.plain("#33241c", .9), None, Matrix.Translation((0, .24, h + .1)), .01)
    mb.lathe([(0, .62), (.1, .6), (.17, .45), (.2, .2), (.29, .04), (.27, 0), (0, .1)], M.plain("oro", .3, 1.), None, 24, (0, .12, h + .25))


def church(mb):
    c, s = M.stucco("crema"), M.stone("piedra")
    mb.rbox((0, 4, 4.5), (7, 9, 9), .1, c, None, 3)
    mb.prism(arch(5.0, 3.2), .6, c, None, Matrix.Translation((0, -.5, 8.6)), .03)
    door(mb, 0, 1.9, 3.6, "madera", "piedra", -.5)
    mb.ball((0, -.5, 7), (.85, .12, .85), M.plain("#2b4a66", .15, coat=1.), None, 5)
    mb.lathe([(2.6, 0), (2.5, .9), (2.0, 1.9), (1.1, 2.6), (.3, 2.85), (.3, 3.3), (0, 3.5)], M.stone("turquesa"), None, 32, (0, 4.5, 9))
    for x in (-3.4, 3.4):
        mb.rbox((x, .6, 6), (2.3, 2.3, 12), .1, c, None, 3)
        for z in (8.8, 11.9):
            mb.rbox((x, .6, z), (2.6, 2.6, .26), .08, s, None, 2)
        mb.prism(arch(1.1, 2.2), .2, M.plain("#33241c", .9), None, Matrix.Translation((x, -.62, 9.3)), .01)
        mb.lathe([(1.15, 0), (1.05, .6), (.7, 1.15), (.15, 1.45), (.12, 1.9), (0, 2.0)], M.stone("turquesa"), None, 24, (x, .6, 12))


def fountain(mb, c):
    s, t = M.stone("piedra"), M.plain("turquesa", .15, coat=1.)
    mb.lathe([(1.5, 0), (1.55, .1), (1.45, .2), (1.45, .5), (1.58, .58), (1.55, .70), (1.30, .70), (1.28, .2), (0, .2)], s, None, 8, c)
    for i in range(24):
        a = 2 * math.pi * (i + .5) / 24
        mb.rbox((c[0] + 1.47 * math.cos(a), c[1] + 1.47 * math.sin(a), .36), (.05, .2, .2), .02, t if i % 2 else M.plain("mostaza", .2, coat=1.), None, 2, rot=(0, 0, a))
    mb.lathe([(0, .55), (1.29, .55)], M.glass("M_agua", "#bfe8ea", 1.33, .05), None, 48, c)
    mb.lathe([(.3, .2), (.18, .5), (.14, 1.1), (.22, 1.2), (.7, 1.42), (.74, 1.5), (.66, 1.5), (.1, 1.36), (.1, 1.8), (.3, 1.95), (.3, 2.0), (0, 2.1)], s, None, 24, c)
    for i in range(8):
        a = 2 * math.pi * i / 8
        d = V((math.cos(a), math.sin(a), 0))
        mb.tube([V(c) + d * r + V((0, 0, z)) for r, z in ((.68, 1.5), (.82, 1.46), (.93, 1.2), (1.0, .56))], [.02, .026, .024, .03], M.glass("M_agua", "#bfe8ea", 1.33, .05), None, 8)


def agave(mb, c, k=1.):
    mb.lathe([(0, 0), (.24 * k, 0), (.33 * k, .38 * k), (.36 * k, .42 * k), (.30 * k, .42 * k), (0, .36 * k)], M.stone("terracota"), None, 24, c)
    for i in range(20):
        a, e = i * 2.4, .35 + 1.0 * i / 20
        d = V((math.cos(a) * math.cos(e), math.sin(a) * math.cos(e), math.sin(e)))
        b = V(c) + V((0, 0, .40 * k))
        L = .62 * k
        mb.tube([b, b + d * L * .5 + V((0, 0, .03)), b + d * L + V((0, 0, .1 * k))], [.06 * k, .075 * k, .008], M.cloth("agave", 30, .1, .6), None, 8, .5)


def nopal(mb, c, k=1.):
    m = M.cloth("hoja", 60, .1, .6)
    def pad(p, a, tilt, r, lv):
        q = V(p) + V((math.sin(a) * r, 0, math.cos(a) * r))
        mb.ball(q, (r * .72, r * .2, r), m, None, 4, (0, a, 0))
        for j in range(3):
            if lv == 0 or j == 0:
                mb.ball(q + V((math.sin(a + (j - 1) * .5), 0, math.cos(a + (j - 1) * .5))) * r * 1.02, r * .16, M.cloth("rojo", 40), None, 2)
        if lv:
            for da in (-.6, .55):
                pad(q + V((math.sin(a + da * .7), 0, math.cos(a + da * .7))) * r * .85, a + da, 0, r * .78, lv - 1)
    pad(c, 0, 0, .34 * k, 2)


def tree(mb, c, h=3.4, color="hoja", fruit="ambar"):
    mb.tube([c, V(c) + V((.05, 0, h * .3)), V(c) + V((-.04, .03, h * .6))], [.17, .12, .10], M.stone("madera"), None, 10)
    for i in range(70):
        d = V((mb.rng.gauss(0, 1), mb.rng.gauss(0, 1), mb.rng.gauss(0, .8))).normalized()
        mb.ball(V(c) + V((0, 0, h * .78)) + d * h * .30 * mb.rng.uniform(.7, 1.05), mb.rng.uniform(.17, .30), M.cloth(color if i % 5 else "agave", 24), None, 2)
    for i in range(26 if fruit else 0):
        d = V((mb.rng.gauss(0, 1), mb.rng.gauss(0, 1), mb.rng.gauss(0, .8))).normalized()
        mb.ball(V(c) + V((0, 0, h * .78)) + d * h * .37, .085, M.plain(fruit, .45), None, 3)


def bugambilia(mb, c, w, h, k=1.):
    for i in range(int(90 * w * h / 4 / k ** 2)):
        u = mb.rng.random()
        x, z = mb.rng.uniform(-w / 2, w / 2) * (1 - .55 * u), -u * h
        mb.ball(V(c) + V((x, mb.rng.uniform(-.22, .05), z)), mb.rng.uniform(.07, .14) * k, M.cloth("hoja" if i % 4 == 0 else ("rosa", "#c42f6a", "#ec6f9d")[i % 3], 30), None, 2)


def ground(col):
    """Empedrado radial real (geometría biselada), no textura: atrapa el sol rasante."""
    mb = MB(9)
    st, mo = M.stone("piedra"), M.stucco("piedra_osc")
    mb.rbox((0, 4, -.122), (60, 60, .2), .01, mo, None, 1)
    cx, cy, r = 0, 0, .55
    mb.lathe([(0, .02), (.48, .02), (.53, -.05)], st, None, 32)
    while r < 17:
        dr = .40 + .026 * r
        n = max(8, int(2 * math.pi * (r + dr / 2) / (.50 + .030 * r)))
        for i in range(n):
            a0 = 2 * math.pi * (i + (.5 if int(r * 7) % 2 else 0)) / n
            w = 2 * math.pi * (r + dr / 2) / n
            z, da = mb.rng.uniform(-.014, .012), .028 / r
            def bend(p, r=r, dr=dr, w=w, a0=a0):
                rr = r + dr / 2 + p.x
                a = a0 + p.y / (r + dr / 2)
                return V((rr * math.cos(a), rr * math.sin(a), p.z))
            mb.rbox((0, 0, z - .05), (dr - .035, w - .035, .14), .028, st, None, 2, 2, (mb.rng.uniform(-.004, .004), 0, 0), bend)
        r += dr
    return mb.build("GEO_empedrado", col)


def picado(col):
    """Papel picado con calado real + viento por Geometry Nodes."""
    mb, pat = MB(4), ["1111111", "1011101", "1101011", "1010101", "1101011", "1011101", "1111111", "0110110", "0010100"]
    cols = [M.cloth(c, 20, .3, .8, .02) for c in ("rosa", "turquesa", "mostaza", "esmeralda", "terracota", "lila")]
    strings = [((-9, 1, 6.6), (9, 3, 6.8)), ((-9, 5, 6.9), (9, 5, 6.6)), ((-9, 9, 6.8), (9, 0, 6.6)), ((9, 9, 7.2), (-9, -1.5, 6.5))]
    for a, b in strings:
        a, b = V(a), V(b)
        P = [a.lerp(b, i / 24) - V((0, 0, 1.0 * math.sin(math.pi * i / 24))) for i in range(25)]
        mb.tube(P, .012, M.plain("crema", .8), None, 5)
        d = (b - a).normalized(); d.z = 0
        for i in range(1, 24):
            s, m = .075, cols[i % 6]
            vs, fs = [], []
            for r in range(10):
                for c in range(8):
                    vs.append(P[i] + d * ((c - 3.5) * s) - V((0, 0, r * s)))
            for r, row in enumerate(pat):
                for c, ch in enumerate(row):
                    if ch == "1":
                        fs.append((r * 8 + c, r * 8 + c + 1, r * 8 + c + 9, r * 8 + c + 8))
            mb.add(vs, fs, m)
    o = mb.build("GEO_papel_picado", col, recalc=False)
    from cd_fx import wind
    wind(o)


def clouds(col):
    mb = MB(21)
    m = M.plain("#ffffff", 1., emit=.35)
    for x, y, z, k in ((-22, 60, 25, 3.2), (16, 66, 31, 3.8), (-4, 72, 38, 3.4), (34, 60, 20, 2.8), (-40, 62, 34, 3.5), (6, 64, 20, 2.0)):
        for i in range(13):
            t = (i - 6) / 6
            mb.ball((x + t * 3.1 * k, y + mb.rng.uniform(-1, 1), z + mb.rng.uniform(0, .5) * k), (k * (1.25 - abs(t) * .7),) * 2 + (k * (.95 - abs(t) * .6),), m, None, 4)
    mb.build("GEO_nubes", col)
    hb = MB(22)
    for x, y, w, h, c in ((-26, 52, 22, 12, "#8f9f6a"), (8, 58, 30, 15, "#7f9a78"), (34, 50, 20, 10, "#96a468")):
        hb.ball((x, y, -1), (w, 9, h), M.stucco(c), None, 8)
    hb.build("GEO_cerros", col)


def hero_set(col):
    """Set del plano final: muro limpio = espacio negativo para foto y logo reales."""
    mb = MB(77)
    mb.rbox((0, 3.1, 2.5), (9, .5, 6), .05, M.stucco("#eeb58a"), None, 2)
    mb.rbox((0, 2.84, .22), (9, .1, .46), .04, M.stucco("#b9573a"), None, 2)
    bugambilia(mb, (-1.55, 2.62, 3.9), 2.2, 2.3, .5)
    bugambilia(mb, (1.9, 2.66, 3.9), 1.2, 1.1, .5)
    agave(mb, (1.55, 1.35, 0), 1.25)
    agave(mb, (-1.75, 1.6, 0), 1.0)
    # follaje fuera de cuadro: proyecta sombra de hojas sobre el muro
    for i in range(9):
        a = -.6 + i * .17
        b = V((-4.3, -1.2, 3.2))
        d = V((.55, .55 * math.cos(a * 2), math.sin(a * 2.2)))
        mb.tube([b, b + d * .8, b + d * 1.6 + V((0, 0, -.25))], [.05, .11, .01], M.cloth("hoja", 30), None, 8, .25)
    mb.build("GEO_set_heroe", col)


def build_library():
    hero_set(coll("ENV_HEROE"))
    ground(coll("ENV_PISO"))
    env = coll("ENV_PUEBLO")
    th = MB(1); th.M = Matrix.Identity(4); town_hall(th)
    o = th.build("GEO_ayuntamiento", env); o.location = (0, 13.4, 0)
    cb = MB(2); church(cb)
    o = cb.build("GEO_parroquia", env); o.location, o.rotation_euler = (-10.5, 23, 0), (0, 0, .12)
    L = [("casa_rosa", (-7.6, 12.2), .55, 5.2, 5.2, "#e9a0a8", "#a8475a", "turquesa"), ("casa_ocre", (-9.6, 7.0), 1.35, 5.4, 4.2, "ocre", "#8f4a2a", "azul"),
         ("casa_turq", (-9.9, 1.4), 1.57, 5.6, 5.4, "#7cc0b8", "#2f6f70", "terracota"), ("casa_lila", (-9.9, -4.6), 1.57, 5.8, 4.2, "#bda6d2", "#6c5590", "esmeralda"),
         ("casa_azul", (7.6, 12.2), -.55, 5.2, 4.3, "#8fb4d6", "#3a5c88", "mostaza"), ("casa_crema", (9.6, 7.0), -1.35, 5.4, 5.5, "#f0d9a8", "#b4573a", "esmeralda"),
         ("casa_terra", (9.9, 1.4), -1.57, 5.6, 4.2, "#dd8560", "#7d3424", "turquesa"), ("casa_menta", (9.9, -4.6), -1.57, 5.8, 5.3, "#b5d3a8", "#4f7a4c", "rosa")]
    for i, (n, p, rot, w, h, c, t, dc) in enumerate(L):
        hb = MB(30 + i); house(hb, w, h, c, t, dc, i)
        if i in (0, 2, 5, 7):
            bugambilia(hb, (w * .36 * (1 if i % 2 else -1), -.15, h + .05), 1.9, 2.3)
        o = hb.build("GEO_" + n, env); o.location, o.rotation_euler = (*p, 0), (0, 0, rot)
    pr = MB(50)
    fountain(pr, (4.3, 6.6, 0))
    tree(pr, (-5.0, 7.6, 0)); tree(pr, (7.0, 3.6, 0), 3.0); tree(pr, (-7.2, -2.0, 0), 3.1)
    for c, k in (((-1.6, 12.5, 0), 1.), ((1.6, 12.5, 0), 1.), ((-7.6, 4.4, 0), 1.2), ((7.9, .4, 0), 1.1), ((4.6, 11.6, 0), 1.2)):
        agave(pr, c, k)
    nopal(pr, (-4.5, 11.4, 0), 1.2); nopal(pr, (8.2, 9.2, 0), 1.1)
    pr.build("GEO_plaza_props", env)
    picado(env); clouds(env)
