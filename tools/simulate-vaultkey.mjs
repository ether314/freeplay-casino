// Exact check of Vault Key: every key position (4) x every card picked (4) x every ordering of the three prizes behind the
// doors (6) x every door picked (3) = 288 equally likely cases. Rules and returns come from js/games/vaultkey-math.js.
import { CARDS, DOORS, outcomeMultiple, returnFor, layouts } from '../js/games/vaultkey-math.js';

const all = layouts();
let cases = 0;
let back = 0;
let keyFound = 0;
for (let keyAt = 0; keyAt < CARDS; keyAt++)
  for (let pick = 0; pick < CARDS; pick++)
    for (const layout of all)
      for (let doorPick = 0; doorPick < DOORS; doorPick++) {
        cases++;
        if (pick === keyAt) keyFound++;
        back += returnFor(100, outcomeMultiple(keyAt, pick, layout, doorPick)); // stake of 100 units
      }
console.log(`cases: ${cases} (${CARDS} key positions x ${CARDS} picks x ${all.length} orderings x ${DOORS} doors); key found in ${keyFound}`);
console.log(`Vault Key return: ${((back / 100 / cases) * 100).toFixed(4)}%`);
