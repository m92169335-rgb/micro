"""Hoja de contacto: hoja.py <carpeta con f_####.png> <salida.jpg> [cada_cuantos_cuadros=12] [columnas=10]"""
import sys, glob, os
from PIL import Image
d, out = sys.argv[1:3]
k, c = (int(x) for x in (sys.argv[3:] + ["12", "10"][len(sys.argv) - 3:])[:2])
fs, last = [], -10 ** 6
for f in sorted(glob.glob(os.path.join(d, "f_*.png"))):
    n = int(os.path.basename(f)[2:6])
    if n - last >= k:
        fs.append(f); last = n
assert fs, "No hay cuadros en " + d
w, h = 200, 356
s = Image.new("RGB", (w * min(c, len(fs)), h * -(-len(fs) // c)))
for i, f in enumerate(fs):
    s.paste(Image.open(f).convert("RGB").resize((w, h)), (i % c * w, i // c * h))
s.save(out, quality=88); print(out, len(fs), "cuadros:", ", ".join(os.path.basename(f)[2:6] for f in fs))
