// Pick a Suit Boost: the Pick a Suit rule with a player-favoured pay: 16.34:1, for a 102.00% return, exact
// (tools/simulate-picksuit.mjs).
import { mountPickSuit } from './picksuit.js';
import { BOOST_PAY } from './picksuit-math.js';

export function mount(root, ctx) {
  return mountPickSuit(root, ctx, {
    pay: BOOST_PAY,
    title: 'Pick a Suit Boost',
    subtitle: 'Two cards · 102% return',
    note: 'Choose one suit. Two cards are drawn from a fresh deck: if both are your suit (78 of the 1,326 pairs, 1 in 17) it pays 16.34 to 1 on your stake, with the stake back. Anything else loses. The return is 102% on average. Play money.',
  });
}
