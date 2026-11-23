// Top Card Boost: the Top Card rule with a player-favoured pay: 2.32:1 profit, for a 102.00% return, exact (tools/simulate-topcard.mjs).
import { mountTopCard } from './topcard.js';
import { BOOST_PAY } from './topcard-math.js';

export function mount(root, ctx) {
  return mountTopCard(root, ctx, {
    pay: BOOST_PAY,
    title: 'Top Card Boost',
    subtitle: 'One card · 102.15% return',
    note: 'One card from a full deck. Ace is 1, two to ten are face value, jack 11, queen 12, king 13. Ten or higher (16 of 52 cards) pays 2.32 to 1 on your stake, with the stake back. The return is 102.15% on average. Play money.',
  });
}
