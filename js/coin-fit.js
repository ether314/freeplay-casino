// Hold & Win values fit their boxes (art lane, round one hundred and twelve, items V112-A and V112-B). A value is sized in CSS for short
// values, such as ₿5.00: a Hold & Win coin's amount (`.hw-coin .amt`, css/app.css) and a jackpot plaque's value (`.jp-val`). A longer value
// is wider than its box and runs over the edge (a plain coin at 320 px from ₿100.00, a jackpot coin from ₿1,500.00, and the Grand plaque
// at 320 px, which the jackpot strip's grid let grow past the card). CSS cannot size text by its length, so this helper measures each box
// after it is drawn and, only when the value is wider than the box's inner width, shrinks that value to fit. A value that fits keeps its CSS
// size. The value itself is never changed: the money format is the games' own.
// Started from js/main.js, as js/dice-faces.js is: the page is watched, so each new value is fitted when it is drawn, and on a resize.

const FIT = 0.92;  // the value may be at most this share of the box's inner width (a coin is round, so its edges are narrower above and below)
const FLOOR = 7;   // px: below this a value is not readable, so the helper stops here

// The pairs that are fitted: the box that holds a value, and the value's element inside it.
const PAIRS = [['.hw-coin', '.amt'], ['.jp-plaque', '.jp-val']];

// Fits one value to its box. The box's width is read with the value at its floor size: a long value at its CSS size can stretch the box it
// sits in, so the box would be measured wider than it is drawn. A box that is not drawn (no width) is left alone.
function fitValue(box, amt) {
  amt.style.fontSize = '';
  const cssSize = parseFloat(getComputedStyle(amt).fontSize);
  amt.style.fontSize = FLOOR + 'px';
  const cs = getComputedStyle(box);
  const inner = box.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
  const floorW = amt.offsetWidth;
  if (!inner || !floorW) { amt.style.fontSize = ''; return; }
  const target = inner * FIT;
  // the largest size the value takes in the target width, capped at its CSS size: a short value keeps its CSS size
  const size = Math.min(cssSize, FLOOR * target / floorW);
  if (size >= cssSize) { amt.style.fontSize = ''; return; }
  const next = Math.max(FLOOR, Math.floor(size * 10) / 10);
  amt.style.fontSize = next + 'px';
  // a text width is not exactly linear in its size, so the result is measured once and shrunk again if it still runs over
  if (amt.offsetWidth > target && next > FLOOR) amt.style.fontSize = Math.max(FLOOR, Math.floor(next * target / amt.offsetWidth * 10) / 10) + 'px';
}

const scan = (root) => {
  for (const [boxSel, valSel] of PAIRS) {
    root.querySelectorAll(boxSel).forEach((box) => {
      const amt = box.querySelector(valSel);
      if (amt) fitValue(box, amt);
    });
  }
};

// Starts watching the page. Returns the observer, so a caller that needs to stop it can disconnect it.
export function startCoinFit(root = document.body) {
  scan(root);
  const observer = new MutationObserver(() => scan(root));
  observer.observe(root, { childList: true, subtree: true, characterData: true });
  window.addEventListener('resize', () => scan(root));
  return observer;
}
