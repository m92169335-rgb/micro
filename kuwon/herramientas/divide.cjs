// Saca metodos de una clase a otro archivo, como funciones que reciben al objeto. Copia las importaciones que
// hacen falta y reparte las constantes: las que usa solo un archivo se van con el; las compartidas, a "comun".
// uso: NODE_PATH=... node divide.cjs plan.json   (plan: archivo, clase, comun, partes: { destino: { nota, yo, metodos } })
const fs = require('fs');
const path = require('path');
const { parse } = require('@babel/parser');
const traverse = require('@babel/traverse').default;
const prettier = require('prettier');
const ESTILO = { parser: 'babel', printWidth: 110, singleQuote: true, arrowParens: 'avoid' };

(async () => {
  const plan = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
  const carpeta = path.dirname(plan.archivo);
  let t = fs.readFileSync(plan.archivo, 'utf8');
  let arbol = parse(t, { sourceType: 'module' });

  // 1. que metodos se van, y que privados necesitan desde afuera
  const destino = new Map();
  for (const [archivo, p] of Object.entries(plan.partes)) for (const m of p.metodos) destino.set(m, { archivo, ...p });
  const clase = arbol.program.body.map(n => n.declaration || n).find(n => n.type === 'ClassDeclaration' && n.id.name === plan.clase);
  const nombre = m => (m.key.type === 'PrivateName' ? '#' + m.key.id.name : m.key.name);
  const metodos = new Map(clase.body.body.map(m => [nombre(m), m]));
  for (const m of destino.keys()) if (!metodos.has(m)) throw Error('no existe ' + m);
  const cambios = [];
  const abre = new Set();
  const raiz = p => p.findParent(q => q.isClassMethod() || q.isClassPrivateMethod() || q.isClassProperty() || q.isClassPrivateProperty());
  traverse(arbol, {
    PrivateName(p) {
      const n = '#' + p.node.id.name;
      const dentro = raiz(p);
      const enMetodo = dentro && nombre(dentro.node);
      if (destino.has(enMetodo) && !destino.has(n)) abre.add(n);
    },
  });
  const publico = n => {
    const limpio = n.slice(1);
    if (metodos.has(limpio) || new RegExp(`this\\.${limpio}\\b`).test(t)) return '_' + limpio;
    return limpio;
  };
  const nuevoNombre = new Map([...abre].map(n => [n, publico(n)]));
  const funcion = n => plan.nombres?.[n] || n.replace('#', '');

  // 2. reescribe: this -> yo dentro de lo que se va, #x() -> x(yo), #y abierto -> y
  const usa = new Map(); // metodo que se queda o archivo -> funciones que llama
  traverse(arbol, {
    ThisExpression(p) {
      const dentro = raiz(p);
      const d = dentro && destino.get(nombre(dentro.node));
      if (!d) return;
      const duena = p.findParent(q => q.isFunction() && !q.isArrowFunctionExpression());
      if (duena.node !== dentro.node) throw Error('this ajeno en ' + nombre(dentro.node));
      if (p.parentPath.isMemberExpression() && p.parent.property.type === 'PrivateName' && destino.has('#' + p.parent.property.id.name) && p.parentPath.parentPath.isCallExpression()) return;
      cambios.push([p.node.start, p.node.end, d.yo]);
    },
    PrivateName(p) {
      const n = '#' + p.node.id.name;
      if (p.key === 'key') {
        if (nuevoNombre.has(n)) cambios.push([p.node.start, p.node.end, nuevoNombre.get(n)]);
        return;
      }
      if (nuevoNombre.has(n)) {
        cambios.push([p.node.start, p.node.end, nuevoNombre.get(n)]);
        return;
      }
      if (!destino.has(n)) return;
      const miembro = p.parentPath;
      const llamada = miembro.parentPath;
      if (!llamada.isCallExpression() || llamada.node.callee !== miembro.node) throw Error('uso raro de ' + n);
      const dentro = raiz(p);
      const aqui = dentro && destino.get(nombre(dentro.node));
      const quien = miembro.node.object.type === 'ThisExpression' ? (aqui ? aqui.yo : 'this') : t.slice(miembro.node.object.start, miembro.node.object.end);
      const parentesis = t.indexOf('(', miembro.node.end);
      cambios.push([miembro.node.start, parentesis + 1, `${funcion(n)}(${quien}${llamada.node.arguments.length ? ', ' : ''}`]);
      const lugar = aqui ? aqui.archivo : '';
      (usa.get(lugar) ?? usa.set(lugar, new Set()).get(lugar)).add(n);
    },
  });
  // los metodos publicos que se van dejan una puerta en la clase
  const reescribe = (desde, hasta) => {
    let s = t.slice(desde, hasta);
    for (const [i, j, q] of cambios.filter(c => c[0] >= desde && c[1] <= hasta).sort((a, b) => b[0] - a[0])) s = s.slice(0, i - desde) + q + s.slice(j - desde);
    return s;
  };
  const inicioCon = n => (n.leadingComments?.length ? n.leadingComments[0].start : n.start);
  const comentarios = n => (n.leadingComments || []).map(c => t.slice(c.start, c.end)).join('\n') + '\n';
  const trozos = {};
  const quita = [];
  for (const [n, d] of destino) {
    const m = metodos.get(n);
    const args = m.params.length ? ', ' + reescribe(m.params[0].start, m.params.at(-1).end) : '';
    (trozos[d.archivo] ??= []).push(`${comentarios(m)}export ${m.async ? 'async ' : ''}function ${funcion(n)}(${d.yo}${args}) ${reescribe(m.body.start, m.body.end)}`);
    let puerta = '';
    if (!n.startsWith('#')) {
      const nombres = m.params.map(q => (q.type === 'AssignmentPattern' ? q.left.name : q.name));
      if (nombres.some(q => !q)) throw Error('parametros raros en ' + n);
      puerta = `${comentarios(m)}  ${n}(${nombres.join(', ')}) { return ${funcion(n)}(${['this', ...nombres].join(', ')}); }`;
      (usa.get('') ?? usa.set('', new Set()).get('')).add(n);
    }
    quita.push([inicioCon(m), m.end, puerta]);
  }
  let resto = t;
  const todos = [...cambios.filter(c => !quita.some(q => c[0] >= q[0] && c[1] <= q[1])), ...quita].sort((a, b) => b[0] - a[0]);
  for (const [i, j, q] of todos) resto = resto.slice(0, i) + q + resto.slice(j);

  // 3. reparte importaciones y constantes
  arbol = parse(resto, { sourceType: 'module' });
  const importa = [];
  const constantes = new Map();
  let cuerpo = '';
  let nota = '';
  for (const n of arbol.program.body) {
    if (n.type === 'ImportDeclaration') {
      if (!importa.length) nota = (n.leadingComments || []).map(c => resto.slice(c.start, c.end)).join('\n');
      for (const s of n.specifiers) importa.push({ local: s.local.name, de: n.source.value, texto: resto.slice(s.start, s.end), todo: s.type === 'ImportNamespaceSpecifier' });
    } else {
      const d = n.declaration || n;
      const ids = d.type === 'VariableDeclaration' ? d.declarations.map(x => x.id.name) : [d.id?.name];
      const com = (n.leadingComments || []).filter(c => !importa.length || c.start > 0).map(c => resto.slice(c.start, c.end)).join('\n');
      if (d.type === 'ClassDeclaration' && d.id.name === plan.clase) cuerpo += '\n' + com + '\n' + resto.slice(n.start, n.end) + '\n';
      else constantes.set(ids[0], { texto: com + '\n' + resto.slice(n.start, n.end), ids, exporta: n.type === 'ExportNamedDeclaration', usan: new Set() });
    }
  }
  const libres = codigo => {
    const g = new Set();
    traverse(parse(codigo, { sourceType: 'module' }), { Program(p) { for (const x of Object.keys(p.scope.globals)) g.add(x); } });
    return g;
  };
  const piezas = { '': cuerpo };
  for (const a of Object.keys(trozos)) piezas[a] = trozos[a].join('\n\n');
  const pide = {};
  const usos = (archivo, codigo) => {
    for (const x of libres(codigo)) {
      const c = [...constantes.values()].find(k => k.ids.includes(x));
      if (c && !c.usan.has(archivo)) { c.usan.add(archivo); usos(archivo, c.texto); }
    }
  };
  for (const [a, c] of Object.entries(piezas)) usos(a, c);
  for (const c of constantes.values()) if (c.exporta) c.usan.add('');
  const lugarDe = c => (c.usan.size === 1 ? [...c.usan][0] : plan.comun);
  const juntas = {};
  for (const c of constantes.values()) {
    const l = lugarDe(c);
    (juntas[l] ??= []).push((l === '' || c.exporta ? c.texto : c.texto.replace(/^(async function|const|let|function)/m, 'export $1')));
    if (l !== '' && c.exporta) throw Error('exportada compartida: ' + c.ids);
    if (l === plan.comun) c.enComun = true;
  }
  const archivos = { ...piezas };
  if (juntas[plan.comun]) archivos[plan.comun] = '';
  const salida = {};
  for (const a of Object.keys(archivos)) {
    const propio = a === '' ? (juntas[a] || []).join('\n') : (juntas[a] || []).map(x => (a === plan.comun ? x : x.replace(/^export /m, ''))).join('\n');
    const codigo = propio + '\n\n' + archivos[a];
    const g = libres(codigo);
    const de = new Map();
    const pon = (ruta, texto) => (de.get(ruta) ?? de.set(ruta, new Set()).get(ruta)).add(texto);
    for (const i of importa) if (g.has(i.local)) i.todo ? pon('*' + i.de, i.texto) : pon(i.de, i.texto);
    if (a !== plan.comun) for (const c of constantes.values()) if (c.enComun) for (const x of c.ids) if (g.has(x)) pon('./' + plan.comun, x);
    for (const m of usa.get(a) || []) if (destino.get(m).archivo !== a) pon('./' + destino.get(m).archivo, funcion(m));
    const lineas = [...de].map(([r, x]) => (r[0] === '*' ? `import ${[...x][0]} from '${r.slice(1)}';` : `import { ${[...x].join(', ')} } from '${r}';`));
    const encabeza = a === '' ? nota : '// ' + (a === plan.comun ? plan.notaComun : plan.partes[a].nota);
    salida[a || path.basename(plan.archivo)] = `${encabeza}\n${lineas.join('\n')}\n\n${codigo}`;
  }
  // ningun nombre interno debe tapar a una funcion mudada ni al objeto que recibe
  const mudadas = new Set([...destino.keys()].map(funcion));
  const duenos = new Set([...destino.values()].map(d => d.yo));
  for (const [a, c] of Object.entries(salida)) {
    traverse(parse(c, { sourceType: 'module' }), {
      CallExpression(p) {
        const n = p.node.callee.name;
        if (mudadas.has(n) && !p.scope.getBinding(n)?.scope.path.isProgram()) throw Error(`${a}: "${n}" esta tapado`);
      },
      Scope({ scope }) {
        for (const [n, b] of Object.entries(scope.bindings)) {
          if (a && duenos.has(n) && a !== path.basename(plan.archivo) && b.path.key !== 0) throw Error(`${a}: "${n}" repetido`);
        }
      },
    });
  }
  for (const [a, c] of Object.entries(salida)) {
    const listo = await prettier.format(c, ESTILO);
    fs.writeFileSync(path.join(carpeta, a), listo);
    console.log(a, listo.split('\n').length, 'lineas');
  }
  if (abre.size) console.log('dejaron de ser privados:', [...nuevoNombre].map(x => x.join('>')).join(' '));
})().catch(e => { console.log('FALLA', e.message); process.exit(1); });
