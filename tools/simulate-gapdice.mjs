// Exact check of Gap Dice: enumerates all 6^4 = 1,296 rolls of four dice, sorts each and finds the biggest gap between neighbors, then adds up what each roll pays. Independent checks: (1) the counts
// agree with a count over the 126 sorted multisets of four faces (a <= b <= c <= d), each weighted by its 4!/(product of the repeat counts!) orderings, in BigInt, without enumerating rolls; (2) the lit dice
// are exactly the dice showing a face on either side of the first biggest gap (all four when the gap is 0). The rule and the pays come from js/games/gapdice-math.js, the code the game runs.
import { ROLLS, HANDS, COUNTS, PAYS, BOOST_PAYS, WILD_PAYS, BOOST_WILD_PAYS, handOf, rollOf, scoringAt, returnFor, gapOf } from '../js/games/gapdice-math.js';

const count = Array(HANDS.length).fill(0);
let n = 0, back = 0, boostBack = 0, wildBack = 0, boostWildBack = 0, litOk = true;
for (let id = 0; id < ROLLS; id++) {
  n++;
  const d = rollOf(id);
  const h = handOf(d);
  count[h]++;
  const lit = scoringAt(d);
  { const g = gapOf(d); const want = d.map((x, j) => (g.gap === 0 || x === g.lo || x === g.hi ? j : -1)).filter((j) => j >= 0); if (lit.join() !== want.join() || g.gap !== h) litOk = false; }
  back += returnFor(100, id, PAYS);
  boostBack += returnFor(100, id, BOOST_PAYS);
  wildBack += returnFor(100, id, WILD_PAYS);
  boostWildBack += returnFor(100, id, BOOST_WILD_PAYS);
}
const fact = (k) => { let r = 1n; for (let i = 2n; i <= BigInt(k); i++) r *= i; return r; };
const bySets = [0n, 0n, 0n, 0n, 0n, 0n];
let setCount = 0;
for (let a1 = 1; a1 <= 6; a1++) for (let b1 = a1; b1 <= 6; b1++) for (let c1 = b1; c1 <= 6; c1++) for (let d1 = c1; d1 <= 6; d1++) {
  setCount++;
  const faces = [a1, b1, c1, d1];
  const reps = {}; faces.forEach((f) => { reps[f] = (reps[f] || 0) + 1; });
  const w = fact(4) / Object.values(reps).reduce((p, r) => p * fact(r), 1n);
  bySets[Math.max(b1 - a1, c1 - b1, d1 - c1)] += w;
}
const mnOk = setCount === 126 && bySets.every((w, k) => w === BigInt(COUNTS[k]));
const okCount = n === ROLLS && count.every((c, i) => c === COUNTS[i]) && mnOk && litOk && count.reduce((a, b) => a + b) === ROLLS;
console.log(`rolls: ${n}; by biggest gap (${HANDS.join(' | ')}): ${count.join(', ')} (${okCount ? 'match the weighted count over the 126 sorted multisets; the lit dice are the ones beside the biggest gap' : 'MISMATCH'})`);
console.log(`Gap Dice return: ${((back / 100 / n) * 100).toFixed(4)}%  (exact over all ${n} rolls; pays ${PAYS.join(', ')})`);
console.log(`Gap Dice Boost return: ${((boostBack / 100 / n) * 100).toFixed(4)}%  (exact; pays ${BOOST_PAYS.join(', ')})`);
console.log(`Gap Dice Wild return: ${((wildBack / 100 / n) * 100).toFixed(4)}%  (exact; pays ${WILD_PAYS.join(', ')})`);
console.log(`Gap Dice Boost Wild return: ${((boostWildBack / 100 / n) * 100).toFixed(4)}%  (exact; pays ${BOOST_WILD_PAYS.join(', ')})`);
if (!okCount || back !== ROLLS * 96 || boostBack !== ROLLS * 102 || wildBack !== back || boostWildBack !== boostBack) process.exit(1);
