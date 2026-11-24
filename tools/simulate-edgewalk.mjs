// Exact check of Edge Walk. The walk from 0 with fair steps is followed as a probability distribution over the positions between
// the edges (-4 and +2), one flip at a time, until the mass left inside the edges is below 1e-18. That gives the chance of each
// edge without the closed form; the closed form 2/3 and 1/3 must agree to 1e-12. A seeded Monte Carlo run cross-checks it within
// four standard errors. Each pay must return 96% (base) and 102% (boost) exactly.
// Usage: node tools/simulate-edgewalk.mjs
import { UP_EDGE, DOWN_EDGE, PICKS, MULTIPLES, BOOST_MULTIPLES, chanceUp, walk } from '../js/games/edgewalk-math.js';

let dist = new Map([[0, 1]]);
let upMass = 0;
let downMass = 0;
let flips = 0;
let inside = 1;
while (inside > 1e-18 && flips < 100000) {
  const next = new Map();
  for (const [p, m] of dist)
    for (const s of [1, -1]) {
      const q = p + s;
      const half = m / 2;
      if (q === UP_EDGE) upMass += half;
      else if (q === DOWN_EDGE) downMass += half;
      else next.set(q, (next.get(q) || 0) + half);
    }
  dist = next;
  flips++;
  inside = [...dist.values()].reduce((a, b) => a + b, 0);
}
const chances = { up: upMass, down: downMass };
const closed = { up: 2 / 3, down: 1 / 3 };
if (Math.abs(chances.up - closed.up) > 1e-12 || Math.abs(chances.down - closed.down) > 1e-12 || Math.abs(chanceUp() - 2 / 3) > 1e-15) {
  console.error(`MISMATCH: walk chances ${JSON.stringify(chances)} after ${flips} flips, expected 2/3 and 1/3`);
  process.exit(1);
}

// Monte Carlo cross-check with a seeded generator, so the output is the same on every run.
let seed = 20261124;
const rand = () => {
  seed |= 0;
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const randInt = (n) => Math.floor(rand() * n);
const N = 2_000_000;
let upHits = 0;
for (let i = 0; i < N; i++) if (walk(randInt).end === UP_EDGE) upHits++;
const sample = upHits / N;
const se = Math.sqrt((closed.up * closed.down) / N);
if (Math.abs(sample - closed.up) > 4 * se) {
  console.error(`MISMATCH: Monte Carlo ${sample} differs from 2/3 by more than 4 standard errors (${4 * se})`);
  process.exit(1);
}

for (const pick of PICKS) {
  const chance = chances[pick];
  if (Math.abs(MULTIPLES[pick] * chance - 0.96) > 1e-12 || Math.abs(BOOST_MULTIPLES[pick] * chance - 1.02) > 1e-12) {
    console.error(`MISMATCH: the pay for ${pick} does not return 96% and 102% exactly`);
    process.exit(1);
  }
}

const pct = (x) => (x * 100).toFixed(4) + '%';
const LABEL = { up: `reach +${UP_EDGE} first`, down: `reach ${DOWN_EDGE} first` };
console.log(`Walk from 0 with fair flips: the chance mass inside the edges falls below 1e-18 after ${flips} flips`);
console.log(`Edge Walk Monte Carlo, ${N} walks: reach +${UP_EDGE} first on ${pct(sample)}, within 4 standard errors of 2/3`);
for (const pick of PICKS) {
  console.log(`Edge Walk, ${LABEL[pick]}: chance ${pct(chances[pick])}, return ${pct(MULTIPLES[pick] * chances[pick])}`);
}
for (const pick of PICKS) {
  console.log(`Edge Walk Boost, ${LABEL[pick]}: return ${pct(BOOST_MULTIPLES[pick] * chances[pick])}`);
}
