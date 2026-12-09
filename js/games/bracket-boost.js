// Bracket Boost: the Bracket rule with a round-1 meeting paying 3.54x instead of 3.12x, for a 102.0000% return, exact
// (tools/simulate-bracket.mjs, all 56 slot pairs).
import { mountBracket } from './bracket.js';
import { BOOST_PAYS, BOOST_WILD_PAYS } from './bracket-math.js';

export function mount(root, ctx) {
  return mountBracket(root, ctx, { pays: BOOST_PAYS, wild: BOOST_WILD_PAYS, title: 'Bracket Boost', pct: 102 });
}
