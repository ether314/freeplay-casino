// No Six Boost: the No Six rule with a player-favoured pay: 0.76:1 profit, for a 102.00% return, exact (tools/simulate-nosix.mjs).
import { mountNoSix } from './nosix.js';
import { BOOST_PAY } from './nosix-math.js';

export function mount(root, ctx) {
  return mountNoSix(root, ctx, {
    pay: BOOST_PAY,
    title: 'No Six Boost',
    subtitle: 'Three dice · 101.85% return',
    note: 'Three dice. If none shows a 6 (125 of 216 rolls) it pays 0.76 to 1 on your stake, with the stake back. Any 6 loses. The return is 101.85% on average. Play money.',
  });
}
