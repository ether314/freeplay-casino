// The Lucky Wheel's face, drawn from the same SEGMENTS table the game spins on, so the picture cannot drift from the odds.
// Layers, back to front: the slices (a shade from the hub to the edge, gold dividers; a rendered lacquer face, assets/wheel/face.webp, takes their
// place once it has loaded), rendered brass spokes on their edges, the labels (outlined, so they read on
// any slice, and set along the radius on thin slices so they stay inside them), and over them a rendered brass rim with lamps
// and a hub cap (a drawn rim and hub stand in until it loads). It turns with the wheel, so it carries no highlight that
// would have to stay put.
const NS = 'http://www.w3.org/2000/svg';
const el = (tag, attrs = {}, kids = []) => {
  const n = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
  n.append(...kids);
  return n;
};
const num = (v) => v.toFixed(2);
const point = (r, deg) => {
  const a = ((deg - 90) * Math.PI) / 180;
  return [100 + r * Math.cos(a), 100 + r * Math.sin(a)];
};
// k in -1..1: toward black (negative) or white (positive)
const shade = (hex, k) => {
  const n = parseInt(hex.slice(1), 16);
  const ch = [n >> 16, (n >> 8) & 255, n & 255].map((c) => Math.round(k < 0 ? c * (1 + k) : c + (255 - c) * k));
  return '#' + ch.map((c) => c.toString(16).padStart(2, '0')).join('');
};
const stop = (offset, color, opacity = 1) => el('stop', { offset, 'stop-color': color, 'stop-opacity': opacity });

// A rendered layer over its drawn stand-in. It stays hidden until it has loaded, and a picture that fails is taken out: Chromium would
// otherwise paint its broken-image icon over the whole box, hiding the drawn parts underneath.
const picture = (href, onLoad) => {
  const img = el('image', { href, x: 0, y: 0, width: 200, height: 200, visibility: 'hidden' });
  img.addEventListener('load', () => {
    img.removeAttribute('visibility');
    onLoad();
  }, { once: true });
  img.addEventListener('error', () => img.remove(), { once: true });
  return img;
};

const SLICE_R = 84; // the slices stop here; the rim and groove fill the rest of the 100-unit disc
const BULBS = 24;

/** Builds the wheel face for `segments` ({ chance, label, color }, chances in percent). Returns { svg }. */
export function buildWheelArt(segments) {
  const svg = el('svg', { class: 'wheel-svg', viewBox: '0 0 200 200', 'aria-hidden': 'true' });
  const defs = el('defs', {}, [
    el('linearGradient', { id: 'wa-rim', x1: 0, y1: 0, x2: 1, y2: 1 }, [stop(0, '#fff3b8'), stop(0.35, '#e0a83a'), stop(0.7, '#8a5a14'), stop(1, '#d9a83e')]),
    el('radialGradient', { id: 'wa-hub', cx: 0.38, cy: 0.32, r: 0.8 }, [stop(0, '#fff3b8'), stop(0.5, '#d9a83e'), stop(1, '#7a4b10')]),
    el('filter', { id: 'wa-glow', x: '-50%', y: '-50%', width: '200%', height: '200%' }, [el('feGaussianBlur', { stdDeviation: 1.5 })]),
  ]);
  svg.append(defs);

  // rim, groove and bulbs
  svg.append(el('circle', { cx: 100, cy: 100, r: 100, fill: 'url(#wa-rim)' }), el('circle', { cx: 100, cy: 100, r: 88, fill: '#3a2308' }));
  const glows = el('g', { filter: 'url(#wa-glow)', opacity: 0.7 });
  const bulbs = el('g');
  for (let i = 0; i < BULBS; i++) {
    const [x, y] = point(94, (i / BULBS) * 360);
    const lit = i % 2 === 0;
    glows.append(el('circle', { cx: num(x), cy: num(y), r: 4.4, fill: lit ? '#fff6c8' : '#ffc94d' }));
    bulbs.append(el('circle', { cx: num(x), cy: num(y), r: 2.7, fill: lit ? '#fffbe6' : '#ffd36a', stroke: '#8a5a14', 'stroke-width': 0.5 }));
  }
  svg.append(glows, bulbs);
  // the drawn rim, lamps and hub: the render below replaces them once it has loaded
  const drawn = [...svg.querySelectorAll(':scope > circle'), glows, bulbs];

  // slices (the drawn fallback for the lacquer face below)
  let start = 0;
  const spans = [];
  const drawnSlices = [];
  segments.forEach((seg, i) => {
    const span = (seg.chance / 100) * 360;
    const end = start + span;
    const [x0, y0] = point(SLICE_R, start);
    const [x1, y1] = point(SLICE_R, end);
    const grad = el('radialGradient', { id: 'wa-s' + i, gradientUnits: 'userSpaceOnUse', cx: 100, cy: 100, r: SLICE_R }, [stop(0, shade(seg.color, -0.5)), stop(0.6, seg.color), stop(1, shade(seg.color, 0.18))]);
    defs.append(grad);
    const path = el('path', { d: `M100 100 L${num(x0)} ${num(y0)} A${SLICE_R} ${SLICE_R} 0 ${span > 180 ? 1 : 0} 1 ${num(x1)} ${num(y1)} Z`, fill: `url(#wa-s${i})`, stroke: '#f1d37e', 'stroke-width': 0.7, 'stroke-linejoin': 'round' });
    svg.append(path);
    drawnSlices.push(grad, path);
    spans.push({ seg, mid: start + span / 2, span });
    start = end;
  });
  // the lacquer face (tools/assets/wheel-face.py): slices at the same odds, painted with a coat of lacquer. It lies over the drawn slices, which come
  // away once it has loaded; if it fails, the picture comes away instead and the drawn slices stay. The gold lines on the edges stay either way, so the dividers never depend on the picture.
  const face = picture('assets/wheel/face.webp', () => {
    for (const n of drawnSlices) n.remove();
  });
  svg.append(face);
  const seams = el('g', { fill: 'none', stroke: '#f1d37e', 'stroke-width': 0.7, 'stroke-linecap': 'round' });
  let seam = 0;
  for (const { span } of spans) {
    const [sx, sy] = point(SLICE_R, seam);
    seams.append(el('line', { x1: 100, y1: 100, x2: num(sx), y2: num(sy) }));
    seam += span;
  }
  svg.append(seams);
  // the lip where the slices meet the groove
  svg.append(el('circle', { cx: 100, cy: 100, r: SLICE_R, fill: 'none', stroke: 'rgba(0,0,0,0.35)', 'stroke-width': 3 }), el('circle', { cx: 100, cy: 100, r: 86.5, fill: 'none', stroke: '#5a3a0c', 'stroke-width': 1.2 }));

  // a rendered brass spoke and pin on each slice edge (tools/assets/ring-face.py --spoke), turned there from the same table as the slices. An edge that sits
  // closer than 8 degrees after another is left to the drawn gold line, or the two pins would pile up (the 12x sliver is 3.6 degrees wide).
  let edge = 0;
  let last = null;
  for (const { span } of spans) {
    if (last === null || (edge - last >= 8 && 360 - edge >= 8)) {
      svg.append(el('image', { href: 'assets/wheel/spoke.webp', x: 0, y: 0, width: 200, height: 200, transform: `rotate(${num(edge)} 100 100)` }));
      last = edge;
    }
    edge += span;
  }

  // labels: tangential on wide slices, along the radius on thin ones, and a thin sliver's label sits nearer the hub where
  // it cannot run into its neighbours' labels
  const labels = [];
  for (const { seg, mid, span } of spans) {
    const wide = span >= 40;
    const r = wide ? 56 : span >= 10 ? 66 : 34;
    const size = wide ? 13 : span >= 10 ? 10.5 : 9;
    const [tx, ty] = point(r, mid);
    const angle = wide ? mid : mid - 90 + (mid > 180 ? 180 : 0);
    const t = el('text', {
      x: num(tx), y: num(ty), 'text-anchor': 'middle', 'dominant-baseline': 'middle', 'font-size': size, 'font-weight': 800, fill: '#fff',
      stroke: 'rgba(20,6,40,0.7)', 'stroke-width': size * 0.28, 'paint-order': 'stroke', 'stroke-linejoin': 'round',
      transform: `rotate(${num(angle)} ${num(tx)} ${num(ty)})`, 'font-family': 'system-ui, sans-serif',
    });
    t.textContent = seg.label;
    let tag = null;
    if (!wide && span < 10) {
      // a sliver is narrower than its label, so the label sits on a small dark tag that reads over the neighbouring slices (art lane, 2026-11-25)
      const w = seg.label.length * size * 0.62 + 5;
      tag = el('rect', {
        x: num(tx - w / 2), y: num(ty - (size + 4) / 2), width: num(w), height: num(size + 4), rx: 3,
        fill: 'rgba(20,6,40,0.85)', stroke: '#f1d37e', 'stroke-width': 0.5,
        transform: `rotate(${num(angle)} ${num(tx)} ${num(ty)})`,
      });
      svg.append(tag);
    }
    svg.append(t);
    labels.push({ t, tag, label: seg.label, tx, ty, base: size, size });
  }
  // queue 427 item 5 (art lane, from the UI lane's note): a face 160 px wide draws a 9 unit label at 7.2 px, and the medium and thin
  // labels at 8.4 and 7.2 px. The sizes are in the 200 unit viewBox, so once the face is narrower than 200 px the labels are set to at
  // least 9 px on screen. At 200 px and wider nothing changes, because the bases are 9 units or more and need is 9 units or less there.
  // The sliver's tag grows with its label. The face measures itself, so the wheel's CSS size needs no change.
  const fitLabels = (px) => {
    if (!(px > 0)) return;
    const need = (9 * 200) / px;
    for (const p of labels) {
      const size = Math.max(p.base, need);
      if (size === p.size) continue;
      p.size = size;
      p.t.setAttribute('font-size', size);
      p.t.setAttribute('stroke-width', size * 0.28);
      if (p.tag) {
        const w = p.label.length * size * 0.62 + 5;
        p.tag.setAttribute('x', num(p.tx - w / 2));
        p.tag.setAttribute('y', num(p.ty - (size + 4) / 2));
        p.tag.setAttribute('width', num(w));
        p.tag.setAttribute('height', num(size + 4));
      }
    }
  };
  if (typeof ResizeObserver !== 'undefined') new ResizeObserver(([entry]) => fitLabels(entry.contentRect.width)).observe(svg);

  // hub
  const hub = [
    el('circle', { cx: 100, cy: 100, r: 17, fill: 'url(#wa-hub)', stroke: '#5a3a0c', 'stroke-width': 0.8 }),
    el('circle', { cx: 100, cy: 100, r: 9.5, fill: '#6a4310', stroke: '#3a2308', 'stroke-width': 0.6 }),
    el('circle', { cx: 100, cy: 100, r: 6.5, fill: 'url(#wa-hub)' }),
    el('ellipse', { cx: 97, cy: 96.5, rx: 3, ry: 1.6, fill: '#fff', opacity: 0.55 }),
  ];
  svg.append(...hub);

  // the brass rim, its lamps and the hub cap rendered in Blender (tools/assets/money-wheel-rim.py), with a little bloom over the lit lamps. The
  // drawn ones stay until it has loaded, and for good if it fails. It turns with the wheel, so it is lit the same from every side.
  const bloom = el('g', { filter: 'url(#wa-glow)', opacity: 0.75 });
  for (let i = 0; i < BULBS; i += 2) {
    const [x, y] = point(93.2, (i / BULBS) * 360);
    bloom.append(el('circle', { cx: num(x), cy: num(y), r: 4.2, fill: '#fff1c0' }));
  }
  const render = picture('assets/wheel/rim.webp', () => {
    for (const n of [...drawn, ...hub]) n.remove();
    render.after(bloom);
  });
  svg.append(render);
  return { svg };
}
