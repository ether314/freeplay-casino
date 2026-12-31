// Blackjack Boost: the same table with naturals paying 2.20 to 1 (the closest two-decimal pay to a 102% return under the
// suggested chart; tools/simulate-blackjack.mjs). Each hand is dealt from a fresh six-deck shoe, as on the base.
import { mountBlackjack } from './blackjack.js';
import { BOOST_NATURAL_PAY } from './blackjack-rules.js';

export function mount(root, ctx) {
  return mountBlackjack(root, ctx, {
    natural: BOOST_NATURAL_PAY,
    title: 'Blackjack Boost',
    subtitle: '6 decks · naturals pay 2.20 to 1 · 102% return',
    note: 'Dealer stands on all 17s · Double on any two cards · No split yet · A win pays 1 to 1, a natural 2.20 to 1. Played to the suggested chart, the return is 101.99% on average.',
  });
}
