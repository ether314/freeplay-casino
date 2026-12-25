// The win moment of each game family (js/families.js): one kind of piece per family, in three sizes. Each piece is a rendered sprite
// (assets/family/fx-<kind>.webp, css/fx-families.css) moved by CSS; until its sprite has loaded (or if it never does) a piece is drawn in CSS. small = three to ten times the stake, big = ten to thirty times,
// mega = thirty times or more (js/fx.js picks the size).
// cards: a fan of cards; dice: dice that tumble in; wheels: a light that chases round a ring; slots: bars that rise off the reels;
// arcade: sparks that burst out; numbers: tiles that flip. No sound: js/fx.js keeps its own banner and sound.
// The layer covers the stage only, takes no pointer events and is removed after about 1.6 s, so a control under it still works.
// Under reduced motion celebrate() adds nothing: the stage keeps its static glow (.fx-win) and the banner stays as it was.
// planFor() is pure, so tools/playtest/family-fx.cjs imports this file in node without a browser.

import { FAMILIES } from './families.js';

export const TIERS = ['small', 'big', 'mega'];

// per family: the kind of piece and how many of it in each size (small, big, mega)
export const SPEC = {
  cards: { piece: 'card', count: [6, 10, 16] },
  dice: { piece: 'die', count: [5, 9, 14] },
  wheels: { piece: 'light', count: [12, 20, 32] },
  slots: { piece: 'bar', count: [4, 7, 10] },
  arcade: { piece: 'spark', count: [10, 18, 30] },
  numbers: { piece: 'tile', count: [4, 8, 12] },
};

const round = (v) => Math.round(v * 10) / 10;

// the piece kinds whose sprite has loaded. Fetched with the page (the first win would be too late); node has no Image.
const loaded = new Set();
if (typeof Image !== 'undefined') {
  for (const { piece } of Object.values(SPEC)) {
    const img = new Image();
    img.onload = () => loaded.add(piece);
    img.src = new URL(`../assets/family/fx-${piece}.webp`, import.meta.url).href;
  }
}

// the layer is removed this many ms after it is shown; every piece must finish (delay + its CSS animation) before then
export const REMOVE_MS = 1600;

// one piece: where it starts (x, y in % of the stage), how far it travels (dx, dy in px at size 1), its turn and its delay in ms
function pieceAt(kind, i, n, rand) {
  const spread = n > 1 ? i / (n - 1) - 0.5 : 0; // -0.5 .. 0.5 across the pieces
  if (kind === 'card') {
    const a = spread * 2.1; // a fan of about 120 degrees, in radians
    return { kind, x: 50, y: 66, dx: Math.sin(a) * 120, dy: -Math.cos(a) * 90, rot: a * 30, delay: i * 20 };
  }
  if (kind === 'die') {
    return { kind, x: 20 + rand() * 60, y: 14 + rand() * 12, dx: (rand() - 0.5) * 120, dy: 150 + rand() * 80, rot: 540 + rand() * 360, delay: rand() * 260 };
  }
  if (kind === 'light') {
    // a ring of lights, lit one after another round the wheel within the first 450 ms, so the last one (1.1 s) ends before the layer is removed
    const a = (i / n) * Math.PI * 2;
    return { kind, x: 50 + Math.cos(a) * 36, y: 50 + Math.sin(a) * 34, dx: 0, dy: 0, rot: 0, delay: Math.round((i * 450) / n) };
  }
  if (kind === 'bar') {
    return { kind, x: 14 + rand() * 72, y: 58 + rand() * 18, dx: 0, dy: -(120 + rand() * 70), rot: 0, delay: rand() * 320 };
  }
  if (kind === 'spark') {
    const a = rand() * Math.PI * 2;
    const d = 60 + rand() * 120;
    return { kind, x: 50, y: 46, dx: Math.cos(a) * d, dy: Math.sin(a) * d, rot: 180, delay: rand() * 120 };
  }
  // tile
  return { kind, x: 18 + rand() * 64, y: 28 + rand() * 42, dx: 0, dy: 0, rot: 0, delay: rand() * 480 };
}

/** The pieces of one family's win moment at one size. Pure: rand() gives numbers in [0, 1). Empty for an unknown family or size. */
export function planFor(family, tier, rand = Math.random) {
  const spec = SPEC[family];
  const t = TIERS.indexOf(tier);
  if (!spec || t < 0) return [];
  const n = spec.count[t];
  const out = [];
  for (let i = 0; i < n; i++) {
    const p = pieceAt(spec.piece, i, n, rand);
    out.push({ ...p, x: round(p.x), y: round(p.y), dx: round(p.dx), dy: round(p.dy), rot: round(p.rot) });
  }
  return out;
}

/**
 * Shows one family's win moment over the stage element. Returns the layer, or null when nothing is shown (no stage, no family,
 * an unknown size, or reduced motion). The layer is removed by itself after 1.6 s.
 */
export function celebrate(stage, family, tier, reduced = false) {
  if (reduced || !stage || !SPEC[family] || !TIERS.includes(tier)) return null;
  const r = stage.getBoundingClientRect();
  if (!r.width || !r.height) return null;
  const layer = document.createElement('div');
  layer.className = 'fxf-layer';
  layer.dataset.family = family;
  layer.dataset.tier = tier;
  layer.setAttribute('aria-hidden', 'true');
  layer.style.cssText = `left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px;`;
  for (const p of planFor(family, tier)) {
    const el = document.createElement('i');
    el.className = `fxf-piece fxf-${p.kind}${loaded.has(p.kind) ? ' fxf-art' : ''}`;
    el.style.cssText = `left:${p.x}%;top:${p.y}%;--dx:${p.dx}px;--dy:${p.dy}px;--rot:${p.rot}deg;animation-delay:${p.delay}ms;`;
    layer.append(el);
  }
  document.body.append(layer);
  setTimeout(() => layer.remove(), REMOVE_MS);
  return layer;
}

// the families this file draws for: every family in js/families.js has a win moment
export const COVERED = Object.keys(FAMILIES).filter((f) => SPEC[f]);
