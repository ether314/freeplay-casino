// Three of a Color Boost: the same deal with a pay of 3.34 to 1, for a 102.1176% return, exact
// (tools/simulate-threecolor.mjs). 3.34 is the closest two-decimal pay to 102%.
import { mountThreeColor } from './threecolor.js';
import { BOOST_PAY } from './threecolor-math.js';

export function mount(root, ctx) {
  return mountThreeColor(root, ctx, {
    pay: BOOST_PAY,
    title: 'Three of a Color Boost',
    subtitle: 'Three cards · 102% return',
    note: 'Three cards are dealt from a fresh deck. If all three are the same color (red: hearts or diamonds; black: spades or clubs) it pays 3.34 to 1 on your stake, with the stake back. Anything else loses. The return is 102.12% on average. Play money.',
  });
}
