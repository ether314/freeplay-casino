// Shared by the diagram boards: the folder of their rendered pieces (the marker of Ladder Climb is medal-lead.webp, the same
// gold medallion the Round Robin leader wears; the rails, rungs and tokens are drawn over by js/gloss-skin.js) and the gold
// gradient of the cords. Each game keeps its flat shapes as the fallback under any picture.
const NS = 'http://www.w3.org/2000/svg';
export const PIECES = 'assets/pieces/';

/** A gold gradient for a lit cord, in board units (userSpaceOnUse), so a straight cord shades along its length. */
export function goldDefs(id, stops) {
  const el = (tag, attrs = {}) => {
    const e = document.createElementNS(NS, tag);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    return e;
  };
  const defs = el('defs');
  const grad = el('linearGradient', { id, gradientUnits: 'userSpaceOnUse', x1: 0, y1: 0, x2: 336, y2: 224 });
  for (const [offset, color] of stops) grad.append(el('stop', { offset, 'stop-color': color }));
  defs.append(grad);
  return defs;
}
