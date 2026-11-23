// Exact check of Vault Key: every key position (4) x every card picked (4) x every ordering of the three prizes behind the
// doors (6) x every door picked (3) = 288 equally likely cases. Rules and returns come from js/games/vaultkey-math.js.
import { CARDS, DOORS, PRIZES, BOOST_PRIZES, outcomeMultiple, returnFor, layouts } from '../js/games/vaultkey-math.js';

/** Walk every case for one set of prizes: returns the number of cases, the cases that find the key and the units returned. */
function run(prizes) {
  const all = layouts(prizes);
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
  return { cases, keyFound, back, orderings: all.length };
}
const base = run(PRIZES);
const boost = run(BOOST_PRIZES);
console.log(`cases: ${base.cases} (${CARDS} key positions x ${CARDS} picks x ${base.orderings} orderings x ${DOORS} doors); key found in ${base.keyFound}`);
console.log(`Vault Key return: ${((base.back / 100 / base.cases) * 100).toFixed(4)}%`);
console.log(`Vault Key Boost return: ${((boost.back / 100 / boost.cases) * 100).toFixed(4)}%`);
