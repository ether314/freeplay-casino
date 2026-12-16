// Frog Pond: a frog sits on the bank (pad 0) and makes four hops, each one pad or two pads, equally likely: 2^4 = 16 equally likely hop sequences (bit i of the sequence number is hop i, 0 for one pad and 1 for two).
// It lands on some of the pads 1 to 8, so the player picks a pad the frog will land on. A pad it lands on in w of the 16 sequences pays 15.36 / w, but only when that is an exact hundredth: pad 1 is landed on in 8 (1.92x),
// pad 2 in 12 (1.28x), pad 6 in 8 (1.92x), pad 7 in 4 (3.84x) and pad 8 in 1 (15.36x). Pads 3, 4 and 5 (landed on in 10, 11 and 10) would pay 1.536x, 1.396x and 1.536x, which are not whole hundredths, so no bet is taken on them.
// Every pad on offer returns exactly 96.0000% (Boost 16.32 / w: 2.04x, 1.36x, 2.04x, 4.08x, 16.32x, 102.0000%). Pays are multiples of the stake (stake back inside), exact over the 16 sequences for every pad
// (tools/simulate-frogpond.mjs). Pure functions only.
export const HOPS = 4;
export const SEQUENCES = 16;
export const PADS = 8;
/** The pads a bet is taken on, and how many of the 16 sequences land on each. */
export const OFFERED = [1, 2, 6, 7, 8];
export const COUNTS = [8, 12, 8, 4, 1];
/** Pay by offered pad (the order of OFFERED). 96.0000%: w / 16 x 15.36 / w = 0.96. */
export const PAYS = [1.92, 1.28, 1.92, 3.84, 15.36];
/** Boost, 102.0000%: 16.32 / w. */
export const BOOST_PAYS = [2.04, 1.36, 2.04, 4.08, 16.32];
/** The hop lengths of a sequence number: bit i is hop i, 1 or 2 pads. */
export const hopsOf = (n) => Array.from({ length: HOPS }, (_, i) => ((n >> i) & 1) + 1);
/** The pads the frog lands on, in order (the running totals of its hops). */
export const landingsOf = (n) => { let s = 0; return hopsOf(n).map((x) => (s += x)); };
/** Units returned for a stake, the sequence and the index (in OFFERED) of the pad picked. */
export const returnFor = (stake, n, pick, pays = PAYS) => (landingsOf(n).includes(OFFERED[pick]) ? Math.round(stake * pays[pick]) : 0);
