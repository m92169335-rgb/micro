"""Arma las pantallas de muestra con las piezas de Blender y las escenas del juego. uso: python3 pantallas.py carpeta fuentes fotos -> carpeta/*.html"""
import sys, json, base64, os, random, math
S, FU, FO = sys.argv[1:4]
u = lambda p, t=None: f"data:{t or ('image/png' if p.endswith('png') else 'image/webp' if p.endswith('webp') else 'image/jpeg')};base64," + base64.b64encode(open(p, 'rb').read()).decode()
P = lambda n: u(f'{S}/{n}.png'); F = lambda n: u(f'{S}/e_{n}.jpg'); W = lambda n: u(f'{FO}/{n}.webp')
fuente = lambda n, pa, w: f"@font-face{{font-family:{n};font-weight:{w};src:url({u(FU + '/' + pa, 'font/woff2')})}}"
CSS = fuente('Mar', 'marcellus/files/marcellus-latin-400-normal.woff2', 400) + ''.join(fuente('Fig', f'figtree/files/figtree-latin-{w}-normal.woff2', w) for w in (400, 500, 600)) + """
*{box-sizing:border-box;margin:0}body{width:1600px;height:900px;overflow:hidden;position:relative;background:#0d0b0a;font:500 21px Fig;color:#f4efe6}.f{position:absolute;inset:0;background-size:cover}.a{position:absolute}.t{font-family:Mar;font-weight:400}.pz{position:absolute;background-size:100% 100%;display:flex;align-items:center;color:#1b2233;filter:drop-shadow(0 10px 18px #0009)}svg{overflow:visible}"""
def pag(n, c, css=''): open(f'{S}/{n}.html', 'w').write(f'<!doctype html><meta charset=utf8><style>{CSS}{css}</style>{c}')
gota = lambda x, y, r, o=1, a=0: f'<g transform="translate({x:.1f} {y:.1f}) rotate({a:.0f}) scale({r:.2f})" opacity="{o:.2f}"><circle r="2.9" fill="#4fe0ff" opacity=".20"/><path d="M0-1.75C.55-.8 1 -.25 1 .35A1 1 0 0 1-1 .35C-1-.25-.55-.8 0-1.75Z" fill="url(#g)"/><circle cx="-.34" cy=".15" r=".24" fill="#fff" opacity=".95"/></g>'
DEF = '<defs><radialGradient id="g" cx=".38" cy=".6" r=".75"><stop offset="0" stop-color="#d9fbff"/><stop offset=".45" stop-color="#4fd6f2"/><stop offset="1" stop-color="#0b7fa6"/></radialGradient><filter id="b"><feGaussianBlur stdDeviation="9"/></filter></defs>'
def tecla(k): return f'<b style="display:inline-grid;place-items:center;min-width:40px;height:40px;border-radius:10px;border:2px solid #b98230;font:600 21px Fig;color:#1b2233">{k}</b>'
# 1. jugando: el tanque es la vida, el hilo de gotas es el camino
R = random.Random(4); B = [(592, 520), (980, 760), (640, 392), (912, 352)]; bz = lambda t, k: sum(c * B[i][k] for i, c in enumerate([(1 - t) ** 3, 3 * t * (1 - t) ** 2, 3 * t * t * (1 - t), t ** 3])); q = [(bz(t, 0), bz(t, 1), 2.3 + 17 * t ** 2.2) for t in [i / 40 for i in range(1, 41)]]; hilo = 'M' + ' L'.join(f'{x},{y}' for x, y, _ in q)
gs = ''.join(gota(x + R.uniform(-9, 9) * 3 / d, y + R.uniform(-9, 9) * 3 / d, min(12, 32 / d) * R.uniform(.45, 1.15), 1, R.uniform(-25, 25)) for x, y, d in q)
pag('p1', f'''<div class=f style="background-image:url({F('juego')})"></div><div class=f style="background:radial-gradient(90% 90% at 50% 45%,#0000 60%,#000a)"></div>
<svg class=a style="inset:0" width=1600 height=900>{DEF}<path d="{hilo}" fill=none stroke="#5fe6ff" stroke-width=10 opacity=.35 filter="url(#b)"/><path d="{hilo}" fill=none stroke="#c9f8ff" stroke-width=1.6 opacity=.55 />{gs}</svg>
<div class=pz style="left:1040px;top:236px;width:392px;height:92px;background-image:url({P('placa_chica')});padding-left:30px;gap:16px;font:600 23px Fig">{tecla('E')}Hablar con Lin</div>
<div class="a t" style="left:0;right:0;bottom:46px;text-align:center;font-size:33px;text-shadow:0 2px 16px #000">Sigue el agua hasta la torre blanca</div>''')
# 2. peligro
def raya(x, y, a, L, r, R):
    o = []; pts = [(x, y)]; d = a
    while L > 0:
        p = R.uniform(14, 40); d += R.uniform(-.6, .6); d += (a - d) * .3; x += math.cos(d) * p; y += math.sin(d) * p; L -= p; pts.append((x, y))
        if R.random() < .24 and r > 1.2: o += raya(x, y, d + R.choice([-1, 1]) * R.uniform(.5, 1), L * .55, r * .6, R)
    n = len(pts); return o + [f'<path d="M{pts[i][0]:.0f},{pts[i][1]:.0f}L{pts[i+1][0]:.0f},{pts[i+1][1]:.0f}" stroke-width="{r * (1 - i / n) + .5:.1f}"/>' for i in range(n - 1)]
R = random.Random(8); C = ''.join(''.join(raya(x, y, math.atan2(450 - y, 800 - x) + R.uniform(-.3, .3), R.uniform(130, 330), 5, R)) for x, y in [(0, 70), (0, 420), (0, 800), (1600, 120), (1600, 520), (1600, 850), (260, 0), (1300, 0), (900, 900), (1250, 900), (330, 900)])
pag('p2', f'''<div class=f style="background-image:url({F('peligro')});filter:saturate(.75)"></div><div class=f style="background:radial-gradient(75% 80% at 50% 48%,#0000 45%,#7a0c0480 90%,#4a0502c0)"></div><svg class=a style="inset:0" width=1600 height=900><g fill=none stroke-linecap=round stroke="#2a0502" transform="translate(2 3)">{C}</g><g fill=none stroke-linecap=round stroke="#ff5a35">{C}</g></svg>
<svg class=a style="left:488px;top:425px" width=180 height=260><ellipse cx=92 cy=118 rx=62 ry=92 fill="#ff3214" opacity=.55 filter="url(#b2)"/><filter id=b2><feGaussianBlur stdDeviation=26 /></filter></svg>
<div class="a t" style="left:0;right:0;bottom:58px;text-align:center;font-size:36px;text-shadow:0 2px 16px #000">Me queda un trago. El río está cerca.</div>''')
# 3. decidir
pag('p3', f'''<div class=f style="background-image:url({F('kiwi')})"></div><div class=f style="background:linear-gradient(270deg,#0000 38%,#0b0908c8 82%),linear-gradient(0deg,#0009,#0000 40%)"></div>
<div class="a t" style="left:110px;top:230px;width:640px;font-size:50px;line-height:1.18;text-shadow:0 2px 20px #000">Kiwi agacha las orejas. Sabe lo que hizo.</div>
<div class=pz style="left:102px;top:462px;width:600px;height:132px;background-image:url({P('placa_a')});padding-left:112px;font:400 35px Mar;filter:drop-shadow(0 0 26px #ffab4399) drop-shadow(0 12px 18px #000a)">Ven aquí, Kiwi</div>
<div class=pz style="left:122px;top:618px;width:560px;height:124px;background-image:url({P('placa_b')});padding-left:62px;font:400 33px Mar;color:#3c4353">No puedo olvidarlo</div>''')
# 4. pausa: la mente
def cinta(x, y, w, g, im, t, op=1, hueco=False):
    r = random.Random(int(x)); v = [(max(0, min(100, 50 + 50 * math.cos(a) * k)), max(0, min(100, 50 + 50 * math.sin(a) * k))) for a, k in [(2 * math.pi * i / 11 + r.uniform(-.13, .13), r.uniform(.93, 1.2)) for i in range(11)]]; poly = ','.join(f'{a:.1f}% {b:.1f}%' for a, b in v); pts = ' '.join(f'{a * w / 100:.0f},{b * w * .68 / 100:.0f}' for a, b in v); h = w * .68
    if hueco: return f'<div class=a style="left:{x}px;top:{y}px;width:{w}px;height:{h}px;transform:rotate({g}deg)"><div class=a style="inset:0;clip-path:polygon({poly});background:#050404e6"></div><svg class=a width={w} height={h}><polygon points="{pts}" fill=none stroke="#d99a3d" stroke-width=2.5 stroke-dasharray="9 9"/></svg><div class="a t" style="inset:0;display:grid;place-items:center;text-align:center;font-size:24px;color:#d9a65a">Vendido</div></div>'
    return f'<div class=a style="left:{x}px;top:{y}px;width:{w}px;transform:rotate({g}deg);opacity:{op};filter:drop-shadow(0 16px 24px #000b)"><div style="height:{h}px;clip-path:polygon({poly});background:#e9e4da;position:relative"><div class=a style="inset:0;clip-path:polygon({poly});transform:scale(.93);background:url({W(im)}) center/cover"></div></div><svg class=a style="left:0;top:0" width={w} height={h}><polygon points="{pts}" fill=none stroke="#d99a3d" stroke-width=3.5 stroke-linejoin=round /></svg><div class="a t" style="left:0;right:0;top:{h + 8}px;text-align:center;font-size:23px;text-shadow:0 2px 10px #000">{t}</div></div>'
pag('p4', f'''<div class=f style="background-image:url({F('cara')});transform:scale(1.04)"></div><div class=f style="background:radial-gradient(42% 62% at 61% 45%,#0000 30%,#08070bd9 100%)"></div>
{cinta(560, 60, 260, -7, 'fabrica', 'Desperté aquí')}{cinta(1290, 70, 250, 6, 'kirguistan', 'La granja con Kiwi')}{cinta(1330, 370, 220, -4, 'prision', 'La voz tras el muro')}{cinta(590, 610, 230, 5, '', '', hueco=True)}{cinta(1270, 640, 240, 7, 'canones', 'El perro gigante')}
<div class="a t" style="left:96px;top:150px;font-size:74px;line-height:1">Pausa</div>
<div class=pz style="left:80px;top:268px;width:400px;height:88px;background-image:url({P('placa_a')});padding-left:84px;font:400 29px Mar">Seguir</div>
<div class="a t" style="left:100px;top:384px;font-size:30px;line-height:2.15;text-shadow:0 2px 10px #000">Mapa<br>Mis recuerdos<br>Sonido e imagen<br>Usar mi celular<br>Salir</div>''')
# 5. mapa
M = [(-1.15, .75, 'fabrica', 'Fábrica'), (-.62, 1.05, 'kirguistan', 'Kirguistán'), (-.10, .62, 'prision', 'Prisión'), (-.55, .10, 'nieve', 'Nieve'), (.10, -.05, 'canones', 'Cañones')]
E = 860 / 4; N = ''.join(f'<div class=a style="left:{430 + x * E - 27}px;top:{430 - y * E - 27}px;width:54px;height:54px;border-radius:50%;background:url({W(i)}) center/cover;box-shadow:inset 0 0 0 3px {"#ff8a1f" if i == "canones" else "#c98d35"},inset 0 3px 12px #000a"></div><div class=a style="left:{430 + x * E - 100}px;width:200px;top:{430 - y * E + 32}px;text-align:center;font:400 20px Mar;color:#1c2b52">{t}</div>' for x, y, i, t in M)
pag('p5', f'''<div class=f style="background-image:url({F('juego')});filter:blur(16px) brightness(.38);transform:scale(1.06)"></div><div class=a style="left:70px;top:20px;width:860px;height:860px;background:url({P('mapa')}) center/100% 100%;filter:drop-shadow(0 30px 50px #000c)">{N}</div>
<div class="a t" style="left:1000px;top:128px;font-size:70px">Los Cañones</div><div class=a style="left:1004px;top:234px;width:500px;height:281px;border-radius:14px;background:url({W('canones')}) center/cover;box-shadow:0 0 0 3px #c98d35,0 24px 50px #000a"></div>
<div class=a style="left:1004px;top:546px;width:500px;font:400 23px/1.5 Fig;color:#e9e2d6">Cuatro zonas: verde, gris, roja y negra. De la negra nadie ha vuelto para contarla.</div><div class=pz style="left:990px;top:680px;width:420px;height:92px;background-image:url({P('placa_a')});padding-left:88px;font:400 29px Mar">Volver aquí</div>''')
# 6. control del celular
I = dict(puno='<path d="M8 22V14a3 3 0 0 1 6 0v-2a3 3 0 0 1 6 0v1a3 3 0 0 1 6 0v2a3 3 0 0 1 5 2v8c0 6-4 10-10 10h-3c-6 0-10-5-10-13Z M14 14v7M20 13v8M26 15v6"/>', pie='<path d="M13 4v15l-6 8c-2 3 0 6 3 6h20c4 0 4-5 1-6l-8-4V4Z M13 11h10"/>', salta='<path d="M20 33V8M10 17 20 7l10 10M9 37h22"/>', gota='<path d="M20 5c6 9 10 13 10 19a10 10 0 0 1-20 0c0-6 4-10 10-19Z"/>')
ic = lambda k, s, c='#1c2b52': f'<svg width={s} height={s} viewBox="0 0 40 40" fill=none stroke="{c}" stroke-width=2.5 stroke-linecap=round stroke-linejoin=round>{I[k]}</svg>'
bot = lambda x, y, s, p, k: f'<div class=a style="left:{x}px;top:{y}px;width:{s}px;height:{s}px;background:url({P(p)}) center/100% 100%;display:grid;place-items:center;filter:drop-shadow(0 12px 16px #000b)">{ic(k, s * .42)}</div>'
pag('p6', f'''<div class=f style="background:radial-gradient(80% 90% at 50% 40%,#3a322b,#120f0d)"></div><div class=a style="left:90px;top:120px;width:1420px;height:660px;border-radius:92px;background:#08080a;box-shadow:0 0 0 5px #55504a,0 0 0 9px #1d1b1a,0 50px 90px #000c"></div>
<div class=a style="left:112px;top:142px;width:1376px;height:616px;border-radius:72px;overflow:hidden;background:radial-gradient(70% 100% at 50% 50%,#221e1d,#0c0b0c)"><div class=a style="left:62px;top:150px;width:400px;height:400px;background:url({P('palanca')}) center/100% 100%;filter:drop-shadow(0 18px 26px #000c)"></div>
<div class=a style="left:606px;top:80px;width:148px;height:451px;background:url({P('tanque')}) center/100% 100%;filter:drop-shadow(0 0 40px #2ec6e755) drop-shadow(0 16px 22px #000c)"></div>
{bot(1090, 300, 236, 'boton2', 'puno')}{bot(900, 398, 184, 'boton1', 'pie')}{bot(1134, 96, 184, 'boton3', 'salta')}{bot(930, 172, 132, 'boton1', 'gota')}</div>''')
