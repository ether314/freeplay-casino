// Exact check of Pick a Box: enumerates every arrangement of the six prizes over six boxes (720 of them).
// The prize list is imported from js/games/pickbox-math.js, the same list the game deals from.
import { PRIZES, BOXES, returnFor } from '../js/games/pickbox-math.js';

const perms = [];
const permute = (rest, acc) => {
  if (rest.length === 0) return perms.push(acc);
  rest.forEach((p, i) => permute(rest.filter((_, j) => j !== i), [...acc, p]));
};
permute(PRIZES.map((_, i) => i), []);

// Pick box 0 (the player's choice does not change the odds). Every arrangement is equally likely.
let back = 0;
for (const perm of perms) back += returnFor(100, PRIZES[perm[0]]);
const rtp = back / 100 / perms.length;
console.log(`arrangements: ${perms.length} (${BOXES} boxes, ${PRIZES.length} prizes)`);
console.log(`prize multiples: ${PRIZES.join(', ')}; sum ${PRIZES.reduce((a, b) => a + b, 0).toFixed(2)} over ${BOXES} boxes`);
console.log(`Pick a Box return: ${(rtp * 100).toFixed(4)}%`);

// Player-favoured variant: the same arrangement check on the boosted prize list (1.02 / 0.96 scale).
import { BOOST_PRIZES } from '../js/games/pickbox-math.js';
let boostBack = 0;
for (const perm of perms) boostBack += returnFor(100, BOOST_PRIZES[perm[0]]);
console.log(`Pick a Box Boost return: ${((boostBack / 100 / perms.length) * 100).toFixed(4)}%`);
