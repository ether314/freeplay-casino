// Five Card Aces Boost: the Five Card Aces rule with the winning pay { 2: 19.15, 3: 106.15, 4: 1590.91 } to 1. The closest two-decimal pays to 102%: 102.0008% over all 2,598,960 hands.
// (tools/simulate-aces5.mjs).
import { mountFiveCardAces } from './aces5.js';
import { BOOST_PAY } from './aces5-math.js';

export function mount(root, ctx) {
  return mountFiveCardAces(root, ctx, {
    pay: BOOST_PAY,
    title: 'Five Card Aces Boost',
    subtitle: 'Five cards · 102% return',
    note: 'Five cards from a full deck. Two aces pay 19.15 to 1, three pay 106.15 to 1 and four pay 1,590.91 to 1, with the stake back. Anything else loses. The return is 102.00% on average.',
  });
}
