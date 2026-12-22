"""python respaldo.py <modelos> <salida>: guarda cada .glb como texto base64 en .json, para links públicos."""
import base64, glob, json, os, sys
os.makedirs(sys.argv[2], exist_ok=True)
for f in glob.glob(sys.argv[1] + '/*.glb'): json.dump(base64.b64encode(open(f, 'rb').read()).decode(), open(f"{sys.argv[2]}/{os.path.basename(f)[:-4]}.json", 'w'))
