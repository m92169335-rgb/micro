// Ordena la escritura de un archivo sin cambiar lo que hace: una variable por renglon, llaves en cada
// condicion y renglones cortos. uso: NODE_PATH=carpeta/node_modules node herramientas/ordena.cjs archivo.js ...
const fs = require('fs');
const { parse } = require('@babel/parser');
const traverse = require('@babel/traverse').default;
const prettier = require('prettier');

const ESTILO = { parser: 'babel', printWidth: 110, singleQuote: true, arrowParens: 'avoid' };

function separa(texto) {
  const arbol = parse(texto, { sourceType: 'module' });
  const cambios = [];
  const cambia = (desde, hasta, nuevo) => cambios.push({ desde, hasta, nuevo });

  const conLlaves = nodo => {
    if (!nodo || nodo.type === 'BlockStatement' || nodo.type === 'EmptyStatement') return;
    cambia(nodo.start, nodo.start, '{ ');
    cambia(nodo.end, nodo.end, ' }');
  };

  traverse(arbol, {
    VariableDeclaration({ node, parent }) {
      const enCiclo = /^For/.test(parent.type) && parent.body !== node;
      if (enCiclo || node.declarations.length < 2) return;
      const inicio = (parent.type === 'ExportNamedDeclaration' ? 'export ' : '') + node.kind + ' ';
      for (let i = 1; i < node.declarations.length; i++) {
        const desde = node.declarations[i - 1].end;
        const hasta = node.declarations[i].start;
        cambia(desde, hasta, texto.slice(desde, hasta).replace(',', ';\n') + inicio);
      }
    },
    IfStatement({ node }) {
      conLlaves(node.consequent);
      if (node.alternate?.type !== 'IfStatement') conLlaves(node.alternate);
    },
    Loop({ node }) {
      conLlaves(node.body);
    },
  });

  // De atras hacia adelante; en el mismo punto se respeta el orden en que se pidieron los cierres.
  cambios.forEach((c, i) => (c.orden = i));
  cambios.sort((a, b) => b.desde - a.desde || b.hasta - a.hasta || a.orden - b.orden);
  let nuevo = texto;
  for (const c of cambios) nuevo = nuevo.slice(0, c.desde) + c.nuevo + nuevo.slice(c.hasta);
  return nuevo;
}

(async () => {
  for (const archivo of process.argv.slice(2)) {
    const texto = fs.readFileSync(archivo, 'utf8');
    fs.writeFileSync(archivo, await prettier.format(separa(texto), ESTILO));
    console.log('ordenado', archivo);
  }
})();
