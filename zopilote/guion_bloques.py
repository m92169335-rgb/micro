# Bloques para ElevenLabs: un texto largo por personaje (con pausas) -> un solo audio.
# Luego cortar_bloque.py lo parte en un audio por línea.
import json, os
HERE = os.path.dirname(os.path.abspath(__file__))
J = json.load(open(os.path.join(HERE, 'voces', 'voces.json')))
lines, have = J['lineas'], set(J['hay'])
ORDER = ['nicanor', 'itzel', 'poeta', 'cuca', 'cuervo', 'guero', 'garza', 'whitlock', 'cargador', 'narrador']
NAME = {'nicanor': 'NICANOR (voz Compa)', 'itzel': 'ITZEL', 'poeta': 'EL POETA', 'cuca': 'DOÑA CUCA', 'cuervo': 'EL CUERVO', 'guero': 'GÜERO CHIQUITO',
        'garza': 'COMANDANTE GARZA', 'whitlock': 'MR. WHITLOCK', 'cargador': 'CARGADOR', 'narrador': 'NARRADOR'}
PAUSA = ' <break time="2.0s" /> '
MAX = 1500
bloques, md = [], ['# ZOPILOTE — Voces en bloque', '',
  'Un cuadro = un solo audio. Copia el cuadro completo, pégalo en ElevenLabs con la voz del personaje y genera.',
  'Mándame el audio y yo lo corto en frases. No borres las pausas `<break time="2.0s" />`.', '']
for w in ORDER:
    ids = [i for i in lines if i.endswith('_' + w) and i not in have]
    if not ids: continue
    # partir parejo: máximo ~15 frases y ~1500 letras por bloque (muchas pausas seguidas pueden fallar)
    total = sum(len(lines[i]) for i in ids)
    k = max(-(-len(ids) // 15), -(-total // MAX)); per = -(-len(ids) // k)
    grupos = [ids[j:j + per] for j in range(0, len(ids), per)]
    md += ['---', '', f'## {NAME[w]}', '']
    for k, g in enumerate(grupos, 1):
        bid = f'{w}_{k}'
        bloques.append({'id': bid, 'lineas': g})
        md += [f'**Bloque {bid}** · {len(g)} frases', '```', PAUSA.join(lines[i] for i in g), '```', '']
json.dump(bloques, open(os.path.join(HERE, 'voces', 'bloques.json'), 'w'), ensure_ascii=False, indent=1)
open(os.path.join(HERE, 'guion_bloques.md'), 'w').write('\n'.join(md))
print(len(bloques), 'bloques', sum(len(b['lineas']) for b in bloques), 'frases')
for b in bloques: print(b['id'], len(b['lineas']))
