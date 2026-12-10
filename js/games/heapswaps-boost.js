// Heap Swaps Boost: the Heap Swaps rule with no swaps paying 9.59x and nine or ten swaps 97.8x (the Wild table 13.62x and 98.7x), for a 102.0000% return, exact
// on both tables (tools/simulate-heapswaps.mjs, all 5,040 orders).
import { mountHeap } from './heapswaps.js';
import { BOOST_PAYS, BOOST_WILD_PAYS } from './heapswaps-math.js';

export function mount(root, ctx) {
  return mountHeap(root, ctx, { pays: BOOST_PAYS, wild: BOOST_WILD_PAYS, title: 'Heap Swaps Boost', pct: 102 });
}
