// Five Card Deal Boost: the Five Card Deal rule with the winning pay { HIGH: 0, PAIR: 2.18, TWO_PAIR: 3.25, TRIPS: 8.54, STRAIGHT: 12.77, FLUSH: 19.16, FULL: 42.48, QUADS: 159.13, STRAIGHT_FLUSH: 530.36 } to 1. The closest two-decimal pays to 102%: 102.0000% over all 2,598,960 hands.
// (tools/simulate-fivecard.mjs).
import { mountFiveCardDeal } from './fivecard.js';
import { BOOST_PAY } from './fivecard-math.js';

export function mount(root, ctx) {
  return mountFiveCardDeal(root, ctx, {
    pay: BOOST_PAY,
    title: 'Five Card Deal Boost',
    subtitle: 'Best five-card hand · 102% return',
    note: 'Five cards, no draw. A pair pays only when it is jacks or better, 2.18 to 1; two pair 3.25 to 1; three of a kind 8.54\u00a0to\u00a01; a straight 12.77 to 1; a flush 19.16 to 1; a full house 42.48\u00a0to\u00a01; four of a kind 159.13 to 1; a straight flush 530.36 to 1. The stake comes back on a win. Lower pairs and high card lose. The return is 102.00% on average.',
  });
}
