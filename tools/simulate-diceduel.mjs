// Exact check of Dice Duel: enumerates every pair of two-dice rolls (36 × 36 = 1,296) for you and the house.
// The result rule and payout come from js/games/diceduel-math.js, the same code the game runs.
import { result, returnFor, PAY, BOOST_PAY } from '../js/games/diceduel-math.js';

const totals = [];
for (let a = 1; a <= 6; a++) for (let b = 1; b <= 6; b++) totals.push(a + b);
let pairs = 0;
let back = 0;
let boostBack = 0;
const counts = { win: 0, lose: 0, push: 0 };
for (const mine of totals)
  for (const theirs of totals) {
    pairs++;
    const r = result(mine, theirs);
    counts[r]++;
    back += returnFor(100, r); // stake of 100 units
    boostBack += returnFor(100, r, BOOST_PAY);
  }
console.log(`pairs: ${pairs}; win ${counts.win}, lose ${counts.lose}, push ${counts.push}`);
console.log(`Dice Duel return: ${((back / 100 / pairs) * 100).toFixed(4)}%  (win pays ${PAY}:1, push returns the stake)`);
console.log(`Dice Duel Boost return: ${((boostBack / 100 / pairs) * 100).toFixed(4)}%  (closest two-decimal pay to 102%: (575 × 2.05 + 146) / 1296)`);
