// Nudge Reels: the Triple Seven strips on one payline, with a nudge. Three of a kind pays by symbol. A pair of sevens or
// bells pays a small amount on its own. A pair whose third reel has a matching symbol one stop away is nudged: that reel
// moves one stop (forward first, then back) onto the match, and the row pays the three-of-a-kind amount. Pure functions
// only, so tools/simulate-nudge.mjs can enumerate all 8,000 reel stops.

import { STRIP, STOPS } from './triple-math.js';

export { STRIP, STOPS };

// Profit multiple for three of a kind, and for a nudged pair (the nudge completes the three).
export const PAY = { seven: 200, bar: 25, bell: 15, cherry: 10 };
// Profit multiple for a pair with no nudge available. Bars and cherries pay nothing unless the nudge completes them.
export const PAIR = { seven: 5, bar: 0, bell: 2, cherry: 0 };

// Player-favored variant: a richer cherry (13:1), for a 102.00% return (see tools/simulate-nudge.mjs).
export const BOOST_PAY = { seven: 200, bar: 25, bell: 15, cherry: 13 };
export const BOOST_PAIR = { seven: 5, bar: 0, bell: 2, cherry: 0 };

const at = (i) => STRIP[((i % STOPS) + STOPS) % STOPS];

/**
 * Resolve the three stops. Returns { row, shown, kind, sym, reel }:
 *   row   the symbols the reels stopped on,
 *   shown the row after any nudge (the same as row when nothing is nudged),
 *   kind  'three' | 'nudge' | 'pair' | 'none',
 *   sym   the symbol of the win or pair (null when none),
 *   reel  the index of the reel that was nudged (null unless kind is 'nudge').
 */
export function resolve(stops) {
  const row = stops.map((s) => STRIP[s]);
  const [a, b, c] = row;
  if (a && a === b && b === c) return { row, shown: row, kind: 'three', sym: a, reel: null };
  // Exactly one pair can match: the two equal symbols, with the third reel different.
  const pairs = [
    [a, b, 2, stops[2]],
    [a, c, 1, stops[1]],
    [b, c, 0, stops[0]],
  ];
  for (const [x, y, odd, stop] of pairs) {
    if (!x || x !== y || row[odd] === x) continue;
    const shown = row.slice();
    if (at(stop + 1) === x) {
      shown[odd] = x;
      return { row, shown, kind: 'nudge', sym: x, reel: odd };
    }
    if (at(stop - 1) === x) {
      shown[odd] = x;
      return { row, shown, kind: 'nudge', sym: x, reel: odd };
    }
    return { row, shown: row, kind: 'pair', sym: x, reel: null };
  }
  return { row, shown: row, kind: 'none', sym: null, reel: null };
}

/** Profit multiple for a set of stops under a paytable (0 = a losing result). */
export function profitFor(stops, pay = PAY, pair = PAIR) {
  const r = resolve(stops);
  if (r.kind === 'three' || r.kind === 'nudge') return pay[r.sym];
  if (r.kind === 'pair') return pair[r.sym];
  return 0;
}

/**
 * Units returned for a stake on a set of stops. Whole units for whole-unit stakes. A pair with a zero pay is a push:
 * the stake comes back, so bars and cherries pairs with no nudge return the stake, and only no-match stops lose it.
 */
export const returnFor = (stake, stops, pay = PAY, pair = PAIR) => {
  const r = resolve(stops);
  if (r.kind === 'none') return 0;
  if (r.kind === 'pair') return Math.round(stake * (pair[r.sym] + 1));
  return Math.round(stake * (pay[r.sym] + 1));
};

/** Exact return of a paytable over all reel stops (a fraction, e.g. 0.96). */
export function rtpFor(pay = PAY, pair = PAIR) {
  let back = 0;
  for (let i = 0; i < STOPS; i++)
    for (let j = 0; j < STOPS; j++)
      for (let k = 0; k < STOPS; k++) back += returnFor(1, [i, j, k], pay, pair);
  return back / STOPS ** 3;
}
