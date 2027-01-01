// Checks that every lobby game has a music track: an entry in the inline TRACK_FOR table in js/main.js, or a
// TRACK_FOR.<id> = '...' line. A game with no entry would play the wrong track or none. Usage: node tools/check-tracks.mjs
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const main = readFileSync(join(root, 'js', 'main.js'), 'utf8');
const ids = [...new Set([...main.matchAll(/\{ id: '([a-z0-9]+)', name: '[^']+', cat: '\w+'/g)].map((m) => m[1]))];
const inline = main.match(/const TRACK_FOR = \{([^}]*)\}/)?.[1] ?? '';
const tracked = new Set([...inline.matchAll(/([a-z0-9]+): '/g)].map((m) => m[1]).concat([...main.matchAll(/TRACK_FOR\.([a-z0-9]+) = '/g)].map((m) => m[1])));
// A parse that finds no lobby game checks nothing, so it fails rather than passing with zero games.
if (ids.length === 0) {
  console.log('NONE PARSED  no lobby game found in js/main.js: nothing checked');
  process.exit(1);
}
const missing = ids.filter((id) => !tracked.has(id));
console.log(`lobby games: ${ids.length}; with a music track: ${ids.length - missing.length}`);
if (missing.length) {
  console.log(`MISSING  ${missing.join(', ')}`);
  process.exit(1);
}
console.log('every lobby game has a music track');
