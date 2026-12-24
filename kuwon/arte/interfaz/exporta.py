"""Pasa las piezas a juego/fotos/ui en webp ligero. uso: python3 exporta.py carpeta_png"""
import sys, os
from PIL import Image
S = sys.argv[1]; D = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../juego/fotos/ui/'); os.makedirs(D, exist_ok=True)
for n, w in dict(placa_a=800, placa_b=800, placa_chica=560, mapa_oro=1000, mapa_vacio=1000, tanque_vacio=180, cuenco=420, perilla=220, boton1=240, boton2=280, boton3=240).items():
    i = Image.open(f'{S}/{n}.png').convert('RGBA'); i = i.resize((w, round(i.height * w / i.width)), Image.LANCZOS); i.save(D + n + '.webp', quality=86, method=6); print(n, i.size, os.path.getsize(D + n + '.webp') // 1024, 'KB')
