// Exact check of Dragon Tiger. Each side is one card, ranks 1..13 drawn with replacement.
// Dragon or Tiger wins with the higher rank (6/13 each). A tie (1/13) returns half the stake on either bet.
// Return = (6/13) × 2 + (1/13) × 0.5 = 12.5/13 over the stake.
const pDragon = 6 / 13, pTiger = 6 / 13, pTie = 1 / 13;
const back = pDragon * 2 + pTie * 0.5;
console.log(`Dragon return: ${(back * 100).toFixed(4)}%`);
console.log(`Tiger return:  ${(pTiger * 2 + pTie * 0.5) * 100 === back * 100 ? (back * 100).toFixed(4) : 'mismatch'}%`);
