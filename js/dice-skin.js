// The dice, rendered (art lane, 2026-12-14; the owner: "use the same skills like blender or gimp to make the dice games way more hyper realistic").
//
// The dice games draw their dice in the page in half a dozen ways: nine pips as children (Craps, Sic Bo: `.craps-die .pip.on`), a face picture
// (`.ck-die.has-face[data-face]`: Two Dice, Chuck-a-Luck, Dice Duel, Big Die, Odd Die), a digit in a square (`.td-die`, `.rr-die`, `.dr-die`, `.dc-die`),
// a tile with the face in its class (`.dhd-die.f3`, `.cpn-die.f3`, and the seven tile games of 2026-12-15: `.rdc-die`, `.mir-die`, `.sed-die`, `.gap-die`, `.spd-die`, `.dfd-die`, `.dor-die`), or the digit of a roll card (Rolling Die: `.rdl-top`). This file watches the page and, for each of them, reads the value the way
// that game says it, and marks the element (`data-ds`, `data-dv`, `data-dr`); css/diceskin.css then draws the rendered die from a sprite sheet
// (tools/assets/casino-die.py, dice-sprites.py). The original content stays in the page, invisible, for screen readers and for the games that
// read it back. Nothing in the games changes: a game that draws one of these dice is skinned without being listed anywhere else.
//
// It is loaded by js/card-skin.js when the first die appears (a page with no dice never fetches it).
import { needStyle } from './style-on-demand.js';

// [the die, the colour of its picture, how to read its value (1 to 6, or 0 while it has none)]
const num = (s) => { const n = parseInt(s, 10); return n >= 1 && n <= 6 ? n : 0; };
// the tile games (Dice Hands, Coupon Dice, and since 2026-12-15 Run Dice, Mirror Dice, Sum Edge, Gap Dice, Spread Dice, Dice Difference and Dice Order) put the face in the tile's class (`f3`)
// Even Odd Split, Low Drop, Lucky Pairs, Odd One, Pairing Dice, Ladder Rungs, Ropes and Slides and Second High drew a dice character and a digit on a white tile until 2026-12-22
const TILES = ['dhd-die', 'cpn-die', 'rdc-die', 'mir-die', 'sed-die', 'gap-die', 'spd-die', 'dfd-die', 'dor-die', 'eos-die', 'low-die', 'lsp-die', 'odd-die', 'prd-die', 'rng-die', 'rsl-die', 'shg-die'];
const FAMILIES = [
  ['.craps-die', 'red', (el) => Math.min(6, el.querySelectorAll('.pip.on').length)],
  ['.yht-face, .sbx-die', 'ivory', (el) => Math.min(6, el.querySelectorAll('i.on').length)],   // Yacht and Shut the Box draw their pips as lit dots
  ['.ck-die.has-face', 'ivory', (el) => num(el.getAttribute('data-face'))],
  ['.td-die, .st-die, .sa-die, .nh-die, .rf-die', 'ivory', (el) => num(el.textContent)],   // Sum to Ten and Six Again draw a digit in a square the same way
  ['.rr-die, .dr-die, .dc-die', 'green', (el) => num(el.textContent)],   // Repeat Roll, Dice Race and Dice Climb roll the green set (2026-12-15): three games that are about a run of rolls, not one throw
  // Hint Shop's cup is a die only once it is lifted, and Press Your Win's second throw only when it is a die: null takes the mark off again
  ['.hnt-cup', 'ivory', (el) => (el.classList.contains('lifted') ? num(el.textContent) || null : null)],
  ['.prw-second', 'ivory', (el) => num(el.textContent) || null],
  ['.rdl-top', 'red', (el) => num(el.textContent)],   // Rolling Die: the big digit of a roll card is the top face of that roll
  [TILES.map((c) => `.${c}:not(.empty)`).join(', '), 'ivory', (el) => { const m = /(?:^|\s)f([1-6])(?:\s|$)/.exec(el.className); return m ? +m[1] : 0; }],
];
const SEL = FAMILIES.map((f) => f[0]).join(',');
const PARTS = SEL.replace(/:not\(\.empty\)/g, '');   // a tile that was emptied is a die with no value yet: it keeps its mark and shows the die in the air
let turn = 0;
const rows = new WeakMap();

function mark(el) {
  for (const [sel, color, read] of FAMILIES) {
    if (!el.matches(sel.replace(/:not\(\.empty\)/g, ''))) continue;
    const value = el.matches(sel) ? read(el) : 0;
    if (value === null) { ['data-ds', 'data-dv', 'data-dr'].forEach((k) => el.removeAttribute(k)); return; }
    if (!rows.has(el)) rows.set(el, turn++ % 3);
    const set = (k, v) => { if (el.getAttribute(k) !== v) el.setAttribute(k, v); };
    set('data-ds', color);
    set('data-dv', String(value));
    set('data-dr', String(rows.get(el)));
    return;
  }
}

function scan(root) {
  if (root.nodeType !== 1) return;
  if (root.matches(PARTS)) mark(root);
  root.querySelectorAll(PARTS).forEach(mark);
}

function owner(node) {
  const el = node.nodeType === 1 ? node : node.parentElement;
  return el && el.closest ? el.closest(PARTS) : null;
}

export function startDiceSkin() {
  needStyle('css/diceskin.css');
  scan(document.body);
  new MutationObserver((list) => {
    // the callback runs before the next paint, so a die the game has just redrawn is never seen for a frame in its old look
    for (const m of list) {
      if (m.type === 'childList') {
        m.addedNodes.forEach(scan);
        const o = owner(m.target);
        if (o) mark(o);
      } else {
        const o = owner(m.target);
        if (o && !(m.type === 'attributes' && m.target === o && /^data-d[svr]$/.test(m.attributeName))) mark(o);
      }
    }
  }).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'data-face', 'style'], characterData: true });
}
