// Ace or King Boost: the Ace or King rule with a player-favoured pay: 5.63:1 profit, for a 102.00% return, exact (tools/simulate-aceorking.mjs).
import { mountAceorKing } from './aceorking.js';
import { BOOST_PAY } from './aceorking-math.js';

export function mount(root, ctx) {
  return mountAceorKing(root, ctx, {
    pay: BOOST_PAY,
    title: 'Ace or King Boost',
    subtitle: 'One card · 102% return',
    note: 'One card from a full deck. Eight of the 52 are aces or kings. Either pays 5.63 to 1 on your stake, with the stake back. Any other card loses. The return is 102% on average. Play money.',
  });
}
