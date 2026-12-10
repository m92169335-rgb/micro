"""Ícono y pantalla de inicio de Zopilote (atardecer en la sierra + avioneta en silueta)."""
from PIL import Image, ImageDraw, ImageFilter, ImageFont
import math, os
D = os.path.dirname(os.path.abspath(__file__)); S = 1024
def sky(S):
    im = Image.new('RGB', (S, S)); d = ImageDraw.Draw(im)
    top, mid, low = (38, 24, 46), (196, 92, 48), (247, 186, 110)
    for y in range(S):
        t = y / S
        c = [int(top[i] + (mid[i] - top[i]) * min(1, t / .55)) if t < .55 else int(mid[i] + (low[i] - mid[i]) * ((t - .55) / .45)) for i in range(3)]
        d.line([(0, y), (S, y)], fill=tuple(c))
    glow = Image.new('L', (S, S), 0); ImageDraw.Draw(glow).ellipse((350, 520, 690, 860), fill=255); glow = glow.filter(ImageFilter.GaussianBlur(70))
    im = Image.composite(Image.new('RGB', (S, S), (255, 214, 150)), im, glow.point(lambda v: int(v * .75)))
    d = ImageDraw.Draw(im); d.ellipse((440, 600, 600, 760), fill=(255, 236, 196))
    def ridge(base, amp, col, seed):
        pts = [(0, S)] + [(x, base - amp * (.55 * math.sin(x / 170 + seed) + .3 * math.sin(x / 61 + seed * 2) + .15 * math.sin(x / 23 + seed * 3))) for x in range(0, S + 16, 16)] + [(S, S)]
        d.polygon(pts, fill=col)
    ridge(700, 70, (122, 58, 52), 1); ridge(780, 80, (74, 36, 40), 2); ridge(880, 70, (36, 20, 26), 3)
    return im
def plane(d, cx, cy, k, sil=(22, 14, 18)):
    P = lambda pts: [(cx + x * k, cy + y * k) for x, y in pts]
    d.polygon(P([(-250, -18), (250, -30), (252, -14), (-250, 2)]), fill=sil)
    d.polygon(P([(-40, -10), (150, -16), (185, 0), (170, 22), (-40, 30), (-150, 12), (-215, 8), (-215, -4)]), fill=sil)
    d.polygon(P([(-205, -2), (-235, -70), (-200, -70), (-170, 0)]), fill=sil)
    d.polygon(P([(-215, 4), (-150, 0), (-150, 10), (-215, 12)]), fill=sil)
    d.line(P([(30, 30), (60, 68)]), fill=sil, width=int(9 * k)); d.ellipse(P([(48, 58), (76, 86)]), fill=sil)
    d.line(P([(120, 22), (126, 64)]), fill=sil, width=int(8 * k)); d.ellipse(P([(112, 54), (140, 82)]), fill=sil)
    d.line(P([(-30, -14), (-5, 24)]), fill=sil, width=int(6 * k)); d.line(P([(80, -18), (60, 22)]), fill=sil, width=int(6 * k))
    d.ellipse(P([(180, -40), (196, 40)]), fill=sil if len(sil) == 4 else (60, 44, 44))
full = sky(S); plane(ImageDraw.Draw(full), 560, 360, 1.15); full.save(os.path.join(D, 'icon-only.png'))
full.resize((512, 512), Image.LANCZOS).save(os.path.join(D, 'icono_512.png'))
sky(S).save(os.path.join(D, 'icon-background.png'))
fg = Image.new('RGBA', (S, S), (0, 0, 0, 0)); plane(ImageDraw.Draw(fg), 530, 470, .78, (22, 14, 18, 255)); fg.save(os.path.join(D, 'icon-foreground.png'))
# pantalla de inicio: fondo oscuro, ícono redondeado y el nombre
SP = 2732; sp = Image.new('RGB', (SP, SP), (18, 13, 9)); ic = full.resize((560, 560), Image.LANCZOS)
m = Image.new('L', (560, 560), 0); ImageDraw.Draw(m).rounded_rectangle((0, 0, 559, 559), 120, fill=255); sp.paste(ic, ((SP - 560) // 2, SP // 2 - 420), m)
try: f = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 120)
except Exception: f = ImageFont.load_default()
d = ImageDraw.Draw(sp); t = 'Z O P I L O T E'; w = d.textlength(t, font=f); d.text(((SP - w) / 2, SP // 2 + 220), t, font=f, fill=(244, 232, 214))
sp.save(os.path.join(D, 'splash.png')); sp.save(os.path.join(D, 'splash-dark.png'))
print('listo')
