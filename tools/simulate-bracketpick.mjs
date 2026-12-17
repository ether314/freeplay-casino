// Exact check of Bracket Pick: for each of the four players a person can choose and each of the 24 equally likely outcomes (a die for match 1, a coin for match 2, a coin for the final), adds up what the choice pays.
// Every choice must return exactly 96.0000% (Boost 102.0000%). Independent checks, without the game's helpers: (1) the champions are counted by the bracket rule written out again below and must be 8, 4, 6, 6 of 24;
// (2) the same counts come from probabilities in BigInt fractions: Ruby 4/6 x 1/2, Sky 2/6 x 1/2, Moss 1/2 x 1/2, Sun 1/2 x 1/2; (3) the pay is 23.04 / w (Boost 24.48 / w), an exact hundredth, and pay x w = 23.04.
// The rule and the pays come from js/games/bracketpick-math.js, the code the game runs.
import { OUTCOMES, PLAYERS, COUNTS, PAYS, BOOST_PAYS, championOf, returnFor } from '../js/games/bracketpick-math.js';

let ok = true;
const won = [0, 0, 0, 0];
for (let die = 1; die <= 6; die++) for (const c of ['H', 'T']) for (const f of ['H', 'T']) {
  const s1 = die <= 4 ? 0 : 1, s2 = c === 'H' ? 2 : 3;
  won[f === 'H' ? s1 : s2]++;
}
const frac = [[4n, 12n], [2n, 12n], [1n, 4n], [1n, 4n]]; // exact probabilities
for (let k = 0; k < PLAYERS; k++) if (frac[k][0] * 24n % frac[k][1] !== 0n || (frac[k][0] * 24n) / frac[k][1] !== BigInt(won[k])) ok = false;
const rows = [];
const landed = Array(PLAYERS).fill(0);
for (let n = 0; n < OUTCOMES; n++) landed[championOf(n)]++;
for (let k = 0; k < PLAYERS; k++) {
  let calm = 0, boost = 0;
  for (let n = 0; n < OUTCOMES; n++) { calm += returnFor(100, n, k, PAYS); boost += returnFor(100, n, k, BOOST_PAYS); }
  if (landed[k] !== won[k] || landed[k] !== COUNTS[k]) ok = false;
  if (Math.round(PAYS[k] * landed[k] * 100) !== 2304 || Math.round(BOOST_PAYS[k] * landed[k] * 100) !== 2448) ok = false;
  if (calm !== OUTCOMES * 96 || boost !== OUTCOMES * 102) ok = false;
  rows.push(`player ${k}: champion in ${landed[k]} of 24; return ${(calm / 100 / OUTCOMES * 100).toFixed(4)}%, Boost ${(boost / 100 / OUTCOMES * 100).toFixed(4)}% (pays ${PAYS[k]}x, ${BOOST_PAYS[k]}x)`);
}
if (landed.reduce((a, b) => a + b, 0) !== 24) ok = false;
console.log(`champions in the 24 outcomes ${landed.join(', ')}: ${ok ? 'match the rule and 4/12, 2/12, 1/4, 1/4; pay x wins = 23.04 (Boost 24.48)' : 'MISMATCH'}`);
rows.forEach((r) => console.log(r));
if (!ok) process.exit(1);
