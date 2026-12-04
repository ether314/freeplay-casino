// Triple Seven Boost: the Triple Seven reels on a boosted paytable (cherries 17:1 and bells 16:1). The return is 102.05%
// on average, so the house pays back more than it takes. Player-favored. Checked in tools/simulate-triple.mjs.
import { mountTriple } from './triple.js';
import { BOOST_PAY } from './triple-math.js';

export function mount(root, ctx) {
  return mountTriple(root, ctx, {
    pay: BOOST_PAY,
    title: 'Triple Seven Boost',
    subtitle: 'Player-favored · 102% return',
    pays: [`Three sevens\u00a0· ${BOOST_PAY.seven}:1`, `Three bars\u00a0· ${BOOST_PAY.bar}:1`, `Three bells\u00a0· ${BOOST_PAY.bell}:1`, `Three cherries\u00a0· ${BOOST_PAY.cherry}:1`, `Cherry on the first reel\u00a0· ${BOOST_PAY.firstCherry}:1`],
    note: 'Player-favored: the same reels as Triple Seven, with a richer paytable. The return is 102.05% on average, so over time the house pays back more than it takes.',
  });
}
