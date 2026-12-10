// Round Robin: five players, A to E, each meet every other player once: ten matches in all, and every match is won by one of its two players with equal chance, so there
// are 2^10 = 1,024 equally likely sets of results. Each player's wins are counted, and the table is judged by the best score and by how many players share it: a lone champion
// with 4 wins (320 sets), a lone leader with 3 wins (280), a tie of two players at 3 wins (360), a tie of three at 3 wins (40), or everyone level on 2 wins (24 sets, 2-2 for
// all five, a circle where each player beats two and loses to two). No set gives two players 4 wins, since they play each other. The class pays, as a multiple of the stake
// (stake back inside it). Exact over all 1,024 sets (tools/simulate-roundrobin.mjs). Pure functions only, so the simulator runs the same code as the game.
export const PLAYERS = 5;
export const MATCHES = 10;
export const OUTCOMES = 1024;
export const NAMES = ['A', 'B', 'C', 'D', 'E'];

/** The ten matches, as [first, second] players in a fixed order. */
export const PAIRS = [];
for (let a = 0; a < PLAYERS; a++) for (let b = a + 1; b < PLAYERS; b++) PAIRS.push([a, b]);

/** The five classes: a lone champion, a lone leader, a tie of two, a tie of three, everyone level. */
export const BAND_LABELS = ['Lone champion (4 wins)', 'Lone leader (3 wins)', 'Two tied at 3 wins', 'Three tied at 3 wins', 'Everyone level (2-2)'];
export const COUNTS = [320, 280, 360, 40, 24];
/** Pay (a multiple of the stake) by class. 96.0000%: 320 x 0.5 + 280 x 0.7 + 360 x 0.8 + 40 x 3.01 + 24 x 9.11 = 983.04 = 0.96 x 1,024. */
export const PAYS = [0.5, 0.7, 0.8, 3.01, 9.11];
/** The Boost: a tie of three and everyone level pay 3.61 and 10.67, for a 102.0000% return (40 x 0.6 + 24 x 1.56 = 61.44 more). */
export const BOOST_PAYS = [0.5, 0.7, 0.8, 3.61, 10.67];
/** The Wild table: the same 96% return, but a lone champion or a lone leader (600 sets in 1,024) pays nothing and the money moves to the ties. */
export const WILD_PAYS = [0, 0, 1.5, 6, 8.46];
/** The Boost's Wild table: the same +0.6 and +1.56, for an exact 102.0000%. */
export const BOOST_WILD_PAYS = [0, 0, 1.5, 6.6, 10.02];

/** The winner of each of the ten matches, as player numbers, from a set of results `bits` (an array of ten 0s and 1s: 0 means the first player of the pair won). */
export const winnersOf = (bits) => bits.map((b, i) => PAIRS[i][b ? 1 : 0]);

/** Each player's wins. */
export const winsOf = (bits) => {
  const w = new Array(PLAYERS).fill(0);
  for (const p of winnersOf(bits)) w[p]++;
  return w;
};

/** The class 0 to 4 of a table of wins. */
export function bandOf(wins) {
  const top = Math.max(...wins);
  const tied = wins.filter((x) => x === top).length;
  if (top === 4) return 0;
  if (top === 2) return 4;
  return tied === 1 ? 1 : tied === 2 ? 2 : 3;
}

/** The players at the top of the table. */
export const leadersOf = (wins) => wins.map((w, p) => (w === Math.max(...wins) ? p : -1)).filter((p) => p >= 0);

/** Units returned for a stake in units (whole ₿) and a set of results. Whole cents for whole-₿ stakes. */
export const returnFor = (stake, bits, pays = PAYS) => Math.round(stake * pays[bandOf(winsOf(bits))]);

/** Every set of results, as arrays of ten 0s and 1s. */
export function* allResults() {
  for (let n = 0; n < OUTCOMES; n++) yield Array.from({ length: MATCHES }, (_, i) => (n >> i) & 1);
}
