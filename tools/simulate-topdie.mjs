// Exact check of Top Die. All 216 outcomes of three dice are equally likely; the highest face is the largest of the three.
// The script counts how many outcomes have each highest face, so every chance is exact, and it returns the multiple times the
// chance for the base (96%) and the boost (102%). It checks that each pay is the closest two-decimal multiple to its target.
// Usage: node tools/simulate-topdie.mjs
import { FACES, DICE, PICKS, MULTIPLES, BOOST_MULTIPLES, chanceOf } from '../js/games/topdie-math.js';

const OUTCOMES = FACES ** DICE;
const counts = Object.fromEntries(PICKS.map((k) => [k, 0]));
for (let a = 1; a <= FACES; a++)
  for (let b = 1; b <= FACES; b++)
    for (let c = 1; c <= FACES; c++) counts[Math.max(a, b, c)]++;

for (const k of PICKS) {
  if (Math.abs(counts[k] / OUTCOMES - chanceOf(k)) > 1e-12) {
    console.error(`MISMATCH: the count for highest ${k} disagrees with the closed-form chance`);
    process.exit(1);
  }
}

/** The two-decimal multiple m with m × chance closest to the target (a tie goes to the higher multiple, which favors the player). */
const closestMultiple = (target, chance) => {
  const ideal = target / chance;
  const lo = Math.floor(ideal * 100) / 100;
  const hi = Math.ceil(ideal * 100) / 100;
  return Math.abs(lo * chance - target) < Math.abs(hi * chance - target) ? lo : hi;
};
for (const k of PICKS) {
  if (closestMultiple(0.96, chanceOf(k)) !== MULTIPLES[k] || closestMultiple(1.02, chanceOf(k)) !== BOOST_MULTIPLES[k]) {
    console.error(`MISMATCH: the pay for highest ${k} is not the closest two-decimal multiple`);
    process.exit(1);
  }
}

const pct = (x) => (x * 100).toFixed(4) + '%';
console.log(`Outcomes: ${OUTCOMES} (three dice, all equally likely)`);
const base = [];
const boost = [];
for (const k of PICKS) {
  const chance = counts[k] / OUTCOMES;
  base.push(MULTIPLES[k] * chance);
  boost.push(BOOST_MULTIPLES[k] * chance);
  console.log(`Top Die, highest ${k}: chance ${pct(chance)}, return ${pct(MULTIPLES[k] * chance)}`);
}
for (const k of PICKS) console.log(`Top Die Boost, highest ${k}: return ${pct(BOOST_MULTIPLES[k] * (counts[k] / OUTCOMES))}`);
console.log(`Top Die: lowest return ${pct(Math.min(...base))}, highest ${pct(Math.max(...base))}`);
console.log(`Top Die Boost: lowest return ${pct(Math.min(...boost))}, highest ${pct(Math.max(...boost))}`);
