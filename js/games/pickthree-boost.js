// Pick Three of Ten Boost: the Pick Three rule with player-favoured pays: two of yours among the drawn pay 4.25:1, all three 11.15:1,
// for a 102.00% return, exact (tools/simulate-pickthree.mjs).
import { mountPickThree } from './pickthree.js';
import { BOOST_PAY } from './pickthree-math.js';

export function mount(root, ctx) {
  return mountPickThree(root, ctx, {
    pay: BOOST_PAY,
    title: 'Pick Three of Ten Boost',
    subtitle: '102% return',
    note: 'Pick three numbers from 1 to 10. Three numbers are drawn; two of yours among them pay 4.25 to 1, and all three pay 11.15 to 1. The return is 102% on average. Play money.',
  });
}
