// Shut the Box: tiles 1 to 9 stand open. Roll, then close open tiles that add up to the roll; roll again. Two dice, or one die once the open tiles add
// to 6 or less. The game ends when nothing adds to the roll, and the score is the sum of the tiles still open (0 is a shut box): low scores pay.
// Pure functions only (no DOM), shared by the game and tools/simulate-shutbox.mjs. The open tiles are a bit mask: bit 0 is tile 1.
export const ALL = 511;
export const tilesOf = (mask) => [1, 2, 3, 4, 5, 6, 7, 8, 9].filter((t) => mask & (1 << (t - 1)));
export const sumOf = (mask) => tilesOf(mask).reduce((a, t) => a + t, 0);
export const diceFor = (mask) => (sumOf(mask) <= 6 ? 1 : 2);

/** Every group of open tiles that adds to the roll, as masks. */
export function options(mask, roll) {
  const out = [];
  for (let sub = mask; sub > 0; sub = (sub - 1) & mask) if (sumOf(sub) === roll) out.push(sub);
  return out;
}
/** The plain rule, used when a player leaves: close the group with the largest tile (then the next largest, and so on). Masks order that way. */
export const plainPick = (mask, roll) => options(mask, roll).reduce((a, b) => Math.max(a, b), 0);

/** [total, ways] for a roll of one or two dice. */
export const ROLLS = { 1: [1, 2, 3, 4, 5, 6].map((t) => [t, 1]), 2: [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((t) => [t, 6 - Math.abs(t - 7)]) };

/** A pay table: the first row whose `max` is at least the score pays `pay` times the stake, the stake included; no row, no pay. */
export const PAYS = [{ max: 0, pay: 5.5 }, { max: 4, pay: 2.5 }, { max: 7, pay: 0.75 }];
/** The player-favored table. */
export const BOOST_PAYS = [{ max: 0, pay: 5.75 }, { max: 4, pay: 2.5 }, { max: 7, pay: 1.04 }];
export const payFor = (score, pays = PAYS) => pays.find((r) => score <= r.max)?.pay ?? 0;
/** Cents paid back for a stake in cents, the stake included. */
export const returnFor = (stake, score, pays = PAYS) => Math.round(stake * payFor(score, pays));

/** The value of every position with best play, in stakes: value[mask] before a roll. */
export function solve(pays = PAYS) {
  const value = new Array(512);
  for (let mask = 0; mask <= ALL; mask++) {
    if (mask === 0) { value[0] = payFor(0, pays); continue; }
    const n = diceFor(mask);
    let v = 0;
    for (const [roll, ways] of ROLLS[n]) v += (ways / (n === 1 ? 6 : 36)) * best(value, mask, roll, pays).value;
    value[mask] = v;
  }
  return value;
}
/** The best group to close for this roll (0 when none adds up, which ends the game), and what the position is then worth. */
export function best(value, mask, roll, pays = PAYS) {
  let pick = 0;
  let v = -1;
  for (const sub of options(mask, roll)) if (value[mask & ~sub] > v) { v = value[mask & ~sub]; pick = sub; }
  return pick ? { pick, value: v } : { pick: 0, value: payFor(sumOf(mask), pays) };
}
