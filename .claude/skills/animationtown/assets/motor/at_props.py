"""Frasco decant limpio (sin etiqueta), pedestal de travertino y mesa."""
import bpy, math
from mathutils import Vector as V
from at_util import MB, coll, empty
import at_materials as M


def build_vial(name="DECANT", parent=None, h=.20, r=.030, fill=.72, liquid="#f0a040", metal="#1b1b1f", cap=True, k=1.0):
    """Genera un decant paramétrico. Origen en la base. Gancho HOOK_etiqueta + plano UV oculto al render."""
    col = coll(name, parent)
    wall, body = r * .13, h * .70
    R = lambda x: x * r
    g = MB()
    # vidrio: perfil CERRADO exterior+interior => refracción correcta
    g.lathe([(0, 0), (R(.82), 0), (R(.95), r * .06), (R(1), r * .22), (R(1), body - r * .5), (R(.95), body - r * .2), (R(.72), body),
             (R(.62), body + r * .1), (R(.62), body + r * .45), (R(.50), body + r * .45), (R(.50), body),
             (R(.82), body - r * .3), (r - wall, body - r * .6), (r - wall, r * .42), (R(.70), r * .30), (0, r * .28)], M.glass(), None, 56)
    o1 = g.build(name + "_vidrio", col)
    l = MB()
    top = r * .3 + (body - r * .9) * fill
    rr = r - wall * .96      # se encima una pizca con el vidrio: evita el hueco de aire falso
    l.lathe([(0, r * .285), (R(.69), r * .305), (rr, r * .45), (rr, top), (rr * .93, top - r * .035), (0, top - r * .04)],
            M.glass(f"M_liquido_{liquid}", liquid, 1.361), None, 56)
    l.build(name + "_liquido", col)
    m = MB()
    mt = M.plain(metal, .22, 1., coat=.5) if metal != "oro" else M.plain("oro", .2, 1.)
    z = body + r * .12
    m.lathe([(R(.5), z), (R(.86), z), (R(.90), z + r * .05), (R(.90), z + r * .55), (R(.84), z + r * .62), (R(.45), z + r * .62)], mt, None, 48)
    m.lathe([(0, z + r * 1.35), (R(.40), z + r * 1.35), (R(.46), z + r * 1.27), (R(.46), z + r * .6)], mt, None, 32)
    m.tube([(0, -R(.44), z + r), (0, -R(.49), z + r)], r * .09, M.plain("#050505", .4), None, 12)
    m.tube([(0, 0, z + r * .3), (0, 0, r * .5)], r * .07, M.glass("M_popote", "#ffffff", 1.38, .15), None, 10)
    m.build(name + "_atomizador", col)
    if cap:
        t = MB()
        z1 = h * 1.02
        t.lathe([(0, z1), (R(.80), z1), (R(.90), z1 - r * .1), (R(.92), z1 - r * .3), (R(.92), z + r * .64), (R(.84), z + r * .64),
                 (R(.84), z1 - r * .3), (R(.78), z1 - r * .18), (0, z1 - r * .18)], M.glass("M_tapa", "#ffffff", 1.49, .03), None, 48)
        t.build(name + "_tapa", col)
    # Plano UV curvo para etiqueta real (oculto en render hasta que TÚ pongas tu arte oficial)
    me = bpy.data.meshes.new(name + "_UV_etiqueta")
    n, a0 = 24, 1.15
    vs = [(r * 1.012 * math.sin(a), -r * 1.012 * math.cos(a), zz) for zz in (body * .22, body * .78) for a in [-a0 + 2 * a0 * i / n for i in range(n + 1)]]
    me.from_pydata(vs, [], [(i, i + 1, i + n + 2, i + n + 1) for i in range(n)])
    uv = me.uv_layers.new(name="UV_ETIQUETA")
    for p in me.polygons:
        for li in p.loop_indices:
            vi = me.loops[li].vertex_index
            uv.data[li].uv = ((vi % (n + 1)) / n, vi // (n + 1))
    lb = bpy.data.objects.new(me.name, me)
    lb.hide_render, lb.display_type = True, "WIRE"
    col.objects.link(lb)
    empty("HOOK_etiqueta_" + name, (0, -r * 1.05, body * .5), col, .03)
    return col


def build_library():
    root = coll("PROPS")
    build_vial("DECANT", root)
    build_vial("DECANT_rosa", root, liquid="#f08a86", metal="oro")
    build_vial("DECANT_verde", root, liquid="#b9c94e", h=.165, r=.028)
    build_vial("DECANT_azul", root, liquid="#79b8d8", h=.235, r=.027)
    c = coll("PEDESTALES", root)
    mb, tr = MB(), M.travertine()
    for x, y, z, r in ((0, 0, .62, .34), (-.50, .14, .40, .25), (.50, .12, .46, .25)):
        mb.lathe([(0, 0), (r, 0), (r, z - .035), (r - .010, z - .010), (r - .035, z), (0, z)], tr, None, 72, (x, y, 0))
    mb.rbox((0, .1, -.06), (2.5, 1.7, .12), .03, tr, None, 3, 2)
    mb.build("GEO_pedestales", c)
    c = coll("MESA", root)
    mb, w = MB(), M.stone("madera")
    for i in range(5):
        mb.rbox((0, -.24 + .12 * i, .80), (1.5, .112, .05), .012, w, None, 2)
    for x in (-.66, .66):
        for y in (-.2, .2):
            mb.rbox((x, y, .39), (.08, .08, .78), .015, w, None, 2)
    mb.rbox((0, -.0, .835), (.95, .62, .016), .007, M.knit("turquesa", 30), None, 2)
    mb.rbox((0, -.312, .70), (.95, .014, .28), .006, M.knit("turquesa", 30), None, 2)
    mb.build("GEO_mesa", c)
