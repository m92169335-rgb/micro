import sys,os
D=os.path.dirname(os.path.abspath(__file__))
parts=sys.argv[2:] if len(sys.argv)>2 else None
order=['c0_core.js','w1_world.js','w2_chunks.js','w2b_mex.js','w3_models.js','w3b_air.js','w4_sim.js','w5_game.js','w6_story.js','w6b_jobs.js','w6c_extra.js','w7_intro.js','w8_render.js','w8b_weather.js','w8c_vr.js','w9_main.js']
out=open(os.path.join(D,'src','head.html')).read()
files=parts or order
for f in files:
    p=f if os.path.isabs(f) else os.path.join(D,'src',f)
    out+='\n'+open(p).read()+'\n'
out+='\n}\n</script>\n</body>\n</html>\n'
open(sys.argv[1] if len(sys.argv)>1 else os.path.join(D,'index.html'),'w').write(out)
