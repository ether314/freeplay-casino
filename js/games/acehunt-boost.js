// Ace Hunt Boost: the Ace Hunt rule with a player-favoured pay: 12.26:1 profit, for a 102.00% return, exact (tools/simulate-acehunt.mjs).
import { mountAceHunt } from './acehunt.js';
import { BOOST_PAY } from './acehunt-math.js';

export function mount(root, ctx) {
  return mountAceHunt(root, ctx, {
    pay: BOOST_PAY,
    title: 'Ace Hunt Boost',
    subtitle: 'One card · 102% return',
    note: 'One card from a full deck. Four of the 52 are aces, and an ace pays 12.26 to 1 on your stake, with the stake back. The return is 96.15% on average. Play money.',
  });
}
