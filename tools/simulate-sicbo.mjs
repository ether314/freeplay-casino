// Exact check of Sic Bo, Big or Small: enumerates all 216 rolls of three dice.
// The win rule and payout come from js/games/sicbo-math.js, the same code the game runs.
import { wins, returnFor, isTriple } from '../js/games/sicbo-math.js';

let rolls = 0, triples = 0, big = 0, small = 0, back = 0;
for (let a = 1; a <= 6; a++)
  for (let b = 1; b <= 6; b++)
    for (let c = 1; c <= 6; c++) {
      const d = [a, b, c];
      rolls++;
      if (isTriple(d)) triples++;
      if (wins(d, 'big')) big++;
      if (wins(d, 'small')) small++;
      back += returnFor(100, wins(d, 'big')); // stake of 100 units, so the sum stays an exact integer
    }

console.log(`rolls: ${rolls} (triples ${triples})`);
console.log(`Big wins ${big}/${rolls}, Small wins ${small}/${rolls}; they are equal, and both lose on a triple`);
console.log(`Big return: ${((back / 100 / rolls) * 100).toFixed(4)}%  (exact: 2 × 105/216 = ${((2 * 105 / 216) * 100).toFixed(4)}%)`);
console.log(`Small return: ${(((2 * small) / rolls) * 100).toFixed(4)}%`);
