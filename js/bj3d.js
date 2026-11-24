// A real 3D blackjack table (Three.js): padded leather rail, felt with gold lettering, cards dealt from a shoe with
// soft shadows, a flipping hole card, and chip stacks that pay out or get swept. The game rules stay in games/blackjack.js.
import { createStageRenderer, makeEnvironment, glowTexture, fitToContainer, easeOutCubic, trackOnScreen } from './three-kit.js';
import { reducedMotion } from './ui.js';
import { sfx } from './audio.js';

const CW = 1.1; // card width
const CH = 1.54; // card length
const SPACING = 0.82;
const ROW = { dealer: -2.0, player: 1.5 };
const SHOE = [5.4, 0.9, -3.3];
const BET_POS = [0, 0, 3.55];
const SUIT_COLOR = { '♠': '#14121c', '♣': '#14121c', '♥': '#d11f3a', '♦': '#d11f3a' };
const CHIP = { 100: ['#2563eb', '₿1'], 500: ['#c1202f', '₿5'], 1000: ['#15803d', '₿10'], 5000: ['#6d28d9', '₿50'] };
const DENOMS = [5000, 1000, 500, 100];
const PIPS = {
  2: [[0.5, 0.2], [0.5, 0.8]],
  3: [[0.5, 0.2], [0.5, 0.5], [0.5, 0.8]],
  4: [[0.3, 0.2], [0.7, 0.2], [0.3, 0.8], [0.7, 0.8]],
  5: [[0.3, 0.2], [0.7, 0.2], [0.5, 0.5], [0.3, 0.8], [0.7, 0.8]],
  6: [[0.3, 0.2], [0.7, 0.2], [0.3, 0.5], [0.7, 0.5], [0.3, 0.8], [0.7, 0.8]],
  7: [[0.3, 0.2], [0.7, 0.2], [0.5, 0.35], [0.3, 0.5], [0.7, 0.5], [0.3, 0.8], [0.7, 0.8]],
  8: [[0.3, 0.2], [0.7, 0.2], [0.5, 0.35], [0.3, 0.5], [0.7, 0.5], [0.5, 0.65], [0.3, 0.8], [0.7, 0.8]],
  9: [[0.3, 0.17], [0.7, 0.17], [0.3, 0.39], [0.7, 0.39], [0.5, 0.5], [0.3, 0.61], [0.7, 0.61], [0.3, 0.83], [0.7, 0.83]],
  10: [[0.3, 0.17], [0.7, 0.17], [0.5, 0.28], [0.3, 0.39], [0.7, 0.39], [0.3, 0.61], [0.7, 0.61], [0.5, 0.72], [0.3, 0.83], [0.7, 0.83]],
};

const rr = (g, x, y, w, h, r) => {
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
};
const noiseCanvas = (size = 256, alpha = 0.16) => {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d');
  const img = g.createImageData(size, size);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = Math.random() * 255;
    img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
    img.data[i + 3] = alpha * 255;
  }
  g.putImageData(img, 0, 0);
  return c;
};

function feltTexture(THREE, renderer) {
  const W = 2048;
  const H = 1536;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d');
  const bg = g.createRadialGradient(W / 2, H * 0.5, 80, W / 2, H * 0.5, W * 0.62);
  bg.addColorStop(0, '#1fb17b');
  bg.addColorStop(0.55, '#0e6a4a');
  bg.addColorStop(1, '#053a2a');
  g.fillStyle = bg;
  g.fillRect(0, 0, W, H);
  g.globalAlpha = 0.5;
  g.fillStyle = g.createPattern(noiseCanvas(256, 0.18), 'repeat');
  g.fillRect(0, 0, W, H);
  g.globalAlpha = 1;
  // table outline: flat dealer edge, curved player edge
  const path = (inset) => {
    g.beginPath();
    g.moveTo(inset, inset);
    g.lineTo(W - inset, inset);
    g.lineTo(W - inset, 820);
    g.ellipse(W / 2, 820, W / 2 - inset, 716 - inset, 0, 0, Math.PI, false);
    g.closePath();
  };
  g.strokeStyle = 'rgba(247,201,72,.75)';
  g.lineWidth = 7;
  path(64);
  g.stroke();
  g.lineWidth = 3;
  g.strokeStyle = 'rgba(247,201,72,.4)';
  path(88);
  g.stroke();
  // lettering on arcs
  const arcText = (text, cx, cy, radius, centerAngle, size, color) => {
    g.save();
    g.font = `bold ${size}px Georgia, 'Times New Roman', serif`;
    g.fillStyle = color;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    const spacing = size * 0.78;
    const total = (text.length - 1) * spacing;
    for (let i = 0; i < text.length; i++) {
      const a = centerAngle + (-total / 2 + i * spacing) / radius;
      g.save();
      g.translate(cx + Math.cos(a) * radius, cy + Math.sin(a) * radius);
      g.rotate(a + Math.PI / 2);
      g.fillText(text[i], 0, 0);
      g.restore();
    }
    g.restore();
  };
  arcText('BLACKJACK PAYS 3 TO 2', W / 2, 1020, 560, -Math.PI / 2, 74, 'rgba(255,226,138,.62)');
  arcText('DEALER STANDS ON ALL 17s', W / 2, 1020, 440, -Math.PI / 2, 44, 'rgba(255,226,138,.42)');
  // betting circle
  g.strokeStyle = 'rgba(255,226,138,.7)';
  g.lineWidth = 6;
  g.beginPath();
  g.arc(W / 2, 1149, 112, 0, Math.PI * 2);
  g.stroke();
  g.lineWidth = 2;
  g.beginPath();
  g.arc(W / 2, 1149, 98, 0, Math.PI * 2);
  g.stroke();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = renderer.capabilities.getMaxAnisotropy();
  return t;
}

function cardFaceTexture(THREE, renderer, rank, suit) {
  const W = 256;
  const H = 358;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d');
  const bg = g.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, '#ffffff');
  bg.addColorStop(1, '#e8eaf3');
  rr(g, 2, 2, W - 4, H - 4, 18);
  g.fillStyle = bg;
  g.fill();
  g.strokeStyle = 'rgba(0,0,0,.28)';
  g.lineWidth = 3;
  g.stroke();
  const col = SUIT_COLOR[suit];
  g.fillStyle = col;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  const corner = () => {
    g.font = "bold 50px Georgia, 'Times New Roman', serif";
    g.fillText(rank, 36, 56);
    g.font = '40px system-ui, Arial, sans-serif';
    g.fillText(suit, 36, 104);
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
      g.save();
      g.translate(W * (0.22 + px * 0.56), H * (0.13 + py * 0.74));
      if (py > 0.5) g.rotate(Math.PI);
      g.font = '58px system-ui, Arial, sans-serif';
      g.fillText(suit, 0, 0);
      g.restore();
    }
  } else if (rank === 'A') {
    g.font = '170px system-ui, Arial, sans-serif';
    g.fillText(suit, W / 2, H / 2 + 6);
  } else {
    // court cards: an original ornamental frame with a monogram, not a portrait
    rr(g, 62, 70, W - 124, H - 140, 12);
    const fr = g.createLinearGradient(0, 0, W, H);
    fr.addColorStop(0, '#fff3b0');
    fr.addColorStop(0.5, '#d89a1a');
    fr.addColorStop(1, '#f7c948');
    g.lineWidth = 6;
    g.strokeStyle = fr;
    g.stroke();
    g.fillStyle = col;
    g.globalAlpha = 0.1;
    g.fill();
    g.globalAlpha = 1;
    g.fillStyle = col;
    g.font = "bold 132px Georgia, 'Times New Roman', serif";
    g.fillText(rank, W / 2, H / 2 - 4);
    g.font = '46px system-ui, Arial, sans-serif';
    g.fillText(suit, W / 2, H / 2 - 92);
    g.save();
    g.translate(W / 2, H / 2 + 92);
    g.rotate(Math.PI);
    g.fillText(suit, 0, 0);
    g.restore();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = renderer.capabilities.getMaxAnisotropy();
  return t;
}

function cardBackTexture(THREE, renderer) {
  const W = 256;
  const H = 358;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d');
  rr(g, 2, 2, W - 4, H - 4, 18);
  g.fillStyle = '#ffffff';
  g.fill();
  rr(g, 14, 14, W - 28, H - 28, 10);
  const pg = g.createLinearGradient(0, 0, W, H);
  pg.addColorStop(0, '#7b3fe4');
  pg.addColorStop(1, '#4a1aa0');
  g.fillStyle = pg;
  g.fill();
  g.save();
  rr(g, 14, 14, W - 28, H - 28, 10);
  g.clip();
  g.strokeStyle = 'rgba(255,255,255,.22)';
  g.lineWidth = 3;
  for (let i = -H; i < W + H; i += 22) {
    g.beginPath();
    g.moveTo(i, 0);
    g.lineTo(i + H, H);
    g.moveTo(i + H, 0);
    g.lineTo(i, H);
    g.stroke();
  }
  g.restore();
  g.strokeStyle = '#f7c948';
  g.lineWidth = 5;
  rr(g, 26, 26, W - 52, H - 52, 8);
  g.stroke();
  g.fillStyle = '#f7c948';
  g.beginPath();
  g.moveTo(W / 2, H / 2 - 54);
  g.lineTo(W / 2 + 40, H / 2);
  g.lineTo(W / 2, H / 2 + 54);
  g.lineTo(W / 2 - 40, H / 2);
  g.closePath();
  g.fill();
  g.fillStyle = '#4a1aa0';
  g.beginPath();
  g.arc(W / 2, H / 2, 14, 0, 6.283);
  g.fill();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = renderer.capabilities.getMaxAnisotropy();
  return t;
}

function chipTextures(THREE, renderer, amount) {
  const [color, label] = CHIP[amount];
  const S = 256;
  const top = document.createElement('canvas');
  top.width = top.height = S;
  const g = top.getContext('2d');
  g.fillStyle = color;
  g.beginPath();
  g.arc(S / 2, S / 2, S / 2, 0, 6.283);
  g.fill();
  g.strokeStyle = '#fff';
  g.lineWidth = 26;
  g.setLineDash([34, 34]);
  g.beginPath();
  g.arc(S / 2, S / 2, S / 2 - 22, 0, 6.283);
  g.stroke();
  g.setLineDash([]);
  g.fillStyle = 'rgba(0,0,0,.22)';
  g.beginPath();
  g.arc(S / 2, S / 2, 78, 0, 6.283);
  g.fill();
  g.strokeStyle = '#fff';
  g.lineWidth = 6;
  g.beginPath();
  g.arc(S / 2, S / 2, 84, 0, 6.283);
  g.stroke();
  g.fillStyle = '#fff';
  g.font = "bold 70px 'Lilita One', system-ui, Arial, sans-serif";
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(label, S / 2, S / 2 + 4);
  const side = document.createElement('canvas');
  side.width = 128;
  side.height = 16;
  const sg = side.getContext('2d');
  for (let i = 0; i < 8; i++) {
    sg.fillStyle = i % 2 ? '#fff' : color;
    sg.fillRect(i * 16, 0, 16, 16);
  }
  const mk = (cv, repeat) => {
    const t = new THREE.CanvasTexture(cv);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = renderer.capabilities.getMaxAnisotropy();
    if (repeat) t.wrapS = THREE.RepeatWrapping;
    return t;
  };
  return { top: mk(top), side: mk(side, true) };
}

export async function createBlackjackScene(container) {
  const { THREE, renderer } = await createStageRenderer(container);
  const onScreen = trackOnScreen(container); // skip drawing while the table is scrolled out of view (the card animations still run, because the game awaits them)
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene();
  scene.environment = makeEnvironment(THREE, renderer);
  const camera = new THREE.PerspectiveCamera(34, 1.6, 0.1, 100);

  // lights: warm key with soft shadows, a warm pool over the felt, a cool rim
  scene.add(new THREE.AmbientLight(0xffffff, 0.5));
  const key = new THREE.DirectionalLight(0xfff0d8, 2.6);
  key.position.set(-4, 10, 5);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.camera.left = -10;
  key.shadow.camera.right = 10;
  key.shadow.camera.top = 8;
  key.shadow.camera.bottom = -8;
  key.shadow.bias = -0.0004;
  key.shadow.radius = 5;
  scene.add(key);
  const pool = new THREE.PointLight(0xffc87a, 90, 30, 2);
  pool.position.set(0, 6, 1.5);
  scene.add(pool);
  const rim = new THREE.PointLight(0x9ab8ff, 40, 40, 2);
  rim.position.set(7, 3, -6);
  scene.add(rim);

  // table: felt top, padded leather rail with a gold inlay, wooden body
  const tableShape = (off) => {
    const s = new THREE.Shape();
    s.moveTo(-7 - off, 4.5 + off);
    s.lineTo(7 + off, 4.5 + off);
    s.lineTo(7 + off, -1);
    s.absellipse(0, -1, 7 + off, 4.8 + off, 0, -Math.PI, true);
    s.closePath();
    return s;
  };
  const feltGeo = new THREE.ShapeGeometry(tableShape(0), 64);
  const pos = feltGeo.attributes.position;
  const uv = feltGeo.attributes.uv;
  for (let i = 0; i < pos.count; i++) uv.setXY(i, (pos.getX(i) + 7) / 14, (pos.getY(i) + 5.8) / 10.3);
  feltGeo.rotateX(-Math.PI / 2);
  const felt = new THREE.Mesh(feltGeo, new THREE.MeshStandardMaterial({ map: feltTexture(THREE, renderer), roughness: 0.95, metalness: 0 }));
  felt.receiveShadow = true;
  scene.add(felt);

  const ringGeo = (outer, inner, depth, bevel) => {
    const s = tableShape(outer);
    s.holes.push(new THREE.Path(tableShape(inner).getPoints(64).reverse()));
    const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 6, curveSegments: 48 });
    g.rotateX(-Math.PI / 2);
    return g;
  };
  const leather = new THREE.MeshStandardMaterial({ color: 0x3c1c10, roughness: 0.5, metalness: 0.08, envMapIntensity: 1.1 });
  const rail = new THREE.Mesh(ringGeo(1.5, 0.02, 0.42, 0.2), leather);
  rail.position.y = -0.02;
  rail.castShadow = true;
  rail.receiveShadow = true;
  scene.add(rail);
  const gold = new THREE.MeshStandardMaterial({ color: 0xf2b830, metalness: 1, roughness: 0.28, envMapIntensity: 1.5 });
  const inlay = new THREE.Mesh(ringGeo(0.62, 0.52, 0.02, 0.02), gold);
  inlay.position.y = 0.66;
  scene.add(inlay);
  const body = new THREE.Mesh(new THREE.ExtrudeGeometry(tableShape(2.0), { depth: 1.0, bevelEnabled: false, curveSegments: 48 }).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x1c0e08, roughness: 0.7 }));
  body.position.y = -1.1;
  body.castShadow = true;
  body.receiveShadow = true;
  scene.add(body);

  // the shoe: a beveled wedge (tall at the back, low at the exit), a stack of cards lying on its slope, and gold trim at the exit and the back.
  // It faces the middle of the table; the cards still fly from SHOE, which sits just above the front of the stack.
  const shoe = new THREE.Group();
  // the table's gold is fully metallic and reflects the dark room, which makes small trim look black from the camera; the shoe's trim is a warmer, less metallic gold
  const shoeGold = new THREE.MeshStandardMaterial({ color: 0xf5c040, metalness: 0.7, roughness: 0.32, emissive: 0x3a2400, envMapIntensity: 1.2 });
  const shoeBodyMat = new THREE.MeshStandardMaterial({ color: 0x1b0f33, roughness: 0.28, metalness: 0.35, envMapIntensity: 1.3 });
  const profile = new THREE.Shape();
  profile.moveTo(-0.85, 0);
  profile.lineTo(0.85, 0);
  profile.lineTo(0.85, 0.78);
  profile.lineTo(0, 0.6);
  profile.lineTo(-0.85, 0.4);
  profile.closePath();
  const shoeBody = new THREE.Mesh(new THREE.ExtrudeGeometry(profile, { depth: 1.0, bevelEnabled: true, bevelSize: 0.035, bevelThickness: 0.035, bevelSegments: 2 }).translate(0, 0, -0.5), shoeBodyMat);
  shoeBody.castShadow = true;
  shoe.add(shoeBody);
  const slope = Math.atan2(0.2, 0.85);
  const stack = new THREE.Group();
  for (let i = 0; i < 9; i++) {
    const card = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.018, 0.78), new THREE.MeshStandardMaterial({ color: i % 2 ? 0xf3eddc : 0xe6dfcb, roughness: 0.7 }));
    card.position.y = i * 0.019;
    stack.add(card);
  }
  stack.position.set(-0.28, 0.49, 0);
  stack.rotation.z = slope;
  shoe.add(stack);
  const lip = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.3, 1.02), shoeGold); // the gold exit lip
  lip.position.set(-0.86, 0.22, 0);
  shoe.add(lip);
  const backPlate = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.62, 0.98), shoeGold);
  backPlate.position.set(0.87, 0.4, 0);
  shoe.add(backPlate);
  const shoeRail = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.035, 0.05), shoeGold); // a gold line along each side of the slope
  for (const z of [-0.5, 0.5]) {
    const r = shoeRail.clone();
    r.position.set(0, 0.51, z);
    r.rotation.z = slope * 0.9;
    shoe.add(r);
  }
  shoe.position.set(SHOE[0] + 0.2, 0.0, SHOE[2]);
  shoe.rotation.y = 0.54;
  shoe.scale.setScalar(1.15);
  scene.add(shoe);

  // soft contact shadow + drifting warm bokeh
  // The floor only shows the table's shadow (ShadowMaterial draws nothing else), so there is no edge to see at the canvas border.
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(26, 20).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({ opacity: 0.5 }));
  floor.position.y = -1.2;
  floor.receiveShadow = true;
  scene.add(floor);
  const glow = glowTexture(THREE, '255,214,140');
  const bokeh = Array.from({ length: 14 }, () => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color: 0xffd9a0, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0.18 + Math.random() * 0.25 }));
    s.position.set((Math.random() - 0.5) * 22, -4.5 + Math.random() * 3, -6 - Math.random() * 6);
    s.scale.setScalar(0.8 + Math.random() * 1.8);
    s.userData.phase = Math.random() * 6.28;
    scene.add(s);
    return s;
  });

  // cards and chips
  const cardGeo = new THREE.BoxGeometry(CW, 0.014, CH);
  const edge = new THREE.MeshStandardMaterial({ color: 0xf4f4f8, roughness: 0.6 });
  const backTex = cardBackTexture(THREE, renderer);
  const faceCache = new Map();
  const faceTex = (rank, suit) => {
    const k = rank + suit;
    if (!faceCache.has(k)) faceCache.set(k, cardFaceTexture(THREE, renderer, rank, suit));
    return faceCache.get(k);
  };
  const chipCache = new Map();
  const chipMats = (amount) => {
    if (!chipCache.has(amount)) {
      const t = chipTextures(THREE, renderer, amount);
      chipCache.set(amount, [new THREE.MeshStandardMaterial({ map: t.side, roughness: 0.45, envMapIntensity: 0.8 }), new THREE.MeshStandardMaterial({ map: t.top, roughness: 0.4, envMapIntensity: 0.8 }), new THREE.MeshStandardMaterial({ map: t.top, roughness: 0.4 })]);
    }
    return chipCache.get(amount);
  };
  const chipGeo = new THREE.CylinderGeometry(0.36, 0.36, 0.075, 48);

  const hands = { dealer: [], player: [] };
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

  const layout = (side) => {
    const list = hands[side];
    const n = list.length;
    list.forEach((c, i) => {
      c.tx = (i - (n - 1) / 2) * SPACING;
      c.tz = ROW[side] + (i % 2) * 0.03;
      c.ty = 0.02 + i * 0.017;
    });
  };

  const makeCard = (card, faceDown) => {
    const mats = [edge, edge, new THREE.MeshStandardMaterial({ map: faceTex(card.r, card.suit), roughness: 0.45 }), new THREE.MeshStandardMaterial({ map: backTex, roughness: 0.45 }), edge, edge];
    const m = new THREE.Mesh(cardGeo, mats);
    m.castShadow = true;
    m.receiveShadow = true;
    m.rotation.z = faceDown ? Math.PI : 0;
    return m;
  };

  const burst = (x, y, z, n = 10) => {
    if (reducedMotion()) return;
    for (let i = 0; i < n; i++) {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color: 0xffe9a0, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false }));
      s.position.set(x, y, z);
      s.scale.setScalar(0.2 + Math.random() * 0.3);
      scene.add(s);
      const vx = (Math.random() - 0.5) * 3;
      const vy = 1.5 + Math.random() * 2.5;
      const vz = (Math.random() - 0.5) * 3;
      run(900 + Math.random() * 500, (p) => {
        s.position.set(x + vx * p, y + vy * p - 2.2 * p * p, z + vz * p);
        s.material.opacity = 1 - p;
        if (p >= 1) {
          scene.remove(s);
          s.material.dispose();
        }
      });
    }
  };

  // ---- chips ----
  let bet = 0;
  let betGroup = new THREE.Group();
  betGroup.position.set(...BET_POS);
  scene.add(betGroup);
  const buildChips = (amount, group) => {
    group.clear();
    let left = amount;
    const stacks = [];
    for (const d of DENOMS) {
      const n = Math.floor(left / d);
      left -= n * d;
      if (n) stacks.push([d, Math.min(n, 9)]);
    }
    stacks.forEach(([d, n], k) => {
      const x = (k - (stacks.length - 1) / 2) * 0.82;
      for (let i = 0; i < n; i++) {
        const c = new THREE.Mesh(chipGeo, chipMats(d));
        c.castShadow = true;
        c.position.set(x + (Math.random() - 0.5) * 0.03, 0.04 + i * 0.078, (Math.random() - 0.5) * 0.03);
        c.rotation.y = Math.random() * 6.28;
        c.userData.y = c.position.y;
        group.add(c);
      }
    });
  };
  const dropChips = (group) => {
    group.children.forEach((c, i) => {
      c.position.y = c.userData.y + 1.4;
      setTimeout(() => {
        const y0 = c.position.y;
        run(240, (p) => {
          c.position.y = y0 + (c.userData.y - y0) * easeOutCubic(p);
        });
      }, i * 24);
    });
  };

  const api = {
    deal(side, card, faceDown = false) {
      sfx('card');
      const list = hands[side];
      const mesh = makeCard(card, faceDown);
      scene.add(mesh);
      const c = { mesh, card, faceDown, fly: true };
      list.push(c);
      layout(side);
      mesh.position.set(...SHOE);
      const ry0 = Math.random() * 1.2 - 0.6;
      const ry1 = (Math.random() - 0.5) * 0.1;
      const from = [...SHOE];
      return run(520, (p) => {
        const e = easeOutCubic(p);
        mesh.position.set(from[0] + (c.tx - from[0]) * e, from[1] + (c.ty - from[1]) * e + Math.sin(Math.PI * p) * 1.1, from[2] + (c.tz - from[2]) * e);
        mesh.rotation.y = ry0 + (ry1 - ry0) * e;
        mesh.rotation.x = Math.sin(Math.PI * p) * -0.4;
        if (p >= 1) c.fly = false;
      });
    },
    flipHole() {
      const c = hands.dealer[1];
      if (!c || !c.faceDown) return Promise.resolve();
      sfx('card');
      c.fly = true;
      return run(560, (p) => {
        const e = easeOutCubic(p);
        c.mesh.rotation.z = Math.PI * (1 - e);
        c.mesh.position.y = c.ty + Math.sin(Math.PI * p) * 1.2;
        c.mesh.rotation.x = Math.sin(Math.PI * p) * -0.25;
        if (p >= 1) {
          c.faceDown = false;
          c.fly = false;
        }
      });
    },
    setBet(amount) {
      if (amount === bet) return;
      bet = amount;
      betGroup.position.set(...BET_POS);
      betGroup.scale.setScalar(1);
      buildChips(amount, betGroup);
      dropChips(betGroup);
    },
    /** kind: 'win' (stack matches the bet), 'bj' (3:2), 'push', 'lose' */
    async resolveBet(kind) {
      const g = betGroup;
      if (!g.children.length) return;
      if (kind === 'win' || kind === 'bj') {
        const prize = new THREE.Group();
        prize.position.set(0.9, 0, BET_POS[2] - 1.0);
        scene.add(prize);
        buildChips(kind === 'bj' ? Math.round(bet * 1.5) : bet, prize);
        dropChips(prize);
        sfx('chip');
        await run(650, () => {});
        const fromG = g.position.z;
        await run(700, (p) => {
          const e = easeOutCubic(p);
          g.position.z = fromG + e * 3.2;
          prize.position.z = BET_POS[2] - 1.0 + e * 4.2;
          g.scale.setScalar(1 - p * 0.7);
          prize.scale.setScalar(1 - p * 0.7);
        });
        scene.remove(prize);
        prize.clear();
      } else if (kind === 'lose') {
        const fromZ = g.position.z;
        await run(700, (p) => {
          g.position.z = fromZ - easeOutCubic(p) * 8.6;
          g.scale.setScalar(1 - p * 0.6);
        });
      } else {
        const fromZ = g.position.z;
        await run(550, (p) => {
          g.position.z = fromZ + easeOutCubic(p) * 3.2;
          g.scale.setScalar(1 - p * 0.7);
        });
      }
      g.clear();
      g.position.set(...BET_POS);
      g.scale.setScalar(1);
      bet = 0;
    },
    clearHands() {
      for (const side of ['dealer', 'player']) {
        for (const c of hands[side].splice(0)) {
          c.fly = true;
          const m = c.mesh;
          const p0 = m.position.clone();
          run(380, (p) => {
            const e = easeOutCubic(p);
            m.position.set(p0.x + (-6.4 - p0.x) * e, p0.y + Math.sin(Math.PI * p) * 0.6, p0.z + (-3.6 - p0.z) * e);
            m.rotation.y += 0.12;
            if (p >= 1) {
              scene.remove(m);
              for (const mt of m.material) if (mt !== edge) mt.dispose();
            }
          });
        }
      }
    },
    celebrate() {
      hands.player.forEach((c) => burst(c.tx, 0.6, c.tz, 8));
      burst(BET_POS[0], 0.8, BET_POS[2], 14);
    },
  };

  // ---- camera + render loop ----
  const pointer = { x: 0, y: 0 };
  const onMove = (e) => {
    const b = container.getBoundingClientRect();
    pointer.x = ((e.clientX - b.left) / b.width - 0.5) * 2;
    pointer.y = ((e.clientY - b.top) / b.height - 0.5) * 2;
  };
  const onLeave = () => {
    pointer.x = 0;
    pointer.y = 0;
  };
  container.addEventListener('pointermove', onMove);
  container.addEventListener('pointerleave', onLeave);
  let dist = 20;
  const stopFit = fitToContainer(container, renderer, (w, h) => {
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    const tan = Math.tan((camera.fov * Math.PI) / 360);
    dist = Math.max(9.3 / (tan * camera.aspect), 5.9 / tan) * 1.16; // a margin for the near rail, which sits below the centre
  });
  const dir = new THREE.Vector3(0, Math.sin(0.92), Math.cos(0.92));
  const FOCUS_Z = 1.7; // look a little toward the player's rail, so the whole table fits the frame
  const t0 = performance.now();
  let raf = 0;
  const loop = (now) => {
    raf = requestAnimationFrame(loop);
    const t = (now - t0) / 1000;
    const sway = reducedMotion() ? 0 : 1;
    const tx = pointer.x * 1.1 + Math.sin(t * 0.3) * 0.25 * sway;
    const ty = pointer.y * 0.5;
    camera.position.set(tx, dir.y * dist + ty, dir.z * dist + FOCUS_Z);
    camera.lookAt(0, 0, FOCUS_Z);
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
        const m = c.mesh;
        m.position.x += (c.tx - m.position.x) * 0.16;
        m.position.z += (c.tz - m.position.z) * 0.16;
        m.position.y += (c.ty - m.position.y) * 0.3;
      }
    }
    for (const b of bokeh) {
      b.position.y += Math.sin(t * 0.4 + b.userData.phase) * 0.003;
      b.material.opacity = 0.14 + 0.16 * (0.5 + 0.5 * Math.sin(t * 0.7 + b.userData.phase));
    }
    if (onScreen.on) renderer.render(scene, camera);
  };
  raf = requestAnimationFrame(loop);

  api.dispose = () => {
    cancelAnimationFrame(raf);
    onScreen.stop();
    stopFit();
    container.removeEventListener('pointermove', onMove);
    container.removeEventListener('pointerleave', onLeave);
    scene.traverse((o) => {
      o.geometry?.dispose?.();
      for (const m of Array.isArray(o.material) ? o.material : o.material ? [o.material] : []) {
        m.map?.dispose?.();
        m.dispose();
      }
    });
    scene.environment?.dispose?.();
    renderer.dispose();
    renderer.domElement.remove();
  };
  return api;
}
