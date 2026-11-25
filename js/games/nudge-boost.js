// Nudge Reels Boost: the Nudge Reels reels on a boosted paytable (cherries 13:1). The return is 102.00% on average, so the
// house pays back more than it takes. Player-favored. Checked in tools/simulate-nudge.mjs.
import { mountNudge } from './nudge.js';
import { BOOST_PAY, BOOST_PAIR } from './nudge-math.js';

export function mount(root, ctx) {
  return mountNudge(root, ctx, {
    pay: BOOST_PAY,
    pair: BOOST_PAIR,
    title: 'Nudge Reels Boost',
    subtitle: 'Player-favored · 102% return',
    pays: [
      `Three sevens · ${BOOST_PAY.seven}:1`,
      `Three bars · ${BOOST_PAY.bar}:1`,
      `Three bells · ${BOOST_PAY.bell}:1`,
      `Three cherries · ${BOOST_PAY.cherry}:1`,
      `Pair of sevens · ${BOOST_PAIR.seven}:1`,
      `Pair of bells · ${BOOST_PAIR.bell}:1`,
      'Pair of bars or cherries · stake back',
      'A pair one stop from a match is nudged to three',
    ],
    note: 'Player-favored: the same reels and nudge as Nudge Reels, with a richer cherry (13:1). The return is 102% on average, so over time the house pays back more than it takes.',
  });
}
