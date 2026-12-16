// Shared 3D helpers. Three.js (MIT, self-hosted in assets/vendor/three) is only fetched when a 3D scene opens.

let threePromise = null;
export const loadThree = () => (threePromise ??= import('../assets/vendor/three/three.module.js'));

export function webglAvailable() {
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch {
    return false;
  }
}

// The pixel ratio for a stage: 3 for a canvas up to SMALL_STAGE_DEVICE_PX device pixels (the lobby hero and the 3D game tables on a 3x phone), 2 above it.
// The tables were capped at 2x while the limit was 300,000: a table is 333 to 358 CSS px wide, 683,000 to 1,150,000 device pixels at 3x, so each read soft on a
// 3x phone (0.67 backing pixels per screen pixel: tools/assets/check-sharpness.cjs --dpr=3; the Blackjack felt lettering was visibly soft by eye, art lane,
// 2026-11-24). The limit is 1,200,000 now. This costs each table up to about 2.25 times the fill rate on a 3x phone, which headless rendering cannot measure:
// an old 3x phone is the thing to watch.
const SMALL_STAGE_DEVICE_PX = 1200000;
// `limit` lets one stage set its own size for the 3x ratio. Blackjack's overlay passes 1,800,000: its phone stage is 358 by 430 CSS px since the rendered
// table (1,385,000 device pixels at 3x, over the shared limit, so it read 0.67 again), and it draws only cards, chips and shades on a clear canvas, so the
// extra pixels are nearly all empty (art lane, 2026-12-14; tools/assets/check-sharpness.cjs --dpr=3 blackjack).
export function pixelRatioFor(container, limit = SMALL_STAGE_DEVICE_PX) {
  const dpr = window.devicePixelRatio || 1;
  const r = container.getBoundingClientRect();
  const area = r.width * r.height * dpr * dpr;
  return area > 0 && area <= limit ? Math.min(dpr, 3) : Math.min(dpr, 2);
}

/** A renderer appended to `container`. Returns { THREE, renderer }. */
export async function createStageRenderer(container, { alpha = true } = {}) {
  const THREE = await loadThree();
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha, powerPreference: 'high-performance' });
  renderer.setPixelRatio(pixelRatioFor(container));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  renderer.domElement.setAttribute('aria-hidden', 'true');
  container.append(renderer.domElement);
  return { THREE, renderer };
}

/** A tiny studio of glowing panels, baked into an environment map so gold and glass get real reflections. */
export function makeEnvironment(THREE, renderer) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x1a1033);
  const panel = (w, h, color, k, pos) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k), side: THREE.DoubleSide }));
    m.position.set(...pos);
    m.lookAt(0, 0, 0);
    scene.add(m);
  };
  panel(10, 3, 0xfff1c8, 7, [0, 7, 4]);
  panel(4, 7, 0xcfe0ff, 3.5, [-8, 1, 3]);
  panel(4, 7, 0xffc2f0, 3.5, [8, 1, 3]);
  panel(12, 2, 0xffffff, 2.5, [0, -6, 6]);
  panel(6, 6, 0xffe6a0, 2, [0, 1, 9]);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const texture = pmrem.fromScene(scene, 0.04).texture;
  pmrem.dispose();
  return texture;
}

/** Render one of our SVG symbols to a crisp texture. */
export function symbolTexture(THREE, renderer, name, size = 384, dir = 'assets/symbols', ext = 'svg') {
  // A webp sprite drawn at 192 or 288 px loads its own copy at that size (`<name>-<size>.webp`, 49 to 56 dB against the 384 px file at
  // the same size), not the 384 px file: about 321 KB less per 3D drum at 192 px. The 384 px file is the fallback.
  const sources = ext === 'webp' && (size === 144 || size === 192 || size === 288)
    ? [`${dir}/${name}-${size}.${ext}`, `${dir}/${name}.${ext}`]
    : [`${dir}/${name}.${ext}`];
  return new Promise((resolve) => {
    const tryAt = (i) => {
      if (i >= sources.length) return resolve(null);
      const img = new Image();
      img.onload = () => {
        const c = document.createElement('canvas');
        c.width = c.height = size;
        c.getContext('2d').drawImage(img, 0, 0, size, size);
        const t = new THREE.CanvasTexture(c);
        t.colorSpace = THREE.SRGBColorSpace;
        t.anisotropy = renderer.capabilities.getMaxAnisotropy();
        resolve(t);
      };
      img.onerror = () => tryAt(i + 1);
      img.src = sources[i];
    };
    tryAt(0);
  });
}

/** Soft radial glow for additive sprites. */
export function glowTexture(THREE, rgb = '255,232,150') {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, `rgba(${rgb},1)`);
  grad.addColorStop(0.35, `rgba(${rgb},0.45)`);
  grad.addColorStop(1, `rgba(${rgb},0)`);
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** Rounded-rectangle path (centered) for Shapes and holes. */
export function roundedRect(path, w, h, r) {
  const x = -w / 2;
  const y = -h / 2;
  path.moveTo(x + r, y);
  path.lineTo(x + w - r, y);
  path.quadraticCurveTo(x + w, y, x + w, y + r);
  path.lineTo(x + w, y + h - r);
  path.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  path.lineTo(x + r, y + h);
  path.quadraticCurveTo(x, y + h, x, y + h - r);
  path.lineTo(x, y + r);
  path.quadraticCurveTo(x, y, x + r, y);
  return path;
}

/** Keep a renderer and camera sized to a container. Returns a disconnect function. */
/**
 * Tracks whether `el` is on screen (with a margin, so a scene is already drawing as it scrolls back in). A render loop checks `.on` before the expensive `renderer.render`; it must still run
 * its game logic and animations either way, because games await them (a card flight, a spinning reel) and would hang if they froze while the scene was scrolled away.
 * Without this a scene scrolled out of view drew exactly as much as one in view (measured: 1920 against 2016 draw calls in 3 s for Gem Rush 3D, 512 against 512 for Blackjack, 3180 against 3180 for Roulette).
 * Call `.stop()` when the scene is torn down. Where IntersectionObserver is missing it reports on screen, so the scene just draws as it always did.
 */
export function trackOnScreen(el, margin = '80px') {
  let on = true;
  const watcher = typeof IntersectionObserver === 'function' ? new IntersectionObserver((entries) => { on = entries[entries.length - 1].isIntersecting; }, { rootMargin: margin }) : null;
  watcher?.observe(el);
  return { get on() { return on; }, stop() { watcher?.disconnect(); } };
}

export function fitToContainer(container, renderer, onSize, { smallStagePx } = {}) {
  const apply = () => {
    const w = Math.max(1, container.clientWidth);
    const h = Math.max(1, container.clientHeight);
    // the ratio follows the stage's size, not the size it had when the renderer was made: a stage made before its container was laid out (the
    // Blackjack table) got the 2x fallback for good (art lane, 2026-11-24; tools/assets/check-sharpness.cjs --dpr=3)
    renderer.setPixelRatio(pixelRatioFor(container, smallStagePx));
    renderer.setSize(w, h, true);
    onSize(w, h);
  };
  apply();
  const ro = new ResizeObserver(apply);
  ro.observe(container);
  return () => ro.disconnect();
}

export const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);
export const easeOutBack = (t, c1 = 1.15) => 1 + (c1 + 1) * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
export const mod = (n, m) => ((n % m) + m) % m;

/** False when the visitor has asked to save data or is on a 2g connection: the 3D hero (three.js and three models, about 450 KB) is a luxury there, and the lobby keeps its sprite gems. */
export function canAffordHero3D() {
  const c = navigator.connection;
  return !(c && (c.saveData || /(^|-)2g$/.test(c.effectiveType || '')));
}

/** Calls `fn` once the page has finished loading and the browser is idle (at the latest 2.5 s after that), so decoration waits behind the content. Returns a function that cancels it. */
export function whenIdle(fn) {
  let cancel = () => {};
  const idle = () => {
    if (typeof requestIdleCallback === 'function') {
      const id = requestIdleCallback(fn, { timeout: 2500 });
      cancel = () => cancelIdleCallback(id);
    } else {
      const id = setTimeout(fn, 1200);
      cancel = () => clearTimeout(id);
    }
  };
  if (document.readyState === 'complete') idle();
  else {
    addEventListener('load', idle, { once: true });
    cancel = () => removeEventListener('load', idle);
  }
  return () => cancel();
}
