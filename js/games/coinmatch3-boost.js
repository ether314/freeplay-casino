// Coin Match Three Boost: the Coin Match Three rule with a player-favoured pay: all three the same pays 3.08:1 (4.08× back), for
// a 102.00% return, exact (tools/simulate-coinmatch3.mjs).
import { mountCoinMatchThree } from './coinmatch3.js';
import { BOOST_PAY } from './coinmatch3-math.js';

export function mount(root, ctx) {
  return mountCoinMatchThree(root, ctx, {
    pay: BOOST_PAY,
    title: 'Coin Match Three Boost',
    subtitle: 'Three coins · 102% return',
    note: 'Three fair coins. All three heads or all three tails (2 of 8 outcomes) pays 3.08 to 1 on your stake, with the stake back. Any mix loses. The return is 102% on average. Play money.',
  });
}
