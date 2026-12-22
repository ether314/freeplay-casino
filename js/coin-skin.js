// The coin's milled edge (art lane, 2026-12-15, the in-game coins of css/coinskin.css). The games flip a coin as two flat discs, so a turning coin
// vanished edge-on; here every .coin3d gets a ring of twenty-four thin strips standing between the two faces (css/coinskin.css draws them), which is a
// cylinder in 3D, so the coin has the thickness of the Blender coin (0.16 of its radius) all through the flip. The strips are decoration: the ring is
// aria-hidden, appended after the games' own faces (the games never count a coin's children) and takes no clicks. The one number the CSS cannot know is
// the coin's width in pixels (the games set it inline, and the landscape rules change it), so a ResizeObserver keeps `--cd` on the coin current.
// It also dresses the flat coins of Coin Pattern and First Tail (below).
const SIDES = 24;
const seen = new WeakSet();
let sizer = null;

// The flat coins of Coin Pattern and First Tail (.cp-coin, .ft-coin) are a div the game restyles on every flip, with its letter as the text. The skin reads that
// letter, as the dice skin reads a die's digit: an "H" marks the coin data-cs="h" (the gold face), a "T" data-cs="t" (the steel one), anything else (the "?" of a
// coin not flipped yet, the dash of one that was never reached) leaves it unmarked, so the game's own blank coin shows. css/coinskin.css paints by the mark.
const FLAT = '.cp-coin, .ft-coin, .hrw-die, .rf-coin, .prw-coin'; // the last three: Heads Row, Roll Flip and Press Your Win (2026-12-22)
function mark(el) {
  const t = (el.textContent || '').trim();
  if (t === 'H' || t === 'Heads') el.dataset.cs = 'h';
  else if (t === 'T' || t === 'Tails') el.dataset.cs = 't';
  else delete el.dataset.cs;
}

function dress(coin) {
  if (seen.has(coin)) return;
  seen.add(coin);
  const ring = document.createElement('span');
  ring.className = 'cs-ring';
  ring.setAttribute('aria-hidden', 'true');
  // a strip's width and how far out its middle stands, as fractions of the coin's width (a polygon with its corners on the rim, the strips 4% wide to overlap)
  ring.style.setProperty('--sw', (Math.sin(Math.PI / SIDES) * 1.04).toFixed(4));
  ring.style.setProperty('--ap', (0.5 * Math.cos(Math.PI / SIDES)).toFixed(4));
  for (let i = 0; i < SIDES; i++) {
    const side = document.createElement('i');
    const a = (i * 360) / SIDES;
    side.style.setProperty('--a', a + 'deg');
    // a strip facing the upper left is lit, one facing the lower right is in shade (the coin's own light, fixed: the strips turn with the coin but their shade does not)
    const lit = 0.78 + 0.22 * Math.cos(((a - 315) * Math.PI) / 180);
    side.style.setProperty('--lit', lit.toFixed(3));
    ring.appendChild(side);
  }
  coin.appendChild(ring);
  coin.style.setProperty('--cd', (coin.offsetWidth || 96) + 'px');
  if (sizer) sizer.observe(coin);
}

function scan(root) {
  if (!root || root.nodeType !== 1) return;
  if (root.matches('.coin3d')) dress(root);
  root.querySelectorAll('.coin3d').forEach(dress);
  if (root.matches(FLAT)) mark(root);
  root.querySelectorAll(FLAT).forEach(mark);
}

export function startCoinSkin() {
  if (typeof ResizeObserver === 'function') {
    sizer = new ResizeObserver((list) => {
      for (const e of list) { const w = Math.round(e.contentRect.width); if (w) e.target.style.setProperty('--cd', w + 'px'); }
    });
  }
  scan(document.body);
  // a flat coin whose text the game has just changed is read again before the next paint, so it is never seen for a frame with the wrong face
  new MutationObserver((list) => {
    for (const m of list) {
      m.addedNodes.forEach(scan);
      const flat = m.target.nodeType === 1 ? m.target.closest(FLAT) : m.target.parentElement && m.target.parentElement.closest(FLAT);
      if (flat) mark(flat);
    }
  }).observe(document.body, { childList: true, subtree: true, characterData: true });
}
