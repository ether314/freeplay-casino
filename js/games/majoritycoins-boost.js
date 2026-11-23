// Majority Coins Boost: the Majority Coins rule with a player-favoured pay: 1.04:1 profit, for a 102.00% return, exact (tools/simulate-majoritycoins.mjs).
import { mountMajorityCoins } from './majoritycoins.js';
import { BOOST_PAY } from './majoritycoins-math.js';

export function mount(root, ctx) {
  return mountMajorityCoins(root, ctx, {
    pay: BOOST_PAY,
    title: 'Majority Coins Boost',
    subtitle: 'Three coins · 102% return',
    note: 'Three fair coins. Two or three heads pays 1.04 to 1 on your stake, with the stake back. One head or none loses. Four of eight outcomes win, so the return is 102% on average. Play money.',
  });
}
