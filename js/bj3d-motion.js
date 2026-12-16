// The motion curves of Blackjack's rendered table that need no scene to be checked (art lane, 2026-12-14). js/bj3d.js uses them; tools/playtest/chip-hop.mjs
// checks them in Node. Lengths are in scene units (meters on the table: a chip is 7 cm across at 1.3 times life size... close enough that 9 mm reads as a hop).

/** How long the bet stack's settle lasts, in ms, once its last chip has touched the cloth. */
export const CHIP_HOP_MS = 300;

/** The height of a stack above the cloth during its settle: it hops 9 mm, comes down onto the cloth, hops 3 mm and stays. `p` runs from 0 to 1. */
export function chipHop(p) {
  if (!(p > 0) || p >= 1) return 0;
  if (p < 0.55) {
    const u = p / 0.55;
    return 0.009 * 4 * u * (1 - u);
  }
  const u = (p - 0.55) / 0.45;
  return 0.003 * 4 * u * (1 - u);
}
