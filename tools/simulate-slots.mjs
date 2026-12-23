// RTP of the slot math through the game's own evaluate() (simulate-slots-exact.mjs scores with its own copy of the rules):
//   node tools/simulate-slots.mjs          every reel stop, about 80 seconds; exits 1 unless the default paytable returns 99.0000%
//   node tools/simulate-slots.mjs 2000000  a quick random sample of that many spins (no pass or fail)
import { STRIP_LENGTH, gridAt, evaluate } from '../js/games/slots-math.js';

const sample = Number(process.argv[2]) || 0;
const spins = sample || STRIP_LENGTH ** 5;
const bet = 10; // 10 lines x 1
let paid = 0;
let paidScatter = 0;
let hits = 0;
let biggest = 0;
const buckets = { '0x': 0, '<1x': 0, '1-5x': 0, '5-20x': 0, '20-100x': 0, '100x+': 0 };

for (let i = 0; i < spins; i++) {
  // without a sample size, i counts through every combination of the five stops in base STRIP_LENGTH
  let rest = i;
  const stops = [0, 0, 0, 0, 0].map(() => {
    if (sample) return Math.floor(Math.random() * STRIP_LENGTH);
    const stop = rest % STRIP_LENGTH;
    rest = Math.floor(rest / STRIP_LENGTH);
    return stop;
  });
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
const rtp = ((100 * paid) / (spins * bet)).toFixed(4);
console.log(`spins            ${spins.toLocaleString()}${sample ? ' (random sample)' : ' (every reel stop)'}`);
console.log(`RTP              ${rtp}%  (scatter share ${((100 * paidScatter) / (spins * bet)).toFixed(2)}%)`);
console.log(`hit frequency    ${pct(hits)}`);
console.log(`biggest win      ${biggest.toFixed(0)}x total bet`);
for (const [k, v] of Object.entries(buckets)) console.log(`  ${k.padEnd(8)} ${pct(v)}`);
if (!sample && rtp !== '99.0000') {
  console.error(`FAIL: the game's pay code returns ${rtp}%, not the stated 99.0000%`);
  process.exit(1);
}
