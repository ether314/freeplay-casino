// Checks that each lobby game is listed once. Catches the duplicate-entry mistake: the same game id in GAMES twice,
// the same module imported under two names, a TRACK_FOR key set twice, a BADGE key set twice, or a README game row named twice.
// Exits 1 on a duplicate.
// It also enforces the owner's freeze (2026-12-23): no new games. A lobby id that is not in tools/lane/frozen-games.json fails, and so does a
// second spread in GAMES (a list of games added in one line). Only the owner adds to that list.
// Usage: node tools/check-unique.mjs
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
const problems = [];

/** Reports every value that appears more than once in a list. */
function dupes(label, values) {
  const seen = new Map();
  for (const v of values) seen.set(v, (seen.get(v) || 0) + 1);
  for (const [v, n] of seen) if (n > 1) problems.push(`${label}: '${v}' appears ${n} times`);
  return seen.size;
}

const main = read('js/main.js');
const lobby = read('js/lobby.js');
const readme = read('README.md');

const ids = [...main.matchAll(/\{ id: '([a-z0-9]+)'/g)].map((m) => m[1]);
const modules = [...main.matchAll(/^import \* as \w+ from '(\.\/games\/[^']+)';/gm)].map((m) => m[1]);
const tracks = [...main.matchAll(/^TRACK_FOR\.([a-z0-9]+) = /gm)].map((m) => m[1]);
const badgeBlock = lobby.match(/const BADGE = \{([^}]*)\}/);
const badges = badgeBlock ? [...badgeBlock[1].matchAll(/([a-z0-9]+): '/g)].map((m) => m[1]) : [];

const rowNames = readme.split('\n').filter((l) => l.startsWith('| ') && !l.startsWith('| Game ') && !l.startsWith('|---')).map((l) => l.split('|')[1].trim());

// A parse that finds no lobby id checks nothing, so it fails rather than passing with zero ids.
if (ids.length === 0) problems.push('NONE PARSED  no lobby game id found in js/main.js: nothing checked');
const nIds = dupes('GAMES id', ids);
const nRows = dupes('README game row', rowNames);
const nModules = dupes('module import', modules);
dupes('TRACK_FOR key', tracks);
dupes('BADGE key', badges);

// No new games (CLAUDE.md "No new games").
const frozen = new Set(JSON.parse(read('tools/lane/frozen-games.json')).ids);
const sinsBlock = read('js/games/sins.js').match(/export const SINS = \[([\s\S]*?)\n\];/);
const sinIds = sinsBlock ? [...sinsBlock[1].matchAll(/id: '([a-z0-9]+)'/g)].map((m) => m[1]) : [];
for (const id of new Set([...ids, ...sinIds])) {
  if (!frozen.has(id)) problems.push(`no new games (owner, 2026-12-23): '${id}' is not in tools/lane/frozen-games.json. Take it out of the lobby; do not add it to the list`);
}
const gamesBlock = main.match(/^const GAMES = \[([\s\S]*?)^\];/m);
if (!gamesBlock) problems.push('cannot find the GAMES array in js/main.js');
else for (const m of gamesBlock[1].matchAll(/^\s*\.\.\.(\w+)/gm)) {
  if (m[1] !== 'SINS') problems.push(`no new games (owner, 2026-12-23): GAMES spreads '${m[1]}', and only SINS may be spread`);
}

if (problems.length) {
  for (const p of problems) console.log('FAIL  ' + p);
  process.exit(1);
}
console.log(`every lobby id and README row is listed once: ${nIds} game ids, ${nModules} modules, ${tracks.length} track keys, ${badges.length} badge keys, ${nRows} README rows`);
