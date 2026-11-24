// Same Suit Boost: the Same Suit rule with a matching suit paying 3.34 to 1: the closest two-decimal pay to 102%, a 102.12% return
// (tools/simulate-samesuit.mjs).
import { mountSameSuit } from './samesuit.js';
import { BOOST_PAY } from './samesuit-math.js';

export function mount(root, ctx) {
  return mountSameSuit(root, ctx, {
    pay: BOOST_PAY,
    title: 'Same Suit Boost',
    subtitle: 'Two cards · 102% return',
    note: 'Two cards. A matching suit pays 3.34 to 1 on your stake, with the stake back. Different suits lose. The return is 102% on average. Play money.',
  });
}
