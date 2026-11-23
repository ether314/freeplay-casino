// Rock Paper Scissors Boost: the same hands with a win paying 1.06 to 1, for a 102.00% return, exact
// (tools/simulate-rps.mjs).
import { mountRps } from './rps.js';
import { BOOST_PAY } from './rps-math.js';

export function mount(root, ctx) {
  return mountRps(root, ctx, {
    pay: BOOST_PAY,
    title: 'Rock Paper Scissors Boost',
    subtitle: 'Against the house · 102% return',
    note: 'Pick rock, paper or scissors. The house picks one at random. Rock beats scissors, scissors beats paper, paper beats rock. A win pays 1.06 to 1 on your stake; a tie gives the stake back; a loss loses the stake. The return is 102.00% on average. Play money.',
  });
}
