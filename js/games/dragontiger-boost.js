// Dragon Tiger Boost: the same cards with a win paying 1.13 to 1, for a 102.15% return: the closest two-decimal pay to 102%
// (tools/simulate-dragon.mjs).
import { mountDragonTiger } from './dragontiger.js';
import { BOOST_PAY } from './dragontiger-math.js';

export function mount(root, ctx) {
  return mountDragonTiger(root, ctx, {
    pay: BOOST_PAY,
    title: 'Dragon Tiger Boost',
    subtitle: 'Higher card wins · 102% return',
    note: 'One card to each side; the higher card wins 1.13 to 1 on your stake, with the stake back. Equal ranks are a tie: half your stake comes back. The return is 102.15% on average. Play money.',
  });
}
