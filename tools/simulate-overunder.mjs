// Exact check of Over or Under Seven: enumerates all 36 rolls of two dice for each side.
// The win rule and payout come from js/games/overunder-math.js, the same code the game runs.
import { wins, returnFor, PAY, BOOST_PAY } from '../js/games/overunder-math.js';

const rolls = [];
for (let a = 1; a <= 6; a++) for (let b = 1; b <= 6; b++) rolls.push(a + b);
for (const side of ['over', 'under']) {
  let back = 0;
  let hits = 0;
  for (const t of rolls) {
    if (wins(t, side)) hits++;
    back += returnFor(100, t, side); // stake of 100 units
  }
  console.log(`${side}: wins ${hits}/${rolls.length}, return ${((back / 100 / rolls.length) * 100).toFixed(4)}%`);
}
console.log(`exact: 15/36 × (1 + ${PAY}) = ${((15 / 36) * (1 + PAY) * 100).toFixed(4)}%`);
// Player-favoured variant: the same bets at 1.45:1.
let boost = 0;
for (const t of rolls) boost += returnFor(100, t, 'over', BOOST_PAY);
console.log(`Over or Under Seven Boost return: ${((boost / 100 / rolls.length) * 100).toFixed(4)}% (exact: 15/36 × 2.45)`);
