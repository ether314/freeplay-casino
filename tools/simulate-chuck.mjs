// Exact check of Chuck-a-luck: bet on a number 1..6, roll three dice. P(k matches) = C(3,k) (1/6)^k (5/6)^(3-k).
// Pays 1:1 for one match, 2:1 for two, 11.36:1 for three. Return = sum of P(k) × (k matches pay + stake back).
const choose = (n, k) => { let r = 1; for (let i = 1; i <= k; i++) r = (r * (n - k + i)) / i; return r; };
const P = (k) => choose(3, k) * (1 / 6) ** k * (5 / 6) ** (3 - k);
const PAY = { 0: 0, 1: 1, 2: 2, 3: 11.36 }; // profit multiple; the stake is returned on a win as well
const back = [0, 1, 2, 3].reduce((a, k) => a + P(k) * (k === 0 ? 0 : PAY[k] + 1), 0);
console.log(`Chuck-a-luck return: ${(back * 100).toFixed(4)}%`);
console.log(`chances: no match ${(P(0) * 100).toFixed(2)}%, one ${(P(1) * 100).toFixed(2)}%, two ${(P(2) * 100).toFixed(2)}%, three ${(P(3) * 100).toFixed(3)}%`);
