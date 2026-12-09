// Map Colors: six regions on a map, and every pair of regions either touches or does not, each of the 15 pairs drawn on its own (all 2^15 = 32,768 maps equally likely). The game
// colors the map so that no two touching regions share a color, using as few colors as it can: that number, 1 to 6, is the map's chromatic number. It decides the pay as a
// multiple of the stake (stake back inside it): most maps need 3 colors and pay little, 4 and 5 pay more, and the two extremes, a map where nothing touches (1 color) and a map where
// everything touches (6 colors), are one map each and share the top pay. Exact over all 32,768 maps (tools/simulate-mapcolors.mjs). Pure functions only, so the simulator runs the
// same code as the game.
export const REGIONS = 6;
export const OUTCOMES = 32768;

/** The 15 pairs of regions, in a fixed order; bit k of a map's number says whether pair k touches. */
export const PAIRS = [];
for (let a = 0; a < REGIONS; a++) for (let b = a + 1; b < REGIONS; b++) PAIRS.push([a, b]);

/** The bands: 1 or 6 colors (one map each), then 2, 3, 4 and 5 colors. */
export const BAND_LABELS = ['1 or 6', '2', '3', '4', '5'];
/** Pay (a multiple of the stake) by band. Return 96.0000%. */
export const PAYS = [1058.24, 1, 0.4, 2, 30];
/** The Boost: 1 or 6 colors pay 1699.28x and 5 colors pay 34x, for a 102% return. */
export const BOOST_PAYS = [1699.28, 1, 0.4, 2, 34];
/** The Wild table (the player's choice, 2026-12-09): the same 96.0000% return with the money moved to the rare rows. Three colors pay nothing, two pay 0.5x, four pay 4x, five 40x and the two extreme maps 930.64x. */
export const WILD_PAYS = [930.64, 0.5, 0, 4, 40];
/** The Boost's Wild table: the same 102.0000% return, the extremes 1,571.68x and five colors 44x. */
export const BOOST_WILD_PAYS = [1571.68, 0.5, 0, 4, 44];

/** The pairs that touch, for a map number. */
export const edgesOf = (map) => PAIRS.filter((_, k) => (map >> k) & 1);

/**
 * Color a map with as few colors as possible, by trying 1, 2, 3 ... colors and searching region by region. Returns { colors, coloring } where coloring[i] is the color
 * (0 up) of region i. The search is exhaustive, so the number of colors it stops at is the fewest there can be.
 */
export function colorMap(map) {
  const edges = edgesOf(map);
  const touches = Array.from({ length: REGIONS }, () => []);
  for (const [a, b] of edges) { touches[a].push(b); touches[b].push(a); }
  for (let k = 1; k <= REGIONS; k++) {
    const col = Array(REGIONS).fill(-1);
    const go = (v) => {
      if (v === REGIONS) return true;
      for (let c = 0; c < k; c++) {
        if (touches[v].some((u) => u < v && col[u] === c)) continue;
        col[v] = c;
        if (go(v + 1)) return true;
        col[v] = -1;
      }
      return false;
    };
    if (go(0)) return { colors: k, coloring: col };
  }
  throw new Error('a map always needs at most 6 colors');
}

/** The fewest colors a map needs. */
export const colorsNeeded = (map) => colorMap(map).colors;

/** The band (0..4) for a number of colors. */
export const bandOf = (colors) => (colors === 1 || colors === 6 ? 0 : colors - 1);

/** Units returned for a stake in units (whole ₿) and a map number. Whole cents for whole-₿ stakes. */
export const returnFor = (stake, map, pays = PAYS) => Math.round(stake * pays[bandOf(colorsNeeded(map))]);

/** Every map, as its number 0..32767. */
export function* allOutcomes() {
  for (let n = 0; n < OUTCOMES; n++) yield n;
}
