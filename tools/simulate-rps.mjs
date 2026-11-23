// Exact check of Rock, Paper, Scissors: you pick one of three hands and the house picks one of three at random, so nine
// equally likely pairs. The rule and pays come from js/games/rps-math.js. Run: node tools/simulate-rps.mjs
import { outcomeOf, returnFor, PAY, BOOST_PAY } from '../js/games/rps-math.js';

const STAKE = 100;
let cases = 0;
let base = 0;
let boost = 0;
for (let mine = 0; mine < 3; mine++) {
  for (let theirs = 0; theirs < 3; theirs++) {
    cases++;
    const outcome = outcomeOf(mine, theirs);
    base += returnFor(STAKE, outcome, PAY);
    boost += returnFor(STAKE, outcome, BOOST_PAY);
  }
}
const pct = (total) => (total / (cases * STAKE)) * 100;
console.log(`cases: ${cases} (3 hands × 3 house hands, equally likely)`);
console.log(`Rock Paper Scissors return: ${pct(base).toFixed(4)}%  (exact: (1.88 + 1 + 0) / 3)`);
console.log(`Rock Paper Scissors Boost return: ${pct(boost).toFixed(4)}%  (exact: (2.06 + 1 + 0) / 3)`);
