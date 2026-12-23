// Lobby tile pictures for the eight games added on 2026-12-09 (games lane): Gear Train, Cheapest Route, Symmetry Grid, Mirror Maze, Tide Pools, Room Booking, Map Colors and Hailstone.
// Each is a small inline SVG drawn from the game's own idea (meshed gears, a grid of tolls with the cheapest route lit, a symmetric pattern, a beam bouncing off mirrors, columns
// with water between them, booking bars in rooms, a colored map). They are decoration (aria-hidden) and the art lane can replace any of them. Styles: css/newgameart.css.
import { h } from './../ui.js';

const NS = 'http://www.w3.org/2000/svg';
const el = (tag, attrs = {}, ...kids) => {
  const e = document.createElementNS(NS, tag);
  for (const k in attrs) e.setAttribute(k, attrs[k]);
  e.append(...kids);
  return e;
};
const frame = (name, ...kids) => h('div', { class: 'art art-ga art-ga-' + name, 'aria-hidden': 'true' }, h('div', { class: 'art-rays' }), el('svg', { class: 'ga-svg', viewBox: '0 0 200 150' }, ...kids));
const GOLD = '#e3b45e', TEAL = '#7fd0c4', PINK = '#d99ad8', PEACH = '#ff9f7a', SKY = '#9ec5ff', INK = '#1b1230';

/** A gear: a thick dashed ring for teeth, a body, a hub and a mark at the top. */
const gear = (cx, cy, r, fill) => el('g', { transform: `translate(${cx} ${cy})` },
  el('circle', { r, fill, stroke: fill, 'stroke-width': 9, 'stroke-dasharray': `${(Math.PI * 2 * r) / (r * 0.55)} ${(Math.PI * 2 * r) / (r * 0.55)}` }),
  el('circle', { r: r * 0.62, fill: 'rgba(27,18,48,0.5)' }),
  el('circle', { r: r * 0.16, fill: INK }),
  el('circle', { cy: -r * 0.8, r: 3.2, fill: '#fff', stroke: INK, 'stroke-width': 1.2 }));

export const artGearTrain = () => frame('gear', gear(52, 76, 28, GOLD), gear(110, 76, 24, TEAL), gear(158, 76, 18, PINK));

export const artCheapestRoute = () => {
  const tolls = [3, 2, 1, 3, 1, 1, 2, 3, 2];
  const path = new Set([0, 1, 4, 5, 8]);
  const tone = ['#d9f5e4', '#fff0c4', '#ffd7c4'];
  const cells = [];
  tolls.forEach((t, i) => {
    const x = 30 + (i % 3) * 46, y = 30 + Math.floor(i / 3) * 40; // 16 units lower: the BOOSTED and NEW badges cover the old top row
    cells.push(el('rect', { x, y, width: 40, height: 34, rx: 7, fill: tone[t - 1], stroke: path.has(i) ? GOLD : 'none', 'stroke-width': 4 }));
    const text = el('text', { x: x + 20, y: y + 24, 'text-anchor': 'middle', fill: INK, 'font-size': 20, 'font-weight': 800 });
    text.textContent = String(t);
    cells.push(text);
  });
  return frame('route', ...cells);
};

export const artSymmetryGrid = () => {
  const dark = new Set([1, 3, 4, 5, 7]); // a plus shape: symmetric every way
  const cells = [];
  for (let i = 0; i < 9; i++) cells.push(el('rect', { x: 52 + (i % 3) * 32, y: 12 + Math.floor(i / 3) * 32, width: 28, height: 28, rx: 6, fill: dark.has(i) ? '#4a3b8c' : '#f2c75c', stroke: 'rgba(255,255,255,0.5)', 'stroke-width': 2 }));
  return frame('symmetry', ...cells, el('line', { x1: 100, y1: 6, x2: 100, y2: 118, stroke: '#fff', 'stroke-width': 2, 'stroke-dasharray': '4 4', opacity: 0.55 }));
};

export const artMirrorMaze = () => {
  const out = [];
  for (let i = 0; i < 9; i++) out.push(el('rect', { x: 46 + (i % 3) * 36, y: 14 + Math.floor(i / 3) * 36, width: 32, height: 32, rx: 6, fill: 'rgba(255,255,255,0.08)', stroke: 'rgba(255,255,255,0.35)', 'stroke-width': 1.5 }));
  const m = (r, c, slash) => { const x = 46 + c * 36, y = 14 + r * 36; out.push(el('line', { x1: x + (slash ? 6 : 6), y1: y + (slash ? 26 : 6), x2: x + 26, y2: y + (slash ? 6 : 26), stroke: '#cfe6ff', 'stroke-width': 5, 'stroke-linecap': 'round' })); };
  m(1, 0, true); m(0, 0, true); m(0, 2, false); m(2, 2, true);
  // the beam: in at the left of the middle row, up at the first mirror, along the top, down at the right, back left along the bottom
  out.push(el('polyline', { points: '28,66 62,66 62,30 134,30 134,102 28,102', fill: 'none', stroke: '#ffe28a', 'stroke-width': 4, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }));
  return frame('maze', ...out);
};

export const artTidePools = () => {
  const heights = [3, 1, 2, 0, 2, 3];
  const water = [0, 2, 1, 3, 1, 0];
  const out = [];
  heights.forEach((hh, c) => {
    for (let r = 0; r < 3; r++) {
      // the grid starts below the BOOSTED pill in the corner (the boost tile shares this picture)
      const x = 14 + c * 29, y = 30 + (2 - r) * 29;
      if (r < hh) out.push(el('rect', { x, y, width: 26, height: 26, rx: 5, fill: GOLD, stroke: 'rgba(255,255,255,0.55)', 'stroke-width': 1.5 }));
      else if (r < hh + water[c]) out.push(el('rect', { x, y, width: 26, height: 26, rx: 5, fill: '#4aa8ff', 'fill-opacity': 0.85, stroke: '#bfe0ff', 'stroke-width': 1.2 }));
    }
  });
  out.push(el('line', { x1: 8, y1: 118, x2: 192, y2: 118, stroke: GOLD, 'stroke-width': 3, 'stroke-linecap': 'round' }));
  return frame('tide', ...out);
};

export const artRoomBooking = () => {
  // five bookings in three rooms across an 8-hour day
  const bars = [[1, 3, 0, GOLD], [3, 6, 0, TEAL], [3, 5, 1, PEACH], [4, 6, 2, PINK], [0, 2, 1, SKY]];
  const out = [];
  for (let t = 0; t <= 8; t++) out.push(el('line', { x1: 20 + t * 20, y1: 14, x2: 20 + t * 20, y2: 112, stroke: 'rgba(255,255,255,0.2)', 'stroke-width': 1.5 }));
  bars.forEach(([a, b, row, fill]) => out.push(el('rect', { x: 22 + a * 20, y: 22 + row * 30, width: (b - a) * 20 - 4, height: 24, rx: 6, fill, stroke: 'rgba(255,255,255,0.6)', 'stroke-width': 2 })));
  return frame('rooms', ...out);
};

export const artMapColors = () => {
  const pts = Array.from({ length: 6 }, (_, i) => { const a = (-90 + i * 60) * (Math.PI / 180); return [100 + 48 * Math.cos(a), 66 + 48 * Math.sin(a)]; });
  const edges = [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 0], [0, 3], [1, 4]];
  const colors = [GOLD, TEAL, GOLD, PINK, GOLD, TEAL];
  const out = edges.map(([a, b]) => el('line', { x1: pts[a][0], y1: pts[a][1], x2: pts[b][0], y2: pts[b][1], stroke: '#e8dcc0', 'stroke-width': 3.5, 'stroke-linecap': 'round' }));
  pts.forEach(([x, y], i) => out.push(el('circle', { cx: x, cy: y, r: 14, fill: colors[i], stroke: 'rgba(255,255,255,0.75)', 'stroke-width': 3 })));
  return frame('map', ...out);
};

export const artHailstone = () => {
  // the 3n+1 path of 27, drawn on a log scale: it climbs, falls, climbs again and ends on the axis
  const path = [27, 82, 41, 124, 62, 31, 94, 47, 142, 71, 214, 107, 322, 161, 484, 242, 121, 364, 182, 91, 274, 137, 412, 206, 103, 310, 155, 466, 233, 700, 350, 175, 526, 263, 790, 395, 1186, 593, 1780, 890, 445, 1336, 668, 334, 167, 502, 251, 754, 377, 1132, 566, 283, 850, 425, 1276, 638, 319, 958, 479, 1438, 719, 2158, 1079, 3238, 1619, 4858, 2429, 7288, 3644, 1822, 911, 2734, 1367, 4102, 2051, 6154, 3077, 9232, 4616, 2308, 1154, 577, 1732, 866, 433, 1300, 650, 325, 976, 488, 244, 122, 61, 184, 92, 46, 23, 70, 35, 106, 53, 160, 80, 40, 20, 10, 5, 16, 8, 4, 2, 1];
  const top = Math.log(9232);
  const pts = path.map((v, i) => `${(18 + (i / (path.length - 1)) * 164).toFixed(1)},${(118 - (Math.log(v) / top) * 100).toFixed(1)}`).join(' ');
  return frame('hail', el('line', { x1: 14, y1: 120, x2: 186, y2: 120, stroke: 'rgba(255,255,255,0.4)', 'stroke-width': 2, 'stroke-linecap': 'round' }), el('polyline', { points: pts, fill: 'none', stroke: '#ffe28a', 'stroke-width': 3, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }), el('circle', { cx: 182, cy: 118, r: 5, fill: '#fff', stroke: GOLD, 'stroke-width': 2.5 }));
};

export const artTreeHeight = () => {
  // a search tree grown from the keys 4, 2, 6, 1, 3, 5, 7: perfectly balanced, three nodes tall; the longest path is lit
  const at = (k, d) => [24 + (k - 1) * 25, 26 + d * 38];
  const nodes = [[4, 0], [2, 1], [6, 1], [1, 2], [3, 2], [5, 2], [7, 2]];
  const edges = [[4, 2, 0], [4, 6, 0], [2, 1, 1], [2, 3, 1], [6, 5, 1], [6, 7, 1]];
  const depth = Object.fromEntries(nodes);
  const lit = new Set([4, 6, 7]);
  const out = [];
  for (const [a, b] of edges) { const [x1, y1] = at(a, depth[a]), [x2, y2] = at(b, depth[b]); out.push(el('line', { x1, y1, x2, y2, stroke: lit.has(a) && lit.has(b) ? GOLD : 'rgba(255,255,255,0.55)', 'stroke-width': lit.has(a) && lit.has(b) ? 5 : 3, 'stroke-linecap': 'round' })); }
  for (const [k, d] of nodes) {
    const [x, y] = at(k, d);
    out.push(el('circle', { cx: x, cy: y, r: 11, fill: lit.has(k) ? GOLD : '#fffdf6', stroke: INK, 'stroke-width': 2 }));
    const t = el('text', { x, y: y + 5, 'text-anchor': 'middle', fill: INK, 'font-size': 14, 'font-weight': 800 });
    t.textContent = String(k);
    out.push(t);
  }
  return frame('tree', ...out);
};

export const artStackSort = () => {
  // six tiles: four still in the stack (the biggest at the bottom) and two already sorted, carried out to the right by the arrow
  const plates = [[3, 40], [4, 52], [5, 64], [6, 76]];
  const out = [];
  plates.forEach(([n, w], i) => {
    const y = 36 + i * 26, x = 74 - w / 2;
    out.push(el('rect', { x, y, width: w, height: 22, rx: 6, fill: [GOLD, TEAL, PINK, PEACH][i], stroke: INK, 'stroke-width': 2 }));
    const t = el('text', { x: 74, y: y + 16, 'text-anchor': 'middle', fill: INK, 'font-size': 14, 'font-weight': 800 });
    t.textContent = String(n);
    out.push(t);
  });
  out.push(el('path', { d: 'M110 62 L160 62 M150 52 L162 62 L150 72', fill: 'none', stroke: '#fff', 'stroke-width': 5, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }));
  ['1', '2'].forEach((n, i) => {
    out.push(el('rect', { x: 120 + i * 24, y: 92, width: 20, height: 24, rx: 5, fill: '#c8f2d8', stroke: INK, 'stroke-width': 2 }));
    const t = el('text', { x: 130 + i * 24, y: 109, 'text-anchor': 'middle', fill: INK, 'font-size': 13, 'font-weight': 800 });
    t.textContent = n;
    out.push(t);
  });
  return frame('stack', ...out);
};

export const artHeapSwaps = () => {
  // a min-heap of seven keys with the last swap lit: the small keys sit near the top, a gold arrow shows a key rising past its parent
  const pos = [[100, 22], [58, 62], [142, 62], [36, 104], [80, 104], [120, 104], [164, 104]];
  const vals = [1, 3, 2, 5, 4, 6, 7];
  const out = [];
  [[0, 1], [0, 2], [1, 3], [1, 4], [2, 5], [2, 6]].forEach(([a, b]) => out.push(el('line', { x1: pos[a][0], y1: pos[a][1], x2: pos[b][0], y2: pos[b][1], stroke: a === 1 && b === 3 ? GOLD : 'rgba(255,255,255,0.55)', 'stroke-width': a === 1 && b === 3 ? 5 : 3, 'stroke-linecap': 'round' })));
  vals.forEach((v, i) => {
    out.push(el('circle', { cx: pos[i][0], cy: pos[i][1], r: 12, fill: i === 1 || i === 3 ? GOLD : '#fffdf6', stroke: INK, 'stroke-width': 2 }));
    const t = el('text', { x: pos[i][0], y: pos[i][1] + 5, 'text-anchor': 'middle', fill: INK, 'font-size': 14, 'font-weight': 800 });
    t.textContent = String(v);
    out.push(t);
  });
  out.push(el('path', { d: 'M190 100 L190 66 M180 76 L190 64 L200 76', fill: 'none', stroke: '#fff', 'stroke-width': 5, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }));
  return frame('heap', ...out);
};

export const artLinkUp = () => {
  // eight points on a ring, seven links: a group of four lit gold with a chord across it, a pair and a lone point apart
  const P = (p) => [100 + 46 * Math.sin((p * Math.PI) / 4), 66 - 46 * Math.cos((p * Math.PI) / 4)];
  const links = [[0, 2], [2, 5], [5, 7], [0, 7], [1, 4], [0, 5], [3, 6]].filter(([a, b]) => a !== b);
  const gold = new Set([0, 2, 5, 7]);
  const out = links.map(([a, b]) => el('line', { x1: P(a)[0], y1: P(a)[1], x2: P(b)[0], y2: P(b)[1], stroke: gold.has(a) && gold.has(b) ? GOLD : 'rgba(255,255,255,0.55)', 'stroke-width': gold.has(a) && gold.has(b) ? 5 : 3, 'stroke-linecap': 'round' }));
  for (let p = 0; p < 8; p++) {
    const [x, y] = P(p);
    out.push(el('circle', { cx: x, cy: y, r: 10, fill: gold.has(p) ? GOLD : [TEAL, PINK, SKY, PEACH][p % 4], stroke: INK, 'stroke-width': 2 }));
    const t = el('text', { x, y: y + 5, 'text-anchor': 'middle', fill: INK, 'font-size': 12, 'font-weight': 800 });
    t.textContent = String(p + 1);
    out.push(t);
  }
  return frame('link', ...out);
};

export const artTowerMoves = () => {
  // three pegs with the finished tower of four disks on the right: four disks in all, as the copy says
  const out = [el('rect', { x: 14, y: 124, width: 172, height: 6, rx: 3, fill: '#8a6a3a' })];
  [[44, []], [100, []], [156, [3, 2, 1, 0]]].forEach(([x, disks]) => {
    out.push(el('rect', { x: x - 2, y: 34, width: 4, height: 90, rx: 2, fill: x === 156 ? GOLD : '#8a6a3a' }));
    disks.forEach((d, lvl) => out.push(el('rect', { x: x - (14 + d * 6), y: 124 - (lvl + 1) * 18, width: 28 + d * 12, height: 16, rx: 6, fill: [GOLD, TEAL, SKY, PINK][d], stroke: INK, 'stroke-width': 2 })));
  });
  return frame('tower', ...out);
};

export const artPancakeSort = () => {
  // a stack of six pancakes (the copy says six), out of order, with the spatula under the top two
  const sizes = [2, 4, 3, 6, 5, 1];
  const out = [];
  sizes.forEach((s, i) => {
    const w = 36 + s * 16, y = 22 + i * 20;
    out.push(el('rect', { x: 100 - w / 2, y, width: w, height: 17, rx: 8, fill: ['#ffd777', '#e8a86a', '#d98a4e', '#a05228', '#8a4624', '#733a1e'][s - 1], stroke: INK, 'stroke-width': 2 }));
    // the three darkest pancakes carry a cream number, and are dark enough for it (5.2, 6.5 and 8.2 to 1): ink on the old browns read 3.1, 2.5 and 2.0
    const t = el('text', { x: 100, y: y + 13, 'text-anchor': 'middle', fill: s >= 4 ? '#fff6dc' : INK, 'font-size': 12, 'font-weight': 800 });
    t.textContent = String(s);
    out.push(t);
  });
  out.push(el('rect', { x: 28, y: 61, width: 144, height: 4, rx: 2, fill: '#fff' }));
  out.push(el('rect', { x: 164, y: 59, width: 26, height: 8, rx: 4, fill: GOLD }));
  return frame('pancake', ...out);
};

export const artNimHeaps = () => {
  // three rows of sticks (5, 3 and 6) with the top two sticks of the last row lit: the winning move
  const rows = [[5, GOLD, 0], [3, TEAL, 0], [6, SKY, 2]];
  const out = [];
  rows.forEach(([n, color, lit], r) => {
    for (let i = 0; i < n; i++) out.push(el('rect', { x: 22 + i * 26, y: 30 + r * 34, width: 18, height: 28, rx: 6, fill: i >= n - lit ? '#fff' : color, stroke: i >= n - lit ? GOLD : INK, 'stroke-width': i >= n - lit ? 4 : 2 }));
  });
  return frame('nim', ...out);
};

export const artSlidePuzzle = () => {
  // a two by three board: five numbered tiles and a blank, with the tile next to the blank lit
  const cells = [2, 3, 1, 4, 0, 5];
  const out = [];
  cells.forEach((v, i) => {
    const x = 28 + (i % 3) * 52, y = 32 + Math.floor(i / 3) * 52;
    if (!v) { out.push(el('rect', { x, y, width: 46, height: 46, rx: 9, fill: 'rgba(255,255,255,0.08)', stroke: 'rgba(255,255,255,0.4)', 'stroke-width': 2, 'stroke-dasharray': '5 4' })); return; }
    out.push(el('rect', { x, y, width: 46, height: 46, rx: 9, fill: [GOLD, TEAL, PINK, SKY, PEACH][v - 1], stroke: v === 4 ? '#fff' : INK, 'stroke-width': v === 4 ? 4 : 2 }));
    const t = el('text', { x: x + 23, y: y + 32, 'text-anchor': 'middle', fill: INK, 'font-size': 24, 'font-weight': 800 });
    t.textContent = String(v);
    out.push(t);
  });
  return frame('slide', ...out);
};

export const artLatinCheck = () => {
  // a three by three grid of three symbols; the first row and the last column are complete and outlined in gold
  const grid = [0, 1, 2, 1, 1, 0, 2, 0, 1];
  const out = [];
  grid.forEach((v, i) => {
    const x = 30 + (i % 3) * 46, y = 32 + Math.floor(i / 3) * 40; // rows start lower and sit closer: the BOOSTED badge covered the top row
    out.push(el('rect', { x, y, width: 40, height: 36, rx: 8, fill: [PINK, SKY, TEAL][v], stroke: INK, 'stroke-width': 2 }));
    const t = el('text', { x: x + 20, y: y + 25, 'text-anchor': 'middle', fill: INK, 'font-size': 22, 'font-weight': 800 });
    t.textContent = String(v + 1);
    out.push(t);
  });
  out.push(el('rect', { x: 26, y: 28, width: 140, height: 44, rx: 12, fill: 'none', stroke: GOLD, 'stroke-width': 4 }));
  out.push(el('rect', { x: 118, y: 28, width: 48, height: 120, rx: 12, fill: 'none', stroke: GOLD, 'stroke-width': 4 }));
  return frame('latin', ...out);
};

export const artBalanceBeam = () => {
  // a seesaw: the beam tilts with its left end low, four chips on the low side and two on the high side
  const chip = (x, y, fill) => el('circle', { cx: x, cy: y, r: 8, fill, stroke: INK, 'stroke-width': 2 });
  return frame('balance',
    el('polygon', { points: '100,66 88,118 112,118', fill: '#d9c7ff' }),
    el('line', { x1: 40, y1: 80, x2: 160, y2: 50, stroke: GOLD, 'stroke-width': 8, 'stroke-linecap': 'round' }),
    el('rect', { x: 60, y: 116, width: 80, height: 6, rx: 3, fill: '#d9c7ff' }),
    chip(44, 66, PINK), chip(56, 66, TEAL), chip(44, 54, SKY), chip(56, 54, PINK),
    chip(146, 40, TEAL), chip(158, 40, SKY));
};

export const artBracket = () => {
  // eight seeds drawn at the bottom and knocked out pair by pair up to a champion at the top of a knockout tree
  const seeds = [GOLD, TEAL, SKY, PINK, PEACH, TEAL, SKY, GOLD];
  const lines = [];
  const all = [];
  let nodes = seeds.map((fill, i) => ({ x: 26 + i * 22, y: 124, fill }));
  all.push(...nodes);
  while (nodes.length > 1) {
    const next = [];
    for (let k = 0; k < nodes.length; k += 2) {
      const a = nodes[k], b = nodes[k + 1];
      const ny = a.y - 26;
      lines.push(el('polyline', { points: `${a.x},${a.y - 7} ${a.x},${ny} ${b.x},${ny} ${b.x},${b.y - 7}`, fill: 'none', stroke: '#d9c7ff', 'stroke-width': 2, 'stroke-linejoin': 'round' }));
      const parent = { x: (a.x + b.x) / 2, y: ny, fill: '#d9c7ff' };
      next.push(parent);
      all.push(parent);
    }
    nodes = next;
  }
  all[all.length - 1].fill = GOLD;
  const dots = all.map((n) => el('circle', { cx: n.x, cy: n.y, r: n.y === 20 ? 10 : 6, fill: n.fill, stroke: INK, 'stroke-width': 2 }));
  return frame('bracket', ...lines, ...dots);
};

export const artCycleCount = () => {
  // five tiles on a ring, joined by a dashed loop: the tiles are followed round the cycles
  const cx = 100, cy = 76, R = 44;
  const out = [el('circle', { cx, cy, r: R, fill: 'none', stroke: '#d9c7ff', 'stroke-width': 3, 'stroke-dasharray': '2 7', 'stroke-linecap': 'round' })];
  const cols = [GOLD, TEAL, SKY, PINK, PEACH];
  for (let i = 0; i < 5; i++) {
    const a = -Math.PI / 2 + (i * 2 * Math.PI) / 5;
    const x = cx + R * Math.cos(a), y = cy + R * Math.sin(a);
    out.push(el('rect', { x: x - 12, y: y - 12, width: 24, height: 24, rx: 6, fill: cols[i], stroke: INK, 'stroke-width': 2 }));
    const t = el('text', { x, y: y + 6, 'text-anchor': 'middle', fill: INK, 'font-size': 16, 'font-weight': 800 });
    t.textContent = String(i + 1);
    out.push(t);
  }
  return frame('cycle', ...out);
};

export const artTangle = () => {
  // five tiles at the top, the same five shuffled at the bottom, joined by strings that cross each other
  const xs = [34, 67, 100, 133, 166];
  const perm = [3, 0, 4, 1, 2];
  const cols = [GOLD, TEAL, SKY, PINK, PEACH];
  const out = [];
  perm.forEach((to, i) => out.push(el('line', { x1: xs[i], y1: 44, x2: xs[to], y2: 120, stroke: '#d9c7ff', 'stroke-width': 3, 'stroke-linecap': 'round' })));
  xs.forEach((x, i) => {
    out.push(el('circle', { cx: x, cy: 44, r: 9, fill: cols[i], stroke: INK, 'stroke-width': 2 }));
    out.push(el('circle', { cx: x, cy: 120, r: 9, fill: cols[perm.indexOf(i)], stroke: INK, 'stroke-width': 2 }));
  });
  return frame('tangle', ...out);
};

export const artZigzag = () => {
  // six bars joined into one path that zigs and zags: each turn is a dot, so the picture shows the count of turns
  const pts = [0, 1, 2, 3, 4, 5].map((i) => [30 + i * 26, i % 2 ? 110 : 40]);
  const out = [el('polyline', { points: pts.map((p) => p.join(',')).join(' '), fill: 'none', stroke: GOLD, 'stroke-width': 6, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' })];
  pts.forEach(([x, y], i) => out.push(el('circle', { cx: x, cy: y, r: 6, fill: [PINK, TEAL, SKY][i % 3], stroke: INK, 'stroke-width': 2 })));
  return frame('zigzag', ...out);
};

export const artGapFill = () => {
  // a number line of nine slots: three numbers are placed, the empty slots between them are the gaps
  const placed = { 1: GOLD, 4: TEAL, 8: PINK };
  const out = [];
  for (let i = 0; i < 9; i++) {
    const x = 22 + i * 19.5, y = 60;
    if (placed[i] !== undefined) {
      out.push(el('rect', { x, y, width: 16, height: 26, rx: 4, fill: placed[i], stroke: INK, 'stroke-width': 2 }));
      const t = el('text', { x: x + 8, y: y + 19, 'text-anchor': 'middle', fill: INK, 'font-size': 15, 'font-weight': 800 });
      t.textContent = String(i + 1);
      out.push(t);
    } else {
      out.push(el('rect', { x, y, width: 16, height: 26, rx: 4, fill: 'none', stroke: '#d9c7ff', 'stroke-width': 2, 'stroke-dasharray': '3 3' }));
    }
  }
  out.push(el('line', { x1: 22, y1: 98, x2: 178, y2: 98, stroke: GOLD, 'stroke-width': 3, 'stroke-linecap': 'round' }));
  return frame('gapfill', ...out);
};

export const artColorRuns = () => {
  // seven gems in a row, grouped into runs of one colour: a bar under each run, so the picture shows the runs
  const cols = [PINK, PINK, TEAL, GOLD, GOLD, GOLD, SKY];
  const out = [];
  cols.forEach((c, i) => out.push(el('circle', { cx: 32 + i * 27, cy: 66, r: 11, fill: c, stroke: INK, 'stroke-width': 2 })));
  [[0, 1], [2, 2], [3, 5], [6, 6]].forEach(([a, b]) => {
    out.push(el('line', { x1: 32 + a * 27 - 9, y1: 96, x2: 32 + b * 27 + 9, y2: 96, stroke: GOLD, 'stroke-width': 4, 'stroke-linecap': 'round' }));
  });
  return frame('colorruns', ...out);
};

export const artClusterPop = () => {
  // a 3 by 3 grid of gems: the touching group of gold gems is ringed, the others are mixed colours
  const grid = [[GOLD, GOLD, TEAL], [SKY, GOLD, PINK], [TEAL, SKY, PINK]];
  const cluster = new Set(['0,0', '0,1', '1,1']);
  const out = [];
  grid.forEach((row, r) => row.forEach((c, k) => {
    const x = 70 + k * 30, y = 30 + r * 30;
    if (cluster.has(`${r},${k}`)) out.push(el('circle', { cx: x, cy: y, r: 16, fill: GOLD, opacity: 0.35 }));
  }));
  grid.forEach((row, r) => row.forEach((c, k) => {
    out.push(el('circle', { cx: 70 + k * 30, cy: 30 + r * 30, r: 11, fill: c, stroke: INK, 'stroke-width': 2 }));
  }));
  return frame('clusterpop', ...out);
};

export const artDiceRace = () => {
  // two dice on a race track: each die stands on its own lane, and a chequered line marks the finish
  const pipsFor = { 5: [[-5, -5], [5, -5], [0, 0], [-5, 5], [5, 5]], 3: [[-5, -5], [0, 0], [5, 5]] };
  const die = (cx, cy, face, fill) => {
    const out = [el('rect', { x: cx - 16, y: cy - 16, width: 32, height: 32, rx: 6, fill, stroke: INK, 'stroke-width': 2 })];
    pipsFor[face].forEach(([dx, dy]) => out.push(el('circle', { cx: cx + dx * 1.6, cy: cy + dy * 1.6, r: 2.6, fill: INK })));
    return out;
  };
  const out = [];
  out.push(el('line', { x1: 24, y1: 84, x2: 170, y2: 84, stroke: GOLD, 'stroke-width': 4, 'stroke-linecap': 'round' }));
  out.push(el('line', { x1: 24, y1: 116, x2: 170, y2: 116, stroke: GOLD, 'stroke-width': 4, 'stroke-linecap': 'round' }));
  for (let i = 0; i < 4; i++) out.push(el('rect', { x: 170, y: 84 + i * 8, width: 8, height: 8, fill: i % 2 ? '#ffffff' : INK }));
  out.push(...die(74, 60, 5, TEAL));
  out.push(...die(128, 60, 3, PINK));
  return frame('diceRace', ...out);
};

export const artSicBo = () => {
  // three dice tumbling in a dark bowl: the bowl is drawn first, the dice sit over its rim
  const PIPS = { 3: [[-5, -5], [0, 0], [5, 5]], 4: [[-5, -5], [5, -5], [-5, 5], [5, 5]], 5: [[-5, -5], [5, -5], [0, 0], [-5, 5], [5, 5]] };
  const die = (cx, cy, face, fill, rot) => {
    const g = [el('rect', { x: cx - 15, y: cy - 15, width: 30, height: 30, rx: 6, fill, stroke: INK, 'stroke-width': 2, transform: `rotate(${rot} ${cx} ${cy})` })];
    PIPS[face].forEach(([dx, dy]) => g.push(el('circle', { cx: cx + dx * 1.5, cy: cy + dy * 1.5, r: 2.5, fill: INK, transform: `rotate(${rot} ${cx} ${cy})` })));
    return g;
  };
  const out = [el('path', { d: 'M40 58 Q100 150 160 58 Z', fill: '#2a1648', stroke: INK, 'stroke-width': 3, 'stroke-linejoin': 'round' })];
  out.push(...die(70, 50, 5, TEAL, -14), ...die(100, 40, 3, GOLD, 6), ...die(130, 52, 4, PINK, -6));
  out.push(el('path', { d: 'M40 58 Q100 150 160 58', fill: 'none', stroke: GOLD, 'stroke-width': 2.5 }));
  return frame('sicbo', ...out);
};

export const artDominoChain = () => {
  // three dominoes in a chain on an oval gold ring: each domino is two halves with spots
  const SPOTS = { 0: [], 1: [[0, 0]], 2: [[-4, -4], [4, 4]], 3: [[-4, -4], [0, 0], [4, 4]], 4: [[-4, -4], [4, -4], [-4, 4], [4, 4]], 5: [[-4, -4], [4, -4], [0, 0], [-4, 4], [4, 4]], 6: [[-4, -4], [4, -4], [-4, 0], [4, 0], [-4, 4], [4, 4]] };
  const half = (cx, cy, n) => SPOTS[n].map(([dx, dy]) => el('circle', { cx: cx + dx, cy: cy + dy, r: 2.2, fill: INK }));
  const domino = (x, y, a, b) => [
    el('rect', { x, y, width: 40, height: 22, rx: 5, fill: '#fbf6e9', stroke: INK, 'stroke-width': 2 }),
    el('line', { x1: x + 20, y1: y + 2, x2: x + 20, y2: y + 20, stroke: INK, 'stroke-width': 1.5 }),
    ...half(x + 10, y + 11, a), ...half(x + 30, y + 11, b),
  ];
  const out = [el('ellipse', { cx: 100, cy: 92, rx: 82, ry: 30, fill: 'none', stroke: GOLD, 'stroke-width': 4 })];
  out.push(...domino(36, 66, 6, 3), ...domino(80, 60, 5, 2), ...domino(124, 66, 4, 4));
  return frame('dominochain', ...out);
};

export const artTileFlip = () => {
  // eight tiles in two rows of four: three are flipped face up, two of them a matching pair, the rest stay face down
  const out = [];
  for (let i = 0; i < 8; i++) {
    const x = 34 + (i % 4) * 36, y = 40 + Math.floor(i / 4) * 40;
    const up = i === 1 ? PINK : i === 2 ? TEAL : i === 5 ? PINK : null;
    if (up) {
      out.push(el('rect', { x, y, width: 30, height: 32, rx: 6, fill: up, stroke: INK, 'stroke-width': 2 }));
      out.push(el('circle', { cx: x + 15, cy: y + 16, r: 6, fill: '#fbf6e9', stroke: INK, 'stroke-width': 1.5 }));
    } else {
      out.push(el('rect', { x, y, width: 30, height: 32, rx: 6, fill: '#3b2a5e', stroke: GOLD, 'stroke-width': 2 }));
    }
  }
  return frame('tileflip', ...out);
};

export const artMultiplierDuo = () => {
  // a prize card and a multiplier card side by side: the prize is a gold star, the multiplier reads ×4
  const out = [
    el('rect', { x: 52, y: 40, width: 44, height: 64, rx: 7, fill: '#fbf6e9', stroke: INK, 'stroke-width': 2, transform: 'rotate(-8 74 72)' }),
    el('rect', { x: 104, y: 40, width: 44, height: 64, rx: 7, fill: GOLD, stroke: INK, 'stroke-width': 2, transform: 'rotate(8 126 72)' }),
    el('circle', { cx: 74, cy: 72, r: 9, fill: PINK, stroke: INK, 'stroke-width': 1.5, transform: 'rotate(-8 74 72)' }),
  ];
  const mult = el('text', { x: 126, y: 80, 'text-anchor': 'middle', fill: INK, 'font-size': 18, 'font-weight': 800, transform: 'rotate(8 126 72)' });
  mult.textContent = '×4';
  out.push(mult);
  return frame('multiplierduo', ...out);
};

export const artVaultKey = () => {
  // a vault door with six spokes and a hub, and a small key beside it: find the key, then pick a door
  const C = [96, 76];
  const out = [el('circle', { cx: C[0], cy: C[1], r: 38, fill: '#3b2a5e', stroke: GOLD, 'stroke-width': 5 })];
  for (let i = 0; i < 6; i++) {
    const a = (i * 60 * Math.PI) / 180;
    out.push(el('line', { x1: C[0], y1: C[1], x2: C[0] + 26 * Math.cos(a), y2: C[1] + 26 * Math.sin(a), stroke: GOLD, 'stroke-width': 3, 'stroke-linecap': 'round' }));
  }
  out.push(el('circle', { cx: C[0], cy: C[1], r: 7, fill: GOLD, stroke: INK, 'stroke-width': 1.5 }));
  out.push(el('circle', { cx: 156, cy: 110, r: 7, fill: 'none', stroke: GOLD, 'stroke-width': 3 }));
  out.push(el('line', { x1: 163, y1: 110, x2: 180, y2: 110, stroke: GOLD, 'stroke-width': 3, 'stroke-linecap': 'round' }));
  out.push(el('line', { x1: 176, y1: 110, x2: 176, y2: 117, stroke: GOLD, 'stroke-width': 3, 'stroke-linecap': 'round' }));
  return frame('vaultkey', ...out);
};

export const artStarPair = () => {
  // ten tiles in two rows of five, two of them gold stars (the pair), the rest face down
  const star = (cx, cy) => {
    const pts = [];
    for (let i = 0; i < 10; i++) {
      const r = i % 2 ? 3.2 : 7, a = (i * 36 - 90) * Math.PI / 180;
      pts.push(`${(cx + r * Math.cos(a)).toFixed(1)},${(cy + r * Math.sin(a)).toFixed(1)}`);
    }
    return el('polygon', { points: pts.join(' '), fill: INK, stroke: INK, 'stroke-width': 1 });
  };
  const out = [];
  for (let i = 0; i < 10; i++) {
    const x = 32 + (i % 5) * 28, y = 46 + Math.floor(i / 5) * 32;
    const isStar = i === 1 || i === 7;
    out.push(el('rect', { x, y, width: 22, height: 26, rx: 5, fill: isStar ? GOLD : '#3b2a5e', stroke: isStar ? INK : GOLD, 'stroke-width': 2 }));
    if (isStar) out.push(star(x + 11, y + 13));
  }
  return frame('starpair', ...out);
};

export const artNewHigh = () => {
  // three dice set the high, and a fourth die waits below in a dashed outline: it is the one that must beat the high
  const PIPS = { 2: [[-5, -5], [5, 5]], 4: [[-5, -5], [5, -5], [-5, 5], [5, 5]], 5: [[-5, -5], [5, -5], [0, 0], [-5, 5], [5, 5]], 6: [[-5, -5], [5, -5], [-5, 0], [5, 0], [-5, 5], [5, 5]] };
  const die = (cx, cy, face, fill) => {
    const out = [el('rect', { x: cx - 15, y: cy - 15, width: 30, height: 30, rx: 6, fill, stroke: INK, 'stroke-width': 2 })];
    PIPS[face].forEach(([dx, dy]) => out.push(el('circle', { cx: cx + dx * 1.5, cy: cy + dy * 1.5, r: 2.5, fill: INK })));
    return out;
  };
  const out = [...die(64, 56, 2, TEAL), ...die(100, 50, 5, GOLD), ...die(136, 56, 4, PINK)];
  out.push(el('rect', { x: 84, y: 102, width: 32, height: 32, rx: 6, fill: 'none', stroke: '#d9c7ff', 'stroke-width': 2, 'stroke-dasharray': '4 3' }));
  const q = el('text', { x: 100, y: 124, 'text-anchor': 'middle', fill: '#d9c7ff', 'font-size': 20, 'font-weight': 800 });
  q.textContent = '?';
  out.push(q);
  return frame('newhigh', ...out);
};

export const artPickThreeOfTen = () => {
  // ten cells in two rows of five; three are picked and lit green, the rest stay grey
  const picked = new Set([1, 4, 7]);
  const out = [];
  for (let i = 0; i < 10; i++) {
    const x = 36 + (i % 5) * 26, y = 54 + Math.floor(i / 5) * 30;
    out.push(el('rect', { x, y, width: 20, height: 22, rx: 5, fill: picked.has(i) ? '#22d283' : '#8a8a96', stroke: INK, 'stroke-width': 1.5 }));
  }
  return frame('pickthreeoften', ...out);
};

export const artTriplePick = () => {
  // three dice all showing the chosen face, a three, with a gold ring marking that face as the pick
  const PIPS = [[-5, -5], [0, 0], [5, 5]];
  const die = (cx, cy) => {
    const out = [el('rect', { x: cx - 16, y: cy - 16, width: 32, height: 32, rx: 6, fill: '#fbf6e9', stroke: INK, 'stroke-width': 2 })];
    PIPS.forEach(([dx, dy]) => out.push(el('circle', { cx: cx + dx * 1.6, cy: cy + dy * 1.6, r: 2.6, fill: INK })));
    return out;
  };
  const out = [el('circle', { cx: 100, cy: 80, r: 60, fill: 'none', stroke: GOLD, 'stroke-width': 3, 'stroke-dasharray': '4 5' })];
  out.push(...die(66, 76), ...die(100, 76), ...die(134, 76));
  return frame('triplepick', ...out);
};

export const artOver14 = () => {
  // a king and a nine: values total 19, so the pair is over fourteen
  const card = (x, rot, label, suitFill) => {
    const r = el('rect', { x, y: 40, width: 56, height: 80, rx: 7, fill: '#fbf6e9', stroke: INK, 'stroke-width': 2, transform: `rotate(${rot} ${x + 28} 80)` });
    const t = el('text', { x: x + 28, y: 92, 'text-anchor': 'middle', fill: suitFill, 'font-size': 34, 'font-weight': 800, transform: `rotate(${rot} ${x + 28} 80)` });
    t.textContent = label;
    return [r, t];
  };
  const out = [...card(56, -8, 'K', '#c8102e'), ...card(96, 8, '9', INK)];
  return frame('over14', ...out);
};

export const artMixedCoins = () => {
  // two coins that landed differently: the left one shows heads (the ₿ mark), the right one shows tails (a plain face marked T)
  const coin = (cx, face) => {
    const out = [el('circle', { cx, cy: 76, r: 26, fill: GOLD, stroke: INK, 'stroke-width': 2.5 }), el('circle', { cx, cy: 76, r: 19, fill: 'none', stroke: '#8a5a00', 'stroke-width': 2 })];
    const t = el('text', { x: cx, y: 85, 'text-anchor': 'middle', fill: '#8a5a00', 'font-size': 24, 'font-weight': 800 });
    t.textContent = face;
    out.push(t);
    return out;
  };
  return frame('mixedcoins', ...coin(74, '₿'), ...coin(126, 'T'));
};

export const artExactlyTwo = () => {
  // three coins with exactly two heads: the outer two show heads (the ₿ mark), the middle one shows tails (a plain face marked T)
  const coin = (cx, face) => {
    const out = [el('circle', { cx, cy: 76, r: 24, fill: GOLD, stroke: INK, 'stroke-width': 2.5 }), el('circle', { cx, cy: 76, r: 17, fill: 'none', stroke: '#8a5a00', 'stroke-width': 2 })];
    const t = el('text', { x: cx, y: 84, 'text-anchor': 'middle', fill: '#8a5a00', 'font-size': 22, 'font-weight': 800 });
    t.textContent = face;
    out.push(t);
    return out;
  };
  return frame('exactlytwo', ...coin(56, '₿'), ...coin(100, 'T'), ...coin(144, '₿'));
};

export const artCherryScatter = () => {
  // a two-row window of reel cells: cherries land in scattered cells, the rest of the window is plain
  const cherry = (cx, cy) => [
    el('path', { d: `M${cx} ${cy - 10} Q${cx + 4} ${cy - 2} ${cx - 2} ${cy + 6}`, fill: 'none', stroke: '#2e7d32', 'stroke-width': 2.5 }),
    el('circle', { cx: cx - 6, cy: cy + 8, r: 7, fill: '#d7263d', stroke: INK, 'stroke-width': 1.5 }),
    el('circle', { cx: cx + 6, cy: cy + 8, r: 7, fill: '#d7263d', stroke: INK, 'stroke-width': 1.5 }),
  ];
  const out = [];
  const marked = new Set([0, 4, 5]);
  for (let i = 0; i < 6; i++) {
    const x = 46 + (i % 3) * 36, y = 40 + Math.floor(i / 3) * 42;
    out.push(el('rect', { x, y, width: 30, height: 36, rx: 6, fill: '#fbf6e9', stroke: INK, 'stroke-width': 2 }));
    if (marked.has(i)) out.push(...cherry(x + 15, y + 18));
  }
  return frame('cherryscatter', ...out);
};

export const artDoublePick = () => {
  // two dice on the same chosen face, a three: both show it, marked with a dashed gold ring
  const PIPS = [[-5, -5], [0, 0], [5, 5]];
  const die = (cx, cy) => {
    const out = [el('rect', { x: cx - 16, y: cy - 16, width: 32, height: 32, rx: 6, fill: '#fbf6e9', stroke: INK, 'stroke-width': 2 })];
    PIPS.forEach(([dx, dy]) => out.push(el('circle', { cx: cx + dx * 1.6, cy: cy + dy * 1.6, r: 2.6, fill: INK })));
    return out;
  };
  const out = [el('circle', { cx: 100, cy: 80, r: 50, fill: 'none', stroke: GOLD, 'stroke-width': 3, 'stroke-dasharray': '4 5' })];
  out.push(...die(84, 78), ...die(116, 78));
  return frame('doublepick', ...out);
};

export const artThreeOfColor = () => {
  // three cards that are all red (A♦, K♥, Q♦): one colour across the hand is what pays
  const card = (x, rot, rank, suit) => {
    const out = [el('rect', { x, y: 40, width: 50, height: 74, rx: 7, fill: '#fbf6e9', stroke: INK, 'stroke-width': 2, transform: `rotate(${rot} ${x + 25} 77)` })];
    const r = el('text', { x: x + 25, y: 74, 'text-anchor': 'middle', fill: '#c8102e', 'font-size': 26, 'font-weight': 800, transform: `rotate(${rot} ${x + 25} 77)` });
    r.textContent = rank;
    const s = el('text', { x: x + 25, y: 100, 'text-anchor': 'middle', fill: '#c8102e', 'font-size': 20, transform: `rotate(${rot} ${x + 25} 77)` });
    s.textContent = suit;
    out.push(r, s);
    return out;
  };
  return frame('threeofcolor', ...card(38, -8, 'A', '♦'), ...card(76, 0, 'K', '♥'), ...card(114, 8, 'Q', '♦'));
};

export const artRandomWalk = () => {
  // a number line with three steps of plus or minus one: up one, back, then down one, ending one below the start
  const X = (k) => 100 + k * 26;
  const path = [0, 1, 0, -1];
  const out = [el('line', { x1: 22, y1: 100, x2: 178, y2: 100, stroke: '#d9c7ff', 'stroke-width': 2, 'stroke-linecap': 'round' })];
  for (let k = -3; k <= 3; k++) out.push(el('line', { x1: X(k), y1: 94, x2: X(k), y2: 106, stroke: '#d9c7ff', 'stroke-width': 2 }));
  // the second step goes back the way it came, so it hops under the line: three arcs show, not two on top of each other
  for (let i = 0; i < path.length - 1; i++) {
    const a = X(path[i]), b = X(path[i + 1]);
    const d = i === 1 ? `M${a} 108 Q${(a + b) / 2} 146 ${b} 108` : `M${a} 92 Q${(a + b) / 2} 52 ${b} 92`;
    out.push(el('path', { d, fill: 'none', stroke: GOLD, 'stroke-width': 3, 'stroke-linecap': 'round' }));
  }
  out.push(el('circle', { cx: X(0), cy: 100, r: 7, fill: PINK, stroke: INK, 'stroke-width': 2 }));
  out.push(el('circle', { cx: X(-1), cy: 100, r: 8, fill: TEAL, stroke: INK, 'stroke-width': 2 }));
  return frame('walk', ...out);
};

export const artLadderRungs = () => {
  // a ladder with five rungs, a figure marker on the third rung, the climb still to come above it
  const out = [];
  out.push(el('line', { x1: 74, y1: 30, x2: 74, y2: 124, stroke: GOLD, 'stroke-width': 5, 'stroke-linecap': 'round' }));
  out.push(el('line', { x1: 126, y1: 30, x2: 126, y2: 124, stroke: GOLD, 'stroke-width': 5, 'stroke-linecap': 'round' }));
  for (let i = 0; i < 5; i++) {
    const y = 116 - i * 18;
    out.push(el('line', { x1: 74, y1: y, x2: 126, y2: y, stroke: i === 2 ? PINK : '#d9c7ff', 'stroke-width': 4, 'stroke-linecap': 'round' }));
  }
  out.push(el('circle', { cx: 100, cy: 80, r: 7, fill: TEAL, stroke: INK, 'stroke-width': 2 }));
  return frame('ladder', ...out);
};

export const artEdgeWalk = () => {
  // a number line from -4 to +2: the walk starts at zero, and the two edges it can reach first are marked gold
  const X = (k) => 40 + (k + 4) * 26;
  const out = [el('line', { x1: X(-4), y1: 100, x2: X(2), y2: 100, stroke: '#d9c7ff', 'stroke-width': 2, 'stroke-linecap': 'round' })];
  for (let k = -4; k <= 2; k++) out.push(el('line', { x1: X(k), y1: 94, x2: X(k), y2: 106, stroke: '#d9c7ff', 'stroke-width': 2 }));
  out.push(el('circle', { cx: X(0), cy: 100, r: 7, fill: PINK, stroke: INK, 'stroke-width': 2 }));
  out.push(el('circle', { cx: X(2), cy: 100, r: 9, fill: 'none', stroke: GOLD, 'stroke-width': 3 }));
  out.push(el('circle', { cx: X(-4), cy: 100, r: 9, fill: 'none', stroke: GOLD, 'stroke-width': 3 }));
  out.push(el('path', { d: `M${X(0)} 84 Q${X(1)} 50 ${X(2)} 84`, fill: 'none', stroke: GOLD, 'stroke-width': 2.5, 'stroke-dasharray': '3 4' }));
  return frame('edgewalk', ...out);
};

export const artTwinReels = () => {
  // two reel windows showing the same symbol, a gold bar in each: one line, a matching pair
  const bar = (cx, cy) => [
    el('rect', { x: cx - 18, y: cy - 9, width: 36, height: 18, rx: 3, fill: GOLD, stroke: '#8a5a00', 'stroke-width': 2 }),
    el('rect', { x: cx - 14, y: cy - 5, width: 28, height: 4, rx: 2, fill: '#fff3c4' }),
  ];
  const out = [];
  [70, 130].forEach((cx) => {
    out.push(el('rect', { x: cx - 26, y: 46, width: 52, height: 60, rx: 8, fill: '#fbf6e9', stroke: INK, 'stroke-width': 2 }));
    out.push(el('rect', { x: cx - 20, y: 52, width: 40, height: 48, rx: 5, fill: '#2a1648' }));
    out.push(...bar(cx, 76));
  });
  out.push(el('line', { x1: 40, y1: 118, x2: 160, y2: 118, stroke: GOLD, 'stroke-width': 3, 'stroke-linecap': 'round' }));
  return frame('tworeel', ...out);
};

export const artSwitchGrid = () => {
  // a 3 by 3 grid of lights in a scrambled pattern: gold lights are on, dark ones are off
  const lit = new Set(['0,0', '1,1', '2,0', '0,2', '2,1']);
  const out = [];
  [0, 1, 2].forEach((r) => [0, 1, 2].forEach((c) => {
    const x = 58 + c * 42, y = 40 + r * 36;
    const on = lit.has(r + ',' + c);
    out.push(el('rect', { x, y, width: 34, height: 28, rx: 6, fill: on ? GOLD : '#2a1648', stroke: on ? '#8a5a00' : '#5a3c86', 'stroke-width': 2 }));
    if (on) out.push(el('rect', { x: x + 6, y: y + 5, width: 22, height: 4, rx: 2, fill: '#fff3c4' }));
  }));
  out.push(el('line', { x1: 50, y1: 146, x2: 150, y2: 146, stroke: GOLD, 'stroke-width': 3, 'stroke-linecap': 'round' }));
  return frame('switchgrid', ...out);
};

export const artDialSpread = () => {
  // three digit dials side by side, each with a pointer on a digit; a gold bracket spans the spread
  const out = [];
  [54, 100, 146].forEach((cx, i) => {
    const cy = 66;
    out.push(el('circle', { cx, cy, r: 26, fill: '#2a1648', stroke: GOLD, 'stroke-width': 4 }));
    for (let k = 0; k < 10; k++) {
      const a = (k / 10) * Math.PI * 2 - Math.PI / 2;
      out.push(el('line', { x1: cx + Math.cos(a) * 20, y1: cy + Math.sin(a) * 20, x2: cx + Math.cos(a) * 24, y2: cy + Math.sin(a) * 24, stroke: '#d9b25a', 'stroke-width': 2 }));
    }
    const pa = [-1.2, 0.4, -0.5][i];
    out.push(el('line', { x1: cx, y1: cy, x2: cx + Math.cos(pa) * 17, y2: cy + Math.sin(pa) * 17, stroke: '#fff3c4', 'stroke-width': 3, 'stroke-linecap': 'round' }));
    out.push(el('circle', { cx, cy, r: 3.5, fill: GOLD }));
  });
  out.push(el('path', { d: 'M 40 110 L 40 118 L 160 118 L 160 110', fill: 'none', stroke: GOLD, 'stroke-width': 3, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }));
  return frame('dialspread', ...out);
};

export const artFirstTail = () => {
  // six coins in a row: heads (gold, with a bitcoin-style bar) until the first tail (pale, "T"), which is ringed
  const out = [];
  const faces = ['H', 'H', 'T', 'H', 'T', 'H'];
  faces.forEach((f, i) => {
    const cx = 32 + i * 27, cy = 74;
    if (f === 'T' && i === 2) out.push(el('circle', { cx, cy, r: 17, fill: 'none', stroke: TEAL, 'stroke-width': 3, 'stroke-dasharray': '4 3' }));
    const tail = f === 'T';
    out.push(el('circle', { cx, cy, r: 12, fill: tail ? '#fbf6e9' : GOLD, stroke: tail ? INK : '#8a5a00', 'stroke-width': 2 }));
    const t = el('text', { x: cx, y: cy + 5, 'text-anchor': 'middle', fill: INK, 'font-size': 13, 'font-weight': 800 });
    t.textContent = tail ? 'T' : '\u20BF';
    out.push(t);
  });
  out.push(el('line', { x1: 40, y1: 120, x2: 160, y2: 120, stroke: GOLD, 'stroke-width': 3, 'stroke-linecap': 'round' }));
  return frame('firsttail', ...out);
};

export const artLongestRun = () => {
  // four coins with a tail first, then a run of three heads, the run ringed: the longest run of heads
  const out = [];
  const faces = ['T', 'H', 'H', 'H'];
  const cx0 = 52, step = 32;
  out.push(el('circle', { cx: cx0 + 1 * step + step, cy: 74, r: 28, fill: 'none', stroke: TEAL, 'stroke-width': 3, 'stroke-dasharray': '4 3' }));
  faces.forEach((f, i) => {
    const cx = cx0 + i * step, cy = 74;
    const tail = f === 'T';
    out.push(el('circle', { cx, cy, r: 13, fill: tail ? '#fbf6e9' : GOLD, stroke: tail ? INK : '#8a5a00', 'stroke-width': 2 }));
    const t = el('text', { x: cx, y: cy + 5, 'text-anchor': 'middle', fill: INK, 'font-size': 14, 'font-weight': 800 });
    t.textContent = tail ? 'T' : '\u20BF';
    out.push(t);
  });
  return frame('longestrun', ...out);
};

export const artLuckyFive = () => {
  // five reels, each showing three symbols, and three gold paylines across the three rows (the game pays on three lines)
  const out = [];
  const colours = [GOLD, TEAL, PINK, GOLD, SKY];
  const rowY = [58, 72, 86];
  [0, 1, 2, 3, 4].forEach((i) => {
    const cx = 36 + i * 32;
    out.push(el('rect', { x: cx - 13, y: 40, width: 26, height: 60, rx: 5, fill: '#fbf6e9', stroke: INK, 'stroke-width': 2 }));
    out.push(el('rect', { x: cx - 9, y: 45, width: 18, height: 50, rx: 3, fill: '#2a1648' }));
  });
  rowY.forEach((y) => out.push(el('line', { x1: 20, y1: y, x2: 180, y2: y, stroke: GOLD, 'stroke-width': 2.5, 'stroke-linecap': 'round', opacity: 0.9 })));
  [0, 1, 2, 3, 4].forEach((i) => {
    const cx = 36 + i * 32;
    rowY.forEach((y, r) => out.push(el('circle', { cx, cy: y, r: 5.5, fill: colours[(i + r) % 5], stroke: '#8a5a00', 'stroke-width': 1.2 })));
  });
  return frame('lucky5', ...out);
};

export const artPlinko = () => {
  // the game's own board (art lane, 2026-12-14, with the rebuilt Plinko): a white peg pyramid on dark navy, red balls with a lit ring where one has
  // just struck, and the bucket row from red at the edges to yellow in the middle. The colours are the game's (css/plinko.css, js/games/plinko.js).
  const P = 17.5;
  const at = (r, j) => [100 + (j - (r + 2) / 2) * P, 11 + r * 16];
  const out = [];
  for (const [r, j] of [[2, 2], [4, 4]]) out.push(el('circle', { cx: at(r, j)[0], cy: at(r, j)[1], r: 6.2, fill: '#fff', opacity: 0.28 }));
  for (let r = 0; r < 7; r++) for (let j = 0; j < r + 3; j++) out.push(el('circle', { cx: at(r, j)[0], cy: at(r, j)[1], r: 2.6, fill: '#fff' }));
  for (let k = 0; k < 8; k++) {
    const t = Math.abs(k - 3.5) / 3.5;
    const x = 100 + (k - 3.5) * P - 7.6;
    out.push(el('rect', { x, y: 122.8, width: 15.2, height: 18, rx: 3.2, fill: '#000', opacity: 0.45 }));
    out.push(el('rect', { x, y: 120, width: 15.2, height: 18, rx: 3.2, fill: `rgb(255, ${Math.round(192 * (1 - t))}, ${Math.round(63 * t)})` }));
  }
  for (const [x, y] of [[96.8, 35.4], [124.6, 66.2], [84.4, 99.6]]) {
    out.push(el('circle', { cx: x, cy: y, r: 4.9, fill: '#ff0a37' }));
    out.push(el('circle', { cx: x - 1.5, cy: y - 1.7, r: 1.7, fill: '#fff', opacity: 0.45 }));
  }
  return frame('plinko', ...out);
};

export const artCoinPattern = () => {
  // three coins in a set order, tail, heads, tail, with a gold arrow under them: the pattern is the order
  const out = [];
  const faces = ['T', '\u20BF', 'T'];
  faces.forEach((f, i) => {
    const cx = 62 + i * 38, cy = 72;
    const tail = f === 'T';
    out.push(el('circle', { cx, cy, r: 19, fill: tail ? '#fbf6e9' : GOLD, stroke: tail ? INK : '#8a5a00', 'stroke-width': 2.5 }));
    const t = el('text', { x: cx, y: cy + 7, 'text-anchor': 'middle', fill: INK, 'font-size': 20, 'font-weight': 800 });
    t.textContent = f;
    out.push(t);
  });
  out.push(el('line', { x1: 44, y1: 116, x2: 150, y2: 116, stroke: GOLD, 'stroke-width': 3, 'stroke-linecap': 'round' }));
  out.push(el('path', { d: 'M 142 108 L 156 116 L 142 124', fill: 'none', stroke: GOLD, 'stroke-width': 3, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }));
  return frame('coinpattern', ...out);
};

export const artOrbitMatch = () => {
  // two rings of symbols: the outer ring is fixed, the inner ring has turned so that one symbol lines up with a match
  const C = [100, 76];
  const at = (r, deg) => [C[0] + r * Math.cos((deg * Math.PI) / 180), C[1] + r * Math.sin((deg * Math.PI) / 180)];
  const out = [];
  out.push(el('circle', { cx: C[0], cy: C[1], r: 50, fill: 'none', stroke: GOLD, 'stroke-width': 3 }));
  out.push(el('circle', { cx: C[0], cy: C[1], r: 28, fill: 'none', stroke: '#d9c7ff', 'stroke-width': 2, 'stroke-dasharray': '4 4' }));
  const outer = [PINK, TEAL, GOLD, SKY, PINK, TEAL];
  outer.forEach((c, i) => { const [x, y] = at(50, i * 60 - 90); out.push(el('circle', { cx: x, cy: y, r: 8, fill: c, stroke: INK, 'stroke-width': 2 })); });
  const inner = [TEAL, SKY, PINK, GOLD, TEAL, SKY];
  inner.forEach((c, i) => { const [x, y] = at(28, i * 60 - 60); out.push(el('circle', { cx: x, cy: y, r: 6, fill: c, stroke: INK, 'stroke-width': 2 })); });
  const [mx, my] = at(50, -90);
  out.push(el('circle', { cx: mx, cy: my, r: 12, fill: 'none', stroke: '#ffffff', 'stroke-width': 2.5 }));
  return frame('orbitmatch', ...out);
};

export const artRingEcho = () => {
  // a ring of twelve segments in two alternating colours, with one segment lit and its two neighbours echoing it
  const C = [100, 76], R = 52, r = 24;
  const at = (rad, deg) => [C[0] + rad * Math.sin((deg * Math.PI) / 180), C[1] - rad * Math.cos((deg * Math.PI) / 180)];
  const out = [];
  for (let i = 0; i < 12; i++) {
    const a0 = i * 30, a1 = (i + 1) * 30;
    const [x0, y0] = at(R, a0), [x1, y1] = at(R, a1), [x2, y2] = at(r, a1), [x3, y3] = at(r, a0);
    const lit = i === 3 ? GOLD : i === 2 || i === 4 ? '#ffe9a8' : i % 2 ? PINK : TEAL;
    out.push(el('path', { d: `M${x0},${y0} A${R},${R} 0 0 1 ${x1},${y1} L${x2},${y2} A${r},${r} 0 0 0 ${x3},${y3} Z`, fill: lit, stroke: INK, 'stroke-width': 1.5 }));
  }
  return frame('ringecho', ...out);
};

export const artTopDie = () => {
  // three dice in a row; the highest face (a six) is lit gold, so the picture shows which die is the top one
  const PIPS = { 2: [[-5, -5], [5, 5]], 4: [[-5, -5], [5, -5], [-5, 5], [5, 5]], 6: [[-5, -5], [5, -5], [-5, 0], [5, 0], [-5, 5], [5, 5]] };
  const die = (cx, face, fill, lit) => {
    const out = [];
    if (lit) out.push(el('rect', { x: cx - 21, y: 39, width: 42, height: 42, rx: 9, fill: GOLD, opacity: 0.45 }));
    out.push(el('rect', { x: cx - 16, y: 44, width: 32, height: 32, rx: 6, fill, stroke: INK, 'stroke-width': 2 }));
    PIPS[face].forEach(([dx, dy]) => out.push(el('circle', { cx: cx + dx * 1.6, cy: 60 + dy * 1.6, r: 2.6, fill: INK })));
    return out;
  };
  const out = [...die(62, 2, TEAL, false), ...die(100, 6, GOLD, true), ...die(138, 4, PINK, false)];
  return frame('topdie', ...out);
};

export const artCompassPick = () => {
  // a four-segment compass disc with a gold needle that has landed on one direction
  const C = [100, 76], R = 54;
  const at = (deg, r) => [C[0] + r * Math.sin((deg * Math.PI) / 180), C[1] - r * Math.cos((deg * Math.PI) / 180)];
  const cols = [PINK, TEAL, GOLD, '#7b3fe4'];
  const out = [];
  cols.forEach((c, i) => {
    const [x0, y0] = at(i * 90, R), [x1, y1] = at((i + 1) * 90, R);
    out.push(el('path', { d: `M${C[0]},${C[1]} L${x0},${y0} A${R},${R} 0 0 1 ${x1},${y1} Z`, fill: c, stroke: INK, 'stroke-width': 2 }));
  });
  const [tx, ty] = at(35, 46), [bx1, by1] = at(35 - 90, 6), [bx2, by2] = at(35 + 90, 6);
  out.push(el('polygon', { points: `${tx},${ty} ${C[0] + bx1 - C[0]},${by1} ${bx2},${by2}`, fill: INK, stroke: INK, 'stroke-width': 1 }));
  out.push(el('circle', { cx: C[0], cy: C[1], r: 7, fill: GOLD, stroke: INK, 'stroke-width': 2 }));
  return frame('compasspick', ...out);
};

export const artRoundRobin = () => {
  // five players on a ring joined by arrows from the winner to the loser, the two level leaders lit gold
  const P = (p) => [100 + 48 * Math.sin((p * 2 * Math.PI) / 5), 70 - 48 * Math.cos((p * 2 * Math.PI) / 5)];
  const beats = [[0, 1], [0, 2], [1, 2], [1, 3], [2, 3], [2, 4], [3, 4], [3, 0], [4, 0], [4, 1]];
  const out = [];
  beats.forEach(([a, b]) => {
    const [x1, y1] = P(a), [x2, y2] = P(b);
    out.push(el('line', { x1, y1, x2, y2, stroke: 'rgba(255,255,255,0.5)', 'stroke-width': 2.5, 'stroke-linecap': 'round' }));
    const mx = (x1 + x2) / 2, my = (y1 + y2) / 2, len = Math.hypot(x2 - x1, y2 - y1), ux = (x2 - x1) / len, uy = (y2 - y1) / len;
    out.push(el('polygon', { points: `${mx + ux * 7},${my + uy * 7} ${mx - ux * 5 - uy * 6},${my - uy * 5 + ux * 6} ${mx - ux * 5 + uy * 6},${my - uy * 5 - ux * 6}`, fill: '#fff' }));
  });
  for (let p = 0; p < 5; p++) {
    const [x, y] = P(p);
    out.push(el('circle', { cx: x, cy: y, r: 11, fill: p === 0 || p === 3 ? GOLD : [TEAL, PINK, SKY, PEACH, TEAL][p], stroke: INK, 'stroke-width': 2 }));
    const t = el('text', { x, y: y + 5, 'text-anchor': 'middle', fill: INK, 'font-size': 13, 'font-weight': 800 });
    t.textContent = 'ABCDE'[p];
    out.push(t);
  }
  return frame('robin', ...out);
};

export const artCodeBreaker = () => {
  // a secret row (hidden, with one peg revealed) over a guess row, with a black and a white mark beside the guess
  const cols = [PINK, SKY, TEAL];
  const out = [];
  [[30, [0, 1, 2], true], [92, [0, 2, 1], false]].forEach(([y, row, hidden]) => {
    row.forEach((c, i) => {
      const x = 22 + i * 52;
      out.push(el('rect', { x, y, width: 44, height: 44, rx: 10, fill: hidden && i > 0 ? '#3a2f55' : cols[c], stroke: INK, 'stroke-width': 2 }));
      const t = el('text', { x: x + 22, y: y + 31, 'text-anchor': 'middle', fill: hidden && i > 0 ? '#bbb' : INK, 'font-size': 24, 'font-weight': 800 });
      t.textContent = hidden && i > 0 ? '?' : String(c + 1);
      out.push(t);
    });
  });
  out.push(el('circle', { cx: 190, cy: 104, r: 9, fill: '#0c0a12', stroke: '#fff', 'stroke-width': 3 }));
  out.push(el('circle', { cx: 190, cy: 128, r: 9, fill: '#fff', stroke: INK, 'stroke-width': 2 }));
  return frame('code', ...out);
};

export const artMagicSquare = () => {
  // the 3 by 3 magic square 2 7 6 / 9 5 1 / 4 3 8, the middle row and the diagonal outlined in gold
  const grid = [2, 7, 6, 9, 5, 1, 4, 3, 8];
  const tones = [GOLD, PEACH, TEAL, SKY, PINK, PEACH, GOLD, TEAL, SKY];
  const out = [];
  grid.forEach((v, i) => {
    // the grid starts at x 40, clear of the BOOSTED pill in the corner (the boost tile shares this picture)
    const x = 40 + (i % 3) * 46, y = 14 + Math.floor(i / 3) * 46;
    out.push(el('rect', { x, y, width: 40, height: 40, rx: 8, fill: tones[v - 1] || GOLD, stroke: INK, 'stroke-width': 2 }));
    const t = el('text', { x: x + 20, y: y + 28, 'text-anchor': 'middle', fill: INK, 'font-size': 22, 'font-weight': 800 });
    t.textContent = String(v);
    out.push(t);
  });
  out.push(el('rect', { x: 36, y: 56, width: 140, height: 48, rx: 12, fill: 'none', stroke: '#fff', 'stroke-width': 4 }));
  out.push(el('line', { x1: 60, y1: 34, x2: 156, y2: 126, stroke: GOLD, 'stroke-width': 7, 'stroke-linecap': 'round', opacity: 0.85 }));
  return frame('magic', ...out);
};

export const artSubsetSum = () => {
  // six number tiles with three of them (2, 3 and 5) lit and the sum 10 above
  const nums = [7, 2, 9, 3, 4, 5];
  const lit = new Set([1, 3, 5]);
  const out = [];
  nums.forEach((v, i) => {
    // the row sits 8 units lower than it did, so the sum clears the BOOSTED pill in the corner (the boost shares this picture)
    const x = 14 + i * 30, y = 78;
    out.push(el('rect', { x, y, width: 26, height: 36, rx: 6, fill: lit.has(i) ? GOLD : [PINK, SKY, TEAL][i % 3], stroke: lit.has(i) ? '#fff' : INK, 'stroke-width': lit.has(i) ? 3.5 : 2 }));
    const t = el('text', { x: x + 13, y: y + 25, 'text-anchor': 'middle', fill: INK, 'font-size': 18, 'font-weight': 800 });
    t.textContent = String(v);
    out.push(t);
  });
  const sum = el('text', { x: 100, y: 54, 'text-anchor': 'middle', fill: '#fff', 'font-size': 26, 'font-weight': 800 });
  sum.textContent = '2+3+5 = 10';
  out.push(sum);
  [1, 3, 5].forEach((i) => out.push(el('line', { x1: 27 + i * 30, y1: 76, x2: 100, y2: 62, stroke: GOLD, 'stroke-width': 3, 'stroke-linecap': 'round' })));
  return frame('subset', ...out);
};

export const artPairingUp = () => {
  // four people on the left, four jobs on the right, a few links and a gold pairing of three
  const out = [];
  // the rows start 11 lower than they did: the lobby's BOOSTED badge covered the top half of person A
  const Y = (i) => 33 + i * 27;
  const links = [[0, 0], [0, 1], [1, 1], [1, 2], [2, 2], [2, 3], [3, 3], [3, 0]];
  const gold = new Set(['0,1', '1,2', '2,3', '3,0']);
  links.forEach(([p, j]) => out.push(el('line', { x1: 52, y1: Y(p), x2: 148, y2: Y(j), stroke: gold.has(p + ',' + j) ? GOLD : 'rgba(255,255,255,0.5)', 'stroke-width': gold.has(p + ',' + j) ? 6 : 3, 'stroke-linecap': 'round' })));
  for (let i = 0; i < 4; i++) {
    out.push(el('circle', { cx: 52, cy: Y(i), r: 11, fill: [GOLD, TEAL, SKY, PINK][i], stroke: INK, 'stroke-width': 2 }));
    out.push(el('rect', { x: 137, y: Y(i) - 11, width: 22, height: 22, rx: 6, fill: '#fffdf6', stroke: INK, 'stroke-width': 2 }));
    const a = el('text', { x: 52, y: Y(i) + 5, 'text-anchor': 'middle', fill: INK, 'font-size': 13, 'font-weight': 800 }); a.textContent = 'ABCD'[i]; out.push(a);
    const b = el('text', { x: 148, y: Y(i) + 5, 'text-anchor': 'middle', fill: INK, 'font-size': 13, 'font-weight': 800 }); b.textContent = String(i + 1); out.push(b);
  }
  return frame('pair', ...out);
};

export const artMirrorRun = () => {
  // a row of seven tiles with the middle five (a mirror run, CABAC) lit gold
  const out = [];
  const syms = ['A', 'B', 'C', 'A', 'B', 'A', 'C'];
  syms.forEach((c, i) => {
    const lit = i >= 1 && i <= 5;
    const x = 8 + i * 26;
    out.push(el('rect', { x, y: 64, width: 22, height: 34, rx: 6, fill: lit ? GOLD : [PINK, SKY, TEAL][i % 3], stroke: lit ? '#fff' : INK, 'stroke-width': lit ? 3 : 2 }));
    const t = el('text', { x: x + 11, y: 86, 'text-anchor': 'middle', fill: INK, 'font-size': 15, 'font-weight': 800 });
    t.textContent = c;
    out.push(t);
  });
  out.push(el('path', { d: 'M34 56 Q100 22 166 56', fill: 'none', stroke: GOLD, 'stroke-width': 3, 'stroke-linecap': 'round', 'stroke-dasharray': '2 7' }));
  out.push(el('line', { x1: 100, y1: 30, x2: 100, y2: 58, stroke: '#fff', 'stroke-width': 2.5, 'stroke-linecap': 'round', opacity: 0.8 }));
  return frame('mirror', ...out);
};

export const artLadderClimb = () => {
  // five rails, six levels of rungs (one rung per level, never two side by side), and a gold path walked down from the left rail
  const out = [];
  const X = (i) => 28 + i * 36;
  const LY = (l) => 48 + l * 16;
  const gaps = [0, 2, 1, 3, 0, 2]; // the rung on each level joins rail g to rail g + 1
  for (let i = 0; i < 5; i++) out.push(el('line', { x1: X(i), y1: 34, x2: X(i), y2: 138, stroke: 'rgba(255,255,255,0.55)', 'stroke-width': 4, 'stroke-linecap': 'round' }));
  gaps.forEach((g, l) => out.push(el('line', { x1: X(g), y1: LY(l), x2: X(g + 1), y2: LY(l), stroke: SKY, 'stroke-width': 5, 'stroke-linecap': 'round' })));
  // the marker starts on rail 0 and crosses at every rung that touches its rail
  let c = 0;
  const pts = [[X(0), 34]];
  gaps.forEach((g, l) => {
    pts.push([X(c), LY(l)]);
    if (g === c) c = g + 1; else if (g + 1 === c) c = g;
    pts.push([X(c), LY(l)]);
  });
  pts.push([X(c), 138]);
  out.push(el('polyline', { points: pts.map(([x, y]) => `${x},${y}`).join(' '), fill: 'none', stroke: GOLD, 'stroke-width': 5, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }));
  out.push(el('circle', { cx: X(c), cy: 138, r: 8, fill: GOLD, stroke: INK, 'stroke-width': 2 }));
  return frame('ladder', ...out);
};

export const artChainReact = () => {
  // a row of eight tiles: the middle three popping gold, the rest closing in around them
  const out = [];
  const syms = ['A', 'B', 'B', 'B', 'A', 'A', 'C', 'C'];
  syms.forEach((c, i) => {
    const lit = i >= 1 && i <= 3;
    const x = 8 + i * 23;
    out.push(el('rect', { x, y: lit ? 52 : 60, width: 20, height: 30, rx: 5, fill: lit ? GOLD : [PINK, SKY, TEAL][c === 'A' ? 0 : c === 'B' ? 1 : 2], stroke: lit ? '#fff' : INK, 'stroke-width': lit ? 3 : 2 }));
    const t = el('text', { x: x + 10, y: (lit ? 52 : 60) + 21, 'text-anchor': 'middle', fill: INK, 'font-size': 14, 'font-weight': 800 });
    t.textContent = c;
    out.push(t);
  });
  [[40, 40], [100, 34], [160, 40]].forEach(([x, y]) => out.push(el('path', { d: `M${x} ${y} l4 -10 l4 10 l-8 -6 l8 0 z`, fill: GOLD })));
  out.push(el('path', { d: 'M52 108 q30 22 62 0', fill: 'none', stroke: '#fff', 'stroke-width': 3, 'stroke-linecap': 'round', opacity: 0.8 }));
  return frame('chain', ...out);
};

export const artWaterJugs = () => {
  // a short 3-unit jug and a tall 5-unit jug, part full, with a pour arrow between them
  const out = [];
  const U = 15, BASE = 118;
  const jug = (x, cap, lvl, fill) => {
    out.push(el('rect', { x: x + 2, y: BASE - lvl * U, width: 46, height: lvl * U, fill }));
    out.push(el('path', { d: `M${x} ${BASE - cap * U} V${BASE} H${x + 50} V${BASE - cap * U}`, fill: 'none', stroke: '#fff', 'stroke-width': 4, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }));
  };
  jug(34, 3, 3, SKY);
  jug(116, 5, 2, TEAL);
  out.push(el('path', { d: 'M92 46 q10 -16 22 0', fill: 'none', stroke: GOLD, 'stroke-width': 4, 'stroke-linecap': 'round' }));
  out.push(el('path', { d: 'M110 40 l6 8 l-10 2 z', fill: GOLD }));
  return frame('jugs', ...out);
};

export const artBitFlip = () => {
  // a 3x3 grid of lights, a plus-shaped group lit gold around the middle
  const out = [];
  const on = new Set([1, 3, 4, 5, 7]);
  for (let i = 0; i < 9; i++) {
    const x = 50 + (i % 3) * 32, y = 24 + Math.floor(i / 3) * 32;
    out.push(el('rect', { x, y, width: 28, height: 28, rx: 7, fill: on.has(i) ? GOLD : 'rgba(255,255,255,0.12)', stroke: on.has(i) ? '#fff' : 'rgba(255,255,255,0.4)', 'stroke-width': on.has(i) ? 3 : 2 }));
  }
  out.push(el('circle', { cx: 100, cy: 70, r: 6, fill: INK }));
  return frame('flip', ...out);
};

export const artStableMatch = () => {
  // three people on each side joined by gold pairing lines
  const out = [];
  const Y = (i) => 34 + i * 34;
  const LX = 55; // the left column sits 3 units right of the old 52, clear of the BOOSTED pill (art lane, 2026-12-10)
  [[0, 1], [1, 0], [2, 2]].forEach(([a, b]) => out.push(el('line', { x1: LX, y1: Y(a), x2: 148, y2: Y(b), stroke: GOLD, 'stroke-width': 6, 'stroke-linecap': 'round' })));
  [[0, 0], [1, 2], [2, 1]].forEach(([a, b]) => out.push(el('line', { x1: LX, y1: Y(a), x2: 148, y2: Y(b), stroke: 'rgba(255,255,255,0.4)', 'stroke-width': 2.5, 'stroke-linecap': 'round' })));
  for (let i = 0; i < 3; i++) {
    out.push(el('circle', { cx: LX, cy: Y(i), r: 12, fill: [GOLD, TEAL, SKY][i], stroke: INK, 'stroke-width': 2 }));
    out.push(el('circle', { cx: 148, cy: Y(i), r: 12, fill: [PINK, PEACH, '#fffdf6'][i], stroke: INK, 'stroke-width': 2 }));
    const a = el('text', { x: LX, y: Y(i) + 5, 'text-anchor': 'middle', fill: INK, 'font-size': 14, 'font-weight': 800 }); a.textContent = 'ABC'[i]; out.push(a);
    const b = el('text', { x: 148, y: Y(i) + 5, 'text-anchor': 'middle', fill: INK, 'font-size': 14, 'font-weight': 800 }); b.textContent = 'XYZ'[i]; out.push(b);
  }
  return frame('match', ...out);
};

export const artParkingLot = () => {
  // a street of six spots, four filled with colored cars, a gap, and a car driving on past the end
  const out = [];
  out.push(el('rect', { x: 8, y: 52, width: 184, height: 52, rx: 8, fill: '#3a3646', stroke: 'rgba(255,255,255,0.45)', 'stroke-width': 3, 'stroke-dasharray': '6 5' }));
  const cols = [GOLD, TEAL, SKY, PINK, PEACH, '#fffdf6'];
  for (let i = 0; i < 6; i++) {
    const x = 14 + i * 30;
    const full = i !== 3 && i !== 5;
    out.push(el('rect', { x, y: 58, width: 24, height: 40, rx: 6, fill: full ? cols[i] : 'rgba(255,255,255,0.1)', stroke: full ? INK : 'rgba(255,255,255,0.35)', 'stroke-width': 2 }));
    if (full) { const t = el('text', { x: x + 12, y: 84, 'text-anchor': 'middle', fill: INK, 'font-size': 15, 'font-weight': 800 }); t.textContent = String(i + 1); out.push(t); }
  }
  out.push(el('path', { d: 'M20 40 H176 l-8 -8 m8 8 l-8 8', fill: 'none', stroke: GOLD, 'stroke-width': 4, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }));
  return frame('park', ...out);
};

export const artLongestClimb = () => {
  // nine numbered tiles, a rising run lit gold
  const out = [];
  const row = [3, 1, 4, 2, 6, 5, 8, 7, 9];
  const lit = new Set([1, 3, 4, 6, 8]);
  row.forEach((v, i) => {
    const x = 6 + i * 21;
    out.push(el('rect', { x, y: lit.has(i) ? 58 - v * 2 : 64, width: 18, height: 30, rx: 5, fill: lit.has(i) ? GOLD : [PINK, SKY, TEAL][i % 3], stroke: lit.has(i) ? '#fff' : INK, 'stroke-width': lit.has(i) ? 3 : 2 }));
    const t = el('text', { x: x + 9, y: (lit.has(i) ? 58 - v * 2 : 64) + 21, 'text-anchor': 'middle', fill: INK, 'font-size': 14, 'font-weight': 800 });
    t.textContent = String(v);
    out.push(t);
  });
  return frame('climb', ...out);
};

export const artCoinTowers = () => {
  // the goal of Bulgarian solitaire on six coins: a staircase of stacks 3-2-1 (six coins, three piles), no more
  const out = [];
  const stack = (x, n, hl) => { for (let k = 0; k < n; k++) out.push(el('ellipse', { cx: x, cy: 118 - k * 14, rx: 17, ry: 7, fill: hl ? GOLD : '#c99a45', stroke: INK, 'stroke-width': 2 })); };
  stack(60, 3, true); stack(100, 2, true); stack(140, 1, true);
  out.push(el('path', { d: 'M24 128 H176', stroke: '#fff', 'stroke-width': 3, 'stroke-linecap': 'round', opacity: 0.7 }));
  return frame('coins', ...out);
};

export const artBridgeHands = () => {
  // a fan of five cards with suit marks, three of one suit
  const out = [];
  const marks = ['♠', '♥', '♠', '♦', '♠'];
  marks.forEach((m, i) => {
    const x = 18 + i * 32;
    out.push(el('rect', { x, y: 46 + Math.abs(i - 2) * 4, width: 28, height: 44, rx: 6, fill: '#fffdf6', stroke: i % 2 === 0 ? GOLD : INK, 'stroke-width': i % 2 === 0 ? 3.5 : 2 }));
    const t = el('text', { x: x + 14, y: 76 + Math.abs(i - 2) * 4, 'text-anchor': 'middle', fill: m === '♥' || m === '♦' ? '#c4283c' : INK, 'font-size': 24, 'font-weight': 800 });
    t.textContent = m;
    out.push(t);
  });
  return frame('hand', ...out);
};

export const artRopeKnots = () => {
  // seven ropes, each tied between two of fourteen ends set around a ring
  const out = [];
  const ends = [];
  for (let k = 0; k < 14; k++) {
    const a = (k / 14) * Math.PI * 2 - Math.PI / 2;
    ends.push([100 + Math.cos(a) * 72, 75 + Math.sin(a) * 56]);
  }
  const cols = [GOLD, TEAL, PINK, PEACH, SKY, GOLD, TEAL];
  for (let i = 0; i < 7; i++) {
    const [ax, ay] = ends[2 * i], [bx, by] = ends[(2 * i + 5) % 14];
    out.push(el('path', { d: `M${ax.toFixed(1)} ${ay.toFixed(1)} Q100 75 ${bx.toFixed(1)} ${by.toFixed(1)}`, fill: 'none', stroke: cols[i], 'stroke-width': 4, 'stroke-linecap': 'round' }));
  }
  ends.forEach(([x, y]) => out.push(el('circle', { cx: x.toFixed(1), cy: y.toFixed(1), r: 3.5, fill: '#fff', stroke: INK, 'stroke-width': 2 })));
  return frame('rope', ...out);
};

export const artLanternRow = () => {
  // twelve lanterns on a string, lit gold at the two ends, a dark run in the middle
  const out = [];
  out.push(el('path', { d: 'M8 40 Q100 20 192 40', fill: 'none', stroke: 'rgba(255,255,255,0.55)', 'stroke-width': 3, 'stroke-linecap': 'round' }));
  const on = [1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1];
  on.forEach((v, i) => {
    const x = 16 + i * 14, y = 52 + Math.sin(i / 11 * Math.PI) * -6;
    out.push(el('rect', { x, y, width: 11, height: 30, rx: 5, fill: v ? GOLD : 'rgba(255,255,255,0.1)', stroke: v ? '#fff' : SKY, 'stroke-width': 3, 'stroke-dasharray': v ? '' : '4 3' }));
  });
  return frame('lantern', ...out);
};

export const artElevatorStops = () => {
  // eight floors as a row of doors, three of them lit gold where the lift stops, small rider dots on the others
  const out = [];
  const stops = new Set([1, 4, 6]);
  for (let i = 0; i < 8; i++) {
    const x = 10 + i * 23;
    out.push(el('rect', { x, y: 40, width: 19, height: 62, rx: 5, fill: stops.has(i) ? GOLD : 'rgba(255,255,255,0.1)', stroke: stops.has(i) ? '#fff' : 'rgba(255,255,255,0.4)', 'stroke-width': stops.has(i) ? 3 : 2 }));
    const t = el('text', { x: x + 9.5, y: 58, 'text-anchor': 'middle', fill: stops.has(i) ? INK : '#fff', 'font-size': 13, 'font-weight': 800 });
    t.textContent = String(i + 1);
    out.push(t);
  }
  out.push(el('path', { d: 'M20 28 L100 28 M92 20 L102 28 L92 36', fill: 'none', stroke: SKY, 'stroke-width': 3.5, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }));
  return frame('lift', ...out);
};

export const artTileSpiral = () => {
  // a 3x3 board of tiles with a gold spiral path through them
  const out = [];
  const cols = [PINK, SKY, TEAL, PEACH, '#fffdf6', PINK, SKY, TEAL, GOLD];
  for (let i = 0; i < 9; i++) {
    const x = 56 + (i % 3) * 30, y = 24 + Math.floor(i / 3) * 30;
    out.push(el('rect', { x, y, width: 26, height: 26, rx: 6, fill: cols[i], stroke: INK, 'stroke-width': 2 }));
  }
  const c = (i) => [69 + (i % 3) * 30, 37 + Math.floor(i / 3) * 30];
  const pts = [0, 1, 2, 5, 8, 7, 6, 3, 4].map((i) => c(i).join(',')).join(' ');
  out.push(el('polyline', { points: pts, fill: 'none', stroke: GOLD, 'stroke-width': 5, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }));
  out.push(el('circle', { cx: c(4)[0], cy: c(4)[1], r: 6, fill: GOLD, stroke: INK, 'stroke-width': 2 }));
  return frame('spiral', ...out);
};

export const artDominoLinks = () => {
  // five dominoes in a row (the game deals five), each half two-tone, the touching ends matching (gold links) between the first three
  const out = [];
  const cols = [[PINK, SKY], [SKY, TEAL], [TEAL, GOLD], [PEACH, PINK], [SKY, GOLD]];
  cols.forEach(([a, b], i) => {
    const x = 10 + i * 36;
    out.push(el('rect', { x, y: 62, width: 17, height: 22, rx: 5, fill: a, stroke: INK, 'stroke-width': 2 }));
    out.push(el('rect', { x: x + 17, y: 62, width: 9, height: 22, rx: 4, fill: b, stroke: INK, 'stroke-width': 2 }));
    if (i < 2) out.push(el('path', { d: `M${x + 26} 73 h10`, stroke: GOLD, 'stroke-width': 4, 'stroke-linecap': 'round' }));
  });
  return frame('dlinks', ...out);
};

export const artSeatingChart = () => {
  // a row of ten seats colored by couple, two neighboring couples outlined gold
  const out = [];
  const cols = [PINK, PINK, SKY, TEAL, TEAL, PEACH, GOLD, SKY, GOLD, PEACH];
  const pair = new Set([0, 1, 3, 4]);
  cols.forEach((c, i) => {
    const x = 6 + i * 19;
    out.push(el('rect', { x, y: 60, width: 16, height: 30, rx: 5, fill: c, stroke: pair.has(i) ? GOLD : INK, 'stroke-width': pair.has(i) ? 3.5 : 2 }));
  });
  out.push(el('path', { d: 'M12 50 q10 -16 20 0 M63 50 q10 -16 20 0', fill: 'none', stroke: GOLD, 'stroke-width': 3, 'stroke-linecap': 'round' }));
  return frame('seats', ...out);
};

export const artWeighingScale = () => {
  // a tilted beam on a post with two pans holding numbered weights, the right pan lower
  const out = [];
  out.push(el('rect', { x: 96, y: 52, width: 8, height: 62, rx: 3, fill: 'rgba(255,255,255,0.6)' }));
  out.push(el('rect', { x: 70, y: 112, width: 60, height: 8, rx: 4, fill: 'rgba(255,255,255,0.6)' }));
  out.push(el('line', { x1: 40, y1: 42, x2: 160, y2: 62, stroke: GOLD, 'stroke-width': 8, 'stroke-linecap': 'round' }));
  out.push(el('path', { d: 'M20 62 Q42 92 64 62 Z', fill: 'rgba(255,255,255,0.12)', stroke: '#fff', 'stroke-width': 3, 'stroke-linejoin': 'round' }));
  out.push(el('path', { d: 'M136 82 Q158 112 180 82 Z', fill: 'rgba(255,255,255,0.12)', stroke: '#fff', 'stroke-width': 3, 'stroke-linejoin': 'round' }));
  [[30, 56, TEAL], [46, 56, SKY], [138, 76, PEACH], [154, 76, PINK], [170, 76, GOLD]].forEach(([x, y, c]) => out.push(el('rect', { x, y, width: 12, height: 12, rx: 3, fill: c, stroke: INK, 'stroke-width': 2 })));
  return frame('scale', ...out);
};

export const artBeadString = () => {
  // twelve beads in a ring, alternating colors in a repeating pattern, a gold mirror axis through the middle
  const out = [];
  out.push(el('circle', { cx: 100, cy: 74, r: 46, fill: 'none', stroke: 'rgba(255,255,255,0.35)', 'stroke-width': 3 }));
  out.push(el('line', { x1: 100, y1: 16, x2: 100, y2: 132, stroke: GOLD, 'stroke-width': 3, 'stroke-linecap': 'round', opacity: 0.8 }));
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6;
    out.push(el('circle', { cx: 100 + 46 * Math.sin(a), cy: 74 - 46 * Math.cos(a), r: 8, fill: [0, 3, 6, 9].includes(i) ? SKY : PINK, stroke: INK, 'stroke-width': 2 }));
  }
  return frame('beads', ...out);
};

export const artTightrope = () => {
  // a rope of seven cells with a gold marker near one end and arrows for the steps taken
  const out = [];
  for (let i = 0; i < 7; i++) {
    const x = 10 + i * 26;
    const edge = i === 0 || i === 6;
    out.push(el('rect', { x, y: 62, width: 22, height: 34, rx: 6, fill: edge ? 'rgba(255,139,149,0.35)' : 'rgba(255,255,255,0.12)', stroke: edge ? '#ff8b95' : 'rgba(255,255,255,0.4)', 'stroke-width': 2.5 }));
  }
  out.push(el('circle', { cx: 10 + 5 * 26 + 11, cy: 79, r: 9, fill: GOLD, stroke: INK, 'stroke-width': 2.5 }));
  out.push(el('path', { d: 'M24 44 H140 M132 36 L142 44 L132 52', fill: 'none', stroke: SKY, 'stroke-width': 4, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }));
  return frame('tightrope', ...out);
};

export const artRollingDie = () => {
  // a die showing a 5 on top with a curved arrow for the roll and two pale trail dice behind it
  const out = [];
  [[24, 86, 0.35], [58, 70, 0.55]].forEach(([x, y, o]) => out.push(el('rect', { x, y, width: 34, height: 34, rx: 8, fill: '#fffdf6', stroke: INK, 'stroke-width': 2.5, opacity: o })));
  out.push(el('rect', { x: 104, y: 44, width: 60, height: 60, rx: 12, fill: '#fffdf6', stroke: INK, 'stroke-width': 3 }));
  [[120, 60], [148, 60], [134, 74], [120, 88], [148, 88]].forEach(([cx, cy]) => out.push(el('circle', { cx, cy, r: 5.5, fill: INK })));
  out.push(el('path', { d: 'M30 56 Q70 22 104 40 M96 28 L106 41 L92 46', fill: 'none', stroke: GOLD, 'stroke-width': 4, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }));
  return frame('rolldie', ...out);
};

export const artTugOfWar = () => {
  // a rope with a gold flag pulled towards the red end, blue pullers on the left and red on the right
  const out = [];
  out.push(el('line', { x1: 14, y1: 80, x2: 186, y2: 80, stroke: '#e8d8b0', 'stroke-width': 7, 'stroke-linecap': 'round' }));
  out.push(el('line', { x1: 100, y1: 62, x2: 100, y2: 98, stroke: 'rgba(255,255,255,0.7)', 'stroke-width': 3, 'stroke-linecap': 'round' }));
  [[30, '#6f9bff'], [52, '#6f9bff']].forEach(([x, c]) => out.push(el('circle', { cx: x, cy: 66, r: 9, fill: c, stroke: INK, 'stroke-width': 2.5 })));
  [[148, '#ff7a88'], [170, '#ff7a88']].forEach(([x, c]) => out.push(el('circle', { cx: x, cy: 66, r: 9, fill: c, stroke: INK, 'stroke-width': 2.5 })));
  out.push(el('path', { d: 'M122 80 V52 L146 60 L122 68', fill: GOLD, stroke: INK, 'stroke-width': 2.5, 'stroke-linejoin': 'round' }));
  return frame('tug', ...out);
};

export const artHatCheck = () => {
  // a row of hooks with colored hats, three of them hung back on the hook above their own tag (outlined gold)
  const out = [];
  const cols = [PINK, SKY, TEAL, PEACH, GOLD, '#fffdf6', PINK];
  cols.forEach((c, i) => {
    const x = 16 + i * 25;
    const right = i === 1 || i === 4 || i === 5;
    out.push(el('rect', { x: x - 2, y: 84, width: 22, height: 24, rx: 5, fill: 'rgba(255,255,255,0.1)', stroke: right ? GOLD : 'rgba(255,255,255,0.4)', 'stroke-width': right ? 3.5 : 2 }));
    out.push(el('path', { d: `M${x - 3} 70 q12 -26 24 0 z`, fill: c, stroke: INK, 'stroke-width': 2.5, 'stroke-linejoin': 'round' }));
    out.push(el('rect', { x: x - 6, y: 68, width: 30, height: 6, rx: 3, fill: c, stroke: INK, 'stroke-width': 2.5 }));
  });
  return frame('hats', ...out);
};

export const artDiceHands = () => {
  // five dice in a row showing 4 4 4 2 2 (a full house), the matching dice outlined gold
  const out = [];
  const faces = [4, 2, 4, 2, 4];
  const dots = { 2: [[0.28, 0.28], [0.72, 0.72]], 4: [[0.28, 0.28], [0.72, 0.28], [0.28, 0.72], [0.72, 0.72]] };
  faces.forEach((f, i) => {
    const x = 8 + i * 37;
    out.push(el('rect', { x, y: 56, width: 32, height: 32, rx: 7, fill: '#fffdf6', stroke: GOLD, 'stroke-width': 3.5 }));
    dots[f].forEach(([dx, dy]) => out.push(el('circle', { cx: x + dx * 32, cy: 56 + dy * 32, r: 3.6, fill: INK })));
  });
  return frame('dicehand', ...out);
};

export const artOddOne = () => {
  // five dice, 3 3 5 5 and one lone 1: the odd one is outlined gold
  const out = [];
  const faces = [3, 5, 1, 3, 5];
  const dots = { 1: [[0.5, 0.5]], 3: [[0.26, 0.26], [0.5, 0.5], [0.74, 0.74]], 5: [[0.26, 0.26], [0.74, 0.26], [0.5, 0.5], [0.26, 0.74], [0.74, 0.74]] };
  faces.forEach((f, i) => {
    const x = 8 + i * 37;
    out.push(el('rect', { x, y: 56, width: 32, height: 32, rx: 7, fill: '#fffdf6', stroke: i === 2 ? GOLD : '#7a6a90', 'stroke-width': i === 2 ? 4 : 2 }));
    dots[f].forEach(([dx, dy]) => out.push(el('circle', { cx: x + dx * 32, cy: 56 + dy * 32, r: 3.6, fill: INK })));
  });
  return frame('oddone', ...out);
};

export const artCouponDice = () => {
  // four dice showing 2 2 5 6: three different faces, the pair outlined gold
  const out = [];
  const faces = [2, 2, 5, 6];
  const dots = { 2: [[0.28, 0.28], [0.72, 0.72]], 5: [[0.26, 0.26], [0.74, 0.26], [0.5, 0.5], [0.26, 0.74], [0.74, 0.74]], 6: [[0.28, 0.24], [0.72, 0.24], [0.28, 0.5], [0.72, 0.5], [0.28, 0.76], [0.72, 0.76]] };
  faces.forEach((f, i) => {
    const x = 14 + i * 46;
    out.push(el('rect', { x, y: 54, width: 38, height: 38, rx: 8, fill: '#fffdf6', stroke: i < 2 ? GOLD : '#7a6a90', 'stroke-width': i < 2 ? 4 : 2 }));
    dots[f].forEach(([dx, dy]) => out.push(el('circle', { cx: x + dx * 38, cy: 54 + dy * 38, r: 4, fill: INK })));
  });
  return frame('coupon', ...out);
};

export const artDiceClimb = () => {
  // five dice rising 1 2 4 5 then a drop to 3: the climb is outlined gold
  const out = [];
  const faces = [1, 2, 4, 5, 3];
  const dots = { 1: [[0.5, 0.5]], 2: [[0.28, 0.28], [0.72, 0.72]], 3: [[0.26, 0.26], [0.5, 0.5], [0.74, 0.74]], 4: [[0.28, 0.28], [0.72, 0.28], [0.28, 0.72], [0.72, 0.72]], 5: [[0.26, 0.26], [0.74, 0.26], [0.5, 0.5], [0.26, 0.74], [0.74, 0.74]] };
  faces.forEach((f, i) => {
    const x = 8 + i * 37;
    const y = 82 - i * 8 - (i === 4 ? -24 : 0);
    out.push(el('rect', { x, y: y - 26, width: 32, height: 32, rx: 7, fill: '#fffdf6', stroke: i < 4 ? GOLD : '#7a6a90', 'stroke-width': i < 4 ? 4 : 2 }));
    dots[f].forEach(([dx, dy]) => out.push(el('circle', { cx: x + dx * 32, cy: y - 26 + dy * 32, r: 3.6, fill: INK })));
  });
  return frame('diceclimb', ...out);
};

export const artMailboxMix = () => {
  // six mailboxes in a row with letters; three of them (a loop) outlined gold
  const out = [];
  const L = ['C', 'A', 'B', 'E', 'F', 'D'];
  L.forEach((ch, i) => {
    const x = 6 + i * 31;
    out.push(el('rect', { x, y: 56, width: 27, height: 34, rx: 6, fill: '#e9edf5', stroke: i < 3 ? GOLD : '#7a8aa0', 'stroke-width': i < 3 ? 4 : 2 }));
    out.push(el('rect', { x: x + 5, y: 62, width: 17, height: 4, rx: 2, fill: INK }));
    out.push(el('text', { x: x + 13.5, y: 82, 'text-anchor': 'middle', 'font-size': 14, 'font-weight': 800, fill: INK }, ch));
  });
  return frame('mailbox', ...out);
};

export const artPairingDice = () => {
  // six dice showing 2 2 5 5 3 6: two pairs outlined gold
  const out = [];
  const faces = [2, 5, 3, 2, 6, 5];
  const dots = { 2: [[0.28, 0.28], [0.72, 0.72]], 3: [[0.26, 0.26], [0.5, 0.5], [0.74, 0.74]], 5: [[0.26, 0.26], [0.74, 0.26], [0.5, 0.5], [0.26, 0.74], [0.74, 0.74]], 6: [[0.28, 0.24], [0.72, 0.24], [0.28, 0.5], [0.72, 0.5], [0.28, 0.76], [0.72, 0.76]] };
  faces.forEach((f, i) => {
    const x = 7 + (i % 3) * 39;
    const y = 36 + Math.floor(i / 3) * 40;
    const paired = f === 2 || f === 5;
    out.push(el('rect', { x, y, width: 34, height: 34, rx: 7, fill: '#fffdf6', stroke: paired ? GOLD : '#7a6a90', 'stroke-width': paired ? 4 : 2 }));
    dots[f].forEach(([dx, dy]) => out.push(el('circle', { cx: x + dx * 34, cy: y + dy * 34, r: 3.8, fill: INK })));
  });
  return frame('pairdice', ...out);
};

export const artLowDrop = () => {
  // five dice 4 6 2 5 3: the lowest (the 2) outlined gold
  const out = [];
  const faces = [4, 6, 2, 5, 3];
  const dots = { 2: [[0.28, 0.28], [0.72, 0.72]], 3: [[0.26, 0.26], [0.5, 0.5], [0.74, 0.74]], 4: [[0.28, 0.28], [0.72, 0.28], [0.28, 0.72], [0.72, 0.72]], 5: [[0.26, 0.26], [0.74, 0.26], [0.5, 0.5], [0.26, 0.74], [0.74, 0.74]], 6: [[0.28, 0.24], [0.72, 0.24], [0.28, 0.5], [0.72, 0.5], [0.28, 0.76], [0.72, 0.76]] };
  faces.forEach((f, i) => {
    const x = 8 + i * 37;
    const low = i === 2;
    out.push(el('rect', { x, y: low ? 66 : 50, width: 32, height: 32, rx: 7, fill: '#fffdf6', stroke: low ? GOLD : '#7a6a90', 'stroke-width': low ? 4 : 2 }));
    dots[f].forEach(([dx, dy]) => out.push(el('circle', { cx: x + dx * 32, cy: (low ? 66 : 50) + dy * 32, r: 3.6, fill: INK })));
  });
  return frame('lowdrop', ...out);
};

export const artRunDice = () => {
  // five dice 3 6 6 6 2: the run of three sixes is outlined gold
  const out = [];
  const faces = [3, 6, 6, 6, 2];
  const dots = { 2: [[0.28, 0.28], [0.72, 0.72]], 3: [[0.26, 0.26], [0.5, 0.5], [0.74, 0.74]], 6: [[0.28, 0.24], [0.72, 0.24], [0.28, 0.5], [0.72, 0.5], [0.28, 0.76], [0.72, 0.76]] };
  faces.forEach((f, i) => {
    const x = 8 + i * 37;
    const run = i >= 1 && i <= 3;
    out.push(el('rect', { x, y: 56, width: 32, height: 32, rx: 7, fill: '#fffdf6', stroke: run ? GOLD : '#7a6a90', 'stroke-width': run ? 4 : 2 }));
    dots[f].forEach(([dx, dy]) => out.push(el('circle', { cx: x + dx * 32, cy: 56 + dy * 32, r: 3.6, fill: INK })));
  });
  return frame('rundice', ...out);
};

export const artMirrorDice = () => {
  // six dice 4 1 5 3 1 4 folded in the middle: the outer 4s and the 1s match, outlined gold
  const out = [];
  const faces = [4, 1, 5, 3, 1, 4];
  const dots = { 1: [[0.5, 0.5]], 3: [[0.26, 0.26], [0.5, 0.5], [0.74, 0.74]], 4: [[0.28, 0.28], [0.72, 0.28], [0.28, 0.72], [0.72, 0.72]], 5: [[0.26, 0.26], [0.74, 0.26], [0.5, 0.5], [0.26, 0.74], [0.74, 0.74]] };
  faces.forEach((f, i) => {
    const x = 6 + i * 31;
    const m = i === 0 || i === 5 || i === 1 || i === 4;
    out.push(el('rect', { x, y: 58, width: 27, height: 27, rx: 6, fill: '#fffdf6', stroke: m ? GOLD : '#7a6a90', 'stroke-width': m ? 3.5 : 2 }));
    dots[f].forEach(([dx, dy]) => out.push(el('circle', { cx: x + dx * 27, cy: 58 + dy * 27, r: 3, fill: INK })));
  });
  out.push(el('path', { d: 'M80 44 L80 98', stroke: GOLD, 'stroke-width': 2, 'stroke-dasharray': '4 3', fill: 'none' }));
  return frame('mirrordice', ...out);
};

export const artSumEdge = () => {
  // three dice 6 6 5 (sum 17, an edge sum), all outlined gold
  const out = [];
  const faces = [6, 6, 5];
  const dots = { 5: [[0.26, 0.26], [0.74, 0.26], [0.5, 0.5], [0.26, 0.74], [0.74, 0.74]], 6: [[0.28, 0.24], [0.72, 0.24], [0.28, 0.5], [0.72, 0.5], [0.28, 0.76], [0.72, 0.76]] };
  faces.forEach((f, i) => {
    const x = 12 + i * 50;
    out.push(el('rect', { x, y: 50, width: 42, height: 42, rx: 8, fill: '#fffdf6', stroke: GOLD, 'stroke-width': 4 }));
    dots[f].forEach(([dx, dy]) => out.push(el('circle', { cx: x + dx * 42, cy: 50 + dy * 42, r: 4.2, fill: INK })));
  });
  return frame('sumedge', ...out);
};

export const artGapDice = () => {
  // four dice in order 1 2 2 6: the biggest gap sits between the 2 and the 6, both outlined gold
  const out = [];
  const faces = [1, 2, 2, 6];
  const dots = { 1: [[0.5, 0.5]], 2: [[0.28, 0.28], [0.72, 0.72]], 6: [[0.28, 0.24], [0.72, 0.24], [0.28, 0.5], [0.72, 0.5], [0.28, 0.76], [0.72, 0.76]] };
  faces.forEach((f, i) => {
    const x = 12 + i * 46 + (i === 3 ? 10 : 0);
    const gold = i >= 1;
    out.push(el('rect', { x, y: 54, width: 36, height: 36, rx: 8, fill: '#fffdf6', stroke: gold ? GOLD : '#7a6a90', 'stroke-width': gold ? 4 : 2 }));
    dots[f].forEach(([dx, dy]) => out.push(el('circle', { cx: x + dx * 36, cy: 54 + dy * 36, r: 3.8, fill: INK })));
  });
  return frame('gapdice', ...out);
};

export const artSpreadDice = () => {
  // four dice 1 3 4 6: the lowest and highest outlined gold, a bracket between them
  const out = [];
  const faces = [1, 3, 4, 6];
  const dots = { 1: [[0.5, 0.5]], 3: [[0.26, 0.26], [0.5, 0.5], [0.74, 0.74]], 4: [[0.28, 0.28], [0.72, 0.28], [0.28, 0.72], [0.72, 0.72]], 6: [[0.28, 0.24], [0.72, 0.24], [0.28, 0.5], [0.72, 0.5], [0.28, 0.76], [0.72, 0.76]] };
  faces.forEach((f, i) => {
    const x = 12 + i * 46;
    const edge = i === 0 || i === 3;
    out.push(el('rect', { x, y: 50, width: 36, height: 36, rx: 8, fill: '#fffdf6', stroke: edge ? GOLD : '#7a6a90', 'stroke-width': edge ? 4 : 2 }));
    dots[f].forEach(([dx, dy]) => out.push(el('circle', { cx: x + dx * 36, cy: 50 + dy * 36, r: 3.8, fill: INK })));
  });
  out.push(el('path', { d: 'M30 98 L30 104 L148 104 L148 98', stroke: GOLD, 'stroke-width': 3, fill: 'none' }));
  return frame('spreaddice', ...out);
};

export const artEvenOddSplit = () => {
  // six dice 2 4 6 1 3 5: the even dice outlined gold
  const out = [];
  const faces = [2, 4, 6, 1, 3, 5];
  const dots = { 1: [[0.5, 0.5]], 2: [[0.28, 0.28], [0.72, 0.72]], 3: [[0.26, 0.26], [0.5, 0.5], [0.74, 0.74]], 4: [[0.28, 0.28], [0.72, 0.28], [0.28, 0.72], [0.72, 0.72]], 5: [[0.26, 0.26], [0.74, 0.26], [0.5, 0.5], [0.26, 0.74], [0.74, 0.74]], 6: [[0.28, 0.24], [0.72, 0.24], [0.28, 0.5], [0.72, 0.5], [0.28, 0.76], [0.72, 0.76]] };
  faces.forEach((f, i) => {
    const x = 7 + (i % 3) * 39;
    const y = 36 + Math.floor(i / 3) * 40;
    const even = f % 2 === 0;
    out.push(el('rect', { x, y, width: 34, height: 34, rx: 7, fill: '#fffdf6', stroke: even ? GOLD : '#7a6a90', 'stroke-width': even ? 4 : 2 }));
    dots[f].forEach(([dx, dy]) => out.push(el('circle', { cx: x + dx * 34, cy: y + dy * 34, r: 3.8, fill: INK })));
  });
  return frame('evenodd', ...out);
};

export const artSecondHigh = () => {
  // four dice 6 5 3 2 in falling order: the top two outlined gold
  const out = [];
  const faces = [6, 5, 3, 2];
  const dots = { 2: [[0.28, 0.28], [0.72, 0.72]], 3: [[0.26, 0.26], [0.5, 0.5], [0.74, 0.74]], 5: [[0.26, 0.26], [0.74, 0.26], [0.5, 0.5], [0.26, 0.74], [0.74, 0.74]], 6: [[0.28, 0.24], [0.72, 0.24], [0.28, 0.5], [0.72, 0.5], [0.28, 0.76], [0.72, 0.76]] };
  faces.forEach((f, i) => {
    const x = 12 + i * 46;
    const y = 44 + i * 6;
    const top = i < 2;
    out.push(el('rect', { x, y, width: 36, height: 36, rx: 8, fill: '#fffdf6', stroke: top ? GOLD : '#7a6a90', 'stroke-width': top ? 4 : 2 }));
    dots[f].forEach(([dx, dy]) => out.push(el('circle', { cx: x + dx * 36, cy: y + dy * 36, r: 3.8, fill: INK })));
  });
  return frame('secondhigh', ...out);
};

export const artDiceDifference = () => {
  // two dice 6 and 2 with a bracket between them for the difference
  const out = [];
  const faces = [6, 2];
  const dots = { 2: [[0.28, 0.28], [0.72, 0.72]], 6: [[0.28, 0.24], [0.72, 0.24], [0.28, 0.5], [0.72, 0.5], [0.28, 0.76], [0.72, 0.76]] };
  faces.forEach((f, i) => {
    const x = 22 + i * 62;
    out.push(el('rect', { x, y: 46, width: 46, height: 46, rx: 9, fill: '#fffdf6', stroke: GOLD, 'stroke-width': 4 }));
    dots[f].forEach(([dx, dy]) => out.push(el('circle', { cx: x + dx * 46, cy: 46 + dy * 46, r: 4.6, fill: INK })));
  });
  out.push(el('path', { d: 'M45 100 L45 106 L107 106 L107 100', stroke: GOLD, 'stroke-width': 3, fill: 'none' }));
  return frame('dicediff', ...out);
};

export const artHeadsRow = () => {
  // eight coins H T H H H T H T: the row of three heads outlined bright
  const out = [];
  const coins = ['H', 'T', 'H', 'H', 'H', 'T', 'H', 'T'];
  coins.forEach((c, i) => {
    const cx = 15 + i * 21;
    const run = i >= 2 && i <= 4;
    out.push(el('circle', { cx, cy: 70, r: 9, fill: c === 'H' ? '#f2c75c' : '#b9b2c9', stroke: run ? '#fff3c4' : INK, 'stroke-width': run ? 3.5 : 1.5 }));
    const t = el('text', { x: cx, y: 74, 'text-anchor': 'middle', 'font-size': 11, 'font-weight': 800, fill: INK });
    t.textContent = c;
    out.push(t);
  });
  return frame('headsrow', ...out);
};

export const artCardPair = () => {
  // five playing cards 2 2 5 6 6 with red diamonds and black clubs: the two pairs outlined gold
  const out = [];
  const cards = [[2, 0], [2, 1], [5, 1], [6, 0], [6, 1]];
  cards.forEach(([rank, color], i) => {
    const x = 7 + i * 34;
    const gold = rank === 2 || rank === 6;
    out.push(el('rect', { x, y: 46, width: 30, height: 44, rx: 6, fill: '#fffdf6', stroke: gold ? GOLD : '#7a6a90', 'stroke-width': gold ? 3.5 : 2 }));
    const r = el('text', { x: x + 15, y: 66, 'text-anchor': 'middle', 'font-size': 18, 'font-weight': 800, fill: color ? INK : '#b3202a' });
    r.textContent = String(rank);
    const s = el('text', { x: x + 15, y: 84, 'text-anchor': 'middle', 'font-size': 15, fill: color ? INK : '#b3202a' });
    s.textContent = color ? '\u2663' : '\u2666';
    out.push(r, s);
  });
  return frame('cardpair', ...out);
};

export const artLuckyPairs = () => {
  // three pairs of dice: 3+4 and 5+6 are lucky (7 and 11, outlined gold), 2+2 is not
  const out = [];
  const pairs = [[3, 4], [2, 2], [5, 6]];
  const dots = { 2: [[0.28, 0.28], [0.72, 0.72]], 3: [[0.26, 0.26], [0.5, 0.5], [0.74, 0.74]], 4: [[0.28, 0.28], [0.72, 0.28], [0.28, 0.72], [0.72, 0.72]], 5: [[0.26, 0.26], [0.74, 0.26], [0.5, 0.5], [0.26, 0.74], [0.74, 0.74]], 6: [[0.28, 0.24], [0.72, 0.24], [0.28, 0.5], [0.72, 0.5], [0.28, 0.76], [0.72, 0.76]] };
  pairs.forEach((pr, p) => {
    const lucky = pr[0] + pr[1] === 7 || pr[0] + pr[1] === 11;
    pr.forEach((f, k) => {
      const x = 8 + p * 52 + k * 23;
      out.push(el('rect', { x, y: 56, width: 21, height: 21, rx: 5, fill: '#fffdf6', stroke: lucky ? GOLD : '#7a6a90', 'stroke-width': lucky ? 3 : 1.5 }));
      dots[f].forEach(([dx, dy]) => out.push(el('circle', { cx: x + dx * 21, cy: 56 + dy * 21, r: 2.2, fill: INK })));
    });
  });
  return frame('luckypairs', ...out);
};

export const artDiceOrder = () => {
  // three dice 2 4 5 rising in order, all outlined gold
  const out = [];
  const faces = [2, 4, 5];
  const dots = { 2: [[0.28, 0.28], [0.72, 0.72]], 4: [[0.28, 0.28], [0.72, 0.28], [0.28, 0.72], [0.72, 0.72]], 5: [[0.26, 0.26], [0.74, 0.26], [0.5, 0.5], [0.26, 0.74], [0.74, 0.74]] };
  faces.forEach((f, i) => {
    const x = 12 + i * 50;
    const y = 72 - i * 10;
    out.push(el('rect', { x, y: y - 24, width: 42, height: 42, rx: 8, fill: '#fffdf6', stroke: GOLD, 'stroke-width': 4 }));
    dots[f].forEach(([dx, dy]) => out.push(el('circle', { cx: x + dx * 42, cy: y - 24 + dy * 42, r: 4.2, fill: INK })));
  });
  return frame('diceorder', ...out);
};

export const artLatticeWalk = () => {
  // a 6 by 6 grid with a walk of right and down steps from the top-left cell to an exit on the bottom row, the exit gold
  const out = [];
  const cell = 17, x0 = 21, y0 = 22;
  for (let r = 0; r < 6; r++) for (let c = 0; c < 6; c++) out.push(el('rect', { x: x0 + c * cell, y: y0 + r * cell, width: cell - 2, height: cell - 2, rx: 3, fill: 'rgba(255,255,255,0.12)', stroke: 'rgba(255,255,255,0.3)', 'stroke-width': 1 }));
  const path = [[0, 0], [0, 1], [1, 1], [1, 2], [2, 2], [3, 2], [3, 3], [4, 3], [5, 3]];
  const pts = path.map(([r, c]) => `${x0 + c * cell + (cell - 2) / 2},${y0 + r * cell + (cell - 2) / 2}`).join(' ');
  out.push(el('polyline', { points: pts, fill: 'none', stroke: '#fffdf6', 'stroke-width': 3, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }));
  out.push(el('rect', { x: x0 + 3 * cell, y: y0 + 5 * cell, width: cell - 2, height: cell - 2, rx: 3, fill: GOLD, stroke: '#fff3c4', 'stroke-width': 2 }));
  out.push(el('circle', { cx: x0 + (cell - 2) / 2, cy: y0 + (cell - 2) / 2, r: 4.5, fill: TEAL }));
  return frame('latticewalk', ...out);
};

export const artUrnDraw = () => {
  // an urn with six balls (three red, two blue, one gold) and three of them drawn out below it
  const out = [];
  out.push(el('path', { d: 'M52 34 Q52 22 66 22 L134 22 Q148 22 148 34 L142 82 Q140 92 128 92 L72 92 Q60 92 58 82 Z', fill: 'rgba(255,255,255,0.1)', stroke: '#b9b2c9', 'stroke-width': 3 }));
  const inside = [[78, 64, '#c0262d'], [100, 58, '#c0262d'], [122, 64, '#2f5fd0'], [88, 80, '#c0262d'], [112, 80, '#2f5fd0'], [100, 74, GOLD]];
  inside.forEach(([x, y, f]) => out.push(el('circle', { cx: x, cy: y, r: 9, fill: f, stroke: INK, 'stroke-width': 1.5 })));
  const drawn = [[60, 116, '#c0262d'], [100, 116, GOLD], [140, 116, '#2f5fd0']];
  drawn.forEach(([x, y, f], i) => out.push(el('circle', { cx: x, cy: y, r: 11, fill: f, stroke: i === 1 ? '#fff3c4' : INK, 'stroke-width': i === 1 ? 3.5 : 1.5 })));
  return frame('urndraw', ...out);
};

export const artRopeSlides = () => {
  // a track of squares in two rows with a rope (up, teal) and a slide (down, pink) and the token on the end square
  const out = [];
  const w = 24, x0 = 12, ys = [50, 84];
  const pos = (i) => (i < 7 ? [x0 + i * (w + 3), ys[0]] : [x0 + (i - 7) * (w + 3), ys[1]]);
  for (let i = 0; i <= 12; i++) { const [x, y] = pos(i); out.push(el('rect', { x, y, width: w, height: 28, rx: 5, fill: i === 12 ? GOLD : 'rgba(255,255,255,0.14)', stroke: 'rgba(255,255,255,0.35)', 'stroke-width': 1 })); }
  const mid = (i) => { const [x, y] = pos(i); return [x + w / 2, y + 14]; };
  const line = (a, b, c) => { const [x1, y1] = mid(a), [x2, y2] = mid(b); out.push(el('line', { x1, y1, x2, y2, stroke: c, 'stroke-width': 3.5, 'stroke-linecap': 'round' })); };
  line(3, 8, TEAL); line(11, 4, PINK);
  const [tx, ty] = mid(12);
  out.push(el('circle', { cx: tx, cy: ty, r: 7, fill: '#fffdf6', stroke: INK, 'stroke-width': 2 }));
  return frame('ropeslides', ...out);
};

export const artThreeDoors = () => {
  // three doors: the left one picked (teal), the middle one open and empty (dark), the right one closed with a gold prize glow behind its edge
  const out = [];
  const xs = [14, 72, 130];
  xs.forEach((x, i) => {
    out.push(el('rect', { x, y: 40, width: 56, height: 84, rx: 8, fill: i === 1 ? '#15111a' : '#7a4a2a', stroke: i === 0 ? TEAL : i === 2 ? GOLD : INK, 'stroke-width': i === 1 ? 2 : 4 }));
    if (i !== 1) out.push(el('circle', { cx: x + 44, cy: 84, r: 3.5, fill: '#e8c27a' }));
    const t = el('text', { x: x + 28, y: 72, 'text-anchor': 'middle', 'font-size': 26, 'font-weight': 800, fill: i === 1 ? '#6b6280' : '#fffdf6' });
    t.textContent = String(i + 1);
    out.push(t);
  });
  return frame('threedoors', ...out);
};

export const artTileMatch = () => {
  // four tiles: two of one color (a circle and a square, outlined gold) beside two others
  const out = [];
  const tiles = [['#c0262d', 0], ['#c0262d', 1], ['#2f5fd0', 0], ['#1f8a4c', 1]];
  tiles.forEach(([color, sq], i) => {
    const x = 20 + i * 42;
    out.push(el('rect', { x: x - 17, y: 54, width: 34, height: 44, rx: 8, fill: '#fffdf6', stroke: i < 2 ? GOLD : '#7a6a90', 'stroke-width': i < 2 ? 4 : 2 }));
    if (sq) out.push(el('rect', { x: x - 10, y: 66, width: 20, height: 20, rx: 3, fill: color }));
    else out.push(el('circle', { cx: x, cy: 76, r: 11, fill: color }));
  });
  return frame('tilematch', ...out);
};

export const artFourDoors = () => {
  // four doors: the first picked (teal), the middle two open and empty (dark), the last closed with a gold edge
  const out = [];
  const xs = [10, 58, 106, 154];
  xs.forEach((x, i) => {
    const open = i === 1 || i === 2;
    out.push(el('rect', { x, y: 42, width: 38, height: 80, rx: 7, fill: open ? '#15111a' : '#7a4a2a', stroke: i === 0 ? TEAL : i === 3 ? GOLD : INK, 'stroke-width': open ? 2 : 4 }));
    if (!open) out.push(el('circle', { cx: x + 30, cy: 84, r: 3, fill: '#e8c27a' }));
    const t = el('text', { x: x + 19, y: 78, 'text-anchor': 'middle', 'font-size': 22, 'font-weight': 800, fill: open ? '#6b6280' : '#fffdf6' });
    t.textContent = String(i + 1);
    out.push(t);
  });
  return frame('fourdoors', ...out);
};

export const artTreasureDig = () => {
  // a 3 by 3 field: the middle square carries a gold star (the treasure), the squares touching it are lighter, the dug corner is outlined teal
  const out = [];
  const s = 34, x0 = 49, y0 = 30;
  for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) {
    const center = r === 1 && c === 1;
    out.push(el('rect', { x: x0 + c * (s + 4), y: y0 + r * (s + 4), width: s, height: s, rx: 6, fill: center ? GOLD : r === 0 && c === 0 ? '#6a5a3a' : '#4a3a22', stroke: r === 0 && c === 0 ? TEAL : INK, 'stroke-width': r === 0 && c === 0 ? 3.5 : 1.5 }));
  }
  const star = el('text', { x: x0 + 1 * (s + 4) + s / 2, y: y0 + 1 * (s + 4) + 26, 'text-anchor': 'middle', 'font-size': 26, 'font-weight': 800, fill: INK });
  star.textContent = '\u2605';
  out.push(star);
  return frame('treasuredig', ...out);
};

export const artHotCold = () => {
  // the numbers 1 to 9 as a 3 by 3 keypad: the middle one gold (the hidden number), its neighbours warm, the far corners cold
  const out = [];
  const s = 34, x0 = 49, y0 = 30;
  for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) {
    const n = r * 3 + c + 1;
    const fill = n === 5 ? GOLD : [2, 4, 6, 8].includes(n) ? '#a05a2a' : '#2a2330';
    out.push(el('rect', { x: x0 + c * (s + 4), y: y0 + r * (s + 4), width: s, height: s, rx: 6, fill, stroke: INK, 'stroke-width': 1.5 }));
    const t = el('text', { x: x0 + c * (s + 4) + s / 2, y: y0 + r * (s + 4) + 24, 'text-anchor': 'middle', 'font-size': 20, 'font-weight': 800, fill: n === 5 ? INK : '#fffdf6' });
    t.textContent = String(n);
    out.push(t);
  }
  return frame('hotcold', ...out);
};

export const artBalloonPump = () => {
  // a round red balloon with a highlight, a knot and a string, and a small pump handle beneath
  const out = [];
  out.push(el('ellipse', { cx: 100, cy: 70, rx: 36, ry: 44, fill: '#d83a52', stroke: INK, 'stroke-width': 3 }));
  out.push(el('ellipse', { cx: 86, cy: 52, rx: 9, ry: 14, fill: 'rgba(255,255,255,0.45)' }));
  out.push(el('path', { d: 'M94 115 L106 115 L100 122 Z', fill: '#9c1f36', stroke: INK, 'stroke-width': 2 }));
  out.push(el('path', { d: 'M100 122 Q92 132 100 140', stroke: '#e8e2f5', 'stroke-width': 2.5, fill: 'none', 'stroke-linecap': 'round' }));
  out.push(el('rect', { x: 130, y: 118, width: 44, height: 10, rx: 4, fill: GOLD, stroke: INK, 'stroke-width': 2 }));
  return frame('balloonpump', ...out);
};

export const artPairFlip = () => {
  // a 4 by 3 grid of tiles: two matching star tiles flipped face up (cream with a gold star), the rest face down (violet)
  const out = [];
  const s = 30, gap = 6, x0 = 100 - (4 * s + 3 * gap) / 2, y0 = 30;
  for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) {
    const up = (r === 0 && c === 1) || (r === 2 && c === 2);
    out.push(el('rect', { x: x0 + c * (s + gap), y: y0 + r * (s + gap), width: s, height: s, rx: 6, fill: up ? '#fffdf6' : '#5a4a7a', stroke: up ? GOLD : INK, 'stroke-width': up ? 3.5 : 1.5 }));
    const t = el('text', { x: x0 + c * (s + gap) + s / 2, y: y0 + r * (s + gap) + 22, 'text-anchor': 'middle', 'font-size': 20, 'font-weight': 800, fill: up ? '#b8860b' : '#c9bfe0' });
    t.textContent = up ? '★' : '?';
    out.push(t);
  }
  return frame('pairflip', ...out);
};

export const artDialWindow = () => {
  // a ring of twelve sectors with a three-sector window outlined in teal and the pointer's stop gold inside it
  const out = [];
  const cx = 100, cy = 82, R = 46;
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * 2 * Math.PI;
    const inWin = i >= 1 && i <= 3;
    out.push(el('circle', { cx: cx + R * Math.sin(a), cy: cy - R * Math.cos(a), r: 10, fill: i === 2 ? GOLD : '#5a4a7a', stroke: inWin ? TEAL : INK, 'stroke-width': inWin ? 3.5 : 1.5 }));
  }
  const t = el('text', { x: cx, y: cy + 8, 'text-anchor': 'middle', 'font-size': 24, 'font-weight': 800, fill: GOLD });
  t.textContent = '×3';
  out.push(t);
  return frame('dialwindow', ...out);
};

export const artBucketPick = () => {
  // a pyramid of pegs with a gold ball bouncing down it and five buckets under it, the middle one gold
  const out = [];
  for (let r = 0; r < 4; r++) for (let k = 0; k <= r; k++) out.push(el('circle', { cx: 100 + (k - r / 2) * 26, cy: 26 + r * 20, r: 3.2, fill: '#e8e2f5' }));
  out.push(el('circle', { cx: 100 + 13, cy: 84, r: 7, fill: GOLD, stroke: INK, 'stroke-width': 2 }));
  for (let b = 0; b < 5; b++) out.push(el('rect', { x: 100 + (b - 2) * 26 - 11, y: 112, width: 22, height: 30, rx: 5, fill: b === 3 ? GOLD : '#5a4a7a', stroke: INK, 'stroke-width': 1.5 }));
  return frame('bucketpick', ...out);
};

export const artBracketPick = () => {
  // a bracket: four players in two matches, two winners, one gold champion
  const out = [];
  const line = (d) => el('path', { d, fill: 'none', stroke: '#e8e2f5', 'stroke-width': 3, 'stroke-linecap': 'round' });
  for (const y of [34, 62, 94, 122]) out.push(el('rect', { x: 28, y: y - 8, width: 38, height: 16, rx: 5, fill: y === 62 ? GOLD : '#5a4a7a', stroke: INK, 'stroke-width': 1.5 }));
  out.push(line('M66 34 H84 V48 H98'), line('M66 62 H84 V48'), line('M66 94 H84 V108 H98'), line('M66 122 H84 V108'), line('M98 48 H112 V78 H126'), line('M98 108 H112 V78'));
  out.push(el('rect', { x: 126, y: 66, width: 46, height: 24, rx: 7, fill: GOLD, stroke: INK, 'stroke-width': 2 }));
  return frame('bracketpick', ...out);
};

export const artTrackPick = () => {
  // three lanes with a gold runner in each at a different distance, and a finish line
  const out = [];
  const reach = [44, 96, 140];
  for (let i = 0; i < 3; i++) {
    const y = 40 + i * 36;
    out.push(el('rect', { x: 24, y: y - 11, width: 152, height: 22, rx: 11, fill: '#2a2040', stroke: '#6a5a8a', 'stroke-width': 1.5 }));
    out.push(el('circle', { cx: 36 + reach[i] * 0.85, cy: y, r: 8, fill: i === 2 ? GOLD : '#5a4a7a', stroke: INK, 'stroke-width': 2 }));
  }
  out.push(el('rect', { x: 166, y: 26, width: 6, height: 96, fill: '#e8e2f5' }));
  return frame('trackpick', ...out);
};

export const artHintShop = () => {
  // a cup with a question mark over a die, and three hint tags under it
  const out = [];
  out.push(el('path', { d: 'M70 34 H130 L122 84 H78 Z', fill: '#5a4a7a', stroke: INK, 'stroke-width': 2.5, 'stroke-linejoin': 'round' }));
  out.push(el('rect', { x: 84, y: 92, width: 32, height: 32, rx: 6, fill: '#fffdf6', stroke: INK, 'stroke-width': 2 }));
  for (const [x, y] of [[93, 101], [107, 101], [100, 108], [93, 115], [107, 115]]) out.push(el('circle', { cx: x, cy: y, r: 2.6, fill: INK }));
  for (let i = 0; i < 3; i++) out.push(el('rect', { x: 34 + i * 48, y: 134, width: 36, height: 14, rx: 5, fill: i === 1 ? GOLD : '#5a4a7a', stroke: INK, 'stroke-width': 1.5 }));
  out.push(el('circle', { cx: 100, cy: 58, r: 8, fill: GOLD, stroke: INK, 'stroke-width': 2 }));
  return frame('hintshop', ...out);
};

export const artNextCard = () => {
  // a face-up card beside a face-down card, with an up and a down arrow between them
  const out = [];
  out.push(el('rect', { x: 28, y: 44, width: 56, height: 80, rx: 8, fill: '#fffdf6', stroke: INK, 'stroke-width': 2.5 }));
  out.push(el('text', { x: 56, y: 96, 'text-anchor': 'middle', 'font-size': 38, 'font-weight': 800, fill: INK }, '3'));
  out.push(el('rect', { x: 116, y: 44, width: 56, height: 80, rx: 8, fill: '#5a4a7a', stroke: INK, 'stroke-width': 2.5 }));
  out.push(el('text', { x: 144, y: 96, 'text-anchor': 'middle', 'font-size': 38, 'font-weight': 800, fill: GOLD }, '?'));
  out.push(el('path', { d: 'M100 62 L108 74 H92 Z', fill: GOLD, stroke: INK, 'stroke-width': 1.5 }));
  out.push(el('path', { d: 'M100 106 L92 94 H108 Z', fill: '#e8e2f5', stroke: INK, 'stroke-width': 1.5 }));
  return frame('nextcard', ...out);
};

export const artPressWin = () => {
  // a gold coin that won, an arrow pressing up, and a die waiting beside it
  const out = [];
  out.push(el('circle', { cx: 66, cy: 92, r: 34, fill: GOLD, stroke: INK, 'stroke-width': 3 }));
  out.push(el('text', { x: 66, y: 103, 'text-anchor': 'middle', 'font-size': 30, 'font-weight': 800, fill: INK }, 'H'));
  out.push(el('path', { d: 'M118 120 V60 M104 74 L118 58 L132 74', fill: 'none', stroke: '#7be0a0', 'stroke-width': 6, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }));
  out.push(el('rect', { x: 140, y: 74, width: 40, height: 40, rx: 8, fill: '#fffdf6', stroke: INK, 'stroke-width': 2.5 }));
  for (const [x, y] of [[152, 86], [168, 86], [160, 94], [152, 102], [168, 102]]) out.push(el('circle', { cx: x, cy: y, r: 3, fill: INK }));
  return frame('presswin', ...out);
};

export const artTwinWheels = () => {
  // a red wheel cut in three and a blue wheel cut in four, side by side
  const out = [];
  const wheel = (cx, cy, r, n, fill, hi) => {
    out.push(el('circle', { cx, cy, r, fill, stroke: INK, 'stroke-width': 3 }));
    for (let k = 0; k < n; k++) {
      const a = (k / n) * Math.PI * 2 - Math.PI / 2;
      out.push(el('line', { x1: cx, y1: cy, x2: cx + Math.cos(a) * r, y2: cy + Math.sin(a) * r, stroke: INK, 'stroke-width': 2 }));
    }
    const a0 = -Math.PI / 2, a1 = a0 + (Math.PI * 2) / n;
    out.push(el('path', { d: `M${cx} ${cy} L${cx + Math.cos(a0) * r} ${cy + Math.sin(a0) * r} A${r} ${r} 0 0 1 ${cx + Math.cos(a1) * r} ${cy + Math.sin(a1) * r} Z`, fill: hi, stroke: INK, 'stroke-width': 2 }));
  };
  wheel(56, 88, 40, 3, '#d9503a', GOLD);
  wheel(144, 88, 40, 4, '#3a74d9', GOLD);
  return frame('twinwheels', ...out);
};

export const artScratchSix = () => {
  // a scratch card: six cells in two rows, four of them scratched to show gold stars, a coin edge beside it
  const out = [];
  out.push(el('rect', { x: 30, y: 36, width: 140, height: 104, rx: 12, fill: '#e8e2f5', stroke: INK, 'stroke-width': 3 }));
  for (let r = 0; r < 2; r++) for (let c = 0; c < 3; c++) {
    const x = 42 + c * 42, y = 50 + r * 44, on = (r * 3 + c) % 5 !== 4;
    out.push(el('rect', { x, y, width: 34, height: 36, rx: 7, fill: on ? '#fffdf6' : '#aaa3be', stroke: INK, 'stroke-width': 2 }));
    if (on) out.push(el('path', { d: `M${x + 17} ${y + 6} l4 9 10 1 -8 6 3 10 -9 -6 -9 6 3 -10 -8 -6 10 -1 z`, fill: GOLD, stroke: INK, 'stroke-width': 1.5, 'stroke-linejoin': 'round' }));
  }
  out.push(el('circle', { cx: 160, cy: 132, r: 14, fill: GOLD, stroke: INK, 'stroke-width': 2.5 }));
  return frame('scratchsix', ...out);
};

export const artComboLock = () => {
  // a padlock body with three dials showing digits, a gold shackle above
  const out = [];
  out.push(el('path', { d: 'M66 70 V52 a34 34 0 0 1 68 0 V70', fill: 'none', stroke: '#e8e2f5', 'stroke-width': 10, 'stroke-linecap': 'round' }));
  out.push(el('rect', { x: 36, y: 66, width: 128, height: 82, rx: 14, fill: GOLD, stroke: INK, 'stroke-width': 3 }));
  [['2', 58], ['7', 100], ['4', 142]].forEach(([d, x], i) => {
    out.push(el('rect', { x: x - 17, y: 82, width: 34, height: 50, rx: 7, fill: '#fffdf6', stroke: INK, 'stroke-width': 2 }));
    out.push(el('text', { x: x, y: 116, 'text-anchor': 'middle', 'font-size': 30, 'font-weight': 800, fill: INK }, String([2, 7, 4][i] % 5)));
  });
  return frame('combolock', ...out);
};

export const artDartAim = () => {
  // a dartboard of three rings with a dart in the bull and a gold ring highlighted
  const out = [];
  const ring = (r, fill) => out.push(el('circle', { cx: 100, cy: 90, r, fill, stroke: INK, 'stroke-width': 2.5 }));
  ring(64, '#5a4a7a'); ring(44, '#3a74d9'); ring(24, '#d9503a'); ring(8, GOLD);
  for (let k = 0; k < 12; k++) {
    const a = (k / 12) * Math.PI * 2;
    out.push(el('line', { x1: 100 + Math.cos(a) * 24, y1: 90 + Math.sin(a) * 24, x2: 100 + Math.cos(a) * 64, y2: 90 + Math.sin(a) * 64, stroke: INK, 'stroke-width': 1.5 }));
  }
  out.push(el('path', { d: 'M104 86 L150 40', stroke: '#e8e2f5', 'stroke-width': 4, 'stroke-linecap': 'round' }));
  out.push(el('path', { d: 'M150 40 l8 -14 M150 40 l14 -8 M150 40 l10 -10', stroke: '#fffdf6', 'stroke-width': 3, 'stroke-linecap': 'round' }));
  return frame('dartaim', ...out);
};

export const artFrogPond = () => {
  // a row of lily pads with a green frog on one and gold ripples
  const out = [];
  [34, 66, 98, 130, 162].forEach((x, i) => {
    out.push(el('ellipse', { cx: x, cy: 112, rx: 17, ry: 11, fill: i === 2 ? GOLD : '#2f7a4a', stroke: INK, 'stroke-width': 2.5 }));
  });
  out.push(el('ellipse', { cx: 98, cy: 86, rx: 18, ry: 14, fill: '#6bd47a', stroke: INK, 'stroke-width': 2.5 }));
  out.push(el('circle', { cx: 90, cy: 74, r: 6, fill: '#fffdf6', stroke: INK, 'stroke-width': 2 }));
  out.push(el('circle', { cx: 106, cy: 74, r: 6, fill: '#fffdf6', stroke: INK, 'stroke-width': 2 }));
  out.push(el('circle', { cx: 90, cy: 75, r: 2.4, fill: INK }));
  out.push(el('circle', { cx: 106, cy: 75, r: 2.4, fill: INK }));
  out.push(el('path', { d: 'M20 138 Q60 126 100 138 T180 138', fill: 'none', stroke: '#9ad0ff', 'stroke-width': 3, 'stroke-linecap': 'round' }));
  return frame('frogpond', ...out);
};

export const artSealedBid = () => {
  // a face-down house card with a gold seal beside a face-up bid card
  const out = [];
  out.push(el('rect', { x: 28, y: 44, width: 62, height: 88, rx: 9, fill: '#5a4a7a', stroke: INK, 'stroke-width': 2.5 }));
  out.push(el('circle', { cx: 59, cy: 88, r: 14, fill: GOLD, stroke: INK, 'stroke-width': 2.5 }));
  out.push(el('text', { x: 59, y: 94, 'text-anchor': 'middle', 'font-size': 18, 'font-weight': 800, fill: INK }, '?'));
  out.push(el('rect', { x: 110, y: 44, width: 62, height: 88, rx: 9, fill: '#fffdf6', stroke: INK, 'stroke-width': 2.5 }));
  out.push(el('text', { x: 141, y: 102, 'text-anchor': 'middle', 'font-size': 44, 'font-weight': 800, fill: INK }, '5'));
  out.push(el('path', { d: 'M94 88 H106 M101 82 L107 88 L101 94', fill: 'none', stroke: '#7be0a0', 'stroke-width': 3, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }));
  return frame('sealedbid', ...out);
};

export const artRespinWheel = () => {
  // a twelve-sector wheel with two green respin sectors, a gold pointer and a green turning arrow
  const out = [];
  const cx = 92, cy = 82, r = 50;
  const at = (a, k = r) => `${(cx + Math.cos(a) * k).toFixed(1)} ${(cy + Math.sin(a) * k).toFixed(1)}`;
  for (let s = 0; s < 12; s++) {
    const a0 = (s / 12) * Math.PI * 2 - Math.PI / 2, a1 = ((s + 1) / 12) * Math.PI * 2 - Math.PI / 2;
    const fill = s === 3 || s === 9 ? '#3fae63' : s === 7 ? GOLD : s % 2 ? '#8a72c0' : '#6d5b92';
    out.push(el('path', { d: `M${cx} ${cy} L${at(a0)} A${r} ${r} 0 0 1 ${at(a1)} Z`, fill, stroke: INK, 'stroke-width': 2 }));
  }
  out.push(el('circle', { cx, cy, r: 10, fill: '#fffdf6', stroke: INK, 'stroke-width': 3 }));
  out.push(el('path', { d: `M${cx - 9} 20 L${cx + 9} 20 L${cx} 39 Z`, fill: GOLD, stroke: INK, 'stroke-width': 3, 'stroke-linejoin': 'round' }));
  out.push(el('path', { d: 'M160 112 a18 18 0 1 1 -2 -26', fill: 'none', stroke: '#6bd47a', 'stroke-width': 6, 'stroke-linecap': 'round' }));
  out.push(el('path', { d: 'M151 77 L164 86 L150 93 Z', fill: '#6bd47a', stroke: INK, 'stroke-width': 2, 'stroke-linejoin': 'round' }));
  return frame('respinwheel', ...out);
};

export const artVideoPoker = () => {
  // a royal flush in spades, fanned, two of its cards raised with a HELD tag
  const out = [];
  ['10', 'J', 'Q', 'K', 'A'].forEach((rank, i) => {
    const lift = i === 3 || i === 4;
    const x = 12 + i * 36, y = lift ? 42 : 52;
    out.push(el('rect', { x, y, width: 33, height: 56, rx: 6, fill: '#fffdf6', stroke: lift ? '#ffd447' : '#2a2040', 'stroke-width': lift ? 3.5 : 2 }));
    out.push(el('text', { x: x + 16.5, y: y + 24, 'text-anchor': 'middle', 'font-size': 18, 'font-weight': 800, fill: INK }, rank));
    out.push(el('text', { x: x + 16.5, y: y + 47, 'text-anchor': 'middle', 'font-size': 19, fill: INK }, '\u2660'));
    if (lift) {
      out.push(el('rect', { x: x + 1, y: y + 62, width: 31, height: 14, rx: 4, fill: '#ffd447' }));
      out.push(el('text', { x: x + 16.5, y: y + 72.5, 'text-anchor': 'middle', 'font-size': 9.5, 'font-weight': 800, fill: INK }, 'HELD'));
    }
  });
  return frame('videopoker', ...out);
};

export const artAndarBahar = () => {
  // the joker in the middle, a red Andar card and a blue Bahar card beside it, the match glowing gold
  const out = [];
  const card = (x, y, rank, suit, fill, edge, glow) => {
    out.push(el('rect', { x, y, width: 42, height: 60, rx: 7, fill: '#fffdf6', stroke: glow ? '#ffd447' : edge, 'stroke-width': glow ? 4 : 2.5 }));
    out.push(el('text', { x: x + 21, y: y + 27, 'text-anchor': 'middle', 'font-size': 21, 'font-weight': 800, fill }, rank));
    out.push(el('text', { x: x + 21, y: y + 50, 'text-anchor': 'middle', 'font-size': 20, fill }, suit));
  };
  out.push(el('text', { x: 45, y: 36, 'text-anchor': 'middle', 'font-size': 14, 'font-weight': 800, fill: '#ff9aa2' }, 'ANDAR'));
  out.push(el('text', { x: 155, y: 36, 'text-anchor': 'middle', 'font-size': 14, 'font-weight': 800, fill: '#a9c4ff' }, 'BAHAR'));
  card(24, 46, '5', '\u2660', INK, '#c1202f', false);
  card(134, 46, '8', '\u2665', '#b3202a', '#2455c8', true);
  card(79, 70, '8', '\u2663', INK, GOLD, true);
  out.push(el('text', { x: 100, y: 146, 'text-anchor': 'middle', 'font-size': 12, 'font-weight': 800, fill: GOLD }, 'JOKER'));
  return frame('andarbahar', ...out);
};

export const artFanTan = () => {
  // a heap of beads on red felt, a brass bowl lifted above it
  const out = [];
  out.push(el('ellipse', { cx: 100, cy: 108, rx: 78, ry: 36, fill: '#8c1f2c', stroke: GOLD, 'stroke-width': 3 }));
  for (let i = 0; i < 24; i++) {
    const r = Math.sqrt((i + 0.6) / 24);
    out.push(el('circle', { cx: (100 + 58 * r * Math.cos(i * 2.39996)).toFixed(1), cy: (108 + 24 * r * Math.sin(i * 2.39996)).toFixed(1), r: 6, fill: '#f6efdd', stroke: '#9c8a60', 'stroke-width': 1.5 }));
  }
  out.push(el('path', { d: 'M52 62 C52 22 148 22 148 62 C148 74 52 74 52 62 Z', fill: '#c8942c', stroke: '#ffe9a8', 'stroke-width': 3 }));
  out.push(el('circle', { cx: 100, cy: 31, r: 9, fill: '#ffd447', stroke: '#8a5f16', 'stroke-width': 2 }));
  out.push(el('text', { x: 100, y: 62, 'text-anchor': 'middle', 'font-size': 17, 'font-weight': 800, fill: '#3b2606' }, '1 2 3 4'));
  return frame('fantan', ...out);
};

export const artShutBox = () => {
  // a wooden box with its nine tiles, three of them flipped down, and two dice on the felt
  const out = [];
  out.push(el('rect', { x: 10, y: 34, width: 180, height: 112, rx: 14, fill: '#0f5a3c', stroke: '#8a5a2b', 'stroke-width': 8 }));
  for (let t = 1; t <= 9; t++) {
    const x = 20 + (t - 1) * 18, down = t === 3 || t === 6 || t === 7;
    out.push(el('rect', { x, y: down ? 72 : 48, width: 15, height: down ? 14 : 38, rx: 3, fill: down ? '#7a5222' : '#ffe0a3', stroke: '#5a3c18', 'stroke-width': 1.5 }));
    if (!down) out.push(el('text', { x: x + 7.5, y: 73, 'text-anchor': 'middle', 'font-size': 14, 'font-weight': 800, fill: '#4a2a08' }, String(t)));
  }
  for (const [x, pips] of [[64, [[8, 8], [16, 16], [24, 24]]], [106, [[8, 8], [24, 8], [16, 16], [8, 24], [24, 24]]]]) {
    out.push(el('rect', { x, y: 100, width: 32, height: 32, rx: 7, fill: '#fffdf6' }));
    for (const [px, py] of pips) out.push(el('circle', { cx: x + px, cy: 100 + py, r: 3, fill: '#241a12' }));
  }
  return frame('shutbox', ...out);
};

export const artYacht = () => {
  // five dice alike on a sea-blue table, under a little sail
  const out = [];
  out.push(el('path', { d: 'M100 14 L100 66 L62 66 Z', fill: '#fffdf6', stroke: GOLD, 'stroke-width': 2 }));
  out.push(el('path', { d: 'M104 24 L104 66 L134 66 Z', fill: '#ffd447' }));
  out.push(el('path', { d: 'M56 70 L144 70 L128 86 L72 86 Z', fill: '#8a5a2b', stroke: GOLD, 'stroke-width': 2 }));
  for (let i = 0; i < 5; i++) {
    const x = 12 + i * 36, y = i % 2 ? 108 : 98;
    out.push(el('rect', { x, y, width: 32, height: 32, rx: 7, fill: '#fffdf6' }));
    for (const [px, py] of [[8, 8], [24, 8], [16, 16], [8, 24], [24, 24]]) out.push(el('circle', { cx: x + px, cy: y + py, r: 3, fill: '#241a12' }));
  }
  return frame('yacht', ...out);
};
