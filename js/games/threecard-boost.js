// Three Card Poker Boost: the same table with a win paying 1.10 to 1, the closest two-decimal pay to a 102% return
// (tools/simulate-tcp.mjs). The ante also pays 1.10 to 1 when the dealer does not qualify.
import { mountThreeCard } from './threecard.js';
import { BOOST_PAY } from './tcp-rules.js';

export function mount(root, ctx) {
  return mountThreeCard(root, ctx, {
    pay: BOOST_PAY,
    title: 'Three Card Poker Boost',
    subtitle: 'Ante, then play or fold · 102% return',
    note: 'Play a second bet equal to your ante, or fold. The dealer needs Queen high or better. A win pays 1.10 to 1 on the ante and the play bet, and the ante pays 1.10 to 1 when the dealer does not qualify. An ante bonus pays on your hand either way: straight flush 5\u00a0to\u00a01, three of a kind 4 to 1, straight 1 to 1. Suggested play: Queen-6-4 or better, which returns 102.10% on average.',
  });
}
