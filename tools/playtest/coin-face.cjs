// How much of the time the lobby hero's gold coin shows its face to the camera (art lane, round 255, item YB5). No render: this reads
// the coin's face direction from assets/3d/coin-gold.glb (the CoinFace mesh's thinnest axis, decoded from its quantised positions),
// reads the coin's tilt and spin from js/hero3d.js (the rotation.x and rotation.y lines in the loop, and the camera rule), and
// samples the angle between the face's normal and the camera direction every 0.05 s from 0 to 20 s.
//
// The face counts as shown when its normal is within 35 degrees of the camera direction, on either side of the coin. The check
// passes when that holds for at least 60 percent of the 20 seconds at each width.
//
// Canvas aspects come from a 390 by 844 (2x) and a 1280 by 800 (1x) lobby, measured in the page: 177 by 73 CSS px (2.43) and
// 269 by 272 (0.99). js/hero3d.js moves the camera to 5.6 units out at 0.15 height for a canvas wider than 1.2, else 6.5 at 0.25.
//
// Usage (from the repo root): node tools/playtest/coin-face.cjs
// Exits 0 when the share is at least 60 percent at both widths, 1 when it is not.
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..', '..');
const LIMIT_DEG = 35;
const NEED = 0.6;
const SEC = 20;
const STEP = 0.05;
const WIDTHS = [
  { label: '390x844 2x (canvas 2.43)', aspect: 2.425 },
  { label: '1280x800 1x (canvas 0.99)', aspect: 0.989 },
  { label: '320x568 2x (canvas 2.25)', aspect: 2.254 },
  { label: '768x1024 2x (canvas 2.12)', aspect: 2.120 },
  { label: '1024x768 1x (canvas 0.93)', aspect: 0.934 },
];

// The face normal from the GLB: the CoinFace mesh's positions, decoded (KHR_mesh_quantization stores them as normalised int16).
function faceNormal() {
  const b = fs.readFileSync(path.join(ROOT, 'assets/3d/coin-gold.glb'));
  const jl = b.readUInt32LE(12);
  const j = JSON.parse(b.slice(20, 20 + jl).toString('utf8'));
  const bin = b.slice(20 + jl + 8);
  const mesh = j.meshes.find((m) => m.name === 'CoinFace');
  if (!mesh) throw new Error('coin-gold.glb: no CoinFace mesh');
  const a = j.accessors[mesh.primitives[0].attributes.POSITION];
  const bv = j.bufferViews[a.bufferView];
  const base = (bv.byteOffset || 0) + (a.byteOffset || 0);
  const size = { 5122: 2, 5126: 4 }[a.componentType];
  const stride = bv.byteStride || 3 * size;
  const read = (o) => (a.componentType === 5122 ? bin.readInt16LE(o) / 32767 : bin.readFloatLE(o));
  const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < a.count; i++) for (let c = 0; c < 3; c++) { const v = read(base + i * stride + c * size); lo[c] = Math.min(lo[c], v); hi[c] = Math.max(hi[c], v); }
  const span = [0, 1, 2].map((c) => hi[c] - lo[c]);
  const axis = span.indexOf(Math.min(...span));
  const n = [0, 0, 0];
  n[axis] = 1;
  return { n, span: span.map((s) => +s.toFixed(4)), axis: 'xyz'[axis] };
}

// The tilt and spin from js/hero3d.js: the loop's two rotation lines, read so that the check follows the code.
function coinMotion() {
  const src = fs.readFileSync(path.join(ROOT, 'js/hero3d.js'), 'utf8');
  const x = src.match(/coin\.rotation\.x = ([\d.]+) \+ Math\.sin\(t \* ([\d.]+)\) \* ([\d.]+) \* k;/);
  const y = src.match(/coin\.rotation\.y = t \* ([\d.]+) \* k \+ ([\d.]+);/);
  const bob = src.match(/coin\.position\.y = Math\.sin\(t \* ([\d.]+)\) \* ([\d.]+) \* k;/);
  if (!x || !y || !bob) throw new Error('js/hero3d.js: the coin rotation or position lines are not in the form this check reads');
  return {
    tiltBase: +x[1], tiltFreq: +x[2], tiltAmp: +x[3],
    spin: +y[1], spinOffset: +y[2],
    bobFreq: +bob[1], bobAmp: +bob[2],
  };
}

// The rotation XYZ, as three.js applies it to a vector: R = Rx * Ry * Rz, so R v = Rx(Ry(Rz v)).
function rotate(v, rx, ry) {
  const [x0, y0, z0] = v;
  // Ry
  const x1 = Math.cos(ry) * x0 + Math.sin(ry) * z0;
  const y1 = y0;
  const z1 = -Math.sin(ry) * x0 + Math.cos(ry) * z0;
  // Rx
  return [x1, Math.cos(rx) * y1 - Math.sin(rx) * z1, Math.sin(rx) * y1 + Math.cos(rx) * z1];
}

function share(face, m, aspect) {
  const wide = aspect > 1.2;
  const cam = [0, wide ? 0.15 : 0.25, wide ? 5.6 : 6.5];
  const limit = Math.cos((LIMIT_DEG * Math.PI) / 180);
  let inside = 0, n = 0, minA = 180, maxA = 0, sumA = 0;
  for (let t = 0; t <= SEC + 1e-9; t += STEP) {
    const k = 1;
    const rx = m.tiltBase + Math.sin(t * m.tiltFreq) * m.tiltAmp * k;
    const ry = t * m.spin * k + m.spinOffset;
    const nw = rotate(face.n, rx, ry);
    const cy = Math.sin(t * m.bobFreq) * m.bobAmp * k;
    const v = [cam[0], cam[1] - cy, cam[2]];
    const len = Math.hypot(...v);
    const d = Math.abs(nw[0] * v[0] + nw[1] * v[1] + nw[2] * v[2]) / len;
    const ang = (Math.acos(Math.min(1, d)) * 180) / Math.PI;
    if (d >= limit) inside++;
    minA = Math.min(minA, ang); maxA = Math.max(maxA, ang); sumA += ang; n++;
  }
  return { share: inside / n, mean: sumA / n, min: minA, max: maxA };
}

const face = faceNormal();
const m = coinMotion();
console.log(`face normal: the ${face.axis} axis (thinnest span ${face.span.join(' x ')}), tilt ${m.tiltBase} + ${m.tiltAmp} sin(${m.tiltFreq} t), spin ${m.spin} t + ${m.spinOffset}`);
let ok = true;
for (const w of WIDTHS) {
  const r = share(face, m, w.aspect);
  const pass = r.share >= NEED;
  if (!pass) ok = false;
  console.log(`${w.label}: face within ${LIMIT_DEG} degrees for ${(r.share * 100).toFixed(1)} percent of 0 to ${SEC} s (angle mean ${r.mean.toFixed(1)}, range ${r.min.toFixed(1)} to ${r.max.toFixed(1)} degrees) ${pass ? 'PASS' : 'FAIL'}`);
}
process.exit(ok ? 0 : 1);
