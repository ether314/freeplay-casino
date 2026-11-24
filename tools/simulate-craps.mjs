// Exact check of the pass line. The chance of winning is worked out from the number of ways to roll each total with two
// dice (out of 36): 8/36 win on the come-out (7 or 11), 4/36 lose on it (2, 3 or 12), and each point p (4, 5, 6, 8, 9, 10)
// is won with probability w(p) / (w(p) + w(7)) once it is set, where w(7) = 6. Then 1,000,000 rounds are played through the
// same rules as the table, as a cross-check.
// Usage: node tools/simulate-craps.mjs
import { playRound, PASS_LINE_RETURN, BOOST_PASS_LINE_RETURN } from '../js/games/craps-rules.js';

const WAYS = { 2: 1, 3: 2, 4: 3, 5: 4, 6: 5, 7: 6, 8: 5, 9: 4, 10: 3, 11: 2, 12: 1 };
const pct = (x) => (x * 100).toFixed(4) + '%';

let pWin = (WAYS[7] + WAYS[11]) / 36;
for (const p of [4, 5, 6, 8, 9, 10]) {
  const pPoint = WAYS[p] / 36;
  pWin += pPoint * (WAYS[p] / (WAYS[p] + WAYS[7]));
}
console.log(`Chance of winning the pass line (exact): ${pWin.toFixed(10)}  (= 244/495 = ${(244 / 495).toFixed(10)})`);
console.log(`Return (pays 1 to 1): ${pct(pWin * PASS_LINE_RETURN)}  house edge ${pct(1 - pWin * PASS_LINE_RETURN)}`);
console.log(`Craps Boost return (pays 1.07 to 1): ${pct(pWin * BOOST_PASS_LINE_RETURN)}`);

const N = 1_000_000;
const die = () => Math.floor(Math.random() * 6) + 1;
let wins = 0;
for (let i = 0; i < N; i++) if (playRound(() => [die(), die()]).result === 'win') wins++;
const simWin = wins / N;
console.log(`Monte Carlo (${N.toLocaleString('en-US')} rounds): win ${pct(simWin)}, gap ${((simWin - pWin) * 100).toFixed(3)} points`);
if (Math.abs(simWin - pWin) > 0.002) {
  console.error('MISMATCH: the simulation disagrees with the exact odds');
  process.exit(1);
}
