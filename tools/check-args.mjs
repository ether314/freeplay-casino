// A Boost shares its game's screen and hands it a richer pay table. Two slips make it pay the base table with no error:
//   1. the table is passed to a math function that does not take it (Red Five Boost paid 4:1 on a screen saying 4.4:1);
//   2. the table is left out of a call to a function that defaults to the base table;
//   3. a math function takes a table and then reads the base one;
//   4. the screen the two share reads the base table where it was handed one.
// This reads every js/games/*-math.js function and its calls, and fails on any of the four. It takes a second.
// Usage: node tools/check-args.mjs   (exit 1 on a finding)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'); // a URL's pathname keeps %20 and, on Windows, a slash before the drive
const list = (dir, re) => fs.readdirSync(path.join(root, dir)).filter((f) => re.test(f)).map((f) => `${dir}/${f}`);
const files = [...list('js/games', /\.js$/), ...list('tools', /^simulate-.*\.mjs$/)];
const src = new Map(files.map((f) => [f, fs.readFileSync(path.join(root, f), 'utf8').replace(/^[ \t]*\/\/.*$/gm, '')]));

// the text inside the parenthesis at `open`, and the top-level comma parts of a list
function inside(s, open) {
  let depth = 0, quote = '';
  for (let i = open; i < s.length; i++) {
    const c = s[i];
    if (quote) { if (c === quote && s[i - 1] !== '\\') quote = ''; continue; }
    if (c === "'" || c === '"' || c === '`') quote = c;
    else if (c === '(') depth++;
    else if (c === ')' && --depth === 0) return s.slice(open + 1, i);
  }
  return '';
}
function parts(s) {
  const out = [];
  let depth = 0, quote = '', cur = '';
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (quote) { cur += c; if (c === quote && s[i - 1] !== '\\') quote = ''; continue; }
    if (c === "'" || c === '"' || c === '`') quote = c;
    if ('([{'.includes(c)) depth++;
    if (')]}'.includes(c)) depth--;
    if (c === ',' && !depth) { out.push(cur.trim()); cur = ''; } else cur += c;
  }
  if (cur.trim()) out.push(cur.trim());
  return out;
}

// every exported function of the math files: its parameters
const defs = new Map();
for (const [f, s] of src) {
  if (!f.endsWith('-math.js')) continue;
  for (const m of s.matchAll(/export\s+(?:function\s+(\w+)\s*\(|const\s+(\w+)\s*=\s*\()/g)) {
    const open = m.index + m[0].length - 1;
    const params = inside(s, open);
    if (m[2] && !s.slice(open + params.length + 2).trimStart().startsWith('=>')) continue;
    defs.set(`${f}:${m[1] || m[2]}`, parts(params));
  }
}
// a constant in capitals that names what is paid (ODDS and RETURNS are chances here, the same for both)
const TABLE = /(?<![\w.$])(?!BOOST_)(?:[A-Z]+_)*(?:PAY|PAYS|PAYTABLE|MULTIPLES|PRIZES|SPREAD|SAME_RANK|JACKPOT)\b(?!\s*===)/g; // `x === BASE_…` asks which game this is
const TAKES_NOTHING = new Set(['scoringAt']); // `() => [0, 1]`: every die lights, whatever is rolled

const findings = [];
let calls = 0;
// 3: a parameter defaulting to a table must be read by the body
for (const [key, params] of defs) {
  const [f, name] = key.split(':');
  const s = src.get(f);
  const at = s.search(new RegExp(`export\\s+(?:function\\s+${name}\\s*\\(|const\\s+${name}\\s*=)`));
  const next = s.indexOf('\nexport ', at + 1);
  const whole = s.slice(at, next < 0 ? s.length : next);
  const open = whole.indexOf('(');
  const body = whole.slice(open + inside(whole, open).length + 2);
  for (const p of params) {
    const m = /^(\w+)\s*=\s*([A-Z][A-Z_]*)$/.exec(p);
    if (m && m[2].match(TABLE) && !new RegExp(`(?<![\\w.$])${m[1]}\\b`).test(body)) findings.push(`${f} ${name} takes "${p}" and never reads it`);
  }
}
// 4: inside the shared mount, the table handed in is the one to read
for (const [f, s] of src) {
  if (!f.startsWith('js/games/') || f.endsWith('-boost.js') || !src.has(f.replace(/\.js$/, '-boost.js'))) continue;
  const start = s.search(/export function mount[A-Z]\w*\s*\(/);
  if (start < 0) continue;
  const next = s.indexOf('\nexport ', start + 1);
  const shared = s.slice(start, next < 0 ? s.length : next).replace(/'[^'\n]*'|"[^"\n]*"/g, "''").replace(/===\s*[A-Z_]+/g, '=== x');
  for (const m of shared.matchAll(TABLE)) findings.push(`${f}:${s.slice(0, start).split('\n').length + shared.slice(0, m.index).split('\n').length - 1} the shared screen reads ${m[0]}, the base table`);
}
for (const [f, s] of src) {
  if (f.endsWith('-math.js')) continue;
  const hasBoost = f.startsWith('js/games/') && !f.endsWith('-boost.js') && src.has(f.replace(/\.js$/, '-boost.js'));
  for (const imp of s.matchAll(/import\s*\{([^}]*)\}\s*from\s*'([^']+-math\.js)'/g)) {
    const from = path.posix.join(path.posix.dirname(f), imp[2]);
    for (const spec of imp[1].split(',').map((x) => x.trim()).filter(Boolean)) {
      const [name, local = name] = spec.split(/\s+as\s+/);
      const params = defs.get(`${from}:${name}`);
      if (!params || TAKES_NOTHING.has(name) || params.some((p) => p.startsWith('...'))) continue;
      for (const m of s.matchAll(new RegExp(`(?<![\\w.$])${local}\\(`, 'g'))) {
        const args = parts(inside(s, m.index + m[0].length - 1));
        const at = `${f}:${s.slice(0, m.index).split('\n').length} ${local}(${args.join(', ').slice(0, 70)})`;
        calls++;
        if (args.length > params.length) findings.push(`${at} passes ${args.length} arguments; ${name} takes ${params.length}`);
        // a pay table is a parameter defaulting to a constant in capitals
        const missed = hasBoost && params.slice(args.length).find((p) => /=\s*[A-Z][A-Z_]*(PAY|MULT|PRIZE|TABLE|RETURN|ODDS|SPREAD)[A-Z_]*$|=\s*(PAY|MULT|PRIZE|TABLE|RETURN|ODDS|SPREAD)[A-Z_]*$/.test(p));
        if (missed) findings.push(`${at} leaves out "${missed}", so the Boost that shares this screen gets the base table`);
      }
    }
  }
}
for (const x of findings) console.log(x);
console.log(`check-args: ${calls} calls of ${defs.size} math functions; ${findings.length} finding(s)`);
process.exit(findings.length ? 1 : 0);
