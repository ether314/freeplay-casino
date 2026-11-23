// Cherry Scatter: a three-reel slot with a two-row window. Each reel is a 20-stop strip and shows its stop and the one below
// it, so six cells are visible. Cherries pay anywhere in the window (a scatter pay), by how many show:
// three pay 1.5×, four 3×, five 12× and all six 65.5× the stake (stake included); fewer than three lose.
// The return is exact over all 8,000 reel stops: 96.0187%. Pure functions only, so tools/simulate-cherryscatter.mjs can enumerate them.
export const STOPS = 20;
export const CHERRY_AT = [0, 1, 7, 8, 14, 15]; // three pairs of cherries on every strip
const FILLER = ['bell', 'bar', 'seven']; // the other stops: pictures only, they pay nothing
export const STRIP = Array.from({ length: STOPS }, (_, i) => (CHERRY_AT.includes(i) ? 'cherry' : FILLER[i % FILLER.length]));

export const PAY = { 3: 1.5, 4: 3, 5: 12, 6: 65.5 }; // returned multiple by cherries in the window
// Player-favoured variant: 1.6×, 3.2×, 12.8× and 68.6×, for a return of 101.9925%.
export const BOOST_PAY = { 3: 1.6, 4: 3.2, 5: 12.8, 6: 68.6 };

/** The two symbols a reel shows when it stops at `stop`: the stop and the one below it. */
export const windowAt = (stop) => [STRIP[stop], STRIP[(stop + 1) % STOPS]];

/** Cherries showing across three reels stopped at the given stops. */
export const cherriesIn = (stops) => stops.reduce((n, s) => n + windowAt(s).filter((x) => x === 'cherry').length, 0);

/** Units returned for a stake and a cherry count. Whole cents for whole-dollar stakes. */
export const returnFor = (stake, cherries, pay = PAY) => Math.round(stake * (pay[cherries] ?? 0));
