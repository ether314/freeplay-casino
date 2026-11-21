// Lucky Five Boost: the Lucky Five reels with lemons paying 29:1 for three in a row. Return 101.95% on average.
// Player-favoured. Checked in tools/simulate-lucky5.mjs.
import { mountLucky5 } from './lucky5.js';
import { BOOST_PAY } from './lucky5-math.js';

export function mount(root, ctx) {
  return mountLucky5(root, ctx, {
    pay: BOOST_PAY,
    title: 'Lucky Five Boost',
    subtitle: 'Player-favoured · 102% return',
    note: 'Player-favoured: the same five reels and three lines, with richer lemon wins. The return is 101.95% on average, so over time the house pays back more than it takes. Play money.',
  });
}
