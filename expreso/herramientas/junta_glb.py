# Junta varios .glb en uno: junta_glb.py salida.glb a.glb b.glb …
import json, struct, sys
G = dict(asset=dict(version='2.0'), scene=0, scenes=[dict(nodes=[])], nodes=[], meshes=[], materials=[], accessors=[], bufferViews=[], buffers=[]); B = bytearray(); MA = {}
for f in sys.argv[2:]:
    b = open(f, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; g = json.loads(b[20:20+n]); d = b[28+n:]; oB, oV, oA, oM, oN = len(B), len(G['bufferViews']), len(G['accessors']), len(G['meshes']), len(G['nodes']); mm = []
    N = {q['name']: q for q in g['nodes']}  # las ruedas de atrás usan la misma malla que las de adelante
    for q in g['nodes']:
        if q['name'][-3:] in ('_r2', '_r3'): q['mesh'] = N[q['name'][:-1]+str(int(q['name'][-1])-2)]['mesh']
    us = sorted({q['mesh'] for q in g['nodes'] if 'mesh' in q}); g['meshes'] = [g['meshes'][i] for i in us]
    for q in g['nodes']:
        if 'mesh' in q: q['mesh'] = us.index(q['mesh'])
    for m in g.get('materials', []):
        k = m['name'].split('.')[0]
        if k not in MA: MA[k] = len(G['materials']); G['materials'].append({**m, 'name': k})
        mm.append(MA[k])
    for v in g['bufferViews']: G['bufferViews'].append({**v, 'buffer': 0, 'byteOffset': v.get('byteOffset', 0)+oB})
    for a in g['accessors']: G['accessors'].append({**a, 'bufferView': a['bufferView']+oV})
    for m in g['meshes']:
        for p in m['primitives']: p['attributes'] = {k: v+oA for k, v in p['attributes'].items()}; p['indices'] += oA; p['material'] = mm[p['material']] if 'material' in p else 0
        G['meshes'].append(m)
    for q in g['nodes']:
        if 'mesh' in q: q['mesh'] += oM
        if 'children' in q: q['children'] = [c+oN for c in q['children']]
        G['nodes'].append(q)
    G['scenes'][0]['nodes'] += [c+oN for c in g['scenes'][0]['nodes']]; B += d
    while len(B) % 4: B.append(0)
G['buffers'] = [dict(byteLength=len(B))]; j = json.dumps(G, separators=(',', ':')).encode(); j += b' '*(-len(j) % 4)
open(sys.argv[1], 'wb').write(struct.pack('<III', 0x46546c67, 2, 28+len(j)+len(B))+struct.pack('<II', len(j), 0x4e4f534a)+j+struct.pack('<II', len(B), 0x004e4942)+B)
