// Gem Rush Boost: the flat Gem Rush machine on a boosted paytable that returns 102% on average. Player-favored.
import * as slots from './slots.js';
import { BOOST_PAYTABLE, BOOST_SCATTER_PAY } from './slots-math.js';

export const RETURN = 1.02;

export function mount(root, ctx) {
  return slots.mount(root, { ...ctx, pay: BOOST_PAYTABLE, scatterPay: BOOST_SCATTER_PAY, title: 'GEM RUSH BOOST', returnPct: 102 });
}
