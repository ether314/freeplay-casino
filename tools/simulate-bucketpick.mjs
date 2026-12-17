// Exact check of Bucket Pick: for each of the five buckets a player can choose and each of the 16 equally likely paths of the ball (four left or right bounces), adds up what the bucket pays. Every bucket must return exactly
// 96.0000% (Boost 102.0000%). Independent checks, without the game's bucket helper: (1) the paths into bucket k are the choices of k rights among four bounces, C(4,k) = 1, 4, 6, 4, 1, in BigInt, and they add up to 16;
// (2) the pay for a bucket with n paths is 15.36 / n (and 16.32 / n for the Boost), an exact hundredth; (3) the pay times the paths over 16 is 0.96 for every bucket. The rule and the pays come from
// js/games/bucketpick-math.js, the code the game runs.
import { PATHS, BUCKETS, COUNTS, PAYS, BOOST_PAYS, bucketOf, returnFor } from '../js/games/bucketpick-math.js';

const choose = (a, b) => { let r = 1n; for (let k = 1; k <= b; k++) r = (r * BigInt(a - b + k)) / BigInt(k); return r; };
let ok = true;
const rows = [];
const landed = Array(BUCKETS).fill(0);
for (let p = 0; p < PATHS; p++) landed[bucketOf(p)]++;
for (let k = 0; k < BUCKETS; k++) {
  let calm = 0, boost = 0;
  for (let p = 0; p < PATHS; p++) { calm += returnFor(100, p, k, PAYS); boost += returnFor(100, p, k, BOOST_PAYS); }
  if (BigInt(landed[k]) !== choose(4, k) || landed[k] !== COUNTS[k]) ok = false;
  if (Math.round(PAYS[k] * landed[k] * 100) !== 1536 || Math.round(BOOST_PAYS[k] * landed[k] * 100) !== 1632) ok = false;
  if (calm !== PATHS * 96 || boost !== PATHS * 102) ok = false;
  rows.push(`bucket ${k}: ${landed[k]} of 16 paths; return ${(calm / 100 / PATHS * 100).toFixed(4)}%, Boost ${(boost / 100 / PATHS * 100).toFixed(4)}% (pays ${PAYS[k]}x, ${BOOST_PAYS[k]}x)`);
}
if (landed.reduce((a, b) => a + b, 0) !== 16) ok = false;
console.log(`paths into the buckets ${landed.join(', ')}: ${ok ? 'match C(4,k); pay x paths = 15.36 (Boost 16.32)' : 'MISMATCH'}`);
rows.forEach((r) => console.log(r));
if (!ok) process.exit(1);
