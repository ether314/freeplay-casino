// The Blackjack table (art lane, 2026-12-13, the owner's goal: "making blackjack hyper realistic and visually stunning").
//
// The table is a path-traced picture: tools/assets/blackjack-table.py renders it in Blender from the player's seat (printed felt, padded rail,
// the dealer's lacquered ledge and chip tray, the shoe, the discard holder, the lounge behind). This file draws only what moves, over that
// picture, with a camera that matches the picture's: the cards, the bet, the payout and their shadows. A phone gets a second picture from a
// nearer, steeper seat, so a card is wide enough to read. The rules stay in games/blackjack.js.
//
// Every length is in metres, in the Blender scene's axes: x to the player's right, y toward the dealer, z up. T() turns a point into
// three.js's axes (y up). The numbers below are the ones the Blender script uses and writes to table-<view>.json; change them there first.
import { createStageRenderer, makeEnvironment, glowTexture, fitToContainer, easeOutCubic, roundedRect, trackOnScreen } from './three-kit.js';
import { reducedMotion } from './ui.js';
import { sfx } from './audio.js';
import { needStyle } from './style-on-demand.js';

await needStyle('css/bj3d.css'); // the rendered table's sheet loads with Blackjack, not with every page

const VIEWS = {
  wide: { ratio: 1920 / 1200, fov: 38, target: [0, -0.075, 0], elev: 52, dist: 0.93 },
  tall: { ratio: 1200 / 1440, fov: 41, target: [0, -0.045, 0], elev: 57, dist: 0.97 },
};
// The stage is at most 960 CSS px wide (css/bj3d.css). Where that is 1280 device pixels or fewer (a 1x or 1.25x screen, or a zoomed-out window),
// the wide seat's 1280 px copy is drawn at its own size or smaller, and is about half the bytes (tools/assets/blackjack-plates.py writes both).
const SMALL_PLATE = 1280;
// The widest the wide seat's stage can be, in CSS pixels, before it is laid out (css/bj3d.css): beside the bet bar on a phone held sideways,
// otherwise the game column, up to 960 px and less on a short window. Once the stage is laid out its own width is used instead, so a wrong guess
// here costs one more picture, never a blurred one.
const stageBound = () => {
  const w = window.innerWidth;
  const h = window.innerHeight;
  if (matchMedia('(orientation: landscape) and (max-height: 520px) and (min-width: 601px) and (max-width: 960px)').matches) return Math.min(0.56 * w, (h - 128) * 1.6);
  return Math.min(960, w, Math.max(420, (h - 300) * 1.6));
};
const plateSize = (view, stage) => (view === 'wide' && Math.ceil(stage || stageBound()) * (window.devicePixelRatio || 1) <= SMALL_PLATE ? `-${SMALL_PLATE}` : '');
const PLATE = (view, variant, stage) => `assets/blackjack/table-${view}-${variant}${plateSize(view, stage)}.webp`;
const LAMP = [-0.14, 0.06, 1.08];
const SHOE = { at: [0.292, 0.118], turn: (204 * Math.PI) / 180, len: 0.205, wid: 0.112 };
const DISCARD = [-0.3, 0.125];
// the holder (tools/assets/blackjack-table.py): turned 18 degrees, a 4 mm base, walls at its back and its left; a card lies in the middle of the 90 by 124 mm between them
const PILE_YAW = -Math.PI / 10;
const PILE = [DISCARD[0] + 0.0013, DISCARD[1] - 0.0025];
const PILE_Z = 0.0042;
const PILE_PITCH = 0.0008;
const BESIDE = 0.108; // a stack beside a stack: a double beside the bet, a payout beside what it pays
const TURNED_DX = 0.026; // a double's crosswise card lies this much further right, so the index of the card under it still shows
const PEEK = 0.4; // how far the hole card tips when the dealer checks it, in radians (its far edge rises 45 mm)
const BET = [0, -0.228];
const ROW = { player: -0.098, dealer: 0.142 };
const TRAY = [0, 0.316];
const DEALER_X = 0.0535; // the dealer's two card marks on the cloth are this far either side of the middle

// cards and chips are 1.3 times life size (a poker card is 63.5 by 88.9 mm), as the tray's chips and the shoe in the picture are: an index reads on a phone
const CW = 0.0826;
const CH = 0.1156;
const CT = 0.0007;
const CHIP_R = 0.0254;
const CHIP_T = 0.0043;
const CHIP = { 100: ['#2563eb', '#16357f', '₿1'], 500: ['#c1202f', '#6f111a', '₿5'], 1000: ['#15803d', '#0b4a22', '₿10'], 5000: ['#6d28d9', '#3c1580', '₿50'] };
const DENOMS = [5000, 1000, 500, 100];
const STACK_AT = { 1: [[0, 0]], 2: [[-0.027, 0], [0.027, 0]], 3: [[-0.027, -0.0155], [0.027, -0.0155], [0, 0.0315]], 4: [[-0.027, -0.027], [0.027, -0.027], [-0.027, 0.027], [0.027, 0.027]] };
const RED = '#c8102e';
const BLACK = '#17141c';
const SUIT_COLOR = { '♠': BLACK, '♣': BLACK, '♥': RED, '♦': RED };
const PIPS = {
  2: [[0.5, 0.0], [0.5, 1.0]],
  3: [[0.5, 0.0], [0.5, 0.5], [0.5, 1.0]],
  4: [[0, 0], [1, 0], [0, 1], [1, 1]],
  5: [[0, 0], [1, 0], [0.5, 0.5], [0, 1], [1, 1]],
  6: [[0, 0], [1, 0], [0, 0.5], [1, 0.5], [0, 1], [1, 1]],
  7: [[0, 0], [1, 0], [0.5, 0.25], [0, 0.5], [1, 0.5], [0, 1], [1, 1]],
  8: [[0, 0], [1, 0], [0.5, 0.25], [0, 0.5], [1, 0.5], [0.5, 0.75], [0, 1], [1, 1]],
  9: [[0, 0], [1, 0], [0, 0.333], [1, 0.333], [0.5, 0.5], [0, 0.667], [1, 0.667], [0, 1], [1, 1]],
  10: [[0, 0], [1, 0], [0.5, 0.167], [0, 0.333], [1, 0.333], [0, 0.667], [1, 0.667], [0.5, 0.833], [0, 1], [1, 1]],
};

// ---------------------------------------------------------------- drawing: the suits, as paths (a font's suit glyphs differ from phone to phone, and some draw them as emoji)
function suitPath(g, suit, cx, cy, size) {
  g.save();
  g.translate(cx, cy);
  g.scale(size, size);
  g.beginPath();
  if (suit === '♥') {
    g.moveTo(0, 0.48);
    g.bezierCurveTo(-0.12, 0.34, -0.5, 0.1, -0.5, -0.17);
    g.bezierCurveTo(-0.5, -0.36, -0.36, -0.47, -0.22, -0.47);
    g.bezierCurveTo(-0.1, -0.47, -0.02, -0.38, 0, -0.3);
    g.bezierCurveTo(0.02, -0.38, 0.1, -0.47, 0.22, -0.47);
    g.bezierCurveTo(0.36, -0.47, 0.5, -0.36, 0.5, -0.17);
    g.bezierCurveTo(0.5, 0.1, 0.12, 0.34, 0, 0.48);
  } else if (suit === '♦') {
    g.moveTo(0, -0.5);
    g.quadraticCurveTo(0.15, -0.2, 0.39, 0);
    g.quadraticCurveTo(0.15, 0.2, 0, 0.5);
    g.quadraticCurveTo(-0.15, 0.2, -0.39, 0);
    g.quadraticCurveTo(-0.15, -0.2, 0, -0.5);
  } else if (suit === '♠') {
    g.moveTo(0, -0.5);
    g.bezierCurveTo(0.1, -0.34, 0.5, -0.1, 0.5, 0.14);
    g.bezierCurveTo(0.5, 0.32, 0.37, 0.4, 0.25, 0.4);
    g.bezierCurveTo(0.15, 0.4, 0.07, 0.34, 0.04, 0.26);
    g.quadraticCurveTo(0.05, 0.42, 0.17, 0.5);
    g.lineTo(-0.17, 0.5);
    g.quadraticCurveTo(-0.05, 0.42, -0.04, 0.26);
    g.bezierCurveTo(-0.07, 0.34, -0.15, 0.4, -0.25, 0.4);
    g.bezierCurveTo(-0.37, 0.4, -0.5, 0.32, -0.5, 0.14);
    g.bezierCurveTo(-0.5, -0.1, -0.1, -0.34, 0, -0.5);
  } else {
    g.arc(0, -0.25, 0.21, 0, 6.2832);
    g.moveTo(-0.04, 0.09);
    g.arc(-0.25, 0.09, 0.21, 0, 6.2832);
    g.moveTo(0.46, 0.09);
    g.arc(0.25, 0.09, 0.21, 0, 6.2832);
    g.moveTo(-0.1, -0.1);
    g.lineTo(0.1, -0.1);
    g.lineTo(0.1, 0.12);
    g.lineTo(-0.1, 0.12);
    g.closePath();
    g.moveTo(-0.035, 0.1);
    g.quadraticCurveTo(-0.045, 0.4, -0.17, 0.5);
    g.lineTo(0.17, 0.5);
    g.quadraticCurveTo(0.045, 0.4, 0.035, 0.1);
  }
  g.closePath();
  g.fill();
  g.restore();
}

const TEX_W = 512;
const TEX_H = 716;
function finish(THREE, renderer, canvas) {
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = renderer.capabilities.getMaxAnisotropy();
  return t;
}
function paper(g) {
  g.fillStyle = '#fbfaf4';
  g.fillRect(0, 0, TEX_W, TEX_H);
  const edge = g.createRadialGradient(TEX_W / 2, TEX_H / 2, TEX_H * 0.3, TEX_W / 2, TEX_H / 2, TEX_H * 0.72);
  edge.addColorStop(0, 'rgba(120,110,90,0)');
  edge.addColorStop(1, 'rgba(120,110,90,0.09)');
  g.fillStyle = edge;
  g.fillRect(0, 0, TEX_W, TEX_H);
}

/** A card's face: jumbo corner indices (a casino card's, so a phone can read them), the pips, and for the court cards an emblem and a letter in a framed panel. */
function cardFaceTexture(THREE, renderer, rank, suit) {
  return finish(THREE, renderer, cardFaceCanvas(rank, suit));
}
/** One card's face, drawn on a canvas of TEX_W by TEX_H (exported for tools/assets/blackjack-faces.cjs, which looks at all 52). */
export function cardFaceCanvas(rank, suit) {
  const c = document.createElement('canvas');
  c.width = TEX_W;
  c.height = TEX_H;
  const g = c.getContext('2d');
  const W = TEX_W;
  const H = TEX_H;
  paper(g);
  const col = SUIT_COLOR[suit];
  g.fillStyle = col;
  g.textAlign = 'center';
  g.textBaseline = 'alphabetic';
  const corner = () => {
    g.save();
    g.translate(66, 112);
    if (rank === '10') g.scale(0.74, 1);
    g.font = "700 116px Georgia, 'Times New Roman', serif";
    g.fillText(rank, 0, 0);
    g.restore();
    suitPath(g, suit, 66, 168, 60); // smaller than a pip (88), so a 4 does not read as three in a row
  };
  corner();
  g.save();
  g.translate(W, H);
  g.rotate(Math.PI);
  corner();
  g.restore();
  const n = Number(rank);
  if (PIPS[n]) {
    for (const [px, py] of PIPS[n]) {
      const x = W * (0.345 + px * 0.31); // the two columns stand clear of the corner indices
      const y = H * (0.2 + py * 0.6);
      g.save();
      g.translate(x, y);
      if (py > 0.5) g.rotate(Math.PI);
      suitPath(g, suit, 0, 0, 88);
      g.restore();
    }
  } else if (rank === 'A') {
    if (suit === '♠') {
      // the ace of spades carries the deck's flourish: a laurel wreath round the pip, tied below and crowned above. This project's own drawing.
      const cy = H / 2 + 6;
      g.save();
      g.translate(W / 2, cy);
      g.lineWidth = 2.5;
      g.strokeStyle = col;
      g.beginPath();
      g.arc(0, 0, 146, 0, 6.2832);
      g.stroke();
      for (const side of [-1, 1]) {
        // the stem, then a pair of leaves at each station up the side
        g.lineWidth = 3;
        g.beginPath();
        g.arc(0, 0, 176, Math.PI / 2 + side * 0.2, Math.PI / 2 + side * 2.62, side < 0);
        g.stroke();
        for (let i = 0; i < 12; i++) {
          const th = 0.3 + i * 0.205; // from the knot at the bottom, up the side
          const lx = side * Math.sin(th) * 176;
          const ly = Math.cos(th) * 176;
          for (const lean of [-1, 1]) {
            g.save();
            g.translate(lx, ly);
            g.rotate(side * (-th - 0.25) + lean * side * 0.62);
            g.beginPath();
            g.ellipse(0, -15, 6.5, 17, 0, 0, 6.2832);
            g.fill();
            g.restore();
          }
        }
      }
      // the knot
      g.beginPath();
      g.moveTo(0, 170);
      g.lineTo(-26, 198);
      g.lineTo(-10, 192);
      g.lineTo(0, 178);
      g.lineTo(10, 192);
      g.lineTo(26, 198);
      g.closePath();
      g.fill();
      // the crown, in the deck's gold
      g.translate(0, -196);
      g.fillStyle = '#c9a03a';
      g.strokeStyle = INK;
      g.lineWidth = 3;
      g.lineJoin = 'round';
      g.beginPath();
      g.moveTo(-34, 16);
      g.lineTo(-40, -14);
      g.lineTo(-20, 2);
      g.lineTo(0, -24);
      g.lineTo(20, 2);
      g.lineTo(40, -14);
      g.lineTo(34, 16);
      g.closePath();
      g.fill();
      g.stroke();
      g.fillStyle = col;
      for (const [dx, dy] of [[-40, -18], [0, -29], [40, -18]]) {
        g.beginPath();
        g.arc(dx, dy, 5, 0, 6.2832);
        g.fill();
      }
      g.restore();
      g.fillStyle = col;
      suitPath(g, suit, W / 2, cy - 4, 196);
    } else suitPath(g, suit, W / 2, H / 2, 236);
  } else {
    // court cards: a figure from the waist up, twice, in a framed panel of fine lattice. Two-way, like any court card (the buckle's suit stands upright).
    const x0 = 128;
    const y0 = 86;
    const pw = W - 256;
    const ph = H - 172;
    const gold = g.createLinearGradient(x0, y0, x0 + pw, y0 + ph);
    gold.addColorStop(0, '#e8c765');
    gold.addColorStop(0.5, '#b8891d');
    gold.addColorStop(1, '#e2bd55');
    g.save();
    rrect(g, x0, y0, pw, ph, 18);
    g.fillStyle = col === RED ? '#fdf1ee' : '#eef0f6';
    g.fill();
    g.clip();
    g.strokeStyle = col;
    g.globalAlpha = 0.13;
    g.lineWidth = 2;
    // lines 26 px apart, set out from the card's middle, so the lattice is the same turned half round
    for (let i = (W - H) / 2 - 26 * 40; i < W + H; i += 26) {
      g.beginPath();
      g.moveTo(i, 0);
      g.lineTo(i + H, H);
      g.moveTo(i + H, 0);
      g.lineTo(i, H);
      g.stroke();
    }
    g.globalAlpha = 1;
    g.restore();
    g.lineWidth = 7;
    g.strokeStyle = gold;
    rrect(g, x0, y0, pw, ph, 18);
    g.stroke();
    g.lineWidth = 2;
    g.strokeStyle = col;
    rrect(g, x0 + 11, y0 + 11, pw - 22, ph - 22, 10);
    g.stroke();
    // the figure, twice: the upper half, and the same turned round under the waist
    for (const turn of [0, 1]) {
      g.save();
      if (turn) {
        g.translate(W, H);
        g.rotate(Math.PI);
      }
      g.beginPath();
      g.rect(x0 + 4, y0 + 4, pw - 8, ph / 2 - 4);
      g.clip();
      courtFigure(g, rank, suit, W / 2, H / 2, pw / 2, ph / 2);
      g.restore();
    }
    // the waist: a gold belt with the suit on its buckle
    g.fillStyle = gold;
    g.fillRect(x0 + 4, H / 2 - 9, pw - 8, 18);
    g.fillStyle = INK;
    g.fillRect(x0 + 4, H / 2 - 11, pw - 8, 3);
    g.fillRect(x0 + 4, H / 2 + 8, pw - 8, 3);
    g.fillStyle = '#fdf6e6';
    g.strokeStyle = INK;
    g.lineWidth = 3;
    g.beginPath();
    g.arc(W / 2, H / 2, 24, 0, 6.2832);
    g.fill();
    g.stroke();
    g.fillStyle = col;
    suitPath(g, suit, W / 2, H / 2, 32);
    // the frame again, over the figure's edges
    g.lineWidth = 7;
    g.strokeStyle = gold;
    rrect(g, x0, y0, pw, ph, 18);
    g.stroke();
  }
  return c;
}
const INK = '#1d1a26';
/**
 * A court card's figure, from the waist up: king (crown, beard, ermine collar, sword), queen (crown, long hair, necklace, flower) or jack (feathered
 * cap, bobbed hair, collar, halberd). The project's own drawing, in flat colours with ink outlines. The robe is red on a red suit and blue on a
 * black one, with the other colour for the cloak; hearts and spades wear a lattice, diamonds and clubs wear stripes, and the suit stands beside the head.
 * (cx, cy) is the middle of the waist; hw and hh are the half panel's width and height.
 */
function courtFigure(g, rank, suit, cx, cy, hw, hh) {
  const X = (u) => cx + u * hw;
  const Y = (v) => cy - v * hh;
  const red = suit === '♥' || suit === '♦';
  const ROBE = red ? '#c4202b' : '#1e3f94';
  const CLOAK = red ? '#1e3f94' : '#c4202b';
  const GOLD = '#e3b43a';
  const SKIN = '#f2cfae';
  const HAIR = rank === 'Q' ? (red ? '#e2b84a' : '#8a3f1f') : rank === 'K' ? (red ? '#6b4423' : '#2b2630') : red ? '#9a5a22' : '#4a3020';
  g.lineJoin = 'round';
  g.lineCap = 'round';
  g.strokeStyle = INK;
  g.lineWidth = 4;
  const shape = (pts, fill, stroke = true) => {
    g.beginPath();
    pts.forEach(([u, v], k) => (k ? g.lineTo(X(u), Y(v)) : g.moveTo(X(u), Y(v))));
    g.closePath();
    if (fill) {
      g.fillStyle = fill;
      g.fill();
    }
    if (stroke) g.stroke();
  };
  const oval = (u, v, ru, rv, fill, stroke = true) => {
    g.beginPath();
    g.ellipse(X(u), Y(v), ru * hw, rv * hh, 0, 0, 6.2832);
    if (fill) {
      g.fillStyle = fill;
      g.fill();
    }
    if (stroke) g.stroke();
  };
  const line = (pts, width = 4, colour = INK) => {
    g.save();
    g.lineWidth = width;
    g.strokeStyle = colour;
    g.beginPath();
    pts.forEach(([u, v], k) => (k ? g.lineTo(X(u), Y(v)) : g.moveTo(X(u), Y(v))));
    g.stroke();
    g.restore();
  };

  // the cloak over both arms, then the robe between them
  shape([[-1.02, -0.05], [-1.02, 0.34], [-0.62, 0.55], [-0.2, 0.58], [0.2, 0.58], [0.62, 0.55], [1.02, 0.34], [1.02, -0.05]], CLOAK);
  const robe = [[-0.56, -0.05], [-0.56, 0.4], [-0.3, 0.56], [0.3, 0.56], [0.56, 0.4], [0.56, -0.05]];
  shape(robe, ROBE);
  g.save();
  g.beginPath();
  robe.forEach(([u, v], k) => (k ? g.lineTo(X(u), Y(v)) : g.moveTo(X(u), Y(v))));
  g.clip();
  g.strokeStyle = GOLD;
  g.lineWidth = 3;
  g.beginPath();
  if (suit === '♥' || suit === '♠') {
    for (let k = -6; k <= 6; k++) {
      g.moveTo(X(k * 0.2 - 0.6), Y(0));
      g.lineTo(X(k * 0.2 + 0.6), Y(0.6));
      g.moveTo(X(k * 0.2 + 0.6), Y(0));
      g.lineTo(X(k * 0.2 - 0.6), Y(0.6));
    }
  } else {
    for (let v = 0.07; v < 0.6; v += 0.085) {
      g.moveTo(X(-0.6), Y(v));
      g.lineTo(X(0.6), Y(v));
    }
  }
  g.stroke();
  g.restore();
  // gold bands on the cloak's edges
  for (const side of [-1, 1]) shape([[side * 0.56, -0.05], [side * 0.56, 0.4], [side * 0.66, 0.44], [side * 0.66, -0.05]], GOLD);
  // the front panel, with three studs
  shape([[-0.15, -0.05], [-0.15, 0.5], [0.15, 0.5], [0.15, -0.05]], GOLD);
  for (const v of [0.1, 0.22, 0.34]) oval(0, v, 0.055, 0.026, CLOAK);

  // what the figure holds, on the cloak
  if (rank === 'K') {
    shape([[0.74, 0.3], [0.74, 0.9], [0.79, 0.97], [0.84, 0.9], [0.84, 0.3]], '#e6ebf1'); // the blade
    line([[0.79, 0.34], [0.79, 0.88]], 2, '#9aa6b4');
    shape([[0.62, 0.25], [0.62, 0.31], [0.96, 0.31], [0.96, 0.25]], GOLD); // the guard
    shape([[0.75, 0.08], [0.75, 0.25], [0.83, 0.25], [0.83, 0.08]], '#5a3a22'); // the grip
    oval(0.79, 0.06, 0.07, 0.032, GOLD);
    oval(0.79, 0.19, 0.12, 0.05, SKIN); // the hand on it
  } else if (rank === 'Q') {
    line([[-0.8, 0.08], [-0.78, 0.4], [-0.8, 0.62]], 6, '#256b3c');
    line([[-0.79, 0.34], [-0.64, 0.42]], 5, '#256b3c');
    oval(-0.6, 0.44, 0.09, 0.03, '#2f8a4c');
    const petal = red ? '#fdf6e6' : '#e04a5a';
    for (let k = 0; k < 5; k++) oval(-0.8 + Math.cos(k * 1.2566 + 0.3) * 0.11, 0.7 + Math.sin(k * 1.2566 + 0.3) * 0.052, 0.085, 0.04, petal);
    oval(-0.8, 0.7, 0.06, 0.028, GOLD);
    oval(-0.8, 0.2, 0.12, 0.05, SKIN);
  } else {
    line([[0.8, -0.02], [0.8, 0.98]], 9, INK);
    line([[0.8, -0.02], [0.8, 0.98]], 4, '#8a5a2c'); // the shaft
    shape([[0.8, 0.66], [0.98, 0.72], [1.0, 0.86], [0.8, 0.9]], '#d7dde5'); // the axe's blade
    shape([[0.76, 0.9], [0.8, 1.0], [0.84, 0.9]], '#d7dde5');
    oval(0.8, 0.22, 0.12, 0.05, SKIN);
  }

  // hair behind the head and the neck
  if (rank === 'Q') shape([[-0.3, 0.86], [-0.44, 0.74], [-0.5, 0.56], [-0.42, 0.42], [-0.2, 0.46], [0.2, 0.46], [0.42, 0.42], [0.5, 0.56], [0.44, 0.74], [0.3, 0.86]], HAIR);
  else if (rank === 'J') shape([[-0.3, 0.85], [-0.42, 0.74], [-0.42, 0.6], [-0.3, 0.57], [0.3, 0.57], [0.42, 0.6], [0.42, 0.74], [0.3, 0.85]], HAIR);
  else oval(0, 0.72, 0.36, 0.15, HAIR);
  shape([[-0.12, 0.5], [-0.12, 0.64], [0.12, 0.64], [0.12, 0.5]], SKIN);

  // the collar
  if (rank === 'K') {
    shape([[-0.56, 0.52], [0, 0.26], [0.56, 0.52], [0.34, 0.6], [0, 0.42], [-0.34, 0.6]], '#fdf6e6'); // ermine
    g.fillStyle = INK;
    for (const [u, v] of [[-0.4, 0.5], [-0.24, 0.42], [-0.08, 0.36], [0.08, 0.36], [0.24, 0.42], [0.4, 0.5]]) g.fillRect(X(u) - 3, Y(v) - 6, 6, 12);
  } else if (rank === 'Q') {
    shape([[-0.24, 0.58], [-0.14, 0.44], [0, 0.4], [0.14, 0.44], [0.24, 0.58]], SKIN); // an open neckline
    for (let k = -3; k <= 3; k++) oval(k * 0.06, 0.47 + Math.abs(k) * 0.022, 0.03, 0.014, GOLD);
    oval(0, 0.43, 0.05, 0.024, CLOAK);
  } else {
    shape([[-0.4, 0.58], [-0.02, 0.5], [-0.3, 0.42]], '#fdf6e6');
    shape([[0.4, 0.58], [0.02, 0.5], [0.3, 0.42]], '#fdf6e6');
  }

  // the head and the face
  oval(0, 0.71, 0.27, 0.125, SKIN);
  if (rank === 'K') {
    // a full beard round the jaw, and a moustache
    g.beginPath();
    g.moveTo(X(-0.27), Y(0.73));
    g.quadraticCurveTo(X(-0.26), Y(0.56), X(0), Y(0.53));
    g.quadraticCurveTo(X(0.26), Y(0.56), X(0.27), Y(0.73));
    g.quadraticCurveTo(X(0.14), Y(0.63), X(0), Y(0.645));
    g.quadraticCurveTo(X(-0.14), Y(0.63), X(-0.27), Y(0.73));
    g.closePath();
    g.fillStyle = HAIR;
    g.fill();
    g.stroke();
    line([[-0.13, 0.665], [0, 0.682], [0.13, 0.665]], 7, HAIR);
  } else {
    line([[-0.05, 0.652], [0.05, 0.652]], rank === 'Q' ? 6 : 3, rank === 'Q' ? '#c4202b' : INK); // the mouth
    if (rank === 'J') line([[-0.27, 0.74], [-0.25, 0.66]], 6, HAIR); // side locks
    if (rank === 'J') line([[0.27, 0.74], [0.25, 0.66]], 6, HAIR);
  }
  for (const side of [-1, 1]) {
    oval(side * 0.105, 0.735, 0.034, 0.013, INK, false);
    line([[side * 0.06, 0.765], [side * 0.15, 0.768]], 3);
  }
  line([[0.005, 0.735], [0.03, 0.694], [0, 0.69]], 3);

  // what the figure wears on its head
  if (rank === 'K') {
    shape([[-0.32, 0.81], [-0.36, 0.97], [-0.2, 0.89], [-0.12, 0.99], [0, 0.9], [0.12, 0.99], [0.2, 0.89], [0.36, 0.97], [0.32, 0.81]], GOLD);
    shape([[-0.32, 0.81], [-0.32, 0.855], [0.32, 0.855], [0.32, 0.81]], GOLD);
    for (const u of [-0.2, 0, 0.2]) oval(u, 0.832, 0.035, 0.015, u ? CLOAK : ROBE);
  } else if (rank === 'Q') {
    shape([[-0.26, 0.815], [-0.29, 0.9], [-0.15, 0.87], [0, 0.96], [0.15, 0.87], [0.29, 0.9], [0.26, 0.815]], GOLD);
    for (const [u, v] of [[-0.29, 0.91], [0, 0.97], [0.29, 0.91]]) oval(u, v, 0.035, 0.016, '#fdf6e6');
    oval(0, 0.845, 0.04, 0.018, CLOAK);
  } else {
    shape([[-0.36, 0.8], [-0.4, 0.88], [-0.2, 0.95], [0.24, 0.94], [0.42, 0.86], [0.36, 0.8]], CLOAK); // a flat cap
    shape([[-0.36, 0.8], [-0.36, 0.835], [0.36, 0.835], [0.36, 0.8]], GOLD);
    g.beginPath(); // its feather
    g.moveTo(X(-0.26), Y(0.84));
    g.quadraticCurveTo(X(-0.62), Y(0.9), X(-0.66), Y(1.0));
    g.quadraticCurveTo(X(-0.4), Y(0.98), X(-0.2), Y(0.86));
    g.closePath();
    g.fillStyle = '#fdf6e6';
    g.fill();
    g.stroke();
  }

  // the suit, beside the head
  g.fillStyle = SUIT_COLOR[suit];
  suitPath(g, suit, X(rank === 'J' ? -0.72 : rank === 'Q' ? 0.72 : -0.74), Y(rank === 'J' ? 0.62 : 0.8), 54);
}
function rrect(g, x, y, w, h, r) {
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
}

/** The back: crimson lattice in a white border, a gold frame and a medallion. It reads the same either way up, and matches the card in the shoe's mouth. */
function cardBackTexture(THREE, renderer) {
  const c = document.createElement('canvas');
  c.width = TEX_W;
  c.height = TEX_H;
  const g = c.getContext('2d');
  const W = TEX_W;
  const H = TEX_H;
  paper(g);
  const m = 30;
  g.save();
  rrect(g, m, m, W - m * 2, H - m * 2, 22);
  const field = g.createLinearGradient(0, 0, W, H);
  field.addColorStop(0, '#a01b2b');
  field.addColorStop(0.5, '#82131f');
  field.addColorStop(1, '#9a1928');
  g.fillStyle = field;
  g.fill();
  g.clip();
  g.strokeStyle = 'rgba(255,214,190,.3)';
  g.lineWidth = 2.5;
  for (let i = -H; i < W + H; i += 34) {
    g.beginPath();
    g.moveTo(i, 0);
    g.lineTo(i + H, H);
    g.moveTo(i + H, 0);
    g.lineTo(i, H);
    g.stroke();
  }
  g.fillStyle = 'rgba(255,224,170,.55)';
  for (let y = m + 4; y < H; y += 17) for (let x = m + ((Math.round((y - m - 4) / 17) % 2) ? 17 : 0); x < W; x += 34) {
    g.beginPath();
    g.arc(x + 1, y, 2.6, 0, 6.2832);
    g.fill();
  }
  g.restore();
  const gold = g.createLinearGradient(0, 0, W, H);
  gold.addColorStop(0, '#f1d57f');
  gold.addColorStop(0.5, '#c79a2e');
  gold.addColorStop(1, '#efcf74');
  g.strokeStyle = gold;
  g.lineWidth = 5;
  rrect(g, m + 16, m + 16, W - m * 2 - 32, H - m * 2 - 32, 12);
  g.stroke();
  g.lineWidth = 2;
  rrect(g, m + 26, m + 26, W - m * 2 - 52, H - m * 2 - 52, 8);
  g.stroke();
  g.fillStyle = '#7a1020';
  g.beginPath();
  g.arc(W / 2, H / 2, 82, 0, 6.2832);
  g.fill();
  g.lineWidth = 6;
  g.beginPath();
  g.arc(W / 2, H / 2, 82, 0, 6.2832);
  g.stroke();
  g.lineWidth = 2;
  g.beginPath();
  g.arc(W / 2, H / 2, 68, 0, 6.2832);
  g.stroke();
  g.fillStyle = gold;
  suitPath(g, '♦', W / 2, H / 2, 92);
  g.fillStyle = '#7a1020';
  suitPath(g, '♦', W / 2, H / 2, 44);
  return finish(THREE, renderer, c);
}

/** A chip's face and its edge: six pale inserts, a ring, and the amount on a cream inlay. */
function chipTextures(THREE, renderer, amount) {
  const [color, deep, label] = CHIP[amount];
  const S = 256;
  const top = document.createElement('canvas');
  top.width = top.height = S;
  const g = top.getContext('2d');
  g.translate(S / 2, S / 2);
  const body = g.createRadialGradient(0, 0, 40, 0, 0, S / 2);
  body.addColorStop(0, color);
  body.addColorStop(1, deep);
  g.fillStyle = body;
  g.beginPath();
  g.arc(0, 0, S / 2, 0, 6.2832);
  g.fill();
  g.fillStyle = '#f6f0e0';
  for (let i = 0; i < 6; i++) {
    g.save();
    g.rotate((i / 6) * 6.2832);
    g.beginPath();
    g.arc(0, 0, S / 2, -0.2, 0.2);
    g.arc(0, 0, S / 2 - 30, 0.2, -0.2, true);
    g.closePath();
    g.fill();
    g.restore();
  }
  g.strokeStyle = 'rgba(255,255,255,.85)';
  g.lineWidth = 4;
  g.beginPath();
  g.arc(0, 0, 90, 0, 6.2832);
  g.stroke();
  g.fillStyle = '#f7f1e2';
  g.beginPath();
  g.arc(0, 0, 80, 0, 6.2832);
  g.fill();
  g.strokeStyle = color;
  g.lineWidth = 5;
  g.beginPath();
  g.arc(0, 0, 70, 0, 6.2832);
  g.stroke();
  g.fillStyle = deep;
  g.font = `400 ${label.length > 2 ? 58 : 68}px 'Lilita One', system-ui, Arial, sans-serif`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(label, 0, 4);
  const side = document.createElement('canvas');
  side.width = 192;
  side.height = 16;
  const sg = side.getContext('2d');
  sg.fillStyle = color;
  sg.fillRect(0, 0, 192, 16);
  sg.fillStyle = '#f6f0e0';
  for (let i = 0; i < 6; i++) sg.fillRect(i * 32 + 10, 0, 12, 16);
  sg.fillStyle = 'rgba(0,0,0,.18)';
  sg.fillRect(0, 0, 192, 2);
  sg.fillRect(0, 14, 192, 2);
  const sideTex = finish(THREE, renderer, side);
  sideTex.wrapS = THREE.RepeatWrapping;
  return { top: finish(THREE, renderer, top), side: sideTex };
}

/** A soft dark patch: the shade under a card or a chip stack where it meets the cloth. */
function shadeTexture(THREE, round) {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  if (round) {
    const r = g.createRadialGradient(64, 64, 22, 64, 64, 62);
    r.addColorStop(0, 'rgba(0,0,0,.85)');
    r.addColorStop(0.55, 'rgba(0,0,0,.5)');
    r.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = r;
    g.fillRect(0, 0, 128, 128);
  } else {
    g.filter = 'blur(7px)';
    g.fillStyle = 'rgba(0,0,0,.9)';
    rrect(g, 18, 18, 92, 92, 10);
    g.fill();
  }
  return new THREE.CanvasTexture(c);
}

const loadPicture = (src) =>
  new Promise((resolve, reject) => {
    const img = new Image();
    img.decoding = 'async';
    img.alt = '';
    img.draggable = false;
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('missing ' + src));
    img.src = src;
  });

/**
 * The table in `container`. `variant` is 'base' (the felt reads "pays 3 to 2") or 'boost' ("pays 2.2 to 1").
 * Resolves once the table's picture has loaded, so the caller swaps the flat felt for it in one step.
 */
export async function createBlackjackScene(container, { variant = 'base' } = {}) {
  // the stage is the phone's tall shape under 601 px (css/bj3d.css, the same query); the stage itself is not laid out yet when this runs
  // the tall seat is for an upright phone (the same query as css/bj3d.css): held sideways, a phone under 601 px wide gets the wide seat
  const viewOf = () => (matchMedia('(max-width: 600px) and (orientation: portrait)').matches ? 'tall' : 'wide');
  let viewName = viewOf();
  let plateSrc = PLATE(viewName, variant);
  const plate = await loadPicture(plateSrc);
  plate.className = 'bj-plate';
  plate.setAttribute('aria-hidden', 'true');
  container.append(plate);
  const { THREE, renderer } = await createStageRenderer(container);
  const onScreen = trackOnScreen(container); // skip drawing while the table is scrolled out of view (the card animations still run, because the game awaits them)
  renderer.toneMapping = THREE.NoToneMapping; // the picture is already graded; the cards over it stay paper white
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.setClearColor(0x000000, 0);
  const scene = new THREE.Scene();
  scene.environment = makeEnvironment(THREE, renderer);
  scene.environmentIntensity = 0.5;
  const T = (x, y, z = 0) => new THREE.Vector3(x, z, -y);
  const camera = new THREE.PerspectiveCamera(38, 1.6, 0.05, 20);
  const seat = () => {
    const v = VIEWS[viewName];
    const el = (v.elev * Math.PI) / 180;
    camera.fov = v.fov;
    camera.aspect = v.ratio; // the picture's own shape: if the stage is ever another shape, the cards stretch exactly as the picture does
    camera.position.copy(T(v.target[0], v.target[1] - v.dist * Math.cos(el), v.target[2] + v.dist * Math.sin(el)));
    camera.lookAt(T(...v.target));
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
  };
  seat();

  // light: the pendant lamp of the picture (it casts the shadows), and the room's soft fill
  scene.add(new THREE.HemisphereLight(0xfff1dc, 0x2f6b50, 1.05));
  const key = new THREE.DirectionalLight(0xffe4bd, 1.78);
  key.position.copy(T(...LAMP));
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, { left: -0.6, right: 0.6, top: 0.6, bottom: -0.6, near: 0.2, far: 2.4 });
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.0008;
  key.shadow.radius = 5;
  scene.add(key);

  // the cloth takes the shadows; the shoe hides a card until it has left the mouth
  const cloth = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 1.1).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({ opacity: 0.4 }));
  cloth.position.copy(T(0, -0.02, 0.0001));
  cloth.receiveShadow = true;
  cloth.renderOrder = 1;
  scene.add(cloth);
  const hide = new THREE.MeshBasicMaterial({ colorWrite: false });
  const wedge = new THREE.Shape();
  const sl = SHOE.len / 2;
  wedge.moveTo(-sl, 0);
  wedge.lineTo(sl, 0.012); // the mouth: the body starts a card's height above the cloth at its front
  wedge.lineTo(sl, 0.046);
  wedge.lineTo(sl - 0.03, 0.064);
  wedge.lineTo(-sl, 0.112);
  wedge.closePath();
  const shoeBlock = new THREE.Mesh(new THREE.ExtrudeGeometry(wedge, { depth: SHOE.wid, bevelEnabled: false }).translate(0, 0, -SHOE.wid / 2), hide);
  shoeBlock.position.copy(T(SHOE.at[0], SHOE.at[1], 0));
  shoeBlock.rotation.y = SHOE.turn; // the wedge's long side is its own x, which this turns to the shoe's heading
  scene.add(shoeBlock);
  const shoeDir = [Math.cos(SHOE.turn), Math.sin(SHOE.turn)];
  const MOUTH = [SHOE.at[0] + shoeDir[0] * (sl - 0.035), SHOE.at[1] + shoeDir[1] * (sl - 0.035), 0.006]; // a card starts inside the shoe and slides out under its plate
  const SHOE_YAW = SHOE.turn - Math.PI / 2 - Math.PI; // a card in the shoe lies along the shoe

  // cards
  const cardShape = roundedRect(new THREE.Shape(), CW, CH, 0.0044);
  const cardGeo = new THREE.ExtrudeGeometry(cardShape, { depth: CT, bevelEnabled: false, curveSegments: 5 });
  {
    const pos = cardGeo.attributes.position;
    const uv = cardGeo.attributes.uv;
    for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i) / CW + 0.5, pos.getY(i) / CH + 0.5);
    const [caps, sides] = cardGeo.groups;
    cardGeo.clearGroups();
    cardGeo.addGroup(caps.start, caps.count / 2, 1); // the under side: the back
    cardGeo.addGroup(caps.start + caps.count / 2, caps.count / 2, 0); // the upper side: the face
    cardGeo.addGroup(sides.start, sides.count, 2);
    cardGeo.translate(0, 0, -CT / 2);
    cardGeo.rotateX(-Math.PI / 2);
  }
  const edge = new THREE.MeshStandardMaterial({ color: 0xf1ede2, roughness: 0.7 });
  const backTex = cardBackTexture(THREE, renderer);
  const faceCache = new Map();
  const faceTex = (rank, suit) => {
    const k = rank + suit;
    if (!faceCache.has(k)) faceCache.set(k, cardFaceTexture(THREE, renderer, rank, suit));
    return faceCache.get(k);
  };
  const cardShade = shadeTexture(THREE, false);
  const chipShade = shadeTexture(THREE, true);
  const shadeGeo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  const shadeOf = (tex, w, h, opacity) => {
    const m = new THREE.Mesh(shadeGeo, new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity, depthWrite: false }));
    m.scale.set(w, 1, h);
    m.renderOrder = 2;
    m.userData.opacity = opacity;
    return m;
  };

  const chipCache = new Map();
  const chipMats = (amount) => {
    if (!chipCache.has(amount)) {
      const t = chipTextures(THREE, renderer, amount);
      const face = new THREE.MeshStandardMaterial({ map: t.top, roughness: 0.5 });
      chipCache.set(amount, [new THREE.MeshStandardMaterial({ map: t.side, roughness: 0.55 }), face, face]);
    }
    return chipCache.get(amount);
  };
  const chipGeo = new THREE.CylinderGeometry(CHIP_R, CHIP_R, CHIP_T, 40);

  const hands = { dealer: [], player: [] };
  const pile = []; // the last hand's cards, face down in the discard holder
  const anims = [];
  const run = (dur, fn) =>
    new Promise((resolve) => {
      if (reducedMotion()) {
        fn(1);
        resolve();
        return;
      }
      anims.push({ t0: performance.now(), dur, fn, resolve });
    });
  const wait = (ms) => run(ms, () => {});

  // where the hand labels go: just left of each hand, as a share of the stage (the page reads --bj-<side>-x and -y)
  const stage = container.parentElement || container;
  const probe = new THREE.Vector3();
  const pin = (side) => {
    const list = hands[side];
    const first = list[0];
    const x = (first ? first.tx : side === 'dealer' ? -DEALER_X : 0) - CW / 2 - 0.012;
    const y = first ? first.ty : ROW[side];
    probe.copy(T(x, y, 0)).project(camera);
    stage.style.setProperty(`--bj-${side}-x`, ((probe.x * 0.5 + 0.5) * 100).toFixed(2) + '%');
    stage.style.setProperty(`--bj-${side}-y`, ((-probe.y * 0.5 + 0.5) * 100).toFixed(2) + '%');
  };

  const layout = (side) => {
    const list = hands[side];
    const n = list.length;
    // the player's cards overlap up and to the right, so every index shows; the dealer's first two lie side by side on their marks, and a
    // longer hand closes up from the first mark, so it stays clear of the shoe and its label does not move
    const dx = side === 'player' ? 0.031 : Math.min(2 * DEALER_X, 0.2 / Math.max(1, n - 1));
    const dy = side === 'player' ? 0.016 : 0;
    list.forEach((c, i) => {
      c.tx = side === 'player' ? (i - (n - 1) / 2) * dx : -DEALER_X + i * dx;
      c.ty = ROW[side] + (side === 'player' ? (i - (n - 1) / 2) * dy : 0);
      c.tz = CT / 2 + 0.0003 + i * 0.0009;
      if (c.turned) c.tx += TURNED_DX;
    });
    pin(side);
  };

  const place = (c, x, y, z, yaw, flip, tilt = 0) => {
    c.mesh.position.copy(T(x, y, z));
    c.mesh.rotation.set(tilt, yaw, flip);
    // the shade lies just under the card where it rests (so it also falls on the card below), a little away from the lamp
    c.shade.position.copy(T(x + 0.0022, y - 0.0028, Math.min(z, c.tz) - CT / 2 - 0.00012));
    c.shade.rotation.y = yaw;
    c.shade.material.opacity = c.shade.userData.opacity * Math.max(0, 1 - (z - c.tz) / 0.03);
  };
  const makeCard = (card, faceDown) => {
    const mats = [new THREE.MeshStandardMaterial({ map: faceTex(card.r, card.suit), roughness: 0.46 }), new THREE.MeshStandardMaterial({ map: backTex, roughness: 0.46 }), edge];
    const mesh = new THREE.Mesh(cardGeo, mats);
    mesh.rotation.order = 'YZX'; // turn on the table, then roll over the long edge, then tip
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    const shade = shadeOf(cardShade, (CW + 0.005) / 0.72, (CH + 0.005) / 0.72, 0.62); // the patch's dark core is 72% of it: a card and 2.5 mm each side
    scene.add(mesh, shade);
    return { mesh, shade, card, faceDown, fly: true, yaw: (Math.random() - 0.5) * 0.07, x: 0, y: 0 };
  };
  const dropCard = (c) => {
    scene.remove(c.mesh, c.shade);
    c.mesh.material[0].dispose();
    c.mesh.material[1].dispose();
    c.shade.material.dispose();
  };

  const glow = glowTexture(THREE, '255,226,150');
  const burst = (x, y, z, n = 10) => {
    if (reducedMotion()) return;
    for (let i = 0; i < n; i++) {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color: 0xffe9a0, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false }));
      const size = 0.012 + Math.random() * 0.02;
      s.scale.setScalar(size);
      scene.add(s);
      const vx = (Math.random() - 0.5) * 0.2;
      const vy = (Math.random() - 0.5) * 0.2;
      const vz = 0.1 + Math.random() * 0.16;
      run(800 + Math.random() * 500, (p) => {
        s.position.copy(T(x + vx * p, y + vy * p, z + vz * p - 0.14 * p * p));
        s.material.opacity = 1 - p * p;
        if (p >= 1) {
          scene.remove(s);
          s.material.dispose();
        }
      });
    }
  };

  // ---- a natural: a sheen crosses each of the player's two cards, one after the other, and a warm light blooms on the cloth around them ----
  const sheenGeo = new THREE.ShapeGeometry(cardShape, 5);
  {
    const pos = sheenGeo.attributes.position;
    const uv = sheenGeo.attributes.uv;
    for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i) / CW + 0.5, pos.getY(i) / CH + 0.5);
    sheenGeo.rotateX(-Math.PI / 2); // flat on the card, facing up
  }
  const sheenTex = (() => {
    const cv = document.createElement('canvas');
    cv.width = cv.height = 128;
    const g = cv.getContext('2d');
    g.translate(64, 64);
    g.rotate(-0.42); // a slanted band, clear at both sides of the picture so nothing shows before and after the pass
    const band = g.createLinearGradient(-15, 0, 15, 0);
    band.addColorStop(0, 'rgba(255,240,205,0)');
    band.addColorStop(0.5, 'rgba(255,248,228,0.9)');
    band.addColorStop(1, 'rgba(255,240,205,0)');
    g.fillStyle = band;
    g.fillRect(-15, -128, 30, 256);
    const t = new THREE.CanvasTexture(cv);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  })();
  const GLINT_MS = 1900;
  const glint = () => {
    const cards = hands.player.slice();
    if (reducedMotion() || cards.length < 2) return;
    container.dataset.glint = 'on'; // tools/playtest/blackjack-natural.cjs waits on this
    const mid = (k) => cards.reduce((a, c) => a + c[k], 0) / cards.length;
    const bloom = new THREE.Mesh(shadeGeo, new THREE.MeshBasicMaterial({ map: glow, color: 0xffd98a, blending: THREE.AdditiveBlending, transparent: true, opacity: 0, depthWrite: false }));
    bloom.scale.set(0.36, 1, 0.31);
    bloom.position.copy(T(mid('tx'), mid('ty'), 0.00025)); // on the cloth, under the cards
    bloom.renderOrder = 3;
    scene.add(bloom);
    const lit = cards.map((c, i) => {
      const tex = sheenTex.clone();
      tex.needsUpdate = true;
      const m = new THREE.Mesh(sheenGeo, new THREE.MeshBasicMaterial({ map: tex, blending: THREE.AdditiveBlending, transparent: true, opacity: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
      m.position.y = CT / 2 + 0.00015; // just over the face, and under the next card (0.9 mm higher)
      m.renderOrder = 4;
      c.mesh.add(m);
      return { c, m, tex, from: 0.12 + i * 0.16 };
    });
    run(GLINT_MS, (p) => {
      bloom.material.opacity = 0.7 * Math.sin(Math.PI * p);
      for (const l of lit) {
        const q = Math.min(1, Math.max(0, (p - l.from) / 0.46));
        l.tex.offset.x = 0.8 - 1.6 * q; // the band's place on the card runs from left of it to right of it
        l.m.material.opacity = Math.sin(Math.PI * q);
      }
      if (p < 1) return;
      scene.remove(bloom);
      bloom.material.dispose();
      for (const l of lit) {
        l.c.mesh.remove(l.m);
        l.m.material.dispose();
        l.tex.dispose();
      }
      delete container.dataset.glint;
    });
  };

  // ---- chips ----
  let bet = 0;
  const newStackGroup = (x, y) => {
    const g = new THREE.Group();
    g.position.copy(T(x, y, 0));
    scene.add(g);
    return g;
  };
  const betGroup = newStackGroup(...BET);
  let doubled = null; // a double's second stack, left of the bet
  let crosswise = false; // set by a double: the player's next card lies across the hand
  const buildChips = (amount, group) => {
    group.clear();
    let left = amount;
    const stacks = [];
    for (const d of DENOMS) {
      const n = Math.floor(left / d);
      left -= n * d;
      if (n) stacks.push([d, Math.min(n, 12)]);
    }
    const at = STACK_AT[stacks.length] || [];
    stacks.forEach(([d, n], k) => {
      const [sx, sy] = at[k];
      const shade = shadeOf(chipShade, CHIP_R * 3.1, CHIP_R * 3.1, 0.55);
      shade.position.copy(T(sx + 0.002, sy - 0.002, 0.0002));
      shade.userData.shade = true;
      group.add(shade);
      for (let i = 0; i < n; i++) {
        const c = new THREE.Mesh(chipGeo, chipMats(d));
        c.castShadow = true;
        c.receiveShadow = true;
        c.position.copy(T(sx + (Math.random() - 0.5) * 0.0016, sy + (Math.random() - 0.5) * 0.0016, CHIP_T / 2 + 0.0002 + i * (CHIP_T + 0.00008)));
        c.rotation.y = Math.random() * 6.28;
        c.userData.y = c.position.y;
        group.add(c);
      }
    });
  };
  const dropChips = (group) => {
    let i = 0;
    for (const c of group.children) {
      if (c.userData.shade) continue;
      c.position.y = c.userData.y + 0.07;
      const at = i++ * 22;
      setTimeout(() => {
        const y0 = c.position.y;
        run(230, (p) => {
          c.position.y = y0 + (c.userData.y - y0) * p * p; // it falls, it does not float down
        });
      }, at);
    }
  };
  const emptyGroup = (g) => {
    for (const c of g.children) if (c.userData.shade) c.material.dispose();
    g.clear();
  };
  // slide a stack across the cloth: lifted a little on the way, so it clears the ledge and the rail
  const slide = (g, to, ms, lift = 0.02, shrink = 1) => {
    const x0 = g.position.x;
    const y0 = g.position.y;
    const z0 = g.position.z;
    const end = T(to[0], to[1], 0);
    return run(ms, (p) => {
      const e = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
      g.position.set(x0 + (end.x - x0) * e, y0 + ((to[2] || 0) - y0) * e + Math.sin(Math.PI * p) * lift, z0 + (end.z - z0) * e);
      g.scale.setScalar(1 + (shrink - 1) * e);
    });
  };

  const api = {
    deal(side, card, faceDown = false) {
      sfx('card');
      const c = makeCard(card, faceDown);
      if (side === 'player' && crosswise) {
        crosswise = false;
        c.turned = true;
        c.yaw = -Math.PI / 2 + (Math.random() - 0.5) * 0.05; // its top to the right, so its index is at the hand's far right corner
      }
      hands[side].push(c);
      layout(side);
      const [fx, fy, fz] = MOUTH;
      place(c, fx, fy, fz, SHOE_YAW, Math.PI);
      return run(faceDown ? 430 : 520, (p) => {
        const e = easeOutCubic(p);
        const turn = faceDown ? 0 : Math.min(1, Math.max(0, (p - 0.2) / 0.62));
        const over = turn * turn * (3 - 2 * turn);
        const z = fz + (c.tz - fz) * e + Math.sin(Math.PI * p) * (faceDown ? 0.008 : 0.012) + Math.sin(Math.PI * over) * 0.034;
        c.x = fx + (c.tx - fx) * e;
        c.y = fy + (c.ty - fy) * e;
        place(c, c.x, c.y, z, SHOE_YAW + (c.yaw - SHOE_YAW) * e, Math.PI * (1 - over));
        if (p >= 1) c.fly = false;
      });
    },
    flipHole() {
      const c = hands.dealer[1];
      if (!c || !c.faceDown) return Promise.resolve();
      sfx('card');
      c.fly = true;
      return run(480, (p) => {
        const over = p * p * (3 - 2 * p);
        place(c, c.x, c.y, c.tz + Math.sin(Math.PI * over) * 0.036, c.yaw, Math.PI * (1 - over));
        if (p >= 1) {
          c.faceDown = false;
          c.fly = false;
        }
      });
    },
    /**
     * The dealer checks the hole card under an ace or a ten: its far edge lifts toward the dealer, holds and comes down again. The card pivots
     * on its near edge and stays face down, so the player sees only more of its back. Nothing plays with reduced motion.
     */
    peekHole() {
      const c = hands.dealer[1];
      if (!c || !c.faceDown || reducedMotion()) return Promise.resolve();
      c.fly = true;
      container.dataset.peek = 'on';
      return run(640, (p) => {
        const up = easeOutCubic(Math.min(1, p / 0.3));
        const d = Math.min(1, Math.max(0, (p - 0.62) / 0.38));
        const a = PEEK * (up - d * d * (3 - 2 * d));
        place(c, c.x, c.y - (CH / 2) * (1 - Math.cos(a)), c.tz + (CH / 2) * Math.sin(a), c.yaw, Math.PI, -a);
        if (p >= 1) {
          c.fly = false;
          delete container.dataset.peek;
        }
      });
    },
    setBet(amount) {
      if (amount === bet) return;
      bet = amount;
      betGroup.position.copy(T(...BET, 0));
      betGroup.scale.setScalar(1);
      emptyGroup(betGroup);
      buildChips(amount, betGroup);
      dropChips(betGroup);
    },
    /** A double: a second stack, the size of the bet, slides in from the player and stops left of the first. */
    doubleBet() {
      if (!bet || doubled) return Promise.resolve();
      const g = newStackGroup(BET[0] - BESIDE, -0.5);
      g.position.y = 0.09;
      buildChips(bet, g);
      doubled = g;
      crosswise = true; // the one card a double draws is laid across the hand, as a dealer lays it
      return slide(g, [BET[0] - BESIDE, BET[1] + 0.004], 460, 0.012).then(() => sfx('chip'));
    },
    /**
     * kind: 'win' (the dealer pays a stack that matches the bet), 'bj' (a natural's larger payout), 'push', 'lose'. After a double there are two
     * stacks: each is paid with its own match (the bet's on its right, the double's on its left), and both are taken on a loss.
     */
    async resolveBet(kind) {
      const g = betGroup;
      if (!g.children.length) return;
      const stakes = [[g, BET[0], 1]];
      if (doubled) stakes.push([doubled, BET[0] - BESIDE, -1]);
      const home = (x) => [x, -0.5, 0.09]; // toward the player, up off the cloth and out of the picture
      if (kind === 'win' || kind === 'bj') {
        const prizes = stakes.map(([, x, side]) => {
          const prize = newStackGroup(TRAY[0], TRAY[1]);
          prize.position.y = 0.03;
          buildChips(kind === 'bj' ? Math.round((bet * 1.5) / 100) * 100 || bet : bet, prize);
          return [prize, x + side * BESIDE];
        });
        await Promise.all(prizes.map(([prize, x], k) => (k ? wait(k * 150) : Promise.resolve()).then(() => slide(prize, [x, BET[1] + 0.004], 520, 0.035))));
        sfx('chip');
        await wait(520);
        await Promise.all([...stakes, ...prizes].map(([stack, x]) => slide(stack, home(x), 620, 0.01)));
        for (const [prize] of prizes) {
          emptyGroup(prize);
          scene.remove(prize);
        }
      } else if (kind === 'lose') {
        await Promise.all(stakes.map(([stack], k) => slide(stack, [TRAY[0] - k * 0.06, TRAY[1] - 0.02, 0.03], 640, 0.03, 0.85)));
      } else {
        await wait(260);
        await Promise.all(stakes.map(([stack, x]) => slide(stack, home(x), 560, 0.01)));
      }
      if (doubled) {
        emptyGroup(doubled);
        scene.remove(doubled);
        doubled = null;
      }
      emptyGroup(g);
      g.position.copy(T(...BET, 0));
      g.scale.setScalar(1);
      bet = 0;
    },
    /**
     * The last hand's cards go to the discard holder: each turns face down on the way and lands on a small pile, which rests there through
     * the next hand. The pile holds one hand's cards only, and the one before it is taken away as these leave the cloth: every hand is dealt
     * from a fresh shoe (the game says so under the table), so a pile that grew hand after hand would say that earlier cards are out of play.
     */
    clearHands() {
      crosswise = false;
      const going = [...hands.dealer.splice(0), ...hands.player.splice(0)];
      pin('dealer');
      pin('player');
      if (!going.length) return;
      for (const c of pile.splice(0)) {
        for (const m of [c.mesh.material[0], c.mesh.material[1]]) m.transparent = true;
        const shade0 = c.shade.material.opacity;
        run(170, (p) => {
          c.mesh.material[0].opacity = c.mesh.material[1].opacity = 1 - p;
          c.shade.material.opacity = shade0 * (1 - p);
          if (p >= 1) dropCard(c);
        });
      }
      going.forEach((c, i) => {
        c.fly = true;
        const x0 = c.x;
        const y0 = c.y;
        const z0 = c.tz;
        const yaw0 = c.mesh.rotation.y;
        const flip0 = c.mesh.rotation.z;
        c.tx = PILE[0] + (Math.random() - 0.5) * 0.003;
        c.ty = PILE[1] + (Math.random() - 0.5) * 0.003;
        c.tz = PILE_Z + CT / 2 + i * PILE_PITCH; // also where its shade lies: on the card below
        c.yaw = PILE_YAW + (Math.random() - 0.5) * 0.06;
        pile.push(c);
        const t0 = i * 34;
        const dur = 430;
        run(t0 + dur, (q) => {
          const p = Math.max(0, (q * (t0 + dur) - t0) / dur);
          const e = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
          const turn = Math.min(1, Math.max(0, (p - 0.12) / 0.6));
          const over = turn * turn * (3 - 2 * turn);
          const flip = flip0 + (Math.PI - flip0) * over;
          place(c, x0 + (c.tx - x0) * e, y0 + (c.ty - y0) * e, z0 + (c.tz - z0) * e + Math.sin(Math.PI * p) * 0.022 + Math.sin(flip) * 0.03, yaw0 + (c.yaw - yaw0) * e, flip);
        });
      });
      container.dataset.discards = String(pile.length);
    },
    /** A win's sparkles; a natural (`natural` true) also gets the glint. */
    celebrate(natural = false) {
      hands.player.forEach((c) => burst(c.tx, c.ty, 0.02, 8));
      burst(BET[0], BET[1], 0.03, 14);
      if (natural) glint();
    },
  };
  pin('dealer');
  pin('player');

  // ---- sizing and the render loop ----
  let swapping = false;
  const stopFit = fitToContainer(container, renderer, (stageW) => {
    const next = viewOf();
    let src = PLATE(next, variant, stageW > 1 ? stageW : 0); // the stage's own width once it is laid out (1 while it is hidden)
    if (next === viewName && !plateSrc.includes(`-${SMALL_PLATE}.`)) src = plateSrc; // the full picture is already here: a narrower window keeps it
    if (src === plateSrc || swapping) return;
    swapping = true; // the stage changed shape (a phone turned, a window narrowed): the other seat's picture and camera; or the window moved to a sharper screen: the larger copy
    loadPicture(src)
      .then((img) => {
        plate.src = img.src;
        plateSrc = src;
        if (next === viewName) return;
        viewName = next;
        seat();
        pin('dealer');
        pin('player');
      })
      .catch(() => {})
      .finally(() => { swapping = false; });
  }, { smallStagePx: 1800000 }); // the phone stage at 3x is 1,385,000 device pixels (a 430 px phone: 1,710,000); only cards and chips are drawn on it
  let raf = 0;
  const loop = (now) => {
    raf = requestAnimationFrame(loop);
    for (let i = anims.length - 1; i >= 0; i--) {
      const a = anims[i];
      const p = (now - a.t0) / a.dur;
      if (p < 0) continue;
      if (p >= 1) {
        a.fn(1);
        anims.splice(i, 1);
        a.resolve();
      } else a.fn(p);
    }
    for (const side of ['dealer', 'player']) {
      for (const c of hands[side]) {
        if (c.fly) continue;
        c.x += (c.tx - c.x) * 0.18;
        c.y += (c.ty - c.y) * 0.18;
        place(c, c.x, c.y, c.tz, c.yaw, c.faceDown ? Math.PI : 0);
      }
    }
    if (onScreen.on) renderer.render(scene, camera);
  };
  raf = requestAnimationFrame(loop);

  api.dispose = () => {
    cancelAnimationFrame(raf);
    onScreen.stop();
    stopFit();
    scene.traverse((o) => {
      o.geometry?.dispose?.();
      for (const m of Array.isArray(o.material) ? o.material : o.material ? [o.material] : []) {
        m.map?.dispose?.();
        m.dispose();
      }
    });
    for (const t of faceCache.values()) t.dispose();
    backTex.dispose();
    scene.environment?.dispose?.();
    renderer.dispose();
    renderer.domElement.remove();
    plate.remove();
  };
  return api;
}
