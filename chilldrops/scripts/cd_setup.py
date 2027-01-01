"""Escena: formato, AgX, motores, sol de hora dorada, cámaras con dolly y marcadores de corte."""
import bpy, math
from mathutils import Vector as V
from cd_config import *
from cd_util import lin, node, empty, coll


def _set(o, **kw):
    """Asigna sólo lo que exista en esta versión de Blender (4.2 - 4.5)."""
    for k, v in kw.items():
        if hasattr(o, k):
            try:
                setattr(o, k, v)
            except (TypeError, AttributeError) as e:
                print("aviso:", k, e)


def setup_render(sc, quality="final", engine="CYCLES", f0=1, f1=END):
    pct, spp, noise = QUALITY[quality]
    r = sc.render
    r.resolution_x, r.resolution_y, r.resolution_percentage = W, H, pct
    r.fps, r.fps_base, sc.frame_start, sc.frame_end = FPS, 1.0, f0, f1
    r.use_persistent_data = True
    # Obturador de 180 grados = medio cuadro abierto. START evita "fantasmas" en los cortes.
    r.use_motion_blur, r.motion_blur_shutter = True, .5
    _set(r, motion_blur_position="START")
    v = sc.view_settings
    sc.display_settings.display_device = "sRGB"
    v.view_transform, v.exposure, v.gamma = "AgX", .62, 1.0
    for look in ("AgX - Medium High Contrast", "AgX - Punchy", "None"):
        try:
            v.look = look
            break
        except TypeError:
            pass
    if engine == "EEVEE":
        r.engine = "BLENDER_EEVEE_NEXT"
        e = sc.eevee
        _set(e, taa_render_samples=max(64, spp), use_raytracing=True, use_shadows=True, shadow_ray_count=2, shadow_step_count=8,
             use_fast_gi=True, motion_blur_steps=4, use_volumetric_shadows=False)
    else:
        import addon_utils
        addon_utils.enable("cycles")
        r.engine = "CYCLES"
        c = sc.cycles
        _set(c, samples=spp, use_adaptive_sampling=True, adaptive_threshold=noise, use_denoising=True, denoiser="OPENIMAGEDENOISE",
             max_bounces=8, diffuse_bounces=2 if quality == "preview" else 3, glossy_bounces=3, transmission_bounces=8, transparent_max_bounces=10,
             caustics_reflective=False, caustics_refractive=False, sample_clamp_indirect=4., blur_glossy=.6,
             use_fast_gi=quality != "final", fast_gi_method="REPLACE", ao_bounces_render=1, seed=1)
        c.use_animated_seed = True if hasattr(c, "use_animated_seed") else None
        if sc.world:
            sc.world.light_settings.distance = 3.0
            sc.world.light_settings.ao_factor = .6
        _gpu(sc)
    im = r.image_settings
    im.file_format, im.color_mode, im.color_depth = "PNG", "RGB", "16" if quality == "final" else "8"
    vl = sc.view_layers[0]
    vl.use_pass_mist = vl.use_pass_z = True
    vl.use_pass_cryptomatte_object = vl.use_pass_cryptomatte_asset = True
    vl.pass_cryptomatte_depth = 4


def _gpu(sc):
    """Usa la GPU si hay; si no, CPU. Sin configuración manual."""
    try:
        p = bpy.context.preferences.addons["cycles"].preferences
        for t in ("OPTIX", "CUDA", "HIP", "METAL", "ONEAPI"):
            try:
                p.compute_device_type = t
            except TypeError:
                continue
            p.get_devices()
            if any(d.type == t for d in p.devices):
                for d in p.devices:
                    d.use = d.type == t
                sc.cycles.device = "GPU"
                print("GPU:", t)
                return
        p.compute_device_type = "NONE"
    except Exception as e:
        print("GPU no disponible:", e)
    sc.cycles.device = "CPU"


def light(sc, sun_rot=(58, 0, -38), strength=5.2, warm="#ffc98a"):
    """Hora dorada: sol cálido lateral + cielo degradado; sombras largas pero legibles."""
    c = coll("LUCES")
    s = bpy.data.lights.new("SOL", "SUN")
    s.energy, s.angle, s.color = strength, math.radians(1.6), lin(warm)[:3]
    o = bpy.data.objects.new("SOL", s)
    o.rotation_euler = [math.radians(a) for a in sun_rot]
    c.objects.link(o)
    w = bpy.data.worlds.new("CIELO")
    sc.world = w
    w.use_nodes = True
    t = w.node_tree
    sep = node(t, "ShaderNodeSeparateXYZ", {0: node(t, "ShaderNodeTexCoord").outputs["Generated"]})
    rp = node(t, "ShaderNodeValToRGB", {0: sep.outputs["Z"]})
    e = rp.color_ramp.elements
    e[0].position, e[0].color = 0., lin("#f7c795")
    e[1].position, e[1].color = .85, lin("#3f83c4")
    for p, h in ((.10, "#f6d9b4"), (.30, "#a5cbe2"), (.55, "#62a3d6")):
        e.new(p).color = lin(h)
    bg = t.nodes["Background"]
    t.links.new(rp.outputs[0], bg.inputs[0])
    bg.inputs[1].default_value = .95
    w.mist_settings.start, w.mist_settings.depth = 9, 70
    return o


def area(name, loc, target, size, power, color="#ffd9a8"):
    l = bpy.data.lights.new(name, "AREA")
    l.energy, l.size, l.color = power, size, lin(color)[:3]
    o = bpy.data.objects.new(name, l)
    o.location = loc
    o.rotation_euler = (V(target) - V(loc)).to_track_quat("-Z", "Y").to_euler()
    coll("LUCES").objects.link(o)
    return o


def interp(act, mode="BEZIER", easing="AUTO"):
    for fc in act.fcurves:
        for k in fc.keyframe_points:
            k.interpolation, k.easing = mode, easing


def cameras(sc, scenes=(1, 2, 3, 4, 5, 6)):
    """Un rig por corte: DOLLY (riel animado + cámara en mano) -> cámara con Track To -> MIRA (también es el foco).
    Los marcadores enlazados hacen el cambio de cámara automático en el cuadro exacto."""
    col = coll("CAMARAS")
    for n in scenes:
        for name, f0, f1, lens, p0, p1, t0, t1, fst, hand in CAMS[n]:
            dolly, aim = empty(f"DOLLY_{name}", p0, col, .3, "CUBE"), empty(f"MIRA_{name}", t0, col, .12, "SPHERE")
            for o, a, b in ((dolly, p0, p1), (aim, t0, t1)):
                o.location = a; o.keyframe_insert("location", frame=f0)
                o.location = b; o.keyframe_insert("location", frame=f1)
                interp(o.animation_data.action, "SINE", "EASE_IN_OUT" if n == 6 else "EASE_OUT")
            if hand:
                for i, fc in enumerate(dolly.animation_data.action.fcurves):
                    nz = fc.modifiers.new("NOISE")
                    nz.scale, nz.strength, nz.phase, nz.depth = 26, hand, 13.7 * i + f0, 1
            cd = bpy.data.cameras.new("CAM_" + name)
            cam = bpy.data.objects.new("CAM_" + name, cd)
            col.objects.link(cam)
            cam.parent = dolly
            tk = cam.constraints.new("TRACK_TO")
            tk.target, tk.track_axis, tk.up_axis = aim, "TRACK_NEGATIVE_Z", "UP_Y"
            cd.lens, cd.sensor_width, cd.clip_end = lens, 36, 200
            cd.dof.use_dof, cd.dof.focus_object, cd.dof.aperture_fstop = True, aim, fst / 4  # mundo ~4x un plató de juguete
            cd.dof.aperture_blades = 7
            cd.show_composition_thirds = True
            m = sc.timeline_markers.new(name, frame=f0)
            m.camera = cam
            if sc.camera is None:
                sc.camera = cam
