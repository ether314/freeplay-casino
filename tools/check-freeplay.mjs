// Checks that free-play games never touch the dollar-token balance. For each lobby entry whose category is 'arcade' or whose
// blurb says "Free play", the module must not call store.placeBet, store.payout or store.finishRound. Usage: node tools/check-freeplay.mjs
// Exits 1 when no free-play game was checked at all (the lobby format drifted), when a lobby entry's module cannot be found,
// or when a free-play game touches the balance.
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const main = readFileSync(join(root, 'js', 'main.js'), 'utf8');
const imports = new Map([...main.matchAll(/import \* as (\w+) from '\.\/([^']+)';/g)].map((m) => [m[1], m[2]]));
// mod is either lazy('./games/x.js') (the game's file, relative to js/) or an imported namespace name
const lobbyLines = main.split('\n').filter((l) => /^\s*\{ id: '/.test(l)).length;
const entries = [...main.matchAll(/\{ id: '([a-z0-9]+)', name: '((?:[^'\\]|\\.)*)', cat: '(\w+)', (?:badge: '[^']*', )?blurb: '((?:[^'\\]|\\.)*)', mod: (?:lazy\('\.\/([^']+)'\)|(\w+))/g)];
const BALANCE = /\bstore\.(placeBet|payout|finishRound)\(/;
let checked = 0;
const bad = [];
for (const [, id, rawName, cat, blurb, lazyFile, ident] of entries) {
  const name = rawName.replace(/\\(.)/g, '$1');
  const freePlay = cat === 'arcade' || /free play/i.test(blurb);
  if (!freePlay) continue;
  const file = lazyFile ?? imports.get(ident);
  if (!file || !existsSync(join(root, 'js', file))) {
    bad.push(`MISSING MODULE  ${name} (${id}): module file not found${file ? ` (${file})` : ''}`);
    continue;
  }
  checked++;
  const src = readFileSync(join(root, 'js', file), 'utf8');
  const hits = [...src.matchAll(new RegExp(BALANCE.source, 'g'))].map((m) => m[1]);
  if (hits.length) bad.push(`TOUCHES BALANCE  ${name} (${id}): ${[...new Set(hits)].join(', ')}`);
}
console.log(`free-play games checked: ${checked} of ${lobbyLines} lobby lines`);
if (entries.length !== lobbyLines) bad.push(`UNPARSED LOBBY ENTRY: parsed ${entries.length} of ${lobbyLines} lobby lines`);
for (const b of bad) console.log(b);
// Zero checked means the lobby format drifted and nothing was really checked: a failure, never a pass.
if (checked === 0) console.log('no free-play game was checked: the lobby format in js/main.js may have drifted');
if (checked === 0 || bad.length) process.exit(1);
console.log('no free-play game calls placeBet, payout or finishRound');
