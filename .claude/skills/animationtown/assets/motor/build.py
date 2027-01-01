"""Construye todo el proyecto.
  blender -b --factory-startup --python scripts/build.py -- [--solo 1 3] [--sin-libs]
También sirve con el módulo: python scripts/build.py --solo 1"""
import sys, os, argparse, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
from config import *
import at_util as U


def save(path):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=path, compress=True, relative_remap=True)


def libs():
    from at_actor import comprobar
    comprobar()
    import at_characters, at_props, at_pueblo
    for path, fn in ((LIB_CHARS, at_characters.build_library), (LIB_PROPS, at_props.build_library), (LIB_ENV, at_pueblo.build_library)):
        U.reset(); fn(); save(path)
        print("LISTO", os.path.relpath(path, ROOT))


def shot_path(n):
    return os.path.join(SHOTS, f"sc{n:02d}.blend")


def shot(n):
    import at_setup, escenas as S
    t = time.time()
    f0, f1 = TIMELINE[n]
    sc = U.reset()
    sc.name = f"SC{n:02d}"
    save(shot_path(n))                          # primero existe el archivo => rutas relativas
    S.Actor.cyc = S.link_actions()
    S.instance(LIB_ENV, "ENV_PISO"); S.instance(LIB_ENV, "ENV_HEROE" if n == PRODUCTO else "ENV_PUEBLO")
    at_setup.light(sc)
    if n != PRODUCTO:                                  # relleno frontal suave: ojos siempre legibles
        at_setup.area("RELLENO", (3.5, -7, 4), (0, 0, 1.2), 5, 130, "#ffe2c4")
    else:
        at_setup.area("BRILLO_VIDRIO", (-1.9, -.6, 1.9), (0, 0, .95), 1.1, 38, "#fff1dc")
        at_setup.area("CONTRALUZ", (1.7, 1.6, 1.7), (0, 0, .95), .8, 42, "#ffc27a")
    at_setup.cameras(sc, [n])
    S.SCENES[n](f0, f1)
    at_setup.setup_render(sc, "final", "CYCLES", f0, f1)
    sc.frame_set(f0)
    save(shot_path(n))
    print(f"LISTO sc{n:02d}.blend  {f0}-{f1}  {time.time() - t:.1f}s")


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--solo", type=int, nargs="*", default=list(TIMELINE))
    ap.add_argument("--sin-libs", action="store_true")
    a = ap.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else sys.argv[1:])
    if not a.sin_libs:
        libs()
    for n in a.solo:
        shot(n)
