"""Personajes: malla única + rig FK limpio. TODOS los huesos tienen ejes = ejes del personaje
(X=lado, -Y=frente, Z=arriba), así girar 'X +20' siempre significa lo mismo en cualquier hueso."""
import bpy, math, random
from mathutils import Vector as V, Matrix
from cd_util import MB, coll, smooth
import cd_materials as M

BONES = {  # nombre: (cabeza, padre)
    "root": ((0, 0, 0), None), "squash": ((0, 0, 0), "root"), "hips": ((0, 0, .62), "squash"),
    "chest": ((0, 0, .80), "hips"), "head": ((0, .02, 1.17), "chest"),
    "stache": ((0, -.25, 1.375), "head"),
}
for s, x in (("L", 1), ("R", -1)):
    BONES.update({
        f"arm.{s}": ((x * .275, 0, 1.06), "chest"), f"fore.{s}": ((x * .30, 0, .82), f"arm.{s}"),
        f"hand.{s}": ((x * .315, -.005, .59), f"fore.{s}"),
        f"thigh.{s}": ((x * .115, 0, .60), "hips"), f"shin.{s}": ((x * .12, 0, .34), f"thigh.{s}"),
        f"foot.{s}": ((x * .125, 0, .09), f"shin.{s}"),
        f"eye.{s}": ((x * .122, -.185, 1.50), "head"), f"pupil.{s}": ((x * .122, -.185, 1.50), f"eye.{s}"),
        f"lid.{s}": ((x * .122, -.185, 1.50), f"eye.{s}"), f"brow.{s}": ((x * .125, -.25, 1.64), "head"),
    })
MOUTHS = ("neutral", "smile", "smirk", "grin", "shout", "ooh", "worry")
MZ = 1.315
for m in MOUTHS:
    BONES["m_" + m] = ((0, -.245, MZ), "head")

HEROES = {
    "protagonista": dict(skin="#d99f74", top="negro", pants="carbon", shoes="negro", hair="slick", hair_c="#0c0c10",
                         outfit="bomber", chest=1.07, belly=.84, brow_w=.021, eye_lid="#c98d63", eye_r=.090, lid=34),
    "alcalde": dict(skin="#e3a882", top="esmeralda", pants="esmeralda", shoes="#3a2115", hair="side", hair_c="#5d5650",
                    outfit="suit", belly=1.34, chest=1.02, stache="#3b2a22", brow_w=.030, eye_r=.104),
    "vecino": dict(skin="#cf9163", top="mostaza", pants="#4b4038", shoes="#2e211a", hair="messy", hair_c="#3b241a",
                   outfit="shirt", belly=1.14, chest=.97, brow_w=.026, stubble=True),
}
VILLAGERS = {
    "v_lupita": dict(skin="#c98a5e", top="rosa", pants="#7a3f6c", shoes="#3a2115", hair="braids", hair_c="#1c1210", outfit="knit", skirt="#8a3f78", chest=.9),
    "v_donjose": dict(skin="#b97a50", top="crema", pants="#6f6250", shoes="#4a2f1e", hair="sombrero", hair_c="#c9c2b8", outfit="shirt", stache="#c9c2b8", belly=1.1),
    "v_abuela": dict(skin="#dfa883", top="lila", pants="#6c5a80", shoes="#40303a", hair="bun", hair_c="#ece7e0", outfit="knit", skirt="#6c5a80", glasses=True, belly=1.12),
    "v_beto": dict(skin="#d39a6c", top="turquesa", pants="#4a5570", shoes="blanco", hair="curly", hair_c="#22150f", outfit="knit"),
    "v_carmen": dict(skin="#e6b18c", top="terracota", pants="#3f6a66", shoes="#3a2115", hair="bun", hair_c="#6b3318", outfit="shirt", skirt="#3f6a66", chest=.92),
    "v_memo": dict(skin="#a96d45", top="azul", pants="#8d7a5c", shoes="#3a2115", hair="messy", hair_c="#17100d", outfit="knit", belly=1.2),
}


def _w_torso(p):
    k = smooth(.66, .92, p.z)
    return {"hips": 1 - k, "chest": k}


def _w_arm(s):
    def f(p):
        a, b = smooth(.76, .88, p.z), 1 - smooth(.56, .63, p.z)
        return {f"arm.{s}": a, f"fore.{s}": (1 - a) * (1 - b), f"hand.{s}": (1 - a) * b}
    return f


def _w_leg(s):
    def f(p):
        a = smooth(.28, .40, p.z)
        return {f"thigh.{s}": a, f"shin.{s}": 1 - a}
    return f


def build_character(name, d, parent):
    col = coll(name, parent)
    mb = MB(seed=sum(map(ord, name)))
    sk = M.skin(d["skin"])
    top = {"bomber": lambda c: M.cloth(c, rough=.55, sheen=.12), "suit": lambda c: M.cloth(c, sheen=.35),
           "shirt": lambda c: M.cloth(c, wrinkle=.4), "knit": M.knit}[d["outfit"]](d["top"])
    pants, hairm = M.cloth(d["pants"]), M.hair(d["hair_c"])
    shoe = M.plain(d["shoes"], .35, coat=.3)
    belly, chest = d.get("belly", 1), d.get("chest", 1)

    # --- torso con silueta (panza / hombros) ---
    def body(p):
        t = p.z / .54 + .5
        b = belly * math.exp(-((t - .34) / .30) ** 2) + chest * (1 - math.exp(-((t - .34) / .30) ** 2))
        sh = 1 - .16 * smooth(.72, 1, t)
        y = p.y * (1 + (b - 1) * (1.5 if p.y < 0 else .5))
        return V((p.x * b * sh, y * sh, p.z))
    torso = mb.rbox((0, 0, .875), (.50, .33, .54), .15, top, _w_torso, 5, 5, deform=body)
    mb.rbox((0, 0, .64), (.42 * max(.90, belly * .93), .31 * max(.9, belly * .95), .17), .08, pants, "hips", 4, 2)
    mb.tube([(0, .01, 1.08), (0, .015, 1.22)], .085, sk, lambda p: {"chest": .5, "head": .5}, 14)

    def strip(x0, x1, z0, z1, mat, off=.01, nv=8):  # parche vertical; x como función de t
        mb.decal(torso, lambda u, v: (x0(v) + (x1(v) - x0(v)) * u, z0 + (z1 - z0) * v), mat, _w_torso, off, 8, nv)

    def button(x, z, mat, r=.014):
        h = torso.ray_cast(V((x, -5, z)), V((0, 1, 0)))[0]
        if h:
            mb.ball((x, h.y - .012, z), (r, r * .5, r), mat, _w_torso, 3)
    dark = {"suit": "esmeralda_osc", "bomber": "carbon", "shirt": "#d9961a" if d["top"] == "mostaza" else "crema"}
    if d["outfit"] == "suit":
        strip(lambda t: -.015 - .085 * t, lambda t: .015 + .085 * t, .86, 1.10, M.cloth("blanco"), .008)
        lap = M.cloth("esmeralda_osc", sheen=.6)
        for s in (1, -1):
            strip(lambda t: s * (.012 + .065 * t), lambda t: s * (.045 + .13 * math.sin(t * 2.3) ** .8), .84, 1.11, lap, .02)
            mb.rbox((s * .165, -.215 * belly * .86, .78), (.10, .03, .022), .01, lap, _w_torso, 3)
        for z in (.80, .73):
            button(0, z, M.plain("oro", .25, 1.))
        red = M.cloth("rojo", sheen=.6)
        for s in (1, -1):   # moño
            mb.ball((s * .05, -.175, 1.105), (.05, .026, .036), red, "chest", 3, (0, s * .25, 0))
        mb.ball((0, -.19, 1.105), .02, red, "chest", 3)
        # banda ceremonial
        strip(lambda t: -.20 + .29 * t, lambda t: -.135 + .29 * t, .70, 1.06, M.cloth("oro", sheen=.8), .026, 12)
    elif d["outfit"] == "bomber":
        zip_ = M.plain("#9a9aa2", .25, 1.)
        strip(lambda t: -.006, lambda t: .006, .66, 1.08, zip_, .012, 12)
        for s in (1, -1):
            strip(lambda t: s * (.10 + .01 * t), lambda t: s * (.112 + .01 * t), .74, .83, zip_, .01, 4)
        mb.tube([(.11 * math.cos(a), .012 + .105 * math.sin(a), 1.115) for a in [math.pi * 2 * i / 20 for i in range(21)]],
                .03, M.knit("carbon", 50), "chest", 10, cap=False)
        mb.rbox((0, 0, .655), (.405, .30, .07), .033, M.knit("carbon", 50), "hips", 4, 2)
    else:
        if d["outfit"] == "shirt":
            strip(lambda t: -.02, lambda t: .02, .66, 1.09, M.cloth(dark["shirt"]), .01, 12)
            for z in (.72, .81, .90, .99):
                button(0, z, M.plain("blanco", .3))
            for s in (1, -1):
                mb.rbox((s * .062, -.118, 1.115), (.11, .03, .055), .014, top, "chest", 3, rot=(.35, s * .45, s * .5))
            strip(lambda t: .09, lambda t: .17, .92, 1.0, M.cloth(dark["shirt"]), .012, 4)
        else:
            mb.tube([(.105 * math.cos(a), .012 + .10 * math.sin(a), 1.11) for a in [math.pi * 2 * i / 20 for i in range(21)]],
                    .026, top, "chest", 10, cap=False)
    if d.get("skirt"):
        mb.lathe([(.01, .78), (.20 * belly, .76), (.25, .62), (.31, .40), (.345, .24), (.335, .225), (.30, .25), (.01, .5)],
                 M.cloth(d["skirt"]), "hips", 36, deform=lambda p: V((p.x, p.y * .85, p.z)) * 1 + V((0, 0, .012 * math.sin(10 * math.atan2(p.y, p.x)) * (p.z < .5))))

    # --- brazos, manos, piernas ---
    for s, x in (("L", 1), ("R", -1)):
        pts = [(x * (.255 + .006 * i), 0, 1.055 - .053 * i) for i in range(9)]
        mb.tube(pts, [.088, .09, .086, .08, .077, .076, .075, .077, .08], top, _w_arm(s), 16)
        cuff = {"suit": M.cloth("blanco"), "bomber": M.knit("carbon", 50)}.get(d["outfit"], top)
        mb.tube([(x * .306, 0, .645), (x * .309, 0, .605)], .078 if d["outfit"] != "suit" else .066, cuff, f"fore.{s}", 16)
        hnd = f"hand.{s}"
        mb.ball((x * .317, -.005, .545), (.05, .066, .07), sk, hnd, 4)
        for i in range(3):   # tres dedos rechonchos + pulgar
            y = -.043 + i * .04
            mb.tube([(x * .322, y, .51), (x * .318, y * 1.05, .47), (x * .300, y * 1.02, .447)], [.025, .024, .021], sk, hnd, 10)
        mb.tube([(x * .305, -.05, .56), (x * .292, -.085, .535), (x * .285, -.093, .505)], [.025, .024, .02], sk, hnd, 10)
        mb.tube([(x * (.11 + .002 * i), 0, .62 - .06 * i) for i in range(9)],
                [.108, .107, .103, .098, .094, .092, .092, .094, .096], pants, _w_leg(s), 16)
        mb.rbox((x * .125, -.05, .055), (.155, .29, .11), .055, shoe, f"foot.{s}", 4, 2,
                deform=lambda p: V((p.x * (1 + .12 * smooth(.02, -.12, p.y)), p.y, p.z * (1 - .15 * smooth(0, -.14, p.y)))))
        mb.rbox((x * .125, -.05, .014), (.165, .30, .03), .012, M.plain("blanco" if d["shoes"] == "negro" else "#22160f", .6), f"foot.{s}", 3, 2)

    # --- cabeza ---
    def skull(p):
        t = p.z / .58
        return V((p.x * (1 - .10 * smooth(.1, .5, t) + .035 * math.exp(-((t + .22) / .16) ** 2)), p.y, p.z))
    head = mb.rbox((0, 0, 1.455), (.56, .50, .58), .245, sk, "head", 8, 2, deform=skull)
    er = d.get("eye_r", .100)
    lidm = M.skin(d.get("eye_lid", d["skin"]))
    for s, x in (("L", 1), ("R", -1)):
        mb.ball((x * .285, .01, 1.44), (.035, .06, .075), sk, "head", 4, (0, 0, x * -.3))
        mb.ball((x * .302, -.012, 1.44), (.018, .034, .045), M.skin("#b87352"), "head", 3, (0, 0, x * -.3))
        c = (x * .122, -.185, 1.50)
        mb.ball(c, er, M.plain("blanco", .12, coat=.6), f"eye.{s}", 6)
        mb.cap(c, er * 1.012, (0, -1, 0), .56, M.plain("#4a2a17", .15, coat=1.), f"pupil.{s}")
        mb.cap(c, er * 1.022, (0, -1, 0), .36, M.plain("#08060a", .08, coat=1.), f"pupil.{s}")
        mb.cap(c, er * 1.034, (.22, -1, .26), .13, M.plain("#ffffff", .1, emit=2.), f"pupil.{s}", 14, 3)
        la = .95 - math.radians(d.get("lid", 14))
        mb.cap(c, er * 1.07, (0, math.sin(la), math.cos(la)), math.pi / 2, lidm, f"lid.{s}", 28, 9)
        bw = d.get("brow_w", .02)
        mb.tube([(x * (.055 + .035 * i), head.ray_cast(V((x * (.055 + .035 * i), -5, 1.64)), V((0, 1, 0)))[0].y - .012,
                  1.632 + .018 * math.sin(i / 4 * math.pi) - .004 * i) for i in range(5)],
                [bw * .8, bw, bw, bw * .85, bw * .5], hairm if d["hair_c"] not in ("#ece7e0",) else M.hair("#cfc8bf"), f"brow.{s}", 10)
    nz = 1.425
    mb.ball((0, -.262, nz), (.048, .05, .04), sk, "head", 4)
    if name == "alcalde":
        mb.ball((0, -.275, nz), (.062, .062, .052), M.skin("#dc9672"), "head", 4)
    for x in (1, -1):   # rubor
        mb.decal(head, lambda u, v, x=x: (x * .175 + .042 * (2 * u - 1) * math.sqrt(max(0, 1 - (2 * v - 1) ** 2)), 1.385 + .03 * (2 * v - 1)),
                 M.skin(_mix(d["skin"], "#d9604a", .28)), "head", .0035, 12, 8)
    if d.get("glasses"):
        for x in (1, -1):
            mb.tube([(x * .122 + .1 * math.cos(a), -.295 + .03 * abs(math.cos(a)), 1.495 + .1 * math.sin(a)) for a in [i * math.pi / 12 for i in range(25)]],
                    .011, M.plain("oro", .25, 1.), "head", 8, cap=False)
            mb.tube([(x * .222, -.27, 1.5), (x * .29, -.02, 1.5)], .009, M.plain("oro", .25, 1.), "head", 8)
        mb.tube([(-.024, -.3, 1.5), (.024, -.3, 1.5)], .01, M.plain("oro", .25, 1.), "head", 8)
    _mouths(mb, head, 0 if not d.get("stache") else -.048)
    if d.get("stache"):
        _stache(mb, d["stache"], 1.28 if name == "alcalde" else .8)
    if d.get("stubble"):
        mb.decal(head, lambda u, v: (.15 * (2 * u - 1) * (1 - .25 * (1 - v)), 1.225 + .05 * v), M.skin(_mix(d["skin"], "#3b241a", .22)), "head", .003, 16, 5)
    _hair(mb, head, d, hairm)

    # --- rig ---
    ad = bpy.data.armatures.new("RIG_" + name)
    rig = bpy.data.objects.new("RIG_" + name, ad)
    col.objects.link(rig)
    bpy.context.view_layer.objects.active = rig
    bpy.ops.object.mode_set(mode="EDIT")
    for b, (h, p) in BONES.items():
        e = ad.edit_bones.new(b)
        h = V(h)
        if b == "stache" or b.startswith("m_"):
            h.y = -.245
        e.head, e.tail, e.roll = h, h + V((0, .1, 0)), 0
        if p:
            e.parent = ad.edit_bones[p]
    bpy.ops.object.mode_set(mode="OBJECT")
    ad.display_type = "STICK"
    rig.show_in_front = True
    for pb in rig.pose.bones:
        pb.rotation_mode = "XYZ"
        if pb.name.startswith("m_"):
            pb.scale = (1, 1, 1) if pb.name == "m_neutral" else (.001,) * 3
    me = mb.build("GEO_" + name, col)
    me.parent = rig
    md = me.modifiers.new("Rig", "ARMATURE")
    md.object, md.use_deform_preserve_volume = rig, True
    # ganchos: aquí se cuelgan frascos, FX o accesorios
    for hk, bone, loc in (("mano.L", "hand.L", (.317, -.03, .47)), ("mano.R", "hand.R", (-.317, -.03, .47)),
                          ("pecho", "chest", (0, -.33, .95)), ("cabeza", "head", (0, 0, 1.85))):
        e = bpy.data.objects.new(f"HOOK_{hk}_{name}", None)
        e.empty_display_size = .06
        col.objects.link(e)
        e.parent, e.parent_type, e.parent_bone = rig, "BONE", bone
        e.location = V(loc) - ad.bones[bone].tail_local
    return rig, me


def _mix(a, b, t):
    A, B = ([int(c[i:i + 2], 16) for i in (1, 3, 5)] for c in (a, b))
    return "#%02x%02x%02x" % tuple(round(x + (y - x) * t) for x, y in zip(A, B))


def _mouths(mb, head, dz):
    """Bocas de reemplazo (como stop-motion): cada una vive en su hueso m_*, escala 0/1."""
    ink, dark = M.plain("#4a1c1a", .5), M.plain("#3a0d12", .6)
    teeth, tong = M.plain("blanco", .25, coat=.4), M.plain("#d8545a", .4, coat=.3)
    z = MZ + dz

    def line(n, half, fn, th=.009):
        mb.decal(head, lambda u, v: (half * (2 * u - 1), z + fn(2 * u - 1) + th * (2 * v - 1) * math.sqrt(max(0, 1 - (2 * u - 1) ** 4))),
                 ink, "m_" + n, .007, 20, 4)

    def open_(n, half, topf, botf, tt=.3, tg=.45, off=.006):
        e = lambda s: math.sqrt(max(0, 1 - abs(s) ** 2.6))
        T, B = (lambda s: z + topf(s)), (lambda s: z + topf(s) - (botf * e(s)))
        for a, b, mat, k, o in ((0, 1, dark, 1, off), (.02, tt, teeth, .9, off + .004), (1 - tg, .96, tong, .62, off + .003)):
            if b <= a:
                continue
            mb.decal(head, lambda u, v: (half * k * (2 * u - 1), T(k * (2 * u - 1)) + (B(k * (2 * u - 1)) - T(k * (2 * u - 1))) *
                                         (a + (b - a) * v if mat is not tong else 1 - (1 - a) * (1 - v) * e(2 * u - 1) * 1 - .04)), mat, "m_" + n, o, 22, 8)
    line("neutral", .055, lambda s: 0)
    line("smile", .095, lambda s: .032 * s * s - .012)
    line("smirk", .080, lambda s: .030 * smooth(-.3, 1, s) + .008 * s * s - .008, .010)
    line("worry", .080, lambda s: .010 * math.sin(s * 8) - .012 * s * s, .010)
    open_("grin", .125, lambda s: .030 * s * s + .012, .105, .32, .42)
    open_("shout", .100, lambda s: .030 - .010 * s * s, .150, .20, .38)
    open_("ooh", .042, lambda s: .034 * math.sqrt(max(0, 1 - s * s)) - .004, .070, 0, 0)


def _stache(mb, color, k):
    hm = M.hair(color, .42)
    for x in (1, -1):
        for j, (dz, dy, r) in enumerate(((0, 0, 1), (.022, .014, .72), (-.020, .012, .75))):
            P = [(.004, -.262, .0), (.05, -.292, -.010), (.11, -.288, -.030), (.175, -.262, -.030), (.235, -.235, .008),
                 (.262, -.225, .06), (.245, -.235, .102), (.212, -.25, .104)]
            R = [.030, .040, .040, .033, .024, .017, .012, .007]
            n = len(P) if j == 0 else 5
            mb.tube([(x * p[0] * k, p[1] + dy, 1.372 + p[2] * k + dz * k * (1 - i / 7)) for i, p in enumerate(P[:n])],
                    [q * r * k ** .7 for q in R[:n]], hm, "stache", 12)


def _hair(mb, head, d, hm):
    C, kind, rng = V((0, 0, 1.455)), d["hair"], mb.rng

    def hit(dirv, off):
        dirv = V(dirv).normalized()
        h = head.ray_cast(C + dirv * 3, -dirv)[0]
        return h + dirv * off

    def scalp(limit, off=.016, seg=56, rings=14):
        """Casco de pelo: limit(a)=ángulo polar máximo; a=0 frente, pi=nuca."""
        vs, fs = [hit((0, 0, 1), off)], []
        for i in range(1, rings + 1):
            for s in range(seg):
                a = 2 * math.pi * s / seg
                aa = a if a <= math.pi else 2 * math.pi - a
                t = limit(aa) * i / rings
                vs.append(hit((math.sin(a) * math.sin(t), -math.cos(a) * math.sin(t), math.cos(t)), off if i < rings else -.006))
        for s in range(seg):
            n = (s + 1) % seg
            fs.append((0, 1 + n, 1 + s))
            for i in range(rings - 1):
                b = 1 + i * seg
                fs.append((b + s, b + n, b + seg + n, b + seg + s))
        mb.add(vs, fs, hm, "head")
    line = lambda a: .78 + .62 * smooth(.55, 1.15, a) + .62 * smooth(1.5, 2.3, a)

    def strand(x, a0, a1, lift, r, n=9, sway=0.):
        P, R = [], []
        for i in range(n):
            t = i / (n - 1)
            a = a0 + (a1 - a0) * t
            P.append(hit((x * (1 + .15 * t) + sway * t, -math.cos(a), math.sin(a)), lift * math.sin(math.pi * min(1, .25 + t * .75)) + .012))
            R.append(r * (.55 + .6 * math.sin(math.pi * min(1, .2 + t * .8))) * (1 - .35 * t))
        mb.tube(P, R, hm, "head", 10)
    if kind == "slick":     # negro azabache peinado hacia atrás
        scalp(line, .014)
        for i in range(11):
            x = (i - 5) / 5
            strand(x * .62, math.radians(52 - 6 * x * x), math.radians(168), .050 * (1 - .55 * x * x), .062, 11, .03)
        for i in range(7):  # copete
            x = (i - 3) / 3
            strand(x * .42 + .05, math.radians(52), math.radians(110), .085 * (1 - .4 * x * x), .060, 9, .12)
    elif kind == "side":    # canas a los lados, raya elegante
        scalp(line, .012)
        for i in range(12):
            t = i / 11
            a = math.radians(48 + 92 * t)
            P = [hit((u, -math.cos(a) * .9, math.sin(a) * .9 + .2), .012 + .03 * math.sin(math.pi * (u + .8) / 1.7)) for u in [-.75 + 1.65 * k / 8 for k in range(9)]]
            mb.tube(P, [.02, .03, .034, .036, .036, .034, .03, .026, .016], hm, "head", 10)
        for x in (1, -1):
            for j in range(3):
                mb.ball(hit((x, .12 + .28 * j, .02 - .12 * j), .006), (.045, .06, .075), hm, "head", 3)
    elif kind in ("messy", "curly"):
        scalp(line, .014)
        for i in range(44 if kind == "curly" else 30):
            a, t = rng.uniform(0, 2 * math.pi), math.acos(rng.uniform(.18, 1))
            aa = a if a <= math.pi else 2 * math.pi - a
            t = min(t, line(aa) * .93)
            dv = V((math.sin(a) * math.sin(t), -math.cos(a) * math.sin(t), math.cos(t)))
            p = hit(dv, .01)
            if kind == "curly":
                mb.ball(p + dv * .012, rng.uniform(.045, .062), hm, "head", 2)
            else:
                tip = p + dv * rng.uniform(.055, .1) + V((rng.uniform(-.06, .06), rng.uniform(-.09, .0), .015))
                mb.tube([p - dv * .03, (p + tip) / 2 + dv * .012, tip], [.052, .038, .010], hm, "head", 16)
    elif kind in ("bun", "braids"):
        scalp(line, .022)
        for i in range(9):
            x = (i - 4) / 4
            strand(x * .6, math.radians(50), math.radians(165), .03, .045, 9, 0)
        if kind == "bun":
            mb.ball((0, .07, 1.80), (.13, .13, .11), hm, "head", 4)
            mb.tube([(.1 * math.cos(a), .07 + .1 * math.sin(a), 1.745) for a in [i * math.pi / 8 for i in range(17)]], .025, M.plain("rosa", .5), "head", 8, cap=False)
        else:
            for x in (1, -1):
                for j in range(7):
                    mb.ball((x * (.29 + .012 * j), .02 - .022 * j, 1.37 - .055 * j), (.048 - .003 * j, .042, .04), hm, "head", 3, (0, x * .5 * (-1) ** j, 0))
                mb.ball((x * .37, -.13, .985), (.035, .03, .03), M.plain("turquesa", .5), "head", 3)
    elif kind == "sombrero":
        scalp(line, .012)
        st = M.cloth("#dcb878", 120, .2)
        mb.lathe([(0, 1.93), (.10, 1.925), (.16, 1.87), (.20, 1.76), (.285, 1.64), (.34, 1.625), (.46, 1.64), (.53, 1.69), (.545, 1.70), (.53, 1.675), (.45, 1.615), (.30, 1.59), (.0, 1.6)], st, "head", 40)
        mb.lathe([(.235, 1.70), (.25, 1.69), (.272, 1.655), (.262, 1.645)], M.cloth("rojo"), "head", 40)


# ------------------------------------------------------------------------- PERRO
DOG = {"root": ((0, 0, 0), None), "body": ((0, 0, .34), "root"), "head": ((0, -.24, .50), "body"), "tail": ((0, .27, .44), "body"),
       "jaw": ((0, -.36, .47), "head"), "ear.L": ((.10, -.27, .66), "head"), "ear.R": ((-.10, -.27, .66), "head")}
for s, x in (("L", 1), ("R", -1)):
    DOG[f"fl.{s}"], DOG[f"bl.{s}"] = ((x * .09, -.17, .28), "body"), ((x * .09, .19, .28), "body")


def build_dog(parent):
    col, mb = coll("perro", parent), MB(5)
    fur, cream, blk = M.cloth("#c98742", 90, .5, .9), M.cloth("#f2dfc0", 90, .5, .9), M.plain("#120d0c", .25, coat=.6)
    mb.rbox((0, .02, .37), (.27, .56, .27), .13, fur, "body", 5, 2)
    mb.ball((0, -.12, .33), (.115, .15, .12), cream, "body", 4)
    mb.ball((0, -.29, .58), (.165, .155, .15), fur, "head", 5)
    mb.ball((0, -.41, .535), (.085, .10, .065), cream, "head", 4)
    mb.ball((0, -.505, .565), (.032, .026, .025), blk, "head", 3)
    mb.ball((0, -.40, .485), (.06, .085, .026), cream, "jaw", 3)
    mb.tube([(0, -.40, .505), (0, -.49, .490), (0, -.53, .46)], [.028, .03, .024], M.plain("#e06a72", .35, coat=.4), "jaw", 10, .35)
    for s, x in (("L", 1), ("R", -1)):
        mb.ball((x * .068, -.405, .625), .040, M.plain("blanco", .12, coat=.6), "head", 4)
        mb.cap((x * .068, -.405, .625), .0412, (0, -1, 0), .75, blk, "head")
        mb.cap((x * .068, -.405, .625), .0425, (.3, -1, .35), .2, M.plain("#ffffff", .1, emit=2.), "head", 12, 2)
        mb.tube([(x * .09, -.27, .69), (x * .165, -.28, .67), (x * .185, -.29, .56)], [.035, .05, .035], M.cloth("#8a5426", 90, .5, .9), f"ear.{s}", 10, .5)
        for p, y in (("fl", -.17), ("bl", .19)):
            mb.tube([(x * .09, y, .32), (x * .092, y, .16), (x * .092, y, .05)], [.062, .05, .048], fur, f"{p}.{s}", 12)
            mb.ball((x * .092, y - .02, .035), (.055, .07, .035), cream, f"{p}.{s}", 3)
    mb.tube([(0, .27, .44), (0, .36, .52), (0, .36, .63), (0, .30, .69)], [.036, .038, .034, .018], fur, "tail", 10)
    mb.tube([(.125 * math.cos(a), -.215 + .03 * math.sin(a), .475 + .11 * math.sin(a)) for a in [i * math.pi / 10 for i in range(21)]], .020, M.plain("rojo", .5), "head", 8, cap=False)
    ad = bpy.data.armatures.new("RIG_perro")
    rig = bpy.data.objects.new("RIG_perro", ad)
    col.objects.link(rig)
    bpy.context.view_layer.objects.active = rig
    bpy.ops.object.mode_set(mode="EDIT")
    for b, (h, p) in DOG.items():
        e = ad.edit_bones.new(b)
        e.head, e.tail, e.roll = h, V(h) + V((0, .1, 0)), 0
        if p:
            e.parent = ad.edit_bones[p]
    bpy.ops.object.mode_set(mode="OBJECT")
    for pb in rig.pose.bones:
        pb.rotation_mode = "XYZ"
    hk = bpy.data.objects.new("HOOK_collar_perro", None)
    hk.empty_display_size = .05
    col.objects.link(hk)
    hk.parent, hk.parent_type, hk.parent_bone = rig, "BONE", "head"
    hk.location = V((0, -.13, .56)) - ad.bones["head"].tail_local
    me = mb.build("GEO_perro", col)
    me.parent = rig
    me.modifiers.new("Rig", "ARMATURE").object = rig


# ------------------------------------------------------------------- CICLOS (NLA)
def _cycle(name, length, keys):
    """keys: {(hueso, canal, eje): [(fase 0..1, valor)]}; rot en grados. Primera y última pose idénticas = loop."""
    act = bpy.data.actions.new(name)
    act.use_fake_user = True
    rig = bpy.data.objects["RIG_protagonista" if name != "CYC_perro" else "RIG_perro"]
    rig.animation_data_create().action = act
    for (bone, ch, ax), ks in keys.items():
        pb = rig.pose.bones[bone]
        for ph, v in ks:
            vec = getattr(pb, ch)
            old = vec[ax]
            vec[ax] = math.radians(v) if ch == "rotation_euler" else v
            pb.keyframe_insert(ch, index=ax, frame=1 + ph * length)
            vec[ax] = old
    rig.animation_data.action = None
    return act


def build_cycles():
    R, L, S = "rotation_euler", "location", "scale"

    def sw(a, off=0, c=0, n=4):  # seno muestreado
        return [(i / (2 * n), c + a * math.sin(2 * math.pi * (i / (2 * n) + off))) for i in range(2 * n + 1)]
    def loco(name, length, leg, knee, arm, elbow, bob, lean, twist, roll, out):
        k = {("squash", L, 2): sw(bob, 0, 0, 4) if 0 else [(i / 8, bob * abs(math.cos(2 * math.pi * i / 8 * 1)) * -1 + bob) for i in range(9)],
             ("squash", S, 2): [(i / 8, 1 + .035 * (-1 if i % 4 == 0 else 1 if i % 4 == 2 else 0)) for i in range(9)],
             ("hips", R, 2): sw(twist, .25), ("chest", R, 2): sw(-twist * 1.8, .25), ("chest", R, 0): sw(1.5, 0, lean),
             ("hips", R, 1): sw(roll, 0), ("head", R, 2): sw(twist * .8, .25), ("head", R, 0): sw(2, .1, -lean * .7)}
        for s, o in (("L", .25), ("R", .75)):
            k[(f"thigh.{s}", R, 0)] = sw(leg, o, -leg * .15)
            k[(f"shin.{s}", R, 0)] = [(i / 8, 6 + knee * max(0, math.sin(2 * math.pi * (i / 8 + o + .25 - .5))) ** 1.3) for i in range(9)]
            k[(f"foot.{s}", R, 0)] = sw(leg * .45, o + .45)
            k[(f"arm.{s}", R, 0)] = sw(arm, o + .5)
            k[(f"arm.{s}", R, 1)] = [(0, (-1 if s == "L" else 1) * out), (1, (-1 if s == "L" else 1) * out)]
            k[(f"fore.{s}", R, 0)] = sw(elbow * .25, o + .45, -elbow)
        return _cycle(name, length, k)
    loco("CYC_caminar", 24, 27, 42, 20, 16, .035, 2, 5, 2.5, 7)
    loco("CYC_correr", 12, 46, 82, 52, 72, .10, 16, 9, 4, 14)
    k = {("squash", S, 2): sw(.010, 0, 1), ("chest", R, 0): sw(1.2, .1), ("head", R, 0): sw(1.2, .3), ("head", R, 1): sw(1.3, 0),
         ("hips", R, 1): sw(.9, .5), ("hips", L, 0): sw(.008, .5)}
    for s, x in (("L", -1), ("R", 1)):
        k[(f"arm.{s}", R, 1)] = sw(1.5, .2, x * 8)
        k[(f"fore.{s}", R, 0)] = sw(2, .3, -12)
    _cycle("CYC_respirar", 48, k)
    k = {("squash", L, 2): [(0, 0), (.25, .07), (.5, 0), (.75, .07), (1, 0)], ("squash", S, 2): [(0, .95), (.25, 1.04), (.5, .95), (.75, 1.04), (1, .95)],
         ("chest", R, 1): sw(5), ("head", R, 1): sw(7, .1), ("hips", R, 1): sw(-3)}
    for s, x in (("L", -1), ("R", 1)):
        k[(f"arm.{s}", R, 1)] = sw(8, 0, x * 24)
        k[(f"arm.{s}", R, 0)] = [(0, -20), (1, -20)]
        k[(f"fore.{s}", R, 0)] = sw(14, .2, -85)
    _cycle("CYC_feliz", 24, k)
    k = {("body", L, 2): [(0, 0), (.25, .018), (.5, 0), (.75, .018), (1, 0)], ("tail", R, 1): sw(18), ("ear.L", R, 0): sw(8), ("ear.R", R, 0): sw(8, .2), ("jaw", R, 0): sw(5, 0, 6)}
    for b, o in (("fl.L", 0), ("bl.R", 0), ("fl.R", .5), ("bl.L", .5)):
        k[(b, R, 0)] = sw(26, o)
    _cycle("CYC_perro", 16, k)


def build_library():
    root = coll("PERSONAJES")
    for n, d in {**HEROES, **VILLAGERS}.items():
        build_character(n, d, root)
    build_dog(root)
    build_cycles()
