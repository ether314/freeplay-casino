// Exact check of the Sic Bo bets. All 216 outcomes of three dice are equally likely; the return on each bet is the average
// multiplier over those outcomes (js/games/sicbo-rules.js), counting the stake back.
// Usage: node tools/simulate-sicbo.mjs
import { multiplier, BETS } from '../js/games/sicbo-rules.js';

const pct = (x) => (x * 100).toFixed(4) + '%';
const outcomes = [];
for (let a = 1; a <= 6; a++) for (let b = 1; b <= 6; b++) for (let c = 1; c <= 6; c++) outcomes.push([a, b, c]);
console.log(`Outcomes: ${outcomes.length} (three dice, all equally likely)`);
let worst = Infinity;
let best = -Infinity;
for (const bet of BETS) {
  const back = outcomes.reduce((s, d) => s + multiplier(bet, d), 0) / outcomes.length;
  const wins = outcomes.filter((d) => multiplier(bet, d) > 0).length / outcomes.length;
  const label = typeof bet === 'number' ? `single ${bet}` : bet;
  console.log(`${label.padEnd(9)} win chance ${pct(wins).padStart(9)}   return ${pct(back)}`);
  worst = Math.min(worst, back);
  best = Math.max(best, back);
}
console.log(`Small and big: ${pct(outcomes.reduce((s, d) => s + multiplier('small', d), 0) / 216)} (exact, 105/216 each; a triple loses both)`);
console.log(`Single numbers: ${pct(outcomes.reduce((s, d) => s + multiplier(1, d), 0) / 216)} (exact, 199/216)`);
console.log(`Lowest and highest return across these bets: ${pct(worst)} and ${pct(best)}`);
// The 'small' and 'big' bets must match each other exactly.
const sm = outcomes.reduce((s, d) => s + multiplier('small', d), 0);
const bg = outcomes.reduce((s, d) => s + multiplier('big', d), 0);
if (sm !== bg || sm !== 210) {
  console.error(`MISMATCH: small ${sm}, big ${bg}, expected 210 each (105 outcomes x 2)`);
  process.exit(1);
}
