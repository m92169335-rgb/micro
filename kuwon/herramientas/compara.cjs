// Dice si dos versiones de un archivo hacen exactamente lo mismo. Ignora renglones, comentarios, llaves de
// una sola orden, y como se llaman las variables internas; todo lo demas debe coincidir.
// uso: NODE_PATH=carpeta/node_modules node herramientas/compara.cjs carpeta_vieja carpeta_nueva archivo.js ...
const fs = require('fs');
const path = require('path');
const { parse } = require('@babel/parser');
const traverse = require('@babel/traverse').default;

const SOBRA = new Set(['start', 'end', 'loc', 'extra', 'range', 'shorthand', 'errors', 'tokens']);

/** Cada variable interna recibe un numero segun el orden en que nace, no segun su nombre. */
function numeraVariables(arbol) {
  const nacen = [];
  traverse(arbol, {
    Scope({ scope }) {
      for (const b of Object.values(scope.bindings)) nacen.push(b);
    },
  });
  nacen.sort((a, b) => a.identifier.start - b.identifier.start);
  const numero = new Map(nacen.map((b, i) => [b, 'v' + i]));
  const marca = new Map();
  traverse(arbol, {
    Identifier(p) {
      const enPropiedad =
        (p.parent.type === 'MemberExpression' || p.parent.type === 'OptionalMemberExpression') &&
        p.key === 'property' &&
        !p.parent.computed;
      const esClave = p.key === 'key' && !p.parent.computed;
      const esImportado = p.key === 'imported' || p.key === 'exported';
      const esPrivado = p.parent.type === 'PrivateName';
      if (enPropiedad || esClave || esImportado || esPrivado) return;
      const b = p.scope.getBinding(p.node.name);
      if (b) marca.set(p.node, numero.get(b));
      else marca.set(p.node, 'global:' + p.node.name);
    },
  });
  return marca;
}

function resume(archivo) {
  const arbol = parse(fs.readFileSync(archivo, 'utf8'), { sourceType: 'module', attachComment: false });
  const marca = numeraVariables(arbol);
  const lista = ordenes => ordenes.flatMap(o => {
    const dentro = o.type === 'ExportNamedDeclaration' ? o.declaration : o;
    if (dentro?.type !== 'VariableDeclaration') return [visita(o)];
    return dentro.declarations.map(d => [o.type, dentro.kind, visita(d)]);
  });
  const visita = n => {
    if (Array.isArray(n)) return n.map(visita);
    if (!n || typeof n !== 'object') return typeof n === 'bigint' ? String(n) : n;
    if (n instanceof RegExp) return String(n);
    if (n.type === 'Identifier') return ['Id', marca.get(n) ?? n.name];
    const sale = { t: n.type };
    for (const k of Object.keys(n)) {
      if (SOBRA.has(k) || k === 'type' || /[cC]omments$/.test(k)) continue;
      const v = n[k];
      const esCuerpo = /^(If|For|While|DoWhile)/.test(n.type) && ['consequent', 'alternate', 'body'].includes(k);
      if (esCuerpo && v) sale[k] = lista(v.type === 'BlockStatement' ? v.body : [v]);
      else if (k === 'body' && Array.isArray(v) && n.type !== 'ClassBody') sale[k] = lista(v);
      else sale[k] = visita(v);
    }
    return sale;
  };
  return JSON.stringify(visita(arbol.program));
}

if (require.main === module) {
  const [vieja, nueva, ...archivos] = process.argv.slice(2);
  let mal = 0;
  for (const a of archivos) {
    const x = resume(path.join(vieja, a));
    const y = resume(path.join(nueva, a));
    let i = 0;
    while (i < x.length && x[i] === y[i]) i++;
    const igual = x === y;
    if (!igual) mal++;
    console.log(igual ? 'IGUAL   ' : 'DISTINTO', a, igual ? x.length : `\n  antes: ${x.slice(i - 150, i + 120)}\n  ahora: ${y.slice(i - 150, i + 120)}`);
  }
  process.exit(mal ? 1 : 0);
}
