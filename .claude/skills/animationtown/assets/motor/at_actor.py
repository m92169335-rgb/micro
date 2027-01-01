"""Actores (Library Override + NLA + actuación), props colgados y público de fondo."""
import bpy, math, random
from mathutils import Vector as V
from config import *
from at_util import coll, empty
import at_fx as fx
import at_materials as M
from at_characters import MOUTHS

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
    names, out, rg = list(VILLAGERS), [], random.Random(seed)
    for i, (x, y) in enumerate(spots):
        a = Actor(names[(i + seed) % len(names)], f"_bg{i}", scale=rg.uniform(.92, 1.05))
        rz = face_dir(look_at[0] - x, look_at[1] - y) if look_at else rg.uniform(-30, 30)
        a.at(f0, x, y, rz)
        a.cycle(cyc, f0, f1, rg.uniform(.9, 1.15), rg.random())
        a.blink(f0 + 15 + i * 7)
        out.append(a)
    return out


def comprobar():
    """Falla temprano y claro si los tiempos no cuadran."""
    prev = 0
    for n, (a, b) in sorted(TIMELINE.items()):
        assert a == prev + 1, f"TIMELINE escena {n}: empieza en {a} y debería empezar en {prev + 1}"
        prev, p = b, a - 1
        for c in CAMS[n]:
            assert c[1] == p + 1, f"CAMS {c[0]}: empieza en {c[1]} y debería empezar en {p + 1}"
            p = c[2]
        assert p == b, f"CAMS escena {n}: las tomas acaban en {p}, no en {b}"
    assert prev == END, f"END={END} pero la línea de tiempo acaba en {prev}"
    for f0, f1, t, c in CAPTIONS:
        assert 1 <= f0 < f1 <= END and c in PAL, f"CAPTIONS: revisa {t!r}"
