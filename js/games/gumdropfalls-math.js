// Gumdrop Falls: the rules and the numbers. The game (js/games/gumdropfalls.js) and the simulator
// (tools/simulate-gumdropfalls.mjs) both play rounds through playRound() here, so the return that is simulated is the return that is played.
//
// The grid is 6 columns by 5 rows. A symbol pays anywhere when 8 or more of it are in view. Paying symbols burst, the ones above fall,
// new ones drop in from the top, and the grid pays again until nothing new pays (a cascade). Lollipops never burst: 4 or more in view
// when a spin's cascade ends pay and start 10 free spins. In the free spins, candy bombs carry a multiplier; when a spin's cascade ends,
// the bombs in view add up and multiply that spin's cascade win, and 3 or more lollipops add 5 spins.
//
// Every amount here is in hundredths of the bet, so all the arithmetic is whole numbers.

export const COLS = 6;
export const ROWS = 5;
export const CELLS = COLS * ROWS;

// The paying symbols, best first. A cell holds an index into NAMES.
export const SYMBOLS = ['gumdrop', 'star', 'bear', 'twist', 'strawberry', 'blueberry', 'pear', 'orange', 'lemon'];
export const LOLLY = 9; // the scatter
export const BOMB = 10; // the multiplier bomb (free spins only)
export const NAMES = [...SYMBOLS, 'lollipop', 'bomb'];
export const LABELS = ['Gumdrop', 'Star candy', 'Gummy bear', 'Twist candy', 'Strawberry', 'Blueberries', 'Pear', 'Orange', 'Lemon', 'Lollipop', 'Candy bomb'];

export const MIN_MATCH = 8;
/** The pay band a count falls in: 0 for 8 or 9, 1 for 10 or 11, 2 for 12 and up. */
export const tierOf = (n) => (n >= 12 ? 2 : n >= 10 ? 1 : 0);
export const TIER_LABELS = ['8–9', '10–11', '12+'];
// Hundredths of the bet for [8 or 9, 10 or 11, 12 or more] of a symbol.
export const PAYS = [
  [800, 2000, 8000], // gumdrop
  [300, 800, 3000], // star candy
  [200, 500, 2000], // gummy bear
  [150, 400, 1500], // twist candy
  [100, 250, 1000], // strawberry
  [80, 200, 800], // blueberries
  [60, 150, 600], // pear
  [40, 100, 400], // orange
  [25, 60, 250], // lemon
];

// Gumdrop Falls Boost (the player-favored version, about 102%) pays on this table instead. The draw and the rules are the same; every
// line is about 6% higher. The figures were set from the simulator's line-by-line counts (tools/simulate-gumdropfalls.mjs --breakdown),
// which give the return of any paytable, and then confirmed by simulating this one (--boost).
export const BOOST_PAYS = [
  [850, 2100, 8500], // gumdrop
  [320, 850, 3200], // star candy
  [210, 530, 2100], // gummy bear
  [160, 425, 1600], // twist candy
  [106, 265, 1060], // strawberry
  [85, 212, 850], // blueberries
  [64, 160, 640], // pear
  [42, 106, 425], // orange
  [27, 64, 265], // lemon
];

export const TRIGGER = 4; // lollipops that start the free spins
export const RETRIGGER = 3; // lollipops in a free spin that add spins
export const FREE_SPINS = 10;
export const EXTRA_SPINS = 5;
export const LOLLY_PAYS = { 4: 200, 5: 800, 6: 8000 };
export const BOOST_LOLLY_PAYS = { 4: 225, 5: 850, 6: 8500 };

export const ANTE_COST = 125; // the ante bet costs 1.25 times the bet (hundredths)
export const BUY_COST = 10000; // buying the free spins costs 100 times the bet (hundredths)
export const MAX_WIN = 1000000; // a round pays at most 10,000 times the bet (hundredths)

// ---------------------------------------------------------------------------------------------
// The draw. Each new cell is drawn from a table of 65,536 entries (a power of two, so a draw is one unbiased 16-bit number).
// A drawn paying symbol comes as a stack of one, two or three of itself in its column, which is what makes eight of a kind common enough
// to pay often. A lollipop or a bomb is always a single cell, and a column holds at most one lollipop.
// ---------------------------------------------------------------------------------------------
export const TABLE_SIZE = 65536;

/** Weights for the eleven cell kinds, in 65,536ths. base: a paid spin; ante: a spin with the ante bet on; free: a free spin. */
export const WEIGHTS = {
  base: [4126, 4862, 5585, 6298, 7002, 7698, 8559, 9410, 10253, 1743, 0],
  ante: [4099, 4830, 5549, 6258, 6957, 7649, 8504, 9350, 10187, 2153, 0],
  free: [4026, 4744, 5450, 6146, 6833, 7513, 8352, 9183, 10006, 1900, 1383],
};
/** The chance, in 256ths, that a drawn paying symbol is a stack of [one, two, three]. */
export const STACKS = [168, 74, 14];

// A bomb's multiplier is drawn from this table when the bomb is drawn (weights in 4,096ths).
export const BOMB_VALUES = [2, 3, 5, 8, 10, 15, 20, 25, 40, 50, 100, 200, 500, 1000];
export const BOMB_WEIGHTS = [700, 640, 560, 500, 440, 360, 290, 220, 150, 110, 70, 36, 14, 6];
export const BOMB_TABLE_SIZE = 4096;

function buildTable(weights, size, values = null) {
  const total = weights.reduce((a, b) => a + b, 0);
  if (total !== size) throw new Error(`weights add up to ${total}, not ${size}`);
  const t = values ? new Uint16Array(size) : new Uint8Array(size);
  let k = 0;
  weights.forEach((w, i) => {
    for (let j = 0; j < w; j++) t[k++] = values ? values[i] : i;
  });
  return t;
}

/**
 * A model is everything a round is decided by: the tables it is drawn from and the paytable it pays on. The shipped models are MODEL
 * (about 96%) and BOOST_MODEL (about 102%, Gumdrop Falls Boost); the tuner in the simulator builds others.
 */
export function buildModel({ weights = WEIGHTS, stacks = STACKS, bombWeights = BOMB_WEIGHTS, pays = PAYS, lollyPays = LOLLY_PAYS } = {}) {
  const stackTable = new Uint8Array(256);
  let k = 0;
  stacks.forEach((w, i) => {
    for (let j = 0; j < w; j++) stackTable[k++] = i + 1;
  });
  if (k !== 256) throw new Error(`stack weights add up to ${k}, not 256`);
  return {
    base: buildTable(weights.base, TABLE_SIZE),
    ante: buildTable(weights.ante, TABLE_SIZE),
    free: buildTable(weights.free, TABLE_SIZE),
    stack: stackTable,
    bomb: buildTable(bombWeights, BOMB_TABLE_SIZE, BOMB_VALUES),
    pays,
    lollyPays,
    // the lollipop pay by the number in view (0 to 30): nothing under four, the six-lollipop pay for six or more
    scatter: Int32Array.from({ length: CELLS + 1 }, (_, n) => (n >= 6 ? lollyPays[6] : n >= TRIGGER ? lollyPays[n] : 0)),
  };
}
export const MODEL = buildModel();
export const BOOST_MODEL = buildModel({ pays: BOOST_PAYS, lollyPays: BOOST_LOLLY_PAYS });
/** The lollipop pay for `n` in view, in hundredths of the bet. */
export const lollyPay = (n, model = MODEL) => model.scatter[Math.min(n, CELLS)];

// Scratch space for one spin, reused so the simulator allocates nothing per spin.
const grid = new Uint8Array(CELLS); // grid[col * ROWS + row], row 0 at the top
const mult = new Uint16Array(CELLS); // a bomb's multiplier, in its cell
const counts = new Int32Array(SYMBOLS.length);
const fresh = new Uint8Array(ROWS);
const freshMult = new Uint16Array(ROWS);

/**
 * Draws `n` new cells for one column into fresh[0..n-1] (top to bottom). `hasLolly` says whether the column already holds a lollipop.
 * Returns whether the column holds a lollipop afterwards.
 */
function drawColumn(ri, model, table, n, hasLolly) {
  let i = 0;
  while (i < n) {
    const s = table[ri(TABLE_SIZE)];
    if (s === LOLLY) {
      if (hasLolly) continue; // one lollipop a column: draw again
      hasLolly = true;
      fresh[i] = s;
      freshMult[i] = 0;
      i++;
    } else if (s === BOMB) {
      fresh[i] = s;
      freshMult[i] = model.bomb[ri(BOMB_TABLE_SIZE)];
      i++;
    } else {
      let len = model.stack[ri(256)];
      while (len-- > 0 && i < n) {
        fresh[i] = s;
        freshMult[i] = 0;
        i++;
      }
    }
  }
  return hasLolly;
}

const snapshot = () => ({ cells: Array.from(grid), mult: Array.from(mult) });

/**
 * Plays one spin: the drop, then every cascade. `mode` is 'base', 'ante', 'free' or 'buy' (a paid spin that is sure to land four lollipops).
 * Returns { win, lollies } with win in hundredths of the bet (cascade wins, times the bombs in a free spin, plus the lollipop pay).
 * With `rec` set, also returns what the game needs to show it: the first grid, then each cascade's wins, burst cells and next grid.
 * `tally`, when given, is an array of 27 counters (symbol * 3 + pay band): each win of the spin adds one to its counter, which is how
 * the simulator measures what each line of the paytable contributes (--breakdown).
 */
export function playSpin(ri, mode, rec = false, model = MODEL, tally = null) {
  const pays = model.pays;
  const table = mode === 'free' ? model.free : mode === 'ante' ? model.ante : model.base;
  for (let c = 0; c < COLS; c++) {
    if (mode === 'buy') {
      // no lollipops from the draw: four are placed below, one each in four columns
      drawColumn(ri, model, table, ROWS, true);
    } else drawColumn(ri, model, table, ROWS, false);
    for (let r = 0; r < ROWS; r++) {
      grid[c * ROWS + r] = fresh[r];
      mult[c * ROWS + r] = freshMult[r];
    }
  }
  if (mode === 'buy') {
    const cols = [0, 1, 2, 3, 4, 5];
    for (let k = 0; k < TRIGGER; k++) {
      const j = k + ri(COLS - k);
      [cols[k], cols[j]] = [cols[j], cols[k]];
      grid[cols[k] * ROWS + ri(ROWS)] = LOLLY;
    }
  }
  const out = rec ? { mode, start: snapshot(), steps: [] } : null;

  let cascade = 0; // hundredths of the bet, before any bomb
  for (;;) {
    counts.fill(0);
    for (let i = 0; i < CELLS; i++) if (grid[i] < LOLLY) counts[grid[i]]++;
    let stepWin = 0;
    let wins = null;
    for (let s = 0; s < SYMBOLS.length; s++) {
      if (counts[s] >= MIN_MATCH) {
        const band = tierOf(counts[s]);
        const pay = pays[s][band];
        stepWin += pay;
        if (tally) tally[s * 3 + band]++;
        if (rec) (wins ??= []).push({ symbol: s, count: counts[s], pay });
      } else counts[s] = 0; // counts[s] > 0 now marks a symbol that bursts
    }
    if (stepWin === 0) break;
    cascade += stepWin;
    const burst = rec ? [] : null;
    for (let c = 0; c < COLS; c++) {
      const base = c * ROWS;
      let write = ROWS - 1;
      let hasLolly = false;
      for (let r = ROWS - 1; r >= 0; r--) {
        const s = grid[base + r];
        if (s < LOLLY && counts[s] > 0) {
          if (rec) burst.push(base + r);
          continue;
        }
        if (s === LOLLY) hasLolly = true;
        grid[base + write] = s;
        mult[base + write] = mult[base + r];
        write--;
      }
      const n = write + 1; // the empty cells at the top of this column
      if (n > 0) {
        drawColumn(ri, model, table, n, hasLolly);
        for (let r = 0; r < n; r++) {
          grid[base + r] = fresh[r];
          mult[base + r] = freshMult[r];
        }
      }
    }
    if (rec) out.steps.push({ wins, burst, stepWin, after: snapshot() });
  }

  let lollies = 0;
  let bombs = 0;
  for (let i = 0; i < CELLS; i++) {
    if (grid[i] === LOLLY) lollies++;
    else if (grid[i] === BOMB) bombs += mult[i];
  }
  const multiplier = cascade > 0 && bombs > 0 ? bombs : 1;
  const scatter = model.scatter[lollies];
  const win = cascade * multiplier + scatter;
  if (!rec) return { win, lollies, cascade, multiplier };
  return Object.assign(out, { win, lollies, cascade, multiplier, scatter });
}

/**
 * Plays one whole round: the paid spin and, if it lands four lollipops, its free spins. `ante` and `buy` are the two side options.
 * Returns { win, triggered, spins } with win in hundredths of the bet, at most MAX_WIN. With `rec` set, also every spin's record
 * (`first`, then `free` with the running total and the spins left after each).
 */
export function playRound(ri, { ante = false, buy = false } = {}, rec = false, model = MODEL) {
  const first = playSpin(ri, buy ? 'buy' : ante ? 'ante' : 'base', rec, model);
  let total = Math.min(first.win, MAX_WIN);
  const triggered = first.lollies >= TRIGGER;
  let spins = 0;
  const free = rec ? [] : null;
  if (triggered) {
    let left = FREE_SPINS;
    while (left > 0 && total < MAX_WIN) {
      left--;
      spins++;
      const s = playSpin(ri, 'free', rec, model);
      const added = s.lollies >= RETRIGGER ? EXTRA_SPINS : 0;
      left += added;
      const before = total;
      total = Math.min(total + s.win, MAX_WIN);
      if (rec) free.push(Object.assign(s, { paid: total - before, total, left, added, capped: total >= MAX_WIN }));
    }
  }
  if (!rec) return { win: total, triggered, spins };
  return { win: total, triggered, spins, first, free, ante, buy };
}

/** The stake of a round, in units, for a bet in units. */
export const costOf = (bet, { ante = false, buy = false } = {}) => (buy ? (bet * BUY_COST) / 100 : ante ? (bet * ANTE_COST) / 100 : bet);
/** Units paid for a win in hundredths of the bet. */
export const unitsFor = (bet, hundredths) => Math.round((bet * hundredths) / 100);
