// Big Die Boost: the Big Die rule with a player-favoured pay: 2.06:1 profit, for a 102.00% return, exact (tools/simulate-bigdie.mjs).
import { mountBigDie } from './bigdie.js';
import { BOOST_PAY } from './bigdie-math.js';

export function mount(root, ctx) {
  return mountBigDie(root, ctx, {
    pay: BOOST_PAY,
    title: 'Big Die Boost',
    subtitle: 'One die · 102% return',
    note: 'One die. A 5 or 6 (two of six faces) pays 2.06 to 1 on your stake, with the stake back. A 1 to 4 loses. The return is 102% on average. Play money.',
  });
}
