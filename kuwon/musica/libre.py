"""Musica propia de KUWON para «La Sed» y «La Camada»: la copia que cualquiera puede jugar no lleva canciones de nadie.
Melodia, acordes y sonido salen de aqui, con los segundos de cada cinematica. uso: python3 libre.py carpeta_canciones"""
import json, os, subprocess, sys
import numpy as np
from scipy.signal import fftconvolve
R = 32000; az = np.random.default_rng(28976)
hz = lambda n: 440 * 2 ** ((n - 69) / 12)
ACORDES = [(50, (62, 65, 69)), (46, (62, 65, 70)), (43, (62, 67, 70)), (45, (61, 64, 69))]           # re menor, si bemol, sol menor, la
VOZ = [(74, 2), (77, 1), (76, 1), (74, 3), (70, 1), (67, 2), (70, 1), (74, 1), (73, 2), (69, 2),
       (81, 2), (79, 1), (77, 1), (77, 2), (74, 2), (79, 1.5), (77, .5), (74, 2), (76, 2), (73, 2)]  # la melodia de la sed

class Pista:
    def __init__(s, dur): s.x = np.zeros((2, int((dur + 1) * R))); s.dur = dur
    def pon(s, y, t, a, lado=0.):
        i = int(t * R); n = min(len(y), s.x.shape[1] - i)
        if i < 0 or n <= 0: return
        s.x[0, i:i + n] += y[:n] * a * (1 - max(0, lado)); s.x[1, i:i + n] += y[:n] * a * (1 + min(0, lado))
    def cuerda(s, n, t, d, a, lado=0., brillo=1., ata=.09):
        """Seccion de cuerdas: tres arcos apenas desafinados."""
        m = int((d + .5) * R); q = np.arange(m) / R; f = hz(n); y = np.zeros(m)
        for des in (-.0032, .0005, .0036):
            fa = 2 * np.pi * f * (1 + des) * q + .9 * f / 440 * np.sin(2 * np.pi * (5.1 + des * 60) * q + az.random() * 6) * np.minimum(1, q / .5)
            for k in range(1, 13):
                if k * f > 9000: break
                y += np.sin(k * fa + az.random() * 6) * k ** (-1.75 + .55 * brillo) * np.exp(-max(0, k * f - 2600) / 2600)
        s.pon(y * np.minimum(1, q / ata) * np.clip((d + .45 - q) / .45, 0, 1) ** 1.5 / 5, t, a, lado)
    def punteo(s, n, t, a, lado=0.):
        q = np.arange(int(1.3 * R)) / R; f = hz(n); s.pon(sum(np.sin(2 * np.pi * f * k * q) * k ** -1.1 * np.exp(-q * (3.2 + 1.7 * k)) for k in range(1, 9)) * np.minimum(1, q / .004), t, a, lado)
    def timbal(s, t, a, n=38):
        q = np.arange(int(2 * R)) / R; f = hz(n); y = np.sin(2 * np.pi * (f * q + 5 * (1 - np.exp(-q * 22)) / 6)) * np.exp(-q * 2.6) + .5 * np.sin(2 * np.pi * f * 1.5 * q) * np.exp(-q * 4) + .3 * az.normal(size=len(q)) * np.exp(-q * 60); s.pon(y, t, a)
    def platillo(s, t, a, sube=0.):
        q = np.arange(int((3 + sube) * R)) / R; r = np.diff(az.normal(size=len(q) + 1)); s.pon(r * (np.where(q < sube, (q / max(sube, .01)) ** 3, np.exp(-(q - sube) * 1.7))), t - sube, a)
    def campana(s, n, t, a, lado=0.):
        q = np.arange(int(3 * R)) / R; f = hz(n); s.pon(sum(np.sin(2 * np.pi * f * k * q) * w * np.exp(-q * d) for k, w, d in ((1, 1, 1.5), (2.76, .35, 2.6), (5.4, .14, 5))) * np.minimum(1, q / .003), t, a, lado)
    def guarda(s, ruta, vol=.84):
        q = np.arange(int(2.6 * R)) / R; e = az.normal(size=(2, len(q))) * np.exp(-q * 2.4) * np.minimum(1, q / .012)
        for c in (0, 1): e[c] = np.convolve(e[c], np.ones(7) / 7, 'same')
        m = np.stack([s.x[c] + .30 * fftconvolve(s.x[c], e[c] / np.sqrt((e[c] ** 2).sum()))[:s.x.shape[1]] for c in (0, 1)]); m = m[:, :int(s.dur * R)]
        m = np.tanh(m / np.percentile(abs(m), 99.7) * 1.1) * vol; m[:, -int(.6 * R):] *= np.linspace(1, 0, int(.6 * R)); assert np.isfinite(m).all()
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(R), '-ac', '2', '-i', '-', '-b:a', '128k', ruta], input=m.T.astype('<f4').tobytes(), check=True)

def tramo(p, t0, t1, pulso, capas, a0, a1, ini=0):
    """Un tramo de acordes (4 pulsos cada uno). capas: 'g' graves, 'o' pulso, 'm' medias, 'v' melodia, 'a' melodia arriba, 'c' carrera, 't' timbal."""
    N = max(1, round((t1 - t0) / pulso)); w = (t1 - t0) / N; A = lambda b: a0 + (a1 - a0) * b / N
    for b in range(N):
        t = t0 + b * w; bajo, ac = ACORDES[(ini + b // 4) % 4]; a = A(b)
        if 'g' in capas and b % 4 == 0: p.cuerda(bajo - 12, t, w * min(4, N - b), a * .9, -.2, .7); p.cuerda(bajo, t, w * min(4, N - b), a * .5, .2, .6)
        if 'o' in capas:                                      # largo, corto-corto: el paso de los que caminan
            for d, l in ((0, .9), (.5, .3), (.75, .3)) if b % 2 else ((0, .95),):
                for i, n in enumerate(ac): p.cuerda(n - 12, t + d * w, l * w * .55, a * (.42 if d == 0 else .3), .3 * (i - 1), .8, .025)
        if 'm' in capas and b % 4 == 0:
            for i, n in enumerate(ac): p.cuerda(n, t, w * min(4, N - b), a * .34, .4 * (i - 1), .9, .25)
        if 'c' in capas:
            for j in range(4): p.cuerda(ac[(0, 1, 2, 1)[j]] + (12 if b % 8 > 3 else 0), t + j * w / 4, w * .15, a * .34, .5, 1.1, .012)
        if 't' in capas: p.timbal(t, a * (.9 if b % 4 == 0 else .45), 38 if ACORDES[(ini + b // 4) % 4][0] != 45 else 33)
    for k, sube in (('v', 0), ('a', 12)):
        if k in capas:
            b = 0; i = 0
            while b < N:
                n, l = VOZ[i % len(VOZ)]; l = min(l, N - b); p.cuerda(n + sube, t0 + b * w, l * w * .96, A(b) * (.62 if not sube else .4), .25 if sube else -.25, 1., .07); b += l; i += 1

def sed():
    p = Pista(150.6); P = .93
    tramo(p, 0, 5.62, P, 'g', .25, .3); tramo(p, 5.62, 21, P, 'go', .3, .42); tramo(p, 21, 36.75, P, 'gov', .42, .55)
    tramo(p, 36.75, 52, P, 'gomv', .55, .66); tramo(p, 52, 67.35, P, 'gomva', .62, .74); tramo(p, 67.35, 82.88, P, 'gomvat', .72, .86); tramo(p, 82.88, 98.02, P, 'gomvact', .86, 1.05)
    p.timbal(98.02, 1.1); p.cuerda(38, 98.3, 2.6, .12, 0, .4, .8); p.platillo(101.18, .5, 2.2)       # todo se calla: los ojos verdes
    tramo(p, 101.18, 120, P, 'gomvact', 1.1, 1.15); tramo(p, 120, 134, P, 'gomact', 1.1, 1.2, 1); tramo(p, 134, 147.18, P, 'gomvact', 1.2, 1.3)
    for t in (101.18, 105.03, 106.79, 108.84, 112.6, 125.7, 127.7, 139.2, 140.86, 142.8): p.timbal(t, 1.7); p.platillo(t, .34)
    p.cuerda(50, 147.18, 3, .3, 0, .4, .3); p.cuerda(62, 147.18, 3, .16, 0, .4, .6); return p
def alba():
    p = Pista(31.5)
    for i, (b, ac) in enumerate(((50, (62, 66, 69)), (43, (62, 67, 71)), (47, (62, 66, 71)), (45, (61, 64, 69)), (50, (62, 66, 69)))):    # la misma melodia, ya en mayor
        t = i * 5.6; p.cuerda(b, t, 5.8, .4, -.2, .4, .9); [p.cuerda(n, t, 5.8, .17, .4 * (j - 1), .5, 1.2) for j, n in enumerate(ac)]; [p.punteo(ac[k % 3] + 12, t + k * .7, .10, .3) for k in range(8)]
    t = 2.8
    for n, l in ((74, 2.8), (78, 1.4), (76, 1.4), (74, 4.2), (71, 1.4), (69, 2.8), (73, 1.4), (76, 1.4), (74, 5.6)): p.cuerda(n, t, l * .97, .42, .1, .7, .2); t += l
    return p
def camada():
    p = Pista(105); notas = [19.37, 20.21, 21.07, 21.9, 22.72, 23.64, 24.5, 25.34, 26.18, 27.02, 27.88, 28.3]
    for i in range(24):                                                                           # amanecer con Kiwi: punteos claros
        b, ac = ((50, (62, 65, 69)), (53, (60, 65, 69)), (46, (62, 65, 70)), (48, (60, 64, 67)))[i // 4 % 4]; t = 1 + i * .74; p.punteo(ac[i % 3] + 12, t, .3, .3); p.punteo(b, t, .3 * (i % 4 == 0), -.2); p.cuerda(b, t, 3, .16 * (i % 4 == 0), 0, .3, .8)
    for i, t in enumerate(notas): p.campana((74, 77, 81, 86)[i % 4], t, .24, (-1) ** i * .5); p.cuerda(38, t, 1, .12 + .02 * i, 0, .5, .3)    # doce ojos, doce notas
    tramo(p, 30, 38.2, .84, 'go', .4, .55); tramo(p, 38.2, 44.4, .84, 'gov', .5, .62); tramo(p, 44.4, 50, .84, 'gomv', .6, .75); p.cuerda(45, 50, 2.2, .5, 0, .8, .5); p.platillo(52.3, .4, 2)
    tramo(p, 52.3, 66.35, .93, 'gomvact', 1.05, 1.25)
    for t in (52.3, 53.4, 55.26, 57.16, 59.01, 60.87, 62.74, 64.54, 66.35): p.timbal(t, 1.7); p.platillo(t, .3)
    t = 70                                                                                        # Kiwi, solo
    for n, l in ((74, 3), (77, 1.5), (76, 1.5), (74, 4.5), (70, 1.5), (69, 4.5), (67, 3), (65, 3), (64, 4), (62, 7)): p.cuerda(n, t, l * .97, .34, 0, .55, .25); t += l
    for i, b in enumerate((50, 46, 43, 45, 50, 38)): p.cuerda(b, 70 + i * 5.6, 5.8, .26, -.2, .35, 1)
    return p
def hace(f, d): globals()[f]().guarda(f'{d}/{f}.mp3', .45 if f == 'alba' else .84)
if __name__ == '__main__':
    d = sys.argv[1]; os.makedirs(d, exist_ok=True); L = {}
    from concurrent.futures import ProcessPoolExecutor
    with ProcessPoolExecutor(3) as e:
        for f, p in [(f, e.submit(hace, f, d)) for f in ('sed', 'alba', 'camada')]: p.result(); L[f] = dict(nombre='Música de KUWON', archivo=f'canciones/{f}.mp3', boom=0)
    json.dump(L, open(f'{d}/lista.json', 'w'), ensure_ascii=False); print(L)
