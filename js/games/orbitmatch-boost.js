// Orbit Match Boost: the Orbit Match rule with six matches paying 145.52x instead of 104.15x, for a 101.9993% return, exact
// (tools/simulate-orbitmatch.mjs, all 16,777,216 pairs of rings).
import { mountOrbit } from './orbitmatch.js';
import { BOOST_PAYS, BOOST_WILD_PAYS } from './orbitmatch-math.js';

export function mount(root, ctx) {
  return mountOrbit(root, ctx, { pays: BOOST_PAYS, wild: BOOST_WILD_PAYS, title: 'Orbit Match Boost', pct: 102 });
}
