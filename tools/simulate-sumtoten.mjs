// Exact check of Sum to Ten. A six-sided die is rolled until the running total reaches 10 or more; the count of rolls is 2 or
// more (a single roll cannot reach 10). Chances are checked two ways: a dynamic programme over the running total (exact), and a
// brute-force enumeration of every sequence of 2, 3 and 4 rolls (exact, 6^4 at most); the 5-or-more pick is one minus the others.
// Each pay must be the closest two-decimal multiple to 96% (base) and 102% (boost). A Monte Carlo run of the same rule cross-checks.
// Usage: node tools/simulate-sumtoten.mjs
import { TARGET, FACES, PICKS, MULTIPLES, BOOST_MULTIPLES, CHANCE, bucketOf } from '../js/games/sumtoten-math.js';

// Dynamic programme: the chance that the total first reaches TARGET on roll k, for k = 1 .. 12.
const dpExact = {};
let dist = new Array(TARGET).fill(0);
dist[0] = 1;
for (let k = 1; k <= 12; k++) {
  const next = new Array(TARGET).fill(0);
  let done = 0;
  for (let s = 0; s < TARGET; s++) {
    if (!dist[s]) continue;
    for (let f = 1; f <= FACES; f++) {
      if (s + f >= TARGET) done += dist[s] / FACES;
      else next[s + f] += dist[s] / FACES;
    }
  }
  dpExact[k] = done;
  dist = next;
}

// Brute force: enumerate every sequence of k rolls and count the ones whose total first reaches TARGET on roll k.
const brute = {};
for (const k of [2, 3, 4]) {
  const total = FACES ** k;
  let hits = 0;
  for (let n = 0; n < total; n++) {
    let x = n;
    let sum = 0;
    let firstAt = 0;
    for (let r = 1; r <= k; r++) {
      const face = (x % FACES) + 1;
      x = Math.floor(x / FACES);
      sum += face;
      if (firstAt === 0 && sum >= TARGET) firstAt = r;
    }
    if (firstAt === k) hits++;
  }
  brute[k] = hits / total;
}

for (const k of [2, 3, 4]) {
  if (Math.abs(brute[k] - dpExact[k]) > 1e-12 || Math.abs(dpExact[k] - CHANCE[k]) > 1e-12) {
    console.error(`MISMATCH at ${k} rolls: brute ${brute[k]}, dynamic programme ${dpExact[k]}, closed form ${CHANCE[k]}`);
    process.exit(1);
  }
}
const fiveOrMore = 1 - dpExact[2] - dpExact[3] - dpExact[4];
if (Math.abs(fiveOrMore - CHANCE[5]) > 1e-12) {
  console.error(`MISMATCH at 5 or more rolls: ${fiveOrMore} against ${CHANCE[5]}`);
  process.exit(1);
}

/** The two-decimal multiple m with m × chance closest to the target (a tie goes to the higher multiple, which favors the player). */
const closestMultiple = (target, chance) => {
  const ideal = target / chance;
  const lo = Math.floor(ideal * 100) / 100;
  const hi = Math.ceil(ideal * 100) / 100;
  return Math.abs(lo * chance - target) < Math.abs(hi * chance - target) ? lo : hi;
};
for (const k of PICKS) {
  if (closestMultiple(0.96, CHANCE[k]) !== MULTIPLES[k] || closestMultiple(1.02, CHANCE[k]) !== BOOST_MULTIPLES[k]) {
    console.error(`MISMATCH: the pay for ${k === 5 ? '5 or more' : k} rolls is not the closest two-decimal multiple`);
    process.exit(1);
  }
}

// Monte Carlo through the same rule (roll until the total reaches the target, then bucket the count).
const MC = 2_000_000;
const freq = { 2: 0, 3: 0, 4: 0, 5: 0 };
for (let g = 0; g < MC; g++) {
  let sum = 0;
  let rolls = 0;
  while (sum < TARGET) {
    sum += Math.floor(Math.random() * FACES) + 1;
    rolls++;
  }
  freq[bucketOf(rolls)]++;
}
for (const k of PICKS) {
  const p = freq[k] / MC;
  const se = Math.sqrt((CHANCE[k] * (1 - CHANCE[k])) / MC);
  if (Math.abs(p - CHANCE[k]) > 4 * se) {
    console.error(`MISMATCH: Monte Carlo frequency for ${k} rolls is ${p}, exact ${CHANCE[k]}`);
    process.exit(1);
  }
}

const pct = (x) => (x * 100).toFixed(4) + '%';
const label = (k) => (k === 5 ? '5 or more' : String(k));
const base = [];
const boost = [];
for (const k of PICKS) {
  base.push(MULTIPLES[k] * CHANCE[k]);
  boost.push(BOOST_MULTIPLES[k] * CHANCE[k]);
  console.log(`Sum to Ten, ${label(k)} rolls: chance ${pct(CHANCE[k])}, return ${pct(MULTIPLES[k] * CHANCE[k])}`);
}
for (const k of PICKS) console.log(`Sum to Ten Boost, ${label(k)} rolls: return ${pct(BOOST_MULTIPLES[k] * CHANCE[k])}`);
console.log(`Sum to Ten: lowest return ${pct(Math.min(...base))}, highest ${pct(Math.max(...base))}`);
console.log(`Sum to Ten Boost: lowest return ${pct(Math.min(...boost))}, highest ${pct(Math.max(...boost))}`);
