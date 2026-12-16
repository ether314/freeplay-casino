// Hot and Cold Boost: the Hot and Cold rule with an exact pick paying 0.54x more on every number (6.68x on 1 and 9 down to 4.78x on 5), for a 102.0000% return on every number, exact over all nine hidden numbers
// (tools/simulate-hotcold.mjs).
import { mountDig } from './hotcold.js';
import { BOOST_PAYS } from './hotcold-math.js';

export function mount(root, ctx) {
  return mountDig(root, ctx, { pays: BOOST_PAYS, title: 'Hot and Cold Boost', pct: 102 });
}
