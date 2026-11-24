// Exact check of Six Again. Every roll that can decide the total is enumerated: a non-six ends the roll, and a six adds 6 and rolls
// again, so the tree stops as soon as the total reaches 10. The chance of reaching 10 is checked against 1/12 and against the
// recursion in js/games/sixagain-math.js, and a seeded Monte Carlo run cross-checks it. Each pay must be the closest two-decimal
// multiple to 96% (base) and 102% (boost) for its pick.
// Usage: node tools/simulate-sixagain.mjs
import { TARGET, EXPLODE, PICKS, MULTIPLES, BOOST_MULTIPLES, chanceReach, rollChain, totalOf } from '../js/games/sixagain-math.js';

// Exact enumeration: `p` is the probability of reaching this running total `s` with a roll still to come.
let leaves = 0;
function enumerateReach(s, p) {
  let mass = 0;
  for (let d = 1; d <= 6; d++) {
    const q = p / 6;
    if (d === EXPLODE) {
      if (s + d >= TARGET) {
        mass += q; // the total is at least 10 whatever comes next
        leaves++;
      } else mass += enumerateReach(s + d, q);
    } else {
      leaves++;
      if (s + d >= TARGET) mass += q;
    }
  }
  return mass;
}
const exact = enumerateReach(0, 1);
if (Math.abs(exact - 1 / 12) > 1e-12 || Math.abs(exact - chanceReach(0)) > 1e-12) {
  console.error(`MISMATCH: enumerated chance of reaching ${TARGET} is ${exact}, expected 1/12 (${chanceReach(0)} from the recursion)`);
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
let reached = 0;
for (let i = 0; i < N; i++) if (totalOf(rollChain(randInt)) >= TARGET) reached++;
const sample = reached / N;
const se = Math.sqrt((exact * (1 - exact)) / N);
if (Math.abs(sample - exact) > 4 * se) {
  console.error(`MISMATCH: Monte Carlo ${sample} differs from ${exact} by more than 4 standard errors (${4 * se})`);
  process.exit(1);
}

/** The two-decimal multiple m with m × chance closest to the target (a tie goes to the higher multiple, which favors the player). */
const closestMultiple = (target, chance) => {
  const ideal = target / chance;
  const lo = Math.floor(ideal * 100) / 100;
  const hi = Math.ceil(ideal * 100) / 100;
  return Math.abs(lo * chance - target) < Math.abs(hi * chance - target) ? lo : hi;
};
const chances = { reach: exact, under: 1 - exact };
for (const pick of PICKS) {
  if (closestMultiple(0.96, chances[pick]) !== MULTIPLES[pick]) {
    console.error(`MISMATCH: the base pay for ${pick} is not the closest two-decimal multiple`);
    process.exit(1);
  }
  if (closestMultiple(1.02, chances[pick]) !== BOOST_MULTIPLES[pick]) {
    console.error(`MISMATCH: the boost pay for ${pick} is not the closest two-decimal multiple`);
    process.exit(1);
  }
}

const pct = (x) => (x * 100).toFixed(4) + '%';
const LABEL = { reach: `total reaches ${TARGET}`, under: `total stays under ${TARGET}` };
console.log(`Roll outcomes enumerated: ${leaves} branches; chance the total reaches ${TARGET}: ${pct(exact)} (1/12)`);
console.log(`Six Again Monte Carlo, ${N} rolls: ${pct(sample)}, within 4 standard errors of the exact figure`);
for (const pick of PICKS) {
  console.log(`Six Again, ${LABEL[pick]}: chance ${pct(chances[pick])}, return ${pct(MULTIPLES[pick] * chances[pick])}`);
}
for (const pick of PICKS) {
  console.log(`Six Again Boost, ${LABEL[pick]}: return ${pct(BOOST_MULTIPLES[pick] * chances[pick])}`);
}
const base = PICKS.map((p) => MULTIPLES[p] * chances[p]);
const boost = PICKS.map((p) => BOOST_MULTIPLES[p] * chances[p]);
console.log(`Six Again: lowest return ${pct(Math.min(...base))}, highest ${pct(Math.max(...base))}`);
console.log(`Six Again Boost: lowest return ${pct(Math.min(...boost))}, highest ${pct(Math.max(...boost))}`);
