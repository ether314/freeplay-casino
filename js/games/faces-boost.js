// Face Cards Boost: the Face Cards rule with the winning pay { 2: 6.43, 3: 12.3 } to 1. The closest two-decimal pays to 102%: (2640 × 7.43 + 220 × 13.30) / 22100 = 101.9964%.
// (tools/simulate-faces.mjs).
import { mountFaceCards } from './faces.js';
import { BOOST_PAY } from './faces-math.js';

export function mount(root, ctx) {
  return mountFaceCards(root, ctx, {
    pay: BOOST_PAY,
    title: 'Face Cards Boost',
    subtitle: 'Three cards · 102% return',
    note: 'Three cards. Jacks, queens and kings are faces. Two faces pay 6.43 to 1 and three pay 12.3 to 1, with the stake back. Anything else loses. The return is 102.00% on average.',
  });
}
