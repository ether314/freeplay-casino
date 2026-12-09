// Room Booking: five bookings are made on an 8-hour day. Each booking starts at hour 0 to 5 and lasts 1, 2 or 3 hours, so it is one of 18 slots, each booking drawn on its own
// (all 18^5 = 1,889,568 sets equally likely, repeats allowed). The bookings are then sorted into rooms: two bookings can share a room only if they do not overlap in time. The
// fewest rooms that will do is the largest number of bookings that overlap at any hour, 1 to 5, and it decides the pay as a multiple of the stake (stake back inside it): one
// room is very rare and pays most, five rooms pay well, the common three pay least. Exact over all 1,889,568 sets (tools/simulate-roombooking.mjs). Pure functions only, so the
// simulator runs the same code as the game.
export const HOURS = 8;
export const BOOKINGS = 5;

/** The 18 slots a booking can take: [start, end) in hours, start 0 to 5, 1 to 3 hours long. */
export const SLOTS = [];
for (let start = 0; start <= 5; start++) for (let len = 1; len <= 3; len++) SLOTS.push([start, start + len]);
export const OUTCOMES = SLOTS.length ** BOOKINGS;

/** Rooms needed 1 to 5 are the five bands. */
export const BAND_LABELS = ['1 room', '2 rooms', '3 rooms', '4 rooms', '5 rooms'];
/** Pay (a multiple of the stake) by rooms needed. Return 96.0000%. */
export const PAYS = [46.84, 0.9, 0.5, 1.5, 5.46];
/** The Boost: one room pays 63.83x and five rooms 7.02x, for a 102% return. */
export const BOOST_PAYS = [63.83, 0.9, 0.5, 1.5, 7.02];
/** The Wild table (the player's choice, 2026-12-09): the same 96.0000% return with the money moved to the rare rows. Three rooms pay nothing, two pay 0.2x, four pay 3x, five 9.96x and one room 119.21x. */
export const WILD_PAYS = [119.21, 0.2, 0, 3, 9.96];
/** The Boost's Wild table: the same 102.0000% return, one room 136.2x and five rooms 11.52x. */
export const BOOST_WILD_PAYS = [136.2, 0.2, 0, 3, 11.52];

/** How many bookings are in progress during each hour, for five slot numbers. */
export function busyByHour(slotIds) {
  const busy = Array(HOURS).fill(0);
  for (const id of slotIds) { const [a, b] = SLOTS[id]; for (let t = a; t < b; t++) busy[t]++; }
  return busy;
}

/** Rooms needed: the largest number of bookings that overlap at any hour. */
export const roomsNeeded = (slotIds) => Math.max(...busyByHour(slotIds));

/**
 * Sort the bookings into rooms the way a booking desk would: take them in order of start time (shorter first on a tie) and put each in the first room that is free.
 * Returns the room (0 up) of each booking, in the order the bookings were given.
 */
export function assignRooms(slotIds) {
  const order = slotIds.map((id, i) => i).sort((x, y) => SLOTS[slotIds[x]][0] - SLOTS[slotIds[y]][0] || SLOTS[slotIds[x]][1] - SLOTS[slotIds[y]][1] || x - y);
  const freeAt = []; // hour each room becomes free
  const room = Array(slotIds.length).fill(-1);
  for (const i of order) {
    const [a, b] = SLOTS[slotIds[i]];
    let r = freeAt.findIndex((t) => t <= a);
    if (r < 0) { r = freeAt.length; freeAt.push(0); }
    freeAt[r] = b;
    room[i] = r;
  }
  return room;
}

/** The band (0..4) for a set of bookings. */
export const bandOf = (slotIds) => roomsNeeded(slotIds) - 1;

/** Units returned for a stake in units (whole ₿) and five slot numbers. Whole cents for whole-₿ stakes. */
export const returnFor = (stake, slotIds, pays = PAYS) => Math.round(stake * pays[bandOf(slotIds)]);

/** Every set of five bookings, each as an array of five slot numbers 0..17. */
export function* allOutcomes() {
  const K = SLOTS.length;
  for (let n = 0; n < OUTCOMES; n++) {
    const ids = [];
    let x = n;
    for (let i = 0; i < BOOKINGS; i++) { ids.push(x % K); x = Math.floor(x / K); }
    yield ids;
  }
}
