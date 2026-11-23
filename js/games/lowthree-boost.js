// Low Three Boost: the Low Three rule with a player-favoured payout: a total of 7 or less pays 5.29:1, for a 101.92% return
// (tools/simulate-lowthree.mjs).
import { mountLowThree } from './lowthree.js';
import { BOOST_PAY } from './lowthree-math.js';

export function mount(root, ctx) {
  return mountLowThree(root, ctx, {
    pay: BOOST_PAY,
    title: 'Low Three Boost',
    subtitle: 'Three dice · 101.92% return',
    note: 'Three dice. A total of 7 or less (35 of 216 rolls) pays 5.29 to 1 on your stake, with the stake back. Anything higher loses. The return is 101.92% on average. Play money.',
  });
}
