// "Gem Rush 3D": the same math as Gem Rush (slots-math.js) on real 3D drum reels.
// Each reel is a 16-face drum; the three faces in front are the visible rows. Falls back to the flat game without WebGL.
import { h, fmt, modal, countUp, reducedMotion, isModalOpen, toast } from '../ui.js';
import { coinShower, winBanner, resultGlow, spinning } from '../fx.js';
import { sfx } from '../audio.js';
import { randInt } from '../rng.js';
import { SYMBOLS, STRIP_LENGTH, gridAt, evaluate, PAYTABLE, SCATTER_PAY, LINES, WILD, GEM_PAYTABLE, GEM_SCATTER_PAY } from './slots-math.js';
import { buildStage, LINE_COLORS, mostWinsOneCell } from './slotkit.js';
import { createPlayControls, pace, isQuietWin, quietLine } from './playmode.js';
import { owedRound } from './owed.js';
import * as flat from './slots.js';
import { createStageRenderer, makeEnvironment, symbolTexture, glowTexture, roundedRect, fitToContainer, easeOutBack, mod, webglAvailable, trackOnScreen } from '../three-kit.js';

const BETS = [100, 200, 500, 1000, 2500, 5000];
const LABEL = { cherry: 'Ruby', lemon: 'Topaz', grape: 'Amethyst', bell: 'Emerald', bar: 'Gold bars', seven: 'Lucky 7', diamond: 'Diamond', star: 'Star', crown: 'Crown' };

const FACES = 16;
const DELTA = (Math.PI * 2) / FACES;
const CELL = 1.1; // arc length of one face
const R = CELL / DELTA; // drum radius so faces sit edge to edge
const PITCH = 1.12; // distance between reels
const HOLE_W = 5 * PITCH + 0.16;
const HOLE_H = 3.34;
const FRONT_Z = R + 0.1;
const rowY = (row) => R * Math.sin(DELTA * (1 - row)); // row 0 = top
const faceAt = (m, row) => mod(m + 1 - row, FACES); // which face sits in a row when face m is centered
const circ = (a, b) => {
  const d = mod(a - b, FACES);
  return Math.min(d, FACES - d);
};
const flatImg = (name) => h('img', { src: `assets/symbols/${name}.svg`, alt: LABEL[name] || name, draggable: 'false' });
// The paytable icon matches the reel: a rendered sprite when the game has one (cfg.sprites), otherwise the flat art.
// The sprites are the lossless WebP copies (assets/symbols-3d/webp/, from tools/assets/tile-sprites.sh): the same 384 px image at about a third of the bytes of the PNGs, which stay the source.
// A sprite icon takes a 192 or 288 px copy (art lane, round one hundred and seventy-nine, items DU and EG): the 144 px copies fall under the
// 39 dB bar at these sizes, and the 384 px file made every paytable open fetch a second set of about 470 KiB. The copy is chosen by the icon's
// drawn size (52 CSS px on a phone, 68 otherwise, times the density): 192 px up to 170 device px (156 on a phone at 3x, 136 on a desktop at 2x),
// 288 px above that (204 on a desktop at 3x). It is not chosen by the image cache: a srcset with sizes picked different copies on different
// runs, and the drum's own copies are not always still cached when the Paytable opens.
export const spriteIcon = (base, alt) => {
  // css/scene.css draws these icons at 28 px at 360 px and under (the gem paytable keeps its picture column there), 52 px up to 480, 68 above
  const css = window.matchMedia('(max-width: 360px)').matches ? 28 : window.matchMedia('(max-width: 480px)').matches ? 52 : 68;
  // 192 px serves up to 210 device px (0.9 times at 213): a sideways 3x icon draws 204 device px, where the 192 px copy is 0.94 times and the
  // 288 px set (288 KiB) was over the paytable's 200 KiB budget (art lane, round 197, item GP)
  // round 209, item IU: below 140 device px the 144 px copy served (2.1 times at a 1x desktop's 68 px). Ninety-first queue, item 1 (art lane,
  // 2026-12-03): the 96 px copy serves from 91 to 140 device px (1.41 times at 68 px, 1.85 at a 1x phone's 52 px), and the 144 px copy
  // stays for the 2x phone (1.38 times at 104) and the 2x desktop (1.06 at 136). Lossless copies from the same 384 px master.
  // Ninety-second queue, item 3: the 64 px copy serves a 1x phone's 52 device px (1.23 times; the 96 px copy was 1.85).
  const dev = css * (window.devicePixelRatio || 1);
  // ninety-third queue, item 1: the 28 px icons (320 and 360 wide) take the 32 px copy at 1x (1.14 times) and the 64 px copy at 2x (1.14)
  // art lane, queue 191 (cross-lane change for the games lane): the 144 copies are lossless now (commit 0d4518ea), so the 2x phone's 104 device px takes
  // the 144 copy (1.38 times; 47.6 to 52.2 dB at 104 px for the nine HD icons, against 48.8 to 53.6 on the 192) and saves about 64 KB when the Paytable opens
  const size = dev > 210 ? 288 : dev > 120 ? 192 : dev > 90 ? 144 : dev > 60 ? 96 : dev > 40 ? 64 : 32;
  return h('img', { class: 'pt-sprite', src: `${base}-${size}.webp`, alt, draggable: 'false' });
};
const paytableIcon = (name, sprites) =>
  sprites?.[name]
    ? spriteIcon(`assets/symbols-3d/webp/${sprites[name]}`, LABEL[name] || name)
    : flatImg(name);

export const DEFAULT_CFG = {
  title: 'GEM RUSH 3D',
  tagline: 'Real 3D drum reels. Match 3 or more from the left on any of 10 lines.',
  theme: 'gem',
  dressing: 'machine-gem-rush',
  pay: GEM_PAYTABLE, // 101% (slots-math.js); Vault Rush 3D sets its own
  scatterPay: GEM_SCATTER_PAY,
  SYMBOLS,
  STRIP_LENGTH,
  gridAt,
  evaluate,
  LABEL,
  fallback: flat,
};

/** cfg lets another game reuse the 3D reels: symbols, math, labels, fallback, and optional paytable() / drawBonus() + bonus() hooks. */
export function mount(root, ctx, cfg = DEFAULT_CFG) {
  const { SYMBOLS, STRIP_LENGTH, gridAt, evaluate, LABEL } = cfg;
  const rndSym = () => SYMBOLS[randInt(SYMBOLS.length)];
  if (!webglAvailable()) return cfg.fallback.mount(root, cfg.fallbackCtx ? { ...ctx, ...cfg.fallbackCtx } : ctx); // a boosted cfg keeps its own pays on the flat machine
  const { store } = ctx;
  const owed = owedRound(); // what a spin in flight still owes (js/games/owed.js)
  let betIdx = 2;
  let busy = false;
  let alive = true;
  let S = null; // scene state once the 3D side is ready
  let grid = gridAt([0, 0, 0, 0, 0].map(() => randInt(STRIP_LENGTH)));

  const sceneEl = h('div', { class: 'scene3d' }, h('div', { class: 'scene3d-loading', text: 'Loading 3D…' }));
  const betEl = h('span', { class: 'bet-amount', text: fmt(BETS[betIdx]) });
  const winEl = h('span', { class: 'win-amount', text: fmt(0) });
  const spinBtn = h('button', { class: 'btn-spin', text: 'SPIN', disabled: true, onclick: () => controls.press() });

  function setBet(delta) {
    if (busy || controls.isAuto()) return;
    betIdx = Math.max(0, Math.min(BETS.length - 1, betIdx + delta));
    betEl.textContent = fmt(BETS[betIdx]);
  }
  // the Auto setup states the machine's return: Gem Rush 3D and HD 101%, Vault Rush 3D 99% and its Boost 102%
  const keepLine = (cfg.pay ?? PAYTABLE) === GEM_PAYTABLE ? 'On average the machine pays back about ₿101 for every ₿100 you put through it.' : (cfg.pay ?? PAYTABLE) === PAYTABLE ? 'On average the machine keeps about ₿1 of every ₿100 you put through it.' : 'On average the machine pays back about ₿102 for every ₿100 you put through it.';
  const controls = createPlayControls({ ctx, spin, spinBtn, getBet: () => BETS[betIdx], ready: () => !!S, keepLine });
  const kit = buildStage({ title: cfg.title, tagline: cfg.tagline, theme: cfg.theme, reelsEl: sceneEl, winEl, betEl, spinBtn, bump: setBet, store, bare: true, tools: controls.el });
  if (cfg.machineClass) kit.stage.classList.add(cfg.machineClass); // a per-machine hook for css/app.css
  if (cfg.dressing) kit.stage.classList.add(cfg.dressing); // the Gem Rush machine's dressing (css/scene.css, .machine-gem-rush); Vault Rush 3D does not set it
  controls.attach(kit.cabinet);

  // ------------------------------------------------------------------------------------------
  async function init() {
    const { THREE, renderer } = await createStageRenderer(sceneEl);
    const onScreen = trackOnScreen(sceneEl); // skip drawing while the scene is scrolled out of view (the animations below still run)
    const discard = () => {
      renderer.dispose();
      renderer.domElement.remove();
    };
    if (!alive) return discard();

    const scene = new THREE.Scene();
    scene.environment = makeEnvironment(THREE, renderer);
    const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 80);
    scene.add(new THREE.AmbientLight(0xffffff, 0.9));
    const key = new THREE.DirectionalLight(0xffeccc, 2.6);
    key.position.set(3, 6, 10);
    scene.add(key);
    const fillL = new THREE.PointLight(0xb68cff, 40, 30, 2);
    fillL.position.set(-6, 2, 8);
    scene.add(fillL);
    const rimL = new THREE.PointLight(0xff9ad8, 30, 30, 2);
    rimL.position.set(6, -2, 8);
    scene.add(rimL);

    // a symbol with a rendered sprite (cfg.sprites) uses the sprite; the rest use their SVG. The five reels share the stage's width (its
    // zoomed width, as drawn), so a reel is about a fifth of it: 171 device px on a 390 px phone at 3x, where a 384 px texture is 2.2 times
    // too large, so a 192 px texture is drawn there; 206 device px at 1280 by 800 and 2x takes 288 (1.4 times); 384 above 300 (art lane,
    // round one hundred and forty-nine, PH)
    const sizeFor = (stageCss) => {
      const reelDevicePx = (stageCss * (window.devicePixelRatio || 1)) / 5;
      return reelDevicePx <= 150 ? 144 : reelDevicePx <= 200 ? 192 : reelDevicePx <= 300 ? 288 : 384;
    };
    let texSize = sizeFor(sceneEl.getBoundingClientRect().width);
    const loadTextures = (size) => Promise.all(
      SYMBOLS.map((n) => (cfg.sprites?.[n] ? symbolTexture(THREE, renderer, cfg.sprites[n], size, 'assets/symbols-3d/webp', 'webp') : symbolTexture(THREE, renderer, n, size))),
    );
    const texList = await loadTextures(texSize);
    if (!alive) return discard();
    let tex = Object.fromEntries(SYMBOLS.map((n, i) => [n, texList[i]]));

    const gold = new THREE.MeshStandardMaterial({ color: 0xf2b830, metalness: 1, roughness: 0.26, envMapIntensity: 1.5 });

    // drums
    const planeGeo = new THREE.PlaneGeometry(CELL * 0.94, CELL * 0.94);
    const drumMat = new THREE.MeshStandardMaterial({ color: 0x140a38, roughness: 0.7, metalness: 0.15 });
    const reels = [];
    for (let i = 0; i < 5; i++) {
      const group = new THREE.Group();
      group.position.x = (i - 2) * PITCH;
      scene.add(group);
      const body = new THREE.Mesh(new THREE.CylinderGeometry(R - 0.06, R - 0.06, 1.02, 64, 1), drumMat);
      body.rotation.z = Math.PI / 2;
      group.add(body);
      const drum = new THREE.Group();
      group.add(drum);
      const faces = [];
      for (let k = 0; k < FACES; k++) {
        const phi = k * DELTA;
        const mat = new THREE.MeshBasicMaterial({ map: tex[SYMBOLS[0]], transparent: true, depthWrite: false });
        const mesh = new THREE.Mesh(planeGeo, mat);
        mesh.position.set(0, R * Math.sin(phi), R * Math.cos(phi));
        mesh.rotation.x = -phi;
        drum.add(mesh);
        faces.push(mesh);
      }
      reels.push({ group, drum, faces, theta: 0, m: 0, tween: null });
    }
    // gold dividers between the reels
    const dividerGeo = new THREE.BoxGeometry(0.05, HOLE_H, 0.5);
    for (let i = 1; i < 5; i++) {
      const d = new THREE.Mesh(dividerGeo, gold);
      d.position.set((i - 2.5) * PITCH, 0, R + 0.02);
      scene.add(d);
    }

    // front panel with a window, patterned
    const pc = document.createElement('canvas');
    pc.width = pc.height = 128;
    const pg = pc.getContext('2d');
    const grad = pg.createLinearGradient(0, 0, 128, 128);
    grad.addColorStop(0, '#2c1771');
    grad.addColorStop(1, '#1a0d4a');
    pg.fillStyle = grad;
    pg.fillRect(0, 0, 128, 128);
    pg.strokeStyle = 'rgba(255,220,120,.16)';
    pg.lineWidth = 2;
    pg.beginPath();
    pg.moveTo(0, 64);
    pg.lineTo(64, 0);
    pg.lineTo(128, 64);
    pg.lineTo(64, 128);
    pg.closePath();
    pg.stroke();
    pg.fillStyle = 'rgba(255,220,120,.3)';
    pg.beginPath();
    pg.arc(64, 64, 3, 0, 6.283);
    pg.fill();
    const panelTex = new THREE.CanvasTexture(pc);
    panelTex.wrapS = panelTex.wrapT = THREE.RepeatWrapping;
    panelTex.colorSpace = THREE.SRGBColorSpace;
    const panelShape = new THREE.Shape();
    panelShape.moveTo(-40, -30);
    panelShape.lineTo(40, -30);
    panelShape.lineTo(40, 30);
    panelShape.lineTo(-40, 30);
    panelShape.closePath();
    const hole = new THREE.Path();
    roundedRect(hole, HOLE_W, HOLE_H, 0.18);
    panelShape.holes.push(hole);
    const panel = new THREE.Mesh(new THREE.ShapeGeometry(panelShape, 24), new THREE.MeshStandardMaterial({ map: panelTex, roughness: 0.5, metalness: 0.35, envMapIntensity: 0.7 }));
    panel.position.z = FRONT_Z;
    scene.add(panel);

    // beveled gold bezel
    const bezelShape = new THREE.Shape();
    roundedRect(bezelShape, HOLE_W + 0.95, HOLE_H + 0.95, 0.4);
    const bezelHole = new THREE.Path();
    roundedRect(bezelHole, HOLE_W + 0.22, HOLE_H + 0.22, 0.2);
    bezelShape.holes.push(bezelHole);
    const bezel = new THREE.Mesh(new THREE.ExtrudeGeometry(bezelShape, { depth: 0.18, bevelEnabled: true, bevelThickness: 0.1, bevelSize: 0.1, bevelSegments: 5, curveSegments: 32 }), gold);
    bezel.position.z = FRONT_Z + 0.02;
    scene.add(bezel);

    // chasing bulbs around the bezel
    const bulbOn = new THREE.MeshBasicMaterial({ color: 0xfff6c8 });
    const bulbOff = new THREE.MeshBasicMaterial({ color: 0x9a7420 });
    const bulbGeo = new THREE.SphereGeometry(0.075, 12, 10);
    const bulbs = [];
    const bx = HOLE_W / 2 + 0.47;
    const by = HOLE_H / 2 + 0.47;
    const addBulb = (x, y) => {
      const b = new THREE.Mesh(bulbGeo, bulbOff);
      b.position.set(x, y, FRONT_Z + 0.27);
      scene.add(b);
      bulbs.push(b);
    };
    for (let i = 0; i <= 16; i++) addBulb(-bx + (2 * bx * i) / 16, by);
    for (let j = 1; j <= 8; j++) addBulb(bx, by - (2 * by * j) / 9);
    for (let i = 16; i >= 0; i--) addBulb(-bx + (2 * bx * i) / 16, -by);
    for (let j = 8; j >= 1; j--) addBulb(-bx, by - (2 * by * j) / 9);

    // ---- face / drum helpers ----
    const setFace = (r, k, name) => {
      r.faces[k].userData.sym = name;
      r.faces[k].material.map = tex[name];
    };
    const place = (r, m, col) => {
      r.m = m;
      r.theta = m * DELTA;
      for (let k = 0; k < FACES; k++) setFace(r, k, rndSym());
      for (let row = 0; row < 3; row++) setFace(r, faceAt(m, row), col[row]);
      r.drum.rotation.x = r.theta;
    };
    const shade = (r) => {
      for (let k = 0; k < FACES; k++) {
        const f = r.faces[k];
        const eff = k * DELTA - r.theta;
        const c = Math.cos(eff);
        f.visible = c > 0.02;
        if (f.visible) f.material.color.setScalar(0.38 + 0.62 * Math.pow(c, 0.9));
      }
    };
    reels.forEach((r, i) => {
      place(r, randInt(FACES), grid[i]);
      shade(r);
    });

    // ---- win effects ----
    const glowTex = glowTexture(THREE);
    const winObjs = [];
    const winTags = [];
    const winFaces = [];
    const sparks = [];
    let winning = false;
    const burst = (x, y, z, n = 8) => {
      if (reducedMotion()) return;
      for (let i = 0; i < n; i++) {
        const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0xffe9a0, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false }));
        s.position.set(x, y, z);
        s.scale.setScalar(0.22 + Math.random() * 0.3);
        scene.add(s);
        sparks.push({ s, vx: (Math.random() - 0.5) * 2.4, vy: (Math.random() - 0.2) * 2.4 + 0.5, vz: Math.random() * 1.4, life: 0, max: 0.8 + Math.random() * 0.6 });
      }
    };
    const clearWins3d = () => {
      for (const t of winTags.splice(0)) t.remove();
      for (const o of winObjs.splice(0)) {
        scene.remove(o);
        o.geometry?.dispose?.();
        o.material?.dispose?.();
      }
      for (const f of winFaces.splice(0)) f.scale.setScalar(1);
      winning = false;
      kit.cabinet.classList.remove('winning');
      kit.cabinet.classList.remove('crown-win', 'star-win');
    };
    // quiet = the win pays no more than the bet: thin lines only, no sound, sparkles, glow or pulsing.
    const showWins3d = (wins, { quiet = false } = {}) => {
      if (!quiet) {
        winning = true;
        kit.cabinet.classList.add('winning');
        // a crown line win takes the flat machine's violet tints (plaque, bezel, WIN cell and tags): css/motion.css and css/scene.css, .crown-win (round-thirty-two item BE)
        if (wins.some((w) => w.type === 'line' && w.symbol === 'crown')) kit.cabinet.classList.add('crown-win');
        // a win of stars alone glows the WIN counter teal, as on the flat machine (round-forty-four OM)
        if (wins.length && wins.every((w) => w.type === 'scatter')) kit.cabinet.classList.add('star-win');
        sfx(wins.every((w) => w.type === 'scatter') ? 'chime' : wins.some((w) => w.type === 'line' && w.symbol === 'crown') ? 'bonus' : 'win', wins.length);
      }
      // the amount of each middle cell's wins, as one gold tag on that cell (round-thirty item ZE; round-thirty-six item FA): projected to the screen; a star win alone is teal (round-thirty-four item DE)
      camera.updateMatrixWorld();
      const cellTags = new Map();
      for (const w of wins) {
        if ((w.type !== 'line' && w.type !== 'scatter') || !w.cells?.length) continue;
        const [reel, row] = w.cells[Math.floor((w.cells.length - 1) / 2)];
        const key = reel * 3 + row;
        const c = cellTags.get(key) ?? { reel, row, amount: 0, line: false, count: 0, stars: 0 };
        c.amount += w.amount;
        c.count += 1;
        if (w.type === 'scatter') c.stars = w.cells.length; // the star count of a star win on this cell (HF)
        c.line = c.line || w.type === 'line';
        cellTags.set(key, c);
      }
      for (const c of cellTags.values()) {
        const v = new THREE.Vector3((c.reel - 2) * PITCH, rowY(c.row), FRONT_Z + 0.2).project(camera);
        const tag = h('span', { class: c.line ? 'win-tag' : 'win-tag scatter', text: fmt(0), 'aria-label': quiet ? `Quiet win, ${fmt(c.amount)}` : `${c.line ? 'Line' : 'Star'} win, ${fmt(c.amount)}` }); // as on the flat machine (round-thirty-nine IH, round-forty JC)
        tag.style.left = `${((v.x + 1) / 2) * sceneEl.clientWidth}px`;
        tag.style.top = `${((1 - v.y) / 2) * sceneEl.clientHeight}px`;
        sceneEl.append(tag);
        winTags.push(tag);
        countUp(tag, c.amount, 400);
        // two or more wins through the cell: a "×N" badge; a star win of four or five: a "★N" badge (HF); the rightmost reels put it on the left (HE) (round-thirty-seven item GA)
        const badgeText = c.count >= 2 ? `×${c.count}` : c.stars >= 4 ? `★${c.stars}` : null;
        if (badgeText) {
          const badge = h('span', { class: c.count >= 2 ? 'win-tag-x' : 'win-tag-x star', text: badgeText }); // a star count takes the teal of a star tag (round-thirty-nine item IB)
          const onLeft = c.reel >= 3;
          const bx = ((v.x + 1) / 2) * sceneEl.clientWidth;
          badge.style.left = `${onLeft ? bx - 46 : bx + 46}px`;
          if (onLeft) badge.style.transform = 'translate(-100%, -50%)';
          badge.style.top = tag.style.top;
          sceneEl.append(badge);
          winTags.push(badge);
        }
      }
      // a crown line win's glow is violet, as the flat machine's bezel and WIN cell are (round-thirty-one item AE); other wins keep the gold glow
      // a scatter win's glow is teal, as its tag and its star cells are (round-thirty-five item ED)
      const glowColour = wins.some((x) => x.type === 'line' && x.symbol === 'crown') ? 0xc896ff : wins.some((x) => x.type === 'scatter') ? 0x78f0ff : 0xffe9a0;
      const seen = new Set();
      for (const w of wins) {
        if (w.type === 'line') {
          const pts = w.cells.map(([reel, row]) => new THREE.Vector3((reel - 2) * PITCH, rowY(row), FRONT_Z + 0.16));
          const path = new THREE.CurvePath();
          for (let i = 0; i < pts.length - 1; i++) path.add(new THREE.LineCurve3(pts[i], pts[i + 1]));
          const color = new THREE.Color(LINE_COLORS[w.line % LINE_COLORS.length]);
          const strokes = quiet ? [[0.02, 0.6, false]] : [[0.09, 0.28, true], [0.028, 0.95, false]];
          for (const [radius, opacity, additive] of strokes) {
            const tube = new THREE.Mesh(new THREE.TubeGeometry(path, Math.max(2, pts.length * 8), radius, 8, false), new THREE.MeshBasicMaterial({ color: additive ? color : 0xffffff, transparent: true, opacity, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending, depthWrite: false }));
            scene.add(tube);
            winObjs.push(tube);
          }
        }
        if (quiet) continue;
        for (const [reel, row] of w.cells) {
          const kk = reel * 3 + row;
          if (seen.has(kk)) continue;
          seen.add(kk);
          const r = reels[reel];
          winFaces.push(r.faces[faceAt(r.m, row)]);
          const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: glowColour, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false }));
          glow.position.set((reel - 2) * PITCH, rowY(row), FRONT_Z + 0.12);
          glow.scale.setScalar(2.1);
          glow.userData.glow = true;
          scene.add(glow);
          winObjs.push(glow);
          if (seen.size <= 7) burst((reel - 2) * PITCH, rowY(row), FRONT_Z + 0.3, 7);
        }
      }
    };

    // ---- reel spin ----
    const spinReel = (i, col, dur, delay) => {
      const r = reels[i];
      let m2;
      do m2 = randInt(FACES);
      while (circ(m2, r.m) < 3);
      for (let k = 0; k < FACES; k++) {
        if (circ(k, r.m) <= 1 || circ(k, m2) <= 1) continue;
        setFace(r, k, rndSym());
      }
      for (let row = 0; row < 3; row++) setFace(r, faceAt(m2, row), col[row]);
      if (i === 0) sfx('spin');
      // under reduced motion each reel turns once, with no column offset: the stops keep their order through `delay` (round-twenty-eight item XE)
      const turns = reducedMotion() ? 1 : 3 + i;
      const from = r.theta;
      const to = from + turns * Math.PI * 2 + mod(m2 * DELTA - from, Math.PI * 2);
      return new Promise((resolve) => {
        r.tween = { start: performance.now() + delay, dur, from, to, m2, resolve };
      });
    };

    // ---- camera, parallax, render loop ----
    const pointer = { x: 0, y: 0 };
    const onMove = (e) => {
      const b = sceneEl.getBoundingClientRect();
      pointer.x = ((e.clientX - b.left) / b.width - 0.5) * 2;
      pointer.y = -(((e.clientY - b.top) / b.height) - 0.5) * 2;
    };
    const onLeave = () => {
      pointer.x = 0;
      pointer.y = 0;
    };
    sceneEl.addEventListener('pointermove', onMove);
    sceneEl.addEventListener('pointerleave', onLeave);

    const VIS_W = HOLE_W + 1.9;
    const VIS_H = HOLE_H + 1.9;
    let baseZ = 20;
    const stopFit = fitToContainer(sceneEl, renderer, (w, hgt) => {
      camera.aspect = w / hgt;
      camera.updateProjectionMatrix();
      const tan = Math.tan((camera.fov * Math.PI) / 360);
      baseZ = FRONT_Z + 0.2 + Math.max(VIS_W / 2 / (tan * camera.aspect), VIS_H / 2 / tan);
      camera.position.z = baseZ;
    });

    const t0 = performance.now();
    let last = t0;
    let raf = 0;
    const loop = (now) => {
      raf = requestAnimationFrame(loop);
      const t = (now - t0) / 1000;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const sway = reducedMotion() ? 0 : 1;
      camera.position.x += (pointer.x * 0.7 + Math.sin(t * 0.5) * 0.2 * sway - camera.position.x) * 0.05;
      camera.position.y += (pointer.y * 0.4 + Math.cos(t * 0.4) * 0.09 * sway - camera.position.y) * 0.05;
      camera.lookAt(0, 0, R);

      for (const r of reels) {
        const tw = r.tween;
        if (!tw) continue;
        const p = (now - tw.start) / tw.dur;
        if (p < 0) continue;
        if (p >= 1) {
          r.theta = tw.to;
          r.m = tw.m2;
          r.drum.rotation.x = r.theta;
          shade(r);
          r.tween = null;
          sfx('stop');
          const fin = tw.resolve;
          fin();
          continue;
        }
        // under reduced motion the reel settles with a plain ease-out, with no bounce past its stop (round-twenty-nine item YB)
        r.theta = tw.from + (tw.to - tw.from) * (reducedMotion() ? 1 - (1 - p) ** 3 : easeOutBack(p, 1.05));
        r.drum.rotation.x = r.theta;
        shade(r);
      }

      const phase = Math.floor(t * (winning ? 6 : 2.5));
      for (let i = 0; i < bulbs.length; i++) bulbs[i].material = (i + phase) % 2 ? bulbOn : bulbOff;

      const k = 1 + 0.12 * Math.sin(t * 7);
      for (const f of winFaces) f.scale.setScalar(k);
      // the win glow breathes, unless reduced motion holds it at its base size (round-twenty-nine item YC)
      for (const o of winObjs) if (o.userData.glow) o.scale.setScalar(reducedMotion() ? 2.0 : 2.0 + 0.3 * Math.sin(t * 6));

      for (let i = sparks.length - 1; i >= 0; i--) {
        const sp = sparks[i];
        sp.life += dt;
        sp.vy -= 2.4 * dt;
        sp.s.position.x += sp.vx * dt;
        sp.s.position.y += sp.vy * dt;
        sp.s.position.z += sp.vz * dt;
        sp.s.material.opacity = Math.max(0, 1 - sp.life / sp.max);
        if (sp.life >= sp.max) {
          scene.remove(sp.s);
          sp.s.material.dispose();
          sparks.splice(i, 1);
        }
      }
      if (onScreen.on) renderer.render(scene, camera);
    };
    raf = requestAnimationFrame(loop);

    // The textures are sized when the drum mounts. A rotation or a resize that moves the stage into another size band loads the textures for
    // that band and points every face at them, so a phone turned to landscape is not left with its 192 px portrait texture (art lane, round
    // one hundred and seventy-eight, item DR). Stale loads are dropped; the old textures go once nothing uses them.
    let retexture = 0;
    const onStageSize = () => {
      const size = sizeFor(sceneEl.getBoundingClientRect().width);
      if (size === texSize) return;
      texSize = size;
      const run = ++retexture;
      loadTextures(size).then((list) => {
        if (!alive || run !== retexture) { list.forEach((t) => t?.dispose?.()); return; }
        const old = tex;
        tex = Object.fromEntries(SYMBOLS.map((n, i) => [n, list[i] ?? old[n]]));
        for (const r of reels) for (const f of r.faces) { f.material.map = tex[f.userData.sym ?? SYMBOLS[0]]; f.material.needsUpdate = true; }
        for (const [n, t] of Object.entries(old)) if (t && t !== tex[n]) t.dispose();
      });
    };
    const stageObserver = new ResizeObserver(onStageSize);
    stageObserver.observe(sceneEl);
    // The page fits the game to the window with CSS zoom: a new window changes the stage's on-screen width, but not its layout width,
    // so the observer above does not see it. A window resize is checked after the page has applied its zoom (art lane, round 179, DW).
    const onWindowResize = () => requestAnimationFrame(onStageSize);
    window.addEventListener('resize', onWindowResize);

    const dispose = () => {
      cancelAnimationFrame(raf);
      stageObserver.disconnect();
      window.removeEventListener('resize', onWindowResize);
      onScreen.stop();
      stopFit();
      sceneEl.removeEventListener('pointermove', onMove);
      sceneEl.removeEventListener('pointerleave', onLeave);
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

    sceneEl.querySelector('.scene3d-loading')?.remove();
    S = { reels, spinReel, showWins3d, clearWins3d, dispose };
    if (!alive) return S.dispose();
    controls.refresh();
  }
  init().catch((err) => {
    console.error('3D init failed', err);
    sceneEl.replaceChildren(h('div', { class: 'scene3d-loading', text: '3D could not start on this device.' }));
  });

  // ------------------------------------------------------------------------------------------
  // the count and its name stay on one line when the win line wraps (a no-break space, art lane round-eighty item V82-B)
  const describe = (w) => (w.type === 'scatter' ? `${w.count} Stars` : `${w.count}× ${LABEL[w.symbol]}`);

  /** Plays one round. Resolves { spun, bet, total, feature } so an Auto run can decide whether to keep going. */
  async function spin({ auto = false } = {}) {
    if (busy || !S) return { spun: false };
    if (!ctx.ensurePlayable()) return { spun: false };
    const bet = BETS[betIdx];
    if (!store.placeBet(bet)) {
      toast('Not enough crypto tokens for that bet. Lower it.');
      return { spun: false };
    }
    busy = true;
    controls.busy(true);
    spinning(kit.cabinet, true);
    S.clearWins3d();
    kit.winLines.textContent = 'Spinning…';
    kit.winLines.classList.remove('star');
    countUp(winEl, 0, 200);

    const p = pace();
    const next = gridAt([0, 0, 0, 0, 0].map(() => randInt(STRIP_LENGTH)));
    const result = evaluate(next, bet, cfg.pay ?? PAYTABLE, cfg.scatterPay ?? SCATTER_PAY);
    const drawn = cfg.drawBonus?.(next, bet) ?? null; // a feature (Vault Rush's Hold & Win) is drawn with the reels
    // the round is decided: leaving while it plays pays all of it (js/games/owed.js)
    let linePaid = false;
    const payLine = () => {
      if (!linePaid && result.total > 0) store.payout(result.total);
      linePaid = true;
    };
    owed.set(() => {
      payLine();
      if (drawn) store.payout(drawn.total);
      controls.finish({ auto });
    });
    const base = reducedMotion() ? Math.min(200, p.reel3d) : p.reel3d;
    await Promise.all(next.map((col, i) => S.spinReel(i, col, base + i * p.stagger3d, i * p.delay3d)));
    if (!alive) return { spun: false };
    grid = next;

    let total = result.total;
    if (result.total > 0) {
      payLine(); // the line win lands as the reels stop; a feature and the round stay owed
      const quiet = isQuietWin(result.total, bet);
      S.showWins3d(result.wins, { quiet });
      countUp(winEl, result.total, p.count);
      if (quiet) {
        kit.winLines.textContent = quietLine(result.total, bet);
        kit.winLines.classList.remove('star');
      } else {
        const shown = result.wins.slice(0, 3).map(describe).join(' · ');
        const oneCell = mostWinsOneCell(result.wins); // a cell that several wins pay through says so (round-forty-one item KD)
        kit.winLines.textContent = shown + (result.wins.length > 3 ? ` · +${result.wins.length - 3} more` : '') + (oneCell >= 2 ? ` · ${oneCell}\u00a0wins on one cell` : '');
        kit.winLines.classList.toggle('star', result.wins.every((w) => w.type === 'scatter')); // a win of stars alone sets its line in the star's teal (round-forty-four OR)
        const mult = result.total / bet;
        if (mult >= 10) {
          coinShower(mult >= 30 ? 150 : 90, result.wins.length && result.wins.every((w) => w.type === 'scatter') ? 'star' : null); // a win of stars alone showers teal coins (round-forty-six PC)
          // the card takes the top line win's colour and its Gem Rush tag (as the flat machine's does: js/games/slots.js)
          const topSym = result.wins.filter((w) => w.type === 'line').sort((a, b) => b.amount - a.amount)[0]?.symbol ?? (result.wins.length && result.wins.every((w) => w.type === 'scatter') ? 'star' : undefined); // a win of stars alone is teal (round-forty-four OD)
          const tier = cfg.dressing && mult >= 100 ? 'SUPERB WIN' : mult >= 30 ? 'MEGA WIN' : 'BIG WIN'; // the Gem Rush machines' third tier (round twenty-two, QA)
          winBanner(tier, result.total, cfg.dressing ? flat.WIN_WASH[topSym] ?? null : null, result.wins.length && result.wins.every((w) => w.type === 'scatter') ? `${result.wins[0].count} Stars` : null); // a star win's count, under the title (round-thirty-nine item IE)
          if (cfg.dressing) [...document.querySelectorAll('.bw')].pop()?.classList.add('gem-tier');
        }
      }
    } else {
      kit.winLines.textContent = 'No win this spin.';
      kit.winLines.classList.remove('star');
      sfx('lose');
    }
    let feature = false;
    if (drawn) {
      const b = await cfg.bonus({ grid, bet, drawn, S, kit, sceneEl, spinBtn, winEl, total: result.total });
      if (!alive) return { spun: false };
      feature = true;
      total += b.total;
    }
    owed.pay();
    busy = false;
    spinning(kit.cabinet, false);
    resultGlow(kit.cabinet, result.total, bet);
    controls.busy(false);
    return { spun: true, bet, total, feature };
  }

  // Paytable multipliers show to two decimals, as the engine pays them (a whole number was 6 to 10 cents out at the ₿5.00 stake). Payouts are unchanged; the five-of-a-kind column is measured at 320 px.
  const payText = (v) => String(Number(v.toFixed(2)));
  function showPaytable() {
    if (cfg.paytable) return cfg.paytable();
    const rows = ['crown', 'diamond', 'seven', 'bar', 'bell', 'grape', 'lemon', 'cherry'].map((n) =>
      h('tr', {}, h('td', {}, paytableIcon(n, cfg.sprites)), h('td', { text: LABEL[n] + (n === WILD ? ' (wild)' : '') }), ...[3, 4, 5].map((k) => h('td', { text: '×' + payText((cfg.pay ?? PAYTABLE)[n][k]) }))),
    );
    // The Star pays anywhere on the reels, so its row shows the scatter pays, labeled as such.
    rows.push(h('tr', {}, h('td', {}, paytableIcon('star', cfg.sprites)), h('td', { text: 'Star (anywhere)' }), ...[3, 4, 5].map((k) => h('td', { text: '×' + payText((cfg.scatterPay ?? SCATTER_PAY)[k]) }))));
    modal({
      title: `${cfg.paytableName ?? 'Gem Rush 3D'} paytable`,
      className: 'wide',
      body: h(
        'div',
        { class: 'paytable' + (cfg.dressing ? ' gem-paytable' : '') },
        h('table', {}, h('thead', {}, h('tr', {}, h('th'), h('th', { text: 'Symbol' }), h('th', { text: '3' }), h('th', { text: '4' }), h('th', { text: '5' }))), h('tbody', {}, rows)),
        h('p', { class: 'muted', text: `Values multiply the line bet (your bet ÷ ${LINES}). Lines pay from the left. The Crown is wild and replaces every symbol except the Star.` }),
        h('p', { class: 'muted star-note', text: `Star pays anywhere on the reels, as a multiple of your whole bet: 3 → ×${(cfg.scatterPay ?? SCATTER_PAY)[3]}, 4 → ×${(cfg.scatterPay ?? SCATTER_PAY)[4]}, 5 → ×${(cfg.scatterPay ?? SCATTER_PAY)[5]}.` }),
        h('p', { class: 'honest', text: 'Same math as Gem Rush: long-run return is 101%, so on average the machine pays back ₿101 for every ₿100 wagered.' }),
      ),
      actions: [{ label: 'Close', value: true, primary: true }],
    });
  }

  const onKey = (e) => {
    if (e.code === 'Space' && e.target === document.body && !isModalOpen()) {
      e.preventDefault();
      if (!e.repeat) controls.press(); // one press, one spin: holding the key does not repeat
    }
  };
  document.addEventListener('keydown', onKey);

  root.append(
    h(
      'section',
      { class: 'game slots' },
      h('div', { class: 'game-head' }, h('a', { class: 'back', href: '#/', text: '← Lobby' }), h('h1', { class: 'sr', text: cfg.paytableName ?? 'Gem Rush 3D' }), cfg.returnPct ? h('span', { class: 'muted small', text: `${cfg.returnPct}% return` }) : null, h('button', { class: 'link', text: 'Paytable', onclick: showPaytable })),
      kit.stage,
      h('p', { class: 'hint', text: 'Move your pointer over the machine to look around · Space to spin · Turbo and Auto spins are optional and come with limits' }),
    ),
  );

  return {
    unmount() {
      alive = false;
      controls.destroy();
      kit.destroy();
      document.removeEventListener('keydown', onKey);
      owed.close(); // a spin in flight is paid before the scene that would have paid it is torn down
      S?.dispose();
    },
  };
}
