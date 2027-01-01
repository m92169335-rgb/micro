"""Puesta en escena y actuación, escena por escena. Cuadros absolutos (1-1440)."""
import bpy, math, random
from mathutils import Vector as V
from cd_config import *
from cd_util import coll, empty
import cd_fx as fx
import cd_materials as M
from cd_characters import MOUTHS

R = math.radians


# ------------------------------------------------------------------ librerías enlazadas
def link_coll(path, name):
    for c in bpy.data.collections:
        if c.library and c.name == name and not c.override_library:
            return c
    with bpy.data.libraries.load(path, link=True, relative=True) as (a, b):
        b.collections = [name]
    return b.collections[0]


def link_actions():
    with bpy.data.libraries.load(LIB_CHARS, link=True, relative=True) as (a, b):
        b.actions = [n for n in a.actions if n.startswith("CYC_")]
    return {a.name: a for a in b.actions}


def instance(path, name, loc=(0, 0, 0), rz=0., s=1., parent=None, col=None, label=None):
    e = empty(label or "INST_" + name, loc, col or coll("SET"), .1)
    e.instance_type, e.instance_collection = "COLLECTION", link_coll(path, name)
    e.rotation_euler.z, e.scale, e.parent = R(rz), (s,) * 3, parent
    return e


class Actor:
    """Override de librería + dos capas: NLA (ciclo base en bucle) y acción PERF_ (actuación a mano, editable)."""
    cyc = {}

    def __init__(self, name, tag="", col="ELENCO", scale=1.):
        src = link_coll(LIB_CHARS, name)
        ov = src.override_hierarchy_create(bpy.context.scene, bpy.context.view_layer, do_fully_editable=True)
        dst = coll(col)
        for par in [bpy.context.scene.collection, *bpy.data.collections]:
            if ov.name in par.children and par != dst and not par.library:
                par.children.unlink(ov)
        if ov.name not in dst.children:
            dst.children.link(ov)
        self.col, self.name = ov, name + tag
        self.rig = next(o for o in ov.all_objects if o.type == "ARMATURE")
        self.geo = next(o for o in ov.all_objects if o.type == "MESH")
        self.hooks = {o.name.split("_")[1]: o for o in ov.all_objects if o.type == "EMPTY"}
        self.pb = self.rig.pose.bones
        # Gancho de escena: mueve este vacío y se mueve toda la actuación; cambia el objetivo y cambias de rig.
        self.hook = empty("HOOK_RIG_" + self.name, (0, 0, 0), coll("GANCHOS"), .4, "CIRCLE")
        c = self.rig.constraints.new("CHILD_OF")
        c.name, c.target = "Gancho de escena", self.hook
        c.inverse_matrix.identity()
        ad = self.rig.animation_data_create()
        ad.action = bpy.data.actions.new("PERF_" + self.name)
        self.rig.scale = (scale,) * 3
        self.modes = []
        self.m0 = None

    # -- capa 1: NLA
    def cycle(self, name, f0, f1, speed=1., phase=0., infl=1., blend=4):
        act = Actor.cyc["CYC_" + name]
        tr = self.rig.animation_data.nla_tracks.new()
        tr.name = f"BASE_{name}"
        L = act.frame_range[1] - act.frame_range[0]
        st = tr.strips.new(f"{name}_{f0}", int(f0), act)
        if hasattr(st, "action_slot") and st.action_slot is None and len(act.slots):
            st.action_slot = act.slots[0]
        st.scale = 1 / speed
        off = phase * L / speed
        st.repeat = max(1, (f1 - f0 + off) / (L / speed) + .05)
        st.frame_start_ui = f0 - off
        st.extrapolation, st.influence = "HOLD_FORWARD", infl
        return self

    # -- capa 2: actuación
    def _k(self, owner, ch, f, mode):
        owner.keyframe_insert(ch, frame=f)
        if mode:
            self.modes.append((owner.path_from_id(ch) if owner != self.rig else ch, f, mode))

    def at(self, f, x, y, rz=None, z=0., mode=None):
        self.rig.location = (x, y, z)
        self._k(self.rig, "location", f, mode)
        if rz is not None:
            self.rig.rotation_euler.z = R(rz)
            self._k(self.rig, "rotation_euler", f, mode)
        return self

    def rot(self, f, mode=None, **b):
        """rot(f, head=(x,y,z), arm_L=...) en grados."""
        for n, v in b.items():
            p = self.pb[n.replace("_", ".")]
            p.rotation_euler = [R(a) for a in v]
            self._k(p, "rotation_euler", f, mode)
        return self

    def arms(self, f, L=None, Rr=None, mode=None):
        """(frente, afuera, codo, codo_arriba, codo_adentro) en grados; mismo signo para ambos brazos."""
        for s, x, a in (("L", 1, L), ("R", -1, Rr)):
            if a:
                a = tuple(a) + (0,) * (5 - len(a))
                self.rot(f, mode, **{f"arm_{s}": (-a[0], -x * a[1], 0), f"fore_{s}": (-a[2], -x * a[3], -x * a[4])})
        return self

    def sq(self, f, k, mode=None):
        """Squash & stretch con volumen constante."""
        b = self.pb["squash"]
        b.scale = (1 / math.sqrt(k), 1 / math.sqrt(k), k)
        self._k(b, "scale", f, mode)
        return self

    def mouth(self, f, m, sx=1., sz=1.):
        for n in MOUTHS:
            if n == m or n == self.m0 or self.m0 is None:
                b = self.pb["m_" + n]
                b.scale = (sx, 1, sz) if n == m else (.001,) * 3
                self._k(b, "scale", f, "CONSTANT")
        self.m0 = m
        return self

    def face(self, f, brow=0, tilt=0, lid=0, look=(0, 0), eye=1., mode=None):
        """brow: altura cm; tilt: + enojado / - triste; lid: 0 reposo, 65 cerrado, - más abierto; look=(x,arriba)."""
        eye = 1 + (eye - 1) * .7
        for s, x in (("L", 1), ("R", -1)):
            b = self.pb["brow." + s]
            b.location, b.rotation_euler = (0, 0, brow / 100), (0, R(-x * tilt), 0)
            self._k(b, "location", f, mode); self._k(b, "rotation_euler", f, mode)
            self.pb["lid." + s].rotation_euler = (R(lid), 0, 0)
            self._k(self.pb["lid." + s], "rotation_euler", f, mode)
            self.pb["pupil." + s].rotation_euler = (R(-look[1]), 0, R(look[0]))
            self._k(self.pb["pupil." + s], "rotation_euler", f, mode)
            self.pb["eye." + s].scale = (eye,) * 3
            self._k(self.pb["eye." + s], "scale", f, mode)
        return self

    def blink(self, *fs, rest=0):
        for f in fs:
            for d, v in ((-2, rest), (0, 72), (1, 72), (4, rest)):
                for s in "LR":
                    b = self.pb["lid." + s]
                    b.rotation_euler = (R(v), 0, 0)
                    self._k(b, "rotation_euler", f + d, None)
        return self

    def talk(self, f0, f1, loud=1., end="neutral", seed=1):
        rg, f, seq = random.Random(seed), f0, ["shout", "ooh", "grin", "shout", "worry", "ooh"]
        i = 0
        while f < f1:
            self.mouth(f, seq[i % 6], rg.uniform(.85, 1.1) * loud ** .5, rg.uniform(.65, 1.1) * loud)
            f += rg.choice((2, 3, 3, 4)); i += 1
        return self.mouth(f1, end)

    def stache(self, f, rz=0, s=1., mode=None):
        b = self.pb["stache"]
        b.rotation_euler, b.scale = (0, R(rz), 0), (s, 1, s)
        self._k(b, "rotation_euler", f, mode); self._k(b, "scale", f, mode)
        return self

    def done(self):
        act = self.rig.animation_data.action
        want = {}
        for p, f, m in self.modes:
            want[(p, f)] = m
        for fc in act.fcurves:
            for k in fc.keyframe_points:
                k.handle_left_type = k.handle_right_type = "AUTO_CLAMPED"
                m = want.get((fc.data_path, round(k.co.x)))
                if m:
                    k.interpolation = m
                    k.easing = "EASE_OUT" if m in ("BACK", "ELASTIC", "EXPO", "BOUNCE") else "AUTO"
        if not len(act.fcurves):
            self.rig.animation_data.action = None
        return self


def face_dir(dx, dy):
    return math.degrees(math.atan2(dx, -dy))


def vial(name, hook=None, f0=None, spins=(), s=1.35, offset=(0, 0, 0), kind="DECANT", follow=False):
    """Frasco: COPY_LOCATION al gancho (siempre vertical) o hijo directo del gancho."""
    e = instance(LIB_PROPS, kind, offset, 0, s, None, coll("FRASCOS"), name)
    if hook and follow:
        e.parent = hook
    elif hook:
        c = e.constraints.new("COPY_LOCATION")
        c.target, c.use_offset = hook, True
    for f, a in spins:
        e.rotation_euler.z = R(a)
        e.keyframe_insert("rotation_euler", index=2, frame=f)
    return e


def background_crowd(f0, f1, spots, cyc="respirar", look_at=None, seed=3):
    """Vecinos de fondo con fases distintas."""
    names, out, rg = ["v_lupita", "v_donjose", "v_beto", "v_abuela", "v_memo", "v_carmen"], [], random.Random(seed)
    for i, (x, y) in enumerate(spots):
        a = Actor(names[(i + seed) % 6], f"_bg{i}", scale=rg.uniform(.92, 1.05))
        rz = face_dir(look_at[0] - x, look_at[1] - y) if look_at else rg.uniform(-30, 30)
        a.at(f0, x, y, rz)
        a.cycle(cyc, f0, f1, rg.uniform(.9, 1.15), rg.random())
        a.blink(f0 + 15 + i * 7)
        out.append(a)
    return out


# ------------------------------------------------------------------ ESCENAS
def s1(f0, f1):
    rg = random.Random(4)
    fxc = coll("FX")
    names = ["v_beto", "v_lupita", "v_memo", "v_carmen", "v_donjose", "v_abuela", "v_beto", "v_lupita", "v_memo", "v_carmen", "v_abuela", "v_donjose", "v_beto"]
    angs = [-17, 15, -48, 44, -100, 96, -150, 145, -7, 178, 9, -13, 2]
    for i, (n, a) in enumerate(zip(names, angs)):
        A = Actor(n, f"_r{i}", scale=rg.uniform(.94, 1.05))
        d = V((math.sin(R(a)), -math.cos(R(a)), 0))
        st = V((0, 1.2, 0)) + d * rg.uniform(.5, 1.0) + (V((0, 1.6, 0)) if i == 8 else V((0, [3.6, 5.2, 6.2][i - 10], 0)) if i > 9 else V((0, 0, 0)))
        v = .105 * rg.uniform(.9, 1.1)
        A.at(1, st.x, st.y, a, mode="LINEAR").at(60, *(st + d * v * 59)[:2], a, mode="CONSTANT")
        A.at(61, 30 + i, -30, a, mode="CONSTANT")
        A.cycle("correr", 1, 60, rg.uniform(.9, 1.1), rg.random())
        for f in range(1, 62, 6):     # brazos de pánico por encima del ciclo
            k = 1 if (f // 6 + i) % 2 else -1
            A.arms(f, (18, 138 + 16 * k, 10, 22 - 14 * k), (18, 138 - 16 * k, 10, 22 + 14 * k))
        A.mouth(1, "shout", 1.05, 1.0).face(1, 3, -14, -14, (rg.uniform(-25, 25), 0), 1.12)
        A.rot(1, head=(-8, 0, rg.choice((-35, 30)))).rot(30, head=(-4, 6, rg.choice((-20, 25)))).rot(60, head=(-8, 0, 0))
        A.done()
        fx.stink(f"FX_peste_{i}", fxc, A.rig, (0, .10, .85), seed=i, count=6)
    # 1B: Chuy se huele la axila
    C = Actor("vecino")
    C.at(1, 0, 40, 0, mode="CONSTANT").at(61, 0, 0, 0)
    C.cycle("respirar", 61, 120)
    C.arms(61, (0, 20, 15), (0, 10, 14)).arms(70, (5, 152, 20, 40), (10, 16, 30), "BACK").arms(92, (5, 156, 24, 44), (10, 18, 34))
    C.rot(61, head=(0, 0, 0)).rot(71, head=(20, 20, 48))
    for j, f in enumerate((74, 78, 82)):   # tres olfateadas
        C.rot(f, head=(27, 22, 50)).rot(f + 2, head=(18, 19, 50)).sq(f, .985).sq(f + 2, 1.015)
    C.rot(88, head=(18, 19, 50)).rot(93, head=(-12, -6, -4), mode="BACK").rot(120, head=(-5, 0, 0))
    C.face(61, 0, 0, 5, (0, 0)).face(70, 1, 0, 30, (35, -10)).face(87, 1, 0, 34, (35, -10)).face(93, 4.5, -16, -20, (0, 0), 1.30, "ELASTIC").face(120, 3.5, -20, -16, (0, 0), 1.22)
    C.mouth(61, "smile").mouth(73, "neutral").mouth(90, "ooh", 1.3, 1.3).mouth(97, "worry", 1.25, 1.3).mouth(106, "shout", 1.1, .9)
    C.sq(86, 1).sq(90, .86).sq(95, 1.12, "BACK").sq(101, 1)
    C.arms(97, (0, 150, 20, 30), (30, 40, 80)).arms(104, (40, 20, 125, 0, 18), (40, 20, 125, 0, 18), "BACK").arms(120, (44, 22, 128, 0, 20), (44, 22, 128, 0, 20))
    C.blink(66, 99).done()
    s = fx.stink("FX_peste_chuy", fxc, C.rig, (.30, -.05, .95), count=12, radius=.16, height=.95, width=.034)
    s.scale = (.1,) * 3; s.keyframe_insert("scale", frame=68)
    s.scale = (1,) * 3; s.keyframe_insert("scale", frame=86)
    for i, (n, x, y, d) in enumerate((("v_lupita", -1.0, .9, -75), ("v_donjose", .95, 1.1, 80), ("v_carmen", -.25, 2.2, -120), ("v_memo", 1.5, 2.6, 110))):
        A = Actor(n, f"_f{i}")
        t = 93 + i * 2
        rz0 = face_dir(-x, -y)
        A.at(1, 40 + i, 40, rz0, mode="CONSTANT").at(61, x, y, rz0 * .35).at(t, x, y, rz0 * .35).at(t + 5, x, y, d, mode="LINEAR")
        D = V((math.sin(R(d)), -math.cos(R(d)))) * .12 * (120 - t - 5)
        A.at(120, x + D.x, y + D.y, d, mode="LINEAR")
        A.cycle("respirar", 61, t + 4, phase=.2 * i).cycle("correr", t + 4, 121)
        A.mouth(61, "smile").mouth(t - 2, "shout").face(61).face(t - 6, 0, 0, 0, (-x * 20, 0)).face(t, 4, -15, -18, (0, 0), 1.2, "BACK")
        A.sq(t - 3, 1).sq(t, .88).sq(t + 4, 1.1).sq(t + 8, 1)
        for f in range(t + 3, 121, 6):
            k = 1 if (f // 6) % 2 else -1
            A.arms(f, (18, 138 + 16 * k, 10, 22), (18, 138 - 16 * k, 10, 22))
        A.done()


def s2(f0, f1):
    fxc = coll("FX")
    B = Actor("alcalde")
    B.at(121, 0, 12.42, 6, 3.6)
    B.cycle("respirar", 121, 200)
    OPEN, UP, PT, PND = (20, 105, 14, 38), (30, 150, 20, 10), (88, 12, 10), (62, 12, 100, 0, 8)
    B.arms(121, (30, 20, 110), (30, 20, 110)).arms(126, (34, 10, 118), (34, 10, 118)).arms(131, OPEN, OPEN, "BACK")
    B.arms(142, (24, 112, 20, 46), (24, 112, 20, 46)).arms(148, PND, PND, "BACK").arms(156, UP, UP, "BACK").arms(164, PND, OPEN).arms(170, PT, (10, 60, 90), "BACK")
    B.arms(180, (82, -12, 10), (10, 62, 94)).arms(188, (88, 34, 10), (10, 60, 90)).arms(194, OPEN, OPEN, "BACK").arms(200, (24, 110, 20, 46), (24, 110, 20, 46))
    for f, k in ((121, 1), (126, .88), (131, 1.10), (137, 1), (145, 1.05), (149, .90), (156, 1.09), (162, 1), (190, .92), (195, 1.08), (200, 1)):
        B.sq(f, k)
    for f, a in ((121, (10, 0, 0)), (131, (-12, 0, 0)), (142, (-6, 8, 14)), (149, (16, 0, 0)), (157, (-10, -6, -12)), (171, (8, 4, 22)), (181, (8, -4, -16)), (190, (12, 0, 20)), (196, (-12, 0, 0))):
        B.rot(f, head=a).rot(f - 1 if f > 121 else f, chest=(a[0] * .9 + 8, a[1] * .5, a[2] * .5))
    B.face(121, -1, 14, 10, (0, -18)).face(131, 4, 10, -20, (0, -12), 1.22, "BACK").face(150, -1.5, 20, 6, (0, -20), 1.1).face(157, 4, -6, -20, (0, -10), 1.25, "BACK")
    B.face(172, 1, 18, -4, (25, -18), 1.15).face(184, 1, 18, -4, (-25, -18), 1.15).face(195, 4, 6, -20, (0, -14), 1.25)
    B.talk(127, 158, 1.35, "neutral", 2).talk(163, 198, 1.35, "shout", 5)
    for f in range(121, 201, 5):
        B.stache(f, 5 if f % 10 == 1 else -5, 1.05 if f % 10 == 1 else .98)
    B.done()
    # 2B pareja
    for n, x in (("v_beto", -1), ("v_lupita", 1)):
        A = Actor(n)
        out = (10, 18, 12)
        A.at(121, x * 50, 30, 0, mode="CONSTANT").at(201, x * .98, 0, -x * 62).at(221, x * .44, 0, -x * 80).at(231, x * .42, 0, -x * 80)
        A.at(238, x * .95, .0, -x * 78, .16).at(243, x * 1.15, 0, -x * 74).at(262, x * .92, .25, -x * 62, mode="CONSTANT").at(263, x * 50, 30, 0)
        A.cycle("caminar", 201, 221, 1, .0 if x > 0 else .5).cycle("respirar", 222, 236).cycle("caminar", 242, 264, 1.3)
        A.arms(201, out, out).arms(214, (78, 30, 20), (78, 30, 20)).arms(229, (82, 26, 24), (82, 26, 24))
        A.arms(237, (60, 120, 20, 20), (60, 120, 20, 20), "BACK").arms(248, (62, 8, 100, 0, 20), (62, 8, 100, 0, 20)).arms(262, (64, 10, 104, 0, 24), (64, 10, 104, 0, 24))
        A.rot(201, chest=(4, 0, 0), head=(0, x * 4, 0)).rot(221, chest=(16, 0, 0), head=(-8, x * 10, 0)).rot(229, chest=(16, 0, 0), head=(-4, x * 10, 0))
        A.rot(236, chest=(-22, 0, 0), head=(-14, 0, 0), mode="BACK").rot(250, chest=(-12, 0, 0), head=(-4, 0, x * 30)).rot(262, chest=(-10, 0, 0), head=(0, 0, x * 34))
        A.face(201, 2, -6, 10, (0, 0)).face(218, 2, -8, 72).face(226, 2, -8, 72).face(231, 4.5, -14, -22, (0, 0), 1.3, "ELASTIC").face(248, 0, -18, 20, (-x * 10, 0), 1.05)
        A.mouth(201, "smile").mouth(210, "grin").mouth(227, "neutral").mouth(231, "ooh", 1.3, 1.3).mouth(237, "shout").mouth(249, "worry", 1.2, 1.3)
        A.sq(226, 1).sq(232, .86).sq(237, 1.14).sq(243, .9).sq(248, 1).done()
        fx.stink("FX_peste_" + n, fxc, A.rig, (0, 0, .85), count=7, seed=7 if x > 0 else 2)
    # 2C perro en reversa
    O = Actor("v_donjose")
    O.at(121, 60, 30, 0, mode="CONSTANT").at(263, .82, 0, -58)
    O.cycle("respirar", 263, 336)
    O.arms(263, (8, 10, 16), (48, 12, 30)).arms(290, (8, 10, 16), (58, 8, 16)).arms(304, (8, 10, 16), (70, 4, 6)).arms(318, (30, 60, 70, 30), (66, 6, 8)).arms(336, (34, 64, 74, 34), (68, 6, 8))
    O.rot(263, head=(14, 0, -20), chest=(2, 0, 0)).rot(292, head=(18, 0, -18), chest=(8, 0, 0)).rot(312, head=(10, 12, -10), chest=(14, 0, 0)).rot(322, head=(4, -10, 32), chest=(6, 0, 0), mode="BACK").rot(336, head=(6, -12, 34), chest=(5, 0, 0))
    O.face(263, 1, -4, 6, (-10, -16)).face(300, 3, -12, 0, (-10, -18)).face(322, 4, -20, -8, (0, 0), 1.12).mouth(263, "smile").mouth(298, "ooh").mouth(310, "worry").blink(280, 328).done()
    D = Actor("perro")
    D.m0 = "x"
    D.at(121, 60, 40, 0, mode="CONSTANT").at(263, .12, -.15, 78).at(275, .10, -.15, 78, mode="LINEAR").at(330, -1.12, -.05, 70, mode="LINEAR").at(336, -1.2, -.05, 68)
    st = D.cycle("perro", 274, 337, .9).rig.animation_data.nla_tracks[-1].strips[0]
    st.use_reverse = True                         # mismas patas, tiempo invertido = camina hacia atrás
    D.rot(263, head=(-6, 0, 0)).rot(270, head=(-22, 14, 0)).rot(276, head=(-4, 0, 0)).rot(300, head=(-10, 8, 10)).rot(324, head=(-10, -6, -22)).rot(336, head=(-8, -4, -30)).done()
    fx.leash("FX_correa", fxc, O.hooks["mano.R"], D.hooks["collar"])
    fx.stink("FX_peste_dueno", fxc, O.rig, (0, 0, .85), count=10)
    background_crowd(201, 336, [(-3.2, 5.5), (-1.4, 7.6), (2.0, 7.2), (3.4, 4.6)], look_at=(0, 20))


def s3(f0, f1):
    fxc = coll("FX")
    P = Actor("protagonista")
    P.at(337, 0, 4.2, 0, mode="LINEAR").at(424, 0, -.75, 0, mode="CONSTANT").at(425, 0, 40, 0, mode="CONSTANT").at(493, -1.9, -2.0, 90, mode="LINEAR").at(540, 1.9, -2.0, 90, mode="CONSTANT")
    P.cycle("caminar", 337, 424, 1.0).cycle("caminar", 493, 576, 1.2)
    P.face(337, 0, 4, 8, (0, 0)).face(385, 0, 4, 8, (0, 0)).face(396, 1.5, 3, 12, (18, 0)).face(412, 1, 3, 10, (0, 0)).mouth(337, "smirk", 1.1, 1.2).blink(360, 402, rest=8)
    P.rot(337, head=(0, 0, 0)).rot(382, head=(0, 0, 0)).rot(396, head=(-3, 5, 18)).rot(414, head=(-2, 3, 0))
    P.arms(380, (0, 7, 16)).arms(394, None, (40, 4, 118, 0, 12)).arms(402, None, (44, 8, 124, 0, 2)).arms(414, None, (10, 8, 20))
    P.done()
    fx.aroma("FX_aroma_entrada", fxc, P.rig, (0, .75, .35), count=6)
    fx.sparkles("FX_brillo_entrada", fxc, P.rig, (0, .1, 1.1))
    # testigos: la cabeza lo sigue con retraso, el cuerpo NO respira (congelados)
    W = [("v_carmen", -1.5, 1.7), ("v_memo", 1.55, 2.2), ("v_abuela", -1.75, .1), ("v_beto", 1.6, .3), ("v_lupita", -1.6, 3.6), ("v_donjose", 1.8, 4.1)]
    for i, (n, x, y) in enumerate(W):
        A = Actor(n, f"_t{i}")
        s = 1 if x > 0 else -1
        bz = -s * 52
        A.at(337, x, y, bz, mode="CONSTANT").at(425, 60 + i, 50, mode="CONSTANT")
        for f in range(337, 425, 12):
            py = 4.2 - (f - 6 - 337) * .0569
            A.rot(f, head=(0, 0, max(-65, min(65, face_dir(-x, py - y) - bz))))
        pas = 337 + int((4.2 - y) / .0569)
        h = max(338, min(415, pas - 14))
        A.face(337, 0, -5, 4).face(h, 1, -4, 4).face(h + 5, 4.5, -10, -22, (0, 0), 1.28, "ELASTIC")
        A.mouth(337, "worry").mouth(h + 3, "ooh", 1.2, 1.2).mouth(h + 14, "grin", .8, .9)
        a = (30, 30, 60, 20) if i % 2 else (12, 40, 40, 30)
        A.arms(337, a, a).sq(h, 1).sq(h + 3, .92).sq(h + 8, 1.05).sq(h + 13, 1).done()
    # 3B tres congelados en fila
    for i, (n, tg, x) in enumerate((("v_lupita", "_c", -1.02), ("vecino", "", 0), ("v_donjose", "_c", 1.02))):
        A = Actor(n, tg)
        t = 430 + i * 18
        A.at(337, 70 + i, 60, mode="CONSTANT").at(425, x, 1.2, 0, mode="CONSTANT").at(493, 70 + i, 60)
        A.cycle("respirar", 425, t, phase=i * .3)
        poses = [((62, 10, 100), (10, 14, 16)), ((20, 70, 90, 60), (40, 30, 90)), ((10, 12, 14), (50, 100, 60, 60))][i]
        A.arms(425, (5, 10, 14), (5, 10, 14)).arms(t, *poses, "BACK")
        A.rot(425, head=(0, 0, -20), chest=(0, 0, 0)).rot(t, head=(-10, 0, 0), chest=(-8, 0, 0), mode="BACK").rot(492, head=(-4, [8, -9, 7][i], 10), chest=(6, 0, 0))
        A.face(425, 0, -4, 6).face(t, 5, -12, -22, (0, 0), 1.35, "ELASTIC").face(492, 5, -14, -22, (20, 0), 1.3)
        A.mouth(425, "neutral").mouth(t, "ooh", 1.5, 1.5).mouth(t + 12, "shout", 1.05, .9).mouth(t + 30, "grin", 1, 1)
        A.sq(t - 3, 1).sq(t, .84).sq(t + 5, 1.14).sq(t + 10, .98).sq(t + 14, 1).done()
    fx.aroma("FX_aroma_cong", fxc, None, (0, 2.6, .35), count=7, radius=1.1, height=1.5)
    # 3C alcalde paralizado
    B = Actor("alcalde")
    B.at(337, 80, 60, mode="CONSTANT").at(493, 0, 0, 0)
    B.cycle("respirar", 493, 512)
    B.arms(493, (88, 20, 12), (24, 100, 30, 50)).arms(503, (60, 40, 70), (24, 110, 30, 54)).arms(512, (26, 104, 20, 56), (26, 112, 24, 60), "BACK").arms(576, (24, 102, 20, 54), (24, 110, 24, 58))
    B.rot(493, head=(4, 0, -30), chest=(6, 0, -10)).rot(512, head=(-6, 0, 0), chest=(-6, 0, 0))
    for f in range(514, 548, 3):       # temblor de alta frecuencia
        k = 1 if f % 2 else -1
        B.rot(f, head=(-6, 1.6 * k, 1.6 * k))
    B.rot(552, head=(-12, 0, 0)).rot(566, head=(-9, 7, 0), chest=(-8, 0, 0)).rot(576, head=(-7, 8, 0))
    B.face(493, -1, 18, 0, (-35, 0)).face(505, 0, 10, -5, (-20, 0), 1.05).face(512, 5, -8, -24, (0, 0), 1.42, "ELASTIC").face(528, 5, -8, -24, (30, 0), 1.38).face(546, 5, -10, -22, (0, 0), 1.36).face(560, 4, -14, 26, (0, 20), 1.1).face(576, 4, -16, 34, (0, 22), 1.08)
    B.talk(493, 508, .9, "ooh", 3).mouth(512, "ooh", 1.3, 1.4).mouth(530, "worry", 1.1, 1.3).mouth(556, "smile", 1.1, 1.2)
    B.stache(493).stache(508, 0, 1).stache(513, 0, .78, "ELASTIC").stache(545, 0, .84).stache(556, 0, 1.22, "ELASTIC").stache(576, 0, 1.15)
    B.sq(508, 1).sq(512, .86).sq(518, 1.10).sq(524, 1).done()
    fx.aroma("FX_aroma_cruce", fxc, None, (0, .9, .55), count=6, radius=.8, height=1.5)
    background_crowd(493, 576, [(-2.6, 4.5), (2.4, 5.0), (-.9, 7.5)], look_at=(0, -2))


def s4(f0, f1):
    fxc = coll("FX")
    B = Actor("alcalde"); P = Actor("protagonista"); C = Actor("vecino")
    B.at(577, -.66, 0, 34, mode="CONSTANT").at(665, -60, 30, mode="CONSTANT").at(823, -.80, .1, 24); P.at(577, .62, 0, -26); C.at(577, 2.6, 1.1, -60, mode="CONSTANT").at(823, 2.3, .95, -70).at(838, .30, .80, -40).at(846, -.04, .68, -6).at(912, -.06, .62, 0)
    B.cycle("respirar", 577, 912); P.cycle("respirar", 577, 912, .8, .4); C.cycle("caminar", 823, 838, 1.4).cycle("respirar", 838, 912)
    # Alcalde: exige, suplica, se rinde
    PT, WIDE, BEG, PND = (84, 2, 14), (22, 104, 20, 44), (54, 2, 92, 0, 26), (60, 20, 104, 0, 4)
    for f, l, r, m in ((577, PND, PND, None), (586, WIDE, WIDE, "BACK"), (600, (26, 110, 24, 50), (26, 110, 24, 50), None), (607, PT, (10, 56, 96), "BACK"), (614, (76, 2, 34), (10, 58, 98), None), (620, PT, (10, 56, 96), "BACK"),
                       (627, (76, 2, 34), (10, 58, 98), None), (633, PT, (10, 56, 96), "BACK"), (646, BEG, BEG, "BACK"), (664, (58, 2, 96, 0, 28), (58, 2, 96, 0, 28), None), (822, BEG, BEG, None), (832, (40, 20, 110, 0, 10), (40, 20, 110, 0, 10), None), (870, (46, 24, 118, 0, 12), (46, 24, 118, 0, 12), "BACK")):
        B.arms(f, l, r, m)
    for f, c, h in ((577, 4, (4, 0, 4)), (586, -10, (-12, 0, 0)), (607, 18, (-8, 0, 4)), (620, 22, (-10, 4, 6)), (633, 24, (-12, -4, 4)), (646, 16, (2, 10, 8)), (664, 20, (0, 14, 8)), (822, 20, (0, 14, 8)), (823, 2, (4, 0, 12)), (868, 5, (2, -5, 16)), (912, 6, (0, -6, 14))):
        B.rot(f, chest=(c, 0, 0), head=h)
    B.face(577, -1, 20, 0, (15, 0), 1.05).face(586, 4, 14, -18, (15, 5), 1.25, "BACK").face(607, -2, 24, -6, (18, 4), 1.18).face(640, -1, 20, -4, (18, 4), 1.14).face(648, 4, -22, 0, (18, 6), 1.1).face(823, 3, -10, -8, (18, 2), 1.12).face(868, 5, -12, -22, (20, 0), 1.35, "ELASTIC").face(912, 5, -14, -22, (20, 0), 1.3)
    B.talk(580, 612, 1.3, "neutral", 7).talk(618, 660, 1.3, "worry", 8).mouth(823, "worry").mouth(866, "ooh", 1.4, 1.4).mouth(886, "grin", 1.05, 1.05)
    for f in range(577, 660, 6):
        B.stache(f, 6 if (f // 6) % 2 else -6, 1.03)
    B.stache(868, 0, 1).stache(873, 0, 1.25, "ELASTIC")
    for f, k in ((577, 1), (583, .9), (587, 1.1), (593, 1), (604, .93), (608, 1.05), (617, .95), (621, 1.04), (630, .95), (634, 1.04), (646, .94), (652, 1), (864, 1), (868, .88), (873, 1.1), (880, 1)):
        B.sq(f, k)
    # Protagonista: nada lo altera. Un solo gesto: el frasco gira en la punta del dedo
    HOLD = (62, 4, 98, 0, 4)
    P.arms(577, (4, 8, 16), (4, 8, 16)).arms(684, (4, 8, 16), (4, 8, 16)).arms(690, (4, 9, 18), (-8, 8, 22)).arms(704, (4, 9, 18), HOLD, "BACK").arms(752, (4, 9, 18), (64, 4, 100, 0, 4)).arms(912, (4, 9, 18), (66, 2, 96, 0, 0))
    P.rot(577, head=(0, 0, -14), chest=(0, 0, 0)).rot(610, head=(-3, 4, -18)).rot(664, head=(-2, 6, -18)).rot(690, head=(2, 3, -8)).rot(708, head=(6, 8, -14)).rot(752, head=(3, 7, 4)).rot(822, head=(4, 6, -12)).rot(912, head=(0, 6, -6))
    P.face(577, 0, 2, 8, (-18, 0)).face(664, 1, 2, 14, (-18, 0)).face(690, 1, 2, 10, (-8, -4)).face(706, 2, 0, 8, (-18, -8)).face(736, 2, 0, 8, (-18, -8)).face(744, 2.5, 0, 12, (2, 0)).face(823, 1, 0, 10, (-16, -4)).face(890, 2, 0, 14, (0, 0))
    P.mouth(577, "neutral").mouth(625, "smirk", 1, 1.1).mouth(742, "smirk", 1.25, 1.35).mouth(880, "grin", .9, .85).blink(598, 650, 716, 850, 894, rest=10)
    # Chuy se asoma
    C.arms(577, (6, 10, 20), (6, 10, 20)).rot(823, chest=(4, 0, 0), head=(0, 0, 0)).rot(842, chest=(20, 0, 0), head=(-6, 0, -10)).rot(858, chest=(26, -10, 0), head=(-8, -12, 4)).rot(912, chest=(24, -8, 0), head=(-10, -10, 2))
    C.face(823, 1, -4, 0, (-10, 0)).face(846, 3, -10, -12, (-6, -14), 1.1).face(864, 5.5, -12, -24, (-4, -16), 1.42, "ELASTIC").face(912, 5, -14, -24, (-4, -14), 1.36)
    C.mouth(823, "neutral").mouth(846, "ooh").mouth(864, "grin", 1.15, 1.1).sq(858, 1).sq(863, .88).sq(868, 1.12).sq(876, 1)
    for a in (B, P, C):
        a.done()
    v = vial("DECANT_PROTA", P.hooks["mano.R"], spins=[(690, 0), (704, 360), (752, 1180), (822, 2080), (912, 2900)], s=1.35, offset=(0, .02, .03))
    for f, s in ((577, .001), (693, .001), (703, 1.35)):
        v.scale = (s,) * 3; v.keyframe_insert("scale", frame=f)
    fx.sparkles("FX_brillo_frasco", fxc, v, (0, 0, .1), 12, (.16, .16, .16), .016)
    ar = fx.aroma("FX_aroma_frasco", fxc, v, (0, 0, .16), count=4, radius=.05, height=.42, width=.006, amp=.05)
    background_crowd(577, 912, [(-2.2, 4.6), (-1.0, 6.2), (1.1, 6.6), (2.6, 4.4)], look_at=(0, 0))


def s5(f0, f1):
    fxc = coll("FX")
    instance(LIB_PROPS, "MESA", (0, -.35, 0))
    k = ["DECANT", "DECANT_rosa", "DECANT_verde", "DECANT_azul"]
    for i in range(9):
        vial(f"MESA_{i}", None, s=1.25, offset=(-.38 + .095 * i, -.38 + .07 * (i % 2), .845), kind=k[i % 4])
    # fuentes del instanciado: 6 vecinos animados; la fila completa se clona con Geometry Nodes
    src = coll("FUENTE_FILA")
    for i, n in enumerate(("v_lupita", "v_donjose", "v_beto", "v_abuela", "v_memo", "v_carmen")):
        A = Actor(n, "_src", col="FUENTE_RIGS")
        A.cycle("feliz", 913, 1201, [1, .9, 1.1, .8, 1, .95][i], i / 6)
        A.mouth(913, "grin" if i % 2 else "smile").mouth(950 + i * 9, "grin").mouth(1010 + i * 8, "smile").mouth(1050 + i * 5, "grin")
        A.face(913, 2, -4, 6 if i % 2 else 30).blink(925 + i * 6, 985 + i * 5, 1040 + i * 7, 1120 + i * 3, rest=4)
        A.done()
        src.objects.link(A.geo)
        A.at(913, 0, -200 - i * 3)
        A.done()
    src.hide_render = True
    q = fx.crowd("GN_FILA_DECANTS", fxc, [(0, 1.1, 0), (0, 2.6, 0), (.05, 4.6, 0), (-.5, 6.6, 0), (-2.4, 8.0, 0), (-4.6, 7.2, 0), (-6.4, 5.2, 0)], src, 17)
    for f, y in ((913, .0), (960, -.0), (972, -.12), (1008, -.12), (1009, 0), (1092, -.35)):     # la fila avanza
        q.location.y = y; q.keyframe_insert("location", index=1, frame=f)
    P = Actor("protagonista")
    P.at(913, 1.12, -.2, -40).cycle("respirar", 913, 1200, .9)
    P.arms(913, (4, 8, 16), (60, 10, 60)).arms(936, (4, 8, 16), (74, 24, 20), "BACK").arms(960, (4, 8, 16), (60, 10, 60)).arms(984, (4, 8, 16), (74, 24, 20), "BACK").arms(1008, (4, 8, 16), (62, 10, 60))
    P.rot(913, head=(4, 0, -12)).rot(950, head=(0, 5, 14)).rot(1000, head=(2, 4, -10)).face(913, 1, 0, 10).mouth(913, "smirk", 1.2, 1.2).blink(930, 975)
    P.at(1092, 1.12, -.2, -40, mode="CONSTANT").at(1093, 30, 30, mode="CONSTANT").done()
    vial("DECANT_ENTREGA", P.hooks["mano.R"], s=1.25, offset=(0, 0, .02), kind="DECANT_rosa")
    for i, (n, x0, y0, x1, y1, kd) in enumerate((("v_beto", -.75, .3, -2.1, -2.6, "DECANT"), ("v_lupita", -.95, 1.5, -2.5, -1.0, "DECANT_rosa"))):
        A = Actor(n, f"_sale{i}")
        rz = face_dir(x1 - x0, y1 - y0)
        A.at(913, x0, y0, rz, mode="LINEAR").at(1008, x1 * 1.15, y1 * 1.15, rz, mode="CONSTANT").at(1009, 50, 50 + i, mode="CONSTANT").cycle("caminar", 913, 1009, 1.05, i * .4)
        for f in range(913, 1009, 12):
            A.arms(f, None, (50, 140 if (f // 12) % 2 else 120, 10, 20))
        A.mouth(913, "grin").face(913, 3, -6, 28).done()
        vial(f"DECANT_SALE{i}", A.hooks["mano.R"], s=1.3, offset=(0, 0, .06), kind=kd)
    # 5C: uno para cada día de la semana
    B = Actor("alcalde")
    B.at(913, 60, 60, mode="CONSTANT").at(1093, 0, -1.8, 0)
    B.cycle("respirar", 1093, 1200)
    HUG, HUG2 = (38, 20, 78, 0, 48), (46, 26, 82, 0, 44)
    B.arms(1093, HUG, HUG)
    for i, f in enumerate(range(1102, 1190, 16)):      # brinquitos de alegría
        up = 1.08 if i % 2 == 0 else 1.05
        B.sq(f - 4, .94).sq(f + 3, up - .03).sq(f + 9, .97)
        B.at(f - 2, 0, -1.8, 0).at(f + 3, 0, -1.8, 4 * (1 if i % 2 else -1), .055).at(f + 9, 0, -1.8, 0)
        B.arms(f + 2, HUG2, HUG2).arms(f + 8, HUG, HUG)
        B.rot(f, head=(-7, 6 * (1 if i % 2 else -1), 6 * (1 if i % 2 else -1)), chest=(-6, 0, 0)).rot(f + 7, chest=(2, 0, 0))
        B.stache(f, 0, .96).stache(f + 4, 0, 1.16, "ELASTIC")
    B.face(1093, 4, -6, -16, (0, 0), 1.2).face(1112, 4, -8, -18, (-20, -20), 1.25).face(1128, 4, -8, -18, (20, -20), 1.25).face(1140, 5, 4, -22, (0, 0), 1.34, "BACK").face(1176, 3, -10, 40, (0, 0), 1.1).face(1200, 3, -10, 46, (0, 0), 1.1)
    B.talk(1097, 1132, 1.3, "grin", 11).talk(1137, 1176, 1.35, "grin", 12).done()
    hk = B.hooks["pecho"]
    for i in range(7):
        u = i - 3
        e = vial(f"DIA_{i + 1}", hk, s=1.5, offset=(u * .098, -.12 + .018 * u * u, -.24 + (.045 if i % 2 else 0) - .006 * u * u), kind=k[i % 4], follow=True)
        e.rotation_euler = (R(8), R(u * 7), 0)
    fx.sparkles("FX_brillo_siete", fxc, B.rig, (0, -.45, 1.0), 26, (.55, .2, .35), .03)
    fx.aroma("FX_aroma_fila", fxc, None, (-1.3, 3.0, .6), count=5, radius=.6, height=1.6)


def s6(f0, f1):
    """Producto. Todo el tercio superior queda libre para logo; HOOK_FOTO marca el decant real."""
    fxc = coll("FX")
    instance(LIB_PROPS, "PEDESTALES")
    for n, x, y, z, s, kd, a0, a1 in (("HEROE", 0, 0, .62, 3.0, "DECANT", -20, 70), ("IZQ1", -.58, .08, .40, 2.2, "DECANT_rosa", 10, 40), ("IZQ2", -.42, .24, .40, 2.2, "DECANT_verde", -30, 0),
                                      ("DER1", .43, .22, .46, 2.0, "DECANT_azul", 0, 30), ("DER2", .59, .06, .46, 2.1, "DECANT", 20, 50)):
        vial("DECANT_" + n, None, s=s, offset=(x, y, z), kind=kd, spins=[(f0, a0), (f1, a1)])
    fx.sparkles("FX_brillo_heroe", fxc, None, (0, -.1, 1.15), 34, (1.0, .35, .55), .020)
    fx.aroma("FX_aroma_heroe", fxc, None, (0, .1, 1.2), count=4, radius=.08, height=.42, width=.010, amp=.10)
    g = coll("GANCHOS")
    empty("HOOK_FOTO", (0, 0, .62), g, .2, "ARROWS")
    empty("HOOK_FOTO_TOPE", (0, 0, 1.24), g, .1)
    empty("HOOK_LOGO", (0, 0, 1.95), g, .3, "IMAGE")


SCENES = {1: s1, 2: s2, 3: s3, 4: s4, 5: s5, 6: s6}
