# Corta un audio largo de ElevenLabs (un bloque de guion_bloques.md) en un audio por frase.
# Uso: python3 cortar_bloque.py audio.mp3 [bloque]   (si no dices el bloque, lo adivina por el número de frases)
import sys, json, os, subprocess, numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); V = os.path.join(HERE, 'voces')
f = sys.argv[1]; want = sys.argv[2] if len(sys.argv) > 2 else None
SR = 22050
x = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-f', 's16le', '-ac', '1', '-ar', str(SR), '-'], capture_output=True).stdout, np.int16).astype(float) / 32768
w = int(SR * .02); e = np.array([20 * np.log10(np.sqrt(np.mean(x[i:i + w] ** 2)) + 1e-9) for i in range(0, len(x) - w, w)])
on = e > e.max() - 38
def segments(gap):
    segs, start, quiet = [], None, 0
    for k, v in enumerate(on):
        if v:
            if start is None: start = k
            quiet = 0; end = k
        elif start is not None:
            quiet += 1
            if quiet * .02 >= gap: segs.append((start, end)); start = None
    if start is not None: segs.append((start, end))
    return [(a * .02, (b + 1) * .02) for a, b in segs if (b - a + 1) * .02 > .12]
bloques = json.load(open(os.path.join(V, 'bloques.json')))
# probar varios tamaños de pausa hasta que el número de frases cuadre con un bloque
best = None
for gap in (1.4, 1.2, 1.0, 1.6, .9, 1.8, .8):
    segs = segments(gap)
    cands = [b for b in bloques if (b['id'] == want if want else True) and len(b['lineas']) == len(segs)]
    if cands: best = (gap, segs, cands); break
if not best:
    print('NO CUADRA', {g: len(segments(g)) for g in (1.8, 1.4, 1.0, .8)}, 'esperado', [len(b['lineas']) for b in bloques if not want or b['id'] == want]); sys.exit(1)
gap, segs, cands = best
if len(cands) > 1: print('Varios bloques con', len(segs), 'frases:', [c['id'] for c in cands], '-> usa el argumento [bloque]'); sys.exit(2)
b = cands[0]; dur = len(x) / SR
for (a, z), lid in zip(segs, b['lineas']):
    a = max(0, a - .08); z = min(dur, z + .22)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ss', f'{a:.3f}', '-to', f'{z:.3f}', '-i', f, '-af', 'afade=t=in:d=0.02,areverse,afade=t=in:d=0.05,areverse', '-c:a', 'libmp3lame', '-b:a', '128k', os.path.join(V, lid + '.mp3')], check=True)
    print(f'{lid:18} {z - a:5.2f}s')
print('bloque', b['id'], 'cortado en', len(segs), 'audios (pausa', gap, 's)')
