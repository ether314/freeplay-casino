// Mixed Coins Boost: the Mixed Coins rule with a player-favoured pay: 1.04:1 profit, for a 102.00% return, exact (tools/simulate-mixedcoins.mjs).
import { mountMixedCoins } from './mixedcoins.js';
import { BOOST_PAY } from './mixedcoins-math.js';

export function mount(root, ctx) {
  return mountMixedCoins(root, ctx, {
    pay: BOOST_PAY,
    title: 'Mixed Coins Boost',
    subtitle: 'Two coins · 102% return',
    note: 'Two fair coins. One heads and one tails pays 1.04 to 1 on your stake, with the stake back. Matching faces lose. Two of four outcomes win, so the return is 102% on average. Play money.',
  });
}
