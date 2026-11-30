// Hold & Win coin values fit their coins (art lane, round one hundred and twelve, item V112-A). A coin's amount is sized in CSS
// (`.hw-coin .amt` and `.hw-cell[class*="jp-"] .hw-coin .amt`, css/app.css) for short values, such as ₿5.00. A longer value (₿100.00
// and up on a plain coin at 320 px, ₿1,500.00 and up on a jackpot coin) is wider than its coin and runs over the edge. CSS cannot size
// text by its length, so this helper measures each coin after it is drawn and, only when the amount is wider than the coin, shrinks that
// amount to fit. A value that fits keeps its CSS size. The value itself is never changed: the money format is the games' own.
// Started from js/main.js, as js/dice-faces.js is: the page is watched, so each new coin is fitted when it is drawn, and on a resize.

const FIT = 0.92;  // the amount may be at most this share of the coin's width: the coin is round, so its edges are narrower above and below
const FLOOR = 7;   // px: below this a value is not readable on a coin, so the helper stops here

// Fits one coin's amount to it. The coin's own width is read with the amount at its floor size: a long amount at its CSS size stretches
// the coin it sits in, so the coin would be measured wider than it is drawn. A coin that is not drawn (no width) is left alone.
function fitCoin(coin) {
  const amt = coin.querySelector('.amt');
  if (!amt) return;
  amt.style.fontSize = '';
  const cssSize = parseFloat(getComputedStyle(amt).fontSize);
  amt.style.fontSize = FLOOR + 'px';
  const natural = coin.clientWidth;
  const floorW = amt.offsetWidth;
  if (!natural || !floorW) { amt.style.fontSize = ''; return; }
  const target = natural * FIT;
  // the largest size the amount takes in the target width, capped at its CSS size: a short value keeps its CSS size
  const size = Math.min(cssSize, FLOOR * target / floorW);
  if (size >= cssSize) { amt.style.fontSize = ''; return; }
  amt.style.fontSize = Math.max(FLOOR, Math.floor(size * 10) / 10) + 'px';
  // a text width is not exactly linear in its size, so the result is measured once and shrunk again if it still runs over
  const now = parseFloat(amt.style.fontSize);
  if (amt.offsetWidth > target && now > FLOOR) amt.style.fontSize = Math.max(FLOOR, Math.floor(now * target / amt.offsetWidth * 10) / 10) + 'px';
}

const scan = (root) => root.querySelectorAll('.hw-coin').forEach(fitCoin);

// Starts watching the page. Returns the observer, so a caller that needs to stop it can disconnect it.
export function startCoinFit(root = document.body) {
  scan(root);
  const observer = new MutationObserver(() => scan(root));
  observer.observe(root, { childList: true, subtree: true, characterData: true });
  window.addEventListener('resize', () => scan(root));
  return observer;
}
