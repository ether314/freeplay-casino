// Exact check of Roll and Flip. Every die face (1 to 6) and every coin pattern under it is enumerated: 2 + 4 + ... + 64 = 126
// patterns, each weighted by its chance (1/6 for the face, then 1/2 per coin). The chance of all heads is checked against 21/128,
// and each pay must be the closest two-decimal multiple to 96% (base) and 102% (boost) for its pick.
// Usage: node tools/simulate-rollflip.mjs
import { DIE_FACES, MULTIPLES, BOOST_MULTIPLES, chanceAllHeads, allHeads } from '../js/games/rollflip-math.js';

let heads = 0;
let patterns = 0;
for (let n = 1; n <= DIE_FACES; n++) {
  const weight = (1 / DIE_FACES) * 2 ** -n; // each pattern under face n
  for (let mask = 0; mask < 2 ** n; mask++) {
    const flips = Array.from({ length: n }, (_, i) => Boolean(mask & (1 << i)));
    patterns++;
    if (allHeads(flips)) heads += weight;
  }
}
const chanceExact = heads;
if (patterns !== 126 || Math.abs(chanceExact - 21 / 128) > 1e-12 || Math.abs(chanceExact - chanceAllHeads()) > 1e-12) {
  console.error(`MISMATCH: enumerated chance of all heads ${chanceExact}, expected 21/128`);
  process.exit(1);
}

/** The two-decimal multiple m with m × chance closest to the target (a tie goes to the higher multiple, which favors the player). */
const closestMultiple = (target, chance) => {
  const ideal = target / chance;
  const lo = Math.floor(ideal * 100) / 100;
  const hi = Math.ceil(ideal * 100) / 100;
  return Math.abs(lo * chance - target) < Math.abs(hi * chance - target) ? lo : hi;
};
const chances = { heads: chanceExact, tails: 1 - chanceExact };
for (const pick of ['heads', 'tails']) {
  if (closestMultiple(0.96, chances[pick]) !== MULTIPLES[pick] || closestMultiple(1.02, chances[pick]) !== BOOST_MULTIPLES[pick]) {
    console.error(`MISMATCH: the pay for ${pick} is not the closest two-decimal multiple`);
    process.exit(1);
  }
}

const pct = (x) => (x * 100).toFixed(4) + '%';
console.log(`Die faces and coin patterns: ${patterns} (each face equally likely, then each coin 1 in 2); all heads on 21/128 of them by weight`);
for (const pick of ['heads', 'tails']) {
  console.log(`Roll and Flip, ${pick === 'heads' ? 'all heads' : 'at least one tail'}: chance ${pct(chances[pick])}, return ${pct(MULTIPLES[pick] * chances[pick])}`);
}
for (const pick of ['heads', 'tails']) {
  console.log(`Roll and Flip Boost, ${pick === 'heads' ? 'all heads' : 'at least one tail'}: return ${pct(BOOST_MULTIPLES[pick] * chances[pick])}`);
}
const base = ['heads', 'tails'].map((p) => MULTIPLES[p] * chances[p]);
const boost = ['heads', 'tails'].map((p) => BOOST_MULTIPLES[p] * chances[p]);
console.log(`Roll and Flip: lowest return ${pct(Math.min(...base))}, highest ${pct(Math.max(...base))}`);
console.log(`Roll and Flip Boost: lowest return ${pct(Math.min(...boost))}, highest ${pct(Math.max(...boost))}`);
