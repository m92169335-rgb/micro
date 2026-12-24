"""Junta el visor en un solo archivo HTML (salida/visor_claude.html). Necesita: npm i three esbuild en la carpeta dada."""
import sys, os, base64, subprocess, re
D = os.path.dirname(os.path.abspath(__file__)); N = sys.argv[1]; os.makedirs(D+'/salida', exist_ok=True)
js = subprocess.run([N+'/node_modules/.bin/esbuild', D+'/js/visor.js', '--bundle', '--format=esm', '--minify', '--target=es2022'], env={**os.environ, 'NODE_PATH': N+'/node_modules'}, capture_output=True, text=True, check=True).stdout
b = lambda f: base64.b64encode(open(D+'/modelos/'+f, 'rb').read()).decode()
datos = "globalThis.KUWON_DATOS=async()=>{const b=atob(document.getElementById('glb').textContent),a=new Uint8Array(b.length);for(let i=0;i<b.length;i++)a[i]=b.charCodeAt(i);return{glb:a.buffer,mov:JSON.parse(document.getElementById('mv').textContent)}};"
h = re.sub(r'<script type="importmap">.*?</script>', '', open(D+'/visor.html').read())
h = h.replace('<script type="module" src="js/visor.js"></script>', lambda_ := '@@').replace('@@', '<script type="text/plain" id="glb">'+b('robot.glb')+'</script><script type="application/json" id="mv">'+open(D+'/modelos/movimientos.json').read()+'</script><script>'+datos+'</script><script type="module">'+js.replace('</script', '<\\/script')+'</script>')
open(D+'/salida/visor_claude.html', 'w').write(h); print(len(h)//1024, 'KB')
