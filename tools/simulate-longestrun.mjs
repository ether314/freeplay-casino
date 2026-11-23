// Exact check of Longest Run: enumerates all 2^4 = 16 flips of four fair coins. The rule and returns come from
// js/games/longestrun-math.js, the same code the game uses.
import { FLIPS, longestRun, returnFor, RETURN, BOOST_RETURN } from '../js/games/longestrun-math.js';

let flips = 0;
let back = 0;
let backBoost = 0;
const byRun = [0, 0, 0, 0, 0];
for (let bits = 0; bits < 1 << FLIPS; bits++) {
  flips++;
  const seq = Array.from({ length: FLIPS }, (_, i) => Boolean(bits & (1 << i)));
  const run = longestRun(seq);
  byRun[run]++;
  back += returnFor(100, run); // stake of 100 units
  backBoost += returnFor(100, run, BOOST_RETURN);
}
console.log(`flips: ${flips}; longest run 0 / 1 / 2 / 3 / 4: ${byRun.join(' / ')}`);
console.log(`Longest Run return: ${((back / 100 / flips) * 100).toFixed(4)}%  (pays ${Object.entries(RETURN).map(([r, m]) => `${r} in a row ${m}×`).join(', ')})`);
console.log(`Longest Run Boost return: ${((backBoost / 100 / flips) * 100).toFixed(4)}%  (pays ${Object.entries(BOOST_RETURN).map(([r, m]) => `${r} in a row ${m}×`).join(', ')})`);
