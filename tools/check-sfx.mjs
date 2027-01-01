// Checks that every sound name the games call with sfx('name') is defined in the sound tables: js/audio.js's SFX table, the
// second bank's SFX_EXTRA table in js/audio-extra.js (which installExtra() merges into the same table at run time), and any
// js/sfx/*.js module that is present. A name that is not defined is silently ignored at run time (sfx() looks it up with `?.`),
// so a typo would make a game play no sound at all. A name used and defined nowhere still fails.
// A call may pick its name with a ternary, such as sfx(top ? 'tier' : 'cashout', 3): every quoted name in the first argument
// is checked, except one that is only compared (sfx(kind === 'win' ? ...)), which is not a sound name.
// Usage: node tools/check-sfx.mjs        (exits 1 when a name is missing)
import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const audio = readFileSync(join(root, 'js', 'audio.js'), 'utf8');
const table = audio.slice(audio.indexOf('const SFX = {'), audio.indexOf('export function sfx('));
const defined = new Set([...table.matchAll(/^\s{2}([a-zA-Z][a-zA-Z0-9]*)\s*\(/gm)].map((m) => m[1]));

// the second bank: js/audio-extra.js adds its SFX_EXTRA table to SFX at install time, so its names count as defined
const extra = readFileSync(join(root, 'js', 'audio-extra.js'), 'utf8');
const extraStart = extra.indexOf('const SFX_EXTRA = {');
const extraEnd = extra.indexOf('\n};', extraStart);
if (extraStart < 0 || extraEnd < 0) {
  console.error('could not find the SFX_EXTRA table in js/audio-extra.js');
  process.exit(2);
}
for (const m of extra.slice(extraStart, extraEnd).matchAll(/^\s{2}([a-zA-Z][a-zA-Z0-9]*)\s*\(/gm)) defined.add(m[1]);

// any js/sfx/ module that is present adds its sound names the same way (the directory is optional)
let sfxFiles = [];
try { sfxFiles = readdirSync(join(root, 'js', 'sfx')).filter((f) => f.endsWith('.js')).map((f) => join('js', 'sfx', f)); } catch { /* none */ }
for (const file of sfxFiles) {
  const src = readFileSync(join(root, file), 'utf8');
  // a pack's effects sit inside its sfx object, at any depth: each is written name(t, ...) {
  for (const m of src.matchAll(/^\s+([a-zA-Z][a-zA-Z0-9_]*)\s*\(t\b[^)]*\)\s*\{/gm)) defined.add(m[1]);
}

// The first argument of a call whose open paren sits just before `start`: the text up to the first comma or close paren that is
// not nested inside brackets or a string.
function firstArg(src, start) {
  let depth = 0;
  let quote = null;
  for (let i = start; i < src.length; i++) {
    const c = src[i];
    if (quote) {
      if (c === '\\') i++;
      else if (c === quote) quote = null;
      continue;
    }
    if (c === "'" || c === '"' || c === '`') quote = c;
    else if (c === '(' || c === '[' || c === '{') depth++;
    else if (c === ')' || c === ']' || c === '}') {
      if (depth === 0) return src.slice(start, i);
      depth--;
    } else if (c === ',' && depth === 0) return src.slice(start, i);
  }
  return src.slice(start);
}

// The sound names in a first argument: each quoted word, unless it is one side of a comparison (== != === !==).
function soundNames(arg) {
  const names = [];
  for (const m of arg.matchAll(/(['"])([a-zA-Z0-9]+)\1/g)) {
    const before = arg.slice(0, m.index).trimEnd();
    const after = arg.slice(m.index + m[0].length).trimStart();
    if (/[=!]==?$/.test(before) || /^[=!]=/.test(after)) continue;
    names.push(m[2]);
  }
  return names;
}

const used = new Map(); // name -> files
const addUsed = (name, file) => {
  if (!used.has(name)) used.set(name, new Set());
  used.get(name).add(file);
};
for (const dir of ['js/games', 'js/features', 'js/minigames', 'js']) {
  let files = [];
  try { files = readdirSync(join(root, dir)).filter((f) => f.endsWith('.js')).map((f) => join(dir, f)); } catch { continue; }
  for (const file of files) {
    const src = readFileSync(join(root, file), 'utf8');
    for (const m of src.matchAll(/\bsfx\(/g)) {
      for (const name of soundNames(firstArg(src, m.index + m[0].length))) addUsed(name, file);
    }
    // js/sound-modes.js queues its stingers through later('name', ...), which plays sfx(name) later: those literal names count too
    if (file === join('js', 'sound-modes.js')) {
      for (const m of src.matchAll(/\blater\(\s*'([a-zA-Z0-9]+)'/g)) addUsed(m[1], file);
    }
  }
}
// A scan that finds no sfx('name') call checks nothing, so it fails rather than passing with zero names.
if (used.size === 0) {
  console.log("NONE PARSED  no sfx('name') call found in the game code: nothing checked");
  process.exit(1);
}
const missing = [...used.keys()].filter((n) => !defined.has(n)).sort();
console.log(`sound names defined in the sound tables: ${defined.size}; names used by the game code: ${used.size}`);
if (missing.length) {
  for (const n of missing) console.log(`MISSING  sfx('${n}') in ${[...used.get(n)].join(', ')}`);
  process.exit(1);
}
console.log('every sound name used by the code is defined');
