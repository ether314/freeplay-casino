// Fortune Wheel math, shared by the browser and tools/simulate-arcade.mjs. No DOM in here.
//
// 32 equal wedges, so every wedge is exactly a 1 in 32 chance. The wedge list is the whole house edge:
// the multipliers add up to 31, so the exact return is 31 / 32 = 96.875%.

// Multiplier of your bet for each wedge, clockwise from the top. Zeros alternate with prizes so it reads clearly.
export const WEDGES = [
  0, 0.5, 0, 2, 0, 1, 0, 0.5, 0, 5, 0, 0.5, 0, 1.5, 0, 0.5,
  0, 10, 0, 1, 0, 0.5, 0, 2, 0, 3, 0, 1.5, 0, 0.5, 0, 1,
];

export const rtp = () => WEDGES.reduce((a, b) => a + b, 0) / WEDGES.length;
export const winShare = () => WEDGES.filter((m) => m > 1).length / WEDGES.length;

/** Draws the whole spin up front: which wedge, and where inside it the pointer settles (cosmetic only). */
export function spin(bet, randInt) {
  const wedge = randInt(WEDGES.length);
  const mult = WEDGES[wedge];
  return { wedge, mult, total: Math.round(bet * mult), offset: 0.2 + 0.6 * (randInt(1000) / 1000) };
}
