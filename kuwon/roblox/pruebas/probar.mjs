// Juega "Escapa de la fabrica" en un Roblox de mentira. uso: RBX=carpeta(con node_modules y gt.d.luau) node probar.mjs juega|dos|quieto
import { readFileSync } from 'fs';
import { createRequire } from 'module';
import { pathToFileURL, fileURLToPath } from 'url';
const RBX = process.env.RBX, modo = process.argv[2] || 'juega', AQUI = fileURLToPath(new URL('.', import.meta.url));
const { LuauState } = await import(pathToFileURL(RBX + '/node_modules/luau-web/src/index.js'));
const gt = readFileSync(RBX + '/gt.d.luau', 'utf8'), x = readFileSync(AQUI + '../KUWON_Escapa.rbxlx', 'utf8');
// clases y enums de verdad
const CL = {}, EN = {};
for (const m of gt.matchAll(/^declare extern type (\w+)(?: extends (\w+))? with\n([\s\S]*?)^end|^declare extern type (\w+) extends (\w+) with end/gm)) {
  const n = m[1] || m[4], b = m[3] || '', e = n.match(/^Enum(\w+)_INTERNAL$/);
  if (e) { EN[e[1]] = [...b.matchAll(/^\t(\w+): Enum/gm)].map(q => q[1]); continue; }
  const o = {};
  for (const q of b.matchAll(/^\t+(?:function (\w+).*|(\w+): (.+))$/gm)) o[q[1] || q[2]] = q[1] ? 'function' : q[3].trim();
  CL[n] = { p: m[2] || m[5], m: o };
}
const src = readdir();
function readdir() { const o = {}; for (const m of x.matchAll(/<Item class="(\w*Script)" referent="\w+"><Properties><string name="Name">(\w+)<\/string><ProtectedString name="Source"><!\[CDATA\[([\s\S]*?)\]\]>/g)) o[m[2]] = m[3]; return o; }
const usa = new Set(), todo = Object.values(src).join('\n') + readFileSync(AQUI + 'falso.luau') + readFileSync(AQUI + 'bot.luau');
const mete = c => { while (c && CL[c] && !usa.has(c)) { usa.add(c); c = CL[c].p; } };
for (const m of x.matchAll(/<Item class="(\w+)"/g)) mete(m[1]);
for (const m of todo.matchAll(/"([A-Z]\w+)"/g)) if (CL[m[1]]) mete(m[1]);
const J = JSON.stringify, clases = '{' + [...usa].map(c => `[${J(c)}]={p=${CL[c].p ? J(CL[c].p) : 'nil'},m={${Object.entries(CL[c].m).map(([k, v]) => `[${J(k)}]=${J(v)}`)}}}`) + '}';
const enums = '{' + Object.entries(EN).filter(([k]) => todo.includes('Enum.' + k)).map(([k, v]) => `[${J(k)}]={${v.map(q => `[${J(q)}]=true`)}}`) + '}';
// el archivo de verdad, pieza por pieza
const malos = new Set(), arbol = [];
const re = /<Item class="(\w+)"[^>]*><Properties>([\s\S]*?)<\/Properties>|<\/Item>/g; let pila = [0], id = 0;
const tiene = (c, k) => { while (c) { if (CL[c]?.m[k]) return CL[c].m[k]; c = CL[c]?.p; } };
for (const m of x.matchAll(re)) {
  if (!m[1]) { pila.pop(); continue; }
  const [, c, b] = m, P = {}; id++;
  if (!CL[c]) malos.add('clase ' + c);
  for (const q of b.replace(/<ProtectedString[\s\S]*<\/ProtectedString>/, '').matchAll(/<(\w+) name="(\w+)">([\s\S]*?)<\/\1>/g)) {
    const [, t, k0, v] = q, k = { size: 'Size', shape: 'Shape', Color3uint8: 'Color' }[k0] || k0;
    if (!tiene(c, k) && k !== 'Technology') // Technology existe, pero solo en el archivo
      malos.add(c + '.' + k);
    const n = [...v.matchAll(/>(-?[\d.e+-]+)</g)].map(q => +q[1]);
    if (t === 'CoordinateFrame') P[k] = `cf({${n}})`; else if (t === 'Vector3') P[k] = `v3(${n})`; else if (t === 'bool') P[k] = v; else if (t === 'float' || t === 'int') P[k] = v; else if (t === 'string' && (k === 'Name')) P[k] = J(v);
    else if (k === 'Color') { const h = +v; P[k] = `Color3.fromRGB(${h >> 16 & 255},${h >> 8 & 255},${h & 255})`; } else if (k === 'Material') { const NM = { 272: 'SmoothPlastic', 288: 'Neon', 816: 'Concrete', 804: 'CrackedLava', 1040: 'CorrodedMetal', 1056: 'DiamondPlate', 1088: 'Metal', 1280: 'Grass', 1568: 'Glass' }; if (!EN.Material.includes(NM[v])) malos.add('material ' + v); P[k] = `Enum.Material.${NM[v]}`; }
  }
  arbol.push([id, pila.at(-1), c, P]); pila.push(id);
}
console.log('archivo:', arbol.length, 'objetos', malos.size ? 'NO EXISTEN: ' + [...malos] : 'todo existe en Roblox');
const trozos = []; for (let i = 0; i < arbol.length; i += 400) trozos.push(`do local function a(i,p,c,P) local o = if c=="Workspace" then workspace_ elseif p==0 then METODOS.GetService(game,c) else objeto(c) T_[i]=o for k,v in P do dato[o].p[k]=v end if p~=0 then pon(o,T_[p]) end end\n` + arbol.slice(i, i + 400).map(([i, p, c, P]) => `a(${i},${p},${J(c)},{${Object.entries(P).map(([k, v]) => k + '=' + v)}})`).join('\n') + '\nend');
const ENV = 'game,workspace,script,require,Instance,Vector3,CFrame,Color3,UDim2,UDim,Vector2,Enum,TweenInfo,RaycastParams,Random,NumberSequence,task,os,warn,typeof';
const codigo = `local MODO = ${J(modo)}\nlocal CLASES, ENUMS, TIENDA, workspace_, ACCION = ${clases}, ${enums}\n${readFileSync(AQUI + 'falso.luau', 'utf8').replace('local TIENDA = {}', 'TIENDA = {}')}
workspace_ = objeto("Workspace") servicios.Workspace = workspace_ local T_ = {}\n${trozos.join('\n')}
local FUENTE = { ${Object.entries(src).map(([n, s]) => `[${J(n)}] = function(${ENV})\n${s}\nend`).join(',\n')} }
local listos = {}
local function script_(o) return o end
local MODULO
local function corre_(o) return FUENTE[dato[o].p.Name](game, workspace_, o, function(m) return MODULO(dato[m].p.Name, m) end, Instance, Vector3, CFrame, Color3, UDim2, UDim, Vector2, Enum, TweenInfo, RaycastParams, Random, NumberSequence, task, os, warn, typeof) end
local function busca(n, o) for _, h in dato[o].hijos do if dato[h].p.Name == n and FUENTE[n] then return h end local r = busca(n, h) if r then return r end end return nil end
local function guion(n) for _, s in servicios do local r = busca(n, s) if r then return r end end end
MODULO = function(n, o) if listos[n] == nil then listos[n] = corre_(o or guion(n)) end return listos[n] end
local function arranca(n, cli) CLIENTE = cli task.spawn(function() corre_(guion(n)) end) CLIENTE = nil end
do ${readFileSync(AQUI + 'bot.luau', 'utf8')} end`;
const S = await LuauState.createAsync({ print: (...a) => console.log(...a) });
const f = S.loadstring(codigo, 'kuwon', true);
try { await f(); } catch (e) { console.log('TRUENA', String(e).slice(0, 900)); }
process.exit(0);
