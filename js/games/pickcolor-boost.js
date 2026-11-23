// Pick a Color Boost: the Pick a Color rule at the closest two-decimal pay to 102%: 3.16:1, for a 101.96% return
// (tools/simulate-pickcolor.mjs).
import { mountPickColor } from './pickcolor.js';
import { BOOST_PAY } from './pickcolor-math.js';

export function mount(root, ctx) {
  return mountPickColor(root, ctx, {
    pay: BOOST_PAY,
    title: 'Pick a Color Boost',
    subtitle: 'Two cards · 101.96% return',
    note: 'Choose red or black. Two cards are drawn from a fresh deck: if both are your color (half the deck, 650 of the 2,652 ordered pairs, about 1 in 4) it pays 3.16 to 1 on your stake, with the stake back. Anything else loses. The return is 101.96% on average. Play money.',
  });
}
