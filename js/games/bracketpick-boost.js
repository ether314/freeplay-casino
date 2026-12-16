// Bracket Pick Boost: the Bracket Pick rule with pays of 24.48 / w: 3.06x for Ruby, 6.12x for Sky and 4.08x for Moss and Sun, a 102.0000% return for every choice, exact over the 24 outcomes (tools/simulate-bracketpick.mjs).
import { mountBracket } from './bracketpick.js';
import { BOOST_PAYS } from './bracketpick-math.js';

export function mount(root, ctx) {
  return mountBracket(root, ctx, { pays: BOOST_PAYS, title: 'Bracket Pick Boost', pct: 102 });
}
