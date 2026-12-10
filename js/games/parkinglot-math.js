// Parking Lot: a one-way street with six spots in a row, numbered 1 to 6, and six cars that arrive one after another. Each car picks the spot it wants at random (6^6 = 46,656 equally
// likely lists of wishes) and drives forward from it to the first free spot, taking it; if every spot from its wish to the end is taken it drives off and is turned away. The number of cars
// turned away, 0 to 5, pays: 16,807 / 19,917 / 8,402 / 1,442 / 87 / 1 lists (16,807 = 7^5, the number of lists where every car parks, the "parking functions"). Pays are multiples of the stake
// (stake back inside), exact over all lists (tools/simulate-parkinglot.mjs). Pure functions only, so the simulator runs the same code as the game.
export const SPOTS = 6;
export const CARS = 6;
export const LISTS = 46656;

/** Lists by cars turned away 0..5, counted in tools/simulate-parkinglot.mjs. */
export const COUNTS = [16807, 19917, 8402, 1442, 87, 1];
/** Pay (a multiple of the stake) by cars turned away 0..5. 96.0000%: 16,807 x 0.6 + 19,917 x 0.8 + 8,402 x 1.2 + 1,442 x 4 + 87 x 30 + 1 x 311.56 = 44,789.76 = 0.96 x 46,656. */
export const PAYS = [0.6, 0.8, 1.2, 4, 30, 311.56];
/** The Boost: 3, 4 and 5 cars turned away pay 5x, 45x and 363.92x, for a 102.0000% return (1,442 x 1 + 87 x 15 + 52.36 = 2,799.36 more). */
export const BOOST_PAYS = [0.6, 0.8, 1.2, 5, 45, 363.92];
/** The Wild table: the same 96% return, but 0 or 1 cars turned away (36,724 lists in 46,656) pays nothing and the money moves to the busier streets. */
export const WILD_PAYS = [0, 0, 4, 7, 10, 217.76];
/** The Boost's Wild table: the same +1, +15 and +52.36 on 3, 4 and 5 cars turned away, for an exact 102.0000%. */
export const BOOST_WILD_PAYS = [0, 0, 4, 8, 25, 270.12];

/** Park a list of wishes (an array of CARS spots 0 to 5): where each car ends (the spot 0 to 5, or -1 if turned away) and how many were turned away. */
export function park(wishes) {
  const taken = new Array(SPOTS).fill(false);
  const spots = wishes.map((w) => {
    let s = w;
    while (s < SPOTS && taken[s]) s++;
    if (s >= SPOTS) return -1;
    taken[s] = true;
    return s;
  });
  return { spots, turned: spots.filter((s) => s < 0).length };
}
export const turnedOf = (wishes) => park(wishes).turned;

/** Units returned for a stake in units (whole ₿) and a list of wishes. Whole cents for whole-₿ stakes. */
export const returnFor = (stake, wishes, pays = PAYS) => Math.round(stake * pays[turnedOf(wishes)]);

/** Every list of wishes, as arrays of CARS spots 0 to 5. */
export function* allLists() {
  for (let n = 0; n < LISTS; n++) {
    const a = [];
    let m = n;
    for (let i = 0; i < CARS; i++) { a.push(m % SPOTS); m = Math.floor(m / SPOTS); }
    yield a;
  }
}
