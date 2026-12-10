// Domino Chain: three dominoes are dealt from the 28-tile double-six set. A hand pays by how its tiles connect end to end, where
// two tiles connect when they share a pip count:
//   ring  : all three join in a loop (for example 1-2, 2-3, 3-1), 35 of the 3,276 hands
//   chain : all three join in a line (for example 1-2, 2-3, 3-4), 756 hands
//   link  : at least two of the tiles connect, but not all three in a line, 1,820 hands
//   none  : no two tiles share a number, 665 hands
// Each pay is a multiple of the stake with the stake back inside it. The return is the exact average over all 3,276 hands
// (tools/simulate-dominochain.mjs). Pure functions only, so the simulator runs the same code as the game.
export const TILES = [];
for (let a = 0; a <= 6; a++) for (let b = a; b <= 6; b++) TILES.push([a, b]);

export const HANDS = 3276; // C(28, 3)

export const PAYS = { none: 0, link: 0.25, chain: 2, ring: 33.66 };
export const BOOST_PAYS = { none: 0, link: 0.25, chain: 2, ring: 39.27 };
/** The Wild table: a link pays nothing and the money moves to the chain and the ring. The sum over all 3,276 hands equals the Calm table's to the hundredth
 * (1,890 + 35 x 35.86 = 3,145.10 = 1,820 x 0.25 + 1,512 + 35 x 33.66), so the return is the same 96.0043% (tools/simulate-dominochain.mjs checks it equals exactly). */
export const WILD_PAYS = { none: 0, link: 0, chain: 2.5, ring: 35.86 };
/** The Boost's Wild table: a ring pays 41.47 (the sum equals the Calm Boost's, 3,341.45), so the same 101.9979%. */
export const BOOST_WILD_PAYS = { none: 0, link: 0, chain: 2.5, ring: 41.47 };

const share = (t, u) => t.some((x) => u.includes(x));
const flip = (t) => [t[1], t[0]];
const ORDERS = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]];

/** The kind of a hand of three tiles (each [a, b]) and the tiles in chain order, each turned so the ends meet. */
export function classify(hand) {
  let chain = null;
  let ring = null;
  for (const order of ORDERS) {
    const [a, b, c] = order.map((i) => hand[i]);
    for (const ao of [0, 1]) for (const bo of [0, 1]) for (const co of [0, 1]) {
      const A = ao ? flip(a) : a;
      const B = bo ? flip(b) : b;
      const C = co ? flip(c) : c;
      if (A[1] === B[0] && B[1] === C[0]) {
        chain = chain || [A, B, C];
        if (C[1] === A[0]) ring = ring || [A, B, C];
      }
    }
  }
  if (ring) return { kind: 'ring', order: ring };
  if (chain) return { kind: 'chain', order: chain };
  // a link: put a connected pair first
  for (let i = 0; i < 3; i++) for (let j = i + 1; j < 3; j++) {
    if (share(hand[i], hand[j])) {
      const k = 3 - i - j;
      return { kind: 'link', order: [hand[i], hand[j], hand[k]], linked: [0, 1] };
    }
  }
  return { kind: 'none', order: hand.slice() };
}

/** Units returned for a stake in units (whole ₿) and a hand. Whole cents for whole-₿ stakes. */
export const returnFor = (stake, hand, pays = PAYS) => Math.round(stake * pays[classify(hand).kind]);

/** Every distinct hand of three tiles, as arrays of tiles. */
export function* allHands() {
  for (let i = 0; i < 28; i++) for (let j = i + 1; j < 28; j++) for (let k = j + 1; k < 28; k++) yield [TILES[i], TILES[j], TILES[k]];
}
