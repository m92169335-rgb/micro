"""Utileria de la fabrica Jiun: cuna de ensamblaje, brazos, pasarelas, estantes, reliquia de 2024."""
import bpy, math, random
from mathutils import Matrix, Vector
import taller as T
from taller import box, cyl, lathe, ring, tube, text, surf, shell, core
from piezas_fabrica import *

def cuna():
    with grupo('tarima'):
        lathe('base', [(0, 0), (2.75, 0), (2.75, .10), (2.70, .14), (2.42, .14), (2.42, .26), (2.37, .30), (0, .30)], (0, 0, 0), None, 'viga', seg=96)
        lathe('luz', [(2.43, .15), (2.60, .15), (2.60, .155), (2.43, .155)], (0, 0, 0), None, 'ambar_t', seg=96)
        for r, m in ((2.2, 'bronce'), (1.45, 'bronce'), (.75, 'bronce')): lathe('aro', [(r-.05, .30), (r-.045, .318), (r+.045, .318), (r+.05, .30)], (0, 0, 0), None, m, seg=96)
        for i in range(24):
            q = 2*PI*i/24
            for a, b in ((.82, 1.38), (1.52, 2.13)): m = (a+b)/2; w = 2*PI*m/24*.90; box('losa', (b-a, w, .022), (m*math.cos(q), m*math.sin(q), .305), None, 'acero_v' if (i+int(a)) % 3 else 'tubo', .006, rot(0, 0, math.degrees(q)))
            box('muesca', (.16, .05, .03), (2.52*math.cos(q), 2.52*math.sin(q), .15), None, 'bronce', .006, rot(0, 0, math.degrees(q)))
        lathe('disco', [(0, .30), (.68, .30), (.68, .315), (0, .315)], (0, 0, 0), None, 'laca', seg=64)
        for s in (-1, 1): placa('huella', [(s*.12+.075*math.cos(q), -.04+.15*math.sin(q)) for q in [k*PI/12 for k in range(24)]], .315, .004, 'bronce', None, .001)
    with grupo('aro_cuna'):   # eco de la puerta de luna; el robot nace dentro del circulo
        V = rot(90, 0, 180); c = Vector((0, 0, 1.52)); MV = Matrix.Translation(c) @ V
        lathe('aro', [(1.42, -.12), (1.40, -.05), (1.40, .05), (1.42, .12), (1.62, .15), (1.70, .10), (1.72, 0), (1.70, -.10), (1.62, -.15)], (0, 0, 0), None, 'porcelana', M=MV, seg=112); lathe('luz', [(1.395, -.022), (1.388, 0), (1.395, .022)], (0, 0, 0), None, 'ambar', M=MV, seg=112)
        for s in (-1, 1): lathe('filo', [(1.60, s*.15), (1.60, s*.17), (1.66, s*.17), (1.66, s*.14)], (0, 0, 0), None, 'bronce', M=MV, seg=112)
        for i in range(16):
            q = 2*PI*i/16+.2; box('zuncho', (.40, .13, .36), MV @ Vector((1.58*math.cos(q), 1.58*math.sin(q), 0)), None, 'bronce' if i % 4 == 0 else 'viga', .025, V @ rot(0, 0, math.degrees(q)))
        for q in (-32, 12, 168, 212):  # pinzas abiertas
            a = math.radians(q); d = Vector((math.cos(a), math.sin(a), 0)); p = lambda r, t=0: MV @ (d*r+Vector((-d.y, d.x, 0))*t)
            cyl('piston', .035, .42, p(1.22), None, 'acero_v', M=V @ rot(0, 90, q) , seg=20); cyl('camisa', .055, .24, p(1.36), None, 'ocre_ind', M=V @ rot(0, 90, q), seg=20); box('mano', (.10, .26, .16), p(1.0), None, 'viga', .02, V @ rot(0, 0, q))
            for s in (-1, 1): box('dedo', (.22, .035, .12), p(.90, s*.12), None, 'bronce', .012, V @ rot(0, 0, q+s*24))
        for s in (-1, 1): box('pie', (.5, .62, .55), (s*.95, 0, .22), None, 'viga', .04); box('pie2', (.36, .72, .12), (s*.95, 0, .06), None, 'ocre_ind', .02)
        for i, (x, a, b) in enumerate(((-.5, 2.9, .8), (-.2, 3.1, 1.7), (.25, 3.1, 1.4), (.62, 2.8, .7), (.05, 3.15, 2.1))):   # cordones umbilicales sueltos
            tube('cordon', [(x, .02, a), (x*1.05, .06, a-.35), (x*.9+.05*(-1)**i, .12, (a+b)/2), (x*.8, .06, b)], .017+.004*(i % 3), None, 'goma_v', 10, 6); cyl('conector', .028, .10, (x*.8, .06, b-.03), None, 'bronce', seg=16)

def eslabon(a, b, ra, rb, m='ocre_ind'):
    """Brazo hueco entre dos juntas, con tapa y tubos."""
    a, b = Vector(a), Vector(b); d = b-a; L = d.length; M = Matrix.Translation(a) @ d.to_track_quat('Z', 'Y').to_matrix().to_4x4()
    core('eslabon', [(0, ra*.8, ra*.8, 0, 0, 3), (L*.12, ra, ra*.92, 0, 0, 3.4), (L*.5, (ra+rb)*.44, (ra+rb)*.42, 0, 0, 3.6), (L*.88, rb, rb*.92, 0, 0, 3.4), (L, rb*.8, rb*.8, 0, 0, 3)], None, m, M, 32, 14)
    for s in (-1, 1): tube('manguera', [M @ Vector((s*ra*.5, -ra*1.0, L*.04)), M @ Vector((s*ra*.62, -ra*1.18, L*.45)), M @ Vector((s*rb*.5, -rb*1.05, L*.96))], .018, None, 'goma_v', 8, 6)
    for t in (.24, .74): cyl('abraz', (ra+rb)*.56, .05, M @ Vector((0, 0, L*t)), None, 'acero_v', M=M.to_3x3().to_4x4(), seg=28)
def manipulador(n, q1, q2, q3, giro=0):
    """Brazo industrial de ~3.4 m; apunta hacia -Y."""
    with grupo(n):
        lathe('base', [(0, 0), (.62, 0), (.62, .08), (.50, .12), (.48, .36), (.42, .42), (0, .42)], (0, 0, 0), None, 'viga', seg=40); [perno_M((.56*math.cos(q), .56*math.sin(q), .08), .022, Matrix.Identity(4)) for q in [k*PI/6 for k in range(12)]]
        lathe('torre', [(.40, .42), (.40, .56), (.34, .62), (.30, .80), (0, .80)], (0, 0, 0), None, 'ocre_ind', seg=40); f = lambda ang: Vector((0, -math.sin(math.radians(ang)), math.cos(math.radians(ang))))
        A = Vector((0, 0, .98)); B = A+f(q1)*1.45; C = B+f(q2)*1.25; D = C+f(q3)*.40
        for p, r, w in ((A, .30, .60), (B, .22, .46), (C, .13, .30)): cyl('junta', r, w, p, None, 'viga', 'x', .02, 36); cyl('tapa', r*.72, w+.05, p, None, 'bronce', 'x', .01, 36); cyl('eje', r*.25, w+.08, p, None, 'acero_v', 'x', .006, 20)
        eslabon(A, B, .20, .16); eslabon(B, C, .15, .10); eslabon(C, D, .085, .075, 'viga'); M = Matrix.Translation(D) @ f(q3).to_track_quat('Z', 'Y').to_matrix().to_4x4()
        tube('cable', [A+Vector((.2, .30, 0)), (A+B)/2+Vector((.24, .34, .1)), B+Vector((.16, .26, .16)), (B+C)/2+Vector((.12, .05, .28)), C+Vector((.08, 0, .16))], .028, None, 'goma_v', 10, 8)
        lathe('muneca', [(0, 0), (.09, 0), (.10, .03), (.10, .10), (.06, .13), (0, .13)], (0, 0, 0), None, 'bronce', M=M, seg=28)
        for k in range(3): q = k*2*PI/3; X = M @ rot(0, 0, math.degrees(q)); e = X.to_3x3().to_4x4(); box('garra', (.05, .05, .20), X @ Vector((.09, 0, .20)), None, 'acero_v', .01, e @ rot(0, 22)); box('garra2', (.04, .045, .17), X @ Vector((.10, 0, .35)), None, 'acero_v', .01, e @ rot(0, -24))
        lathe('foco', [(0, .13), (.035, .13), (.03, .17), (0, .17)], (0, 0, 0), None, 'ambar', M=M, seg=16)

def canal():
    with grupo('canal'):   # 7 m; ancho interior 1.5
        for s in (-1, 1):
            box('pretil', (.24, 6.98, .16), (s*.87, 0, .06), None, 'piedra', .025); box('lado', (.10, 7, .8), (s*.80, 0, -.38), None, 'concreto', .01); box('guia', (.03, 6.9, .035), (s*.735, 0, -.03), None, 'teal', .008); box('canaleta', (.05, 6.98, .07), (s*.742, 0, .0), None, 'bronce', .008)
            for i in range(5): box('grapa', (.30, .08, .03), (s*.87, -2.8+i*1.4, .145), None, 'bronce', .008)
        box('puente', (2.0, .85, .05), (0, -3.0, .165), None, 'tubo', .01)
        for i in range(17): box('reja', (1.9, .018, .05), (0, -3.36+i*.045, .20), None, 'acero_v', .004)
        cyl('serpentin', .10, 6.96, (-.42, 0, -.13), None, 'bronce', 'y', .003, 24); cyl('serpentin', .07, 6.96, (.40, 0, -.15), None, 'bronce', 'y', .003, 24)
        for y in (-1.6, .9, 2.8): ring('ab', .105, .018, (-.42, y, -.13), None, 'acero_v', 'y', 24, 6)

def pasarela():
    with grupo('pasarela'):   # 7 m, piso en z=0, ancho 2.4
        for i in range(36): box('reja', (2.3, .035, .06), (0, -3.42+i*.195, -.03), None, 'viga', .005)
        for i in range(9): box('reja2', (.03, 6.98, .05), (-1.1+i*.275, 0, -.05), None, 'viga', .005)
        for s in (-1, 1): box('larguero', (.12, 7.0, .26), (s*1.2, 0, -.10), None, 'viga', .015)
        for z, m in ((1.08, 'bronce'), (.58, 'tubo')): cyl('pasamanos', .028 if z > 1 else .018, 7.0, (-1.2, 0, z), None, m, 'y', .003, 16)
        for i in range(5): cyl('poste', .024, 1.1, (-1.2, -3.5+i*1.75, .53), None, 'tubo', seg=14); lathe('remate', [(0, 0), (.035, .01), (.04, .04), (.02, .075), (0, .08)], (-1.2, -3.5+i*1.75, 1.08), None, 'bronce', seg=16)
        for y in (-3.5,): barra((-1.1, y, -.2), (1.2, y, -1.5), .12, .10, 'viga'); barra((-1.2, y, -.18), (1.3, y, -.18), .14, .12, 'viga')

def reliquia():
    """Lo mas viejo del edificio: un servidor de 2024 guardado como un ancestro."""
    with grupo('reliquia'):
        lathe('pedestal', [(0, 0), (.95, 0), (.95, .14), (.82, .20), (.78, .52), (.86, .60), (.86, .68), (0, .68)], (0, 0, 0), None, 'piedra', M=rot(0, 0, 22.5), seg=8)
        w, d, h, z0 = .60, .74, 1.62, .70
        for x in (-1, 1):
            for y in (-1, 1): box('marco', (.045, .045, h), (x*w/2, y*d/2, z0+h/2), None, 'goma_v', .005)
        box('tapa', (w+.05, d+.05, .05), (0, 0, z0+h), None, 'goma_v', .008); box('fondo', (w, d, .05), (0, 0, z0+.02), None, 'goma_v', .008)
        z = z0+.08
        for i, u in enumerate((1, 1, 2, 4, 2, 1, 4, 2, 1, 2, 4, 1, 2, 1, 2, 2)):
            hh = u*.0445; box('equipo', (.482, .62, hh-.004), (0, .03, z+hh/2), None, 'tubo' if i % 3 else 'goma_v', .003); box('frente', (.475, .012, hh-.010), (0, -.286, z+hh/2), None, 'goma_v', .003)
            for k in range(8 if u > 1 else 4): box('disco', (.050, .010, hh*.62), (-.205+k*.0585, -.293, z+hh/2), None, 'acero_v', .002)
            for k in range(R.randint(1, 4)): box('led', (.005, .004, .005), (.12+k*.018+.01*(i % 3), -.300, z+hh*.8), None, 'led' if (i*3+k) % 5 else 'ambar', .001)
            z += hh
        for i in range(9): tube('cable', [(-.16+i*.04, -.30, z0+.25+.13*i), (-.20+i*.03, -.36, z0+.2+.11*i), (.27, -.35, z0+.3+.08*i), (.285, -.30, z0+.02)], .0045, None, ('ocre_ind', 'goma_v', 'acero_v')[i % 3], 6, 6)
        for s in (-1, 1): box('vidrio', (.012, 1.06, 1.86), (s*.52, 0, .69+.93), None, 'cristal', .003); box('vidrio', (1.03, .012, 1.86), (0, s*.53, .69+.93), None, 'cristal', .003)
        for x in (-1, 1):
            for y in (-1, 1): cyl('esq', .022, 1.95, (x*.52, y*.53, .68+.97), None, 'bronce', seg=16)
        box('techo', (1.2, 1.2, .07), (0, 0, 2.62), None, 'bronce', .015); lathe('cupula', [(.62, 2.65), (.54, 2.74), (.30, 2.84), (.10, 2.90), (.08, 3.0), (0, 3.04)], (0, 0, 0), None, 'laca', M=None, seg=8); box('foco', (.7, .7, .012), (0, 0, 2.578), None, 'ambar_t', .002)
        box('placa', (.52, .02, .16), (0, -.815, .37), None, 'bronce', .006, rot(6)); text('2024', .115, None, 'laca', Matrix.Translation((0, -.832, .37)) @ rot(96), .003)
        for i, x in enumerate((-.42, -.2, .24, .45)):   # ofrendas: velas
            hh = (.09, .15, .06, .12)[i]; y = -1.15+.06*(i % 2); cyl('vela', .035, hh, (x, y, hh/2), None, 'porcelana', seg=18); lathe('llama', [(0, 0), (.009, .015), (.006, .035), (0, .055)], (x, y, hh+.008), None, 'ambar', seg=10)
def nicho():
    with grupo('nicho'):   # celda del muro de rostros
        box('f', (1.12, .06, 1.12), (0, .26, 0), None, 'laca', .004); [box('l', (.07, .56, 1.12), (s*.54, 0, 0), None, 'viga', .012) for s in (-1, 1)]; [box('t', (1.12, .56, .07), (0, 0, s*.54), None, 'viga', .012) for s in (-1, 1)]
        box('repisa', (.52, .36, .05), (0, .02, -.33), None, 'bronce', .01); cyl('poste', .035, .14, (0, .02, -.26), None, 'bronce', seg=16); box('luz', (.62, .02, .014), (0, -.18, .495), None, 'ambar_t', .003)
        for s in (-1, 1): barra((s*.50, -.26, .22), (s*.22, -.26, .50), .035, .04, 'viga'); barra((s*.50, -.26, -.22), (s*.22, -.26, -.50), .035, .04, 'viga')
def surtido():
    with grupo('estante'):
        for x in (-1.5, 0, 1.5):
            for y in (-.32, .32): box('poste', (.07, .07, 3.3), (x, y, 1.65), None, 'viga', .008)
        for z in (.25, .615, .98, 1.345, 1.71, 2.075, 2.44, 2.805, 3.17): box('tabla', (3.1, .74, .045), (0, 0, z), None, 'tubo', .008); box('canto', (3.12, .03, .10), (0, -.37, z-.01), None, 'bronce', .008)
        barra((-1.5, .36, .3), (0, .36, 3.1), .02, .05, 'viga'); barra((1.5, .36, .3), (0, .36, 3.1), .02, .05, 'viga')
    with grupo('caja'):
        box('c', (1.0, .72, .62), (0, 0, .36), None, 'muro', .02); [box('nervio', (1.04, .76, .05), (0, 0, z), None, 'tubo', .01) for z in (.08, .64)]; [box('esq', (.10, .78, .60), (x, 0, .36), None, 'ocre_ind', .012) for x in (-.42, .42)]
        for s in (-1, 1): box('asa', (.22, .03, .05), (0, s*.40, .46), None, 'acero_v', .01); box('pata', (.12, .7, .07), (s*.36, 0, .03), None, 'viga', .01)
    with grupo('barril'):
        lathe('b', [(0, 0), (.29, 0), (.30, .02), (.29, .04), (.29, .27), (.305, .29), (.29, .31), (.29, .56), (.305, .58), (.29, .60), (.29, .84), (.30, .86), (.29, .88), (.27, .87), (.27, .85), (0, .85)], (0, 0, 0), None, 'ocre_ind', seg=36); cyl('tapon', .035, .03, (.15, .08, .87), None, 'acero_v', seg=14)
    with grupo('mesa'):
        box('t', (2.4, .95, .07), (0, 0, .92), None, 'acero_v', .012); [box('p', (.09, .09, .9), (x, y, .45), None, 'viga', .01) for x in (-1.08, 1.08) for y in (-.38, .38)]; box('r', (2.2, .8, .04), (0, 0, .30), None, 'tubo', .01); box('fondo', (2.4, .05, .85), (0, .45, 1.38), None, 'muro', .015); box('lampara', (1.7, .07, .05), (0, .32, 1.86), None, 'viga', .01); box('tubo', (1.6, .035, .012), (0, .32, 1.83), None, 'ambar', .003)
        for i in range(11): h = R.uniform(.16, .4); x = -1.0+i*.2; cyl('mango', .016, h*.45, (x, .40, 1.62-h*.22), None, ('ocre_ind', 'goma_v')[i % 2], seg=12); cyl('punta', .008, h, (x, .40, 1.55-h*.5), None, 'acero_v', seg=8)
        for i in range(22): r = R.uniform(.015, .05); lathe('pieza', [(r*.45, 0), (r, 0), (r, r*.7), (r*.45, r*.7), (r*.45, 0)], (R.uniform(-1.05, 1.05), R.uniform(-.38, .2), .957), None, ('bronce', 'acero_v', 'porcelana')[i % 3], seg=20)
        box('prensa', (.16, .22, .18), (.95, -.36, 1.03), None, 'ocre_ind', .02)
    with grupo('banda'):   # transportadora de 7 m
        for s in (-1, 1): box('l', (.09, 7, .20), (s*.52, 0, .84), None, 'ocre_ind', .015); [box('p', (.08, .08, .8), (s*.5, y, .4), None, 'viga', .01) for y in (-2.9, -.6, 1.7)]
        for i in range(44): cyl('rodillo', .045, .94, (0, -3.42+i*.159, .885), None, 'acero_v', 'x', .004, 14)
