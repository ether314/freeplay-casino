// The small slots' reel symbols, each world in its own material (art lane, 2026-12-14; the owner: "don't make them all candy themes ... diversity is key").
// The games draw the same flat pictures in every world (`assets/symbols/<name>.svg`, with the name as the picture's `alt`). Each world has the same
// symbols modeled in its own material (tools/assets/slot-syms.py: red enamel and brass at the casino, neon glass, ruby and gilt, glazed clay and tin,
// titanium, coral and verdigris, jade, porcelain), as assets/slotscenes/sym-<world>-<name>.webp. This file swaps a reel picture's `src` for its world's
// when the game draws it. The `alt` stays, so the screen-reader text, the winning-cell rules (js/win-cells.js) and the games' own checks are unchanged;
// a symbol with no picture in its world keeps the flat one. Nothing in the games changes. Started by js/card-skin.js when one of the reel boxes appears;
// it loads nothing else and weighs about 1 KB.
// It also hangs each world's title sign (assets/slotscenes/sign-<world>.webp, modeled in tools/assets/slot-signs.py) above the reels: a decorative picture
// (an aria-hidden box with a background picture, not an image element, so it has no alt text to read), since the page's own heading already names the game.
// A Boost route's sign also carries a small BOOST plaque on its corner (assets/slotscenes/sign-boost.webp).
const CORE = ['cherry', 'bell', 'bar', 'seven', 'star', 'crown'];
const SETS = { vegas: CORE, neon: CORE, royal: CORE, saloon: CORE, cosmos: CORE, deepsea: CORE, emerald: CORE.concat(['grape', 'lemon', 'diamond']), blossom: CORE };
const SIGN_SEL = '.tr-reels, .ww-reels, .bb-reels, .sd-reels, .tw-reels, .cs-reels, .lk-grid, .cp-board'; // the boxes a sign hangs above (the reels, or Cluster Pop's board)
const WORLDS = ['vegas', 'neon', 'royal', 'saloon', 'cosmos', 'deepsea', 'emerald', 'blossom', 'forge'];
const FLAT = /assets\/symbols\/[\w-]+\.svg$/;
let observer = null;
const themes = new WeakMap(); // a game's world, once its stylesheet has set it (the sheet loads a moment after the page)

const worldOf = (game) => {
  let t = themes.get(game);
  if (!t) {
    t = getComputedStyle(game).getPropertyValue('--sk-theme').trim();
    if (t) themes.set(game, t);
  }
  return t;
};

/** The picture file for a symbol in a world, or null when that world has none (the flat picture stays). */
export function skinSrc(theme, name) {
  return SETS[theme] && SETS[theme].includes(name) ? `assets/slotscenes/sym-${theme}-${name}.webp` : null;
}

function dress(img) {
  const src = img.getAttribute('src') || '';
  if (!FLAT.test(src)) return;
  const game = img.closest('.game');
  const to = game && skinSrc(worldOf(game), img.getAttribute('alt'));
  if (to) img.setAttribute('src', to);
}

/** Hang the world's sign above a reel box, once (the inline style keeps it the right size before any stylesheet arrives). */
function sign(box) {
  const game = box.closest('.game');
  if (!game || (box.previousElementSibling && box.previousElementSibling.classList.contains('sk-sign'))) return;
  const world = worldOf(game);
  if (!WORLDS.includes(world)) return;
  const el = document.createElement('div');
  el.className = 'sk-sign';
  el.setAttribute('aria-hidden', 'true');
  el.dataset.world = world;
  el.style.cssText = `display:block;position:relative;z-index:3;width:min(240px,80%);aspect-ratio:600/144;margin:0 auto -18px;pointer-events:none;user-select:none;background:url(assets/slotscenes/sign-${world}.webp) center/100% 100% no-repeat;filter:drop-shadow(0 5px 7px rgba(0,0,0,.28))`;
  const title = game.querySelector('h1');
  if (title && /boost/i.test(title.textContent)) {
    // a Boost route wears a small plaque on the sign's top right corner
    const tag = document.createElement('div');
    tag.className = 'sk-boost';
    tag.setAttribute('aria-hidden', 'true');
    tag.style.cssText = 'position:absolute;right:-14px;top:-15px;width:35%;aspect-ratio:300/120;transform:rotate(8deg);background:url(assets/slotscenes/sign-boost.webp) center/100% 100% no-repeat;filter:drop-shadow(0 3px 4px rgba(0,0,0,.35))';
    el.append(tag);
  }
  box.before(el);
}

function scan(root) {
  if (!root || root.nodeType !== 1) return;
  if (root.matches(SIGN_SEL)) sign(root);
  else root.querySelectorAll(SIGN_SEL).forEach(sign);
  if (root.tagName === 'IMG') dress(root);
  else root.querySelectorAll('img').forEach(dress);
}

export function startSymSkin() {
  if (observer || typeof MutationObserver === 'undefined') return;
  observer = new MutationObserver((list) => {
    for (const m of list) {
      if (m.type === 'attributes') scan(m.target);
      else m.addedNodes.forEach(scan);
    }
  });
  observer.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['src'] });
  const all = () => scan(document.body);
  all();
  setTimeout(all, 250); // the world's stylesheet may not have set its theme at the first look
  setTimeout(all, 900);
  setTimeout(all, 2500);
}

/** For the check in tools/playtest/stage-skin.cjs: turn the swap off, so the check can prove it sees the flat pictures. */
export function stopSymSkin() {
  observer?.disconnect();
  observer = null;
}
