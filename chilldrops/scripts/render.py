"""Renderiza escenas sueltas o en lote. Reanuda solo: no repite cuadros ya hechos.
  blender -b --python scripts/render.py -- --escena 3 --calidad final
  ... --escena todas --calidad preview --paso 2      (animática rápida a 12 fps)
  ... --cuadros 1,90,160 --calidad draft             (fotos sueltas)
  ... --motor EEVEE   (sólo con GPU/pantalla)    --exr  (guarda además multicapa con Cryptomatte)"""
import sys, os, argparse, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
from cd_config import *
import cd_setup, cd_comp


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--escena", default="todas")
    ap.add_argument("--calidad", default="final", choices=QUALITY)
    ap.add_argument("--motor", default="CYCLES", choices=("CYCLES", "EEVEE"))
    ap.add_argument("--cuadros", help="lista 1,50,90 o rango 10-60")
    ap.add_argument("--paso", type=int, default=1)
    ap.add_argument("--salida")
    ap.add_argument("--foto"); ap.add_argument("--logo")
    ap.add_argument("--exr", action="store_true"); ap.add_argument("--forzar", action="store_true")
    a = ap.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else sys.argv[1:])
    if a.cuadros and "-" in a.cuadros:
        x, y = map(int, a.cuadros.split("-")); want = set(range(x, y + 1, a.paso))
    elif a.cuadros:
        want = set(map(int, a.cuadros.split(",")))
    else:
        want = set(range(1, END + 1, a.paso))
    nums = list(TIMELINE) if a.escena == "todas" else [int(x) for x in a.escena.split(",")]
    out = a.salida or os.path.join(RENDERS, a.calidad)
    os.makedirs(out, exist_ok=True)
    for n in nums:
        f0, f1 = TIMELINE[n]
        fs = [f for f in sorted(want) if f0 <= f <= f1 and (a.forzar or not os.path.exists(os.path.join(out, f"f_{f:04d}.png")))]
        if not fs:
            continue
        bpy.ops.wm.open_mainfile(filepath=os.path.join(SHOTS, f"sc{n:02d}.blend"))
        sc = bpy.context.scene
        cd_setup.setup_render(sc, a.calidad, a.motor, f0, f1)
        sc.render.use_persistent_data = len(fs) > 3
        cd_comp.build(sc, n, os.path.join(out, "exr") if a.exr else None, a.foto, a.logo)
        for f in fs:
            t = time.time()
            sc.frame_set(f)
            sc.camera = [m.camera for m in sorted(sc.timeline_markers, key=lambda m: m.frame) if m.frame <= f and m.camera][-1]
            p = os.path.join(out, f"f_{f:04d}.png")
            sc.render.filepath = p
            bpy.ops.render.render(write_still=True)
            print(f"CUADRO {f} sc{n:02d} {time.time() - t:.1f}s", flush=True)


main()
