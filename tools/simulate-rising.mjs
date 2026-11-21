// Exact check of Rising Three: enumerates every ordered three-card draw from a 52-card deck (52 × 51 × 50 = 132,600).
// The rule and payout come from js/games/rising-math.js, the same code the game runs.
import { isRising, returnFor, PAY } from '../js/games/rising-math.js';

let draws = 0;
let wins = 0;
let back = 0;
for (let a = 0; a < 52; a++)
  for (let b = 0; b < 52; b++) {
    if (b === a) continue;
    for (let c = 0; c < 52; c++) {
      if (c === a || c === b) continue;
      draws++;
      const won = isRising(a, b, c);
      if (won) wins++;
      back += returnFor(100, won); // stake of 100 units
    }
  }
console.log(`ordered draws: ${draws.toLocaleString('en-US')}; rising ${wins.toLocaleString('en-US')} (${((wins / draws) * 100).toFixed(4)}%)`);
console.log(`Rising Three return: ${((back / 100 / draws) * 100).toFixed(4)}%  (win pays ${PAY}:1)`);
