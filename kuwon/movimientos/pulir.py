"""Version de juego de la patada: misma actuacion, golpe mas rapido y rodilla estirada en el impacto."""
import json, numpy as np
a = json.load(open('patada_actor.json')); fps = a['fps']; n = a['cuadros']
Q = {k: np.array(v) for k, v in a['giros'].items()}; R = np.array(a['raiz']); u = np.arange(n)
x = 2*np.arccos(np.clip(Q['rodillaD'][:, 0], -1, 1)); alt = 2*np.abs(np.arctan2(Q['piernaD'][:, 1], Q['piernaD'][:, 0])); pico = int(alt.argmax())
print('pico cuadro', pico, 'muslo', np.degrees(alt[pico]).round())
ini, fin = pico-20, min(pico+27, n-1)
# tiempo: carga normal, golpe rapido, regreso con peso
t = np.concatenate([np.linspace(ini, pico-9, 9)[:-1], np.linspace(pico-9, pico, 6)[:-1], np.linspace(pico, pico+3, 5)[:-1], np.linspace(pico+3, fin, 19)])
g = np.exp(-((np.arange(len(t))-14.2)/2.3)**2)      # ventana del impacto
def muestra(q):
    i = np.clip(t.astype(int), 0, n-2); f = (t-i)[:, None]; a0, b0 = q[i], q[i+1].copy(); b0[(a0*b0).sum(1) < 0] *= -1; r = a0*(1-f)+b0*f; return r/np.linalg.norm(r, axis=1, keepdims=True)
out = {k: muestra(q) for k, q in Q.items()}; r = np.stack([np.interp(t, u, R[:, c]) for c in range(3)], 1)
th = np.interp(t, u, x); carga = np.exp(-((np.arange(len(t))-10.5)/2.2)**2); th = (th+np.radians(28)*carga)*(1-g)+np.radians(7)*g
out['rodillaD'] = np.stack([np.cos(th/2), np.sin(th/2), 0*th, 0*th], 1)
json.dump(dict(fps=fps, cuadros=len(t), raiz=r.round(4).tolist(), giros={k: v.round(4).tolist() for k, v in out.items()}), open('patada.json', 'w'), separators=(',', ':'))
print('cuadros', len(t), 'duracion %.2f s' % (len(t)/fps))
