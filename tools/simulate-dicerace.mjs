// Exact check of Dice Race. You and the house take turns rolling a die; the first total to reach TARGET wins, and you roll first.
// The chance that you win is computed two ways: the recursion in js/games/dicerace-math.js, and a forward propagation of the
// probability over the pair of totals (a different method, which must agree). Each pay must be the closest two-decimal multiple to
// 96% (base) and 102% (boost) for its pick. A Monte Carlo run of the same rule cross-checks the chance.
// Usage: node tools/simulate-dicerace.mjs
import { TARGET, FACES, CHANCE_YOU, MULTIPLES, BOOST_MULTIPLES, playRace } from '../js/games/dicerace-math.js';

// Forward propagation: the probability of each (your total, house total) at the start of your turn, until the race ends.
let state = new Map([['0,0', 1]]);
let youWins = 0;
let houseWins = 0;
while (state.size) {
  const next = new Map();
  for (const [key, p] of state) {
    const [a, b] = key.split(',').map(Number);
    for (let x = 1; x <= FACES; x++) {
      const q = p / FACES;
      const a2 = a + x;
      if (a2 >= TARGET) {
        youWins += q;
        continue;
      }
      for (let y = 1; y <= FACES; y++) {
        const r = q / FACES;
        const b2 = b + y;
        if (b2 >= TARGET) houseWins += r;
        else next.set(`${a2},${b2}`, (next.get(`${a2},${b2}`) || 0) + r);
      }
    }
  }
  state = next;
}
if (Math.abs(youWins + houseWins - 1) > 1e-12 || Math.abs(youWins - CHANCE_YOU) > 1e-12) {
  console.error(`MISMATCH: forward propagation gives ${youWins} for you (${youWins + houseWins} in total), recursion gives ${CHANCE_YOU}`);
  process.exit(1);
}

/** The two-decimal multiple m with m × chance closest to the target (a tie goes to the higher multiple, which favors the player). */
const closestMultiple = (target, chance) => {
  const ideal = target / chance;
  const lo = Math.floor(ideal * 100) / 100;
  const hi = Math.ceil(ideal * 100) / 100;
  return Math.abs(lo * chance - target) < Math.abs(hi * chance - target) ? lo : hi;
};
const chances = { you: CHANCE_YOU, house: 1 - CHANCE_YOU };
for (const pick of ['you', 'house']) {
  if (closestMultiple(0.96, chances[pick]) !== MULTIPLES[pick] || closestMultiple(1.02, chances[pick]) !== BOOST_MULTIPLES[pick]) {
    console.error(`MISMATCH: the pay for ${pick} is not the closest two-decimal multiple`);
    process.exit(1);
  }
}

// Monte Carlo through the game's own race rule.
const MC = 2_000_000;
let wins = 0;
const rand = () => Math.floor(Math.random() * FACES) + 1;
for (let g = 0; g < MC; g++) if (playRace(rand).youWon) wins++;
const mc = wins / MC;
const se = Math.sqrt((CHANCE_YOU * (1 - CHANCE_YOU)) / MC);
if (Math.abs(mc - CHANCE_YOU) > 4 * se) {
  console.error(`MISMATCH: Monte Carlo chance ${mc} for you, exact ${CHANCE_YOU}`);
  process.exit(1);
}

const pct = (x) => (x * 100).toFixed(4) + '%';
console.log(`Chance you reach ${TARGET} first (exact): ${pct(CHANCE_YOU)}; the house: ${pct(1 - CHANCE_YOU)}`);
console.log(`Monte Carlo (${MC.toLocaleString('en-US')} races): you ${pct(mc)}`);
for (const pick of ['you', 'house']) {
  console.log(`Dice Race, ${pick === 'you' ? 'you win' : 'house wins'}: chance ${pct(chances[pick])}, return ${pct(MULTIPLES[pick] * chances[pick])}`);
}
for (const pick of ['you', 'house']) {
  console.log(`Dice Race Boost, ${pick === 'you' ? 'you win' : 'house wins'}: return ${pct(BOOST_MULTIPLES[pick] * chances[pick])}`);
}
const base = ['you', 'house'].map((p) => MULTIPLES[p] * chances[p]);
const boost = ['you', 'house'].map((p) => BOOST_MULTIPLES[p] * chances[p]);
console.log(`Dice Race: lowest return ${pct(Math.min(...base))}, highest ${pct(Math.max(...base))}`);
console.log(`Dice Race Boost: lowest return ${pct(Math.min(...boost))}, highest ${pct(Math.max(...boost))}`);
