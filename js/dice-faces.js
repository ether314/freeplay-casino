// The die faces on the play screens. The games show each roll as one of the Unicode die glyphs (⚀ to ⚅) in a .ck-die box, and
// most fonts draw those as a plain box, so the dice looked flat. This swaps each glyph for the rendered die in assets/dice/
// (tools/assets/die.py, Blender): the head-on top face of a gold-edged ivory die, so only the rolled value shows (assets/dice/face-N.webp,
// the WebP copy of face-N.png: 6 to 9 KB, not 93 to 104 KB; tools/assets/dice-webp.py). The games need no change: the page is watched, so a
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
// A phone at 2x draws a face about 220 device px wide: the 256 px copies (face-N-256.webp, tools/assets/dice-face-256.py, art lane round 184,
// item HK) are 41 dB or more at that size and about 40 percent smaller than the 384 px files. Other screens keep the 384 px files.
const faceUrl = (n) => {
  const small = window.matchMedia('(max-width: 480px) and (min-resolution: 1.5dppx) and (max-resolution: 2.49dppx)').matches;
  return `assets/dice/face-${n}${small ? '-256' : ''}.webp`;
};
let facesPreloaded = false;
function preloadFaces() {
  if (facesPreloaded) return;
  facesPreloaded = true;
  for (let n = 1; n <= 6; n++) new Image().src = faceUrl(n);
}

// Swaps one .ck-die box to show its die face. Idempotent: a box that already shows the right face is left alone.
function swap(el) {
  const face = faceOf(el.textContent.trim());
  if (!face) return;
  if (el.dataset.face === String(face) && el.firstElementChild && el.firstElementChild.tagName === 'IMG') return;
  preloadFaces();
  const img = document.createElement('img');
  img.className = 'die-face';
  img.src = faceUrl(face);
  img.alt = '';
  img.draggable = false;
  el.dataset.face = String(face);
  el.classList.add('has-face');
  el.setAttribute('role', 'img');
  el.setAttribute('aria-label', `Die showing ${face}`);
  el.replaceChildren(img);
}

const scan = (root) => root.querySelectorAll('.ck-die').forEach(swap);

// Starts watching the page. Returns the observer, so a caller that needs to stop it can disconnect it.
export function startDiceFaces(root = document.body) {
  scan(root);
  const observer = new MutationObserver(() => scan(root));
  observer.observe(root, { childList: true, subtree: true, characterData: true });
  return observer;
}
