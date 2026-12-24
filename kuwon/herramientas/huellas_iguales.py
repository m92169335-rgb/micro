"""Compara huellas de pruebas/huella.js. uso: huellas_iguales.py antes.json ahora.json"""
import json, sys
antes, ahora = (json.load(open(a)) for a in sys.argv[1:3])
mal = 0
for mundo in antes:
    x, y = antes[mundo], ahora.get(mundo)
    if x == y:
        print('IGUAL   ', mundo, len(x), 'tomas', len(json.dumps(x)) // 1024, 'KB')
        continue
    mal += 1
    i = next((i for i, (a, b) in enumerate(zip(x, y or [])) if a != b), None)
    print('DISTINTO', mundo, 'toma', i)
    if i is not None and isinstance(x[i], dict):
        for k in x[i]:
            if x[i][k] != y[i][k]:
                print('   ', k, str(x[i][k])[:160], '|', str(y[i][k])[:160])
sys.exit(1 if mal else 0)
