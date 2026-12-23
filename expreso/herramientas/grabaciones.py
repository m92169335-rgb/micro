"""Grabaciones reales del juego -> sonidos/g_*.mp3 y sonidos/CREDITOS.md
Uso: python grabaciones.py <carpeta con esc/ y bl/> <ffmpeg>
esc/: clips CC0 de github.com/karolpiczak/ESC-50 · bl/: github.com/rafaelmardojai/blanket"""
import sys, os, json, re, subprocess, numpy as np, scipy.io.wavfile as W, scipy.signal as G
D, FF = sys.argv[1:3]; AQ = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); SR = 44100; US = set(); rng = np.random.default_rng(4)
def lee(n):
    if n.startswith('bl/'):
        p = f'{D}/{n}.ogg'; US.add(n); b = subprocess.run([FF, '-v', 'error', '-i', p, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout; return np.frombuffer(b, 'f4').astype(float)
    US.add(n); r, x = W.read(f'{D}/esc/{n}.wav'); x = x.astype(float) / 32768; k = np.nonzero(np.abs(x) > 1e-4)[0]; return x[k[0]:k[-1] + 1]
def filt(x, alto=0, bajo=0):
    if alto: x = G.sosfiltfilt(G.butter(2, alto, 'hp', fs=SR, output='sos'), x)
    if bajo: x = G.sosfiltfilt(G.butter(2, bajo, 'lp', fs=SR, output='sos'), x)
    return x
def parejo(x, v=.6):
    "Quita subidas y bajadas lentas de volumen para que el lazo no se note."
    n = int(v * SR) | 1; e = np.sqrt(np.convolve(np.pad(x ** 2, n // 2, 'reflect'), np.ones(n) / n, 'valid')); return x / np.maximum(e, e.max() * .15) * e.mean()
def nivel(x, rms): x = x * 10 ** (rms / 20) / np.sqrt((x ** 2).mean()); return np.tanh(x * 1.05) * .97
def guarda(n, x, kb=80):
    p = subprocess.run([FF, '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-c:a', 'libmp3lame', '-b:a', f'{kb}k', f'{AQ}/sonidos/g_{n}.mp3'], input=x.astype('f4').tobytes(), check=True)
def lazo(n, x, ini=0, dur=4, cruz=.5, rms=-20, plano=True, kb=80):
    "Lazo perfecto: funde el final con el principio y deja 0.15 s repetidos en cada orilla (el mp3 agrega silencio)."
    i, L, c = int(ini * SR), int(dur * SR), int(cruz * SR); x = x[i:i + L + c]; L = len(x) - c
    if plano: x = parejo(x)
    # busca el empalme donde las dos orillas se parecen más
    k = np.sin(np.linspace(0, np.pi / 2, c)); y = x[:L].copy(); y[:c] = x[:c] * k + x[L:L + c] * k[::-1]
    y = nivel(y, rms); m = int(.15 * SR); guarda(n, np.concatenate([y[-m:], y, y[:m]]), kb); return L / SR
def toque(n, x, ini, dur, pico=.9, sube=.004, baja=.12, kb=80):
    x = x[int(ini * SR):int((ini + dur) * SR)].copy(); a, b = int(sube * SR), int(min(baja, dur * .8) * SR); x[:a] *= np.linspace(0, 1, a); x[-b:] *= np.linspace(1, 0, b) ** 1.6; guarda(n, x / np.abs(x).max() * pico, kb)
def golpes(x, n, dur, sep=.28, antes=.012):
    "Los n golpes más claros, ya recortados."
    e = np.convolve(np.abs(x), np.ones(441) / 441, 'same'); p, q = G.find_peaks(e, distance=int(sep * SR), height=e.max() * .22); p = [i for i in p if i > .03 * SR and i + dur * SR < len(x)]; p = sorted(sorted(p, key=lambda i: -e[i])[:n]); o = []
    for i in p:
        j = i
        while j > 0 and e[j] > e[i] * .2 and i - j < .05 * SR: j -= 1
        j = max(0, j - int(antes * SR)); y = x[j:j + int(dur * SR)].copy(); m = len(y); y[:200] *= np.linspace(0, 1, 200); y *= np.concatenate([np.ones(m // 2), np.linspace(1, 0, m - m // 2) ** 1.5]); o.append(y)
    return o
def serie(n, x, k, dur, pico=.8, **a):
    g = golpes(x, k, dur, **a); print(n, len(g), 'golpes')
    for i, y in enumerate(g): guarda(f'{n}{i}', y / np.abs(y).max() * pico, 64)
INFO = {}
def L(n, *a, **k): INFO[n] = round(lazo(n, *a, **k), 4)
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'grabaciones_lista.py'), encoding='utf8').read())
# créditos
cand = {c[0]: c for c in json.load(open(f'{D}/cand.json'))}
BL = {'birds': ('Birds', 'kvgarlic', 'CC0', '156826'), 'boat': ('Boat', 'Falcet', 'CC0', '439365'), 'city': ('City', 'gezortenplotz', 'CC BY', '44796'), 'waves': ('Waves', 'Luftrum', 'CC BY', '48412'), 'wind': ('Wind', 'felix.blume', 'CC0', '217506'), 'rain': ('Rain', 'alex36917', 'CC BY', '524605'), 'summer-night': ('Crickets Chirping At Night', 'Lisa Redfern (soundbible.com)', 'Dominio público', None), 'coffee-shop': ('Restaurant Ambiance', 'stephan (soundbible.com)', 'Dominio público', None)}
t = ['# Grabaciones reales', '', 'Recortadas, limpiadas y repetidas con `herramientas/grabaciones.py`.', '', '| Grabación | Autor | Permiso | Origen |', '| - | - | - | - |']
for u in sorted(US):
    if u.startswith('bl/'): a, b, c, f = BL[u[3:]]; o = f'https://freesound.org/s/{f}/' if f else 'https://soundbible.com'
    else: _, _, a, b, o = cand[u]; c = 'CC0'
    fila = f'| {a.strip()} | {b} | {c} | {o} |'
    if fila not in t: t.append(fila)
open(f'{AQ}/sonidos/CREDITOS.md', 'w').write('\n'.join(t) + '\n'); json.dump(INFO, open(f'{AQ}/sonidos/lazos.json', 'w')); print(INFO)
