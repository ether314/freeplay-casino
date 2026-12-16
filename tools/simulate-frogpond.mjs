// Exact check of Frog Pond: for each pad a bet is taken on (1, 2, 6, 7, 8) and each of the 16 equally likely hop sequences (four hops of one or two pads), adds up what the pad pays. Every pad must return exactly 96.0000%
// (Boost 102.0000%). Independent checks, without the game's helpers: (1) the sequences landing on each of the pads 1 to 8 are counted again below by walking every sequence, and must be 8, 12, 10, 11, 10, 8, 4, 1;
// (2) the same counts come from a recurrence on the number of ways to reach pad k with j hops; (3) exactly the pads whose count divides 15.36 x 100 (hundredths) are offered: 1, 2, 6, 7, 8, and pad x count = 15.36
// (Boost 16.32). The rule and the pays come from js/games/frogpond-math.js, the code the game runs.
import { SEQUENCES, PADS, OFFERED, COUNTS, PAYS, BOOST_PAYS, returnFor } from '../js/games/frogpond-math.js';

let ok = true;
const walk = Array(PADS + 1).fill(0);
for (let n = 0; n < SEQUENCES; n++) {
  let s = 0; const seen = new Set();
  for (let i = 0; i < 4; i++) { s += ((n >> i) & 1) + 1; seen.add(s); }
  for (const k of seen) walk[k]++;
}
// ways[j][k]: sequences of j hops whose running total hits k exactly (count them by who hits k at hop j), then sum over j
const reach = Array.from({ length: 5 }, () => Array(PADS + 3).fill(0n));
reach[0][0] = 1n;
for (let j = 1; j <= 4; j++) for (let k = 1; k <= PADS; k++) reach[j][k] = reach[j - 1][k - 1] + (k >= 2 ? reach[j - 1][k - 2] : 0n);
// a sequence of 4 hops that hits k at hop j continues freely: 2^(4-j) completions, and it hits k only once (the total only grows)
const byRec = Array(PADS + 1).fill(0n);
for (let k = 1; k <= PADS; k++) for (let j = 1; j <= 4; j++) byRec[k] += reach[j][k] * 2n ** BigInt(4 - j);
for (let k = 1; k <= PADS; k++) if (BigInt(walk[k]) !== byRec[k]) ok = false;
const offered = [];
for (let k = 1; k <= PADS; k++) if ((1536 * 1) % walk[k] === 0) offered.push(k);
if (offered.join() !== OFFERED.join() || OFFERED.some((k, i) => walk[k] !== COUNTS[i])) ok = false;
const rows = [];
for (let i = 0; i < OFFERED.length; i++) {
  let calm = 0, boost = 0;
  for (let n = 0; n < SEQUENCES; n++) { calm += returnFor(100, n, i, PAYS); boost += returnFor(100, n, i, BOOST_PAYS); }
  if (Math.round(PAYS[i] * COUNTS[i] * 100) !== 1536 || Math.round(BOOST_PAYS[i] * COUNTS[i] * 100) !== 1632) ok = false;
  if (calm !== SEQUENCES * 96 || boost !== SEQUENCES * 102) ok = false;
  rows.push(`pad ${OFFERED[i]}: landed on in ${COUNTS[i]} of 16; return ${(calm / 16).toFixed(4)}%, Boost ${(boost / 16).toFixed(4)}% (pays ${PAYS[i]}x, ${BOOST_PAYS[i]}x)`);
}
console.log(`landings on pads 1 to 8: ${walk.slice(1).join(', ')}; offered pads ${offered.join(', ')}: ${ok ? 'match the recurrence; pay x landings = 15.36 (Boost 16.32)' : 'MISMATCH'}`);
rows.forEach((r) => console.log(r));
if (!ok) process.exit(1);
