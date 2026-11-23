// Four Dice Hands: roll four dice and the hand pays like a poker hand. Of the 1,296 rolls: four of a kind 6, three of a kind 120,
// two pair 90, a straight (four in a row, any order) 72, one pair 720, and nothing 288. Returns, stake included:
// four of a kind 63.36×, two pair 4×, three of a kind 3×, a straight 2×; a pair or nothing loses.
// The return is (6 × 63.36 + 120 × 3 + 90 × 4 + 72 × 2) / 1,296 = 96.00%, exact.
// Pure functions only, so tools/simulate-fourdice.mjs can enumerate all 1,296 rolls.
export const RETURN = { quad: 63.36, twopair: 4, trips: 3, straight: 2, pair: 0, none: 0 };
// Player-favoured variant: four of a kind returns 76.32×, the rest unchanged: (6 × 76.32 + 864) / 1,296 = 102.00% exactly.
export const BOOST_RETURN = { ...RETURN, quad: 76.32 };
export const NAMES = { quad: 'Four of a kind', twopair: 'Two pair', trips: 'Three of a kind', straight: 'Straight', pair: 'One pair', none: 'No match' };

/** The hand four dice make: 'quad', 'trips', 'twopair', 'pair', 'straight' (four in a row) or 'none'. */
export function hand(dice) {
  const counts = {};
  for (const d of dice) counts[d] = (counts[d] || 0) + 1;
  const shape = Object.values(counts).sort((a, b) => b - a).join('');
  if (shape === '4') return 'quad';
  if (shape === '31') return 'trips';
  if (shape === '22') return 'twopair';
  if (shape === '211') return 'pair';
  const sorted = dice.slice().sort((a, b) => a - b);
  return sorted[3] - sorted[0] === 3 ? 'straight' : 'none';
}

/** Units returned for a stake and a hand. Whole cents for whole-dollar stakes. */
export const returnFor = (stake, name, table = RETURN) => Math.round(stake * table[name]);
