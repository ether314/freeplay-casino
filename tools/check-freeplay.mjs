// Checks that free-play games never touch the dollar-token balance. For each lobby entry whose category is 'arcade' or whose
// blurb says "Free play", the module must not call store.placeBet, store.payout or store.finishRound. Usage: node tools/check-freeplay.mjs
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const main = readFileSync(join(root, 'js', 'main.js'), 'utf8');
const imports = new Map([...main.matchAll(/import \* as (\w+) from '\.\/([^']+)';/g)].map((m) => [m[1], m[2]]));
const entries = [...main.matchAll(/\{ id: '([a-z0-9]+)', name: '([^']+)', cat: '(\w+)', (?:badge: '[^']*', )?blurb: '([^']*)', mod: (\w+)/g)];
const BALANCE = /\bstore\.(placeBet|payout|finishRound)\(/;
let checked = 0;
const bad = [];
for (const [, id, name, cat, blurb, mod] of entries) {
  const freePlay = cat === 'arcade' || /free play/i.test(blurb);
  if (!freePlay) continue;
  const file = imports.get(mod);
  if (!file) continue;
  checked++;
  const src = readFileSync(join(root, 'js', file), 'utf8');
  const hits = [...src.matchAll(new RegExp(BALANCE.source, 'g'))].map((m) => m[1]);
  if (hits.length) bad.push(`${name} (${id}): ${[...new Set(hits)].join(', ')}`);
}
console.log(`free-play games checked: ${checked}`);
if (bad.length) {
  for (const b of bad) console.log(`TOUCHES BALANCE  ${b}`);
  process.exit(1);
}
console.log('no free-play game calls placeBet, payout or finishRound');
