"""Une texturas reales de Poly Haven (CC0) en dos tiras para el mundo abierto: color neutro y relieve.
Uso: python pisos.py carpeta_con_jpg carpeta_tex"""
import sys, numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter
E, S = sys.argv[1:3]; N = 512
CAPAS = ['leafy_grass', 'coast_sand_01', 'rock_face', 'clean_asphalt', 'concrete_tiles', 'herringbone_pavement', 'brick_pavement_02', 'granite_tile', 'grey_plaster', 'madera']
FUERZA = [1.25, .9, 1, 1.5, .9, .9, .9, 1.2, .8, 1.1]; C, R = [], []
for n, f in zip(CAPAS, FUERZA):
    a = f'{S}/madera.jpg' if n == 'madera' else f'{E}/{n}_Diffuse.jpg'; b = f'{S}/madera_n.jpg' if n == 'madera' else f'{E}/{n}_nor_gl.jpg'
    c = np.asarray(Image.open(a).convert('RGB').resize((N, N), Image.LANCZOS), float) / 255; c = c ** 2.2
    base = np.stack([gaussian_filter(c[..., i], 70, mode='wrap') for i in range(3)], -1); d = c / np.maximum(base, .004)
    g = d.mean(-1, keepdims=True); d = g + (d - g) * .55; d = 1 + (d - 1) * f; C.append((np.clip(d * .25, 0, 1) ** (1 / 2.2) * 255).astype('uint8'))
    R.append(np.asarray(Image.open(b).convert('RGB').resize((N, N), Image.LANCZOS)))
Image.fromarray(np.concatenate(C)).save(f'{S}/ep_pisos.jpg', quality=86); Image.fromarray(np.concatenate(R)).save(f'{S}/ep_pisos_n.jpg', quality=84)
