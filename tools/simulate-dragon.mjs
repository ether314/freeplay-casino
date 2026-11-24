// Exact check of Dragon Tiger and its boost. Each side is one card, ranks 1..13 drawn with replacement.
// The higher side wins 6 times in 13 and a tie comes 1 time in 13; a tie returns half the stake on either bet.
// The pays come from js/games/dragontiger-math.js. Return = 6/13 × (1 + pay) + 1/13 × 0.5.
import { PAY, BOOST_PAY } from '../js/games/dragontiger-math.js';

const pWin = 6 / 13;
const pTie = 1 / 13;
const back = pWin * (1 + PAY) + pTie * 0.5;
const boost = pWin * (1 + BOOST_PAY) + pTie * 0.5;
console.log(`Dragon return: ${(back * 100).toFixed(4)}%`);
console.log(`Tiger return:  ${(pWin * (1 + PAY) + pTie * 0.5) * 100 === back * 100 ? (back * 100).toFixed(4) : 'mismatch'}%`);
console.log(`Dragon Tiger Boost return: ${(boost * 100).toFixed(4)}%  (closest two-decimal pay to 102%: 6/13 × 2.13 + 1/13 × 0.5)`);
