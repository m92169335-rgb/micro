# Reduce los GLB: normales int8, color uint8 (raíz cuadrada), uv int16 en milímetros. Uso: compacta.py <carpeta>
import sys, glob, json, struct, numpy as np
CT = {5120: np.int8, 5121: np.uint8, 5122: np.int16, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}; NC = dict(SCALAR=1, VEC2=2, VEC3=3, VEC4=4)
for f in glob.glob(sys.argv[1]+'/*.glb'):
    b = open(f, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; g = json.loads(b[20:20+n]); B = b[28+n:]
    if g['asset'].get('extras') == 'compacto': continue
    def leer(i):
        a = g['accessors'][i]; v = g['bufferViews'][a['bufferView']]; t = CT[a['componentType']]; k = NC[a['type']]
        return np.frombuffer(B, t, a['count']*k, v.get('byteOffset', 0)+a.get('byteOffset', 0)).reshape(-1, k), a
    out = bytearray(); views, accs = [], []
    def pon(arr, tipo, ct, norm=False, mm=None, tgt=34962):
        while len(out) % 4: out.append(0)
        d = arr.tobytes(); views.append(dict(buffer=0, byteOffset=len(out), byteLength=len(d), target=tgt, **({'byteStride': arr.strides[0]} if tgt == 34962 else {}))); out.extend(d)
        accs.append(dict(bufferView=len(views)-1, componentType=ct, count=len(arr), type=tipo, **({'normalized': True} if norm else {}), **(mm or {}))); return len(accs)-1
    for m in g['meshes']:
        for p in m['primitives']:
            A = p['attributes']; N = {}
            x, a = leer(A['POSITION']); N['POSITION'] = pon(x.astype('f4'), 'VEC3', 5126, mm=dict(min=a['min'], max=a['max']))
            x, _ = leer(A['NORMAL']); y = np.zeros((len(x), 4), 'i1'); y[:, :3] = np.round(x*127); N['NORMAL'] = pon(y, 'VEC3', 5120, True)
            if g['materials'][p['material']]['name'].split('.')[0] in ('follaje', 'asfalto'): x, _ = leer(A['TEXCOORD_0']); N['TEXCOORD_0'] = pon(np.clip(np.round(x*1000), -32767, 32767).astype('i2'), 'VEC2', 5122)
            x, a = leer(A['COLOR_0']); x = x.astype('f8')/(1 if a['componentType'] == 5126 else np.iinfo(x.dtype).max); y = np.full((len(x), 4), 255, 'u1'); y[:, :3] = np.round(np.sqrt(np.clip(x[:, :3], 0, 1))*255); N['COLOR_0'] = pon(y, 'VEC4', 5121, True)
            x, _ = leer(p['indices']); p['indices'] = pon(x.astype('u2' if x.max() < 65535 else 'u4'), 'SCALAR', 5123 if x.max() < 65535 else 5125, tgt=34963); p['attributes'] = N
    g.update(bufferViews=views, accessors=accs, buffers=[dict(byteLength=len(out))], extensionsUsed=['KHR_mesh_quantization'], extensionsRequired=['KHR_mesh_quantization']); g['asset']['extras'] = 'compacto'
    while len(out) % 4: out.append(0)
    j = json.dumps(g, separators=(',', ':')).encode(); j += b' '*(-len(j) % 4)
    open(f, 'wb').write(struct.pack('<III', 0x46546c67, 2, 28+len(j)+len(out))+struct.pack('<II', len(j), 0x4e4f534a)+j+struct.pack('<II', len(out), 0x004e4942)+out)
