// Exact check of Hot and Cold: for every number the player can pick (9) and every number that can be hidden (9 equally likely), adds up what the pick pays. Every pick must return exactly 96.0000% (Boost 102.0000%).
// Independent checks, without the game's band helper: (1) the exact, hot, warm and cold places of each class are counted by hand from the distances on the line 1 to 9: a pick of 1 or 9 has 1, 1, 2 and 5; 2 or 8
// has 1, 2, 2 and 4; 3 or 7 has 1, 2, 3 and 3; 4, 5 or 6 has 1, 2, 4 and 2; (2) the pays of each class times those counts add up to 8.64 (9 x 0.96) and, for the Boost, 9.18 (9 x 1.02); (3) the picks that share a class have
// the same counts. The rule and the pays come from js/games/hotcold-math.js, the code the game runs.
import { PLACES, PAYS, BOOST_PAYS, classOf, bandOf, returnFor } from '../js/games/hotcold-math.js';

const byHand = [[1, 1, 2, 5], [1, 2, 2, 4], [1, 2, 3, 3], [1, 2, 4, 2], [1, 2, 4, 2]];
const seen = {};
const backCalm = [], backBoost = [];
let sameOk = true;
for (let pick = 0; pick < 9; pick++) {
  const counts = [0, 0, 0, 0];
  let calm = 0, boost = 0;
  for (let hidden = 0; hidden < PLACES; hidden++) {
    counts[bandOf(pick, hidden)]++;
    calm += returnFor(100, hidden, pick, PAYS);
    boost += returnFor(100, hidden, pick, BOOST_PAYS);
  }
  const cls = classOf(pick);
  if (seen[cls] && seen[cls].join() !== counts.join()) sameOk = false;
  seen[cls] = counts;
  backCalm.push(calm); backBoost.push(boost);
}
const handOk = byHand.every((c, k) => seen[k].join() === c.join());
const sumsOk = byHand.every((c, k) => Math.round(PAYS[k].reduce((s, p, i) => s + p * c[i], 0) * 100) === 864 && Math.round(BOOST_PAYS[k].reduce((s, p, i) => s + p * c[i], 0) * 100) === 918);
const okCount = handOk && sumsOk && sameOk;
const exact = backCalm.every((b) => b === 9 * 96) && backBoost.every((b) => b === 9 * 102);
console.log(`classes (exact, hot, warm, cold places): ${[0, 1, 2, 3, 4].map((k) => `${k}: ${seen[k]}`).join('; ')} (${okCount ? 'match the distances counted by hand; picks of one class have the same counts' : 'MISMATCH'})`);
for (let pick = 0; pick < 9; pick++) console.log(`number ${pick + 1}: return ${(backCalm[pick] / 9).toFixed(4)}%, Boost ${(backBoost[pick] / 9).toFixed(4)}%`);
if (!okCount || !exact) process.exit(1);
