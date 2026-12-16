// Exact check of Track Pick: for each of the three runners a person can choose and each of the 400 equally likely outcomes (three wheels of 5, 8 and 10 sectors), adds up what the choice pays. Every choice must return exactly
// 96.0000% (Boost 102.0000%). Independent checks, without the game's helpers: (1) the outright wins are counted again below by three nested loops and must be 30, 120, 200 with 50 photo finishes; (2) the same counts come from
// closed forms in BigInt: a runner on v steps wins outright when each rival is strictly below v, so its wins are the sum over v of the product of the rivals' counts of distances below v; (3) the pay is 384 / w (Boost 408 / w), an exact hundredth, and pay x w = 384.
// The rule and the pays come from js/games/trackpick-math.js, the code the game runs.
import { OUTCOMES, RUNNERS, COUNTS, PAYS, BOOST_PAYS, winnerOf, returnFor } from '../js/games/trackpick-math.js';

let ok = true;
const won = [0, 0, 0];
let photo = 0;
for (let a = 0; a < 5; a++) for (let b = 0; b < 8; b++) for (let c = 0; c < 10; c++) {
  const m = Math.max(a, b, c);
  const at = [a, b, c].filter((x) => x === m).length;
  if (at > 1) photo++; else won[[a, b, c].indexOf(m)]++;
}
// closed forms: the runner with v steps wins outright when each rival is strictly below v
const cnt = (size, v) => BigInt(Math.max(0, Math.min(size, v)));
const form = [0n, 0n, 0n];
for (let v = 0; v < 10; v++) {
  if (v < 5) form[0] += cnt(8, v) * cnt(10, v);
  if (v < 8) form[1] += cnt(5, v) * cnt(10, v);
  form[2] += cnt(5, v) * cnt(8, v);
}
for (let k = 0; k < RUNNERS; k++) if (form[k] !== BigInt(won[k])) ok = false;
if (won.reduce((a, b) => a + b, 0) + photo !== 400 || photo !== 50) ok = false;
const rows = [];
const landed = [0, 0, 0];
for (let n = 0; n < OUTCOMES; n++) { const w = winnerOf(n); if (w >= 0) landed[w]++; }
for (let k = 0; k < RUNNERS; k++) {
  let calm = 0, boost = 0;
  for (let n = 0; n < OUTCOMES; n++) { calm += returnFor(100, n, k, PAYS); boost += returnFor(100, n, k, BOOST_PAYS); }
  if (landed[k] !== won[k] || landed[k] !== COUNTS[k]) ok = false;
  if (Math.round(PAYS[k] * landed[k] * 100) !== 38400 || Math.round(BOOST_PAYS[k] * landed[k] * 100) !== 40800) ok = false;
  if (calm !== OUTCOMES * 96 || boost !== OUTCOMES * 102) ok = false;
  rows.push(`runner ${k}: wins ${landed[k]} of 400; return ${(calm / 100 / OUTCOMES * 100).toFixed(4)}%, Boost ${(boost / 100 / OUTCOMES * 100).toFixed(4)}% (pays ${PAYS[k]}x, ${BOOST_PAYS[k]}x)`);
}
console.log(`outright wins ${landed.join(', ')} and ${photo} photo finishes of 400: ${ok ? 'match the rule and the closed forms; pay x wins = 384 (Boost 408)' : 'MISMATCH'}`);
rows.forEach((r) => console.log(r));
if (!ok) process.exit(1);
