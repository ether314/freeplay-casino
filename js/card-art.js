// The cards' pictures, drawn on a canvas (art lane, 2026-12-14). Blackjack's rendered table puts them on three.js cards (js/bj3d.js), and every
// other card game's cards take the same faces and back as images (js/card-skin.js), so a king is the same king on every table. Nothing here
// loads three.js or touches the page: it draws on canvases it makes, and tools/assets/blackjack-faces.cjs looks at all 52.
//
// A face is 512 by 716 px: jumbo corner indices (a casino card's, so a phone can read them), the pips, and for the court cards a figure in a
// framed panel. The suits are paths, not glyphs (a font's suit glyphs differ from phone to phone).
const RED = '#c8102e';
const BLACK = '#17141c';
const SUIT_COLOR = { '♠': BLACK, '♣': BLACK, '♥': RED, '♦': RED };
const PIPS = {
  1: [[0.5, 0.5]], // Card Pair's deck counts from 1: one large pip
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
export const TEX_W = 512;
export const TEX_H = 716;

function paper(g) {
  g.fillStyle = '#fbfaf4';
  g.fillRect(0, 0, TEX_W, TEX_H);
  const edge = g.createRadialGradient(TEX_W / 2, TEX_H / 2, TEX_H * 0.3, TEX_W / 2, TEX_H / 2, TEX_H * 0.72);
  edge.addColorStop(0, 'rgba(120,110,90,0)');
  edge.addColorStop(1, 'rgba(120,110,90,0.09)');
  g.fillStyle = edge;
  g.fillRect(0, 0, TEX_W, TEX_H);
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
      suitPath(g, suit, 0, 0, n === 1 ? 190 : 88);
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
export function rrect(g, x, y, w, h, r) {
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
}

// The back is a Blender render (tools/assets/card-back.py, assets/cards/back.webp): linen stock, a gold-foil lattice and a medallion. Await
// loadCardBack() before the first cardBackCanvas(); the drawing below stands in if the picture cannot be loaded.
let backArt = null;
let backLoad = null;
export function loadCardBack() {
  backLoad ||= new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      backArt = img;
      resolve(true);
    };
    img.onerror = () => resolve(false);
    img.src = 'assets/cards/back.webp';
  });
  return backLoad;
}

/** The back: crimson lattice in a white border, a gold frame and a medallion. It reads the same either way up, and matches the card in the shoe's mouth. */
export function cardBackCanvas() {
  const c = document.createElement('canvas');
  c.width = TEX_W;
  c.height = TEX_H;
  const g = c.getContext('2d');
  const W = TEX_W;
  const H = TEX_H;
  if (backArt) {
    g.drawImage(backArt, 0, 0, W, H);
    return c;
  }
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
  return c;
}
