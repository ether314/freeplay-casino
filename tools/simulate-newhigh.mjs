// Exact check of New High. Every roll of four dice (1,296 of them) is enumerated: the fourth die beats the high when it shows more
// than the highest of the first three. The chance is checked against 25/144, and each pay must be the closest two-decimal multiple
// to 96% (base) and 102% (boost) for its pick.
// Usage: node tools/simulate-newhigh.mjs
import { FACES, MULTIPLES, BOOST_MULTIPLES, chanceBeats, beatsHigh } from '../js/games/newhigh-math.js';

let beats = 0;
let total = 0;
for (let a = 1; a <= FACES; a++)
  for (let b = 1; b <= FACES; b++)
    for (let c = 1; c <= FACES; c++)
      for (let d = 1; d <= FACES; d++) {
        total++;
        if (beatsHigh([a, b, c, d])) beats++;
      }
const chanceExact = beats / total;
if (total !== 1296 || Math.abs(chanceExact - chanceBeats()) > 1e-12 || Math.abs(chanceExact - 25 / 144) > 1e-12) {
  console.error(`MISMATCH: enumerated chance ${chanceExact} (${beats}/${total}), expected 25/144`);
  process.exit(1);
}

/** The two-decimal multiple m with m × chance closest to the target (a tie goes to the higher multiple, which favors the player). */
const closestMultiple = (target, chance) => {
  const ideal = target / chance;
  const lo = Math.floor(ideal * 100) / 100;
  const hi = Math.ceil(ideal * 100) / 100;
  return Math.abs(lo * chance - target) < Math.abs(hi * chance - target) ? lo : hi;
};
const chances = { beats: chanceExact, not: 1 - chanceExact };
for (const pick of ['beats', 'not']) {
  if (closestMultiple(0.96, chances[pick]) !== MULTIPLES[pick] || closestMultiple(1.02, chances[pick]) !== BOOST_MULTIPLES[pick]) {
    console.error(`MISMATCH: the pay for ${pick} is not the closest two-decimal multiple`);
    process.exit(1);
  }
}

const pct = (x) => (x * 100).toFixed(4) + '%';
console.log(`Rolls: ${total} (four dice, all equally likely); the fourth beats the high on ${beats} of them (25/144)`);
for (const pick of ['beats', 'not']) {
  console.log(`New High, ${pick === 'beats' ? 'the fourth beats the high' : 'the fourth does not beat it'}: chance ${pct(chances[pick])}, return ${pct(MULTIPLES[pick] * chances[pick])}`);
}
for (const pick of ['beats', 'not']) {
  console.log(`New High Boost, ${pick === 'beats' ? 'the fourth beats the high' : 'the fourth does not beat it'}: return ${pct(BOOST_MULTIPLES[pick] * chances[pick])}`);
}
const base = ['beats', 'not'].map((p) => MULTIPLES[p] * chances[p]);
const boost = ['beats', 'not'].map((p) => BOOST_MULTIPLES[p] * chances[p]);
console.log(`New High: lowest return ${pct(Math.min(...base))}, highest ${pct(Math.max(...base))}`);
console.log(`New High Boost: lowest return ${pct(Math.min(...boost))}, highest ${pct(Math.max(...boost))}`);
