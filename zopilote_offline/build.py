# Arma la versión para Netlify que funciona sin internet (PWA). Uso: python3 build.py <carpeta_salida>
import os, sys, json, hashlib, shutil
SRC = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'zopilote'); OUT = sys.argv[1]; HERE = os.path.dirname(os.path.abspath(__file__))
shutil.rmtree(OUT, ignore_errors=True); os.makedirs(OUT + '/voces')
for f in ['index.html', 'idioma.js', 'intro.js', 'main.js', 'historia.js', 'three.module.min.js']: shutil.copy(f'{SRC}/{f}', OUT)
for d in ['musica', 'fotos', 'tex']: shutil.copytree(f'{SRC}/{d}', f'{OUT}/{d}')
for f in os.listdir(f'{SRC}/voces'):
    if f.endswith('.mp3') or f == 'voces.json': shutil.copy(f'{SRC}/voces/{f}', f'{OUT}/voces/')
for f in ['icon-192.png', 'icon-512.png', 'manifest.webmanifest', 'privacidad.html']: shutil.copy(f'{HERE}/{f}', OUT)
# la página aprende a instalarse
html = open(f'{OUT}/index.html').read()
html = html.replace('<meta name="theme-color" content="#0d0b09">', '<meta name="theme-color" content="#0d0b09">\n<link rel="manifest" href="manifest.webmanifest">\n<link rel="apple-touch-icon" href="icon-192.png">\n<meta name="apple-mobile-web-app-title" content="Zopilote">\n<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">', 1)
html = html.replace('</body>', open(f'{HERE}/offline.inject.html').read() + '</body>', 1)
assert 'manifest.webmanifest' in html and 'sw.js' in html
open(f'{OUT}/index.html', 'w').write(html)
open(f'{OUT}/_headers', 'w').write('/sw.js\n  Cache-Control: no-cache\n/archivos.json\n  Cache-Control: no-cache\n')
files = ['./'] + sorted('./' + os.path.relpath(os.path.join(r, f), OUT) for r, _, fs in os.walk(OUT) for f in fs if f != '_headers')
h = hashlib.sha1()
for f in files[1:]: h.update(open(os.path.join(OUT, f), 'rb').read())
sw = open(f'{HERE}/sw.template.js').read().replace('__HASH__', h.hexdigest()[:10]).replace('__FILES__', json.dumps(files))
open(f'{OUT}/sw.js', 'w').write(sw)
json.dump(files, open(f'{OUT}/archivos.json', 'w'))
print(len(files), 'archivos · versión', h.hexdigest()[:10])
