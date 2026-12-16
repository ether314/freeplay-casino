// Dart Aim: a dartboard of three rings (bull, middle, outer) cut into 12 wedges. After Deal the player picks where to aim: the Center, the Middle or the Edge. The dart lands in wedge n (0 to 11, equally likely); how many wedges
// count as each ring depends on the aim, because a dart aimed at the center is likelier to stay near it: Center puts wedges 0 to 5 in the bull, 6 to 9 in the middle ring and 10 to 11 in the outer ring (6, 4, 2 of 12);
// Middle 2, 6, 4; Edge 1, 3, 8. Each ring pays 3.84 / (its wedges), so each ring is worth 0.32 of the stake and every aim returns exactly 96.0000%: Center 0.64x, 0.96x, 1.92x; Middle 1.92x, 0.64x, 0.96x;
// Edge 3.84x, 1.28x, 0.48x. Boost 4.08 / wedges: Center 0.68x, 1.02x, 2.04x; Middle 2.04x, 0.68x, 1.02x; Edge 4.08x, 1.36x, 0.51x (102.0000%). Pays are multiples of the stake (stake back inside),
// exact over the 12 wedges for every aim (tools/simulate-dartaim.mjs). Pure functions only.
export const WEDGES = 12;
export const AIMS = ['Center', 'Middle', 'Edge'];
export const RINGS = ['Bull', 'Middle ring', 'Outer ring'];
/** Wedges in each ring for each aim: bull, middle, outer. */
export const COUNTS = [[6, 4, 2], [2, 6, 4], [1, 3, 8]];
/** Pay by aim and ring. 96.0000%: each ring is wedges / 12 x 3.84 / wedges = 0.32. */
export const PAYS = [[0.64, 0.96, 1.92], [1.92, 0.64, 0.96], [3.84, 1.28, 0.48]];
/** Boost, 102.0000%: each ring is worth 0.34. */
export const BOOST_PAYS = [[0.68, 1.02, 2.04], [2.04, 0.68, 1.02], [4.08, 1.36, 0.51]];
/** The ring (0 bull, 1 middle, 2 outer) wedge n falls in for an aim. */
export const ringOf = (aim, n) => (n < COUNTS[aim][0] ? 0 : n < COUNTS[aim][0] + COUNTS[aim][1] ? 1 : 2);
/** Units returned for a stake, the aim and the wedge. */
export const returnFor = (stake, aim, n, pays = PAYS) => Math.round(stake * pays[aim][ringOf(aim, n)]);
