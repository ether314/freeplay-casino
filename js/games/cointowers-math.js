// Coin Towers: six coins are dropped at random onto six piles in a row (each coin picks a pile: 6^6 = 46,656 equally likely drops). Then the towers play Bulgarian solitaire: take one coin
// from every pile, and the coins taken make a new pile; repeat. Six coins always end in the staircase 3-2-1 within 6 rounds, and it stays there. The number of rounds it takes, 0 to 6, pays:
// 7,200 / 450 / 7,380 / 12,606 / 1,020 / 1,800 / 16,200 drops. Pays are multiples of the stake (stake back inside), exact over all drops (tools/simulate-cointowers.mjs). Pure functions only,
// so the simulator runs the same code as the game.
export const COINS = 6;
export const PILES = 6;
export const DROPS = 46656;
export const STAIRS = [3, 2, 1];

/** Drops by rounds to the staircase 0..6, counted in tools/simulate-cointowers.mjs. */
export const COUNTS = [7200, 450, 7380, 12606, 1020, 1800, 16200];
/** Pay (a multiple of the stake) by rounds 0..6. 96.0000%: 7,200 x 1 + 450 x 6.85 + 7,380 x 0.6 + 12,606 x 0.51 + 1,020 x 8.01 + 1,800 x 5 + 16,200 x 0.4 = 44,789.76 = 0.96 x 46,656. */
export const PAYS = [1, 6.85, 0.6, 0.51, 8.01, 5, 0.4];
/** The Boost: 1, 3, 4 and 5 rounds pay 9.46x, 0.52x, 8.95x and 5.3x, for a 102.0000% return (450 x 2.61 + 12,606 x 0.01 + 1,020 x 0.94 + 1,800 x 0.3 = 2,799.36 more). */
export const BOOST_PAYS = [1, 9.46, 0.6, 0.52, 8.95, 5.3, 0.4];
/** The Wild table: the same 96% return, but 6 rounds (16,200 drops in 46,656) pays nothing and the money moves to the other counts. */
export const WILD_PAYS = [1, 2.49, 1.5, 0.51, 8.01, 6, 0];
/** The Boost's Wild table: the same +2.61, +0.01, +0.94 and +0.30 on 1, 3, 4 and 5 rounds, for an exact 102.0000%. */
export const BOOST_WILD_PAYS = [1, 5.1, 1.5, 0.52, 8.95, 6.3, 0];

/** The pile sizes of a drop (an array of COINS piles 0 to 5, one per coin), tallest first, empty piles left out. */
export function towersOf(drop) {
  const n = new Array(PILES).fill(0);
  for (const p of drop) n[p]++;
  return n.filter((v) => v > 0).sort((a, b) => b - a);
}
/** One round of Bulgarian solitaire on a list of pile sizes (tallest first). */
export const round = (s) => [...s.map((v) => v - 1).filter((v) => v > 0), s.length].sort((a, b) => b - a);
export const isStairs = (s) => s.length === STAIRS.length && s.every((v, i) => v === STAIRS[i]);
/** Play a drop out: the list of states from the first towers to the staircase (rounds + 1 states) and the rounds. */
export function play(drop) {
  let s = towersOf(drop);
  const states = [s];
  while (!isStairs(s)) { s = round(s); states.push(s); }
  return { states, rounds: states.length - 1 };
}
export const roundsOf = (drop) => play(drop).rounds;

/** Units returned for a stake in units (whole ₿) and a drop. Whole cents for whole-₿ stakes. */
export const returnFor = (stake, drop, pays = PAYS) => Math.round(stake * pays[roundsOf(drop)]);

/** Every drop, as arrays of COINS piles 0 to 5. */
export function* allDrops() {
  for (let n = 0; n < DROPS; n++) {
    const a = [];
    let m = n;
    for (let i = 0; i < COINS; i++) { a.push(m % PILES); m = Math.floor(m / PILES); }
    yield a;
  }
}
