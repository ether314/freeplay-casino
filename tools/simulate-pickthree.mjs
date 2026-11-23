// Exact check of Pick Three of Ten: every three-number pick (120) against every three-number draw (120).
// The match count and payout come from js/games/pickthree-math.js, the same code the game runs.
import { PAY, matches, returnFor, BOOST_PAY } from '../js/games/pickthree-math.js';

const triples = [];
for (let a = 1; a <= 10; a++) for (let b = a + 1; b <= 10; b++) for (let c = b + 1; c <= 10; c++) triples.push([a, b, c]);
let back = 0;
let backBoost = 0;
let n = 0;
const counts = [0, 0, 0, 0];
for (const pick of triples)
  for (const drawn of triples) {
    const k = matches(pick, drawn);
    counts[k]++;
    back += returnFor(100, k); // stake of 100 units
    backBoost += returnFor(100, k, BOOST_PAY);
    n++;
  }
console.log(`picks ${triples.length} × draws ${triples.length} = ${n}; matches 0:${counts[0]} 1:${counts[1]} 2:${counts[2]} 3:${counts[3]}`);
console.log(`Pick Three of Ten return: ${((back / 100 / n) * 100).toFixed(4)}%  (two match ${PAY[2]}:1, three match ${PAY[3]}:1)`);
console.log(`Pick Three of Ten Boost return: ${((backBoost / 100 / n) * 100).toFixed(4)}%`);
