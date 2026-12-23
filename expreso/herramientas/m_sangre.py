# Manchas de sangre modeladas en Blender: charco, salpicaduras, chorro de pared y huella. Uso: m_sangre.py <carpeta>
from casa import *
from mathutils import noise
OUT = sys.argv[1]; limpiar(); rr.seed(12)
def mancha(a, cx, cz, r, n=40, irr=.28, sem=0, est=1, picos=0):
    bm = bmesh.new(); c = bm.verts.new((cx, cz, .012)); A, B = [], []
    for i in range(n):
        q = 6.2832*i/n; k = 1+irr*noise.noise(V((math.cos(q)*1.6+sem, math.sin(q)*1.6, sem*.7)))*1.6+irr*.5*noise.noise(V((math.cos(q)*5, math.sin(q)*5+sem, 0)))
        if picos and i % picos == 0: k *= rr.uniform(1.15, 1.75)
        x, z = math.cos(q)*r*k*est, math.sin(q)*r*k; A.append(bm.verts.new((cx+x*.86, cz+z*.86, .012))); B.append(bm.verts.new((cx+x, cz+z, .001)))
    for i in range(n): j = (i+1) % n; bm.faces.new([c, A[i], A[j]]).smooth = True; bm.faces.new([A[i], B[i], B[j], A[j]]).smooth = True
    a._mete(bm, 'sangre', '#ffffff', 0)
a = Pieza('san_charco'); mancha(a, 0, 0, .5, 56, .34, 3)
[mancha(a, math.cos(q)*d, math.sin(q)*d, rr.uniform(.012, .04), 9, .2, q) for q, d in [(rr.uniform(0, 6.28), rr.uniform(.6, .85)) for _ in range(12)]]
for k in range(3):   # salpicaduras: van hacia +x
    a = Pieza('san_salpica%d' % k); mancha(a, 0, 0, rr.uniform(.09, .15), 30, .4, k*7, 1.2, 4)
    for _ in range(42): d = abs(rr.gauss(0, .55)); q = rr.gauss(0, .5); mancha(a, d*math.cos(q), d*math.sin(q), rr.uniform(.008, .045)*(1.25-min(.9, d*.5)), 8, .2, rr.random()*9, rr.uniform(1, 2.3))
a = Pieza('san_pared'); mancha(a, 0, 0, .16, 34, .45, 5, 1, 3)   # y hacia abajo: escurre
for _ in range(38): q = rr.uniform(0, 6.28); d = abs(rr.gauss(0, .34)); mancha(a, math.cos(q)*d, math.sin(q)*d, rr.uniform(.008, .035), 8, .2, q)
for _ in range(9):
    x = rr.gauss(0, .11); L = rr.uniform(.18, .7); w = rr.uniform(.006, .012); bm = bmesh.new(); p = [bm.verts.new(q) for q in ((x-w, .05, .006), (x+w, .05, .006), (x+w*.7, -L, .006), (x-w*.7, -L, .006))]; bm.faces.new(p[::-1]); a._mete(bm, 'sangre', '#ffffff', 0); mancha(a, x, -L, w*1.7, 8, .1, x)
a = Pieza('san_llanta')
for i in range(7):
    for s in (-1, 0, 1): bm = bmesh.new(); x = i*.19-.6; p = [bm.verts.new(q) for q in ((x, s*.07-.026, .006), (x+.13, s*.07-.026+.02, .006), (x+.13, s*.07+.03, .006), (x, s*.07+.012, .006))]; bm.faces.new(p); a._mete(bm, 'sangre', '#ffffff', 0)
for f in Pieza.todas:
    f.bm.normal_update()
    for q in f.bm.faces:
        if q.normal.z < 0: q.normal_flip()
for i, p in enumerate(Pieza.todas): p.o = V((i*4, 0, 0)); bmesh.ops.translate(p.bm, verts=p.bm.verts, vec=p.o); print(p.n, len(p.bm.faces))
terminar(OUT+'/ep_sangre.glb', .01, 1, 0, 80)
