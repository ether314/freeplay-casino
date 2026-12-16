// Exact check of Sealed Bid: for each bid on offer (2, 3, 5) and each of the 6 equally likely house ranks, adds up what the bid pays: a win pays the table, a tie returns the stake, a loss nothing. Every bid must return exactly
// 96.0000% (Boost 102.0000%). Independent checks, without the game's helpers: (1) wins and ties are counted again below by comparing ranks (b - 1 wins and 1 tie for every bid b from 2 to 6); (2) the pay solves
// wins x pay + ties x 1 = 0.96 x 6 (Boost 1.02 x 6): pay = 4.76 / (b - 1) (Boost 5.12 / (b - 1)); (3) the bids on offer are exactly those for which this pay is a whole number of hundredths: 2, 3 and 5 (of 2 to 6).
// The rule and the pays come from js/games/sealedbid-math.js, the code the game runs.
import { RANKS, BIDS, PAYS, BOOST_PAYS, returnFor, resultOf } from '../js/games/sealedbid-math.js';

let ok = true;
const offered = [];
for (let b = 2; b <= 6; b++) {
  const wins = b - 1;
  if ((476 * 1) % wins === 0 && (512 * 1) % wins === 0) offered.push(b);
}
if (offered.join() !== BIDS.join()) ok = false;
const rows = [];
for (let i = 0; i < BIDS.length; i++) {
  const b = BIDS[i];
  let w = 0, t = 0, calm = 0, boost = 0;
  for (let h = 1; h <= RANKS; h++) { if (b > h) w++; else if (b === h) t++; }
  for (let n = 0; n < RANKS; n++) { calm += returnFor(100, i, n, PAYS); boost += returnFor(100, i, n, BOOST_PAYS); if (resultOf(i, n) === 'win' !== (b > n + 1)) ok = false; }
  if (w !== b - 1 || t !== 1) ok = false;
  if (Math.round(PAYS[i] * 100 * w + 100 * t) !== 96 * RANKS || Math.round(BOOST_PAYS[i] * 100 * w + 100 * t) !== 102 * RANKS) ok = false;
  if (calm !== RANKS * 96 || boost !== RANKS * 102) ok = false;
  rows.push(`bid ${b}: ${w} wins and ${t} tie of 6; return ${(calm / 6).toFixed(4)}%, Boost ${(boost / 6).toFixed(4)}% (pays ${PAYS[i]}x, ${BOOST_PAYS[i]}x; a tie returns the stake)`);
}
console.log(`bids offered ${offered.join(', ')} of 2 to 6: ${ok ? 'each returns 96.0000% (Boost 102.0000%)' : 'MISMATCH'}`);
rows.forEach((r) => console.log(r));
if (!ok) process.exit(1);
