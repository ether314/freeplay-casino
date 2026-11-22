// The Penalty Shootout keeper: a goalkeeper in a pink kit with big yellow gloves, arms out in the ready stance. Drawn as one SVG
// (viewBox 60 x 90, feet on the bottom edge) that the game drops into its keeper element. The dive is not drawn here: the game
// slides the element sideways and css/scene.css tilts it by the --dive variable, so this stays a still figure.
const NS = 'http://www.w3.org/2000/svg';
const el = (tag, attrs = {}, kids = []) => {
  const n = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
  n.append(...kids);
  return n;
};
const stop = (offset, color) => el('stop', { offset, 'stop-color': color });

const glove = (cx, cy, flip) => {
  const f = flip ? -1 : 1;
  return el('g', {}, [
    el('ellipse', { cx, cy, rx: 6.4, ry: 7.2, fill: 'url(#kp-glove)', stroke: '#b9831a', 'stroke-width': 0.8 }),
    // finger lines and a cuff
    el('path', { d: `M${cx - 3 * f} ${cy - 6} v6 M${cx} ${cy - 7} v7 M${cx + 3 * f} ${cy - 6} v6`, stroke: '#c9951f', 'stroke-width': 0.7, fill: 'none', 'stroke-linecap': 'round' }),
    el('rect', { x: cx - 4.6, y: cy + 5, width: 9.2, height: 3.2, rx: 1.4, fill: '#fff', stroke: '#c9c9d6', 'stroke-width': 0.5 }),
  ]);
};

/** Returns the keeper as an <svg> element. */
export function keeperSvg() {
  const svg = el('svg', { viewBox: '0 0 60 90' }, [
    el('defs', {}, [
      el('linearGradient', { id: 'kp-shirt', x1: 0, y1: 0, x2: 1, y2: 0 }, [stop(0, '#ff7ac0'), stop(0.55, '#ff4fa3'), stop(1, '#c42078')]),
      el('radialGradient', { id: 'kp-skin', cx: 0.4, cy: 0.35, r: 0.8 }, [stop(0, '#ffe6c8'), stop(1, '#f0b88a')]),
      el('radialGradient', { id: 'kp-glove', cx: 0.4, cy: 0.3, r: 0.85 }, [stop(0, '#fff6b0'), stop(0.6, '#ffd84a'), stop(1, '#f0a516')]),
    ]),
    // legs: navy shorts with a white stripe, yellow socks with a dark band, black boots
    el('rect', { x: 17.5, y: 57, width: 10, height: 12, rx: 3, fill: '#1b1a4a' }),
    el('rect', { x: 32.5, y: 57, width: 10, height: 12, rx: 3, fill: '#1b1a4a' }),
    el('rect', { x: 17.5, y: 58, width: 2, height: 10, fill: '#fff', opacity: 0.8 }),
    el('rect', { x: 40.5, y: 58, width: 2, height: 10, fill: '#fff', opacity: 0.8 }),
    el('rect', { x: 19, y: 68, width: 8, height: 15, rx: 3, fill: '#ffd84a' }),
    el('rect', { x: 33, y: 68, width: 8, height: 15, rx: 3, fill: '#ffd84a' }),
    el('rect', { x: 19, y: 73, width: 8, height: 2.6, fill: '#2a1648' }),
    el('rect', { x: 33, y: 73, width: 8, height: 2.6, fill: '#2a1648' }),
    el('path', { d: 'M17 83 h11 q2 0 2 3 v1.5 h-13 z', fill: '#14101f' }),
    el('path', { d: 'M32 83 h11 q2 0 2 3 v1.5 h-13 z', fill: '#14101f' }),
    el('rect', { x: 17, y: 87, width: 13, height: 1.6, rx: 0.8, fill: '#e8e8f0' }),
    el('rect', { x: 32, y: 87, width: 13, height: 1.6, rx: 0.8, fill: '#e8e8f0' }),
    // arms out wide: pink sleeves, then the gloves
    el('path', { d: 'M17 28 Q10 33 7 42', stroke: 'url(#kp-shirt)', 'stroke-width': 8, fill: 'none', 'stroke-linecap': 'round' }),
    el('path', { d: 'M43 28 Q50 33 53 42', stroke: 'url(#kp-shirt)', 'stroke-width': 8, fill: 'none', 'stroke-linecap': 'round' }),
    glove(6.5, 46, false),
    glove(53.5, 46, true),
    // torso
    el('path', { d: 'M16 27 Q30 21 44 27 L46 61 Q30 65 14 61 Z', fill: 'url(#kp-shirt)' }),
    el('path', { d: 'M22 25.5 Q30 29.5 38 25.5', stroke: '#fff', 'stroke-width': 1.6, fill: 'none', 'stroke-linecap': 'round' }),
    el('rect', { x: 14.5, y: 56, width: 31, height: 2.6, rx: 1.2, fill: '#fff', opacity: 0.55 }),
    // head: skin, dark hair, ears, a small face
    el('ellipse', { cx: 21, cy: 14.5, rx: 2, ry: 3, fill: '#f0b88a' }),
    el('ellipse', { cx: 39, cy: 14.5, rx: 2, ry: 3, fill: '#f0b88a' }),
    el('circle', { cx: 30, cy: 14, r: 9.6, fill: 'url(#kp-skin)' }),
    el('path', { d: 'M20.6 12.5 Q21 4 30 4 Q39 4 39.4 12.5 Q36 8.6 30 8.8 Q24 8.6 20.6 12.5 Z', fill: '#2b1a12' }),
    el('circle', { cx: 26.6, cy: 14.6, r: 1.15, fill: '#2a1648' }),
    el('circle', { cx: 33.4, cy: 14.6, r: 1.15, fill: '#2a1648' }),
    el('path', { d: 'M27.4 19 Q30 20.8 32.6 19', stroke: '#b5523a', 'stroke-width': 0.9, fill: 'none', 'stroke-linecap': 'round' }),
  ]);
  return svg;
}
