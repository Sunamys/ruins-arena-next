// node godot/arena/port/port.cjs : turns the game's own rules (src/sim.ts), bots (src/bots.ts) and camera (src/camera.ts) into GDScript, so that nothing is retyped and a changed rule only needs this run again.
// It covers the part of the language those files use, and stops at anything it does not know. `parity.cjs` checks the result against the real rules, step for step.
const { parseAst } = require('rolldown/parseAst'), fs = require('node:fs'), path = require('node:path'), root = path.join(__dirname, '..', '..', '..'), out = path.join(__dirname, '..', 'game', 'rules');
// Names that GDScript or this converter needs for itself.
const TAKEN = new Set('and or not if elif else for while match when break continue pass return class class_name extends is in as self super signal func static const enum var breakpoint preload await yield assert void PI TAU INF NAN true false null abs absf max maxf min minf floorf ceilf roundf sin cos tan asin acos atan atan2 sqrt pow exp log signf fmod fposmod is_same float int bool str range len load print sign floor ceil round lerp clamp clampf wrap ease step get set new Array Dictionary String Callable Object Match Color Vector2 Vector3 Basis Transform3D Plane hash randf seed R_ char ord type_string'.split(' '));
let source, optional, imports, tops, name;
const fail = (n, why) => { throw new Error(`${name}: ${why} at ${source.slice(0, n.start).split('\n').length}: ${source.slice(n.start, n.start + 120)}`); };
const bare = n => { while (n && ['TSNonNullExpression', 'TSAsExpression', 'TSSatisfiesExpression', 'ParenthesizedExpression', 'ChainExpression'].includes(n.type)) n = n.expression; return n; };
const num = v => Number.isInteger(v) && Math.abs(v) < 1e15 ? v + '.0' : String(v);

// ---- who captures what: a variable a function changes, or that changes after a function has taken it, lives in a box, since GDScript hands functions copies.
class Scope { constructor(up, fn) { this.up = up; this.fn = fn; this.vars = new Map(); } find(n) { for (let s = this; s; s = s.up) if (s.vars.has(n)) return s.vars.get(n); } }
const names = p => !p ? [] : p.type === 'Identifier' ? [p.name] : p.type === 'AssignmentPattern' ? names(p.left) : p.type === 'ObjectPattern' ? p.properties.flatMap(q => names(q.type === 'RestElement' ? q.argument : q.value)) : p.type === 'ArrayPattern' ? p.elements.flatMap(names) : p.type === 'RestElement' ? names(p.argument) : fail(p, 'pattern');
const infos = new Map(); // identifier node -> variable
function analyse(ast) {
  const isFn = n => ['ArrowFunctionExpression', 'FunctionExpression', 'FunctionDeclaration'].includes(n.type); let count = new Map();
  const add = (s, n, kind, init) => { const k = (count.get(n) ?? 0); count.set(n, k + 1); s.vars.set(n, { name: n, out: (TAKEN.has(n) || tops.has(n) || /^_/.test(n) ? n + '_' : n) + (k ? '_' + k : ''), fn: s.fn, kind, writes: 0, captured: false, init, type: null }); };
  const declare = (stmts, s) => { for (const q of stmts) { const d = q.type === 'ExportNamedDeclaration' ? q.declaration : q; if (d?.type === 'VariableDeclaration') for (const e of d.declarations) for (const n of names(e.id)) add(s, n, d.kind, e); } };
  const see = (id, s, write) => { const v = s.find(id.name); if (!v) return; infos.set(id, v); if (write) v.writes++; if (s.fn !== v.fn) v.captured = true; if (v.pending && s.fn !== v.fn) v.early = true; };
  const pat = (p, s, write) => { if (!p) return; if (p.type === 'Identifier') { see(p, s, write); return; } if (p.type === 'MemberExpression') { walk(p, s); return; } if (p.type === 'AssignmentPattern') { walk(p.right, s); pat(p.left, s, write); return; } if (p.type === 'ObjectPattern') return p.properties.forEach(q => pat(q.type === 'RestElement' ? q.argument : q.value, s, write)); if (p.type === 'ArrayPattern') return p.elements.forEach(q => pat(q, s, write)); if (p.type === 'RestElement') return pat(p.argument, s, write); walk(p, s); };
  function walk(n, s) {
    if (!n || typeof n !== 'object') return; if (Array.isArray(n)) { n.forEach(q => walk(q, s)); return; } if (!n.type || /^TS(?!NonNull|As|Satis)/.test(n.type)) return;
    if (isFn(n)) { if (n.params.some(p => names(p).length)) ; const f = new Scope(s, n), was = count; if (!s.fn) count = new Map(); for (const p of n.params) for (const q of names(p)) add(f, q, 'param', p); n.params.forEach(p => pat(p, f, false)); if (n.body.type === 'BlockStatement') { declare(n.body.body, f); n.body.body.forEach(q => walk(q, f)); } else walk(n.body, f); if (!s.fn) count = was; return; }
    switch (n.type) {
      case 'BlockStatement': { const b = new Scope(s, s.fn); declare(n.body, b); n.body.forEach(q => walk(q, b)); return; }
      case 'ForStatement': { const b = new Scope(s, s.fn); if (n.init) declare([n.init], b); walk(n.init, b); walk(n.test, b); walk(n.update, b); walk(n.body, b); return; }
      case 'ForOfStatement': { const b = new Scope(s, s.fn); if (n.left.type === 'VariableDeclaration') declare([n.left], b); walk(n.right, s); n.left.type === 'VariableDeclaration' ? n.left.declarations.forEach(d => pat(d.id, b, false)) : pat(n.left, b, true); walk(n.body, b); return; }
      case 'VariableDeclarator': for (const q of names(n.id)) { const v = s.find(q); if (v) v.pending = true; } walk(n.init, s); for (const q of names(n.id)) { const v = s.find(q); if (v) v.pending = false; } pat(n.id, s, false); return;
      case 'AssignmentExpression': pat(n.left, s, true); walk(n.right, s); return; case 'UpdateExpression': pat(n.argument, s, true); return;
      case 'Identifier': see(n, s, false); return; case 'MemberExpression': walk(n.object, s); if (n.computed) walk(n.property, s); return; case 'Property': if (n.computed) walk(n.key, s); walk(n.value, s); return;
      case 'PropertyDefinition': case 'MethodDefinition': walk(n.value, s); return; case 'ImportDeclaration': return; case 'LabeledStatement': walk(n.body, s); return; case 'BreakStatement': case 'ContinueStatement': return; }
    for (const k in n) if (k !== 'type' && typeof n[k] === 'object') walk(n[k], s);
  }
  walk(ast.body, new Scope(null, null));
}
const boxed = v => v && v.captured && (v.writes > 0 || v.early);

// ---- writing
let temp = 0, labels = [];
class Out { constructor(d = 0) { this.lines = []; this.d = d; } put(s) { this.lines.push('\t'.repeat(this.d) + s); } sub() { return new Out(this.d + 1); } take(o) { this.lines.push(...o.lines); } block(o) { if (!o.lines.length) o.put('pass'); this.take(o); } get empty() { return !this.lines.length; } }
const T = () => '_t' + ++temp;
/** What kind of value this gives, as far as it can be seen: 'f' a number, 'b' true or false, 's' text. */
function kind(n) { n = bare(n); if (!n) return null; switch (n.type) {
  case 'Literal': return typeof n.value === 'number' ? 'f' : typeof n.value === 'boolean' ? 'b' : typeof n.value === 'string' ? 's' : null; case 'TemplateLiteral': return 's';
  case 'UnaryExpression': return n.operator === '!' ? 'b' : 'f'; case 'UpdateExpression': return 'f';
  case 'BinaryExpression': return /^[=!<>]=*$/.test(n.operator) && !/<<|>>/.test(n.operator) ? 'b' : n.operator !== '+' ? 'f' : kind(n.left) === 'f' || kind(n.right) === 'f' ? 'f' : null;
  case 'LogicalExpression': { const a = kind(n.left), b = kind(n.right); return a === b ? a : null; } case 'ConditionalExpression': { const a = kind(n.consequent), b = kind(n.alternate); return a === b ? a : null; }
  case 'Identifier': if (n.name === 'Infinity') return 'f'; { const v = infos.get(n); return v ? v.type : tops.get(n.name)?.type ?? null; }
  case 'CallExpression': { const c = bare(n.callee); if (c.type === 'MemberExpression' && c.object.name === 'Math') return 'f'; if (c.type === 'Identifier') return infos.get(c) ? null : (tops.get(c.name) ?? imports.get(c.name))?.ret ?? null; return null; }
  case 'MemberExpression': return n.property.name === 'length' ? 'f' : null; } return null; }
const typeOf = a => { a = a?.typeAnnotation ?? a; return !a ? null : a.type === 'TSNumberKeyword' ? 'f' : a.type === 'TSBooleanKeyword' ? 'b' : null; };
const pure = n => { n = bare(n); return ['Literal', 'Identifier', 'ThisExpression'].includes(n.type) || n.type === 'MemberExpression' && !n.optional && pure(n.object) && (!n.computed || pure(n.property)); };
/** Several values in order. When a later one needs lines of its own, the ones before are kept aside first. */
function row(ns, o) { const res = []; for (const n of ns) { const p = new Out(o.d), v = ex(n, p); if (!p.empty) { for (let i = 0; i < res.length; i++) if (!/^(-?[\d.]+|"[^"]*"|_t\d+|_f\d+|null|true|false)$/.test(res[i])) { const t = T(); o.put(`var ${t} = ${res[i]}`); res[i] = t; } o.take(p); } res.push(v); } return res; }
const ident = n => { const v = infos.get(n); if (v) return boxed(v) ? v.out + '[0]' : v.out; if (n.name === 'undefined') return 'null'; if (n.name === 'Infinity') return 'INF'; if (imports.has(n.name)) return imports.get(n.name).from + '.' + safe(n.name); if (tops.has(n.name)) return safe(n.name); fail(n, 'unknown name ' + n.name); };
const safe = n => TAKEN.has(n) ? n + '_' : n;
const isTopFn = n => n.type === 'Identifier' && !infos.get(n) && (tops.get(n.name) ?? imports.get(n.name))?.fn;
const cond = (n, o) => { const m = bare(n); if (m.type === 'LogicalExpression' && m.operator !== '??') { const a = cond(m.left, o), p = new Out(o.d + 1), b = cond(m.right, p); if (p.empty) return `(${a} ${m.operator === '&&' ? 'and' : 'or'} ${b})`; const t = T(); o.put(`var ${t}: bool = true if ${a} else false`); o.put(`if ${m.operator === '&&' ? '' : 'not '}${t}:`); p.put(`${t} = true if ${b} else false`); o.block(p); return t; } if (m.type === 'UnaryExpression' && m.operator === '!') return `(not ${cond(m.argument, o)})`; return ex(m, o); };
const OPT = p => optional.has(p);
function member(n, o) { // reading
  const obj = bare(n.object); if (obj.name === 'Math' && !infos.get(obj)) { if (n.property.name === 'PI') return 'PI'; fail(n, 'Math'); }
  const chained = c => { c = bare(c); return (c.type === 'MemberExpression' || c.type === 'CallExpression') && (c.optional || chained(c.object ?? c.callee)); };
  if (n.optional || chained(obj)) { const a = ex(n.object, o); let v = a; if (!/^\w+$/.test(a)) { v = T(); o.put(`var ${v} = ${a}`); } if (n.computed) { const [i] = row([n.property], o); return `(null if ${v} == null else _at(${v}, ${i}))`; } return `(null if ${v} == null else ${n.property.name === 'length' ? `float(${v}.size())` : `${v}.get("${n.property.name}")`})`; }
  if (!n.computed) { const a = ex(n.object, o); return n.property.name === 'length' ? `float(${a}.size())` : obj.type === 'ThisExpression' ? 'self.' + safe(n.property.name) : OPT(n.property.name) ? `${a}.get("${n.property.name}")` : `${a}.${n.property.name}`; }
  const [a, i] = row([n.object, n.property], o); const k = kind(n.property); if (n.sure || /^(Sim\.)?[A-Z]+$/.test(a) && k !== 'f' || /(\.cd|\.kit|^u|^i|^o|^raw|\.prev)$/.test(a)) return `${a}[${k === 'f' ? `int(${i})` : i}]`; return `_at(${a}, ${i})`;
}
function lambda(n, o) { const f = '_f' + ++temp, b = o.sub(); const ps = params(n, b); body(n, b); o.put(`var ${f} = func(${ps}):`); o.block(b); return f; }
function params(n, b) { let opt = false; return n.params.map(p => { let d = ''; let q = p; if (p.type === 'AssignmentPattern') { q = p.left; const w = new Out(); d = ex(p.right, w); opt = true; if (!w.empty || /_t\d/.test(d)) { const v = infos.get(q); if (boxed(v)) fail(p, 'default'); const l = b.sub(), e = ex(p.right, l); b.put(`if ${v.out} == null:`); l.put(`${v.out} = ${e}`); b.block(l); return v.out + ' = null'; } } else if (opt || p.optional) { d = 'null'; opt = true; }
  if (q.type !== 'Identifier') { const t = T(); unpack(q, t, b); return t; } const v = infos.get(q) ?? fail(q, 'param'), ty = p.optional ? null : typeOf(q.typeAnnotation) ?? (d && kind(p.right)); if (boxed(v)) { b.put(`var ${v.out} = [${v.out}_]`); return v.out + '_' + (d ? ' = ' + d : ''); } v.type = ty; return v.out + (ty === 'f' ? ': float' : '') + (d ? ' = ' + d : ''); }).join(', '); }
function body(n, b) { const was = labels; labels = []; if (n.body.type === 'BlockStatement') n.body.body.forEach(s => st(s, b)); else b.put('return ' + ex(n.body, b)); labels = was; }
const declareVar = (p, val, o, k) => { const v = infos.get(p) ?? fail(p, 'var'); if (boxed(v)) { o.put(v.early ? `${v.out}[0] = ${val}` : `var ${v.out} = [${val}]`); return; } if (k === 'f' && p.typeAnnotation?.typeAnnotation?.type !== 'TSUnionType') v.type = 'f'; else if (k === 'b' && !v.writes) v.type = 'b'; o.put(`var ${v.out}${v.type === 'f' ? ': float' : ''} = ${val}`); };
function unpack(p, val, o, set) { const put = (q, v) => { let d = null; if (q.type === 'AssignmentPattern') { d = q.right; q = q.left; } if (d) { const t = T(); o.put(`var ${t} = ${v}`); const [e] = row([d], o); v = `(${e} if ${t} == null else ${t})`; } if (q.type === 'Identifier') set ? o.put(`${ident(q)} = ${v}`) : declareVar(q, v, o); else if (q.type === 'MemberExpression') store(q, v, o); else { const t = T(); o.put(`var ${t} = ${v}`); unpack(q, t, o, set); } };
  if (p.type === 'ObjectPattern') for (const q of p.properties) { if (q.type === 'RestElement') fail(q, 'rest'); put(q.value, `${val}.get("${q.key.name}")`); } else p.elements.forEach((q, i) => q && put(q, `${val}[${i}]`)); }
/** Writes into a place, and gives back an expression that reads it. */
function place(n, o) { n = bare(n); if (n.type === 'Identifier') return ident(n); if (n.type !== 'MemberExpression') fail(n, 'place'); if (!n.computed) { const a = bare(n.object).type === 'ThisExpression' ? 'self' : ex(n.object, o); if (/\(/.test(a)) { const t = T(); o.put(`var ${t} = ${a}`); return `${t}.${n.property.name}`; } return `${a}.${a === 'self' ? safe(n.property.name) : n.property.name}`; } const [a, i] = row([n.object, n.property], o); const keep = x => { if (/^[\w.]+$/.test(x)) return x; const t = T(); o.put(`var ${t} = ${x}`); return t; }; return { a: keep(a), i: keep(i) }; }
const read = (p, prop) => typeof p === 'string' ? (prop && OPT(prop) && p.includes('.') && !p.startsWith('self.') ? p.replace(/\.(\w+)$/, '.get("$1")') : p) : `_at(${p.a}, ${p.i})`, write = (p, v, o) => o.put(typeof p === 'string' ? `${p} = ${v}` : `_put(${p.a}, ${p.i}, ${v})`);
const store = (n, v, o) => write(place(n, o), v, o);
const calc = (op, a, b, ka, kb) => op === '%' ? `fmod(${a}, ${b})` : op === '**' ? `pow(${a}, ${b})` : /^([&|^]|<<|>>)$/.test(op) ? `float(int(${a}) ${op} int(${b}))` : `(${a} ${op} ${b})`;
function assign(n, o, want) { const l = bare(n.left);
  if (n.operator === '=') { if (/Pattern/.test(l.type)) { const v = ex(n.right, o), t = T(); o.put(`var ${t} = ${v}`); unpack(l, t, o, true); return t; } let v = ex(n.right, o); if (want && !/^(-?[\d.]+|\w+|"\w*")$/.test(v)) { const t = T(); o.put(`var ${t} = ${v}`); v = t; } store(l, v, o); return v; }
  const p = place(l, o), prop = l.property?.name, op = n.operator.slice(0, -1);
  if (op === '??' || op === '||' || op === '&&') { const w = o.sub(), v = ex(n.right, w); o.put(`if ${op === '??' ? `${read(p, prop)} == null` : op === '||' ? `not ${read(p, prop)}` : read(p, prop)}:`); write(p, v, w); o.block(w); return read(p, prop); }
  const v = ex(n.right, o); write(p, calc(op, read(p, prop), v), o); return read(p, prop); }
const MATH = { max: 'maxf', min: 'minf', cos: 'cos', sin: 'sin', tan: 'tan', atan: 'atan', atan2: 'atan2', asin: 'asin', acos: 'acos', sqrt: 'sqrt', abs: 'absf', floor: 'floorf', ceil: 'ceilf', exp: 'exp', sign: 'signf', pow: 'pow', log: 'log' };
function call(n, o) { const c = bare(n.callee), args = n.arguments; const spread = args.some(a => a.type === 'SpreadElement');
  if (c.type === 'MemberExpression' && !c.computed) { const m = c.property.name, on = bare(c.object);
    if (on.name === 'Math' && !infos.get(on)) { if (spread) { if (args.length === 1) return `_${m}(${ex(args[0].argument, o)})`; const list = ex({ type: 'ArrayExpression', elements: args }, o); return `_${m}(${list})`; } const a = row(args, o); if (m === 'round') return `floorf(${a[0]} + 0.5)`; if (m === 'hypot') return a.length === 2 ? `_hyp(${a})` : `_hyp3(${a})`; const f = MATH[m] ?? fail(n, 'Math.' + m); if (m === 'max' || m === 'min') return a.reduceRight((r, x) => r ? `${f}(${x}, ${r})` : x, ''); return `${f}(${a.join(', ')})`; }
    if (on.name === 'Object') { if (m === 'assign') { const [a, b] = row(args, o); o.put(`${a}.merge(${b}, true)`); return a; } if (m === 'keys') return `${ex(args[0], o)}.keys()`; fail(n, 'Object.' + m); }
    if (on.name === 'Array' && m === 'from') { const len = args[0].properties[0].value, [l, f] = row([len, args[1]], o); return `_from(${l}, ${f})`; }
    if (on.type === 'ThisExpression') return `self.${safe(m)}${METHODS.has(m) ? '' : '.call'}(${row(args, o).join(', ')})`;
    if (['push', 'filter', 'map', 'some', 'every', 'find', 'findIndex', 'forEach', 'reduce', 'includes', 'indexOf', 'sort', 'reverse', 'fill', 'splice', 'slice', 'pop', 'shift', 'entries', 'join', 'concat', 'get', 'set', 'at', 'unshift', 'subarray'].includes(m)) {
      if (m === 'push') { if (spread) { const [a] = row([c.object], o); for (const q of args) { if (q.type === 'SpreadElement') o.put(`${a}.append_array(${ex(q.argument, o)})`); else o.put(`${a}.append(${ex(q, o)})`); } return 'null'; } const [a, ...v] = row([c.object, ...args], o); v.forEach(x => o.put(`${a}.append(${x})`)); return `float(${a}.size())`; }
      const fn = args[0] && bare(args[0]);
      // Short ones are written out as loops, which is several times faster than calling a function for each.
      if (['filter', 'map', 'some', 'every', 'find', 'findIndex', 'forEach'].includes(m) && fn?.type === 'ArrowFunctionExpression' && fn.body.type !== 'BlockStatement') { let a = ex(c.object, o); if (n.callee.optional || c.optional) fail(n, 'optional loop'); const r = T(), x = T(), w = o.sub(); const init = { filter: '[]', map: '[]', some: 'false', every: 'true', find: 'null', findIndex: '-1.0', forEach: 'null' }[m]; const k = fn.params[1] || m === 'findIndex' ? T() : null; o.put(`var ${r} = ${init}`); if (k) o.put(`var ${k} = -1.0`); o.put(`for ${x} in ${a}:`); if (k) w.put(`${k} += 1.0`);
        const p = fn.params[0]; let item = x; if (p?.type === 'Identifier') { const v = infos.get(p); if (boxed(v)) w.put(`var ${v.out} = [${x}]`); else { v.out = x; v.type = typeOf(p.typeAnnotation); } } else if (p) unpack(p, x, w); if (fn.params[1]) { const v = infos.get(fn.params[1]); if (boxed(v)) w.put(`var ${v.out} = [${k}]`); else { v.out = k; v.type = 'f'; } }
        if (m === 'forEach') { const e = ex(fn.body, w); if (/\(/.test(e) && !/^float/.test(e)) w.put(e); } else if (m === 'map') w.put(`${r}.append(${ex(fn.body, w)})`); else { const t = cond(fn.body, w); w.put(`if ${m === 'every' ? 'not ' : ''}${t}:`); const z = w.sub(); if (m === 'filter') z.put(`${r}.append(${item})`); else { z.put(`${r} = ${{ some: 'true', every: 'false', find: item, findIndex: k }[m]}`); z.put('break'); } w.block(z); } o.block(w); return r; }
      if (m === 'splice') { const [a, i, k, ...r] = row([c.object, args[0], args[1] ?? { type: 'Literal', value: 1e9 }, ...args.slice(2).map(q => q.type === 'SpreadElement' ? q.argument : { type: 'ArrayExpression', elements: [q] })], o); return `_splice(${a}, ${i}, ${k}, ${r.length ? r.join(' + ') : '[]'})`; }
      const [a, ...v] = row([c.object, ...args], o); const list = [a, ...v].join(', '); return m === 'pop' ? `${a}.pop_back()` : m === 'shift' ? `${a}.pop_front()` : `_${m}(${list})`; }
    if (c.optional || n.optional) { const a = ex(c.object, o); let t = a; if (!/^\w+$/.test(a)) { t = T(); o.put(`var ${t} = ${a}`); } const r = T(), w = o.sub(); o.put(`var ${r} = null`); o.put(`if ${t} != null:`); w.put(`${r} = ${t}.${m}(${row(args, w).join(', ')})`); o.block(w); return r; }
    const [a, ...v] = row([c.object, ...args], o); return `${a}.${m}(${v.join(', ')})`; }
  if (c.type === 'Identifier' && !infos.get(c)) { if (c.name === 'Array') return `_array(${row(args, o)})`; if (c.name === 'String') return `str(${row(args, o)})`; const a = row(args, o); return isTopFn(c) ? `${ident(c)}(${a.join(', ')})` : `${ident(c)}.call(${a.join(', ')})`; }
  const [f, ...a] = row([n.callee, ...args], o); return `${f}.call(${a.join(', ')})`; }
function ex(n, o) { if (n.type === 'TSNonNullExpression') { const b = bare(n); if (b.type === 'MemberExpression') b.sure = true; return ex(b, o); } n = bare(n); switch (n.type) {
  case 'Literal': return n.value === null ? 'null' : typeof n.value === 'number' ? num(n.value) : typeof n.value === 'string' ? JSON.stringify(n.value) : String(n.value);
  case 'TemplateLiteral': { const v = row(n.expressions, o); return '(' + n.quasis.map((q, i) => JSON.stringify(q.value.cooked) + (i < v.length ? ` + _s(${v[i]})` : '')).join(' + ') + ')'; }
  case 'Identifier': return ident(n); case 'ThisExpression': return 'self'; case 'MemberExpression': return member(n, o); case 'CallExpression': return call(n, o); case 'AssignmentExpression': return assign(n, o, true);
  case 'UpdateExpression': { const p = place(n.argument, o), t = T(), op = n.operator[0]; if (n.prefix) { write(p, `(${read(p)} ${op} 1.0)`, o); return read(p); } o.put(`var ${t} = ${read(p)}`); write(p, `(${t} ${op} 1.0)`, o); return t; }
  case 'UnaryExpression': { if (n.operator === '!') return `(not ${cond(n.argument, o)})`; const [a] = row([n.argument], o); if (n.operator === '-') return `(-${a})`; if (n.operator === '+') return `float(${a})`; if (n.operator === '~') return `float(~int(${a}))`; fail(n, n.operator); }
  case 'BinaryExpression': { const [a, b] = row([n.left, n.right], o); const op = n.operator; if (op === '===' || op === '!==') { const l = bare(n.left), r = bare(n.right), plain = x => x.type === 'Literal' || kind(x) || x.name === 'undefined' || x.type === 'UnaryExpression' || x.type === 'BinaryExpression' || x.type === 'MemberExpression' && /^(id|team|cls|kind|by|slot|phase|way|jab|owner|tgt|drN|t|x|y|z)$/.test(x.property.name); if (plain(l) || plain(r)) return `(${a} ${op === '===' ? '==' : '!='} ${b})`; return `(${op === '===' ? '' : 'not '}_same(${a}, ${b}))`; } if (kind(n.left) === 'b' && /[-+*\/]/.test(op)) fail(n, 'bool sum'); return calc(op, a, b); }
  case 'LogicalExpression': { if (n.operator !== '??' && kind(n) === 'b') return cond(n, o); const a = ex(n.left, o), p = new Out(o.d + 1), b = ex(n.right, p); let l = a; if (!pure(n.left) && !/^\w+$/.test(a) || !p.empty) { l = T(); o.put(`var ${l} = ${a}`); } const t = n.operator === '??' ? `${l} != null` : l; if (p.empty) return n.operator === '&&' ? `(${b} if ${l} else ${l})` : `(${l} if ${t} else ${b})`; o.put(`if ${n.operator === '&&' ? l : n.operator === '||' ? 'not ' + l : l + ' == null'}:`); p.put(`${l} = ${b}`); o.block(p); return l; }
  case 'ConditionalExpression': { const c = cond(n.test, o), p = new Out(o.d + 1), q = new Out(o.d + 1), a = ex(n.consequent, p), b = ex(n.alternate, q); if (p.empty && q.empty) return `(${a} if ${c} else ${b})`; const t = T(); o.put(`var ${t}`); o.put(`if ${c}:`); p.put(`${t} = ${a}`); o.block(p); o.put('else:'); q.put(`${t} = ${b}`); o.block(q); return t; }
  case 'ObjectExpression': { const parts = []; let cur = []; const ps = n.properties, vals = row(ps.map(p => p.type === 'SpreadElement' ? p.argument : p.value), o); ps.forEach((p, i) => { if (p.type === 'SpreadElement') { if (cur.length) parts.push(`{${cur.join(', ')}}`); cur = []; parts.push(vals[i]); } else cur.push(`${p.computed ? row([p.key], o)[0] : JSON.stringify(p.key.name ?? String(p.key.value))}: ${vals[i]}`); }); if (cur.length || !parts.length) parts.push(`{${cur.join(', ')}}`); return parts.length === 1 && ps[0]?.type !== 'SpreadElement' ? parts[0] : `_mix([${parts.join(', ')}])`; }
  case 'ArrayExpression': { if (!n.elements.some(e => e.type === 'SpreadElement')) return `[${row(n.elements, o).join(', ')}]`; const v = row(n.elements.map(e => e.type === 'SpreadElement' ? e.argument : e), o); return `_join([${v.map((x, i) => n.elements[i].type === 'SpreadElement' ? x : `[${x}]`).join(', ')}])`; }
  case 'ArrowFunctionExpression': return lambda(n, o);
  case 'NewExpression': { const k = n.callee.name; if (/Array$/.test(k)) return `_array(${row(n.arguments, o)})`; if (/Map$/.test(k)) return '_Map.new()'; return `${ident(n.callee)}.new(${row(n.arguments, o).join(', ')})`; }
  } fail(n, n.type); }
const inLoop = (s, o) => { labels.push(s.label ?? null); };
function st(n, o) { switch (n.type) {
  case 'EmptyStatement': case 'TSInterfaceDeclaration': case 'TSTypeAliasDeclaration': return; case 'BlockStatement': n.body.forEach(s => st(s, o)); return;
  case 'VariableDeclaration': for (const d of n.declarations) { if (d.id.type === 'Identifier') { const v = infos.get(d.id); if (boxed(v) && v.early) o.put(`var ${v.out} = [null]`); const [e] = d.init ? row([d.init], o) : ['null']; declareVar(d.id, e, o, typeOf(d.id.typeAnnotation) ?? (d.init && kind(d.init))); if (!d.init && v.type === 'f') o.lines[o.lines.length - 1] = o.lines.at(-1).replace('= null', '= 0.0'); } else { const v = ex(d.init, o), t = T(); o.put(`var ${t} = ${v}`); unpack(d.id, t, o); } } return;
  case 'ExpressionStatement': { const e = bare(n.expression); if (e.type === 'AssignmentExpression') { assign(e, o, false); return; } if (e.type === 'UpdateExpression') { const p = place(e.argument, o); write(p, `(${read(p, bare(e.argument).property?.name)} ${e.operator[0]} 1.0)`, o); return; } if (e.type === 'LogicalExpression') { const c = cond(e.left, o), w = o.sub(); o.put(`if ${e.operator === '&&' ? '' : 'not '}${c}:`); st({ type: 'ExpressionStatement', expression: e.right }, w); o.block(w); return; } if (e.type === 'ConditionalExpression') { st({ type: 'IfStatement', test: e.test, consequent: { type: 'ExpressionStatement', expression: e.consequent }, alternate: { type: 'ExpressionStatement', expression: e.alternate } }, o); return; } const v = ex(e, o); if (/\(.*\)$/.test(v) && !/^(float|\()/.test(v)) o.put(v); return; }
  case 'IfStatement': { const c = cond(n.test, o), a = o.sub(); o.put(`if ${c}:`); st(n.consequent, a); o.block(a); if (n.alternate) { const b = o.sub(); st(n.alternate, b); if (!b.empty) { o.put('else:'); o.block(b); } } return; }
  case 'ReturnStatement': if (!n.argument) { o.put('return'); return; } { const v = ex(n.argument, o); o.put('return ' + v); } return;
  case 'LabeledStatement': n.body.label = n.label.name; st(n.body, o); return;
  case 'BreakStatement': o.put('break'); if (n.label) fail(n, 'break label'); return;
  case 'ContinueStatement': { const top = labels.at(-1); if (n.label && top.name !== n.label.name) { const at = labels.findLastIndex(l => l.name === n.label.name); if (at !== labels.length - 2) fail(n, 'far label'); top.skip = true; o.put('_skip = true'); o.put('break'); return; } if (top.update) top.update(o); o.put('continue'); return; }
  case 'ForOfStatement': { let r = bare(n.right), entries = false; if (r.type === 'CallExpression' && r.callee.property?.name === 'entries') { entries = true; r = r.callee.object; } const it = ex(r, o), w = o.sub(), l = { name: n.label }; const id = n.left.declarations[0].id, x = T(); const mark = o.lines.length; if (entries) { const k = T(); o.put(`var ${k} = -1.0`); o.put(`for ${x} in ${it}:`); w.put(`${k} += 1.0`); declareVar(id.elements[0], k, w, 'f'); if (id.elements[1].type === 'Identifier') declareVar(id.elements[1], x, w); else unpack(id.elements[1], x, w); } else if (id.type === 'Identifier' && !boxed(infos.get(id))) { const v = infos.get(id); o.put(`for ${v.out} in ${it}:`); } else { o.put(`for ${x} in ${it}:`); id.type === 'Identifier' ? declareVar(id, x, w) : unpack(id, x, w); } labels.push(l); st(n.body, w); labels.pop(); o.block(w); after(l, o, mark); return; }
  case 'WhileStatement': case 'ForStatement': { if (n.init) st(n.init.type === 'VariableDeclaration' ? n.init : { type: 'ExpressionStatement', expression: n.init }, o); const w = o.sub(), p = new Out(o.d + 1), c = n.test ? cond(n.test, p) : 'true', mark = o.lines.length; if (p.empty) o.put(`while ${c}:`); else { o.put('while true:'); w.take(p); w.put(`if not ${c}:`); w.put('\tbreak'); } const l = { name: n.label, update: n.update && (q => st({ type: 'ExpressionStatement', expression: n.update }, q)) }; labels.push(l); st(n.body, w); labels.pop(); if (l.update) l.update(w); o.block(w); after(l, o, mark); return; }
  } fail(n, n.type); }
const after = (l, o, mark) => { if (!l.skip) return; o.lines.splice(mark, 0, '\t'.repeat(o.d) + '_skip = false'); const up = labels.at(-1); o.put('if _skip:'); const w = o.sub(); w.put('_skip = false'); if (up.update) up.update(w); w.put('continue'); o.block(w); };
let METHODS = new Set();
const HELP = `
static var _skip := false
class _Map:
	var d := {}
	func _init(): d = {}
static func _hyp(a: float, b: float) -> float: return sqrt(a * a + b * b)
static func _hyp3(a: float, b: float, c: float) -> float: return sqrt(a * a + b * b + c * c)
static func _same(a, b) -> bool: return a == b if (a is float or a is int) and (b is float or b is int) else is_same(a, b)
static func _at(a, i):
	if a == null: return null
	if a is Dictionary: return a.get(i)
	if i == null: return null
	var k := int(i)
	return a[k] if k >= 0 and k < a.size() else null
static func _put(a, i, v) -> void:
	if a is Dictionary: a[i] = v; return
	var k := int(i)
	while a.size() <= k: a.append(null)
	a[k] = v
static func _mix(l: Array) -> Dictionary:
	var r := {}
	for d in l:
		if d: r.merge(d, true)
	return r
static func _join(l: Array) -> Array:
	var r := []
	for a in l: r.append_array(a)
	return r
static func _array(n := 0.0) -> Array: var r := []; r.resize(int(n)); r.fill(0.0); return r
static func _from(n: float, f: Callable) -> Array:
	var r := []
	for i in int(n): r.append(f.call(null, float(i)))
	return r
static func _fill(a: Array, v, from := 0.0) -> Array:
	for i in range(int(from), a.size()): a[i] = v
	return a
static func _run(f: Callable, x, i: float): return f.call(x) if f.get_argument_count() < 2 else f.call(x, i)
static func _filter(a: Array, f: Callable) -> Array:
	var r := []
	for i in a.size():
		if _run(f, a[i], float(i)): r.append(a[i])
	return r
static func _map(a: Array, f: Callable) -> Array:
	var r := []
	for i in a.size(): r.append(_run(f, a[i], float(i)))
	return r
static func _some(a: Array, f: Callable) -> bool:
	for i in a.size():
		if _run(f, a[i], float(i)): return true
	return false
static func _every(a: Array, f: Callable) -> bool:
	for i in a.size():
		if not _run(f, a[i], float(i)): return false
	return true
static func _find(a: Array, f: Callable):
	for i in a.size():
		if _run(f, a[i], float(i)): return a[i]
	return null
static func _forEach(a: Array, f: Callable) -> void:
	for i in a.size(): _run(f, a[i], float(i))
static func _reduce(a: Array, f: Callable, v):
	for x in a: v = f.call(v, x)
	return v
static func _includes(a: Array, v) -> bool: return a.has(v)
static func _indexOf(a: Array, v) -> float:
	for i in a.size():
		if _same(a[i], v): return float(i)
	return -1.0
static func _sort(a: Array, f: Callable) -> Array:
	for i in range(1, a.size()):
		var x = a[i]; var j := i - 1
		while j >= 0 and f.call(a[j], x) > 0.0: a[j + 1] = a[j]; j -= 1
		a[j + 1] = x
	return a
static func _reverse(a: Array) -> Array: a.reverse(); return a
static func _splice(a: Array, i: float, n: float, b: Array) -> Array:
	var from := int(i); var to := mini(a.size(), from + int(minf(n, 1e9))); var gone := a.slice(from, to); var tail := a.slice(to)
	a.resize(from); a.append_array(b); a.append_array(tail); return gone
static func _slice(a: Array, i := 0.0, j := 1e9) -> Array: return a.slice(int(i), int(j))
static func _max(a: Array) -> float:
	var r := -INF
	for x in a: r = maxf(r, x)
	return r
static func _min(a: Array) -> float:
	var r := INF
	for x in a: r = minf(r, x)
	return r
static func _get(m, k): return m.d.get(k)
static func _set(m, k, v): m.d[k] = v; return m
static func _s(v) -> String: return str(int(v)) if v is float and v == floorf(v) else str(v)
`;
const known = {};
function port(file, as, about) {
  name = file; source = fs.readFileSync(path.join(root, 'src', file), 'utf8'); optional = optional ?? new Set(); for (const m of source.matchAll(/(\w+)\?:/g)) optional.add(m[1]);
  const ast = parseAst(source, { lang: 'ts' }); imports = new Map(); tops = new Map(); infos.clear(); temp = 0; labels = [];
  const decls = ast.body.map(s => s.type === 'ExportNamedDeclaration' && s.declaration ? s.declaration : s);
  for (const d of decls) { if (d.type === 'ImportDeclaration') { const from = path.basename(d.source.value, '.ts'); for (const s of d.specifiers) if (d.importKind !== 'type' && s.importKind !== 'type') imports.set(s.local.name, { from: known[from].as, ...known[from].tops.get(s.imported.name) }); } if (d.type === 'VariableDeclaration') for (const e of d.declarations) for (const n of names(e.id)) { const i = bare(e.init), fn = i?.type === 'ArrowFunctionExpression'; tops.set(n, { fn, ret: fn ? typeOf(i.returnType) ?? null : null, type: fn ? null : typeof i?.value === 'number' ? 'f' : null, node: i }); } if (d.type === 'FunctionDeclaration') tops.set(d.id.name, { fn: true, ret: typeOf(d.returnType) }); if (d.type === 'ClassDeclaration') tops.set(d.id.name, { cls: true }); }
  analyse({ body: decls }); // the outermost names are not variables of a function: forget them
  for (const [id, v] of infos) if (v.fn === null) infos.delete(id);
  for (const t of tops.values()) if (t.fn && !t.ret && t.node && t.node.body.type !== 'BlockStatement') t.ret = kind(t.node.body); for (const t of tops.values()) if (t.fn && !t.ret && t.node && t.node.body.type !== 'BlockStatement') t.ret = kind(t.node.body);
  const o = new Out(), boot = new Out(1), funcs = new Out(); METHODS = new Set();
  const func = (n, id, w, stat) => { const b = w.sub(), ps = params(n, b); body(n, b); w.put(`${stat ? 'static ' : ''}func ${safe(id)}(${ps}):`); w.block(b); w.put(''); };
  for (const d of decls) { if (d.type === 'VariableDeclaration') for (const e of d.declarations) { const i = e.init && bare(e.init); if (i?.type === 'ArrowFunctionExpression') { func(i, e.id.name, funcs, true); continue; } if (e.id.type !== 'Identifier') fail(e, 'top pattern'); const t = tops.get(e.id.name); if (i?.type === 'Literal') o.put(`const ${safe(e.id.name)} = ${ex(i, o)}`); else { o.put(`static var ${safe(e.id.name)}${t.type === 'f' ? ': float' : ''}`); const v = ex(e.init, boot); boot.put(`${safe(e.id.name)} = ${v}`); } }
    else if (d.type === 'FunctionDeclaration') func(d, d.id.name, funcs, true);
    else if (d.type === 'ClassDeclaration') { funcs.put(`class ${safe(d.id.name)}:`); funcs.put('\textends RefCounted'); const w = funcs.sub(); METHODS = new Set(d.body.body.filter(m => m.type === 'MethodDefinition').map(m => m.key.name)); const init = new Out(w.d + 1); for (const m of d.body.body) if (m.type === 'PropertyDefinition') { w.put(`var ${safe(m.key.name)}`); if (m.value) init.put(`self.${safe(m.key.name)} = ${ex(m.value, init)}`); } for (const m of d.body.body) if (m.type === 'MethodDefinition') { if (m.kind === 'constructor') { const b = w.sub(), ps = params(m.value, b), c = new Out(b.d); (m.value.params ?? []).forEach(p => { if (p.type === 'TSParameterProperty') fail(p, 'param prop'); }); body(m.value, c); w.put(`func _init(${ps}):`); b.take(init); b.take(c); w.block(b); init.done = true; } else func(m.value, m.key.name, w, false); } if (!init.done && !init.empty) { w.put('func _init():'); w.block(init); } METHODS = new Set(); }
    else if (!['ImportDeclaration', 'TSInterfaceDeclaration', 'TSTypeAliasDeclaration', 'ExportNamedDeclaration', 'EmptyStatement'].includes(d.type)) fail(d, 'top ' + d.type); }
  known[path.basename(file, '.ts')] = { as, tops: new Map(tops) };
  const from = [...new Set([...imports.values()].map(i => i.from))];
  const text = `# Made by godot/arena/port/port.cjs out of src/${file}. Do not edit: change that file and run it again.\n# ${about}\nextends RefCounted\n${from.map(f => `const ${f} = preload("res://rules/${f.toLowerCase()}.gd")`).join('\n')}\n${o.lines.join('\n')}\nstatic func _static_init():\n${boot.lines.length ? boot.lines.join('\n') : '\tpass'}\n\n${funcs.lines.join('\n')}\n${HELP}`;
  fs.mkdirSync(out, { recursive: true }); fs.writeFileSync(path.join(out, as.toLowerCase() + '.gd'), text); console.log(file, '->', as.toLowerCase() + '.gd', text.split('\n').length, 'lines');
}
port('sim.ts', 'Sim', 'The rules of the match.'); port('bots.ts', 'Bots', 'How bots think.'); port('camera.ts', 'Eye', 'Where the camera stands.');
