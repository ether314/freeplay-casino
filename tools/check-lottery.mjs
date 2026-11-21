// Checks Lucky Numbers (js/games/lottery-rules.js). The chance of matching exactly k of six picks, out of 49, is
// C(6,k) * C(43,6-k) / C(49,6) (the hypergeometric formula). This checks the formula against a Monte Carlo run of the same
// draw rule, and that the eight odds add up to one.
// Usage: node tools/check-lottery.mjs
import { drawBalls, matchCount, oddsOfMatches, POOL, PICKS } from '../js/games/lottery-rules.js';

let seed = 99991;
const random = () => {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return seed / 2 ** 32;
};

const N = 2_000_000;
const picks = [1, 2, 3, 4, 5, 6];
const counts = new Array(PICKS + 1).fill(0);
for (let i = 0; i < N; i++) counts[matchCount(picks, drawBalls(random))]++;

let sum = 0;
let failures = 0;
console.log(`Pool ${POOL}, picks ${PICKS}; ${N.toLocaleString('en-US')} draws checked against the formula`);
for (let k = 0; k <= PICKS; k++) {
  const exact = oddsOfMatches(k);
  sum += exact;
  const sim = counts[k] / N;
  // A 2-million-draw run cannot resolve the rare outcomes (5 and 6 matches), so the tolerance is 0.05 points absolute. That
  // means the rare rows are not checked by simulation: they rest on the formula and on the sum-to-one check below.
  const ok = Math.abs(sim - exact) < 0.0005 || Math.abs(sim - exact) / Math.max(exact, 1e-9) < 0.05;
  if (!ok) failures++;
  const oneIn = exact > 0 ? Math.round(1 / exact).toLocaleString('en-US') : 'never';
  console.log(`${k} matches: exact ${(exact * 100).toFixed(6).padStart(10)}%  simulated ${(sim * 100).toFixed(4).padStart(9)}%  (1 in ${oneIn})${ok ? '' : '  <-- FAIL'}`);
}
console.log(`Sum of the eight chances: ${sum.toFixed(12)} (must be 1)`);
if (Math.abs(sum - 1) > 1e-9) failures++;
if (failures) {
  console.error(`FAILED: ${failures}`);
  process.exit(1);
}
