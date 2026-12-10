// Bit Flip Lights: a 3x3 grid of lights, all off. Four presses are drawn at random (each one of the 9 cells, 9^4 = 6,561 equally likely press lists); a press flips that light and the
// lights above, below, left and right of it. Pressing the same cell twice undoes itself, so the order does not matter, only which cells were pressed an odd number of times. The number of
// lights on at the end, 0 to 8 (9 cannot happen in four presses), pays: 225 / 96 / 192 / 1,024 / 1,920 / 1,424 / 848 / 736 / 96 lists. Pays are multiples of the stake (stake back inside),
// exact over all lists (tools/simulate-bitflip.mjs). Pure functions only, so the simulator runs the same code as the game.
export const SIDE = 3;
export const CELLS = 9;
export const PRESSES = 4;
export const LISTS = 6561;

/** Lists by lights on at the end 0..9 (9 never happens), counted in tools/simulate-bitflip.mjs. */
export const COUNTS = [225, 96, 192, 1024, 1920, 1424, 848, 736, 96, 0];
/** Pay (a multiple of the stake) by lights on 0..9. 96.0000%: 225 x 8 + 96 x 4.5 + 192 x 5 + 1,024 x 0.8 + 1,920 x 0.3 + 1,424 x 0.3 + 848 x 0.4 + 736 x 0.5 + 96 x 6.01 = 6,298.56 = 0.96 x 6,561. */
export const PAYS = [8, 4.5, 5, 0.8, 0.3, 0.3, 0.4, 0.5, 6.01, 0];
/** The Boost: 0 lights on pays 8.06x, 1 on 6.48x and 8 on 7.99x, for a 102.0000% return (225 x 0.06 + 96 x 1.98 + 96 x 1.98 = 393.66 more). */
export const BOOST_PAYS = [8.06, 6.48, 5, 0.8, 0.3, 0.3, 0.4, 0.5, 7.99, 0];
/** The Wild table: the same 96% return, but 4, 5 or 6 lights on (4,192 lists in 6,561) pays nothing and the money moves to the others. */
export const WILD_PAYS = [8, 6.43, 6, 1.2, 0, 0, 0, 1.2, 6.43, 0];
/** The Boost's Wild table: the same +0.06 and +1.98 on 0, 1 and 8 lights on, for an exact 102.0000%. */
export const BOOST_WILD_PAYS = [8.06, 8.41, 6, 1.2, 0, 0, 0, 1.2, 8.41, 0];

/** The lights a press of cell c (0 to 8, row by row) flips, as a bit mask over the 9 cells: the cell and its neighbors above, below, left and right. */
export const maskOf = (c) => {
  const r = Math.floor(c / SIDE), q = c % SIDE;
  let m = 1 << c;
  if (r > 0) m |= 1 << (c - SIDE);
  if (r < SIDE - 1) m |= 1 << (c + SIDE);
  if (q > 0) m |= 1 << (c - 1);
  if (q < SIDE - 1) m |= 1 << (c + 1);
  return m;
};
export const MASKS = Array.from({ length: CELLS }, (_, c) => maskOf(c));
export const popcount = (x) => { let n = 0; for (; x; x &= x - 1) n++; return n; };

/** Play a press list (an array of PRESSES cells): the light masks after each press, starting dark (PRESSES + 1 masks), and the number of lights on at the end. */
export function run(presses) {
  const states = [0];
  for (const c of presses) states.push(states[states.length - 1] ^ MASKS[c]);
  return { states, mask: states[states.length - 1], lit: popcount(states[states.length - 1]) };
}
export const litOf = (presses) => run(presses).lit;

/** Units returned for a stake in units (whole ₿) and a press list. Whole cents for whole-₿ stakes. */
export const returnFor = (stake, presses, pays = PAYS) => Math.round(stake * pays[litOf(presses)]);

/** Every press list, as arrays of PRESSES cells 0 to 8. */
export function* allLists() {
  for (let n = 0; n < LISTS; n++) {
    const a = [];
    let m = n;
    for (let i = 0; i < PRESSES; i++) { a.push(m % CELLS); m = Math.floor(m / CELLS); }
    yield a;
  }
}
