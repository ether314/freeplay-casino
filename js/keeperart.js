// The Penalty Shootout keeper: a toy goalkeeper in a pink kit with big yellow gloves, rendered in Blender (tools/assets/penalty-keeper.py) in two poses, the ready stance and a
// full-length dive toward the left of the picture. The dive to the right is the same picture mirrored. The game sets --dive on its .pen-keeper element (-1 left, 0 stay, 1 right),
// and each picture's opacity follows it, so the keeper steps from the stance into the dive as css/penaltyskin.css fades them; nothing is tilted any more.
//
// The pictures are 180 by 180 units of the old figure's 60 by 90 viewBox (x from -60 to 120, y from -45 to 135), so the ready keeper stands exactly where the old drawn one did (feet on
// y = 88) and the dive, which turns about the pelvis, reaches outside the 60 by 90 box: the svg lets it overflow.
const NS = 'http://www.w3.org/2000/svg';
const el = (tag, attrs = {}) => {
  const n = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
  return n;
};

// the opacities, from the game's --dive (-1, 0 or 1): the stance fades out as the dive fades in
const READY = 'opacity: calc(1 - max(var(--dive, 0), -1 * var(--dive, 0)))';
const LEFT = 'opacity: max(0, -1 * var(--dive, 0))';
const RIGHT = 'opacity: max(0, var(--dive, 0))';

function picture(file, style, mirror) {
  const attrs = { class: 'kp-pic', href: `assets/penalty/keeper-${file}.webp`, x: -60, y: -45, width: 180, height: 180, style };
  if (mirror) attrs.transform = 'translate(60 0) scale(-1 1)';
  return el('image', attrs);
}

/** Returns the keeper as an <svg> element. */
export function keeperSvg() {
  const svg = el('svg', { viewBox: '0 0 60 90', style: 'overflow: visible' });
  svg.append(picture('dive', LEFT, false), picture('dive', RIGHT, true), picture('ready', READY, false));
  return svg;
}
