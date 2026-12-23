# Junta modelos de Blender, texturas y codigo en un solo archivo: ANTS.html
import base64,gzip,os,subprocess,sys
D=os.path.dirname(os.path.abspath(__file__)); r=lambda p:open(os.path.join(D,p),'rb').read()
subprocess.run(['npx','--prefix',D,'esbuild',D+'/src/juego.js','--bundle','--minify','--format=esm','--outfile='+D+'/build/juego.js','--log-level=warning'],check=True,cwd=D)
tag=lambda i,b:'<script type="text/plain" id="d-%s">%s</script>'%(i,base64.b64encode(b).decode())
d=[tag('modelos',gzip.compress(r('src/modelos.bin'),9)),tag('cielo',r('tex/cielo.hdr'))]+[tag(n,r('tex/%s.jpg'%n)) for n in('suelo_d','suelo_n','corteza_d','corteza_n','piedra_d','piedra_n')]
h=r('src/pagina.html').decode().replace('<!--DATOS-->','\n'.join(d)).replace('/*JUEGO*/',r('build/juego.js').decode().replace('</script','<\\/script'))
open(D+'/ANTS.html','w').write(h); print('ANTS.html %.1f MB'%(len(h)/1e6))
