"""Arma KUWON_Escapa.rbxlx: un solo archivo que se abre con Roblox Studio. uso: python3 armar.py"""
import math, os, re
from xml.sax.saxutils import escape
from mundo import PIEZAS, MAPA
AQUI = os.path.dirname(os.path.abspath(__file__)); L = []; ref = [0]
MAT = dict(Plastic=256, SmoothPlastic=272, Neon=288, Concrete=816, CrackedLava=804, CorrodedMetal=1040, DiamondPlate=1056, Metal=1088, Grass=1280, Glass=1568)
FORMA = dict(Ball=0, Block=1, Cylinder=2); CARA = dict(Right=0, Top=1, Back=2, Left=3, Bottom=4, Front=5)
f = lambda v: f'{v:.5g}'

def abre(clase, **p):
    ref[0] += 1; L.append(f'<Item class="{clase}" referent="K{ref[0]}"><Properties>')
    for k, v in p.items(): L.append(v.replace('@', k))
    L.append('</Properties>')
def cierra(): L.append('</Item>')
def solo(clase, **p): abre(clase, **p); cierra()
S = lambda v: f'<string name="@">{escape(v)}</string>'; B = lambda v: f'<bool name="@">{str(bool(v)).lower()}</bool>'; N = lambda v: f'<float name="@">{f(v)}</float>'; K = lambda v: f'<token name="@">{v}</token>'
C3 = lambda c: '<Color3 name="@">' + ''.join(f'<{e}>{f(v / 255)}</{e}>' for e, v in zip('RGB', c)) + '</Color3>'
V3 = lambda v: '<Vector3 name="@">' + ''.join(f'<{e}>{f(q)}</{e}>' for e, q in zip('XYZ', v)) + '</Vector3>'
U2 = lambda a, b, c, d: f'<UDim2 name="@"><XS>{a}</XS><XO>{b}</XO><YS>{c}</YS><YO>{d}</YO></UDim2>'
def CF(p, r):
    g, c, l = map(math.radians, r); cy, sy, cx, sx, cz, sz = math.cos(g), math.sin(g), math.cos(c), math.sin(c), math.cos(l), math.sin(l)
    m = [cy * cz + sy * sx * sz, -cy * sz + sy * sx * cz, sy * cx, cx * sz, cx * cz, -sx, -sy * cz + cy * sx * sz, sy * sz + cy * sx * cz, cy * cx]  # Ry Rx Rz
    return '<CoordinateFrame name="@">' + ''.join(f'<{e}>{q:.6g}</{e}>' for e, q in zip('X Y Z R00 R01 R02 R10 R11 R12 R20 R21 R22'.split(), [*p, *m])) + '</CoordinateFrame>'
def script(clase, nombre, archivo=None, texto=None):
    t = texto if texto is not None else open(f'{AQUI}/src/{archivo}', encoding='utf8').read(); assert ']]>' not in t
    ref[0] += 1; L.append(f'<Item class="{clase}" referent="K{ref[0]}"><Properties><string name="Name">{nombre}</string><ProtectedString name="Source"><![CDATA[{t}]]></ProtectedString></Properties></Item>')
def parte(q):
    s = [max(.05, v) for v in q['s']]; r, g, b = q['color']
    abre('Part', Name=S(q['n']), Anchored=B(1), CanCollide=B(q['choca']), CanTouch=B(0), CanQuery=B(q['choca']), CastShadow=B(q['sombra']), CFrame=CF(q['p'], q['r']), size=V3(s), shape=K(FORMA[q['forma']]), Color3uint8=f'<Color3uint8 name="@">{0xFF000000 | r << 16 | g << 8 | b}</Color3uint8>', Material=K(MAT[q['mat']]), Transparency=N(q['trans']), TopSurface=K(0), BottomSurface=K(0))
    if q['luz']: c, a, i = q['luz']; solo('PointLight', Name=S('Luz'), Color=C3(c), Range=N(min(60, a)), Brightness=N(i), Shadows=B(0))
    if q['texto']:
        t, c, cara = q['texto']; abre('SurfaceGui', Name=S('Letrero'), Face=K(CARA[cara]), LightInfluence=N(0), SizingMode=K(1), PixelsPerStud=N(24))
        solo('TextLabel', Name=S('Texto'), Text=S(t), TextColor3=C3(c), BackgroundTransparency=N(1), TextScaled=B(1), Size=U2(.86, 0, .7, 0), Position=U2(.07, 0, .15, 0), Font=K(18)); cierra()
    cierra()
def lua(v):
    if isinstance(v, dict): return '{ ' + ', '.join(f'{k} = {lua(q)}' for k, q in v.items()) + ' }'
    if isinstance(v, (list, tuple)): return '{ ' + ', '.join(map(lua, v)) + ' }'
    return f'"{v}"' if isinstance(v, str) else f'{v:g}'

L.append('<roblox xmlns:xmime="http://www.w3.org/2005/05/xmlmime" version="4">')
grupos = {}
for q in PIEZAS: grupos.setdefault(q['carpeta'], []).append(q)
abre('Workspace', Name=S('Workspace'), StreamingEnabled=B(0), FallenPartsDestroyHeight=N(-600))
for g in ('Mundo', 'Moviles'):
    abre('Folder', Name=S(g)); [parte(q) for q in grupos[g]]; cierra()
p0 = MAPA['puntos'][0]
abre('SpawnLocation', Name=S('Nacer'), Anchored=B(1), CanCollide=B(0), CanTouch=B(0), CanQuery=B(0), Transparency=N(1), CFrame=CF((0, .2, p0['z']), (0, 0, 0)), size=V3((12, .4, 12)), Neutral=B(1), Duration='<int name="@">0</int>'); cierra()
cierra()
abre('Lighting', Name=S('Lighting'), Technology=K(4), Ambient=C3((34, 31, 30)), OutdoorAmbient=C3((120, 92, 80)), Brightness=N(1.6), ClockTime='<double name="@">6.4</double>', TimeOfDay=S('06:24:00'), EnvironmentDiffuseScale=N(.35), EnvironmentSpecularScale=N(.7), GlobalShadows=B(1), ExposureCompensation=N(.15))
solo('Atmosphere', Name=S('Aire'), Density=N(.24), Offset=N(.1), Color=C3((236, 178, 140)), Decay=C3((150, 92, 78)), Glare=N(.3), Haze=N(1.5))
solo('BloomEffect', Name=S('Brillo'), Intensity=N(.55), Size=N(22), Threshold=N(1.5)); solo('ColorCorrectionEffect', Name=S('Color'), Contrast=N(.08), Saturation=N(.06), TintColor=C3((255, 248, 240))); cierra()
abre('ReplicatedStorage', Name=S('ReplicatedStorage'))
abre('Folder', Name=S('Comun')); script('ModuleScript', 'Mapa', texto='-- Lo escribe armar.py desde mundo.py: donde esta cada cosa.\nreturn ' + lua(MAPA) + '\n'); script('ModuleScript', 'Mover', 'Mover.luau'); script('ModuleScript', 'Textos', 'Textos.luau'); cierra()
abre('Folder', Name=S('Red')); [solo(c, Name=S(n)) for c, n in (('RemoteEvent', 'Caer'), ('RemoteEvent', 'Regresa'), ('RemoteEvent', 'Final'), ('RemoteEvent', 'OtraVez'), ('UnreliableRemoteEvent', 'Camada'))]; cierra()
abre('Folder', Name=S('Arte'))
for g in ('Guardia', 'Celda'):
    abre('Model', Name=S(g)); [parte(q) for q in grupos[g]]; cierra()
cierra(); cierra()
abre('ServerScriptService', Name=S('ServerScriptService')); script('Script', 'Servidor', 'Servidor.server.luau'); script('ModuleScript', 'Vestir', 'Vestir.luau'); script('ModuleScript', 'Guardias', 'Guardias.luau'); cierra()
abre('StarterPlayer', Name=S('StarterPlayer'), CameraMaxZoomDistance=N(26), CharacterWalkSpeed=N(16), CharacterUseJumpPower=B(1), CharacterJumpPower=N(50)); abre('StarterPlayerScripts', Name=S('StarterPlayerScripts')); script('LocalScript', 'Cliente', 'Cliente.client.luau'); script('ModuleScript', 'Interfaz', 'Interfaz.luau'); cierra(); cierra()
L.append('</roblox>')
if __name__ == '__main__':
    d = f'{AQUI}/KUWON_Escapa.rbxlx'; open(d, 'w', encoding='utf8').write('\n'.join(L)); print(d, os.path.getsize(d) // 1024, 'KB', len(PIEZAS), 'piezas')
