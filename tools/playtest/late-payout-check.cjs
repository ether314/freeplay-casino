// Flags a round's payout that depends (directly, or through earlier declarations and functions) on a value changed later in the same function:
// the Keno mistake of 2026-12-23, where the matches were counted from a set the draw animation had not filled yet. It reads every owed.set()
// call in js/games/. It sees assignments, ++/-- and push/add/set and the like; it does not see a value changed inside another function or read
// back from the page.
// Usage: node tools/playtest/late-payout-check.cjs [--control]   (needs the globally installed TypeScript; a few seconds; exits 1 on a finding)
//   --control   plant the old Keno line in a copy of js/games and pass only if it is reported
const fs = require('fs'), os = require('os'), path = require('path'), { execSync } = require('child_process');
let ts;
try { ts = require('typescript'); } catch { ts = require(path.join(execSync('npm root -g').toString().trim(), 'typescript')); }
const control = process.argv.includes('--control');
let DIR = path.resolve(__dirname, '..', '..', 'js', 'games');
if (control) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'late-payout-'));
  for (const f of fs.readdirSync(DIR).filter((f) => f.endsWith('.js'))) fs.copyFileSync(path.join(DIR, f), path.join(tmp, f));
  const keno = fs.readFileSync(path.join(tmp, 'keno.js'), 'utf8');
  const bad = keno.replace(/const matches = numbers\.filter\([^;]*;/, 'const matches = hits.size;');
  if (bad === keno) { console.log('FAIL: the control could not plant the old line in keno.js'); process.exit(1); }
  fs.writeFileSync(path.join(tmp, 'keno.js'), bad);
  DIR = tmp;
}
const MUT = new Set(['push', 'add', 'set', 'splice', 'unshift', 'pop', 'shift', 'delete', 'sort', 'reverse', 'fill', 'clear']);
let sites = 0; const out = [];
const program = ts.createProgram(fs.readdirSync(DIR).filter((f) => f.endsWith('.js')).map((f) => path.join(DIR, f)), { allowJs: true, noResolve: true, target: ts.ScriptTarget.Latest, noLib: true });
const checker = program.getTypeChecker();
for (const f of fs.readdirSync(DIR).filter((f) => f.endsWith('.js'))) {
  const src = fs.readFileSync(path.join(DIR, f), 'utf8');
  if (!src.includes("owed.js'")) continue;
  const sf = program.getSourceFile(path.join(DIR, f));
  const sym = (id) => (ts.isShorthandPropertyAssignment(id.parent) && id.parent.name === id ? checker.getShorthandAssignmentValueSymbol(id.parent) : checker.getSymbolAtLocation(id));
  const walk = (n, cb) => { cb(n); n.forEachChild((c) => walk(c, cb)); };
  const line = (p) => sf.getLineAndCharacterOfPosition(p).line + 1;
  const isFn = (n) => ts.isFunctionDeclaration(n) || ts.isArrowFunction(n) || ts.isFunctionExpression(n) || ts.isMethodDeclaration(n);
  const rootName = (e) => { while (ts.isPropertyAccessExpression(e) || ts.isElementAccessExpression(e)) e = e.expression; return ts.isIdentifier(e) ? sym(e) || null : null; };
  const reads = (node) => { const r = new Set(); walk(node, (n) => { if (!ts.isIdentifier(n)) return; const p = n.parent; if ((ts.isPropertyAccessExpression(p) && p.name === n) || (ts.isPropertyAssignment(p) && p.name === n)) return; const y = sym(n); if (y) r.add(y); }); return r; };
  const fnDecls = new Map();
  walk(sf, (n) => { if (ts.isFunctionDeclaration(n) && n.name) fnDecls.set(sym(n.name), n); if (ts.isVariableDeclaration(n) && n.initializer && isFn(n.initializer) && ts.isIdentifier(n.name)) fnDecls.set(sym(n.name), n.initializer); });
  walk(sf, (call) => {
    if (!(ts.isCallExpression(call) && ts.isPropertyAccessExpression(call.expression) && call.expression.name.text === 'set' && call.expression.expression.getText() === 'owed')) return;
    sites++;
    let fn = call.parent; while (fn && !isFn(fn)) fn = fn.parent;
    if (!fn) return;
    const need = new Set(reads(call.arguments[0]));
    // defs: what each local name is computed from, before the call
    const defs = new Map();
    const def = (name, node) => { if (!name) return; if (!defs.has(name)) defs.set(name, new Set()); for (const x of reads(node)) defs.get(name).add(x); };
    walk(fn.body, (n) => {
      if (n.getStart() >= call.getStart()) return;
      if (ts.isVariableDeclaration(n) && n.initializer) { if (ts.isIdentifier(n.name)) def(sym(n.name), n.initializer); else walk(n.name, (b) => { if (ts.isBindingElement(b) && ts.isIdentifier(b.name)) def(sym(b.name), n.initializer); }); }
      if (ts.isBinaryExpression(n) && n.operatorToken.kind >= ts.SyntaxKind.FirstAssignment && n.operatorToken.kind <= ts.SyntaxKind.LastAssignment) def(rootName(n.left), n.right);
    });
    const queue = [...need];
    while (queue.length) {
      const x = queue.pop();
      const more = new Set(defs.get(x) || []);
      if (fnDecls.has(x)) for (const y of reads(fnDecls.get(x))) more.add(y);
      for (const y of more) if (!need.has(y)) { need.add(y); queue.push(y); }
    }
    walk(fn.body, (n) => {
      if (n.getStart() <= call.getEnd()) return;
      let name = null, how = '';
      if (ts.isBinaryExpression(n) && n.operatorToken.kind >= ts.SyntaxKind.FirstAssignment && n.operatorToken.kind <= ts.SyntaxKind.LastAssignment) { name = rootName(n.left); how = n.getText(); }
      else if ((ts.isPrefixUnaryExpression(n) || ts.isPostfixUnaryExpression(n)) && (n.operator === ts.SyntaxKind.PlusPlusToken || n.operator === ts.SyntaxKind.MinusMinusToken)) { name = rootName(n.operand); how = n.getText(); }
      else if (ts.isCallExpression(n) && ts.isPropertyAccessExpression(n.expression) && MUT.has(n.expression.name.text)) { name = rootName(n.expression.expression); how = n.getText(); }
      if (name && need.has(name) && !['owed', 'store', 'message', 'board'].includes(name.name)) out.push(`${f}:${line(call.getStart())} uses ${name.name}, changed at line ${line(n.getStart())}: ${how.slice(0, 70)}`);
    });
  });
}
if (out.length) console.log(out.join('\n'));
if (control) {
  const seen = out.some((l) => l.startsWith('keno.js') && l.includes('hits'));
  console.log(seen ? 'ok: the planted Keno line is reported' : 'FAIL: the planted Keno line was not reported');
  fs.rmSync(DIR, { recursive: true, force: true });
  process.exit(seen ? 0 : 1);
}
console.log(`${sites} owed.set sites, ${out.length} findings`);
process.exit(out.length || !sites ? 1 : 0);
