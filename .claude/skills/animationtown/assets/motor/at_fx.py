"""Geometry Nodes: viento, peste/aroma en listones, destellos y fila de gente."""
import bpy, math
from at_util import node, math_n, link, MB
import at_materials as M


def _group(name, params):
    """Crea grupo GN con entradas expuestas en el panel del modificador."""
    g = bpy.data.node_groups.get(name)
    if g:
        return g, None, None, None
    g = bpy.data.node_groups.new(name, "GeometryNodeTree")
    g.is_modifier = True
    I = g.interface
    I.new_socket("Geometry", in_out="INPUT", socket_type="NodeSocketGeometry")
    for n, t, d in params:
        s = I.new_socket(n, in_out="INPUT", socket_type="NodeSocket" + t)
        if d is not None:
            s.default_value = d
    I.new_socket("Geometry", in_out="OUTPUT", socket_type="NodeSocketGeometry")
    return g, g.nodes.new("NodeGroupInput"), g.nodes.new("NodeGroupOutput"), node(g, "GeometryNodeInputSceneTime").outputs["Seconds"]


def _apply(o, g, **vals):
    md = o.modifiers.new(g.name, "NODES")
    md.node_group = g
    ids = {s.name: s.identifier for s in g.interface.items_tree if s.item_type == "SOCKET" and s.in_out == "INPUT"}
    for k, v in vals.items():
        md[ids[k]] = v
    return md


def _holder(name, col):
    o = bpy.data.objects.new(name, bpy.data.meshes.new(name))
    col.objects.link(o)
    return o


def _vec(t, x=0., y=0., z=0.):
    return node(t, "ShaderNodeCombineXYZ", {0: x, 1: y, 2: z}).outputs[0]


def _rand(t, lo, hi, seed, vec=False):
    n = node(t, "FunctionNodeRandomValue", data_type="FLOAT_VECTOR" if vec else "FLOAT")
    i = 0 if vec else 2
    n.inputs[i].default_value, n.inputs[i + 1].default_value = lo, hi
    n.inputs["Seed"].default_value = seed
    return n.outputs[0 if vec else 1]


def wind(o):
    """Ondea lo que cuelga; lo de arriba se mueve menos por el propio ruido espacial."""
    g, i, out, sec = _group("GN_viento", [("Fuerza", "Float", .10)])
    if i:
        p = node(g, "GeometryNodeInputPosition").outputs[0]
        x = node(g, "ShaderNodeSeparateXYZ", {0: p}).outputs
        ph = math_n(g, "ADD", math_n(g, "MULTIPLY", x[0], 2.2), math_n(g, "MULTIPLY", sec, 3.4))
        s = math_n(g, "MULTIPLY", math_n(g, "SINE", math_n(g, "ADD", ph, math_n(g, "MULTIPLY", x[2], 5.0))), i.outputs["Fuerza"])
        sp = node(g, "GeometryNodeSetPosition", {0: i.outputs[0], "Offset": _vec(g, 0., s, math_n(g, "MULTIPLY", s, .25))})
        g.links.new(sp.outputs[0], out.inputs[0])
    _apply(o, g)


def ribbons(name, col, material, count=7, height=1.1, radius=.28, width=.022, amp=.10, speed=1.6, seed=0, parent=None, loc=(0, 0, 0)):
    """Listones ondulantes: verde = peste, dorado = aroma. Mismo sistema, otro material."""
    g, i, out, sec = _group("GN_listones", [("Cantidad", "Int", 7), ("Alto", "Float", 1.1), ("Radio", "Float", .28), ("Grosor", "Float", .022),
                                            ("Onda", "Float", .1), ("Velocidad", "Float", 1.6), ("Semilla", "Int", 0), ("Material", "Material", None)])
    if i:
        I = i.outputs
        pos = node(g, "ShaderNodeVectorMath", {0: _rand(g, (-1, -1, 0), (1, 1, .55), 0, True), 1: _vec(g, I["Radio"], I["Radio"], 1.)}, operation="MULTIPLY")
        g.links.new(I["Semilla"], pos.inputs[0].links[0].from_node.inputs["Seed"])
        pts = node(g, "GeometryNodePoints", {"Count": I["Cantidad"], "Position": pos.outputs[0]})
        ph = node(g, "GeometryNodeStoreNamedAttribute", {"Geometry": pts.outputs[0], "Name": "ph", "Value": _rand(g, 0., 6.28, 7)}, data_type="FLOAT", domain="POINT")
        ln = node(g, "GeometryNodeCurvePrimitiveLine", {"End": _vec(g, 0., 0., I["Alto"])})
        rs = node(g, "GeometryNodeResampleCurve", {"Curve": ln.outputs[0], "Count": 28}, mode="COUNT")
        sc = _rand(g, .55, 1.15, 3)
        ins = node(g, "GeometryNodeInstanceOnPoints", {"Points": ph.outputs[0], "Instance": rs.outputs[0], "Scale": _vec(g, 1., 1., sc)})
        rl = node(g, "GeometryNodeRealizeInstances", {0: ins.outputs[0]})
        t = node(g, "GeometryNodeSplineParameter").outputs["Factor"]
        pa = node(g, "GeometryNodeInputNamedAttribute", {"Name": "ph"}, data_type="FLOAT").outputs[0]
        arg = math_n(g, "ADD", math_n(g, "SUBTRACT", math_n(g, "MULTIPLY", t, 9.0), math_n(g, "MULTIPLY", sec, math_n(g, "MULTIPLY", I["Velocidad"], 3.0))), pa)
        a = math_n(g, "MULTIPLY", I["Onda"], math_n(g, "ADD", .25, t))
        off = _vec(g, math_n(g, "MULTIPLY", math_n(g, "SINE", arg), a), math_n(g, "MULTIPLY", math_n(g, "COSINE", math_n(g, "MULTIPLY", arg, .8)), a), 0.)
        sp = node(g, "GeometryNodeSetPosition", {0: rl.outputs[0], "Offset": off})
        # grosor y opacidad viajan hacia arriba: nace, sube, se disuelve
        pulse = math_n(g, "FRACT", math_n(g, "ADD", math_n(g, "SUBTRACT", t, math_n(g, "MULTIPLY", sec, .7)), pa))
        fade = math_n(g, "MULTIPLY", math_n(g, "SINE", math_n(g, "MULTIPLY", t, math.pi)), math_n(g, "ADD", .45, math_n(g, "MULTIPLY", math_n(g, "SINE", math_n(g, "MULTIPLY", pulse, math.pi)), .55)))
        st = node(g, "GeometryNodeStoreNamedAttribute", {"Geometry": sp.outputs[0], "Name": "fade", "Value": fade}, data_type="FLOAT", domain="POINT")
        rad = node(g, "GeometryNodeSetCurveRadius", {0: st.outputs[0], "Radius": math_n(g, "MULTIPLY", I["Grosor"], math_n(g, "ADD", .15, fade))})
        pr = node(g, "GeometryNodeCurvePrimitiveCircle", {"Resolution": 10, "Radius": 1.0})
        cm = node(g, "GeometryNodeCurveToMesh", {"Curve": rad.outputs[0], "Profile Curve": pr.outputs[0]})
        if "Scale" in cm.inputs:      # 4.5+: el radio ya no se aplica solo
            r = node(g, "GeometryNodeInputRadius").outputs[0]
            g.links.new(r, cm.inputs["Scale"])
        ss = node(g, "GeometryNodeSetShadeSmooth", {0: cm.outputs[0]})
        sm = node(g, "GeometryNodeSetMaterial", {0: ss.outputs[0], "Material": I["Material"]})
        g.links.new(sm.outputs[0], out.inputs[0])
    o = _holder(name, col)
    _apply(o, g, Cantidad=count, Alto=height, Radio=radius, Grosor=width, Onda=amp, Velocidad=speed, Semilla=seed, Material=material)
    o.parent, o.location = parent, loc
    o.visible_shadow = False
    return o


def stink(name, col, parent=None, loc=(0, 0, .9), **k):
    return ribbons(name, col, M.smoke("M_peste", "peste", 1.1, .8), parent=parent, loc=loc, **{**dict(count=8, height=.95, radius=.30, width=.030, amp=.10), **k})


def aroma(name, col, parent=None, loc=(0, 0, .5), **k):
    return ribbons(name, col, M.smoke("M_aroma", "#ffb84a", 2.0, .34), parent=parent, loc=loc, **{**dict(count=5, height=1.5, radius=.45, width=.011, amp=.20, speed=.7), **k})


def sparkles(name, col, parent=None, loc=(0, 0, 1), count=22, size=(.7, .7, .8), scale=.035):
    g, i, out, sec = _group("GN_destellos", [("Cantidad", "Int", 22), ("Caja", "Vector", (1, 1, 1)), ("Escala", "Float", .035), ("Material", "Material", None)])
    if i:
        I = i.outputs
        rnd = _rand(g, (-1, -1, -1), (1, 1, 1), 2, True)
        pos = node(g, "ShaderNodeVectorMath", {0: rnd, 1: I["Caja"]}, operation="MULTIPLY").outputs[0]
        ph = _rand(g, 0., 1., 5)
        cyc = math_n(g, "FRACT", math_n(g, "ADD", math_n(g, "MULTIPLY", sec, .8), ph))
        up = _vec(g, 0., 0., math_n(g, "MULTIPLY", cyc, .25))
        pts = node(g, "GeometryNodePoints", {"Count": I["Cantidad"], "Position": node(g, "ShaderNodeVectorMath", {0: pos, 1: up}, operation="ADD").outputs[0]})
        # estrella de 4 puntas de cara a cámara (-Y)
        star = node(g, "GeometryNodeCurveStar", {"Points": 4, "Inner Radius": .14, "Outer Radius": 1.0})
        fill = node(g, "GeometryNodeFillCurve", {0: star.outputs[0]})
        rot = node(g, "GeometryNodeTransform", {0: fill.outputs[0], "Rotation": (math.pi / 2, 0, 0)})
        s = math_n(g, "MULTIPLY", math_n(g, "POWER", math_n(g, "SINE", math_n(g, "MULTIPLY", cyc, math.pi)), 2.0), I["Escala"])
        ins = node(g, "GeometryNodeInstanceOnPoints", {"Points": pts.outputs[0], "Instance": rot.outputs[0], "Scale": _vec(g, s, s, s)})
        sm = node(g, "GeometryNodeSetMaterial", {0: ins.outputs[0], "Material": I["Material"]})
        g.links.new(sm.outputs[0], out.inputs[0])
    o = _holder(name, col)
    _apply(o, g, Cantidad=count, Caja=size, Escala=scale, Material=M.plain("#fff0c4", .5, emit=9.))
    o.parent, o.location, o.visible_shadow = parent, loc, False
    return o


def crowd(name, col, path_pts, source, count=16, hop=.07):
    """Fila feliz: instancia una colección de vecinos animados sobre una curva. Cuesta memoria de 6, no de 60."""
    g, i, out, sec = _group("GN_fila", [("Vecinos", "Collection", None), ("Cantidad", "Int", 16), ("Salto", "Float", .07), ("Semilla", "Int", 3)])
    if i:
        I = i.outputs
        rs = node(g, "GeometryNodeResampleCurve", {"Curve": I[0], "Count": I["Cantidad"]}, mode="COUNT")
        ci = node(g, "GeometryNodeCollectionInfo", {0: I["Vecinos"], "Separate Children": True, "Reset Children": True})
        idx = node(g, "GeometryNodeInputIndex").outputs[0]
        al = node(g, "FunctionNodeAlignRotationToVector", {"Vector": node(g, "GeometryNodeInputTangent").outputs[0]}, axis="Y", pivot_axis="Z")
        ins = node(g, "GeometryNodeInstanceOnPoints", {"Points": rs.outputs[0], "Instance": ci.outputs[0], "Pick Instance": True, "Rotation": al.outputs[0]})
        # orden determinista 0,3,1,4,2,5... sin gemelos juntos
        g.links.new(math_n(g, "MULTIPLY", idx, 5.0), ins.inputs["Instance Index"])
        sc = _rand(g, .90, 1.10, 8)
        g.links.new(_vec(g, sc, sc, sc), ins.inputs["Scale"])
        h = math_n(g, "MULTIPLY", math_n(g, "ABSOLUTE", math_n(g, "SINE", math_n(g, "ADD", math_n(g, "MULTIPLY", sec, 6.0), math_n(g, "MULTIPLY", idx, 1.7)))), I["Salto"])
        jx = _rand(g, -.10, .10, 11)
        tr = node(g, "GeometryNodeTranslateInstances", {0: ins.outputs[0], "Translation": _vec(g, jx, 0., h), "Local Space": False})
        ro = node(g, "GeometryNodeRotateInstances", {0: tr.outputs[0], "Rotation": _vec(g, 0., 0., math_n(g, "MULTIPLY", math_n(g, "SINE", math_n(g, "ADD", math_n(g, "MULTIPLY", sec, 2.2), idx)), .22))})
        g.links.new(ro.outputs[0], out.inputs[0])
    cu = bpy.data.curves.new(name, "CURVE")
    cu.dimensions = "3D"
    sp = cu.splines.new("NURBS")
    sp.points.add(len(path_pts) - 1)
    for p, q in zip(sp.points, path_pts):
        p.co = (*q, 1)
    sp.use_endpoint_u, sp.order_u = True, 3
    o = bpy.data.objects.new(name, cu)
    col.objects.link(o)
    _apply(o, g, Vecinos=source, Cantidad=count, Salto=hop)
    return o


def leash(name, col, a, b, sag=.28, mat=None):
    """Correa viva entre dos ganchos (se recalcula sola cuadro a cuadro)."""
    g, i, out, sec = _group("GN_correa", [("A", "Object", None), ("B", "Object", None), ("Comba", "Float", .28), ("Material", "Material", None)])
    if i:
        I = i.outputs
        pa, pb = (node(g, "GeometryNodeObjectInfo", {"Object": I[k]}, transform_space="RELATIVE").outputs["Location"] for k in "AB")
        mid = node(g, "ShaderNodeMix", data_type="VECTOR")
        mid.inputs["Factor"].default_value = .5
        va = [s for s in mid.inputs if s.type == "VECTOR"]
        g.links.new(pa, va[-2]); g.links.new(pb, va[-1])
        res = [o for o in mid.outputs if o.type == "VECTOR"][0]
        m2 = node(g, "ShaderNodeVectorMath", {0: res, 1: _vec(g, 0., 0., I["Comba"])}, operation="SUBTRACT").outputs[0]
        q = node(g, "GeometryNodeCurveQuadraticBezier", {"Resolution": 24, "Start": pa, "Middle": m2, "End": pb})
        cm = node(g, "GeometryNodeCurveToMesh", {0: q.outputs[0], 1: node(g, "GeometryNodeCurvePrimitiveCircle", {"Resolution": 8, "Radius": .011}).outputs[0]})
        sm = node(g, "GeometryNodeSetMaterial", {0: cm.outputs[0], "Material": I["Material"]})
        g.links.new(sm.outputs[0], out.inputs[0])
    o = _holder(name, col)
    _apply(o, g, A=a, B=b, Comba=sag, Material=mat or M.plain("rojo", .5))
    return o
