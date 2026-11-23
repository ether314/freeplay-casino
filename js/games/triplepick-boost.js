// Triple Pick Boost: the Triple Pick rule with a player-favoured pay: 219.32:1, for a 102.00% return, exact
// (tools/simulate-triplepick.mjs).
import { mountTriplePick } from './triplepick.js';
import { BOOST_PAY } from './triplepick-math.js';

export function mount(root, ctx) {
  return mountTriplePick(root, ctx, {
    pay: BOOST_PAY,
    title: 'Triple Pick Boost',
    subtitle: 'Three dice · 102% return',
    note: 'Choose one face. Roll three dice: if all three show your face (1 roll in 216) it pays 219.32 to 1 on your stake, with the stake back. Anything else loses. The return is 102% on average. Play money.',
  });
}
