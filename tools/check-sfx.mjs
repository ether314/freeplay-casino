// Checks that every sound name the games call with sfx('name') is defined in js/audio.js's SFX table. A name that is not
// defined is silently ignored at run time (sfx() looks it up with `?.`), so a typo would make a game play no sound at all.
// Usage: node tools/check-sfx.mjs        (exits 1 when a name is missing)
import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const audio = readFileSync(join(root, 'js', 'audio.js'), 'utf8');
const table = audio.slice(audio.indexOf('const SFX = {'), audio.indexOf('export function sfx('));
const defined = new Set([...table.matchAll(/^\s{2}([a-zA-Z][a-zA-Z0-9]*)\s*\(/gm)].map((m) => m[1]));

const used = new Map(); // name -> files
for (const dir of ['js/games', 'js/features', 'js/minigames', 'js']) {
  let files = [];
  try { files = readdirSync(join(root, dir)).filter((f) => f.endsWith('.js')).map((f) => join(dir, f)); } catch { continue; }
  for (const file of files) {
    const src = readFileSync(join(root, file), 'utf8');
    for (const m of src.matchAll(/\bsfx\(\s*'([a-zA-Z0-9]+)'/g)) {
      if (!used.has(m[1])) used.set(m[1], new Set());
      used.get(m[1]).add(file);
    }
  }
}
const missing = [...used.keys()].filter((n) => !defined.has(n)).sort();
console.log(`sound names defined in audio.js: ${defined.size}; names used by the game code: ${used.size}`);
if (missing.length) {
  for (const n of missing) console.log(`MISSING  sfx('${n}') in ${[...used.get(n)].join(', ')}`);
  process.exit(1);
}
console.log('every sound name used by the code is defined');
