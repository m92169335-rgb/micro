"""Arma la carpeta www: el juego completo dentro de la app, sin nada de internet."""
import os, shutil
D = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(os.path.dirname(D), 'zopilote')
WWW = os.path.join(D, 'www')
shutil.rmtree(WWW, ignore_errors=True)
keep = lambda p: p.endswith(('.html', '.js', '.mp3', '.jpg', '.png', '.json'))
skip = {'guion_bloques.py', 'guion_voces.py', 'cortar_bloque.py'}
n = 0
for root, dirs, files in os.walk(SRC):
    dirs[:] = [d for d in dirs if not d.startswith('.')]
    for f in files:
        if f in skip or not keep(f) or f.startswith('guion'): continue
        rel = os.path.relpath(os.path.join(root, f), SRC)
        dst = os.path.join(WWW, rel); os.makedirs(os.path.dirname(dst), exist_ok=True); shutil.copy(os.path.join(root, f), dst); n += 1
html = open(os.path.join(WWW, 'index.html')).read()
html = html.replace('</title>', '</title>\n<meta name="theme-color" content="#120d09">', 1)
open(os.path.join(WWW, 'index.html'), 'w').write(html)
ext = [l for l in html.split('"') if l.startswith('http')]
size = sum(os.path.getsize(os.path.join(r, f)) for r, _, fs in os.walk(WWW) for f in fs)
print(f'www listo: {n} archivos, {size/1e6:.1f} MB. links externos en index:', ext[:5])
