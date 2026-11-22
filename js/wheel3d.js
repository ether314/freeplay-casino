// A real 3D roulette wheel (Three.js): wooden bowl, gold frets, raised hub, and a ball that spirals in and bounces into the pocket.
import { createStageRenderer, makeEnvironment, fitToContainer, easeOutCubic, mod, trackOnScreen } from './three-kit.js';
import { reducedMotion } from './ui.js';
import { sfx } from './audio.js';

const STEP = (Math.PI * 2) / 37;
const DISC = 3.15; // wheel disc radius
const POCKET_R = 2.58; // radius of the pocket centers
const TRACK = [[3.12, 0], [3.4, 0.07], [3.8, 0.3], [4.05, 0.52]]; // ball track height profile
const surfaceY = (r) => {
  if (r <= TRACK[0][0]) return 0;
  for (let i = 1; i < TRACK.length; i++) {
    if (r <= TRACK[i][0]) {
      const [r0, y0] = TRACK[i - 1];
      const [r1, y1] = TRACK[i];
      return y0 + ((r - r0) / (r1 - r0)) * (y1 - y0);
    }
  }
  return TRACK[TRACK.length - 1][1];
};

function wheelTexture(THREE, renderer, order, reds) {
  const S = 1024;
  const c = S / 2;
  const cv = document.createElement('canvas');
  cv.width = cv.height = S;
  const g = cv.getContext('2d');
  const bg = g.createRadialGradient(c, c, 0, c, c, c);
  bg.addColorStop(0, '#2d1b5a');
  bg.addColorStop(1, '#120a2e');
  g.fillStyle = bg;
  g.fillRect(0, 0, S, S);
  order.forEach((n, i) => {
    const a0 = i * STEP - STEP / 2 - Math.PI / 2;
    const a1 = i * STEP + STEP / 2 - Math.PI / 2;
    g.beginPath();
    g.arc(c, c, 490, a0, a1);
    g.arc(c, c, 300, a1, a0, true);
    g.closePath();
    const col = n === 0 ? ['#17b86a', '#0a6a3a'] : reds.has(n) ? ['#e4303f', '#8f1220'] : ['#2c2838', '#0b0a10'];
    const pg = g.createRadialGradient(c, c, 300, c, c, 490);
    pg.addColorStop(0, col[1]);
    pg.addColorStop(1, col[0]);
    g.fillStyle = pg;
    g.fill();
    g.strokeStyle = '#e9b92f';
    g.lineWidth = 3;
    g.stroke();
    g.save();
    g.translate(c, c);
    g.rotate(i * STEP);
    g.translate(0, -420);
    g.fillStyle = '#fff';
    g.font = 'bold 56px system-ui, Arial, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(String(n), 0, 0);
    g.restore();
  });
  g.strokeStyle = '#f2b830';
  g.lineWidth = 14;
  g.beginPath();
  g.arc(c, c, 500, 0, Math.PI * 2);
  g.stroke();
  g.lineWidth = 8;
  g.beginPath();
  g.arc(c, c, 296, 0, Math.PI * 2);
  g.stroke();
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = renderer.capabilities.getMaxAnisotropy();
  return t;
}

/** order: the pocket sequence around the wheel; reds: Set of red numbers. */
export async function createWheel3D(container, { order, reds }) {
  const { THREE, renderer } = await createStageRenderer(container);
  const onScreen = trackOnScreen(container); // skip drawing while the wheel is scrolled out of view (the spin tween still runs, because the game awaits it)
  const scene = new THREE.Scene();
  scene.environment = makeEnvironment(THREE, renderer);
  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 80);
  scene.add(new THREE.AmbientLight(0xffffff, 0.8));
  const key = new THREE.DirectionalLight(0xffeccc, 2.8);
  key.position.set(4, 9, 5);
  scene.add(key);
  const warm = new THREE.PointLight(0xffd9a0, 70, 30, 2);
  warm.position.set(0, 4.2, 1);
  scene.add(warm);

  const gold = new THREE.MeshStandardMaterial({ color: 0xf2b830, metalness: 1, roughness: 0.25, envMapIntensity: 1.5 });
  const wood = new THREE.MeshStandardMaterial({ color: 0x6a3a18, roughness: 0.38, metalness: 0.2, envMapIntensity: 1, side: THREE.DoubleSide });

  // bowl (a lathe of the outer profile) + gold rim
  const bowlPts = [[3.12, 0], [3.4, 0.07], [3.8, 0.3], [4.05, 0.52], [4.22, 0.6], [4.36, 0.5], [4.42, 0.25], [4.44, -0.45], [0.01, -0.45]].map(([x, y]) => new THREE.Vector2(x, y));
  scene.add(new THREE.Mesh(new THREE.LatheGeometry(bowlPts, 96), wood));
  const rim = new THREE.Mesh(new THREE.TorusGeometry(4.22, 0.05, 12, 96), gold);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.62;
  scene.add(rim);

  // soft contact shadow
  const sc = document.createElement('canvas');
  sc.width = sc.height = 256;
  const sg = sc.getContext('2d');
  const sgrad = sg.createRadialGradient(128, 128, 56, 128, 128, 96);
  sgrad.addColorStop(0, 'rgba(0,0,0,.55)');
  sgrad.addColorStop(1, 'rgba(0,0,0,0)');
  sg.fillStyle = sgrad;
  sg.fillRect(0, 0, 256, 256);
  const shadow = new THREE.Mesh(new THREE.CircleGeometry(6.2, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(sc), transparent: true, depthWrite: false }));
  shadow.position.y = -0.46;
  scene.add(shadow);

  // wheel: textured disc, gold frets, raised hub
  const wheel = new THREE.Group();
  scene.add(wheel);
  const tex = wheelTexture(THREE, renderer, order, reds);
  wheel.add(new THREE.Mesh(new THREE.CircleGeometry(DISC, 96).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.32, metalness: 0.15, envMapIntensity: 0.8 })));
  const fretGeo = new THREE.BoxGeometry(0.035, 0.07, 1.2);
  for (let i = 0; i < 37; i++) {
    const a = (i - 0.5) * STEP;
    const f = new THREE.Mesh(fretGeo, gold);
    f.position.set(Math.sin(a) * 2.43, 0.035, -Math.cos(a) * 2.43);
    f.rotation.y = Math.PI - a;
    wheel.add(f);
  }
  const hubPts = [[0.001, 0.62], [0.14, 0.62], [0.22, 0.5], [0.5, 0.34], [1.1, 0.2], [1.75, 0.09], [1.95, 0]].map(([x, y]) => new THREE.Vector2(x, y));
  wheel.add(new THREE.Mesh(new THREE.LatheGeometry(hubPts, 64), new THREE.MeshStandardMaterial({ color: 0x2a1a52, metalness: 0.7, roughness: 0.3, envMapIntensity: 1.2 })));
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.95, 0.05, 10, 96), gold);
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.04;
  wheel.add(ring);
  const turret = new THREE.Mesh(new THREE.SphereGeometry(0.2, 24, 16), gold);
  turret.position.y = 0.72;
  wheel.add(turret);
  for (let k = 0; k < 4; k++) {
    const arm = new THREE.Group();
    arm.rotation.y = (k * Math.PI) / 2;
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.0, 12).rotateZ(Math.PI / 2), gold);
    bar.position.set(0.5, 0.66, 0);
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.08, 14, 12), gold);
    knob.position.set(1.0, 0.66, 0);
    arm.add(bar, knob);
    wheel.add(arm);
  }

  // the ball
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.1, 28, 18), new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 0.35, roughness: 0.12, envMapIntensity: 1.8 }));
  scene.add(ball);
  let ballAngle = -0.9;
  const placeBall = (r, y) => ball.position.set(Math.sin(ballAngle) * r, y, -Math.cos(ballAngle) * r);
  placeBall(POCKET_R, 0.13);
  wheel.attach(ball);

  // camera: 3/4 view with gentle parallax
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
  const stopFit = fitToContainer(container, renderer, (w, h) => {
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  });

  let tween = null;
  const t0 = performance.now();
  let raf = 0;
  const loop = (now) => {
    raf = requestAnimationFrame(loop);
    const t = (now - t0) / 1000;
    const sway = reducedMotion() ? 0 : 1;
    camera.position.set(pointer.x * 1.4 + Math.sin(t * 0.35) * 0.3 * sway, 12.4 + pointer.y * 0.6, 7.9);
    camera.lookAt(0, -0.1, 0.25);

    if (tween) {
      const p = Math.min(1, (now - tween.start) / tween.dur);
      wheel.rotation.y = tween.a0 + (tween.a1 - tween.a0) * easeOutCubic(p);
      ballAngle = tween.b0 + (tween.b1 - tween.b0) * (1 - Math.pow(1 - p, 2.2));
      const q = Math.max(0, Math.min(1, (p - 0.55) / 0.45));
      const s = q * q * (3 - 2 * q);
      const r = 3.75 + (POCKET_R - 3.75) * s;
      let y = surfaceY(r) + 0.1;
      if (q > 0.5) y += Math.abs(Math.sin((q - 0.5) * Math.PI * 7)) * 0.16 * (1 - q) * 2;
      if (p < 1) {
        scene.attach(ball);
        placeBall(r, y);
      } else {
        ballAngle = tween.b1;
        scene.attach(ball);
        placeBall(POCKET_R, 0.13);
        wheel.attach(ball);
        const done = tween.resolve;
        tween = null;
        done();
      }
    } else if (!reducedMotion()) {
      wheel.rotation.y -= 0.0022;
    }
    if (onScreen.on) renderer.render(scene, camera);
  };
  raf = requestAnimationFrame(loop);

  return {
    /** Spin and land the ball in the pocket at position `idx` of `order`. Resolves when it stops. */
    spinTo(idx, ms = 5200) {
      return new Promise((resolve) => {
        const dur = reducedMotion() ? 300 : ms;
        scene.attach(ball);
        const a0 = wheel.rotation.y;
        const a1 = a0 - (Math.PI * 2 * 3 + Math.random() * Math.PI);
        const P = idx * STEP - a1;
        const b0 = ballAngle;
        const b1 = b0 - (Math.PI * 2 * 7 + mod(b0 - P, Math.PI * 2));
        tween = { start: performance.now(), dur, a0, a1, b0, b1, resolve };
        sfx('wheel', dur);
      });
    },
    dispose() {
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
    },
  };
}
