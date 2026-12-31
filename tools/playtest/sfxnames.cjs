// Checks the sound names. sfx(name) does nothing for a name missing from the SFX table in js/audio.js, so a typo is silent.
// This reads every sfx(...) call under js/ and reports: names called but not in the table (exit 1), table names no call
// uses, and calls whose name is computed at run time (listed for a person to review). No browser needed.
// Usage: node tools/playtest/sfxnames.cjs
const fs = require('fs');
const path = require('path');
const ROOT = path.resolve(__dirname, '..', '..');
const JS = path.join(ROOT, 'js');

const audio = fs.readFileSync(path.join(JS, 'audio.js'), 'utf8');
const start = audio.indexOf('const SFX = {');
const end = audio.indexOf('\n};', start);
if (start < 0 || end < 0) {
  console.error('could not find the SFX table in js/audio.js');
  process.exit(2);
}
const table = new Set([...audio.slice(start, end).matchAll(/^  ([a-zA-Z_]+)\(/gm)].map((m) => m[1]));
// the second bank (js/audio-extra.js): its own table, and the slot worlds' w_<world>_<spin|stop|win|lose> sounds
const extra = fs.readFileSync(path.join(JS, 'audio-extra.js'), 'utf8');
const xs = extra.indexOf('const SFX_EXTRA = {');
const xe = extra.indexOf('\n};', xs);
for (const m of extra.slice(xs, xe).matchAll(/^  ([a-zA-Z0-9_]+)\(/gm)) table.add(m[1]);
for (const m of extra.matchAll(/^  (vegas|neon|royal|saloon|cosmos|deepsea|emerald|blossom|forge): \{$/gm)) for (const k of ['spin', 'stop', 'win', 'lose']) table.add(`w_${m[1]}_${k}`);
// the effect packs (js/sfx/): each effect is written name(t, ...) { inside its pack's sfx object
for (const f of fs.readdirSync(path.join(JS, 'sfx'))) {
  for (const m of fs.readFileSync(path.join(JS, 'sfx', f), 'utf8').matchAll(/^\s+([a-zA-Z][a-zA-Z0-9_]*)\s*\(t\b[^)]*\)\s*\{/gm)) table.add(m[1]);
}

function walk(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name);
    return e.isDirectory() ? walk(p) : e.name.endsWith('.js') ? [p] : [];
  });
}

// the text of the first argument of an sfx( call, up to its top-level comma or closing paren
function firstArg(src, open) {
  let depth = 0;
  let i = open;
  for (; i < src.length; i++) {
    const c = src[i];
    if (c === '(' || c === '[' || c === '{') depth++;
    else if (c === ')' || c === ']' || c === '}') {
      if (depth === 0) break;
      depth--;
    } else if (c === ',' && depth === 0) break;
  }
  return src.slice(open, i);
}

const missing = [];
const dynamic = [];
const used = new Set();
for (const file of walk(JS)) {
  const src = fs.readFileSync(file, 'utf8');
  const rel = path.relative(ROOT, file);
  for (const m of src.matchAll(/(?<![\w.])sfx\(/g)) {
    const before = src.slice(Math.max(0, m.index - 9), m.index);
    if (/function\s*$/.test(before)) continue; // the definition itself
    const line = src.slice(0, m.index).split('\n').length;
    const lineText = src.split('\n')[line - 1].trim();
    if (lineText.startsWith('//') || lineText.startsWith('*')) continue; // a comment that mentions sfx(
    const arg = firstArg(src, m.index + m[0].length);
    // a quoted word that is compared (w.type === 'scatter') is data, not a sound name
    const literals = [...arg.matchAll(/'([^']*)'|"([^"]*)"/g)]
      .filter((x) => !/[!=]==?\s*$/.test(arg.slice(0, x.index)))
      .map((x) => x[1] ?? x[2]);
    if (!literals.length) {
      dynamic.push(`${rel}:${line}  sfx(${arg.trim().slice(0, 60)}`);
      continue;
    }
    for (const name of literals) {
      used.add(name);
      if (!table.has(name)) missing.push(`${rel}:${line}  '${name}'`);
    }
  }
}
const unused = [...table].filter((n) => !used.has(n));
const report = { table: table.size, missing, unused, dynamic };
console.log(JSON.stringify(report, null, 1));
if (missing.length) process.exitCode = 1;
