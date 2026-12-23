# Letreros con letras de bulto, hechos en Blender. El frente mira a +z y el centro va abajo. Uso: m_letras.py <carpeta>
from casa import *
OUT = sys.argv[1]; limpiar()
def tabla(n, txt, w, h, fondo, col, luz=False, marco=None, d=.3):
    e = Edif(n, True); f = e.lado(0, 0); e.b(w, h, d, fondo, 0, 0, -d/2, 'madera' if marco == 'm' else 'laca', .05)
    m = '#e8b04a' if marco != 'm' else '#2a1a10'
    if marco:
        for y in (0, h-.12*h): f.b(w+.2, .12*h, .16, m, 0, y, .04, 'metal' if marco != 'm' else 'madera')
        for s in (-1, 1): f.b(.1*h, h, .16, m, s*(w/2), 0, .04, 'metal' if marco != 'm' else 'madera')
    f.letras(txt, 0, h*.27, h*.5, col, 'neonA' if luz else 'laca', .02, h*.07, w*.86); e.cierra()
def suelta(n, txt, alto, col, mat='laca', prof=.4, an=None): e = Edif(n, True); e.lado(0, 0).letras(txt, 0, 0, alto, col, mat, 0, prof, an); e.cierra()
for i, c in enumerate('EXPRESO'):   # letras blancas del cerro, con su armazón
    e = Edif('let_cerro%d' % i, True); f = e.lado(0, 0); f.letras(c, 0, 0, 38, '#f7f6f1', 'yeso', 0, 1.6)
    for u in (-9, 9): f.b(.8, 46, .8, '#8d877a', u, -14, -1.5, 'metal'); f.c((u, 26, -1.5), (u, -12, -14), .35, '#8d877a')
    for y in (4, 14, 24): f.b(22, .5, .5, '#8d877a', 0, y, -1.3, 'metal')
    e.cierra()
for i in range(1, 5): suelta('let_foro%d' % i, 'FORO %d' % i, 2.8, '#a3231d', 'laca', .3)
for i, t in enumerate(('SALOON', 'BANCO', 'HOTEL', 'ESTABLO', 'CINE', 'BARBERO', 'SHERIFF', 'TIENDA')): tabla('let_oeste%d' % i, t, 7, 1.4, '#3a2618', '#f0d9a0', marco='m', d=.16)
tabla('let_placa', 'TOMÁS · MAQUINISTA', 4.2, .8, '#6b4a22', '#f3dfae', marco='o', d=.1)
tabla('let_luna', 'LUNA CLUB', 15, 2.8, '#3a1470', '#ffd23c', True, 'o'); tabla('let_salidas', 'PARIS · DEPARTURES', 30, 4, '#1b2a4a', '#ffffff', True, 'o'); tabla('let_vuelo', 'TOKIO 18:40   EN HORA', 12, 1.6, '#101418', '#ffd23c', True, 'o'); tabla('let_bala', 'SOL NACIENTE · 1000 KM/H', 46, 4.8, '#c8102e', '#ffffff', True, 'o', .5)
suelta('let_fortuna', 'LA FORTUNA', 3.4, '#ffd23c', 'neonA', .5, 24); suelta('let_casino', 'CASINO', 4.8, '#fff1c0', 'neonA', .6, 22); suelta('let_casinoG', 'LA FORTUNA', 9, '#ffd23c', 'neonA', 1, 60); suelta('let_sub', 'HOTEL · 21 · RULETA', 1.7, '#2fd6ff', 'neonA', .3, 21); suelta('let_premio', '¡GÁNATE EL COCHE!', 1.3, '#ff4f9a', 'neonA', .3, 20)
for i, p in enumerate(Pieza.todas): pass
termina(OUT+'/ep_letras.glb', 1, 6)
