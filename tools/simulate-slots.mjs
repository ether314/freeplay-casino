// Monte Carlo RTP check for the slot math:  node tools/simulate-slots.mjs [spins]
import { STRIP_LENGTH, gridAt, evaluate } from '../js/games/slots-math.js';

const spins = Number(process.argv[2]) || 5_000_000;
const bet = 10; // 10 lines x 1
let paid = 0;
let paidScatter = 0;
let hits = 0;
let biggest = 0;
const buckets = { '0x': 0, '<1x': 0, '1-5x': 0, '5-20x': 0, '20-100x': 0, '100x+': 0 };

for (let i = 0; i < spins; i++) {
  const stops = [0, 0, 0, 0, 0].map(() => Math.floor(Math.random() * STRIP_LENGTH));
  const { total, wins } = evaluate(gridAt(stops), bet);
  paid += total;
  for (const w of wins) if (w.type === 'scatter') paidScatter += w.amount;
  if (total > 0) hits++;
  biggest = Math.max(biggest, total / bet);
  const x = total / bet;
  if (x === 0) buckets['0x']++;
  else if (x < 1) buckets['<1x']++;
  else if (x < 5) buckets['1-5x']++;
  else if (x < 20) buckets['5-20x']++;
  else if (x < 100) buckets['20-100x']++;
  else buckets['100x+']++;
}

const pct = (n) => ((100 * n) / spins).toFixed(2) + '%';
console.log(`spins            ${spins.toLocaleString()}`);
console.log(`RTP              ${((100 * paid) / (spins * bet)).toFixed(2)}%  (scatter share ${((100 * paidScatter) / (spins * bet)).toFixed(2)}%)`);
console.log(`hit frequency    ${pct(hits)}`);
console.log(`biggest win      ${biggest.toFixed(0)}x total bet`);
for (const [k, v] of Object.entries(buckets)) console.log(`  ${k.padEnd(8)} ${pct(v)}`);
