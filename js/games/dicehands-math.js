// Dice Hands: five dice are rolled (6^5 = 7,776 equally likely rolls) and the roll is ranked like a poker hand: five of a kind / four of a kind / full house / straight (1 to 5 or 2 to 6) / three of a
// kind / two pairs / one pair / nothing, which happen in 6 / 150 / 300 / 240 / 1,200 / 1,800 / 3,600 / 480 rolls. Pays are multiples of the stake (stake back inside), exact over all rolls
// (tools/simulate-dicehands.mjs). Pure functions only, so the simulator runs the same code as the game.
export const DICE = 5;
export const ROLLS = 7776;
/** The eight hands, best first. */
export const HANDS = ['Five of a kind', 'Four of a kind', 'Full house', 'Straight', 'Three of a kind', 'Two pairs', 'One pair', 'Nothing'];

/** Rolls by hand (HANDS order), counted in tools/simulate-dicehands.mjs. */
export const COUNTS = [6, 150, 300, 240, 1200, 1800, 3600, 480];
/** Pay (a multiple of the stake) by hand. 96.0000%: 6 x 168.16 + 150 x 6 + 300 x 5 + 240 x 2.5 + 1,200 x 1 + 1,800 x 0.6 + 3,600 x 0.3 + 480 x 0.2 = 7,464.96 = 0.96 x 7,776. */
export const PAYS = [168.16, 6, 5, 2.5, 1, 0.6, 0.3, 0.2];
/** The Boost: three of a kind, a straight, a full house, four and five of a kind pay 1.2x, 2.65x, 5.2x, 6.4x and 179.92x, for a 102.0000% return (1,200 x 0.2 + 240 x 0.15 + 300 x 0.2 + 150 x 0.4 + 6 x 11.76 = 466.56 more). */
export const BOOST_PAYS = [179.92, 6.4, 5.2, 2.65, 1.2, 0.6, 0.3, 0.2];
/** The Wild table: the same 96% return, but one pair or nothing (4,080 rolls in 7,776) pays nothing and the money moves to the better hands. */
export const WILD_PAYS = [74.16, 6, 6, 3, 1.5, 1, 0, 0];
/** The Boost's Wild table: the same increments as the Boost table, for an exact 102.0000%. */
export const BOOST_WILD_PAYS = [85.92, 6.4, 6.2, 3.15, 1.7, 1, 0, 0];

/** The hand of a roll (an array of 5 faces 1 to 6): its index in HANDS. */
export function handOf(dice) {
  const n = new Array(7).fill(0);
  for (const d of dice) n[d]++;
  const counts = n.slice(1).filter((c) => c > 0).sort((a, b) => b - a);
  if (counts[0] === 5) return 0;
  if (counts[0] === 4) return 1;
  if (counts[0] === 3 && counts[1] === 2) return 2;
  if (counts.length === 5 && (Math.max(...dice) - Math.min(...dice) === 4)) return 3;
  if (counts[0] === 3) return 4;
  if (counts[0] === 2 && counts[1] === 2) return 5;
  if (counts[0] === 2) return 6;
  return 7;
}
/** The dice that make up the hand (their positions), for lighting them: the matching dice, or all five for a straight. */
export function scoringAt(dice) {
  const h = handOf(dice);
  if (h === 7) return [];
  if (h === 3) return [0, 1, 2, 3, 4];
  const n = new Array(7).fill(0);
  for (const d of dice) n[d]++;
  return dice.map((d, i) => (n[d] >= 2 ? i : -1)).filter((i) => i >= 0);
}

/** The faces of a roll number n (0 to 7,775): five base-6 digits plus one. */
export const rollOf = (n) => Array.from({ length: DICE }, (_, i) => (Math.floor(n / 6 ** i) % 6) + 1);

/** Units returned for a stake in units (whole ₿) and a roll number. Whole cents for whole-₿ stakes. */
export const returnFor = (stake, n, pays = PAYS) => Math.round(stake * pays[handOf(rollOf(n))]);
