"""Arma la carpeta www (el juego dentro de la app de Android) sin nada de internet."""
import os, shutil, subprocess, sys

D = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(D)
WWW = os.path.join(D, 'www')
shutil.rmtree(WWW, ignore_errors=True)
os.makedirs(os.path.join(WWW, 'fonts'))

subprocess.check_call([sys.executable, os.path.join(ROOT, 'build.py')])
html = open(os.path.join(ROOT, 'index.html')).read()

# Motor 3D dentro de la app.
TJS = 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.min.js'
assert TJS in html
html = html.replace(TJS, './three.module.min.js')
shutil.copy(os.path.join(ROOT, 'app', 'three.module.min.js'), WWW)

# Letras dentro de la app (antes venían de Google Fonts).
GF = '<link href="https://fonts.googleapis.com/css2?family=Press+Start+2P&family=VT323&display=swap" rel="stylesheet">'
PRE = '<link rel="preconnect" href="https://fonts.googleapis.com">'
assert GF in html
fonts = ''
for fam, f in (('Press Start 2P', 'press-start-2p'), ('VT323', 'vt323')):
    src = os.path.join(D, 'node_modules', '@fontsource', f, 'files', f + '-latin-400-normal.woff2')
    shutil.copy(src, os.path.join(WWW, 'fonts', f + '.woff2'))
    fonts += "@font-face{font-family:'%s';font-style:normal;font-weight:400;font-display:swap;src:url(fonts/%s.woff2) format('woff2')}" % (fam, f)
html = html.replace(PRE, '').replace(GF, '<style>' + fonts + '</style>')

html = html.replace('</title>', '</title>\n<meta name="theme-color" content="#0b0c1f">', 1)
open(os.path.join(WWW, 'index.html'), 'w').write(html)
left = [l for l in html.split('"') if l.startswith('https://')]
print('www listo. links externos que quedan:', left[:5])
