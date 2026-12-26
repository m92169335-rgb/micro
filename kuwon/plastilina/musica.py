import json,numpy as np,wave
R=48000;G=json.load(open('g.json'));L=G['L'];T=G['T'];n=int((T+1)*R);rng=np.random.default_rng(3)
tt=lambda d:np.arange(int(d*R))/R
m=np.zeros(n);f=np.zeros(n)
def pon(b,x,t,g=1):
    i=int(t*R)
    if i<0:return
    x=x[:max(0,n-i)];b[i:i+len(x)]+=x*g
def pizz(h,d=.5):
    t=tt(d);return sum(np.sin(2*np.pi*h*k*t)*np.exp(-t*(7+4*k))/k for k in(1,2,3,4))*.3
def tuba(h,d=.34):
    t=tt(d);e=np.minimum(1,t/.015)*np.exp(-t*5);return np.tanh(1.8*sum(np.sin(2*np.pi*h*k*t)/k**1.3 for k in(1,2,3)))*e*.3
def clar(h,d):
    t=tt(d);e=np.minimum(1,t/.02)*np.minimum(1,(d-t)/.05);v=1+.006*np.sin(2*np.pi*5.5*t);return sum(np.sin(2*np.pi*h*k*t*v)/k**1.6 for k in(1,3,5))*e*.12
def esc():
    t=tt(.09);x=np.diff(rng.normal(size=len(t)+1));return x*np.exp(-t*45)*.16
def pop(a=420):
    t=tt(.11);return np.sin(2*np.pi*(a*t+a*5*t*t))*np.exp(-t*32)*.6
def golpe():
    t=tt(.7);return np.sin(2*np.pi*(38*t+60*(1-np.exp(-t*18))/18*1.6))*np.exp(-t*6)*1.1+rng.normal(size=len(t))*np.exp(-t*38)*.5
def chapoteo():
    t=tt(.45);x=np.convolve(rng.normal(size=len(t)),np.ones(9)/9,'same');return x*np.exp(-t*8)*(1+.8*np.sin(2*np.pi*(26*t-12*t*t)))*.9
def filo():
    t=tt(.9);return sum(np.sin(2*np.pi*h*t) for h in(2950,4310,6120))*np.exp(-t*5)*np.minimum(1,t/.05)*.13
def sal():
    t=tt(2.4);x=np.diff(rng.normal(size=len(t)+1));return x*(rng.random(len(t)//300+1)[np.arange(len(t))//300]>.45)*np.minimum(1,(2.4-t)/.5)*.09
N=lambda s:220*2**(s/12)
B=60/112;ac=[(0,3,7),(0,3,7),(5,8,12),(7,11,14)]
mel=[12,None,15,12,11,None,7,None, 12,None,15,19,18,None,15,None, 17,None,20,17,15,None,12,None, 14,None,11,14,19,None,None,None]
callado=[(l['t'],l['fin']) for l in L if l['tx'].startswith(('No guardaron','…Eres','Con un cuch'))]
k=0
while k*B/2<T-.3:
    t=k*B/2;b=(k//8)%4;q=k%8;c=ac[b]
    if not any(a-.5<=t<z for a,z in callado):
        if q%4==0:pon(m,tuba(N(c[0 if q==0 else 2]-24)),t)
        if q%4==2:[pon(m,pizz(N(x)),t,.55) for x in c]
        if q%2==1:pon(m,esc(),t)
        u=mel[k%32]
        if u is not None and (k//32)%2==1:pon(m,clar(N(u),B*.45),t,.6)
        if u is not None and (k//32)%2==0:pon(m,pizz(N(u+12),.3),t,.5)
    k+=1
its={'i1':[0,.03,.06,.3,.47,.66,.84],'i2':[0,.05,.35,.55],'i2b':[0,.22,.75],'i3':[0,.05,.3,.48,.63,.82],'i4':[0,.05,.35,.74],'i5':[0,.05,.48,.66,.8],'i6':[0,.05,.2,.45,.52,.59,.75],'web':[0,.2,.42,.46,.5,.8],'final':[0,.12],'plato':[0,.1,.2],'panteon':[0,.1,.2,.3,.4]}
p=0
for l in L:
    for i,q in enumerate(its.get(l['toma'],[])):pon(f,pop(360+40*i),p+q*(l['d']+l['t']-p)+.03,.6)
    if l['toma']=='bota':z=p+l['d']*.72;pon(f,golpe(),z,.9);pon(f,chapoteo(),z+.03,.9);pon(f,chapoteo()[::2],z+.75,.35)
    if l['toma']=='copias':[pon(f,pop(300+i*9),p+i*.012*(l['d']+l['t']-p)+.02,.3) for i in range(20)]
    if 'cuchillo' in l['tx']:pon(f,filo(),p+.05,1)
    if l['g']=='sal':pon(f,sal(),p+.2,1)
    if l['g']=='feliz':pon(f,pop(700),l['t'],.4)
    p=l['fin']
for a,x in(('mus.wav',m),('sfx.wav',f)):
    w=wave.open(a,'wb');w.setnchannels(1);w.setsampwidth(2);w.setframerate(R);w.writeframes((np.clip(x*.75,-1,1)*32767).astype(np.int16).tobytes());w.close()
