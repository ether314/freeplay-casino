// Monte Carlo RTP check for Gem Rush, including Star Free Spins:  node tools/simulate-slots.mjs [spins]
// (Vault Rush has its own check: node tools/simulate-holdwin.mjs)
import { STRIP_LENGTH, gridAt, evaluate, starCount } from '../js/games/gem-math.js';
import { runFreeSpins } from '../js/games/freespins-math.js';

const spins = Number(process.argv[2]) || 10_000_000;
const bet = 10; // 10 lines x 1
const randInt = (n) => Math.floor(Math.random() * n);
const math = { gridAt, STRIP_LENGTH, evaluate, starCount };

let paidLines = 0;
let paidScatter = 0;
let paidFS = 0;
let sumSq = 0;
let baseHits = 0;
let anyHits = 0;
let triggers = 0;
let fsSpinsPlayed = 0;
let biggest = 0;
const byStars = { 3: { n: 0, paid: 0 }, 4: { n: 0, paid: 0 }, 5: { n: 0, paid: 0 } };
const buckets = { '0x': 0, '<1x': 0, '1-5x': 0, '5-20x': 0, '20-100x': 0, '100x+': 0 };

for (let i = 0; i < spins; i++) {
  const grid = gridAt([0, 0, 0, 0, 0].map(() => randInt(STRIP_LENGTH)));
  const { total, wins } = evaluate(grid, bet);
  let round = total;
  for (const w of wins) {
    if (w.type === 'scatter') paidScatter += w.amount;
    else paidLines += w.amount;
  }
  if (total > 0) baseHits++;
  const n = starCount(grid);
  if (n >= 3) {
    const fs = runFreeSpins(n, bet, math, randInt);
    triggers++;
    fsSpinsPlayed += fs.spins.length;
    paidFS += fs.total;
    round += fs.total;
    const b = byStars[Math.min(5, n)];
    b.n++;
    b.paid += fs.total;
  }
  if (round > 0) anyHits++;
  sumSq += round * round;
  biggest = Math.max(biggest, round / bet);
  const x = round / bet;
  if (x === 0) buckets['0x']++;
  else if (x < 1) buckets['<1x']++;
  else if (x < 5) buckets['1-5x']++;
  else if (x < 20) buckets['5-20x']++;
  else if (x < 100) buckets['20-100x']++;
  else buckets['100x+']++;
}

const paid = paidLines + paidScatter + paidFS;
const mean = paid / spins / bet;
const sd = Math.sqrt(sumSq / spins / bet / bet - mean * mean);
const se = sd / Math.sqrt(spins);
const pct = (v, d = 2) => ((100 * v) / (spins * bet)).toFixed(d) + '%';
const frac = (n) => ((100 * n) / spins).toFixed(2) + '%';
console.log(`spins            ${spins.toLocaleString()}`);
console.log(`RTP              ${(100 * mean).toFixed(2)}%  (+/- ${(200 * se).toFixed(2)}% at 95%)   per-round SD ${sd.toFixed(2)}x bet`);
console.log(`  lines          ${pct(paidLines)}`);
console.log(`  star scatter   ${pct(paidScatter)}`);
console.log(`  free spins     ${pct(paidFS)}`);
console.log(`hit frequency    ${frac(anyHits)} of rounds pay something (${frac(baseHits)} on the base spin alone)`);
console.log(`free spins       1 in ${(spins / triggers).toFixed(0)} spins, avg ${(fsSpinsPlayed / triggers).toFixed(1)} spins, avg pay ${(paidFS / triggers / bet).toFixed(1)}x bet`);
for (const k of [3, 4, 5]) {
  const b = byStars[k];
  if (b.n) console.log(`  ${k}+ stars      1 in ${(spins / b.n).toFixed(0)}, avg feature pay ${(b.paid / b.n / bet).toFixed(1)}x bet`);
}
console.log(`biggest round    ${biggest.toFixed(0)}x total bet`);
for (const [k, v] of Object.entries(buckets)) console.log(`  ${k.padEnd(8)} ${frac(v)}`);
