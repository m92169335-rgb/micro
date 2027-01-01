"""La historia. Una función por escena; cuadros absolutos. Más gestos en references/ejemplo_escenas.py."""
from at_actor import *


def s1(f0, f1):
    """Meche ofrece a gritos; Toño pasa de largo."""
    M1 = Actor("meche")
    M1.at(f0, -.55, 0, 18).cycle("respirar", f0, f1)
    CALL, REST = (22, 104, 20, 44), (30, 14, 80, 0, 14)
    M1.arms(1, REST, REST).arms(10, CALL, CALL, "BACK").arms(26, CALL, CALL).arms(34, REST, REST, "BACK").arms(72, (4, 8, 14), (4, 8, 14))
    M1.rot(1, head=(0, 0, 0)).rot(12, head=(-10, 0, 0)).rot(40, head=(0, 0, 30)).rot(72, head=(16, 4, 6), chest=(8, 0, 0))
    M1.face(1, 1, 0, 4).face(10, 4, -6, -14, (0, 0), 1.2, "BACK").face(38, 2, -10, 0, (18, 0)).face(64, 1, -20, 22, (0, -14))
    M1.sq(6, .92).sq(11, 1.08).sq(18, 1).sq(60, 1).sq(68, .95)
    M1.talk(8, 34, 1.1, "worry").done()
    T = Actor("tono")
    T.at(1, 2.6, .9, -90, mode="LINEAR").at(72, -1.4, .9, -90, mode="LINEAR").cycle("caminar", 1, 73)
    T.mouth(1, "neutral").blink(20, 50).done()
    background_crowd(f0, f1, [(-2.4, 5), (1.6, 6.4)], look_at=(0, 20))


def s2(f0, f1):
    """Todo el pueblo hace fila."""
    instance(LIB_PROPS, "MESA", (0, -.35, 0))
    src = coll("FUENTE_FILA")
    for i, n in enumerate(VILLAGERS):
        A = Actor(n, "_src", col="FUENTE_RIGS")
        A.cycle("feliz", f0, f1, 1, i / 6).mouth(f0, "grin" if i % 2 else "smile").face(f0, 2, -4, 6)
        A.at(f0, 0, -200 - i * 3).done()
        src.objects.link(A.geo)
    src.hide_render = True
    fx.crowd("FILA", coll("FX"), [(0, 1.1, 0), (0, 2.6, 0), (0, 4.6, 0), (-1.5, 7, 0), (-4.6, 7.2, 0)], src, 11)
    M2 = Actor("meche")
    M2.at(f0, 1.1, -.2, -30).cycle("feliz", f0, f1).mouth(f0, "grin", 1.1, 1.1).face(f0, 3, -6, 20).blink(100, 130, rest=20).done()
    fx.sparkles("BRILLO", coll("FX"), M2.rig, (0, 0, 1.2))


SCENES = {1: s1, 2: s2}
