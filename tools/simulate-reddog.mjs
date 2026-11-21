// Exact check of Red Dog: enumerates every ordered two-card deal (52 × 51) and every third card from the 50 left.
// The rules and spread come from js/games/reddog-math.js, the same code the game runs.
// A same-rank or adjacent pair never draws a third card, so it stands for all 50 possible third cards.
import { resolve, returnFor, BOOST_SPREAD, BOOST_SAME_RANK } from '../js/games/reddog-math.js';

const TOTAL = 52 * 51 * 50; // every ordered (first, second, third) draw, all equally likely
let back = 0; // units returned for a $1.00 stake (100 units)
const counts = { same: 0, push: 0, spread: 0, lose: 0 };
for (let a = 0; a < 52; a++)
  for (let b = 0; b < 52; b++) {
    if (a === b) continue;
    const pair = resolve(a, b, -1);
    if (pair.kind === 'same' || pair.kind === 'push') {
      counts[pair.kind] += 50;
      back += returnFor(100, pair) * 50;
      continue;
    }
    for (let c = 0; c < 52; c++) {
      if (c === a || c === b) continue;
      const res = resolve(a, b, c);
      counts[res.kind]++;
      back += returnFor(100, res);
    }
  }
const sum = Object.values(counts).reduce((x, y) => x + y, 0);
console.log(`three-card draws: ${TOTAL.toLocaleString('en-US')} (counted ${sum.toLocaleString('en-US')})`);
console.log(`same rank ${counts.same}, adjacent push ${counts.push}, spread ${counts.spread}, lose ${counts.lose}`);
console.log(`Red Dog return: ${((back / 100 / TOTAL) * 100).toFixed(4)}%`);

// Player-favoured variant: the same draws on the boosted spread and same-rank payout.
let boostBack = 0;
for (let a = 0; a < 52; a++)
  for (let b = 0; b < 52; b++) {
    if (a === b) continue;
    const pair = resolve(a, b, -1, BOOST_SPREAD, BOOST_SAME_RANK);
    if (pair.kind === 'same' || pair.kind === 'push') {
      boostBack += returnFor(100, pair) * 50;
      continue;
    }
    for (let c = 0; c < 52; c++) {
      if (c === a || c === b) continue;
      boostBack += returnFor(100, resolve(a, b, c, BOOST_SPREAD, BOOST_SAME_RANK));
    }
  }
console.log(`Red Dog Boost return: ${((boostBack / 100 / TOTAL) * 100).toFixed(4)}%`);
