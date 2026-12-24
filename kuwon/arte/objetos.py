"""Cosas que Claude lleva en la mano: cuchilla de corte de la fabrica y pistola de pulso de la Ciberpolicia. -> juego/modelos/objetos.json
Ejes en la mano (Blender): el mango va en z, el filo o canon hacia -y."""
import sys, os, json; D_ = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [D_, os.path.join(D_, 'mundo')]
from kit import *
bpy.ops.wm.read_factory_settings(use_empty=True); MATS.clear(); PROTO.clear(); T.JUEGO = True
with grupo('cuchilla'):
    cyl('m', .017, .13, (0, 0, 0), None, 'goma_v|1c1a18', seg=14); [ring('a', .018, .003, (0, 0, z), None, 'bronce', seg=18, sec=6) for z in (-.05, -.02, .01, .04)]; box('g', (.03, .06, .018), (0, 0, .072), None, 'acero_v', .004); lathe('p', [(0, -.09), (.018, -.085), (.021, -.07), (0, -.066)], (0, 0, 0), None, 'ocre_ind|d0702a', seg=14)
    malla('h', [(0, -.026, .08), (.0045, .004, .08), (0, .020, .08), (-.0045, .004, .08), (0, -.034, .27), (.004, .002, .30), (0, .016, .33), (-.004, .002, .30), (0, .006, .40)], [(0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0), (4, 8, 5), (5, 8, 6), (6, 8, 7), (7, 8, 4)], 'acero|c9d0d4', 10); barra((0, -.024, .10), (0, -.031, .26), .003, .004, 'luz|ff8a2a|3')
with grupo('pistola'):
    box('m', (.026, .040, .10), (0, .004, -.005), None, 'goma_v|14161a', .008, rot(-12)); box('c', (.034, .19, .042), (0, -.055, .066), None, 'porcelana|e9eaee', .010); box('r', (.012, .15, .012), (0, -.05, .094), None, 'laca|10131a', .003); lathe('b', [(.0, .0), (.012, .0), (.017, .01), (.017, .04), (0, .04)], (0, 0, 0), None, 'laca|10131a', M=Matrix.Translation((0, -.145, .066)) @ rot(90), seg=18); ring('l', .0135, .003, (0, 0, 0), None, 'luz|5aa0ff|6', seg=20, sec=6, M=Matrix.Translation((0, -.187, .066)) @ rot(90)); [box('z', (.036, .012, .005), (0, -.08+.03*i, .066), None, 'luz|5aa0ff|2', .001) for i in range(3)]; tube('g', [(0, -.01, .044), (0, -.045, .032), (0, -.050, .046)], .004, None, 'laca|10131a')
with grupo('recuerdo'):
    malla('v', [(0, 0, .34)]+[(.13*math.cos(a), .13*math.sin(a), .06) for a in [i*math.pi/3 for i in range(6)]]+[(0, 0, -.30)], [(0, 1+i, 1+(i+1) % 6) for i in range(6)]+[(7, 1+(i+1) % 6, 1+i) for i in range(6)], 'luz|ffb85a|1.5'); [ring('a', r, .011, (0, 0, z), None, 'bronce|c98a4a', seg=36, sec=6) for r, z in ((.21, .06), (.17, .16), (.17, -.05))]; [cyl('e', .009, .1, (.19*math.cos(a), .19*math.sin(a), .06), None, 'bronce|c98a4a', seg=6) for a in (0, 2.09, 4.19)]
o = {}
for n, me in PROTO.items():
    me.calc_loop_triangles(); L = [i for t in me.loop_triangles for i in t.loops]; mi = [t.material_index for t in me.loop_triangles for _ in range(3)]; P, N_, C, E = [], [], [], []
    for l, m in zip(L, mi):
        v = me.vertices[me.loops[l].vertex_index].co; q = me.corner_normals[l].vector; a = me.materials[m].name.split('|'); c = lin(a[1]) if len(a) > 1 else dict(acero_v=(.22, .24, .26), bronce=(.55, .28, .12)).get(a[0], (.3, .3, .3)); P += [round(v.x, 4), round(v.z, 4), round(-v.y, 4)]; N_ += [round(q.x, 3), round(q.z, 3), round(-q.y, 3)]; C += [round(x, 3) for x in c]; E.append(float(a[2]) if a[0] == 'luz' else -1. if a[0] in ('acero', 'acero_v', 'bronce') else 0.)
    o[n] = dict(p=P, n=N_, c=C, e=E); print(n, len(P)//9)
json.dump(o, open(os.path.join(D_, '..', 'juego', 'modelos', 'objetos.json'), 'w'), separators=(',', ':'))
