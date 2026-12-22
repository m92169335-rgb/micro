"""python sonidos.py <ffmpeg> <salida>: fabrica los sonidos del tren (sin grabaciones de nadie) y los guarda en mp3."""
import numpy as np, subprocess, sys, os
from scipy.signal import butter, sosfilt, fftconvolve
FF, OUT = sys.argv[1:3]; SR = 44100; R = np.random.default_rng(7)
T = lambda d: np.arange(round(d*SR))/SR
rui = lambda d: R.standard_normal(round(d*SR))
def fil(x, lo=None, hi=None, o=2):
    if lo and hi: s = butter(o, [lo, hi], 'band', fs=SR, output='sos')
    elif lo: s = butter(o, lo, 'high', fs=SR, output='sos')
    else: s = butter(o, hi, 'low', fs=SR, output='sos')
    return sosfilt(s, x)
def rosa(d):
    n = int(d*SR); X = np.fft.rfft(R.standard_normal(n)); f = np.fft.rfftfreq(n, 1/SR); X /= np.sqrt(np.maximum(f, 20)); x = np.fft.irfft(X, n); return x/np.std(x)
def lento(d, f, a=1.):   # ondulación al azar, suave
    n = int(d*SR); k = max(4, int(d*f)+3); return np.interp(np.linspace(0, k-1, n), np.arange(k), R.uniform(-1, 1, k))*a
def modos(d, fs, vs, ds):   # golpe de metal: suma de campanitas que se apagan
    t = T(d); return sum(v*np.sin(2*np.pi*f*t+R.uniform(0, 6))*np.exp(-t/q) for f, v, q in zip(fs, vs, ds))
def cuarto(x, dur=.5, mez=.2, hi=3500):
    n = int(dur*SR); h = R.standard_normal(n)*np.exp(-np.arange(n)/SR/(dur/5)); h = fil(h, 120, hi); h /= np.sqrt(np.sum(h**2)); y = np.append(fftconvolve(x, h), 0); return np.pad(x, (0, n))*(1-mez)+y*mez
def lazo(x, c=.6):   # cose el final con el principio para que no se note la vuelta
    n = int(c*SR); w = np.sqrt(np.linspace(0, 1, n)); y = x[:-n].copy(); y[:n] = x[:n]*w+x[-n:]*w[::-1]; return y
def guarda(n, x, pico=.9, kb=80, corta=0):
    x = np.asarray(x, float); x = x-np.mean(x); x = np.tanh(x/np.max(np.abs(x))*1.15)
    if corta: m = int(corta*SR); x[-m:] *= np.linspace(1, 0, m)**1.5
    x = x/np.max(np.abs(x))*pico; p = subprocess.run([FF, '-v', 'error', '-y', '-f', 's16le', '-ar', str(SR), '-ac', '1', '-i', '-', '-b:a', f'{kb}k', f'{OUT}/{n}.mp3'], input=(x*32767).astype('<i2').tobytes()); assert not p.returncode; print(n, f'{len(x)/SR:.2f}s')
# --- escape: cuatro golpes de vapor distintos ---
for i in range(4):
    d = .62; t = T(d); e = (1-np.exp(-t/.007))*np.exp(-t/(.095+.012*i)); e2 = (1-np.exp(-t/.014))*np.exp(-t/.2)
    b = fil(rui(d), 55, 210+20*i)*3.6+fil(rui(d), 260+25*i, 620+40*i)*1.9+fil(rui(d), 700, 2400)*.75; s = fil(rui(d), 2300, 7500)*.17
    g = np.sin(2*np.pi*(62+3*i)*t-3*np.exp(-t/.03))*np.exp(-t/.075)*1.5
    guarda(f'chuf{i}', cuarto(np.tanh((b*e+g)*.75)+s*e2, .55, .24, 2500), kb=72, corta=.1)
# --- silbato de cinco voces: ataque, parte sostenida (lazo) y soplo ---
d = 5.2; t = T(d); vib = 1+.0026*np.sin(2*np.pi*5.1*t)+lento(d, 7, .0016); ent = 1-.075*np.exp(-t/.085); x = 0
for f, v in ((311.1, 1.), (370., .85), (440., .8), (554.4, .62), (622.3, .4)):
    fa = 2*np.pi*np.cumsum(f*vib*ent*(1+R.uniform(-.0015, .0015)))/SR; am = (1-np.exp(-t/R.uniform(.03, .08)))*(1+lento(d, 9, .1)); r = fil(rui(d), f*.96, f*1.05)
    x = x+v*am*(np.sin(fa)+.34*np.sin(2*fa+.6)+.2*np.sin(3*fa+1.1)+.07*np.sin(4*fa)+.05*np.sin(5*fa)+r*1.6)
soplo = (fil(rui(d), 900, 5200)*.5+fil(rui(d), 5000, 11000)*.12)*(1+1.8*np.exp(-t/.06)); guarda('silbato', np.tanh((x*.33+soplo)*.7), kb=96)
# --- lazos ---
d = 6.6; t = T(d); y = fil(rosa(d), 38, 130)*1.8+fil(rosa(d), 130, 420)*(.6+lento(d, 3, .25))+fil(rosa(d), 700, 2100)*.09
for k in range(46):   # traqueteo suelto de fierros
    a = int(R.uniform(0, d-.3)*SR); m = modos(.25, R.uniform(400, 2600, 4), (.12, .1, .08, .05), (.02, .03, .015, .02))*R.uniform(.2, .8); y[a:a+len(m)] += m
guarda('rodar', lazo(y), kb=80)
y = fil(rosa(d), 45, 190)*(1.5+lento(d, 6, .5))+fil(rosa(d), 260, 900)*(.42+lento(d, 9, .2))
for k in range(130):
    a = int(R.uniform(0, d-.06)*SR); n = int(R.uniform(.002, .02)*SR); y[a:a+n] += fil(rui(n/SR), 900, 6500)*np.exp(-np.arange(n)/n*4)*R.uniform(.4, 2.2)
guarda('fuego', lazo(y), kb=72)
y = fil(rui(d), 1300, 4200)*(1+lento(d, 14, .12))+fil(rui(d), 4200, 11000)*.55+fil(rosa(d), 150, 600)*.3; guarda('vapor', lazo(y), pico=.7, kb=80)
y = 0
for f, v in ((1870, 1), (2415, .7), (3120, .5), (4630, .22)):
    fr = f*(1+lento(d, 5, .012)); fa = 2*np.pi*np.cumsum(fr)/SR; y = y+v*np.sin(fa+1.6*np.sin(fa*.5))*(.6+lento(d, 17, .4))
y = y+fil(rui(d), 1500, 6000)*.9+fil(rosa(d), 90, 350)*.7; guarda('chirrido', lazo(np.tanh(y*.6)), pico=.7, kb=80)
y = fil(rosa(d), 160, 620)*(1+lento(d, 1.6, .5))+fil(rosa(d), 620, 1700)*(.32+lento(d, 2.4, .2)); guarda('viento', lazo(y, 1), kb=64)
# --- golpes sueltos ---
for i, k in enumerate((1, .93)):   # junta de riel: dos ejes, tac-tac
    y = np.zeros(int(.55*SR))
    for a, v in ((0, 1), (.105, .82)):
        m = modos(.32, np.array([92, 148, 331, 742, 1290, 2130, 3370])*k, (1.5, 1.1, .8, .42, .3, .2, .1), (.05, .045, .05, .06, .045, .03, .015))+fil(rui(.32), 300, 3800)*np.exp(-T(.32)/.008)*1.3; j = int(a*SR); y[j:j+len(m)] += m*v
    guarda(f'junta{i}', cuarto(y, .3, .15), kb=72, corta=.1)
guarda('campana', modos(3.2, (612, 1231, 1475, 1868, 2612, 3390, 4480), (.55, 1, .42, .6, .34, .2, .1), (1.5, 1.15, .9, .8, .5, .3, .16))+np.pad(fil(rui(.02), 2000, 9000)*.5, (0, int(3.2*SR)-int(.02*SR))), kb=80, corta=.4)
guarda('palanca', cuarto(np.concatenate([modos(.07, (900, 1750, 2900, 4300), (.35, .35, .25, .12), (.012, .01, .008, .005)), modos(.33, (170, 415, 960, 1620, 2780), (1.2, 1, .7, .45, .25), (.045, .04, .035, .025, .015))+fil(rui(.33), 500, 4500)*np.exp(-T(.33)/.006)*1.2]), .25, .14), kb=72, corta=.08)
guarda('boton', cuarto(modos(.14, (640, 1480, 2950, 5200), (.8, .9, .6, .3), (.014, .011, .008, .004))+fil(rui(.14), 1500, 8000)*np.exp(-T(.14)/.003), .12, .08), pico=.7, kb=72, corta=.03)
y = modos(1.15, (118, 233, 397, 655, 1040, 1630, 2540), (1.4, 1.2, 1, .8, .5, .35, .2), (.24, .3, .27, .2, .16, .1, .06))+fil(rui(1.15), 300, 4500)*np.exp(-T(1.15)/.009)*1.6; ch = fil(rui(.2), 1100, 2600)*np.linspace(0, .4, int(.2*SR))*(1+np.sin(T(.2)*190)); guarda('puerta', cuarto(np.concatenate([ch, y]), .5, .2), kb=80, corta=.2)
y = np.zeros(int(1.5*SR))
def granos(a, d, n, lo, hi, v):
    for k in range(n): j = int((a+d*R.beta(2, 2.6))*SR); q = R.uniform(.006, .035); m = fil(rui(.05), lo, hi)*np.exp(-T(.05)/q)*R.uniform(.2, 1)*v; m = m+modos(.05, R.uniform(500, 2300, 2), (.3, .2), (.008, .005))*v; y[j:j+len(m)] += m[:len(y)-j]
granos(0, .5, 90, 900, 5500, .7); y[:int(.45*SR)] += fil(rui(.45), 1800, 5000)*np.sin(np.pi*T(.45)/.45)*.5; granos(.78, .42, 60, 250, 3200, 1.1); m = modos(.4, (140, 310, 720), (1.3, .8, .4), (.08, .06, .04)); y[int(.8*SR):int(.8*SR)+len(m)] += m; guarda('carbon', cuarto(y, .4, .16), kb=80, corta=.15)
y = np.zeros(int(.55*SR))
for a in (0, .09, .17, .26, .36): m = modos(.06, R.uniform(900, 3300, 4), (.5, .4, .3, .2), (.012, .01, .007, .005)); j = int(a*SR); y[j:j+len(m)] += m
guarda('valvula', cuarto(y, .2, .12), pico=.6, kb=72, corta=.06)
d = 6.; t = T(d); y = np.zeros(len(t))
for k in range(26): a = R.exponential(.05) if k < 14 else R.uniform(.05, .6); j = int(a*SR); n = int(R.uniform(.004, .05)*SR); y[j:j+n] += fil(rui(n/SR), 400, 9000)*np.exp(-np.arange(n)/n*5)*R.uniform(.5, 2)
y += fil(rosa(d), 28, 160)*np.exp(-t/1.7)*(1-np.exp(-t/.09))*(1.7+lento(d, 3, 1))*1.5+fil(rosa(d), 160, 700)*np.exp(-t/.8)*(1+lento(d, 5, .7)); guarda('trueno', cuarto(y, 1.6, .3, 1200), kb=80, corta=1)
