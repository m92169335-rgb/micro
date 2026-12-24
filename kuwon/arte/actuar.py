"""Graba al robot haciendo un movimiento.  actuar.py mov.json carpeta vista escala muestras paso i0 i1"""
import sys, os, json; D = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, D); sys.dont_write_bytecode = True
import bpy, math, robot, foto
from mathutils import Vector, Quaternion
f, out, vista, esc, q, paso, i0, i1 = sys.argv[1:9]; m = json.load(open(f)); esc, q, paso, i0, i1 = float(esc), int(q), float(paso), int(i0), int(i1)
robot.construir(); foto.studio(); s = bpy.context.scene; s.render.use_persistent_data = True; s.cycles.max_bounces = 4; s.render.image_settings.file_format = 'JPEG'; s.render.image_settings.quality = 95
for L in 'ID': robot.puno_cerrado(L, .8)
J = robot.JOINTS; cad = J['cadera'][0]; base = cad.location.copy()
for j in m['giros']: J[j][0].rotation_mode = 'QUATERNION'
def cuadro(t):
    i = min(int(t), m['cuadros']-2); u = min(t-i, 1)
    for j, v in m['giros'].items(): J[j][0].rotation_quaternion = Quaternion(v[i]).slerp(Quaternion(v[i+1]), u)
    cad.location = Vector(m['raiz'][i]).lerp(Vector(m['raiz'][i+1]), u)
V = dict(tres=((-3.4, -3.9, 1.15), (-.05, -.18, .90), 82), lado=((-4.6, -2.7, .75), (0, -.36, .96), 82), frente=((-.5, -5.2, 1.1), (0, 0, .93), 66))
p, to, l = V[vista]; n = 0; k = i0
while k <= i1 and k*paso <= m['cuadros']-1:
    cuadro(k*paso); r = f'{out}/{vista}_{k:03d}.jpg'
    if not os.path.exists(r): foto.shot(r, p, to, l, (int(540*esc), int(720*esc)), q); foto.brillo(r)
    k += 1
