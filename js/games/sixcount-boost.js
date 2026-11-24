// Six Count Boost: the Six Count rule with the winning pay { 0: 0, 1: 0.28, 2: 1.77, 3: 9.61, 4: 53.22 } to 1. Exact: (500 × 1.28 + 150 × 2.77 + 20 × 10.61 + 1 × 54.22) / 1296 = 102.0000%.
// (tools/simulate-sixcount.mjs).
import { mountSixCount } from './sixcount.js';
import { BOOST_PAY } from './sixcount-math.js';

export function mount(root, ctx) {
  return mountSixCount(root, ctx, {
    pay: BOOST_PAY,
    title: 'Six Count Boost',
    subtitle: 'Four dice · 102% return',
    note: 'Four dice. Each six pays on the count: one six 0.28 to 1, two 1.77 to 1, three 9.61 to 1 and four 53.22 to 1, and no six loses. The return is 102% on average. Play money.',
  });
}
