// Crash maths, shared by Crash (js/games/crash.js) and Crash Boost (js/games/crash-boost.js).
// The crash point is drawn from one uniform number u in [0, 1): raw = rtp / (1 − u), rounded down to hundredths.
// For every x of 1.00× or more, P(point ≥ x) = rtp / x, so cashing out at x returns rtp of the stake on average.
// A point under 1.00× is a bust (point 0). On the base that is raw < 1, about 4% of rounds. On the boost raw is always
// at least 1.02, so no round busts and every crash point is at least 1.02×.
// tools/simulate-crash.mjs checks both by counting the game's own 1,000,000,000 draws.

/** Base return: cashing out at any target returns 96% of the stake on average. */
export const RTP = 0.96;
/** Boost return: the same draw with 102%. */
export const BOOST_RTP = 1.02;

/** Crash point in hundredths of a multiplier, or 0 for an instant bust. */
export const drawCrashPoint = (u, rtp = RTP) => {
  const raw = rtp / (1 - u);
  return Math.floor(raw * 100) / 100 < 1 ? 0 : Math.floor(raw * 100) / 100;
};
