// Exact check of Horse Race: six horses, each equally likely to win (1/6). A win returns 5.76x the stake.
// Return = 6 horses × (1/6) × 5.76 = 5.76 / 6 ... per horse backed: (1/6) × 5.76 = 0.96.
const horses = 6;
const multiple = 5.76;
const back = (1 / horses) * multiple;
console.log(`Horse Race return: ${(back * 100).toFixed(4)}% (any single horse, every bet)`);
console.log(`stake 100 pays ${Math.round(100 * multiple)} units on a win, all whole cents`);
