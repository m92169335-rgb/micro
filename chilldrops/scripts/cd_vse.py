"""Montaje final en el Video Sequence Editor: cuadros + subtítulos + audio -> MP4 H.264 o MOV ProRes.
  blender -b --python scripts/cd_vse.py -- --calidad final --formato h264
  blender -b --python scripts/cd_vse.py -- --calidad preview --paso 2 --formato h264"""
import sys, os, argparse, glob, re
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy, blf
from cd_config import *
from cd_util import reset


def srgb(key):           # el VSE trabaja en sRGB, no en lineal
    c = PAL[key]
    return tuple(int(c[i:i + 2], 16) / 255 for i in (1, 3, 5)) + (1.,)


def captions(ed, sc, k, ch0):
    path = next(iter(sorted(glob.glob(os.path.join(FONTS, "*.ttf")))), None)
    font = bpy.data.fonts.load(path) if path else None
    fid = blf.load(path) if path else 0
    size = 98
    blf.size(fid, size)
    strips = ed.strips if hasattr(ed, "strips") else ed.sequences
    for f0, f1, text, color in CAPTIONS:
        # '*' alterna resaltado; cada palabra es una tira: se reordena o recolorea a mano
        words, hot = [], False
        for w in text.split():
            a = hot or w.startswith("*")
            hot = a and not re.search(r"\*\W*$", w[1:] if w.startswith("*") else w)
            words.append((w.replace("*", ""), a))
        for i, (w, _) in enumerate(words):     # '¡*X*!' también cuenta
            words[i] = (w, words[i][1] or ("*" in text.split()[i]))
        gap = blf.dimensions(fid, "n n")[0] - 2 * blf.dimensions(fid, "n")[0]
        ws = [blf.dimensions(fid, w)[0] for w, _ in words]
        total = sum(ws) + gap * (len(ws) - 1)
        fit = min(1., W * .84 / total)         # márgenes seguros de TikTok
        x = W / 2 - total * fit / 2
        for i, ((w, hi), wd) in enumerate(zip(words, ws)):
            s = strips.new_effect(name=f"TXT_{f0}_{i}", type="TEXT", channel=ch0 + i, frame_start=f0, frame_end=f1 + 1)
            s.text, s.blend_type = w, "ALPHA_OVER"
            if font:
                s.font = font
            s.color = srgb(color) if hi else (1, 1, 1, 1)
            for p in ("anchor_x", "align_x", "alignment_x"):
                if hasattr(s, p):
                    try:
                        setattr(s, p, "CENTER")
                    except TypeError:
                        pass
            for p in ("anchor_y", "align_y"):
                if hasattr(s, p):
                    try:
                        setattr(s, p, "CENTER")
                    except TypeError:
                        pass
            s.location = ((x + wd * fit / 2) / W, .27)
            x += (wd + gap) * fit
            s.use_outline, s.outline_color, s.outline_width = True, (.012, .008, .01, 1), .09
            s.use_shadow, s.shadow_color = True, (0, 0, 0, .55)
            if hasattr(s, "shadow_offset"):
                s.shadow_offset, s.shadow_blur = .05, .12
            d = i * 2                          # entrada palabra por palabra, con rebote
            for f, m in ((f0 + d - 1, .02), (f0 + d, .55), (f0 + d + 2, 1.14), (f0 + d + 5, 1.)):
                if f >= f0 - 1:
                    s.font_size = size * fit * k * m
                    s.keyframe_insert("font_size", frame=f)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--calidad", default="final", choices=QUALITY)
    ap.add_argument("--cuadros-dir"); ap.add_argument("--paso", type=int, default=1)
    ap.add_argument("--formato", default="h264", choices=("h264", "prores"))
    ap.add_argument("--sin-texto", action="store_true"); ap.add_argument("--rango"); ap.add_argument("--salida")
    a = ap.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else sys.argv[1:])
    src = a.cuadros_dir or os.path.join(RENDERS, a.calidad)
    sc = reset()
    sc.name = "MASTER"
    r = sc.render
    pct = QUALITY[a.calidad][0]
    r.resolution_x, r.resolution_y, r.resolution_percentage = W // 2 if pct < 100 else W, H // 2 if pct < 100 else H, 100
    k = r.resolution_x / W
    r.fps, sc.frame_start, sc.frame_end = FPS, 1, END
    if a.rango:
        sc.frame_start, sc.frame_end = map(int, a.rango.split("-"))
    sc.view_settings.view_transform = "Standard"     # AgX YA está horneado en los PNG
    sc.sequencer_colorspace_settings.name = "sRGB"
    ed = sc.sequence_editor_create()
    strips = ed.strips if hasattr(ed, "strips") else ed.sequences
    for n, (f0, f1) in TIMELINE.items():
        last, names = None, []
        for f in range(f0, f1 + 1):
            p = f"f_{f:04d}.png"
            if os.path.exists(os.path.join(src, p)):
                last = p
            names.append(last)
        if not any(names):
            print(f"FALTA sc{n:02d}"); continue
        first = next(x for x in names if x)
        names = [x or first for x in names]
        s = strips.new_image(f"SC{n:02d}", os.path.join(src, names[0]), 1, f0, fit_method="FIT")
        for x in names[1:]:
            s.elements.append(x)
        s.frame_final_duration = len(names)
    if not a.sin_texto:
        captions(ed, sc, k, 3)
    # audio opcional: audio/voz.wav, musica.wav y efectos con cuadro en el nombre: fx_0093_fuchi.wav
    ch = 20
    for p in sorted(glob.glob(os.path.join(AUDIO, "*.*"))):
        b = os.path.basename(p).lower()
        if b.endswith((".wav", ".mp3", ".ogg", ".flac", ".m4a")):
            m = re.match(r"fx_(\d+)", b)
            s = strips.new_sound(b, p, ch, int(m.group(1)) if m else 1)
            s.volume, ch = (.32 if b.startswith("musica") else 1.), ch + 1
    os.makedirs(OUT, exist_ok=True)
    im, ff = r.image_settings, r.ffmpeg
    if hasattr(im, "media_type"):
        im.media_type = "VIDEO"
    im.file_format = "FFMPEG"
    ext = "mp4"
    if a.formato == "prores":
        ext, ff.format = "mov", "QUICKTIME"
        try:
            ff.codec = "PRORES"
            ff.ffmpeg_prores_profile = "422_HQ"
        except (TypeError, AttributeError):     # 4.2/4.3 sin ProRes: DNxHR equivalente para máster
            ff.codec = "DNXHD"
        ff.audio_codec = "PCM"
    else:
        ff.format, ff.codec, ff.constant_rate_factor, ff.ffmpeg_preset = "MPEG4", "H264", "HIGH", "GOOD"
        ff.gopsize, ff.audio_codec, ff.audio_bitrate = 24, "AAC", 256
    r.use_file_extension = False
    r.filepath = a.salida or os.path.join(OUT, f"chilldrops_{a.calidad}.{ext}")
    r.use_sequencer, r.use_compositing = True, False
    bpy.context.preferences.filepaths.save_version = 0
    os.makedirs(SHOTS, exist_ok=True)
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(SHOTS, "master_vse.blend"), compress=True)
    bpy.ops.render.render(animation=True)
    print("VIDEO", r.filepath)


main()
