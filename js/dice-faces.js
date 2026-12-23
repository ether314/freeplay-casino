// The die faces on the play screens. The games show each roll as one of the Unicode die glyphs (⚀ to ⚅) in a .ck-die box, and
// most fonts draw those as a plain box, so the dice looked flat. This swaps each glyph for the rendered die in assets/dice/
// (tools/assets/casino-die.py --set face, Blender): the top face of the ivory casino die, so only the rolled value shows (assets/dice/face-N.webp,
// the WebP copy of face-N.png: 35 to 38 KB, not 300 KB; tools/assets/dice-webp.py). The games need no change: the page is watched, so a
// roll that sets the glyph again is swapped again. Art lane, 2026-11-29, at the owner's request (see docs/lanes/cross-lane.md).

const GLYPH_BASE = 0x2680; // ⚀ is U+2680 (one), ⚅ is U+2685 (six)

// The face value for a glyph, or 0 when the text is not one of the six die faces.
export function faceOf(text) {
  if (!text) return 0; // an empty box (one that already shows its picture) has no glyph
  const cp = text.codePointAt(0);
  const single = text.length === String.fromCodePoint(cp).length; // one character, not a glyph followed by text
  return single && cp >= GLYPH_BASE && cp <= GLYPH_BASE + 5 ? cp - GLYPH_BASE + 1 : 0;
}

// The first face on a page starts the other five downloading, so a roll shows its face at once. Without this, each face's first
// roll left its box blank for the picture's round trip: about 0.6 s a face on Fast 3G, measured by tools/playtest/dice-blank.cjs
// (round one hundred and forty-five, RD). Six small files, once per page, and only on pages that show dice.
// The copy for a die box, by the box's own device width (art lane, round 185, item IJ). The Chuck-a-Luck box is 60 CSS px on a phone (120
// device px at 2x, 180 at 3x) and 110 on a desktop or tablet (220 at 2x, 110 at 1x). 192 px serves the 3x phone (face-N-192.webp,
// tools/assets/dice-face-sizes.py, 40.8 dB at 180 px); 256 px serves the rest up to 260 device px (face-N-256.webp, tools/assets/dice-face-256.py,
// 43 dB at 110 and 120 px); 384 px above that. A box not yet laid out gets 384, the largest, which is never soft.
// round 208, item IH: the 128 px copies serve the 110 px 1x desktop die. Since the 2026-12-23 faces all six clear the bar (42 dB and up)
const HAS_128 = new Set([1, 2, 3, 4, 5, 6]);
const copyFor = (el, face) => {
  const w = el && el.getBoundingClientRect ? el.getBoundingClientRect().width : 0;
  if (!w) return 384;
  const d = w * (window.devicePixelRatio || 1);
  if (d <= 130 && HAS_128.has(face)) return 128;
  return d <= 200 ? 192 : d <= 260 ? 256 : 384;
};
const faceUrl = (n, px) => `assets/dice/face-${n}${px === 384 ? '' : '-' + px}.webp`;
let facesPreloaded = false;
function preloadFaces(px) {
  if (facesPreloaded) return;
  facesPreloaded = true;
  for (let n = 1; n <= 6; n++) new Image().src = faceUrl(n, px === 128 && !HAS_128.has(n) ? 192 : px);
}

// Swaps one .ck-die box to show its die face. Idempotent: a box that already shows the right face is left alone.
function swap(el) {
  const face = faceOf(el.textContent.trim());
  if (!face) return;
  if (el.dataset.face === String(face) && el.firstElementChild && el.firstElementChild.tagName === 'IMG') return;
  const px = copyFor(el, face);
  preloadFaces(px);
  const img = document.createElement('img');
  img.className = 'die-face';
  img.src = faceUrl(face, px);
  img.alt = '';
  img.draggable = false;
  el.dataset.face = String(face);
  el.classList.add('has-face');
  el.setAttribute('role', 'img');
  el.setAttribute('aria-label', `Die showing ${face}`);
  el.replaceChildren(img);
}

// The face pickers (Face Pick, Two to Five Faces) print the same glyph on each choice. The button keeps its role and its name ("Face 3"); only the mark
// on it becomes the rendered die. The glyph is read once: a button that already holds its picture has no text left.
function swapPick(el) {
  const face = faceOf(el.textContent.trim());
  if (!face) return;
  const img = document.createElement('img');
  img.src = faceUrl(face, 192);
  img.alt = '';
  img.draggable = false;
  img.style.cssText = 'display:block;width:34px;height:34px;margin:auto;pointer-events:none';
  el.replaceChildren(img);
}

const scan = (root) => {
  root.querySelectorAll('.ck-die').forEach(swap);
  root.querySelectorAll('.ck-num').forEach(swapPick);
};

// Starts watching the page. Returns the observer, so a caller that needs to stop it can disconnect it.
export function startDiceFaces(root = document.body) {
  scan(root);
  const observer = new MutationObserver(() => scan(root));
  observer.observe(root, { childList: true, subtree: true, characterData: true });
  return observer;
}
