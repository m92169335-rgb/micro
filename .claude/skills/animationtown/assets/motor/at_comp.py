"""Compositor: fusión de foto real + logo, separación por Cryptomatte, niebla, halo, grano."""
import bpy, os, glob
from bpy_extras.object_utils import world_to_camera_view as w2c
from mathutils import Vector as V
from config import *
from at_util import lin, node


def _in(n, **kw):
    """Asigna por propiedad o por socket: el API de Glare/máscaras cambió entre 4.2 y 4.5."""
    for k, v in kw.items():
        sock = next((s for s in n.inputs if s.name.lower().replace(" ", "_") == k), None)
        try:
            if sock:
                sock.default_value = v
            elif hasattr(n, k):
                setattr(n, k, v)
        except (TypeError, ValueError):
            pass


def real_asset(stem):
    f = [p for e in ("png", "exr", "tif", "webp") for p in glob.glob(os.path.join(REAL, f"{stem}.{e}"))]
    return f[0] if f else None


def build(sc, scene_no, exr_dir=None, photo=None, logo=None):
    sc.use_nodes = True
    t = sc.node_tree
    t.nodes.clear()
    L = t.links.new
    rl = node(t, "CompositorNodeRLayers")
    img = rl.outputs["Image"]
    # 1) Cryptomatte: los héroes se separan del fondo con una pizca de luz (sin rotoscopiar)
    ids = [o.name for o in sc.objects if o.type == "MESH" and any(h in o.name for h in HEROES)]
    if ids:
        cm = node(t, "CompositorNodeCryptomatteV2", {"Image": img}, name="CRYPTO_heroes", source="RENDER", scene=sc)
        try:
            cm.layer_name = sc.view_layers[0].name + ".CryptoObject"
        except TypeError:
            pass
        cm.matte_id = ",".join(ids)
        ex = node(t, "CompositorNodeExposure", {"Image": img, "Exposure": .16})
        mx = node(t, "CompositorNodeMixRGB", {0: cm.outputs["Matte"], 1: img, 2: ex.outputs[0]})
        img = mx.outputs[0]
    # 2) Aire: niebla cálida sutil con el pase Mist
    if scene_no != PRODUCTO:
        f = node(t, "CompositorNodeMath", {0: rl.outputs["Mist"], 1: .13}, operation="MULTIPLY")
        img = node(t, "CompositorNodeMixRGB", {0: f.outputs[0], 1: img, 2: lin("#ffdcb0")}).outputs[0]
    # 3) FOTO REAL del decant en HOOK_FOTO
    photo = photo or real_asset("decant")
    if scene_no == PRODUCTO and photo:
        img = _photo(sc, t, img, photo)
    # 4) Halo de lente, grado de color, viñeta, grano (TODO afecta también a la foto: la integra)
    g = node(t, "CompositorNodeGlare", {"Image": img})
    try:
        g.glare_type = "BLOOM"
    except TypeError:
        g.glare_type = "FOG_GLOW"
    _in(g, quality="MEDIUM", threshold=1.4, mix=-.75, size=7, strength=.28)
    if "Size" in g.inputs:
        g.inputs["Size"].default_value = .5
    cb = node(t, "CompositorNodeColorBalance", {"Image": g.outputs[0]}, correction_method="LIFT_GAMMA_GAIN")
    _in(cb, lift=(.985, .985, 1.02), gamma=(1.01, 1., .985), gain=(1.03, 1.0, .965))
    img = cb.outputs["Image"]
    em = node(t, "CompositorNodeEllipseMask")
    _in(em, mask_width=1.05, mask_height=1.05, width=1.05, height=1.05)
    if "Size" in em.inputs:
        em.inputs["Size"].default_value = (1.05, 1.05)
    bl = node(t, "CompositorNodeBlur", {"Image": em.outputs[0]})
    k = sc.render.resolution_percentage / 100
    _in(bl, filter_type="FAST_GAUSS", size_x=int(330 * k), size_y=int(330 * k))
    if bl.inputs["Size"].type == "VECTOR":
        bl.inputs["Size"].default_value = (330 * k, 330 * k)
    vg = node(t, "CompositorNodeMapRange", {0: bl.outputs[0], 1: 0., 2: 1., 3: .82, 4: 1.0})
    img = node(t, "CompositorNodeMixRGB", {0: 1., 1: img, 2: vg.outputs[0]}, blend_type="MULTIPLY").outputs[0]
    tx = bpy.data.textures.get("GRANO") or bpy.data.textures.new("GRANO", "NOISE")
    gr = node(t, "CompositorNodeTexture", texture=tx)
    img = node(t, "CompositorNodeMixRGB", {0: .035, 1: img, 2: gr.outputs["Value"]}, blend_type="OVERLAY").outputs[0]
    # 5) LOGO OFICIAL: después del grano y sin AgX encima => color de marca intacto
    logo = logo or real_asset("logo")
    if scene_no == PRODUCTO and logo:
        img = _logo(sc, t, img, logo)
    co = node(t, "CompositorNodeComposite")
    L(img, co.inputs[0])
    if exr_dir:
        fo = node(t, "CompositorNodeOutputFile", base_path=os.path.join(exr_dir, f"sc{scene_no:02d}_"))
        fo.format.file_format, fo.format.color_depth = "OPEN_EXR_MULTILAYER", "16"
        for p in ("Image", "Mist", "Depth", "CryptoObject00", "CryptoObject01"):
            if p in rl.outputs and rl.outputs[p].enabled:
                if p != "Image":
                    fo.file_slots.new(p)
                L(rl.outputs[p], fo.inputs[p])


def _track(sc, a, b, frames):
    """Proyecta los ganchos 3D a píxeles: la foto queda pegada al pedestal aunque la cámara se mueva."""
    k, out = sc.render.resolution_percentage / 100, []
    for f in frames:
        sc.frame_set(f)
        cam = next((m.camera for m in sorted(sc.timeline_markers, key=lambda m: -m.frame) if m.frame <= f and m.camera), sc.camera)
        pa, pb = (w2c(sc, cam, bpy.data.objects[n].matrix_world.translation) for n in (a, b))
        out.append((f, (pa.x - .5) * W * k, (pa.y - .5) * H * k, (pb.y - pa.y) * H * k))
    return out


def _image(t, path):
    im = bpy.data.images.load(path, check_existing=True)
    im.alpha_mode = "STRAIGHT"
    return im, node(t, "CompositorNodeImage", image=im)


def _photo(sc, t, img, path):
    im, n = _image(t, path)
    # El frasco 3D del centro cede su lugar: invisible a cámara, pero SIGUE dando sombra y reflejo reales
    inst = bpy.data.objects.get("DECANT_HEROE")
    if inst and not inst.hide_render:
        inst.hide_render = True
        for o in inst.instance_collection.objects:
            if o.type == "MESH" and not o.hide_render:
                c = o.copy()
                c.parent, c.matrix_world = inst, inst.matrix_world @ o.matrix_world
                c.visible_camera = False
                sc.collection.objects.link(c)
    # temperatura (foto de estudio ~5500K -> set ~4300K), exposición y desenfoque de la foto
    cc = node(t, "CompositorNodeColorBalance", {"Image": n.outputs["Image"]}, name="FOTO_temperatura", correction_method="LIFT_GAMMA_GAIN")
    _in(cc, lift=(1.0, .99, .975), gamma=(1.02, 1., .97), gain=(1.08, 1.0, .86))
    ex = node(t, "CompositorNodeExposure", {"Image": cc.outputs["Image"], "Exposure": .1}, name="FOTO_exposicion")
    tr = node(t, "CompositorNodeTransform", {"Image": ex.outputs[0]}, name="FOTO_posicion")
    f0, f1 = TIMELINE[PRODUCTO]
    for f, x, y, h in _track(sc, "HOOK_FOTO", "HOOK_FOTO_TOPE", sorted({*range(f0, f1 + 1, 6), f1})):
        s = h / im.size[1]
        for nm, v in (("X", x), ("Y", y + h / 2), ("Scale", s)):
            tr.inputs[nm].default_value = v
            tr.inputs[nm].keyframe_insert("default_value", frame=f)
    bl = node(t, "CompositorNodeBlur", {"Image": tr.outputs[0]}, name="FOTO_desenfoque")
    _in(bl, filter_type="GAUSS", size_x=1, size_y=1)
    return node(t, "CompositorNodeAlphaOver", {1: img, 2: bl.outputs[0]}).outputs[0]


def _logo(sc, t, img, path):
    im, n = _image(t, path)
    k = sc.render.resolution_percentage / 100
    f0 = TIMELINE[PRODUCTO][0]
    s = W * k * .62 / im.size[0]
    tr = node(t, "CompositorNodeTransform", {"Image": n.outputs[0], "Y": H * k * .235}, name="LOGO_posicion")
    for f, m in ((f0 + 30, .86), (f0 + 46, 1.03), (f0 + 54, 1.)):
        tr.inputs["Scale"].default_value = s * m
        tr.inputs["Scale"].keyframe_insert("default_value", frame=f)
    ov = node(t, "CompositorNodeAlphaOver", {1: img, 2: tr.outputs[0]}, name="LOGO")
    for f, v in ((f0 + 30, 0.), (f0 + 44, 1.)):
        ov.inputs[0].default_value = v
        ov.inputs[0].keyframe_insert("default_value", frame=f)
    return ov.outputs[0]
