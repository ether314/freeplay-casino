// The puzzle boards' pieces in gloss (art lane, 2026-12-23). Their tiles, disks, sticks and nodes are flat SVG shapes in the game's own colors.
// This lays a rendered lighting layer (assets/pieces/gloss-*.webp, made by tools/assets/game-pieces.py) over each shape, so it reads as a glossy
// moulded piece and keeps its color. The games are not changed: the layer is an <image> placed right after the shape, under its number.
// The HTML tiles of the same boards get theirs from css/glossskin.css. Some shapes get a rendered object instead of a light: pancakes, the
// wooden boards and brass pegs under Tower Moves and Pancake Sort, Tide Pools' stone and water, and Gear Train's gold, silver and copper gears.
const NS = 'http://www.w3.org/2000/svg';
const RULES = [
  ['.sp-tile > rect, .lc-cell > rect, .ms-cell > rect, .cb-peg > rect', 'gloss-tile'],
  ['.tp-slot > .tp-block', 'tide-rock'], // Tide Pools: sandstone blocks and the water they hold
  ['.tp-slot > .tp-water', 'tide-water'],
  ['.nh-stick', 'gloss-stick'],
  ['.tm-disk > rect', 'disk'], // Tower Moves: lacquered disks, one render per size
  ['.pk-cake > rect', 'pancake'],
  ['.tm-svg > rect:first-of-type, .pk-svg > rect:first-of-type', 'rung-wood'],
  ['.tm-svg > rect:not(:first-of-type)', 'rail-brass'],
  ['.ldc-rail', 'rail-brass'],
  ['.ldc-rung', 'mb-rail'],
  ['.bds-bead.empty', 'gloss-disc'],
  ['.th-edge, .hp-edge, .pu-link', 'wire'], // the lines between the coins: a highlight along each makes round wire of it
  ['.th-node > circle, .hp-node > circle', 'node'], // Tree Height's and Heap Swaps' keys: struck coins (tools/assets/node-coins.py)
  ['.pu-node.job > rect', 'plaque'], // Pairing Up's jobs: square plates, silver, or gold when paired
  ['.pu-node.person > circle', 'medal'], // Pairing Up's people: the same medallions as Round Robin's players
  ['.lu-pt > circle, .mc-node > circle', 'medal'], // Link Up's points and Map Colors' regions, by their color
  ['.cb-peg > rect', 'cbtile'], // Code Breaker: glazed blocks by color, and domed pegs for the marks
  ['.cb-mark.black', 'mark-black'],
  ['.cb-mark.white', 'mark-white'],
  ['.nh-stick', 'match'], // Nim Heaps: matchsticks, burning for the winning move and spent for a lost hand
  ['.bds-bead.b0', 'pearl-a'], // Bead String: pearly beads, pink and aqua
  ['.bds-bead.b1', 'pearl-b'],
  ['.rr-player > circle', 'medal'], // Round Robin's players: an enamel medallion each, gold for a leader
  ['.gt-gear > .gt-spin > path', 'gear'], // a metal gear per tooth count, turning with the gear; a gear rests with its mark back on top, so its light does too
];
const layers = new Set();
const METALS = ['gold', 'silver', 'copper']; // Gear Train's three gears, left to right
const arrived = new Set(); // gear pictures that have loaded once

/** A metal gear covers the flat one and its two dark circles (the mark and the number stay). Until its picture is in, the drawn gear shows. */
function wearGear(shape) {
  const spin = shape.parentNode;
  for (const el of [shape, ...[...spin.querySelectorAll(':scope > circle')].slice(0, 2)]) el.style.visibility = 'hidden';
  const text = spin.querySelector('text');
  if (text) Object.assign(text.style, { paintOrder: 'stroke', stroke: 'rgba(0, 0, 0, 0.7)', strokeWidth: '3px' });
}

const set = (el, name, value) => { if (el.getAttribute(name) !== value) el.setAttribute(name, value); };

/** Which medallion a disc's group takes: a Round Robin player (or its leader), a Map Colors color number, or a Link Up group (none, the biggest, the rest). */
function medalOf(g) {
  if (g.classList.contains('rr-player')) return g.classList.contains('lead') ? 'lead' : g.dataset.player.toLowerCase();
  if (g.classList.contains('pu-node')) return g.classList.contains('lit') ? 'lead' : g.dataset.person.toLowerCase();
  if (g.classList.contains('mc-node')) return g.dataset.color === undefined ? 'n' : 'agefch'[Number(g.dataset.color)] || 'n';
  return g.dataset.g === '' ? 'w' : Number(g.dataset.g) === 0 ? 'a' : 'dcbef'[(Number(g.dataset.g) - 1) % 5];
}

/** The picture and the box of a shape's layer. A gear's outline is a path: its box is the circle through its tooth tips (geartrain.js). */
function fit(shape, name) {
  if (name === 'disk') return [`disk-${shape.parentNode.dataset.d}`, box(shape)];
  if (name === 'match') {
    const state = shape.classList.contains('lost') ? 'spent' : shape.classList.contains('take') ? 'lit' : shape.dataset.heap;
    return [`match-${state}`, box(shape)];
  }
  if (name === 'cbtile') {
    const g = shape.parentNode;
    const [x, y, w, h] = box(shape);
    return [`tile-${g.classList.contains('hidden') ? 'hid' : g.dataset.color}`, [x - 1.5, y - 1.5, w + 3, h + 3]];
  }
  if (name.startsWith('pearl') || name.startsWith('mark-') || name.startsWith('tide-')) { // over the shape's outline too
    const [x, y, w, h] = box(shape);
    return [name, [x - 1.5, y - 1.5, w + 3, h + 3]];
  }
  if (name === 'medal') { // by player and lead; drawn a little past the disc, over its outline
    const g = shape.parentNode;
    const [x, y, w, h] = box(shape);
    return [`medal-${medalOf(g)}`, [x - 2, y - 2, w + 4, h + 4]];
  }
  if (name === 'node' || name === 'plaque') { // the metal follows the fill the game's own styles give the shape: plain, just added or compared, or on the winning path
    const [r, , b] = (getComputedStyle(shape).fill.match(/[\d.]+/g) || [255, 255, 255]).map(Number);
    const metal = r - b > 120 ? 'gold' : r - b > 40 ? (name === 'node' ? 'electrum' : 'gold') : 'silver';
    const [x, y, w, h] = box(shape);
    return [`${name}-${metal}`, [x - 2, y - 2, w + 4, h + 4]];
  }
  if (name !== 'gear') return [name, box(shape)];
  const gear = shape.closest('.gt-gear');
  const teeth = Number(gear.dataset.teeth);
  const metal = METALS[[...gear.parentNode.querySelectorAll('.gt-gear')].indexOf(gear)] || METALS[0];
  const r = teeth * 4.2 + 6;
  return [`gear-${teeth}-${metal}`, [-r, -r, 2 * r, 2 * r]];
}

/** The highlight along a line: a thinner stroke a little above it, so the line reads as round wire. Its color follows the line's (css/glossskin.css). */
function wire(shape) {
  let layer = shape.glossLayer;
  if (!layer || layer.previousSibling !== shape) {
    if (layer) layer.remove();
    layer = document.createElementNS(NS, 'line');
    for (const [a, v] of [['aria-hidden', 'true'], ['pointer-events', 'none']]) layer.setAttribute(a, v);
    shape.after(layer);
    shape.glossLayer = layer;
    layer.glossShape = shape;
    layers.add(layer);
  }
  const [x1, y1, x2, y2] = ['x1', 'y1', 'x2', 'y2'].map((a) => Number(shape.getAttribute(a)) || 0);
  const len = Math.hypot(x2 - x1, y2 - y1) || 1;
  let [nx, ny] = [(y1 - y2) / len, (x2 - x1) / len];
  if (ny > 0) [nx, ny] = [-nx, -ny]; // toward the light, above the line
  set(layer, 'class', shape.classList.contains('on') ? 'gl-skin gl-wire on' : 'gl-skin gl-wire');
  for (const [a, v] of [['x1', x1 + nx * 0.8], ['y1', y1 + ny * 0.8], ['x2', x2 + nx * 0.8], ['y2', y2 + ny * 0.8]]) set(layer, a, v.toFixed(2));
}

function box(el) {
  const n = (a) => Number(el.getAttribute(a)) || 0;
  if (el.tagName === 'circle') return [n('cx') - n('r'), n('cy') - n('r'), 2 * n('r'), 2 * n('r')];
  if (el.tagName === 'line') { // a rail or a rung: the box along the line, as thick as a rendered bar reads
    const [x1, y1, x2, y2] = [n('x1'), n('y1'), n('x2'), n('y2')];
    return x1 === x2 ? [x1 - 3.5, Math.min(y1, y2) - 3, 7, Math.abs(y2 - y1) + 6] : [Math.min(x1, x2) - 3, y1 - 4, Math.abs(x2 - x1) + 6, 8];
  }
  return [n('x'), n('y'), n('width'), n('height')];
}

function dress() {
  for (const [selector, name] of RULES) {
    for (const shape of document.querySelectorAll(selector)) {
      if (name === 'wire') { wire(shape); continue; }
      const [picture, [x, y, w, h]] = fit(shape, name);
      let layer = shape.glossLayer;
      if (!layer || layer.previousSibling !== shape) {
        if (layer) layer.remove();
        layer = document.createElementNS(NS, 'image');
        for (const [a, v] of [['class', 'gl-skin'], ['href', `assets/pieces/${picture}.webp`], ['preserveAspectRatio', 'none'], ['aria-hidden', 'true'], ['pointer-events', 'none']]) layer.setAttribute(a, v);
        if (name === 'gear') {
          if (arrived.has(picture)) wearGear(shape);
          layer.addEventListener('load', () => { arrived.add(picture); wearGear(shape); });
        }
        shape.after(layer);
        shape.glossLayer = layer;
        layer.glossShape = shape;
        layers.add(layer);
      }
      set(layer, 'href', `assets/pieces/${picture}.webp`);
      set(layer, 'x', String(x));
      set(layer, 'y', String(y));
      set(layer, 'width', String(w));
      set(layer, 'height', String(h));
      const style = getComputedStyle(shape);
      set(layer, 'opacity', style.fill === 'none' ? '0' : style.opacity);
    }
  }
  for (const layer of layers) {
    if (layer.glossShape.isConnected) continue;
    layer.remove();
    layers.delete(layer);
  }
}

let queued = false;
const later = () => {
  if (queued) return;
  queued = true;
  requestAnimationFrame(() => { queued = false; dress(); });
};

export function startGlossSkin() {
  // our own writes to a layer must not queue another pass
  new MutationObserver((list) => { if (list.some((m) => !(m.target.classList && m.target.classList.contains('gl-skin')))) later(); })
    .observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['x', 'y', 'width', 'height', 'r', 'cx', 'cy', 'class', 'fill'] });
  dress();
}
