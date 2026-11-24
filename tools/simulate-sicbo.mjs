// Exact check of the Sic Bo bets. All 216 outcomes of three dice are equally likely; the return on each bet is the average
// multiplier over those outcomes (js/games/sicbo-rules.js), counting the stake back. Both pay tables are checked: the base
// (BASE_PAYS) and the boost (BOOST_PAYS: Small and Big 1.10 to 1, a single number 1.20 to 1 for each die that shows it).
// Usage: node tools/simulate-sicbo.mjs
import { multiplier, BETS, BASE_PAYS, BOOST_PAYS } from '../js/games/sicbo-rules.js';

const pct = (x) => (x * 100).toFixed(4) + '%';
const outcomes = [];
for (let a = 1; a <= 6; a++) for (let b = 1; b <= 6; b++) for (let c = 1; c <= 6; c++) outcomes.push([a, b, c]);
console.log(`Outcomes: ${outcomes.length} (three dice, all equally likely)`);

const returnOf = (bet, pays) => outcomes.reduce((s, d) => s + multiplier(bet, d, pays), 0) / outcomes.length;
for (const [name, pays] of [['Sic Bo', BASE_PAYS], ['Sic Bo Boost', BOOST_PAYS]]) {
  let worst = Infinity;
  let best = -Infinity;
  for (const bet of BETS) {
    const back = returnOf(bet, pays);
    const wins = outcomes.filter((d) => multiplier(bet, d, pays) > 0).length / outcomes.length;
    const label = typeof bet === 'number' ? `single ${bet}` : bet;
    console.log(`${name} ${label.padEnd(9)} win chance ${pct(wins).padStart(9)}   return ${pct(back)}`);
    worst = Math.min(worst, back);
    best = Math.max(best, back);
  }
  console.log(`${name}: lowest return ${pct(worst)}, highest ${pct(best)}`);
}
// The 'small' and 'big' bets must match each other exactly, and both must see 105 winning outcomes each (210 in total).
const sm = outcomes.reduce((s, d) => s + multiplier('small', d), 0);
const bg = outcomes.reduce((s, d) => s + multiplier('big', d), 0);
if (sm !== bg || sm !== 210) {
  console.error(`MISMATCH: small ${sm}, big ${bg}, expected 210 each (105 outcomes x 2)`);
  process.exit(1);
}
