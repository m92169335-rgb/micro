"""Materiales procedurales (Principled BSDF de Blender 4.x). Sin texturas externas ni etiquetas."""
import bpy, math
from cd_util import lin, node, math_n, link


def _base(name):
    m = bpy.data.materials.get(name)
    if m:
        return m, None, None, None
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    t = m.node_tree
    return m, t, t.nodes["Principled BSDF"], t.nodes["Material Output"]


def _rest(t, scale):
    a = node(t, "ShaderNodeAttribute", attribute_name="rest")
    s = node(t, "ShaderNodeVectorMath", {0: a.outputs["Vector"]}, operation="MULTIPLY")
    s.inputs[1].default_value = scale if hasattr(scale, "__len__") else (scale,) * 3
    return s.outputs[0]


def _bump(t, b, h, strength=.3, dist=.01):
    n = node(t, "ShaderNodeBump", {"Height": h, "Strength": strength, "Distance": dist})
    t.links.new(n.outputs[0], b.inputs["Normal"])


def _vary(t, b, color, vec, amt=.12):
    """Variación orgánica del color: evita el look plástico de CG básico."""
    n = node(t, "ShaderNodeTexNoise", {"Vector": vec, "Scale": 1.0, "Detail": 4.0})
    c = lin(color)
    mix = node(t, "ShaderNodeMix", data_type="RGBA")
    mix.inputs["Factor"].default_value = .5
    t.links.new(n.outputs["Fac"], mix.inputs["Factor"])
    mix.inputs["A"].default_value = tuple(x * (1 - amt) for x in c[:3]) + (1,)
    mix.inputs["B"].default_value = tuple(min(1, x * (1 + amt)) for x in c[:3]) + (1,)
    t.links.new(mix.outputs["Result"], b.inputs["Base Color"])
    return n


def plain(color, rough=.5, metal=0., coat=0., emit=0.):
    m, t, b, _ = _base(f"M_{color}_{rough}_{metal}_{coat}_{emit}")
    if t:
        b.inputs["Base Color"].default_value = lin(color)
        b.inputs["Roughness"].default_value = rough
        b.inputs["Metallic"].default_value = metal
        b.inputs["Coat Weight"].default_value = coat
        if emit:
            b.inputs["Emission Color"].default_value = lin(color)
            b.inputs["Emission Strength"].default_value = emit
    return m


def skin(color):
    m, t, b, _ = _base(f"M_piel_{color}")
    if t:
        _vary(t, b, color, _rest(t, 6), .06)
        b.inputs["Roughness"].default_value = .46
        b.inputs["Subsurface Weight"].default_value = .18
        b.inputs["Subsurface Radius"].default_value = (.06, .022, .012)
        b.inputs["Sheen Weight"].default_value = .08
    return m


def knit(color, f=26):
    """Punto de tejido en V (relieve real con luz rasante)."""
    m, t, b, _ = _base(f"M_tejido_{color}_{f}")
    if t:
        vec = _rest(t, 1)
        sx = node(t, "ShaderNodeSeparateXYZ", {0: vec}).outputs
        u = math_n(t, "MULTIPLY", math_n(t, "ADD", sx[0], sx[1]), f)
        tri = math_n(t, "PINGPONG", u, .5)                       # zigzag de columnas
        ph = math_n(t, "ADD", math_n(t, "MULTIPLY", sx[2], f * 1.1), math_n(t, "MULTIPLY", tri, 1.3))
        row = math_n(t, "ABSOLUTE", math_n(t, "SINE", math_n(t, "MULTIPLY", ph, math.pi)))
        col = math_n(t, "POWER", math_n(t, "ABSOLUTE", math_n(t, "SINE", math_n(t, "MULTIPLY", u, 2 * math.pi))), .4)
        _bump(t, b, math_n(t, "MULTIPLY", row, col), .55, .012)
        _vary(t, b, color, _rest(t, 5), .12)
        b.inputs["Roughness"].default_value = .85
        b.inputs["Sheen Weight"].default_value = .35
    return m


def cloth(color, f=260, sheen=.25, rough=.75, wrinkle=.25):
    m, t, b, _ = _base(f"M_tela_{color}_{f}_{rough}")
    if t:
        _vary(t, b, color, _rest(t, 5), .1)
        w = node(t, "ShaderNodeTexNoise", {"Vector": _rest(t, (5, 5, 11)), "Scale": 1.0, "Detail": 2.0, "Distortion": .8})
        g = node(t, "ShaderNodeTexNoise", {"Vector": _rest(t, f), "Scale": 1.0, "Detail": 1.0})
        h = math_n(t, "ADD", math_n(t, "MULTIPLY", w.outputs["Fac"], 1.6), math_n(t, "MULTIPLY", g.outputs["Fac"], .25))
        _bump(t, b, h, wrinkle, .03)
        b.inputs["Roughness"].default_value = rough
        b.inputs["Sheen Weight"].default_value = sheen
    return m


def hair(color, rough=.36):
    m, t, b, _ = _base(f"M_pelo_{color}")
    if t:
        b.inputs["Base Color"].default_value = lin(color)
        n = node(t, "ShaderNodeTexNoise", {"Vector": _rest(t, (70, 9, 30)), "Scale": 1.0, "Detail": 2.0})
        _bump(t, b, n.outputs["Fac"], .35, .012)
        b.inputs["Roughness"].default_value = rough
        b.inputs["Coat Weight"].default_value = .25
    return m


def stucco(color):
    m, t, b, _ = _base(f"M_estuco_{color}")
    if t:
        n = _vary(t, b, color, _rest(t, (.9, .9, .5)), .16)
        g = node(t, "ShaderNodeTexNoise", {"Vector": _rest(t, 9), "Scale": 1.0, "Detail": 6.0})
        _bump(t, b, math_n(t, "ADD", g.outputs["Fac"], n.outputs["Fac"]), .35, .04)
        b.inputs["Roughness"].default_value = .9
    return m


def stone(color, per_island=True):
    m, t, b, _ = _base(f"M_piedra_{color}")
    if t:
        geo = node(t, "ShaderNodeNewGeometry")
        c = lin(color)
        ramp = node(t, "ShaderNodeValToRGB", {0: geo.outputs["Random Per Island"]})
        ramp.color_ramp.elements[0].color = tuple(x * .72 for x in c[:3]) + (1,)
        ramp.color_ramp.elements[1].color = tuple(min(1, x * 1.18) for x in c[:3]) + (1,)
        n = node(t, "ShaderNodeTexNoise", {"Vector": _rest(t, 7), "Scale": 1.0, "Detail": 7.0})
        mix = node(t, "ShaderNodeMix", data_type="RGBA", blend_type="MULTIPLY")
        mix.inputs["Factor"].default_value = .35
        t.links.new(ramp.outputs[0], mix.inputs["A"])
        t.links.new(n.outputs["Fac"], mix.inputs["B"])
        t.links.new(mix.outputs["Result"], b.inputs["Base Color"])
        _bump(t, b, n.outputs["Fac"], .4, .03)
        b.inputs["Roughness"].default_value = .78
    return m


def travertine():
    """Travertino: vetas horizontales + poros."""
    m, t, b, _ = _base("M_travertino")
    if t:
        v = node(t, "ShaderNodeTexNoise", {"Vector": _rest(t, (1.1, 1.1, 11)), "Scale": 1.0, "Detail": 6.0, "Distortion": .5})
        r = node(t, "ShaderNodeValToRGB", {0: v.outputs["Fac"]})
        e = r.color_ramp.elements
        e[0].position, e[1].position = .3, .72
        e[0].color, e[1].color = lin("#b98f62"), lin("#f3e2c6")
        r.color_ramp.elements.new(.5).color = lin("#e2c59d")
        t.links.new(r.outputs[0], b.inputs["Base Color"])
        p = node(t, "ShaderNodeTexNoise", {"Vector": _rest(t, (16, 16, 60)), "Scale": 1.0, "Detail": 3.0})
        pits = node(t, "ShaderNodeMapRange", {0: p.outputs["Fac"], 1: .30, 2: .42})
        _bump(t, b, pits.outputs[0], .7, .02)
        b.inputs["Roughness"].default_value = .42
    return m


def glass(name="M_vidrio", color="#ffffff", ior=1.474, rough=0.):
    """Borosilicato IOR 1.474. Las sombras dejan pasar luz (sin esperar cáusticas ruidosas)."""
    m, t, b, o = _base(name)
    if t:
        b.inputs["Base Color"].default_value = lin(color)
        b.inputs["Transmission Weight"].default_value = 1
        b.inputs["IOR"].default_value = ior
        b.inputs["Roughness"].default_value = rough
        lp = node(t, "ShaderNodeLightPath")
        c = lin(color)
        tr = node(t, "ShaderNodeBsdfTransparent", {0: tuple(.9 * x for x in c[:3]) + (1,)})
        mx = node(t, "ShaderNodeMixShader", {0: lp.outputs["Is Shadow Ray"]})
        t.links.new(b.outputs[0], mx.inputs[1])
        t.links.new(tr.outputs[0], mx.inputs[2])
        t.links.new(mx.outputs[0], o.inputs[0])
        m.use_raytrace_refraction = True  # EEVEE Next
    return m


def smoke(name, color, strength=1.2, alpha=.6):
    """Peste / aroma: emisión suave que se desvanece en los bordes y a lo largo de la curva."""
    m, t, b, o = _base(name)
    if t:
        t.nodes.remove(b)
        em = node(t, "ShaderNodeEmission", {0: lin(color), 1: strength})
        tr = node(t, "ShaderNodeBsdfTransparent")
        lw = node(t, "ShaderNodeLayerWeight", {0: .35})
        fa = node(t, "ShaderNodeAttribute", attribute_name="fade")
        a = math_n(t, "MULTIPLY", math_n(t, "SUBTRACT", 1.0, lw.outputs["Facing"]), math_n(t, "MULTIPLY", fa.outputs["Fac"], alpha))
        mx = node(t, "ShaderNodeMixShader", {0: a})
        t.links.new(tr.outputs[0], mx.inputs[1])
        t.links.new(em.outputs[0], mx.inputs[2])
        t.links.new(mx.outputs[0], o.inputs[0])
        m.surface_render_method = "BLENDED"
    return m
