// Exact check of Lattice Walk: enumerates all 2^10 = 1,024 flip strings, walks each (right on a 0, down on a 1, stopping at the bottom row or the last column of the 6 by 6 grid) and adds up what
// the exit pays. Independent checks, without walking: (1) the counts agree with lattice-path counting: an exit on the bottom row at column c (c = 0..4) is reached by C(4+c, c) paths through the
// interior followed by a final down step, each path of length 5 + c, leaving 2^(10 - 5 - c) strings for the unused flips; the right edge is the mirror image, so each distance k has 2 x C(4+k, k) x 2^(5-k)
// strings: 64, 160, 240, 280, 280; (2) the counts add up to 1,024, and the far corner is never an exit; (3) every walk has between 5 and 9 steps and its cells are a connected right-or-down path; (4) the lit
// cell is exactly the exit. The rule and the pays come from js/games/latticewalk-math.js, the code the game runs.
import { N, ROLLS, HANDS, COUNTS, PAYS, BOOST_PAYS, WILD_PAYS, BOOST_WILD_PAYS, handOf, walkOf, exitOf, scoringAt, returnFor } from '../js/games/latticewalk-math.js';

const count = Array(HANDS.length).fill(0);
let n = 0, back = 0, boostBack = 0, wildBack = 0, boostWildBack = 0, walkOk = true, cornerHit = false;
for (let id = 0; id < ROLLS; id++) {
  n++;
  const w = walkOf(id);
  const [r, c] = exitOf(id);
  if (r === N - 1 && c === N - 1) cornerHit = true;
  if (w.length < 6 || w.length > 10) walkOk = false;
  for (let i = 1; i < w.length; i++) { const dr = w[i][0] - w[i - 1][0], dc = w[i][1] - w[i - 1][1]; if (!((dr === 1 && dc === 0) || (dr === 0 && dc === 1))) walkOk = false; }
  if (!(r === N - 1 || c === N - 1)) walkOk = false;
  const lit = scoringAt(id);
  if (lit.length !== 1 || lit[0] !== r * N + c) walkOk = false;
  count[handOf(id)]++;
  back += returnFor(100, id, PAYS);
  boostBack += returnFor(100, id, BOOST_PAYS);
  wildBack += returnFor(100, id, WILD_PAYS);
  boostWildBack += returnFor(100, id, BOOST_WILD_PAYS);
}
const choose = (a, b) => { let x = 1n; for (let k = 1; k <= b; k++) x = (x * BigInt(a - b + k)) / BigInt(k); return x; };
const byPaths = [0, 1, 2, 3, 4].map((k) => 2n * choose(4 + k, k) * 2n ** BigInt(5 - k));
const mnOk = byPaths.every((w, k) => w === BigInt(COUNTS[k])) && byPaths.reduce((a, b) => a + b, 0n) === 1024n && !cornerHit;
const okCount = n === ROLLS && count.every((c, k) => c === COUNTS[k]) && mnOk && walkOk;
console.log(`flip strings: ${n}; by exit (${HANDS.join(' | ')}): ${count.join(', ')} (${okCount ? 'match the lattice-path counts 2 x C(4+k,k) x 2^(5-k); the far corner is never an exit; every walk is a connected right-or-down path; the lit cell is the exit' : 'MISMATCH'})`);
console.log(`Lattice Walk return: ${((back / 100 / n) * 100).toFixed(4)}%  (exact over all ${n} flip strings; pays ${PAYS.join(', ')})`);
console.log(`Lattice Walk Boost return: ${((boostBack / 100 / n) * 100).toFixed(4)}%  (exact; pays ${BOOST_PAYS.join(', ')})`);
console.log(`Lattice Walk Wild return: ${((wildBack / 100 / n) * 100).toFixed(4)}%  (exact; pays ${WILD_PAYS.join(', ')})`);
console.log(`Lattice Walk Boost Wild return: ${((boostWildBack / 100 / n) * 100).toFixed(4)}%  (exact; pays ${BOOST_WILD_PAYS.join(', ')})`);
if (!okCount || back !== n * 96 || boostBack !== n * 102 || wildBack !== back || boostWildBack !== boostBack) process.exit(1);
