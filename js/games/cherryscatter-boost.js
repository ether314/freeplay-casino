// Cherry Scatter Boost: the Cherry Scatter rule with player-favoured pays: three cherries 1.6x, four 3.2x, five 12.8x and six
// 68.6x the stake, for a 101.99% return (tools/simulate-cherryscatter.mjs).
import { mountCherryScatter } from './cherryscatter.js';
import { BOOST_PAY } from './cherryscatter-math.js';

export function mount(root, ctx) {
  return mountCherryScatter(root, ctx, {
    pay: BOOST_PAY,
    title: 'Cherry Scatter Boost',
    subtitle: 'Two rows · 101.99% return',
    note: 'Three reels show two rows each, six cells in all. Cherries pay anywhere in the window: three return 1.6 times the stake, four 3.2 times, five 12.8 times and all six 68.6 times. Fewer than three lose. The return is 101.99% on average. Play money.',
  });
}
