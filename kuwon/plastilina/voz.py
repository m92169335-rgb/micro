import numpy as np,json,glob,warnings;warnings.simplefilter('ignore')
from piper import PiperVoice,SynthesisConfig
from scipy.signal import resample_poly
import scipy.io.wavfile as w
tts=lambda d:PiperVoice.load(glob.glob(f'voz/{d}/*.onnx')[0])
A=tts('vits-piper-es_MX-ald-medium');B=tts('vits-piper-es_MX-claude-high')
# quien, se oye, se lee, pausa despues, toma, gesto
L=[('k','En un día, vas a aprender a usar Clod.','En un día vas a aprender a usar Claude.',.25,'dos','punta'),
('s','¿Un día? Yo en un día cruzo una banqueta.','¿Un día? Yo en un día cruzo una banqueta.',.2,'s','miedo'),
('k','Tu primo también la cruzaba.','Tu primo también la cruzaba.',1.0,'bota',''),
('s','Era una bota, talla nueve.','…Era una bota talla nueve.',.5,'s','triste'),
('k','Uno. Qué necesitas. Una compu o un celular, internet, y una cuenta.','Uno. Qué necesitas. Una compu o un celular, internet y una cuenta.',.15,'i1',''),
('k','Hay plan gratis, con límite.','Hay plan gratis, con límite.',.2,'k','cuenta'),
('s','¿Límite? ¿Como mi esperanza de vida?','¿Límite? ¿Como mi esperanza de vida?',.35,'s','duda'),
('k','No. Este se renueva.','No. Este se renueva.',.5,'k','seco'),
('k','Dos. Qué descargas. La app de Clod.','Dos. Qué descargas. La app de Claude.',.1,'i2',''),
('k','Y si quieres hacer proyectos grandes, Clod Coud, que viene en los planes de pago.','Y si quieres hacer proyectos grandes, Claude Code, que viene en los planes de pago.',.25,'i2b',''),
('s','Ay, tuve que vender mi casa.','Ay… tuve que vender mi casa.',.35,'s','triste'),
('k','La traes puesta.','La traes puesta.',.4,'dos','punta'),
('s','El comprador viene el martes.','El comprador viene el martes…',.65,'s','miedo'),
('s','Con un cuchillo.','Con un cuchillo.',.6,'s','terror'),
('k','Tres. Cómo pedir. Di qué quieres, para quién, cómo se ve, y dale un ejemplo.','Tres. Cómo pedir. Di qué quieres, para quién, cómo se ve, y dale un ejemplo.',.25,'i3',''),
('s','¡Hazme algo chido!','«¡Hazme algo chido!»',.3,'s','feliz'),
('k','Eso pidió el último alumno.','Eso pidió el último alumno.',.2,'k','seco'),
('k','Hoy es una entrada, con mantequilla y ajo.','Hoy es una entrada con mantequilla y ajo.',.5,'plato',''),
('s','Quiero una página para mi florería. Sencilla, con precios, y un botón de guátsap.','Quiero una página para mi florería. Sencilla, con precios y un botón de WhatsApp.',.25,'web',''),
('k','¿Vendes las flores?','¿Vendes las flores?',.35,'k','duda'),
('s','Las que no me como.','…Las que no me como.',.4,'s','culpa'),
('k','Cuatro. Empieza chiquito. Una página. Un juego de un solo nivel.','Cuatro. Empieza chiquito. Una página. Un juego de un solo nivel.',.2,'i4',''),
('s','¡Yo quería un mundo abierto, con dragones!','¡Yo quería un mundo abierto con dragones!',.25,'s','feliz'),
('k','El cementerio está lleno de mundos abiertos con dragones.','El cementerio está lleno de mundos abiertos con dragones.',.45,'panteon',''),
('k','Cinco. Si falla, no digas: no sirve. Di qué hiciste, qué pasó, y qué debía pasar.','Cinco. Si falla, no digas «no sirve». Di qué hiciste, qué pasó y qué debía pasar.',.25,'i5',''),
('s','Toqué el botón, me cayó sal, y debía abrirse el menú.','Toqué el botón, me cayó sal, y debía abrirse el menú.',.3,'s','sal'),
('k','Perfecto. ¿Te duele?','Perfecto. ¿Te duele?',.35,'k','cuenta'),
('s','Ya no siento nada.','Ya no siento nada.',.5,'s','muerto'),
('k','Seis. Un cambio a la vez. Y guarda copia de lo que ya funciona.','Seis. Un cambio a la vez. Y guarda copia de lo que ya funciona.',.25,'i6',''),
('s','¿Tú tienes copia de mí?','¿Tú tienes copia de mí?',.9,'dos','duda'),
('k','Eres el Esneil número cuarenta y siete.','…Eres el Snail número cuarenta y siete.',.45,'k','seco'),
('s','¿Qué? ¿Qué les pasó a los otros?','¿Qué? ¿Qué les pasó a los otros?',.7,'s','terror'),
('k','No guardaron copia.','No guardaron copia.',.6,'copias',''),
('s','¡Comenta prompt, y te mandamos la guía! ¡Y fíjate dónde pisas!','¡Comenta PROMPT y te mandamos la guía! ¡Y fíjate dónde pisas!',1.6,'final','miedo')]
R=48000;t=.35;out=[np.zeros(int(t*R))];J=[]
for q,di,tx,pausa,toma,g in L:
    P=A if q=='k' else B
    x=np.concatenate([c.audio_float_array for c in P.synthesize(di,SynthesisConfig(length_scale=.8 if q=='k' else 1.12))])
    ii=np.where(np.abs(x)>.012)[0];x=x[max(0,ii[0]-300):ii[-1]+1200]
    x=resample_poly(x,480,int(P.config.sample_rate*(.88 if q=='k' else 1.24)/100));x=x/np.abs(x).max()*.8;n=len(x)
    J.append(dict(q=q,t=t,d=n/R,tx=tx,toma=toma,g=g,fin=t+n/R+pausa,e=[round(min(1,float(np.sqrt((x[i:i+4000]**2).mean()))*5),2) for i in range(0,n,4000)]))
    m=int(pausa*R);out+=[x,np.zeros(m)];t+=(n+m)/R
w.write('voz.wav',R,(np.concatenate(out)*32767).astype(np.int16));json.dump(dict(L=J,T=t),open('g.json','w'),ensure_ascii=False);print(round(t,1))
