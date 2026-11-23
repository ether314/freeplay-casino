// Seven or Eleven Boost: the Seven or Eleven rule with a player-favoured pay: 3.59:1 profit, for a 102.00% return, exact (tools/simulate-sevenoreleven.mjs).
import { mountSevenorEleven } from './sevenoreleven.js';
import { BOOST_PAY } from './sevenoreleven-math.js';

export function mount(root, ctx) {
  return mountSevenorEleven(root, ctx, {
    pay: BOOST_PAY,
    title: 'Seven or Eleven Boost',
    subtitle: 'Two dice · 102% return',
    note: 'Two dice. A total of 7 or 11 (8 of 36 rolls) pays 3.59 to 1 on your stake, with the stake back. Any other total loses. The return is 102% on average. Play money.',
  });
}
