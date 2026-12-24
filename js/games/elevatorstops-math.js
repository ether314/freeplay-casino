// Elevator Stops: six riders get into an elevator at the lobby and each presses the button for one of eight floors at random (8^6 = 262,144 equally likely button lists). The elevator stops once at
// every floor that was pressed. The number of different floors it stops at, 1 to 6, pays: 8 / 1,736 / 30,240 / 109,200 / 100,800 / 20,160 lists (the 8 are all six riders choosing the same floor).
// Pays are multiples of the stake (stake back inside), exact over all lists (tools/simulate-elevatorstops.mjs). Pure functions only, so the simulator runs the same code as the game.
export const RIDERS = 6;
export const FLOORS = 8;
export const LISTS = 262144;

/** Lists by number of stops 1..6 (index 0 unused), counted in tools/simulate-elevatorstops.mjs. */
export const COUNTS = [0, 8, 1736, 30240, 109200, 100800, 20160];
/** Pay (a multiple of the stake) by stops 1..6. 96.0000%: 8 x 482.28 + 1,736 x 15 + 30,240 x 1.5 + 109,200 x 0.6 + 100,800 x 0.7 + 20,160 x 2 = 251,658.24 = 0.96 x 262,144. */
export const PAYS = [0, 482.28, 15, 1.5, 0.6, 0.7, 2];
/** The Boost: 1, 2 and 3 stops pay 1,041.36x, 18x and 1.7x, for a 102.0000% return (8 x 559.08 + 1,736 x 3 + 30,240 x 0.2 = 15,728.64 more). */
export const BOOST_PAYS = [0, 1041.36, 18, 1.7, 0.6, 0.7, 2];
/** The Wild table: the same 96% return, but 4 stops (109,200 lists in 262,144) pays nothing and the money moves to the other counts. */
export const WILD_PAYS = [0, 657.28, 20, 2, 0, 1, 2.5];
/** The Boost's Wild table: the same +559.08, +3 and +0.2 on 1, 2 and 3 stops, for an exact 102.0000%. */
export const BOOST_WILD_PAYS = [0, 1216.36, 23, 2.2, 0, 1, 2.5];

/** The floors an elevator stops at (0 to 7, lowest first) for a list of six pressed floors. */
export const stopsOf = (floors) => [...new Set(floors)].sort((a, b) => a - b);
export const countOf = (floors) => stopsOf(floors).length;

/** Units returned for a stake in units (whole ₿) and a list of floors. Whole cents for whole-₿ stakes. */
export const returnFor = (stake, floors, pays = PAYS) => Math.round(stake * pays[countOf(floors)]);

/** Every list of pressed floors, as arrays of RIDERS floors 0 to 7. */
export function* allLists() {
  for (let n = 0; n < LISTS; n++) {
    const a = [];
    let m = n;
    for (let i = 0; i < RIDERS; i++) { a.push(m & 7); m >>= 3; }
    yield a;
  }
}
