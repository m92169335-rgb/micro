"""Personas de Trece Meses. Uso: python gente.py <salida.glb>
Cada cuerpo sale en pose de descanso; el juego lo articula con los mismos puntos de esta tabla."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
SAL = sys.argv[1]
from build_models import *
from build_models import reset, finish, obj, box, cyl, ball, tube, loft, noise, bake_ao
_loft = loft
def loft(name, st, *a, **k): return _loft(name, [(y, z, w, h) for y, w, z, h in st], *a, **k)      # aquí: (y, medio ancho, z, medio alto)
reset(); RR = random.Random(5)
SH, EL, WR = Vector((.180,0,1.415)), Vector((.375,-.01,1.215)), Vector((.555,.02,1.035))
HI, KN, AN = Vector((.092,0,.93)), Vector((.108,.012,.51)), Vector((.118,-.02,.095))
def mir(v, s): return Vector((v.x*s, v.y, v.z))
def limb(name, pts, rad, color, n=14, flat=1, jitter=.1):
    """Tubo que sigue una ruta cualquiera."""
    bm = bmesh.new(); prev = first = None; P = [Vector(p) for p in pts]
    for i, p in enumerate(P):
        d = (P[min(i+1,len(P)-1)] - P[max(i-1,0)]).normalized(); a = d.cross(Vector((0,1,0))); a = a.normalized() if a.length > .05 else Vector((1,0,0)); b = d.cross(a)
        ring = [bm.verts.new(p + a*math.cos(6.2832*k/n)*rad[i] + b*math.sin(6.2832*k/n)*rad[i]*flat) for k in range(n)]
        if prev:
            for k in range(n): bm.faces.new((prev[k], prev[(k+1)%n], ring[(k+1)%n], ring[k]))
        else: first = ring
        prev = ring
    bm.faces.new(first[::-1]); bm.faces.new(prev); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); return finish(obj(name, bm), color, jitter)
def fuse(name, parts, voxel, ratio, color, jitter=.12, smooth=5, fold=None, paint=None):
    """Une las piezas en una sola piel continua, la suaviza, le pone pliegues y la aligera."""
    bpy.ops.object.select_all(action='DESELECT')
    for p in parts: p.select_set(True)
    bpy.context.view_layer.objects.active = parts[0]; bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    if len(parts) > 1: bpy.ops.object.join()
    o = bpy.context.view_layer.objects.active
    m = o.modifiers.new('r','REMESH'); m.mode = 'VOXEL'; m.voxel_size = voxel; s = o.modifiers.new('s','SMOOTH'); s.factor = .5; s.iterations = smooth
    def ap():
        dg = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); o.modifiers.clear(); o.data = me
    ap()
    if fold:
        N = [v.normal.copy() for v in o.data.vertices]
        for v, nn in zip(o.data.vertices, N): v.co += nn*fold(v.co)
        o.data.update()
    d = o.modifiers.new('d','DECIMATE'); d.ratio = ratio; ap(); o.name = o.data.name = name
    for a in list(o.data.color_attributes): o.data.color_attributes.remove(a)
    finish(o, color, jitter)
    if paint: tint(o, paint)
    return o
def tint(o, fn):
    c = o.data.color_attributes['Col']
    for i, l in enumerate(o.data.loops):
        v = o.data.vertices[l.vertex_index]; k = fn(v.co, v.normal)
        if k: b = c.data[i].color; j = 1 + .12*noise.noise(v.co*40); c.data[i].color = (k[0]*j, k[1]*j, k[2]*j, 1)
def merge(name, parts):
    bpy.ops.object.select_all(action='DESELECT')
    for p in parts: p.select_set(True)
    bpy.context.view_layer.objects.active = parts[0]; bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    if len(parts) > 1: bpy.ops.object.join()
    o = bpy.context.view_layer.objects.active; o.name = o.data.name = name; return o
G = lambda x, s: math.exp(-(x/s)**2)
# ---------- base anatómica (MakeHuman, CC0): vértices, caras por grupo y formas de edad, origen y sexo
BASE = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'base_cc0'); BV = []; GF = {}; g = None
for l in open(BASE + '/base.obj'):
    p = l.split()
    if not p: continue
    if p[0] == 'v': BV.append(Vector(map(float, p[1:4])))
    elif p[0] == 'g': g = p[1]
    elif p[0] == 'f': GF.setdefault(g, []).append([int(x.split('/')[0])-1 for x in p[1:]])
def humano(mezcla, alto):
    V = [v.copy() for v in BV]
    for t, w in mezcla.items():
        for l in open(f'{BASE}/{t}.target'):
            if l[0] == '#' or not l.strip(): continue
            i, x, y, z = l.split(); V[int(i)] += w*Vector((float(x), float(y), float(z)))
    ids = {i for f in GF['body'] for i in f}; lo = min(V[i].y for i in ids); k = alto/(max(V[i].y for i in ids) - lo); V = [Vector((-v.x*k, v.z*k, (v.y-lo)*k)) for v in V]
    J = {n[6:]: sum((V[i] for i in {i for f in F for i in f}), Vector())/len({i for f in F for i in f}) for n, F in GF.items() if n.startswith('joint-')}
    ys = J['pelvis'].y; V = [v - Vector((0,ys,0)) for v in V]; J = {n: v - Vector((0,ys,0)) for n, v in J.items()}
    for s in 'lr':                                             # dedos relajados, a medio cerrar
        h = J[f's-hand'.replace('s-', s+'-')]; el = J[s+'-elbow']; ax0 = (h-el).normalized(); near = [i for i in ids if (V[i]-h).dot(ax0) > .03 and (V[i]-h).length < .26]
        for f in range(2,6):
            C = [J[f'{s}-finger-{f}-{k}'] for k in (1,2,3,4)]; oth = [[J[f'{s}-finger-{q}-{k}'] for k in (1,2,3,4)] for q in range(1,6) if q != f]
            def dseg(p, c): return min((p - (a + (b-a)*max(0,min(1,(p-a).dot(b-a)/max((b-a).length_squared,1e-9))))).length for a, b in zip(c, c[1:]))
            mine = [i for i in near if dseg(V[i], C) < min(dseg(V[i], o) for o in oth) and (V[i]-C[0]).dot(C[1]-C[0]) > -.004]
            palm = (J[f'{s}-finger-5-1']-J[f'{s}-finger-2-1']).normalized(); axis = palm; flex = axis.cross(C[1]-C[0]); sg = 1 if flex.z < 0 else -1
            for k, ang in ((0,.42),(1,.62),(2,.40)):
                a, b = C[k], C[k+1]; d = (b-a).normalized(); M = [Matrix.Rotation(sg*ang*t/4, 3, axis) for t in range(5)]
                for i in mine:
                    t = max(0, min(4, round(((V[i]-a).dot(d)+.005)/.010*4))); V[i] = a + M[t] @ (V[i]-a)
                for q in range(k+1, 4): C[q] = a + M[4] @ (C[q]-a)
    return V, J
def parte(name, V, faces, sel, color, jitter=.1, sub=0):
    ids = {}; bm = bmesh.new()
    for f in faces:
        if not all(sel(V[i]) for i in f): continue
        for i in f:
            if i not in ids: ids[i] = bm.verts.new(V[i])
        bm.faces.new([ids[i] for i in f])
    if sub: bmesh.ops.subdivide_edges(bm, edges=bm.edges[:], cuts=sub, use_grid_fill=True, smooth=.6)
    return finish(obj(name, bm), color, jitter)
def inflar(o, off, it=4):
    bm = bmesh.new(); bm.from_mesh(o.data); inner = [v for v in bm.verts if not v.is_boundary]
    for _ in range(it): bmesh.ops.smooth_vert(bm, verts=inner, factor=.5, use_axis_x=True, use_axis_y=True, use_axis_z=True)
    bm.normal_update(); N = [(v, v.normal.copy()) for v in bm.verts]
    for v, n in N: v.co += n*off(v.co)
    bmesh.ops.holes_fill(bm, edges=[e for e in bm.edges if e.is_boundary], sides=0); bmesh.ops.triangulate(bm, faces=[f for f in bm.faces if len(f.verts) > 4]); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(o.data); bm.free(); return o
def pliegues(k, J):
    kn, an, el, wa = J['l-knee'].z, J['l-ankle'].z, J['l-elbow'], J['pelvis'].z
    def f(p):
        z = p.z; ax = abs(p.x); a = G(z-kn,.09)*math.sin(z*105 + 4*noise.noise(p*9))*.0040 + G(z-an-.09,.07)*math.sin(z*140 + 4*noise.noise(p*11))*.0050
        if ax > .20: a += G((p - Vector((math.copysign(el.x,p.x),el.y,el.z))).length,.10)*math.sin((ax-p.z)*115 + 4*noise.noise(p*10))*.0042
        else: a += G(z-wa-.06,.06)*math.sin(z*110 + 5*noise.noise(p*7))*.0040 + G(z-wa+.10,.05)*math.sin((z+ax*.8)*120 + 3*noise.noise(p*9))*.0030
        return k*(a + .0075*noise.noise(Vector((p.x*11,p.y*11,p.z*5))) + .0035*noise.noise(p*30))
    return f
PUNTOS = {}
def aclara(o, ec, er):                                         # el horneado ensucia los ojos: se repintan
    c = o.data.color_attributes['Col']
    for i, l in enumerate(o.data.loops):
        p = o.data.vertices[l.vertex_index].co
        for e in ec:
            d = p - e
            if abs(d.length - er*.99) < er*.006: q = d.y/er; k = (.008,.006,.005) if q > .962 else ((.060,.032,.017) if q > .885 else (.36,.33,.30)); c.data[i].color = (*k, 1)
def persona(n, mezcla, alto, ropa, pants, skin, hair, eq=None, loose=1, boots=True, long=False, short=False, old=0, moño=False, barba=0, fold=1, cinto=True, pelo=1, vest=False, largo=0):
    V, J = humano(mezcla, alto); B = GF['body']; nk, wa, an = J['neck'].z, J['pelvis'].z + .055, J['l-ankle'].z; w = .010*loose
    def arm(p):                                                # avance por el brazo: 0 hombro, 1 codo, 2 muñeca
        s = 'l' if p.x < 0 else 'r'; a, b, c = J[s+'-shoulder'], J[s+'-elbow'], J[s+'-hand']
        if abs(p.x) < abs(a.x) or (p.z < wa+.03 and abs(p.x) < abs(b.x)) or p.z < wa-.30: return -1
        t = (p-b).dot((c-b).normalized())/(c-b).length; return 1+t if t > 0 else max(0,(p-a).dot((b-a).normalized())/(b-a).length)
    fin = .55 if short else 1.93; low = an + (.035 if boots else .055)
    chest = J['spine-1'].z; top = lambda p: nk + .004 - .035*max(0,p.y)/.1
    tela = lambda p: arm(p) < fin and p.z > low and (p.z < top(p) or abs(p.x) > .11)
    T = inflar(parte('t', V, B, tela, ropa), lambda p: w*(1.0 + (1.1*G(p.z-low-.05,.12) + .8 if p.z < wa and arm(p) < .5 else 0) + (.55 if arm(p) > .2 else 0) + .8*G(p.z-wa-.05,.09)*(abs(p.x) < .2)))
    P = [T]
    if long: P.append(tube('f', [(0,.012,wa+.10,.140+w,.112+w),(0,.012,wa,.158+w,.128+w),(0,.010,wa-.13,.172+w,.138+w)], (0,0,0), ropa, 32))
    cut = wa - .115 if long else wa
    te = fuse(n+'_tela', P, .0095, .22, ropa, .16, 5, pliegues(fold, J), lambda p, q: pants if p.z < cut and arm(p) < .2 else (tuple(a*.62 for a in ropa) if p.z > nk - .012 and abs(p.x) < .10 else (tuple(a*.8 for a in ropa) if abs(p.x) < .007 and p.y > 0 else None)))
    # piel: cabeza, manos y pies tal cual, con la cara pintada
    E = J['l-eye'].copy(), J['r-eye'].copy(); M = J['mouth']; eyes = [i for f in GF['helper-l-eye'] for i in f]; er = max((V[i]-sum((V[j] for j in eyes), Vector())/len(eyes)).length for i in eyes); ec = [sum((V[i] for i in {i for f in GF[f'helper-{s}-eye'] for i in f}), Vector())/len({i for f in GF[f'helper-{s}-eye'] for i in f}) for s in 'lr']
    head = [v for v in V[:13380] if v.z > ec[0].z-.02 and abs(v.x) < .1]; hz = max(v.z for v in head); mid = (max(v.y for v in head)+min(v.y for v in head))/2; ez = ec[0].z
    nose = max((v for v in V[:13380] if abs(v.x) < .02 and ez-.06 < v.z < ez), key=lambda v: v.y); mz = nose.z - .034*alto/1.72; dark = tuple(a*.45 for a in skin); lip = (skin[0]*.80, skin[1]*.52, skin[2]*.55)
    def scalp(p):
        f = (p.y-mid)/.09; a = abs(p.x)/.075; line = ez + .062 - .012*a*a + .010*noise.noise(p*60) if f > .15 else ez + .062 - .085*min(1,(.15-f)/.55)
        return p.z > line and not (abs(p.x) > .066 and -.028 < p.y-mid < .012 and p.z < ez+.028)
    H = parte('h', V, B, lambda p: p.z > nk-.045 and abs(p.x) < .13, skin, .08, 1)
    def cara(p, q):
        ax = abs(p.x); front = p.y > mid + .035
        if scalp(p): return hair
        c = Vector(skin); k = 1
        if front:
            if G(p.x,.024)*G(p.z-mz-.0015*math.cos(p.x*180),.0072) > .42: c = Vector(lip)
            for o in ec:
                dx, dz = abs(p.x)-abs(o.x), p.z-o.z
                b = G(dz-.0215+.22*max(0,dx-.008)-.05*min(0,dx+.004),.0027)*max(0,min(1,(dx+.021)/.008,(.026-dx)/.012)); c = c.lerp(Vector(hair), min(.80,b*1.1)*.9)
                k *= 1 - .12*G(dx,.018)*G(dz+.014,.008)*(1+old) - .15*G(dx,.02)*G(dz-.008,.006)
            k *= 1 + .0*ax; c = c.lerp(Vector((skin[0]*1.10,skin[1]*.80,skin[2]*.78)), .45*G(ax-.036,.018)*G(p.z-nose.z-.004,.018) + .5*G(p.x,.012)*G(p.z-nose.z,.010))
            if barba: c = c.lerp(Vector((.10,.085,.075)), barba*(1 if p.z < nose.z-.004 else 0)*max(0,1-G(p.x,.024)*G(p.z-mz,.008)*1.6)*(.6+.4*noise.noise(p*90)))
        k *= 1 + .10*noise.noise(p*55) + .06*noise.noise(p*170); return tuple(c*k)
    tint(H, cara); parts = [H]
    if pelo:
        hs = parte('pe', V, B, lambda p: p.z > nk+.02 and abs(p.x) < .1 and scalp(p), hair, .5, 1); bm = bmesh.new(); bm.from_mesh(hs.data); bm.normal_update()
        for v in bm.verts: q = 0 if v.is_boundary else 1; v.co += v.normal*(.0006 + q*pelo*(.0075 + .0045*noise.noise(Vector((v.co.x*170,v.co.y*22,v.co.z*30)))))
        bm.to_mesh(hs.data); bm.free(); parts.append(hs)
        if largo:                                               # melena: cortina de mechones desde las sienes hasta la nuca
            bm = bmesh.new(); prev = None; Z0, Z1 = ez + .070, ez - largo; hb = min(v.y for v in head); hw = max(abs(v.x) for v in head if v.z > ez+.045)
            for i in range(17):
                t = i/16; z = Z0 + (Z1-Z0)*t; sube = math.sin(min(1, t*2.2+.25)*math.pi/2); fila = []
                for k in range(61):
                    a = -1.72 + 3.44*k/60; me_ = .0035*math.sin(a*31+t*2.5) + .004*noise.noise(Vector((a*4, t*3, 2))); cae = .010*t*math.cos(a)
                    rx, ry = (hw-.010+.016*sube)+me_, (mid-hb+.004+.010*sube)+me_-cae; borde = max(0, abs(a)-1.30)/.42
                    fila.append(bm.verts.new((rx*math.sin(a)*(1+.05*t), mid - ry*math.cos(a) + .012*borde*(1-t), z - .012*noise.noise(Vector((a*9, 1, 5)))*t + .010*borde*(1-t))))
                if prev:
                    for k in range(60): bm.faces.new((prev[k], prev[k+1], fila[k+1], fila[k]))
                prev = fila
            bmesh.ops.recalc_face_normals(bm, faces=bm.faces); mel = finish(obj('mel', bm), hair, .7); so = mel.modifiers.new('s','SOLIDIFY'); so.thickness = .010; so.offset = 0; bpy.context.view_layer.update(); mel2 = bpy.data.meshes.new_from_object(mel.evaluated_get(bpy.context.evaluated_depsgraph_get())); mel.modifiers.clear(); mel.data = mel2; parts.append(mel)
        if moño: parts.append(ball('b', .040, (0,mid-.118,ez+.030), hair, (1.1,.85,1), 20, 14, jitter=.5))
    for c in ec:
        e = ball('e', er*.99, (0,0,0), (.50,.46,.42), u=28, v=20, jitter=0); tint(e, lambda p, q: (.008,.006,.005) if p.y > er*.972 else ((.060,.032,.017) if p.y > er*.895 else ((.03,.018,.012) if p.y > er*.875 else None))); e.location = c; parts.append(e)
    for s in 'lr':
        for k in '1': parts.append(parte('pp', V, GF[f'helper-{s}-eyelashes-{k}'], lambda p: True, (.012,.010,.009), 0))
    m = parte('m', V, B, lambda p: arm(p) > (fin-.12 if short else 1.80), skin, .12); tint(m, lambda p, q: tuple(a*(1+.12*noise.noise(p*70)) for a in skin)); parts.append(m)
    ext = []
    for s in 'lr':
        A = J[s+'-ankle']; toe = J[s+'-toe-1-2']; rz = -math.atan2(toe.x-A.x, toe.y-A.y)
        if boots:
            b = [loft('pie', [(-.075,.036,.036,.032),(-.04,.044,.046,.042),(.02,.047,.046,.044),(.09,.050,.034,.032),(.15,.044,.030,.027),(.185,.030,.026,.018)], (.028,.022,.017), 22, .85), loft('su', [(-.082,.036,.010,.010),(0,.046,.010,.011),(.09,.053,.010,.011),(.192,.030,.012,.010)], BLACK, 20, .7), limb('ca', [(0,-.012,.05),(0,-.012,.12),(0,-.010,.185)], [.050,.047,.051], (.032,.034,.022), 18)]
            for k in range(6): b.append(cyl('ag', .0032,.0032,.050, (0,.052+.010*max(0,2-k)*2.2,.070+.020*k), (.02,.018,.014), (0,math.pi/2,.25*(-1)**k), 6))
            q = merge('b', b); q.location = (A.x,A.y,0); q.rotation_euler = (0,0,rz); ext.append(q)
        else:
            sg = -1 if s == 'l' else 1; parts.append(parte('pie', V, B, lambda p: p.z < an+.10 and p.x*sg > 0, skin, .15)); q = loft('su', [(-.075,.034,-.004,.007),(0,.040,-.004,.007),(.08,.048,-.004,.007),(.155,.036,-.004,.007)], (.03,.022,.016), 18, .7); q.location = (A.x,A.y,0); q.rotation_euler = (0,0,rz); ext.append(q)
    pi = merge(n+'_piel', parts)
    from mathutils.bvhtree import BVHTree
    tr = BVHTree.FromPolygons([v.co for v in te.data.vertices], [p.vertices[:] for p in te.data.polygons])
    def pega(ang, z, out=0):
        d = Vector((math.sin(ang), math.cos(ang), 0)); h = tr.ray_cast(Vector((0,.005,z)) + d*.40, -d)
        q = (h[0] if h[0] else Vector((0,.005,z)) + d*.14); return q + d*out
    def funda(ang, z, sx, sy, sz, col): o = box('fu', (sx,sy,sz), (0,0,0), col, .008, (0,0,0), .93, .25); o.location = pega(ang, z, sy*.42); o.rotation_euler = (0,0,-ang); return o
    def anillo(z, h, col, out=.006): return merge('an', [limb('an', [pega(6.2832*k/36, z, out) for k in range(37)], [h]*37, col, 8)])
    sho = J['l-shoulder'].z
    def tira(a0, a1, z0, z1, r, col): return limb('ti', [pega(a0+(a1-a0)*k/6, z0+(z1-z0)*k/6, .004) for k in range(7)], [r]*7, col, 8)
    if cinto: ext.append(anillo(wa+.025, .013, W if eq else (.05,.035,.02)))
    if eq == 'us':
        ch = parte('v', V, B, lambda p: wa+.03 < p.z < nk-.035 and arm(p) < .03 and abs(p.x) < .19, OLIVE); ch = inflar(ch, lambda p: .030 + .004*noise.noise(p*14)); ch = fuse('v', [ch], .011, .30, (.082,.086,.046), .2, 3, lambda p: .003*math.sin(p.z*62)+.004*noise.noise(p*16), lambda p, q: (.055,.058,.032) if abs(p.x) < .010 and p.y > 0 else None); ext.append(ch)
        tr = BVHTree.FromPolygons([v.co for v in ch.data.vertices], [p.vertices[:] for p in ch.data.polygons])
        for q in (-1,1): ext += [funda(q*.62, wa+.03, .075,.042,.10, W), funda(q*2.15, wa+.01, .085,.075,.125, OLIVE), tira(q*.42, q*.50, wa+.06, sho-.02, .011, W), tira(math.pi-q*.35, math.pi-q*.42, wa+.06, sho-.02, .011, W)]
        ext += [funda(math.pi, wa+.27, .27,.11,.30, (.075,.08,.04)), funda(.50, wa+.30, .05,.03,.10, (.05,.055,.03))]; ro = limb('ro', [(-.17,0,0),(-.08,-.004,.003),(.08,-.004,.003),(.17,0,0)], [.046,.052,.052,.046], OLIVE_D, 16); ro.location = pega(math.pi, wa+.27, .055)+Vector((0,0,.20)); ext.append(ro)
    if eq == 'vn':
        for k in range(-2,3): ext.append(funda(k*.42, wa+.17, .058,.042,.155, (.16,.14,.075)))
        for q in (-1,1): ext += [tira(q*.80, q*.42, wa+.24, sho-.01, .010, (.12,.10,.05)), tira(math.pi+q*.7, math.pi-q*.4, wa+.18, sho-.01, .010, (.12,.10,.05))]
    if eq == 'of':
        for q in range(2): ext += [funda(q*2*.38-.38, wa+.30, .10,.010,.105, ropa)]
        for r in range(3): ext.append(funda(-.38, wa+.365+.013*r, .085-.0*r,.006,.011, ((.30,.05,.04),(.05,.09,.22),(.40,.33,.12))[r]))
    eqp = merge(n+'_equipo', ext) if ext else None; obs = [o for o in (te, pi, eqp) if o]; bake_ao(obs, .14, .72, 24); aclara(pi, ec, er)
    dd = pi.modifiers.new('d','DECIMATE'); dd.ratio = .55; dg = bpy.context.evaluated_depsgraph_get(); bpy.context.view_layer.update(); me = bpy.data.meshes.new_from_object(pi.evaluated_get(bpy.context.evaluated_depsgraph_get())); pi.modifiers.clear(); pi.data = me
    r = lambda v: [round(x,4) for x in (v.x, v.z, -v.y)]
    PUNTOS[n] = {k: r(J[a]) for k, a in dict(cadera='pelvis', lomo='spine-3', pecho='spine-1', cuello='neck', cabeza='head', homI='l-shoulder', codI='l-elbow', munI='l-hand', homD='r-shoulder', codD='r-elbow', munD='r-hand', musI='l-upper-leg', rodI='l-knee', tobI='l-ankle', pieI='l-toe-3-1', musD='r-upper-leg', rodD='r-knee', tobD='r-ankle', pieD='r-toe-3-1').items()}; PUNTOS[n]['alto'] = round(hz,3); PUNTOS[n]['gorro'] = r(Vector((0, mid, ez+.036)))
    return obs
def casco(net=True):
    def shell(v):
        if v.z < .03: v.x *= 1.04; v.y *= 1.05
        return v
    h = ball('h', .131, (0,0,0), OLIVE, (.94,1.08,1.02), 40, 24, cut=0, jitter=.2, shape=shell); tint(h, lambda p, n: ((.055,.075,.03) if noise.noise(p*17) > .12 else ((.13,.10,.05) if noise.noise(p*17+Vector((9,3,1))) > .2 else None)))
    b = tube('bd', [(0,0,.022,.129,.148),(0,0,.040,.127,.146)], (0,0,0), (.04,.045,.02), 36); return [h, b]
def poner(name, parts, tr, ao=True):
    o = merge(name, parts); o.location = tr; bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o; bpy.ops.object.transform_apply(location=True); return o
def correa(pts, w, col): return limb('co', pts, [w]*len(pts), col, 8, .35)
def funda(x, y, z, sx, sy, sz, col, rz=0): return box('fu', (sx,sy,sz), (x,y,z), col, .008, (0,0,rz), .94)
W = (.105,.105,.062)
def nonla():
    n = 48; bm = bmesh.new(); rows = []
    for i in range(15):
        t = i/14; rows.append([bm.verts.new((math.cos(6.2832*k/n)*(.003+.215*t), math.sin(6.2832*k/n)*(.003+.215*t), .150*(1-t)**1.05 + .0022*(i%2) + .002*noise.noise(Vector((k*.7,i,0))))) for k in range(n)])
    for a, b in zip(rows, rows[1:]):
        for k in range(n): bm.faces.new((a[k], a[(k+1)%n], b[(k+1)%n], b[k]))
    o = obj('nl', bm); m = o.modifiers.new('s','SOLIDIFY'); m.thickness = .004; dg = bpy.context.evaluated_depsgraph_get(); bpy.context.view_layer.update(); o.data = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); o.modifiers.clear(); o = finish(o, (.42,.33,.18), .3); return [o]
S1, S2, S3, S4 = (.40,.225,.140), (.150,.078,.046), (.42,.255,.155), (.52,.315,.225)
OL, OLp = (.112,.122,.060), (.098,.108,.052)
Y = 'averagemuscle-averageweight'; U = 'universal-male-young-'+Y; UF = 'universal-female-young-'+Y
persona('soldado', {'caucasian-male-young':.55,'asian-male-young':.45,U:1}, 1.74, OL, OLp, S1, HAIR, 'us', loose=1.5, barba=.12)
persona('reed', {'african-male-young':1,U:.5,'universal-male-young-maxmuscle-averageweight':.5}, 1.80, OL, OLp, S2, HAIR, 'us', loose=1.4, barba=.2)
persona('blanco', {'caucasian-male-young':1,U:.4,'universal-male-young-averagemuscle-minweight':.6}, 1.77, OL, OLp, S4, (.10,.06,.03), 'us', loose=1.6, barba=.18)
persona('norte', {'asian-male-young':1,'universal-male-young-averagemuscle-minweight':.8,U:.2}, 1.64, (.135,.140,.072), (.125,.130,.066), S3, HAIR, 'vn', loose=1.5)
persona('oficial', {'caucasian-male-old':.75,'caucasian-male-young':.25,'universal-male-old-averagemuscle-maxweight':.35,'universal-male-old-'+Y:.65}, 1.80, (.27,.225,.13), (.25,.205,.115), S4, (.34,.33,.31), 'of', loose=1.0, old=1, fold=.7, pelo=.5)
persona('viejo', {'asian-male-old':1,'universal-male-old-averagemuscle-minweight':.9,'universal-male-old-'+Y:.1}, 1.60, (.060,.052,.045), (.045,.042,.040), (.33,.19,.11), (.42,.41,.38), None, loose=2.3, boots=False, long=True, old=1.2, fold=1.3, barba=0, cinto=False)
persona('mujer', {'asian-female-young':.7,'asian-female-old':.3,UF:.7,'universal-female-old-'+Y:.3}, 1.56, (.28,.15,.13), (.03,.03,.032), S3, HAIR, None, loose=1.7, boots=False, long=True, moño=True, cinto=False, largo=.045)
persona('maestro', {'asian-male-young':1,'universal-male-young-averagemuscle-minweight':.6,U:.4}, 1.66, (.50,.48,.42), (.13,.12,.10), S3, HAIR, None, loose=1.5, boots=False, short=True, pelo=1.3)
persona('nina', {'asian-female-child':1,'universal-female-child-'+Y:1}, 1.22, (.42,.40,.36), (.05,.05,.07), S3, HAIR, None, loose=1.2, boots=False, long=True, pelo=1.5, cinto=False, largo=.085)
persona('elena', {'caucasian-female-young':.6,'asian-female-young':.4,UF:1}, 1.62, (.34,.10,.085), (.30,.25,.17), (.43,.25,.16), (.022,.013,.009), None, loose=1.1, boots=False, long=True, short=True, pelo=1.6, cinto=False, largo=.175)
AC = [poner('gorro_casco', casco(), (0,0,0)), poner('gorro_nonla', nonla(), (0,0,0))]
sal = ball('s', .122, (0,0,0), (.135,.135,.07), (.95,1.06,.92), 36, 22, cut=0); ala = tube('al', [(0,0,.004,.165,.182),(0,0,.012,.120,.134)], (0,0,0), (.12,.12,.06), 40); AC.append(poner('gorro_salacot', [sal, ala], (0,0,0)))
gp = [tube('g', [(0,0,0,.080,.100),(0,0,.045,.084,.104),(0,.0,.07,.118,.132),(0,.005,.080,.112,.126),(0,.005,.088,.02,.02)], (0,0,0), (.25,.205,.115), 36), loft('vi', [(.085,.070,.004,.004),(.12,.060,-.004,.004),(.148,.030,-.012,.003)], BLACK, 20, .8)]; AC.append(poner('gorro_general', gp, (0,0,0)))
# fusiles vistos de lejos: cañón hacia +y, origen en el puño
def fusil(name, wood, mag):
    p = [loft('c', [(-.34,.019,-.055,.062),(-.30,.020,-.045,.058),(-.16,.018,-.008,.034),(-.06,.019,.006,.028),(.02,.021,.012,.030),(.16,.021,.014,.026),(.38,.017,.016,.019)], wood, 18, .75), cyl('b', .0095,.0085,.50, (0,.55,.020), STEEL, (math.pi/2,0,0), 12), box('r', (.030,.20,.040), (0,.04,.040), STEEL, .005), cyl('m', .013,.012,.06, (0,.80,.020), STEEL, (math.pi/2,0,0), 12), box('mi', (.004,.012,.035), (0,.72,.045), STEEL, .002)]
    if mag == 'recto': p.append(box('ma', (.024,.075,.11), (0,.085,-.065), STEEL, .004, (.10,0,0)))
    else: p.append(limb('ma', [(0,.085,-.01),(0,.095,-.08),(0,.125,-.15),(0,.170,-.20)], [.030,.030,.029,.026], STEEL, 10, .45))
    p.append(limb('pu', [(0,-.045,-.005),(0,-.075,-.075)], [.018,.016], wood, 10)); return poner(name, p, (0,0,0))
AC += [fusil('fusil_us', (.13,.07,.035), 'recto'), fusil('fusil_norte', (.17,.075,.030), 'curvo')]
bake_ao(AC, .12, .6, 24) if False else None
bpy.ops.export_scene.gltf(filepath=SAL, export_format='GLB', export_yup=True, export_apply=True, export_animations=False, export_materials='NONE', export_texcoords=False, export_vertex_color='ACTIVE')
import json; json.dump(PUNTOS, open(SAL.replace('.glb','.json'),'w'))
for o in bpy.data.objects: print(o.name, len(o.data.polygons))
