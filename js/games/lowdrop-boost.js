// Low Card Drop Boost: the Low Card Drop rule with a lowest face of 4, 5 and 6 paying 7.5x, 40x and 578.72x (Wild 8.5x, 32x and 1122.22x), a 102.0000% return, exact on both tables
// (tools/simulate-lowdrop.mjs, all 7,776 rolls).
import { mountLow } from './lowdrop.js';
import { BOOST_PAYS, BOOST_WILD_PAYS } from './lowdrop-math.js';

export function mount(root, ctx) {
  return mountLow(root, ctx, { pays: BOOST_PAYS, wild: BOOST_WILD_PAYS, title: 'Low Card Drop Boost', pct: 102 });
}
