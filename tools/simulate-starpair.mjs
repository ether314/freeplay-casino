// Exact check of Star Pair: every layout of three stars among ten tiles (120) against every pair of picks (45).
// The rule and returns come from js/games/starpair-math.js, the same code the game uses.
import { starsIn, returnFor, STARS, TILES, BOOST_RETURN } from '../js/games/starpair-math.js';

const layouts = [];
for (let a = 0; a < TILES; a++)
  for (let b = a + 1; b < TILES; b++)
    for (let c = b + 1; c < TILES; c++) layouts.push([a, b, c]);
const picks = [];
for (let a = 0; a < TILES; a++) for (let b = a + 1; b < TILES; b++) picks.push([a, b]);

let cases = 0;
let back = 0;
let backBoost = 0;
const byStars = [0, 0, 0];
for (const layout of layouts)
  for (const pick of picks) {
    cases++;
    const stars = starsIn(layout, pick);
    byStars[stars]++;
    back += returnFor(100, stars); // stake of 100 units
    backBoost += returnFor(100, stars, BOOST_RETURN);
  }
console.log(`layouts: ${layouts.length} (${STARS} stars in ${TILES} tiles); pairs: ${picks.length}; cases: ${cases}`);
console.log(`stars picked 0 / 1 / 2: ${byStars.join(' / ')}`);
console.log(`Star Pair return: ${((back / 100 / cases) * 100).toFixed(4)}%`);
console.log(`Star Pair Boost return: ${((backBoost / 100 / cases) * 100).toFixed(4)}%`);
