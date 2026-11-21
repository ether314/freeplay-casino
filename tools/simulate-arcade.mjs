// Checks the arcade games: recomputes each exact return from its table, then cross-checks it by Monte Carlo using the
// very same draw functions the browser uses, and asserts the card and wheel layouts agree with their draws.
//   node tools/simulate-arcade.mjs [draws]
import * as plinko from '../js/games/plinko-math.js';
import * as wheel from '../js/games/wheel-math.js';
import * as scratch from '../js/games/scratch-math.js';

const draws = Number(process.argv[2]) || 3_000_000;
const randInt = (n) => Math.floor(Math.random() * n);
const pct = (v, d = 2) => (100 * v).toFixed(d) + '%';
const bet = 100;
let failed = 0;
const check = (ok, msg) => {
  if (!ok) {
    failed++;
    console.log('  FAIL: ' + msg);
  }
};

function monte(label, exact, hitAbove, drawFn) {
  let paid = 0;
  let above = 0;
  let sumSq = 0;
  for (let i = 0; i < draws; i++) {
    const t = drawFn();
    paid += t;
    sumSq += t * t;
    if (t > bet) above++;
  }
  const mean = paid / draws / bet;
  const sd = Math.sqrt(sumSq / draws / bet / bet - mean * mean);
  const se = sd / Math.sqrt(draws);
  const ok = Math.abs(mean - exact) < 4 * se + 0.0005; // a few standard errors, plus rounding of payouts to whole units
  console.log(`${label.padEnd(16)} exact ${pct(exact)}  simulated ${pct(mean)} (+/- ${pct(2 * se)})  SD ${sd.toFixed(2)}x  returns more than the bet: ${pct(hitAbove)} (sim ${pct(above / draws)})`);
  check(ok, `${label} simulated return is not within noise of the exact return`);
}

console.log(`draws per game: ${draws.toLocaleString()}\n`);

for (const rows of plinko.ROWS) {
  for (const risk of plinko.RISKS) {
    const t = plinko.table(rows, risk);
    check(t.length === rows + 1, `plinko ${rows}-${risk} has ${t.length} slots`);
    check(t.every((m, k) => m === t[rows - k]), `plinko ${rows}-${risk} is not symmetric`);
    monte(`plinko ${rows} ${risk}`, plinko.rtp(rows, risk), plinko.winShare(rows, risk), () => plinko.drop(rows, risk, bet, randInt).total);
  }
}

monte('fortune wheel', wheel.rtp(), wheel.winShare(), () => wheel.spin(bet, randInt).total);
check(wheel.WEDGES.length === 32, 'wheel must have 32 wedges');
check(Math.abs(wheel.rtp() - 31 / 32) < 1e-12, 'wheel exact return should be 31/32');

monte('gem scratch', scratch.rtp(), scratch.PRIZES.filter((p) => p.m > 1).reduce((s, p) => s + p.w, 0) / scratch.TOTAL_WEIGHT, () => scratch.draw(bet, randInt).total);
check(scratch.PRIZES.reduce((s, p) => s + p.w, 0) <= scratch.TOTAL_WEIGHT, 'scratch weights exceed the total');

// Every card must show exactly what was drawn: a win has the prize three times and no other tier three times; a loss has no triple.
let wins = 0;
for (let i = 0; i < 400_000; i++) {
  const c = scratch.draw(bet, randInt);
  const counts = {};
  for (const v of c.grid) counts[v] = (counts[v] || 0) + 1;
  const triples = Object.entries(counts).filter(([, n]) => n >= 3);
  if (c.m === 0) {
    check(triples.length === 0, 'a losing card shows a triple');
  } else {
    wins++;
    check(triples.length === 1 && Number(triples[0][0]) === c.m && triples[0][1] === 3, 'a winning card does not show exactly one triple of its prize');
    check(c.hits.length === 3 && c.hits.every((i) => c.grid[i] === c.m), 'winning cells do not match the prize');
  }
  check(c.grid.length === 9 && c.grid.every((v) => v > 0), 'card grid is malformed');
  if (failed > 5) break;
}
console.log(`\ncard layouts checked over 400,000 cards (${wins.toLocaleString()} winners)`);
console.log(failed ? `\n${failed} check(s) FAILED` : '\nall checks passed');
process.exit(failed ? 1 : 0);
