import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy, robot, foto
out = sys.argv[1]; vistas = sys.argv[2].split(','); q = int(sys.argv[3]) if len(sys.argv) > 3 else 24
esc = float(sys.argv[5]) if len(sys.argv) > 5 else 1
robot.construir(); foto.studio()
po = sys.argv[4] if len(sys.argv) > 4 else 'RELAJADO'
if po != 'nada':
    robot.pose(getattr(robot, po))
    for L in 'ID': robot.puno_cerrado(L, 1 if po == 'PATADA' else .28)
    if po == 'PATADA': bpy.data.objects['cadera'].location.z -= .035
    bpy.context.view_layer.update()
dg = bpy.context.evaluated_depsgraph_get()
print('objetos', len(bpy.data.objects), 'triangulos', sum(len(o.evaluated_get(dg).data.loop_triangles) or sum(len(p.vertices)-2 for p in o.evaluated_get(dg).data.polygons) for o in bpy.data.objects if o.type == 'MESH'))
V = dict(tres=((-1.9, -4.6, 1.25), (0, 0, .95), 90, (640, 1000)), patada=((-3.6, -3.0, 1.0), (0, -.25, 1.0), 74, (900, 1000)), frente=((0, -5, 1.1), (0, 0, .95), 72, (560, 1000)), atras=((2.0, 4.6, 1.5), (0, 0, .95), 72, (620, 1000)),
         cara=((-.55, -1.5, 1.72), (0, 0, 1.62), 75, (800, 800)), espalda=((.9, 1.6, 1.6), (0, .05, 1.4), 65, (800, 800)), cintura=((-1.0, -1.7, 1.25), (0, 0, 1.17), 80, (800, 800)), mano=((.95, -1.0, 1.0), (.235, -.03, .86), 75, (800, 800)), pies=((-.8, -1.4, .5), (0, 0, .25), 65, (800, 800)))
for v in vistas:
    p, t, l, r = V[v]; r = tuple(int(n*esc) for n in r); foto.shot(f'{out}/{v}.png', p, t, l, r, q); v in ('espalda', 'atras', 'mano', 'pies') or foto.brillo(f'{out}/{v}.png')
