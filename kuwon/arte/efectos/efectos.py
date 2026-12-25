"""Efectos de KUWON hechos con Effekseer: aqui nacen las texturas y los proyectos; el editor los convierte a .efk.
uso: python3 efectos.py carpeta_del_editor(Tool) [carpeta_temporal]   -> juego/modelos/efectos/"""
import os, subprocess, sys
import numpy as np
from PIL import Image
AQUI = os.path.dirname(os.path.abspath(__file__)); SALE = f'{AQUI}/../../juego/modelos/efectos'
N = 128; az = np.random.default_rng(7)
Y, X = np.mgrid[0:N, 0:N] / (N - 1) * 2 - 1; RR = np.hypot(X, Y); AN = np.arctan2(Y, X)

def ruido(oct=5):
    s = np.zeros((N, N)); a = 1.
    for o in range(oct):
        k = 3 * 2 ** o; g = az.random((k + 1, k + 1)); im = Image.fromarray((g * 255).astype('u1')).resize((N, N), Image.BICUBIC); s += np.asarray(im) / 255 * a; a *= .55
    return (s - s.min()) / np.ptp(s)
def guarda(n, a, rgb=None):
    a = np.clip(a, 0, 1); rgb = np.ones((N, N, 3)) if rgb is None else np.repeat(np.clip(rgb, 0, 1)[..., None], 3, 2)
    Image.fromarray((np.dstack([rgb, a]) * 255).astype('u1'), 'RGBA').save(f'{SALE}/tex/{n}.png', optimize=True)
def texturas():
    orilla = np.clip((1 - RR) * 6, 0, 1)
    guarda('brillo', np.clip(1 - RR, 0, 1) ** 2.4)
    guarda('chispa', np.exp(-(X / .16) ** 2) * np.clip(1 - np.abs(Y), 0, 1) ** .8)
    r = ruido(); guarda('humo', np.clip((r * 1.5 - RR * 1.05 + .12), 0, 1) * orilla, .62 + .38 * ruido())
    picos = sum(np.exp(-(((AN - a + np.pi) % (2 * np.pi) - np.pi) / w) ** 2) * np.clip(1 - RR / l, 0, 1) ** 1.4 for a, w, l in zip(np.linspace(0, 2 * np.pi, 13, endpoint=False) + az.normal(0, .13, 13), az.uniform(.05, .12, 13), az.uniform(.45, 1, 13)))
    guarda('estrella', picos + np.clip(1 - RR * 2.6, 0, 1) ** 1.3)
    guarda('onda', (np.exp(-((RR - .86) / .05) ** 2) + .35 * np.clip((RR - .35) / .5, 0, 1) ** 2 * (RR < .86)) * (.7 + .5 * ruido()) * (RR < .98))
    im = np.zeros((N, N))
    for _ in range(4):                                             # rayo quebrado con ramas
        x = 0.; ang = az.uniform(0, 6.28)
        for t in np.linspace(0, .92, 90): x += az.normal(0, .045); px, py = t * np.cos(ang) - x * .4 * np.sin(ang), t * np.sin(ang) + x * .4 * np.cos(ang); im = np.maximum(im, np.exp(-((X - px) ** 2 + (Y - py) ** 2) / .0011) * (1 - t * .6) + .25 * np.exp(-((X - px) ** 2 + (Y - py) ** 2) / .012) * (1 - t))
    guarda('rayo', im * orilla)
    guarda('gota', np.clip(1.25 - np.hypot(X / .5, Y / .8) * 1.25, 0, 1) ** .7, .75 + .25 * (np.hypot(X + .15, Y + .25) < .22))

def val(v):
    a, b = v if isinstance(v, tuple) else (v, v); return f'<Center>{(a + b) / 2:.5g}</Center><Max>{b:.5g}</Max><Min>{a:.5g}</Min>'
eje = lambda v: ''.join(f'<{k}>{val(q)}</{k}>' for k, q in zip('XYZ', v))
def nodo(nombre, tex=None, *, n=1, vida=20, cada=1, espera=0, suma=True, pos=None, radio=None, vel=None, ace=None, rot=None, gira=None, esc=1, crece=None, entra=2, sale=8, color=((255, 255, 255, 255),) * 2, cara=0, plano=False, hijos='', suelto=False):
    """vel y ace en metros por cuadro (60 por segundo). cara: 0 mira a la camara, 3 y ademas gira, 4 se estira hacia donde va."""
    s = f'<Node><Name>{nombre}</Name><CommonValues><MaxGeneration><Value>{n}</Value></MaxGeneration><Life>{val(vida)}</Life><GenerationTime>{val(cada)}</GenerationTime><GenerationTimeOffset>{val(espera)}</GenerationTimeOffset>{"<LocationEffectType>1</LocationEffectType>" if suelto else ""}</CommonValues>'
    if pos or vel or ace: s += f'<LocationValues><Type>1</Type><PVA><Location>{eje(pos or (0, 0, 0))}</Location><Velocity>{eje(vel or (0, 0, 0))}</Velocity><Acceleration>{eje(ace or (0, 0, 0))}</Acceleration></PVA></LocationValues>'
    if radio: s += f'<GenerationLocationValues><Type>1</Type><Sphere><Radius>{val(radio)}</Radius><RotationX>{val((-180, 180))}</RotationX><RotationY>{val((-180, 180))}</RotationY></Sphere></GenerationLocationValues>'
    r = (90, 0, (-180, 180)) if plano else rot or ((0, 0, (-180, 180)) if cara == 3 else None)
    if r or gira: s += f'<RotationValues><Type>1</Type><PVA><Rotation>{eje(r or (0, 0, 0))}</Rotation><Velocity>{eje(gira or (0, 0, 0))}</Velocity></PVA></RotationValues>'
    if isinstance(esc, list): s += f'<ScalingValues><Type>1</Type><PVA><Scale>{eje(esc)}</Scale><Velocity>{eje(crece or (0, 0, 0))}</Velocity></PVA></ScalingValues>'
    else: s += f'<ScalingValues><Type>3</Type><SinglePVA><Scale>{val(esc)}</Scale><Velocity>{val(crece or 0)}</Velocity></SinglePVA></ScalingValues>'
    if tex:
        a, b = color; col = ''.join(f'<{k}>{val((min(p, q), max(p, q)))}</{k}>' for k, p, q in zip('RGBA', a, b))
        s += f'<RendererCommonValues><ColorTexture>tex/{tex}.png</ColorTexture><AlphaBlend>{2 if suma else 1}</AlphaBlend>{"<EmissiveScaling>4</EmissiveScaling>" if suma else ""}<Filter>1</Filter>' + (f'<FadeInType>1</FadeInType><FadeIn><Frame>{entra}</Frame></FadeIn>' if entra else '') + f'<FadeOutType>1</FadeOutType><FadeOut><Frame>{sale}</Frame></FadeOut></RendererCommonValues>'
        s += f'<DrawingValues><Type>2</Type><Sprite><Billboard>{2 if plano else cara}</Billboard><ColorAll>1</ColorAll><ColorAll_Random>{col}</ColorAll_Random></Sprite></DrawingValues>'
    else: s += '<DrawingValues><Type>0</Type></DrawingValues>'
    return s + (f'<Children>{hijos}</Children>' if hijos else '') + '</Node>'

ORO = ((255, 150, 50, 255), (255, 225, 150, 255)); FUEGO = ((255, 90, 20, 230), (255, 170, 70, 255)); BLANCO = ((255, 235, 205, 255), (255, 250, 240, 255))
AZUL = ((80, 170, 255, 255), (190, 230, 255, 255)); AGUA = ((110, 200, 230, 170), (190, 240, 255, 235)); POLVO = ((120, 104, 88, 60), (170, 152, 130, 110)); HOLLIN = ((34, 32, 32, 120), (72, 66, 62, 190))
lados = lambda v, arriba: ((-v, v), arriba, (-v, v)); G = -.0027
def chispas(n, v, sube, vida=(16, 34), color=ORO, largo=(.10, .24)): return nodo('chispas', 'chispa', n=n, vida=vida, cada=.02, vel=lados(v, sube), ace=(0, G, 0), esc=[(.012, .022), largo, 1], entra=0, sale=9, color=color, cara=4)
E = dict(
    golpe=[nodo('destello', 'estrella', n=2, cada=.02, vida=(6, 9), esc=(.5, .85), crece=(.02, .05), entra=0, sale=6, color=BLANCO, cara=3), nodo('brillo', 'brillo', vida=8, esc=.8, crece=.03, entra=0, sale=7, color=((255, 90, 24, 110), (255, 130, 50, 150))),
           nodo('aro', 'onda', vida=11, esc=.25, crece=.085, entra=0, sale=9, color=((255, 170, 100, 45),) * 2), chispas(16, .06, (-.01, .085)), nodo('humo', 'humo', n=4, cada=.5, vida=(18, 30), suma=False, vel=lados(.012, (.002, .014)), esc=(.18, .32), crece=(.006, .012), entra=3, sale=18, color=POLVO, cara=3)],
    chispas=[nodo('brillo', 'brillo', vida=6, esc=.5, entra=0, sale=5, color=BLANCO), nodo('destello', 'estrella', vida=6, esc=.45, crece=.02, entra=0, sale=5, color=ORO, cara=3), chispas(20, .075, (-.02, .07), (12, 28))],
    explota=[nodo('luz', 'brillo', vida=(10, 14), esc=(1.9, 2.3), crece=.05, entra=0, sale=11, color=((255, 70, 14, 90), (255, 110, 34, 120))), nodo('destello', 'estrella', n=2, cada=.02, vida=(5, 8), esc=(.9, 1.5), crece=.06, entra=0, sale=6, color=((255, 170, 90, 150), (255, 210, 150, 200)), cara=3),
             nodo('fuego', 'humo', n=14, cada=.4, vida=(14, 28), vel=lados(.02, (.006, .04)), radio=(.05, .22), esc=(.3, .6), crece=(.012, .022), entra=1, sale=16, color=((255, 62, 10, 120), (255, 128, 36, 190)), cara=3, gira=(0, 0, (-3, 3))),
             nodo('humo', 'humo', n=11, cada=1.2, espera=3, vida=(50, 95), suma=False, vel=lados(.008, (.008, .022)), radio=(.05, .3), esc=(.4, .75), crece=(.007, .014), entra=8, sale=50, color=HOLLIN, cara=3, gira=(0, 0, (-.8, .8))),
             nodo('aro', 'onda', vida=13, esc=.5, crece=.19, entra=0, sale=12, color=((255, 120, 50, 26),) * 2), chispas(34, .085, (.0, .14), (24, 55), ORO, (.12, .34))],
    pisoton=[nodo('aro', 'onda', n=2, cada=5, vida=(24, 28), esc=.6, crece=.34, entra=0, sale=20, color=((255, 180, 90, 230), (255, 210, 140, 255)), plano=True, pos=(0, .06, 0)),
             nodo('polvo', 'humo', n=26, cada=.05, vida=(34, 62), suma=False, vel=lados(.055, (.004, .03)), ace=(0, -.0002, 0), radio=(.3, .8), esc=(.4, .8), crece=(.012, .022), entra=4, sale=34, color=POLVO, cara=3), chispas(18, .07, (.02, .1), (18, 40))],
    disparo=[nodo('flama', 'estrella', vida=5, esc=(.35, .5), entra=0, sale=4, color=AZUL, cara=3), nodo('brillo', 'brillo', vida=6, esc=.7, entra=0, sale=5, color=AZUL)],
    impacto=[nodo('brillo', 'brillo', vida=8, esc=.6, crece=.02, entra=0, sale=7, color=AZUL), chispas(12, .05, (-.01, .06), (10, 22), AZUL, (.06, .16)), nodo('humo', 'humo', n=3, cada=.5, vida=(18, 30), suma=False, vel=lados(.008, (.002, .012)), esc=(.14, .24), crece=.008, entra=3, sale=18, color=POLVO, cara=3)],
    corto=[nodo('rayos', 'rayo', n=22, cada=(4, 9), vida=(4, 7), radio=(.05, .28), esc=(.35, .85), entra=0, sale=4, color=AZUL, cara=3), nodo('luz', 'brillo', n=22, cada=(4, 9), vida=(4, 7), radio=(.05, .2), esc=(.5, .9), entra=0, sale=4, color=((60, 130, 255, 120), (120, 190, 255, 190))), nodo('gotas', 'chispa', n=30, cada=(3, 6), vida=(14, 26), vel=lados(.03, (.01, .05)), ace=(0, G, 0), esc=[(.01, .016), (.06, .14), 1], entra=0, sale=8, color=AZUL, cara=4)],
    agua=[nodo('gotas', 'gota', n=22, cada=.05, vida=(18, 34), vel=lados(.028, (.03, .075)), ace=(0, G, 0), esc=[(.03, .06), (.05, .1), 1], entra=0, sale=8, color=AGUA, suma=False, cara=4), nodo('brillo', 'brillo', vida=16, esc=.8, crece=.02, entra=2, sale=12, color=((60, 170, 220, 150),) * 2), nodo('aro', 'onda', vida=18, esc=.2, crece=.05, entra=0, sale=15, color=((150, 220, 255, 170),) * 2)],
)
if __name__ == '__main__':
    os.makedirs(f'{SALE}/tex', exist_ok=True); texturas(); tool, tmp = os.path.abspath(sys.argv[1]), os.path.abspath(sys.argv[2] if len(sys.argv) > 2 else '/tmp/efk'); os.makedirs(tmp, exist_ok=True)
    os.path.lexists(f'{tmp}/tex') or os.symlink(os.path.abspath(f'{SALE}/tex'), f'{tmp}/tex')
    solo = sys.argv[3:] or E
    for k in solo:
        open(f'{tmp}/{k}.efkproj', 'w').write(f'<?xml version="1.0" encoding="utf-8"?><EffekseerProject><Root><Name>Root</Name><Children>{"".join(E[k])}</Children></Root><Behavior><Distance>1</Distance></Behavior><ToolVersion>1.43</ToolVersion><Version>3</Version><StartFrame>0</StartFrame><EndFrame>160</EndFrame><IsLoop>False</IsLoop></EffekseerProject>')
        subprocess.run(['xvfb-run', '-a', './Effekseer', '-cui', '-in', f'{tmp}/{k}.efkproj', '-e', f'{tmp}/{k}.efk'], cwd=tool, capture_output=True, timeout=60)
        b = open(f'{tmp}/{k}.efk', 'rb').read(); assert b[:4] == b'SKFE', k; open(f'{SALE}/{k}.bin', 'wb').write(b); print(k, len(b))
