// The light theme's helper (owner's decision, 2026-12-13: a bright white and gold site).
// css/theme.css turns the page and the shared controls light. A game's own table, reels or board keeps its dark art, and
// 440 games name those parts 440 ways, so this file marks them instead of a list of class names. Each marked part is an
// "island": inside it the old dark colour tokens apply again, so nothing a game drew changes.
//   data-isle="solid"  the part has an opaque background of its own; it only gets the dark tokens back
//   data-isle="bare"   it has no background, so its light text would sit on the white page; it gets a dark backing too
//   data-isle="glass"  it has a see-through tint; the page behind it is darkened so the tint reads as it did
//   data-isle="over"   an overlay laid over the screen (absolute or fixed); tokens only, no backing
// A part is marked once, when it is added. Shared controls (the "kit" below) are never marked: the stylesheet restyles them.

import { familyOf } from './families.js';
import { startSeats } from './seats.js';

// The shared controls and text that css/theme.css restyles for the light page.
const KIT = [
  '.lobby', '.game', '.pg-page', '.pm-page', '.mg', '.mg-head', '.mg-hud', '.mg-rules',
  '.game-head', '.bj-panel', '.hint', '.honest', '.muted', '.small', '.label', '.link', '.btn', '.back',
  '.chips', '.chip', '.bet-line', '.bet-amount', '.dice-message', '.ck-pays', '.pm-tools', '.pm-note',
  '.sr', '.sr-only', 'h1', 'h2', 'h3', '[hidden]', 'script', 'style', 'br', 'hr',
  '.modal-actions', '.kit', '.numbers', '.setting', '[class="paytable"]', '.paytable.gem-paytable', '.paytable.pr-paytable', 'p:not([class])', 'ul:not([class])', 'ol:not([class])', 'table:not([class])', 'label:not([class])',
].join(',');

// Where marking happens: the direct children of these. Anything deeper belongs to an island or to the kit.
const HOSTS = 'main.view, main.view > section.game, main.view > section.game > .bj-panel, main.view > section.game > .game-head, main.view > section.mg, .modal > .modal-body';

const alphaOf = (color) => {
  const m = /rgba?\(([^)]+)\)/.exec(color);
  if (!m) return color === 'transparent' ? 0 : 1;
  const p = m[1].split(/[,/ ]+/).filter(Boolean);
  return p.length > 3 ? parseFloat(p[3]) : 1;
};
const seeThrough = (image) => /transparent/.test(image) || [...image.matchAll(/rgba\(([^)]+)\)/g)].some((m) => parseFloat(m[1].split(',')[3]) < 0.9);

function kindOf(el) {
  const cs = getComputedStyle(el);
  if (cs.display === 'contents') return 'host';
  const a = alphaOf(cs.backgroundColor);
  const img = cs.backgroundImage;
  if (a >= 0.9 || /url\(/.test(img)) return 'solid';
  if (img && img !== 'none') return seeThrough(img) ? 'glass' : 'solid';
  if (a > 0.01) return 'glass';
  return cs.position === 'absolute' || cs.position === 'fixed' ? 'over' : 'bare';
}

// A shared control with a dark band of its own (the sticky bet bar of Roulette, Crash, Keno and a few more, at some sizes) stays a dark
// part: the game's result line and board slide under and over that bar, and they are drawn for a dark bar. Such a control is marked
// as a solid island while it has the band (data-band remembers that this file marked it). The bands come and go with the window
// size, so they are read again after a resize.
const lum = (color) => { const m = /rgba?\(([^)]+)\)/.exec(color); if (!m) return 1; const [r, g, b] = m[1].split(/[,/ ]+/).map(Number); return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255; };
function tintKit(el) {
  const cs = getComputedStyle(el);
  const bg = cs.backgroundColor;
  // display: contents draws no box, so a band named on it is never painted (Keno's bet panel on a phone)
  const dark = cs.display !== 'contents' && alphaOf(bg) >= 0.5 && lum(bg) < 0.3;
  if (dark) { el.setAttribute('data-isle', 'solid'); el.setAttribute('data-band', ''); }
  else if (el.hasAttribute('data-band')) { el.removeAttribute('data-isle'); el.removeAttribute('data-band'); for (const c of el.children) mark(c); }
}
const KIT_BANDS = 'main.view > section.game > .bj-panel, main.view > section.game > .bj-panel > .bet-line, main.view > section.game > .game-head, main.view > section.game > .hint, main.view > section.game > .dice-message';

function mark(el) {
  if (el.nodeType !== 1 || (el.hasAttribute('data-isle') && !el.hasAttribute('data-band'))) return;
  if (el.matches(KIT)) { if (el.matches(KIT_BANDS)) tintKit(el); return; }
  const k = kindOf(el);
  if (k === 'host') { for (const c of el.children) mark(c); return; }
  el.setAttribute('data-isle', k);
}

function sweep(root) {
  const hosts = root.matches?.(HOSTS) ? [root, ...root.querySelectorAll(HOSTS)] : [...root.querySelectorAll(HOSTS)];
  for (const host of hosts) {
    if (host.closest('[data-isle]')) continue;
    for (const el of host.children) mark(el);
  }
}

// The "Lobby" back link keeps its size on a game the page has zoomed out. css/app.css zooms about fifty games to 0.7 or 0.65 on a short sideways
// screen, and gave every game's link a zoom of 1.4 there to make up for it: on a game that is not zoomed (most of them, and the fifty again where
// a later rule sets their zoom back to 1) the link was 22 px beside a 20 px title. The stylesheet reads --back-zoom now, and this sets it from
// the zoom the game really has, when a game opens and after a resize.
function fitBack() {
  const game = document.querySelector('main.view > section.game');
  if (!game) return;
  const z = parseFloat(getComputedStyle(game).zoom) || 1;
  game.style.setProperty('--back-zoom', z < 0.95 ? Math.min(1.6, 1 / z).toFixed(2) : '1');
}

// The open game's family goes on the screen (main.view[data-family]); css/families.css reads it inside the game's marked parts.
// The lobby and the other pages have none.
function setFamily() {
  const view = document.querySelector('main.view');
  if (!view) return;
  const family = familyOf(location.hash.replace(/^#\//, ''));
  if (family) view.dataset.family = family;
  else delete view.dataset.family;
}

export function startTheme() {
  setFamily();
  addEventListener('hashchange', setFamily);
  startSeats(); // a dealer or host beside each table, where there is room (js/seats.js)
  sweep(document.body);
  fitBack();
  let again = 0;
  addEventListener('resize', () => { clearTimeout(again); again = setTimeout(() => { document.querySelectorAll(KIT_BANDS).forEach(tintKit); fitBack(); }, 120); });
  new MutationObserver((records) => {
    for (const r of records) {
      // a class change can take a part's background away (Blackjack's felt, once its 3D table has loaded), so a marked part is read again
      if (r.type === 'attributes') {
        const t = r.target;
        if (t.hasAttribute('data-band') || (!t.hasAttribute('data-isle') && t.matches(KIT_BANDS))) tintKit(t);
        else if (t.hasAttribute('data-isle')) { const was = t.getAttribute('data-isle'); t.removeAttribute('data-isle'); const k = kindOf(t); t.setAttribute('data-isle', k === 'host' ? was : k); }
        continue;
      }
      if (!r.addedNodes.length) continue;
      for (const n of r.addedNodes) if (n.nodeType === 1 && n.matches('section.game')) fitBack();
      const t = r.target;
      if (t.nodeType !== 1 || t.closest('[data-isle]')) continue;
      const host = t.matches(HOSTS);
      for (const n of r.addedNodes) {
        if (n.nodeType !== 1) continue;
        if (host) mark(n);
        if (!n.hasAttribute('data-isle')) sweep(n);
      }
    }
  }).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
}
