# Junta los cuerpos en modelos/personas.json. Uso: junta_personas.py <carpeta>
import sys, json, os
D = sys.argv[1]; L = [{c: json.load(open(f'{D}/p{i}_{c}.json')) for c in ('alto', 'bajo')} for i in range(10)]
s = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'modelos', 'personas.json'); json.dump(L, open(s, 'w'), separators=(',', ':')); print(os.path.getsize(s)//1024, 'KB', [(q['alto']['t'], q['bajo']['t']) for q in L])
