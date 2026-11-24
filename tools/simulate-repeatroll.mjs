// Exact check of Repeat Roll. A six-sided die is rolled until a face comes up for the second time (after six rolls a repeat
// must have come, so the count is at most seven). The script enumerates all 6^7 equally likely sequences of seven rolls, finds
// on which roll each sequence first repeats, and so gets the exact chance of each count. The return on a count is its multiple
// times its chance. It also checks that each pay is the closest two-decimal multiple to 96% (base) and 102% (boost).
// Usage: node tools/simulate-repeatroll.mjs
import { FACES, COUNTS, MULTIPLES, BOOST_MULTIPLES, chanceOf } from '../js/games/repeatroll-math.js';

const SEQUENCES = FACES ** 7;
const seen = Object.fromEntries(COUNTS.map((k) => [k, 0]));
for (let n = 0; n < SEQUENCES; n++) {
  // The seven rolls are the base-6 digits of n, least significant first.
  const faces = new Set();
  let x = n;
  let first = 0;
  for (let roll = 1; roll <= 7 && first === 0; roll++) {
    const face = x % FACES;
    x = Math.floor(x / FACES);
    if (faces.has(face)) first = roll;
    else faces.add(face);
  }
  if (first in seen) seen[first]++;
}

const pct = (x) => (x * 100).toFixed(4) + '%';
let mismatch = false;
for (const k of COUNTS) {
  const exact = seen[k] / SEQUENCES;
  if (Math.abs(exact - chanceOf(k)) > 1e-12) mismatch = true;
}
if (mismatch) {
  console.error('MISMATCH: the enumeration disagrees with the closed-form chances');
  process.exit(1);
}

/** The two-decimal multiple m with m × chance closest to the target (a tie goes to the higher multiple, which favors the player). */
const closestMultiple = (target, chance) => {
  const ideal = target / chance;
  const lo = Math.floor(ideal * 100) / 100;
  const hi = Math.ceil(ideal * 100) / 100;
  return Math.abs(lo * chance - target) < Math.abs(hi * chance - target) ? lo : hi;
};
for (const k of COUNTS) {
  if (closestMultiple(0.96, chanceOf(k)) !== MULTIPLES[k] || closestMultiple(1.02, chanceOf(k)) !== BOOST_MULTIPLES[k]) {
    console.error(`MISMATCH: the pay for ${k} rolls is not the closest two-decimal multiple`);
    process.exit(1);
  }
}

console.log(`Sequences: ${SEQUENCES.toLocaleString('en-US')} (six faces, seven rolls, all equally likely)`);
const base = [];
const boost = [];
for (const k of COUNTS) {
  const chance = seen[k] / SEQUENCES;
  const back = MULTIPLES[k] * chance;
  const backBoost = BOOST_MULTIPLES[k] * chance;
  base.push(back);
  boost.push(backBoost);
  console.log(`Repeat Roll, ${k} rolls: chance ${pct(chance)}, return ${pct(back)}`);
}
for (const k of COUNTS) console.log(`Repeat Roll Boost, ${k} rolls: return ${pct(BOOST_MULTIPLES[k] * (seen[k] / SEQUENCES))}`);
console.log(`Repeat Roll: lowest return ${pct(Math.min(...base))}, highest ${pct(Math.max(...base))}`);
console.log(`Repeat Roll Boost: lowest return ${pct(Math.min(...boost))}, highest ${pct(Math.max(...boost))}`);
