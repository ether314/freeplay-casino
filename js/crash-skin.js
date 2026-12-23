// Crash's rocket (art lane, 2026-12-23; tools/assets/crash-rocket.py): it rides the end of the climb's line, nose along the slope, with its flame
// while the round runs, and goes up in the Mines fireball when the climb crashes. It reads what the game already draws (the line's path in its
// 300 by 160 box, and the graph's `crashed` and `won` marks), so js/games/crash.js is untouched. Decoration: aria-hidden, no pointer events.
// js/card-skin.js calls it when a `.crash-view` appears.
import { needStyle } from './style-on-demand.js';

const part = (name) => Object.assign(document.createElement('i'), { className: name });

export function dressRocket(view) {
  if (view.dataset.rocket) return;
  const svg = view.querySelector('.crash-graph');
  const line = svg && svg.querySelector('.line');
  if (!line) return;
  view.dataset.rocket = '1';
  const rocket = document.createElement('div');
  rocket.className = 'crash-rocket';
  rocket.setAttribute('aria-hidden', 'true');
  rocket.hidden = true; // until its sheet has loaded
  rocket.append(part('flame'), part('ship'), part('boom'));
  svg.after(rocket); // over the graph, under the multiplier

  const place = () => {
    const n = (line.getAttribute('d') || '').match(/-?\d+(?:\.\d+)?/g);
    const w = view.clientWidth;
    const h = view.clientHeight;
    if (!n || n.length < 2 || !w || !h) return;
    const at = (i) => [(n[i] / 300) * w, (n[i + 1] / 160) * h];
    const flying = n.length > 2;
    const [x, y] = at(n.length - 2);
    // the slope over the last few steps: the climb moves in hundredths, so one step alone would jitter
    const [tx, ty] = at(Math.max(0, n.length - 18));
    const angle = flying ? Math.atan2(y - ty, x - tx) : -0.45;
    const size = rocket.offsetWidth;
    // the nose is at the end of the line, and the whole rocket stays on the screen
    const cx = Math.min(w - size * 0.46, Math.max(size * 0.62, x - Math.cos(angle) * size * 0.46));
    const cy = Math.min(h - size * 0.36, Math.max(size * 0.36, y - Math.sin(angle) * size * 0.46));
    rocket.style.transform = `translate(${cx}px, ${cy}px) translate(-50%, -50%) rotate(${angle}rad)`;
    rocket.dataset.state = svg.classList.contains('crashed') ? 'crashed' : svg.classList.contains('won') ? 'won' : flying ? 'flying' : 'ready';
  };

  needStyle('css/crashskin.css').then((ok) => {
    if (!ok) return;
    rocket.hidden = false;
    place();
    new MutationObserver(place).observe(svg, { attributes: true, attributeFilter: ['d', 'class'], subtree: true });
    if (typeof ResizeObserver !== 'undefined') new ResizeObserver(place).observe(view);
  });
}
