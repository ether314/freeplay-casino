// Rope Knots: seven ropes lie in a bag, each with two ends (14 ends in all). The ends are tied together in pairs at random: all 13 x 11 x 9 x 7 x 5 x 3 x 1 = 135,135 ways to pair the 14 ends are
// equally likely. Tying ropes end to end makes loops; the number of loops, 1 to 7, pays: 46,080 / 56,448 / 25,984 / 5,880 / 700 / 42 / 1 pairings (7 loops: every rope tied to itself). Pays are
// multiples of the stake (stake back inside), exact over all pairings (tools/simulate-ropeknots.mjs). Pure functions only, so the simulator runs the same code as the game.
export const ROPES = 7;
export const ENDS = 14;
export const PAIRINGS = 135135;
/** The number of choices for each tie, in order: the lowest free end picks one of the others still free. */
export const RADIX = [13, 11, 9, 7, 5, 3, 1];

/** Pairings by loops 1..7 (index 0 unused), counted in tools/simulate-ropeknots.mjs. */
export const COUNTS = [0, 46080, 56448, 25984, 5880, 700, 42, 1];
/** Pay (a multiple of the stake) by loops 1..7. 96.0000%: 46,080 x 0.5 + 56,448 x 0.6 + 25,984 x 1 + 5,880 x 3 + 700 x 20 + 42 x 300 + 1 x 2,596.8 = 129,729.6 = 0.96 x 135,135. */
export const PAYS = [0, 0.5, 0.6, 1, 3, 20, 300, 2596.8];
/** The Boost: 4, 5, 6 and 7 loops pay 3.2x, 22x, 320x and 7,288.9x, for a 102.0000% return (5,880 x 0.2 + 700 x 2 + 42 x 20 + 4,692.1 = 8,108.1 more). */
export const BOOST_PAYS = [0, 0.5, 0.6, 1, 3.2, 22, 320, 7288.9];
/** The Wild table: the same 96% return, but 1 or 2 loops (102,528 pairings in 135,135) pays nothing and the money moves to the others. */
export const WILD_PAYS = [0, 0, 0, 2.5, 6, 25, 200, 3589.6];
/** The Boost's Wild table: the same +0.2, +2, +20 and +4,692.1 on 4 to 7 loops, for an exact 102.0000%. */
export const BOOST_WILD_PAYS = [0, 0, 0, 2.5, 6.2, 27, 220, 8281.7];

/** Turn a list of seven choices (choice i is 0 to RADIX[i] - 1) into the pairing: pair[end] = the end it is tied to. Ends 2k and 2k + 1 are the two ends of rope k. */
export function pairingOf(choices) {
  const pair = new Array(ENDS).fill(-1);
  choices.forEach((c) => {
    const a = pair.indexOf(-1);
    let k = c;
    let b = a + 1;
    for (; ; b++) if (pair[b] < 0 && k-- === 0) break;
    pair[a] = b;
    pair[b] = a;
  });
  return pair;
}
/** The ties as a list of [end, end], lowest first, and the loops: each loop is the list of ropes (0 to 6) met in order. */
export function loopsOf(pair) {
  const ties = [];
  pair.forEach((b, a) => { if (a < b) ties.push([a, b]); });
  const seen = new Array(ROPES).fill(false);
  const loops = [];
  for (let r = 0; r < ROPES; r++) {
    if (seen[r]) continue;
    const loop = [];
    let e = 2 * r;
    do {
      seen[e >> 1] = true;
      loop.push(e >> 1);
      e = pair[e ^ 1];
    } while (e !== 2 * r && e !== 2 * r + 1);
    loops.push(loop);
  }
  return { ties, loops };
}
export const loopCount = (choices) => loopsOf(pairingOf(choices)).loops.length;

/** Units returned for a stake in units (whole ₿) and a list of choices. Whole cents for whole-₿ stakes. */
export const returnFor = (stake, choices, pays = PAYS) => Math.round(stake * pays[loopCount(choices)]);

/** Every list of choices (mixed radix 13, 11, 9, 7, 5, 3, 1). */
export function* allChoices() {
  for (let n = 0; n < PAIRINGS; n++) {
    const a = [];
    let m = n;
    for (const r of RADIX) { a.push(m % r); m = Math.floor(m / r); }
    yield a;
  }
}
