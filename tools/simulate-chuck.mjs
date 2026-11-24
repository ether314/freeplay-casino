// Exact check of Chuck-a-luck: bet on a number 1..6, roll three dice. Every one of the 216 rolls is enumerated and counted by its
// number of matches (0: 125, 1: 75, 2: 15, 3: 1). The return is the stake back plus the profit for each win, over 216 rolls.
// The base must return 96% and the boost 102%, both exactly, with the pays in js/games/chuck-rules.js.
// Usage: node tools/simulate-chuck.mjs
import { PROFIT, BOOST_PROFIT, returnFor } from '../js/games/chuck-rules.js';

const counts = [0, 0, 0, 0];
for (let a = 1; a <= 6; a++)
  for (let b = 1; b <= 6; b++)
    for (let c = 1; c <= 6; c++) {
      const matches = [a, b, c].filter((f) => f === 1).length; // the bet is on 1; every number is alike
      counts[matches]++;
    }
const rolls = counts.reduce((x, y) => x + y, 0);
const back = (profit) => counts.reduce((sum, n, k) => sum + n * (k === 0 ? 0 : (profit[k] + 1)), 0) / rolls;
const base = back(PROFIT);
const boost = back(BOOST_PROFIT);
if (rolls !== 216 || Math.abs(base - 0.96) > 1e-12 || Math.abs(boost - 1.02) > 1e-12) {
  console.error(`MISMATCH: base return ${base}, boost return ${boost}; expected 0.96 and 1.02 over ${rolls} rolls`);
  process.exit(1);
}
// The screens pay whole units for a 100-unit stake, so the rounded payouts must give the same figure at that stake.
const roundedBoost = counts.reduce((sum, n, k) => sum + n * (k === 0 ? 0 : returnFor(100, k, BOOST_PROFIT)), 0) / (rolls * 100);
if (Math.abs(roundedBoost - 1.02) > 1e-12) {
  console.error(`MISMATCH: rounded boost return ${roundedBoost}, expected 1.02`);
  process.exit(1);
}

const pct = (x) => (x * 100).toFixed(4) + '%';
console.log(`Chuck-a-luck return: ${pct(base)} over ${rolls} rolls`);
console.log(`chances: no match ${(counts[0] / rolls * 100).toFixed(2)}%, one ${(counts[1] / rolls * 100).toFixed(2)}%, two ${(counts[2] / rolls * 100).toFixed(2)}%, three ${(counts[3] / rolls * 100).toFixed(3)}%`);
console.log(`Chuck-a-luck Boost return: ${pct(boost)} (two matches 2.88 to 1, three matches 11.12 to 1)`);
