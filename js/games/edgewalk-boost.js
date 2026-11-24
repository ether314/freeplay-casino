// Edge Walk Boost: the same walk with each pick paying exactly 102% (tools/simulate-edgewalk.mjs).
import { mountEdgeWalk } from './edgewalk.js';
import { BOOST_MULTIPLES } from './edgewalk-math.js';

export function mount(root, ctx) {
  return mountEdgeWalk(root, ctx, {
    multiples: BOOST_MULTIPLES,
    title: 'Edge Walk Boost',
    subtitle: 'Walk from 0 · reach an edge first · 102% return',
    note: 'The same walk, with each pick paying 102%. Reaching +2 first returns 1.53 times the stake, and reaching -4 first returns 3.06 times. Both return exactly 102%.',
  });
}
