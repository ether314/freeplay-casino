// Exact check of Four Dice Hands: enumerates all 6^4 = 1,296 rolls of four dice. Hands and returns come from
// js/games/fourdice-math.js, the same code the game uses.
import { hand, returnFor, RETURN, BOOST_RETURN } from '../js/games/fourdice-math.js';

let rolls = 0;
let back = 0;
let backBoost = 0;
const by = Object.fromEntries(Object.keys(RETURN).map((k) => [k, 0]));
for (let a = 1; a <= 6; a++)
  for (let b = 1; b <= 6; b++)
    for (let c = 1; c <= 6; c++)
      for (let d = 1; d <= 6; d++) {
        rolls++;
        const name = hand([a, b, c, d]);
        by[name]++;
        back += returnFor(100, name); // stake of 100 units
        backBoost += returnFor(100, name, BOOST_RETURN);
      }
console.log(`rolls: ${rolls}; ${Object.entries(by).map(([k, n]) => `${k} ${n}`).join(', ')}`);
console.log(`Four Dice Hands return: ${((back / 100 / rolls) * 100).toFixed(4)}%`);
console.log(`Four Dice Hands Boost return: ${((backBoost / 100 / rolls) * 100).toFixed(4)}%`);
