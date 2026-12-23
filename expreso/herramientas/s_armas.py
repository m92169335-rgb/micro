# Sonidos de armas hechos por capas: estallido, golpe grave, cuerpo, eco de calle y mecanismo. Uso: s_armas.py <ffmpeg> <salida>
import numpy as np, subprocess, sys; from scipy.signal import butter, sosfilt, fftconvolve
R = 44100; g = np.random.default_rng(7); FF, OUT = sys.argv[1:3]
def f(x, tipo, c, n=2): return sosfilt(butter(n, c, tipo, fs=R, output='sos'), x)
T = lambda d: np.arange(int(d*R))/R
def ruido(d): return g.standard_normal(int(d*R))
def suma(d, *L):
    y = np.zeros(int(d*R))
    for t, x in L: i = int(t*R); n = min(len(x), len(y)-i); y[i:i+n] += x[:n]
    return y
def eco(d, dur, corte, rebotes): # fachadas: rebotes sueltos y cola que se apaga y oscurece
    h = np.zeros(int(d*R)); t = T(d); n = f(g.standard_normal(len(t)), 'low', corte)*np.exp(-t/dur*3.2); n[:int(.03*R)] *= np.linspace(0, 1, int(.03*R)); h += n*.05
    for a, b in rebotes: i = int(a*R); w = f(g.standard_normal(int(.012*R)), 'low', corte*1.6)*np.exp(-T(.012)*300); h[i:i+len(w)] += w*b
    return h
def disparo(d, crac, fc, kc, golpe, f0, kg, cuerpo, fb, kb, cola, dur, corte):
    t = T(d); a = f(ruido(d), 'high', fc)*np.exp(-t*kc)*crac; o = np.zeros(len(t)); n = int(.0011*R); o[:n] = np.sin(np.linspace(0, 2*np.pi, n))*2.2*crac
    b = np.sin(2*np.pi*np.cumsum(f0*(1+2.6*np.exp(-t*55)))/R)*np.exp(-t*kg)*golpe; c = f(ruido(d), 'band', [fb*.35, fb*2.2])*np.exp(-t*kb)*cuerpo; s = np.tanh((a+o+b+c)*1.7)
    e = fftconvolve(s, eco(d, dur, corte, [(.045, .5), (.083, .34), (.14, .26), (.23, .16), (.34, .1)]))[:len(t)]; return s+e/np.abs(e).max()*cola
def clac(fr, k, v=1, d=.09): t = T(d); return (sum(np.sin(2*np.pi*q*t+i)*np.exp(-t*k*(1+i*.35)) for i, q in enumerate(fr))/len(fr)+f(ruido(d), 'high', 2500)*np.exp(-t*k*2.4)*.5)*v
def roce(d, c, v): t = T(d); return f(ruido(d), 'band', c)*np.sin(np.pi*t/d)**1.5*v
met = [1850, 2930, 4310, 6120]; pes = [720, 1330, 2380, 3900]
mec = lambda v: [(.03, clac(met, 90, v)), (.062, clac([1500, 2600, 5200], 110, v*.8))]
S = {
 't_pistola': suma(1.0, (0, disparo(1.0, 1, 1500, 62, 1.0, 105, 24, 1.5, 900, 30, .34, .55, 2600)), *mec(.09)),
 't_revolver': disparo(1.3, 1.1, 1100, 44, 1.5, 78, 16, 1.9, 620, 20, .46, .8, 2200),
 't_sub': suma(.62, (0, disparo(.62, .85, 1800, 85, .8, 128, 34, 1.2, 1100, 42, .2, .36, 2800)), *mec(.1)),
 't_escopeta': disparo(1.5, 1.0, 800, 34, 2.0, 58, 12, 2.4, 430, 14, .5, .9, 1700),
 't_fusil': suma(1.1, (0, disparo(1.1, 1.4, 1700, 55, 1.1, 92, 22, 1.5, 1000, 27, .4, .7, 2900)), *mec(.08)),
 't_preciso': disparo(2.2, 1.6, 1300, 36, 1.9, 60, 11, 2.0, 640, 14, .62, 1.5, 2300),
 't_lanza': suma(1.4, (0, disparo(1.4, .5, 700, 30, 1.6, 52, 9, 1.4, 360, 9, .3, .6, 1500)), (.03, f(ruido(1.2), 'band', [300, 3200])*np.exp(-T(1.2)*3.4)*np.minimum(1, T(1.2)*30)*.5)),
 'r_seco': suma(.14, (0, clac(met, 130, .8)), (.035, clac(pes, 120, .35))),
 'r_saca': suma(.3, (0, clac(met, 110, .5)), (.03, roce(.16, [900, 5000], .22)), (.16, clac(pes, 70, .3))),
 'r_mete': suma(.34, (0, roce(.12, [800, 4200], .22)), (.12, clac(pes, 55, .9)), (.135, clac(met, 80, .6))),
 'r_cierra': suma(.36, (0, clac(met, 85, .55)), (.02, roce(.1, [1200, 6000], .25)), (.14, clac([980, 2100, 3650, 5400], 50, 1.0)), (.15, clac(met, 75, .6))),
 'r_bomba': suma(.5, (0, roce(.12, [500, 3200], .3)), (.1, clac(pes, 48, .9)), (.22, roce(.1, [600, 3600], .3)), (.31, clac([640, 1500, 2700, 4400], 42, 1.0))),
 'r_cartucho': suma(.26, (0, roce(.1, [700, 3600], .25)), (.1, clac(pes, 70, .8))),
 'r_cae': suma(.5, *[(a, clac([4200, 6300, 8800], 38, b, .2)) for a, b in ((0, .5), (.11, .32), (.19, .2), (.25, .12), (.29, .07))]),
}
for n, x in S.items():
    x = f(x-np.mean(x), 'low', 9500, 1) if n[0] == 't' else x-np.mean(x); x = x/np.abs(x).max()*(.93 if n[0] == 't' else .6); m = int(.03*R); x[-m:] *= np.linspace(1, 0, m)
    subprocess.run([FF, '-y', '-loglevel', 'error', '-f', 'f32le', '-ar', str(R), '-ac', '1', '-i', '-', '-b:a', '96k', f'{OUT}/g_{n}.mp3'], input=x.astype('<f4').tobytes(), check=True)
    X = np.abs(np.fft.rfft(x)); fr = np.fft.rfftfreq(len(x), 1/R); print(n, f'{len(x)/R:.2f}s centro {np.sum(X*fr)/X.sum():.0f} Hz rms {20*np.log10(np.sqrt(np.mean(x**2))):.0f} dB')
