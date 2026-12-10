// Round Robin Boost: the Round Robin rule with a tie of three and everyone level paying 3.61x and 10.67x (the Wild table 6.6x and 10.02x), for a 102.0000% return, exact on both
// tables (tools/simulate-roundrobin.mjs, all 1,024 sets of results).
import { mountRobin } from './roundrobin.js';
import { BOOST_PAYS, BOOST_WILD_PAYS } from './roundrobin-math.js';

export function mount(root, ctx) {
  return mountRobin(root, ctx, { pays: BOOST_PAYS, wild: BOOST_WILD_PAYS, title: 'Round Robin Boost', pct: 102 });
}
