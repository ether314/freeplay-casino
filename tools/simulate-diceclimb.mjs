// Exact check of Dice Climb. A six-sided die is rolled; a 1 or a 2 busts, and 3 to 6 are safe. A pick of k wins when the first k
// rolls are all safe. The script enumerates all 6^k sequences of k rolls and counts the winning ones, so each chance is exact,
// then checks that each pay is the closest two-decimal multiple to 96% (the base is exact) and to 102% (the boost).
// Usage: node tools/simulate-diceclimb.mjs
import { FACES, PICKS, MULTIPLES, BOOST_MULTIPLES, isSafe, chanceOf } from '../js/games/diceclimb-math.js';

const closestMultiple = (target, chance) => {
  const ideal = target / chance;
  const lo = Math.floor(ideal * 100) / 100;
  const hi = Math.ceil(ideal * 100) / 100;
  return Math.abs(lo * chance - target) < Math.abs(hi * chance - target) ? lo : hi;
};

const pct = (x) => (x * 100).toFixed(4) + '%';
const base = [];
const boost = [];
for (const k of PICKS) {
  // Enumerate every sequence of k faces (base-6 digits, face = digit + 1) and count the ones where every roll is safe.
  const total = FACES ** k;
  let wins = 0;
  for (let n = 0; n < total; n++) {
    let x = n;
    let allSafe = true;
    for (let r = 0; r < k; r++) {
      const face = (x % FACES) + 1;
      x = Math.floor(x / FACES);
      if (!isSafe(face)) allSafe = false;
    }
    if (allSafe) wins++;
  }
  const chance = wins / total;
  if (Math.abs(chance - chanceOf(k)) > 1e-12) {
    console.error(`MISMATCH: the enumerated chance for ${k} safe rolls disagrees with (2/3)^${k}`);
    process.exit(1);
  }
  if (closestMultiple(0.96, chance) !== MULTIPLES[k] && Math.abs(MULTIPLES[k] * chance - 0.96) > 1e-9) {
    console.error(`MISMATCH: the base multiple for ${k} safe rolls is not 96%`);
    process.exit(1);
  }
  if (closestMultiple(1.02, chance) !== BOOST_MULTIPLES[k]) {
    console.error(`MISMATCH: the boost multiple for ${k} safe rolls is not the closest two-decimal multiple to 102%`);
    process.exit(1);
  }
  base.push(MULTIPLES[k] * chance);
  boost.push(BOOST_MULTIPLES[k] * chance);
  console.log(`Dice Climb, ${k} safe ${k === 1 ? 'roll' : 'rolls'}: chance ${pct(chance)}, return ${pct(MULTIPLES[k] * chance)}`);
}
for (const k of PICKS) console.log(`Dice Climb Boost, ${k} safe ${k === 1 ? 'roll' : 'rolls'}: return ${pct(BOOST_MULTIPLES[k] * (chanceOf(k)))}`);
console.log(`Dice Climb: lowest return ${pct(Math.min(...base))}, highest ${pct(Math.max(...base))}`);
console.log(`Dice Climb Boost: lowest return ${pct(Math.min(...boost))}, highest ${pct(Math.max(...boost))}`);
