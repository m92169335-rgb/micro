# ANTS: modela en Blender la hormiga y el bosque; guarda ANTS.blend y exporta modelos.bin
# Uso: python3 crear.py   (con el paquete bpy)
import bpy, math, os, struct, json, random
import numpy as np
from mathutils import Vector, noise, Matrix
from mathutils.bvhtree import BVHTree
HERE=os.path.dirname(os.path.abspath(__file__)); OUT=os.path.join(HERE,'..','src','modelos.bin')
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene; EXP={}; rnd=random.Random(4)
sin,cos,pi=math.sin,math.cos,math.pi
B=lambda x,y,z:Vector((x,-z,y))          # juego (Y arriba, Z adelante) -> Blender
def nz(p,s,o=4): return noise.fractal(Vector(p)*s,1.0,2.0,o)
def mix(a,b,t):
    t=max(0,min(1,t)); return tuple(x+(y-x)*t for x,y in zip(a,b))
def smooth(a,b,x):
    t=max(0,min(1,(x-a)/(b-a))); return t*t*(3-2*t)
def add(name,V,F,group,color,mods=(),closed=True):
    me=bpy.data.meshes.new(name); me.from_pydata([B(*v) for v in V],[],F); me.validate(); me.update()
    ob=bpy.data.objects.new(name,me); scene.collection.objects.link(ob)
    for k,p in mods:
        m=ob.modifiers.new(k,k)
        for a,b in p.items(): setattr(m,a,b)
    me.polygons.foreach_set('use_smooth',[True]*len(me.polygons))
    EXP.setdefault(group,[]).append((ob,color,closed)); return ob
def ell(c,r,seg=32,rings=20,fn=None):
    V=[];F=[]
    for i in range(rings+1):
        t=pi*i/rings
        for j in range(seg):
            a=2*pi*j/seg; d=Vector((sin(t)*cos(a),cos(t),sin(t)*sin(a))); k=fn(d) if fn else 1
            V.append((c[0]+r[0]*d.x*k,c[1]+r[1]*d.y*k,c[2]+r[2]*d.z*k))
            if i<rings:
                k2=(j+1)%seg; F.append((i*seg+j,i*seg+k2,(i+1)*seg+k2,(i+1)*seg+j))
    return V,F
def join(L):
    V=[];F=[]
    for v,f in L:
        o=len(V); V+=v; F+=[tuple(i+o for i in q) for q in f]
    return V,F
def tube(P,R,seg=12,shape=None):
    P=[Vector(p) for p in P]; n=len(P); V=[];F=[];ref=None
    for i in range(n):
        t=(P[min(i+1,n-1)]-P[max(i-1,0)]).normalized()
        if ref is None: ref=t.orthogonal().normalized()
        ref=(ref-t*ref.dot(t)).normalized(); s=t.cross(ref)
        for j in range(seg):
            a=2*pi*j/seg; r=R[i]*(shape(i,a) if shape else 1); V.append(tuple(P[i]+(ref*cos(a)+s*sin(a))*r))
    F=[(i*seg+j,i*seg+(j+1)%seg,(i+1)*seg+(j+1)%seg,(i+1)*seg+j) for i in range(n-1) for j in range(seg)]
    for i in (0,n-1):
        c=len(V); V.append(tuple(P[i]))
        for j in range(seg):
            q=(c,i*seg+j,i*seg+(j+1)%seg); F.append(q if i else q[::-1])
    return V,F
def spline(C,n):
    C=[Vector(c) for c in C]; out=[]
    for s in range(len(C)-1):
        a,b,c,d=C[max(s-1,0)],C[s],C[s+1],C[min(s+2,len(C)-1)]
        for i in range(n):
            t=i/n; out.append(.5*((2*b)+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3))
    return out+[C[-1]]
ORG=lambda v,it=6:(('REMESH',dict(mode='VOXEL',voxel_size=v,use_smooth_shade=True)),('SMOOTH',dict(factor=.5,iterations=it)))

# ===================== HORMIGA
RED=(.215,.050,.017); DEEP=(.085,.018,.008); DARK=(.020,.007,.005)
def body(p,n):
    c=mix(DEEP,RED,.5+.6*nz(p,4)); return mix(c,DARK,smooth(.2,.9,n[1])*.3)+(.40,)
def headc(p,n): return mix(body(p,n)[:3],DARK,smooth(.36,.56,p[2])*.6)+(.32,)
def legc(p,n): return mix(RED,DARK,.15+.55*p[2]+.15*nz(p,6))+(.42,)
def gasc(p,n):
    s=(-p[2]-.02)*7.2; edge=smooth(.80,.97,s%1)
    return mix((.050,.013,.008),(.30,.10,.035),edge*.75)+(.26,)
EYE=lambda p,n:(.012,.009,.008,.16)
HAIR=lambda p,n:(.55,.30,.12,.55)
add('Torax',*join([ell((0,.055,.29),(.19,.185,.23)),ell((0,.085,.05),(.15,.15,.19)),ell((0,.03,-.20),(.14,.15,.18)),
  ell((0,-.01,-.38),(.05,.05,.10)),ell((0,.05,-.455),(.075,.13,.05)),ell((0,0,-.54),(.05,.05,.08)),ell((0,.03,.50),(.072,.072,.10)),
  *[tube([(s*.09,.12,-.27),(s*.125,.21,-.34),(s*.14,.27,-.42)],[.036,.024,.008],10) for s in(1,-1)],
  *[ell((s*.13,-.06,z),(.075,.075,.085)) for s in(1,-1) for z in(.30,.05,-.17)]]),'thorax',body,ORG(.0125,5))
add('Cabeza',*join([ell((0,.01,.25),(.25,.185,.26)),ell((.125,.03,.10),(.135,.135,.13)),ell((-.125,.03,.10),(.135,.135,.13)),
  ell((0,-.035,.45),(.155,.095,.085)),ell((0,.08,.42),(.05,.05,.12)),*[ell((s*.09,.10,.42),(.045,.045,.045)) for s in(1,-1)],
  ell((0,-.11,.32),(.13,.06,.16))]),'head',headc,ORG(.0125,5))
fib=[]
for i in range(420):
    y=1-2*(i+.5)/420; a=i*2.399963; r=math.sqrt(1-y*y); fib.append(Vector((r*cos(a),y,r*sin(a))))
from mathutils.kdtree import KDTree
kd=KDTree(420); [kd.insert(p,i) for i,p in enumerate(fib)]; kd.balance()
def facet(d): return 1.03-.05*min(1,(kd.find(d)[2]/.095)**2)
for s in(1,-1): add('Ojo',*ell((.222*s,.065,.30),(.045,.072,.085),64,44,facet),'head',EYE)
def ringf(d):
    s=(-(-.43+.45*d.z)-.02)*7.2; f=s%1; return 1+.030*smooth(0,.12,f)*(1-smooth(.88,1,f))
add('Abdomen',*ell((0,.04,-.43),(.33,.30,.45),64,90,ringf),'gaster',gasc)
add('Aguijon',*tube([(0,.0,-.84),(0,-.02,-.93)],[.03,.004],8),'gaster',gasc)
for s,nm in((1,'mandL'),(-1,'mandR')):
    P=[];R=[]
    for i in range(18):
        t=i/17; P.append((s*(.10*sin(t*2.4)-.15*t*t),-.02*t,.33*t)); R.append(.058*(1-t)**.55+.007)
    add('Mandibula',*tube(P,R,16,lambda i,a:1+.18*cos(a)),nm,lambda p,n:mix((.20,.035,.012),DARK,p[2]*3.6)+(.24,))
    for i in range(5):
        a=Vector(P[6+i*2]); add('Diente',*tube([a,a+Vector((-s*(.055-.005*i),0,.016))],[.020-.002*i,.003],8),nm,lambda p,n:DARK+(.22,))
add('Escapo',*tube([(0,0,i/14) for i in range(15)],[.019+.011*(i/14)**2 for i in range(15)],12),'scape',legc)
add('Funiculo',*tube([(0,0,i/110) for i in range(111)],[(.018+.017*i/110)*(.70+.30*abs(sin(i/110*pi*11))**.6) for i in range(111)],12),'funiculus',legc)
def seg(n,a,m,b,g): add(n,*tube([(0,0,i/20) for i in range(21)],[a+(b-a)*i/20+(m-(a+b)/2)*sin(pi*i/20)**1.2 for i in range(21)],14),g,legc)
seg('Coxa',.062,.074,.046,'coxa'); seg('Femur',.036,.060,.034,'femur'); seg('Tibia',.030,.041,.027,'tibia')
for s in(1,-1): add('Espolon',*tube([(s*.02,-.02,.95),(s*.045,-.05,1.06)],[.010,.002],6),'tibia',legc)
add('Tarso',*tube([(0,0,i/60) for i in range(61)],[(.021-.007*i/60)*(.66+.34*abs(sin(i/60*pi*5))**.5) for i in range(61)],10),'tarsus',legc)
for s in(1,-1): add('Garra',*tube([(0,0,.96),(s*.020,.012,1.10),(s*.032,-.012,1.22)],[.009,.007,.002],6),'tarsus',lambda p,n:DARK+(.3,))
add('Rodilla',*ell((0,0,0),(.041,.041,.041),16,12),'knee',legc)

# ===================== BOSQUE
def gh(x,z):
    r=math.hypot(x,z); h=.75*nz((x,0,z),.085)+.16*nz((x,5,z),.45)+.035*nz((x,9,z),1.6)
    m=math.hypot(x,z+1)   # hormiguero destruido: monticulo con crater
    h+=3.0*math.exp(-(m/6.2)**2)*(1+.16*nz((x,2,z),.7))-3.1*math.exp(-(m/2.3)**2)
    e=min(1.5,max(0,(r-30)/10)); return h+e*e*4
def soil(p,n):
    m=smooth(-.02,.40,nz(p,.13)+.35*nz(p,.7))*smooth(.75,.95,n[1])*smooth(7,11,math.hypot(p[0],p[2]+1))
    dry=math.exp(-(math.hypot(p[0],p[2]+1)/7)**2)
    return mix(mix((.62,.46,.33),(1.0,.72,.48),dry),(.150,.185,.050),m)+(m,)
def barkc(p,n):
    m=smooth(.15,.75,n[1])*smooth(-.15,.35,nz(p,.22)); return mix((.60,.56,.52),(.150,.200,.045),m)+(m,)
def rockc(p,n):
    m=smooth(.35,.9,n[1])*smooth(-.1,.4,nz(p,.3)); return mix((.74,.73,.69),(.165,.205,.055),m)+(m,)
N,S=230,42
V=[];
for i in range(N+1):
    for j in range(N+1):
        x,z=(j/N*2-1),(i/N*2-1); x=S*(.55*x+.45*x**3); z=S*(.55*z+.45*z**3); V.append((x,gh(x,z),z))
F=[(i*(N+1)+j,(i+1)*(N+1)+j,(i+1)*(N+1)+j+1,i*(N+1)+j+1) for i in range(N) for j in range(N)]
add('Suelo',V,F,'soil',soil,closed=False)
def rock(c,r,seed,seg=64):
    def f(d):
        q=d*1.15+Vector((seed*7.3,0,seed)); k=1+.34*nz(q,1.0,3)+.09*nz(q,3.2,3); a=nz(q,.8,1); return k-.10*max(0,a)
    V,F=ell((0,0,0),r,seg,int(seg*.65),f); a=seed*1.7
    V=[(c[0]+x*cos(a)+z*sin(a),gh(c[0],c[2])+c[1]+y,c[2]-x*sin(a)+z*cos(a)) for x,y,z in V]
    add('Piedra',V,F,'rock',rockc)
for i,(c,r) in enumerate([((14,1.6,7),(4.8,4.4,4.2)),((19,.8,1),(2.6,2.2,3)),((10,.3,13),(1.8,1.5,1.7)),((-4,1.2,19),(3.4,3.2,2.8)),((22,1.8,-14),(5,5.2,4)),
   ((-9,.2,-12),(1.5,1.2,1.8)),((-25,1,15),(4,3.4,4)),((6,.1,-9),(1.1,.8,1.0)),((30,2,14),(6,6,5))]): rock(c,r,i+1,72 if r[0]>3 else 44)
def root(C,r0,r1,seed,n=22,seg=44):
    P=spline(C,n); L=len(P)-1
    add('Raiz',*tube(P,[r0+(r1-r0)*i/L for i in range(L+1)],seg,lambda i,a:1+.05*sin(a*7+i*.07+seed)+.035*sin(a*13-i*.11)+.16*noise.noise(Vector((cos(a),sin(a),i*.09+seed))*1.5)),'bark',barkc)
root([(-6,9,-36),(-8,5,-27),(-13,4.6,-18),(-16,6.4,-8),(-15,6.6,2),(-11,4.6,10),(-10,1.0,17),(-12,-3,23)],2.6,1.2,1)
root([(8,9,-37),(12,4.5,-29),(13,2.2,-21),(11,-.2,-14),(10,-3,-8)],2.5,1.1,2)
root([(-14,6,-37),(-24,3,-30),(-31,1.4,-20),(-35,-2,-10)],2.4,1.2,3)
root([(-14.5,5.5,-5),(-20,5.6,-1),(-25,2.5,3),(-28,-2,6)],1.0,.55,4,16,28)
def trunk(i,a): return 1+.05*sin(a*9)+.035*sin(a*23+i*.05)+.10*noise.noise(Vector((cos(a)*2,sin(a)*2,i*.05)))
add('Tronco',*tube([(0,-4+i*.9+max(0,i-40)*2.2,-50) for i in range(66)],[15+9*math.exp(-i*.16) for i in range(66)],150,trunk),'bark',barkc)
root([(3,.9,14),(9,1.5,18),(16,.9,20),(21,1.0,24)],.42,.28,6,12,18)
# hojas secas: gruesas y curvadas, se puede caminar sobre ellas
def leaf(c,L,yaw,tilt,curl,col,k):
    U,W=34,17; top=[]
    for i in range(U+1):
        u=i/U; w=.36*L*sin(pi*u**.8)**.85*(1+.10*abs(sin(u*pi*9)))+.02*L
        for j in range(W):
            v=j/(W-1)*2-1; vein=.05*math.exp(-(v*9)**2)+.022*max(0,cos((u*11-abs(v)*2.6)*2*pi))**6
            top.append(Vector((v*w,curl*L*(.42*v*v*w/(.36*L)+.9*(u-.5)**2)+vein+.05*nz((v*2,u*3,k),1.0),(u-.5)*L)))
    M=Matrix.Rotation(yaw,3,'Y')@Matrix.Rotation(tilt,3,'X'); y0=gh(c[0],c[2]); P=[M@p for p in top]
    base=[(c[0]+p.x,y0+c[1]+p.y,c[2]+p.z) for p in P]
    n=len(base); V=base+[(x,y-.085,z) for x,y,z in base]; F=[]
    q=lambda i,j:i*W+j
    for i in range(U):
        for j in range(W-1):
            F.append((q(i,j),q(i+1,j),q(i+1,j+1),q(i,j+1))); F.append(tuple(n+a for a in(q(i,j+1),q(i+1,j+1),q(i+1,j),q(i,j))))
        for j,fl in((0,0),(W-1,1)):
            f=(q(i,j),q(i,j)+n,q(i+1,j)+n,q(i+1,j)); F.append(f[::-1] if fl else f)
    for i,fl in((0,1),(U,0)):
        for j in range(W-1):
            f=(q(i,j),q(i,j)+n,q(i,j+1)+n,q(i,j+1)); F.append(f[::-1] if fl else f)
    def lc(p,nn):
        d=nz((p[0]+k*9,p[1],p[2]),.7); c2=mix(col,tuple(x*.38 for x in col),smooth(-.1,.5,d)); return c2+(.62,)
    add('Hoja',V,F,'leaf',lc)
for i,(c,L,y,t,cu) in enumerate([((7,.35,3),7,.5,.05,.16),((-6,.3,7),6.5,2.2,-.08,.20),((2,.9,17),8,1.2,.22,.17),((-20,.4,20),8,.2,.05,.2),((18,.5,-6),7.5,2.8,-.12,.18),
   ((-7,.35,-9),6,4.0,.08,.22),((24,.5,8),7,5.1,.1,.2),((-22,.4,8),6.5,3.3,-.05,.17),((6,.4,24),7.5,.9,-.1,.2),((3,.4,-16),6.5,2.0,.06,.2),((-29,.5,-4),8,1.0,.1,.18)]):
    leaf(c,L,y,t,cu,[(.42,.17,.045),(.50,.25,.06),(.30,.12,.05),(.55,.33,.08)][i%4],i)
def mush(x,z,h,r,k):
    y=gh(x,z); lean=(.12*sin(k*2.1)*h,.12*cos(k*1.3)*h)
    P=[(x+lean[0]*(i/16)**2,y-.6+(h+.6)*i/16,z+lean[1]*(i/16)**2) for i in range(17)]
    st=lambda p,n:mix((.62,.50,.36),(.42,.30,.19),smooth(-.2,.5,nz(p,1.4)))+(.55,)
    add('Tallo',*tube(P,[r*(.30-.10*sin(i/16*pi)) for i in range(17)],26,lambda i,a:1+.03*sin(a*13)),'fungus',st)
    prof=[(0,.62),(.25,.60),(.5,.52),(.72,.39),(.90,.20),(1,.0),(.985,-.07),(.90,-.06),(.70,.05),(.45,.12),(.15,.14),(0,.14)]
    pts=[]
    for a,b in zip(prof,prof[1:]): pts+=[(a[0]+(b[0]-a[0])*t/4,a[1]+(b[1]-a[1])*t/4) for t in range(4)]
    pts.append(prof[-1]); G=56; V=[];cx,cy,cz=P[-1]; cy-=.14*r
    for i,(a,b) in enumerate(pts):
        for j in range(G):
            t=2*pi*j/G; w=1+.05*nz((cos(t),sin(t),k),1.2,2); gill=(.035*(j%2)) if 27<i<44 else 0
            V.append((cx+a*r*w*cos(t),cy+(b+gill)*r+.02*r*nz((a*cos(t)*3,a*sin(t)*3,k),1),cz+a*r*w*sin(t)))
    F=[(i*G+j,i*G+(j+1)%G,(i+1)*G+(j+1)%G,(i+1)*G+j) for i in range(len(pts)-1) for j in range(G)]
    def cap(p,n):
        d=math.hypot(p[0]-cx,p[2]-cz)/r
        if p[1]<cy+.10*r and n[1]<.1: return (.66,.52,.36,.7)
        spot=smooth(.28,.42,noise.noise(Vector((p[0],p[1],p[2]))*2.1/r*1.6)); return mix(mix((.46,.10,.035),(.62,.27,.09),d*d),(.85,.75,.58),spot*.8)+(.34,)
    add('Sombrero',V,F,'fungus',cap)
for a in[(-3,12.5,4.6,2.1,1),(-5.4,14.2,2.9,1.4,2),(-1.2,14.6,2.0,1.0,3),(20,15,5.4,2.6,4),(17.4,17,3.0,1.5,5),(-19,-14,4,2,6),(-17,-16.6,2.4,1.2,7),(27,-4,4.2,2.0,8)]: mush(*a)
# piezas que el juego repite: hierba, musgo, piedritas, gota
def blade(bend,w,k):
    V=[];F=[]
    for i in range(15):
        t=i/14; a=bend*t*t; x=w*(1-t**2.2)*(.75+.5*sin(pi*min(1,t*1.4))) ; y=t*(1-.28*bend*t*t); z=a*.9*t
        V+=[(-x,y+.05*x/w*.12,z),(0,y-.004,z+.35*x*.5),(x,y+.05*x/w*.12,z)]
    for i in range(14):
        for j in(0,1): F.append((i*3+j,i*3+j+1,i*3+j+4,i*3+j+3))
    return V,F
gc=lambda p,n:mix((.045,.10,.018),(.24,.38,.06),p[1])+(.45,)
for i,(b,w) in enumerate([(.35,.030),(.75,.024),(1.05,.034)]): add('Hierba',*blade(b,w,i),'grass%d'%i,gc,closed=False)
T=[]
for i in range(26):
    a=rnd.random()*2*pi; r=.42*math.sqrt(rnd.random()); h=.25+.35*rnd.random(); b=rnd.random()*2*pi; d=.16
    V,F=[],[]; 
    for s in range(4):
        t=s/3; w=.035*(1-t); V+=[(r*cos(a)+d*t*t*cos(b)-w*sin(b),h*t,r*sin(a)+d*t*t*sin(b)+w*cos(b)),(r*cos(a)+d*t*t*cos(b)+w*sin(b),h*t,r*sin(a)+d*t*t*sin(b)-w*cos(b))]
    F=[(s*2,s*2+1,s*2+3,s*2+2) for s in range(3)]; T.append((V,F))
add('Musgo',*join(T),'moss',lambda p,n:mix((.035,.065,.012),(.25,.36,.06),p[1]*1.9)+(.7,),closed=False)
add('Grano',*ell((0,0,0),(1,.72,.86),9,6,lambda d:1+.30*nz(d,1.3,2)),'grain',lambda p,n:mix((.15,.095,.058),(.24,.165,.105),.5+nz(p,1.5))+(.93,))
add('Gota',*ell((0,0,0),(1,1,1),24,16),'drop',lambda p,n:(1,1,1,.05))

# ===================== EXPORTAR (con sombra de contacto calculada)
dg=bpy.context.evaluated_depsgraph_get(); data={}
for g,items in EXP.items():
    VV=[];II=[];base=0
    for ob,col,closed in items:
        me=ob.evaluated_get(dg).to_mesh(); me.calc_loop_triangles()
        t=np.empty(len(me.loop_triangles)*3,np.int32); me.loop_triangles.foreach_get('vertices',t); t=t.reshape(-1,3)
        c=np.empty(len(me.vertices)*3,np.float32); me.vertices.foreach_get('co',c); c=c.reshape(-1,3).astype(float); co=np.c_[c[:,0],c[:,2],-c[:,1]]
        fn=np.cross(co[t[:,1]]-co[t[:,0]],co[t[:,2]]-co[t[:,0]])
        if closed:
            q=co-co.mean(0); flip=np.einsum('ij,ij->i',q[t[:,0]],np.cross(q[t[:,1]],q[t[:,2]])).sum()<0
        else: flip=fn[:,1].sum()<0
        if flip: t=t[:,::-1]; fn=-fn
        keep=np.linalg.norm(fn,axis=1)>1e-10; t=t[keep]; fn=fn[keep]
        nn=np.zeros_like(co)
        for k in range(3): np.add.at(nn,t[:,k],fn)
        # costuras/polos con el mismo punto comparten normal
        _,inv=np.unique(np.round(co,5),axis=0,return_inverse=True); inv=inv.reshape(-1); acc=np.zeros((inv.max()+1,3)); np.add.at(acc,inv,nn); nn=acc[inv]
        nn/=np.maximum(np.linalg.norm(nn,axis=1,keepdims=True),1e-12)
        cl=np.array([col(tuple(p),tuple(n)) for p,n in zip(co,nn)]); VV.append(np.hstack([co,nn,cl])); II.append(t+base); base+=len(co)
    data[g]=[np.vstack(VV),np.vstack(II)]
def fdirs(n):
    o=[]
    for i in range(n):
        z=1-(i+.5)/n; r=math.sqrt(1-z*z); a=i*2.399963; o.append(Vector((r*cos(a),r*sin(a),z)))
    return o
def ao(groups,dist,n):
    V=np.vstack([data[g][0][:,:3] for g in groups]); o=0;T=[]
    for g in groups: T.append(data[g][1]+o); o+=len(data[g][0])
    bvh=BVHTree.FromPolygons(V.tolist(),np.vstack(T).tolist()); D=fdirs(n)
    for g in groups:
        A=data[g][0]; res=np.ones(len(A))
        for i,row in enumerate(A):
            nm=Vector(row[3:6]); p=Vector(row[:3])+nm*dist*.012; q=nm.to_track_quat('Z','Y'); s=0
            for d in D:
                h=bvh.ray_cast(p,q@d,dist)[3]
                if h is not None: s+=1-h/dist
            res[i]=1-s/n
        data[g].append(res)
ao(['soil','rock','bark','leaf','fungus'],5.0,14)
for g in('thorax','head','gaster'): ao([g],.35,20)
# pelos finos sobre el cuerpo
def hairs(g,cnt,L,rad=.0030,seed=1):
    A,T=data[g][0],data[g][1]; rs=np.random.RandomState(seed); P=A[:,:3]
    ar=np.linalg.norm(np.cross(P[T[:,1]]-P[T[:,0]],P[T[:,2]]-P[T[:,0]]),axis=1); ids=rs.choice(len(T),cnt,p=ar/ar.sum()); V=[];F=[]
    for i in ids:
        a,b=rs.rand(2); 
        if a+b>1:a,b=1-a,1-b
        t=T[i]
        if A[t[0],6]<.02 and g=='head': continue
        p=Vector(P[t[0]]*(1-a-b)+P[t[1]]*a+P[t[2]]*b); n=Vector(A[t[0],3:6]); d=(n+Vector((0,0,-.75))+Vector(rs.randn(3)*.18)).normalized() if g in('thorax','head','gaster') else (n+Vector((0,0,.8))+Vector(rs.randn(3)*.15)).normalized()
        l=L*(.55+.8*rs.rand()); s=d.orthogonal().normalized()*rad; u=d.cross(s); o=len(V)
        m=p+d*l*.55; e=p+d*l*.95+Vector((0,-l*.12,0))
        for c,k in((p,1),(m,.7)):
            for j in range(3): V.append(tuple(c+(s*cos(j*2.094)+u*sin(j*2.094))*k)+tuple((s*cos(j*2.094)+u*sin(j*2.094)).normalized()))
        V.append(tuple(e)+tuple(d))
        for j in range(3):
            k=(j+1)%3; F+=[(o+j,o+k,o+3+k),(o+j,o+3+k,o+3+j),(o+3+j,o+3+k,o+6)]
    V=np.array(V); C=np.tile(np.array([.40,.225,.095,.5]),(len(V),1)); data[g+'_hair']=[np.hstack([V,C]),np.array(F)]
hairs('thorax',560,.072,.0026); hairs('head',480,.055,.0024,2); hairs('gaster',1000,.080,.0026,3)
for g,c in(('femur',46),('tibia',90),('scape',60),('funiculus',150),('coxa',14)): hairs(g,c,.045,.0024,5)
# puntos para musgo (donde la mascara es verde) y granos (tierra)
allV=np.vstack([data[g][0][:,:3] for g in('soil','rock','bark','leaf','fungus')]); o=0; TT=[]
for g in('soil','rock','bark','leaf','fungus'): TT.append(data[g][1]+o); o+=len(data[g][0])
BV=BVHTree.FromPolygons(allV.tolist(),np.vstack(TT).tolist())
def scatter(groups,cnt,test,seed):
    rs=np.random.RandomState(seed); out=[]
    P=[];Q=[]
    for g in groups:
        A,T=data[g][0],data[g][1]; ar=np.linalg.norm(np.cross(A[T[:,1],:3]-A[T[:,0],:3],A[T[:,2],:3]-A[T[:,0],:3]),axis=1); P.append(ar); Q+= [(g,i) for i in range(len(T))]
    P=np.concatenate(P); P/=P.sum()
    for k in rs.choice(len(Q),cnt,p=P):
        g,i=Q[k]; A=data[g][0]; t=data[g][1][i]; a,b=rs.rand(2)
        if a+b>1:a,b=1-a,1-b
        v=A[t[0]]*(1-a-b)+A[t[1]]*a+A[t[2]]*b; r=math.hypot(v[0],v[2])
        if r>39 or v[2]<-37 or not test(v,rs): continue
        n=Vector(v[3:6]).normalized()
        if BV.ray_cast(Vector(v[:3])+n*.06,n,1.2)[0] is not None: continue
        out.append(tuple(v[:3])+tuple(n))
    return np.array(out)
PTS={'p_moss':scatter(['soil','rock','bark'],60000,lambda v,rs:v[9]>.55+.3*rs.rand() and v[4]>.2,1),
 'p_grain':scatter(['soil'],7000,lambda v,rs:v[9]<.35 and v[4]>.6,2)}
c=PTS['p_grain']; mound=scatter(['soil'],60000,lambda v,rs:1.6<math.hypot(v[0],v[2]+1)<8 and v[4]>.4,3)[:1500]; PTS['p_mound']=mound
for g,p in PTS.items(): data[g]=[np.hstack([p,np.zeros((len(p),4))]),np.array([[0,1,2]])]; print(g,len(p))
me=0; head=[]; blob=b''
for g,d in data.items():
    A,T=d[0],d[1]; occ=d[2] if len(d)>2 else np.ones(len(A)); n=len(A)
    pos=A[:,:3].astype('<f4').tobytes(); nor=np.c_[np.round(np.clip(A[:,3:6],-1,1)*127),np.zeros(n)].astype('i1').tobytes()
    col=np.round(np.clip(np.sqrt(np.clip(A[:,6:9],0,1)),0,1)*255).astype('u1'); ex=np.round(np.clip(np.c_[A[:,9],occ],0,1)*255).astype('u1')
    cb=np.c_[col,ex[:,0]].tobytes(); ob=np.c_[ex[:,1],np.zeros((n,3),'u1')].astype('u1').tobytes(); ib=T.astype('<u4').tobytes()
    head.append(dict(n=g,v=n,i=T.size,o=len(blob))); blob+=pos+nor+cb+ob+ib; me+=len(T); print('%-14s %7d triangulos'%(g,len(T)))
h=json.dumps(head).encode(); h+=b' '*((4-len(h)%4)%4)
open(OUT,'wb').write(struct.pack('<I',len(h))+h+blob); print('TOTAL',me,'triangulos',len(blob)//1024,'KB')
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(HERE,'ANTS.blend'),compress=True)
