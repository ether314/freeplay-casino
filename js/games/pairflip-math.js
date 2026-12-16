// Pair Flip: twelve face-down tiles hold six symbols, each on exactly two tiles (the layout is shuffled for every round). The player chooses a mode and then flips that many tiles of their own choosing:
//   Flip 2: win if the two tiles match (6 of the C(12,2) = 66 pairs of tiles: 1 in 11), pays 10.56x;
//   Flip 3: win if any two of the three tiles match (6 x 10 = 60 of the C(12,3) = 220 triples: 3 in 11), pays 3.52x;
//   Flip 4: win if the four tiles make two matching pairs (C(6,2) = 15 of the C(12,4) = 495 quadruples: 1 in 33), pays 31.68x.
// Each mode returns exactly 96.0000% (the pay is 0.96 x the odds against, an exact hundredth in all three). A shuffle puts every symbol on every pair of tiles equally, so which tiles the player flips cannot change
// the odds. Pays are multiples of the stake (stake back inside), exact for every choice of tiles (tools/simulate-pairflip.mjs). Pure functions only.
export const TILES = 12;
export const SYMBOLS = 6;
export const MODES = [2, 3, 4];
/** Pay for a win by mode. 96.0000%: 6/66 x 10.56 = 60/220 x 3.52 = 15/495 x 31.68 = 0.96. */
export const PAYS = [10.56, 3.52, 31.68];
/** Boost, 102.0000%: 1.02 x the odds against: 1.02 x 11 = 11.22, 1.02 x 11 / 3 = 3.74 and 1.02 x 33 = 33.66. */
export const BOOST_PAYS = [11.22, 3.74, 33.66];
export const WINS_OF = [6, 60, 15];
export const SUBSETS_OF = [66, 220, 495];
/** A layout is an array of 12 symbols (0 to 5), each twice. The identity layout, used to enumerate: pairs of tiles side by side. */
export const orderedLayout = () => Array.from({ length: TILES }, (_, i) => Math.floor(i / 2));
/** Does this choice of tiles (indexes into the layout) win in this mode (index into MODES)? */
export function wins(layout, flipped, mode) {
  const seen = {};
  for (const t of flipped) seen[layout[t]] = (seen[layout[t]] || 0) + 1;
  const counts = Object.values(seen);
  if (mode === 0) return counts.length === 1;
  if (mode === 1) return counts.some((c) => c >= 2);
  return counts.length === 2 && counts.every((c) => c === 2);
}
/** Units returned for a stake. */
export const returnFor = (stake, layout, flipped, mode, pays = PAYS) => (flipped.length === MODES[mode] && wins(layout, flipped, mode) ? Math.round(stake * pays[mode]) : 0);
