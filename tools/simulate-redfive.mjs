// Exact check of Red Five: enumerates all C(52,5) = 2,598,960 five-card hands from a fresh deck.
// The red count and payout come from js/games/redfive-math.js, the same code the game runs.
import { redCount, returnFor, PAY, BOOST_PAY } from '../js/games/redfive-math.js';

let hands = 0;
let back = 0;
const counts = {};
for (let a = 0; a < 52; a++)
  for (let b = a + 1; b < 52; b++)
    for (let c = b + 1; c < 52; c++)
      for (let d = c + 1; d < 52; d++)
        for (let e = d + 1; e < 52; e++) {
          const k = redCount([a, b, c, d, e]);
          counts[k] = (counts[k] || 0) + 1;
          back += returnFor(100, k); // stake of 100 units
          hands++;
        }
console.log(`hands: ${hands.toLocaleString('en-US')}; red counts ${JSON.stringify(counts)}`);
console.log(`Red Five return: ${((back / 100 / hands) * 100).toFixed(4)}%  (pays ${JSON.stringify(PAY)})`);
// Player-favored variant: the same hands on the boosted paytable.
let boost = 0;
for (let a = 0; a < 52; a++)
  for (let b = a + 1; b < 52; b++)
    for (let c = b + 1; c < 52; c++)
      for (let d = c + 1; d < 52; d++)
        for (let e = d + 1; e < 52; e++) {
          const k = redCount([a, b, c, d, e]);
          boost += returnFor(100, k, BOOST_PAY); // the game's own function: a copy of the formula here once hid a bug in it
        }
console.log(`Red Five Boost return: ${((boost / 100 / hands) * 100).toFixed(4)}%  (pays ${JSON.stringify(BOOST_PAY)})`);
if (boost / 100 / hands < 1.02 || back / 100 / hands > 0.961) process.exit(1);
