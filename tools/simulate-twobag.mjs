// Exact check of Two From the Bag. Every ordered draw of two different balls from the bag (30 of them) is enumerated. The chances
// are checked against 6/15, 8/15 and 1/15, and each pay must be the closest two-decimal multiple to 96% (base) and 102% (boost).
// Usage: node tools/simulate-twobag.mjs
import { BAG, DRAW, PICKS, WANT, MULTIPLES, BOOST_MULTIPLES, redCount } from '../js/games/twobag-math.js';

const n = BAG.length;
const hits = { none: 0, one: 0, both: 0 };
let draws = 0;
for (let i = 0; i < n; i++)
  for (let j = 0; j < n; j++) {
    if (i === j) continue;
    draws++;
    const reds = redCount([BAG[i], BAG[j]]);
    for (const pick of PICKS) if (WANT[pick] === reds) hits[pick]++;
  }
const chances = Object.fromEntries(PICKS.map((p) => [p, hits[p] / draws]));
const expected = { none: 6 / 15, one: 8 / 15, both: 1 / 15 };
if (draws !== 30 || DRAW !== 2 || PICKS.some((p) => Math.abs(chances[p] - expected[p]) > 1e-12)) {
  console.error(`MISMATCH: chances ${JSON.stringify(chances)} over ${draws} draws, expected 6/15, 8/15 and 1/15`);
  process.exit(1);
}

/** The two-decimal multiple m with m × chance closest to the target (a tie goes to the higher multiple, which favors the player). */
const closestMultiple = (target, chance) => {
  const ideal = target / chance;
  const lo = Math.floor(ideal * 100) / 100;
  const hi = Math.ceil(ideal * 100) / 100;
  return Math.abs(lo * chance - target) < Math.abs(hi * chance - target) ? lo : hi;
};
for (const pick of PICKS) {
  if (closestMultiple(0.96, chances[pick]) !== MULTIPLES[pick] || closestMultiple(1.02, chances[pick]) !== BOOST_MULTIPLES[pick]) {
    console.error(`MISMATCH: the pay for ${pick} is not the closest two-decimal multiple`);
    process.exit(1);
  }
}

const pct = (x) => (x * 100).toFixed(4) + '%';
const LABEL = { none: 'no red', one: 'one red', both: 'both red' };
console.log(`Ordered draws of two balls: ${draws}; no red ${hits.none}, one red ${hits.one}, both red ${hits.both} (6/15, 8/15 and 1/15)`);
for (const pick of PICKS) {
  console.log(`Two From the Bag, ${LABEL[pick]}: chance ${pct(chances[pick])}, return ${pct(MULTIPLES[pick] * chances[pick])}`);
}
for (const pick of PICKS) {
  console.log(`Two From the Bag Boost, ${LABEL[pick]}: return ${pct(BOOST_MULTIPLES[pick] * chances[pick])}`);
}
const base = PICKS.map((p) => MULTIPLES[p] * chances[p]);
const boost = PICKS.map((p) => BOOST_MULTIPLES[p] * chances[p]);
console.log(`Two From the Bag: lowest return ${pct(Math.min(...base))}, highest ${pct(Math.max(...base))}`);
console.log(`Two From the Bag Boost: lowest return ${pct(Math.min(...boost))}, highest ${pct(Math.max(...boost))}`);
