"""Arma la versión app (PWA) de Tecolote 24 en app/dist, lista para Netlify."""
import json, os, re, shutil, subprocess, sys, zipfile

D = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(D)
OUT = os.path.join(D, 'dist')
os.makedirs(OUT, exist_ok=True)

subprocess.check_call([sys.executable, os.path.join(ROOT, 'build.py')])
html = open(os.path.join(ROOT, 'index.html')).read()

head = '''<link rel="manifest" href="manifest.webmanifest">
<link rel="icon" href="icon-192.png">
<link rel="apple-touch-icon" href="apple-touch-icon.png">
<meta name="theme-color" content="#0b0c1f">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
<meta name="apple-mobile-web-app-title" content="Tecolote 24">
'''
reg = '''<script>if('serviceWorker'in navigator)addEventListener('load',()=>navigator.serviceWorker.register('sw.js').catch(()=>{}));</script>
'''
# three.js va dentro de la app: así abre sin internet y no depende de otra página.
TJS = 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.min.js'
assert TJS in html
html = html.replace(TJS, './three.module.min.js')
shutil.copy(os.path.join(D, 'three.module.min.js'), os.path.join(OUT, 'three.module.min.js'))
html = html.replace('</title>', '</title>\n' + head, 1)
html = html.replace('</body>', reg + '</body>', 1)
open(os.path.join(OUT, 'index.html'), 'w').write(html)

json.dump({
    'name': 'Tecolote 24', 'short_name': 'Tecolote 24', 'lang': 'es-MX',
    'start_url': './', 'scope': './', 'display': 'fullscreen',
    'orientation': 'landscape', 'background_color': '#0b0c1f', 'theme_color': '#0b0c1f',
    'icons': [
        {'src': 'icon-192.png', 'sizes': '192x192', 'type': 'image/png'},
        {'src': 'icon-512.png', 'sizes': '512x512', 'type': 'image/png', 'purpose': 'any maskable'},
    ],
}, open(os.path.join(OUT, 'manifest.webmanifest'), 'w'), ensure_ascii=False, indent=1)

# Archivos de fuera (three.js y letras) que el juego necesita para abrir sin internet.
ext = sorted(set(re.findall(r"https://(?:cdn\.jsdelivr\.net|fonts\.googleapis\.com)[^'\"\s)]+", html)))
ver = str(abs(hash(html)) % 10**8)
sw = open(os.path.join(D, 'sw.js')).read().replace('__VER__', ver).replace('__EXT__', json.dumps(ext))
open(os.path.join(OUT, 'sw.js'), 'w').write(sw)
open(os.path.join(OUT, '_headers'), 'w').write('/sw.js\n  Cache-Control: no-cache\n/index.html\n  Cache-Control: no-cache\n')

shutil.copy(os.path.join(D, 'privacidad.html'), OUT)

z = os.path.join(D, 'tecolote24-app.zip')
with zipfile.ZipFile(z, 'w', zipfile.ZIP_DEFLATED) as f:
    for n in sorted(os.listdir(OUT)):
        f.write(os.path.join(OUT, n), n)
print('listo', OUT, z, ext)
