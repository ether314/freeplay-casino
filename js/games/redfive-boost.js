// Red Five Boost: the Red Five deal with four reds paying 4.4:1 (five reds still 7.4:1). Return about 102%. Player-favoured.
// Checked in tools/simulate-redfive.mjs.
import { mountRedFive } from './redfive.js';
import { BOOST_PAY } from './redfive-math.js';

export function mount(root, ctx) {
  return mountRedFive(root, ctx, {
    pay: BOOST_PAY,
    title: 'Red Five Boost',
    subtitle: 'Player-favoured · 102% return',
    note: 'Player-favoured: the same five cards, with four reds paying 4.4 to 1 and five reds 7.4 to 1. The return is about 102% on average, so over time the house pays back more than it takes. Play money.',
  });
}
