// A real 3D roulette wheel (Three.js), modeled in Blender (tools/assets/roulette-model.py): a lacquered mahogany bowl with brass trim and brass
// diamonds, a rotor with numbered pockets between chrome frets, a burl veneer cone and a brass turret, and a ball that spirals in and bounces into
// the pocket. assets/roulette/wheel.json holds the lathe profiles (with Blender's baked shading per point) and the sizes of the repeated parts, so
// the meshes are built here and no model file is downloaded. The lobby tile is a render of the same model.
import { loadThree, createStageRenderer, fitToContainer, easeOutCubic, mod, trackOnScreen } from './three-kit.js';
import { reducedMotion } from './ui.js';
import { sfx } from './audio.js';

const STEP = (Math.PI * 2) / 37;
const SEG = 96; // around the wheel, as in the Blender model
const BALL_R = 0.11;
const asset = (name) => new URL(`../assets/roulette/${name}`, import.meta.url).href;

const loadImage = (name) =>
  new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`${name} did not load`));
    img.src = asset(name);
  });

/** The room the lacquer and metal reflect: a Cycles render stored two stops down, unfolded into half floats so its lamps shine. */
function studioEnvironment(THREE, renderer, img) {
  const { naturalWidth: w, naturalHeight: h } = img;
  const cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h;
  const g = cv.getContext('2d', { willReadFrequently: true });
  g.drawImage(img, 0, 0);
  const px = g.getImageData(0, 0, w, h).data;
  const half = Uint16Array.from({ length: 256 }, (_, v) => {
    const s = v / 255;
    return THREE.DataUtils.toHalfFloat(4 * (s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4));
  });
  const data = new Uint16Array(w * h * 4).fill(THREE.DataUtils.toHalfFloat(1));
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const from = (y * w + x) * 4;
      const to = ((h - 1 - y) * w + x) * 4; // a data texture's first row is its bottom
      for (let k = 0; k < 3; k++) data[to + k] = half[px[from + k]];
    }
  }
  const tex = new THREE.DataTexture(data, w, h, THREE.RGBAFormat, THREE.HalfFloatType);
  tex.mapping = THREE.EquirectangularReflectionMapping;
  tex.magFilter = tex.minFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  const pmrem = new THREE.PMREMGenerator(renderer);
  const env = pmrem.fromEquirectangular(tex).texture;
  pmrem.dispose();
  tex.dispose();
  return env;
}

/** One turned part: the profile swept around the wheel, its picture laid on as the Blender model lays it, its shading in the vertex colors. */
function turnedGeometry(THREE, part, atlas) {
  const pts = part.p.map(([r, y]) => new THREE.Vector2(r, y));
  const n = pts.length;
  const along = [0];
  for (let j = 1; j < n; j++) along.push(along[j - 1] + pts[j].distanceTo(pts[j - 1]));
  const geo = new THREE.LatheGeometry(pts, SEG);
  const { position, uv } = geo.attributes;
  const shade = new Float32Array(position.count * 3);
  for (let k = 0; k < position.count; k++) {
    const j = k % n;
    const x = position.getX(k);
    const z = position.getZ(k);
    if (part.m === 'rotor') uv.setXY(k, x / (2 * atlas) + 0.5, -z / (2 * atlas) + 0.5);
    else {
      // the bowl's grain: eight bays around, every second one mirrored, so there is no seam
      const t = ((mod(Math.atan2(x, -z), Math.PI * 2) / (Math.PI * 2)) * 8) % 2;
      uv.setXY(k, t <= 1 ? t : 2 - t, 0.08 + (0.84 * along[j]) / along[n - 1]);
    }
    shade.fill(part.a[j], k * 3, k * 3 + 3);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(shade, 3));
  return geo;
}

/**
 * A deflector: a sphere pressed into a diamond seen from above (|x|/a + |z|/c = 1), domed to height b, so the two long faces meet in a rounded ridge
 * that holds a highlight from any side. (An eight-faced solid mirrored one dark part of the room on each face and read as a gray sliver.)
 */
function diamondGeometry(THREE, a, b, c) {
  const geo = new THREE.SphereGeometry(1, 48, 20);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    const z = p.getZ(i);
    const flat = Math.hypot(x, z);
    const k = flat > 1e-6 ? flat / (Math.abs(x) + Math.abs(z)) : 0;
    p.setXYZ(i, x * k * a, p.getY(i) * b, z * k * c);
  }
  geo.computeVertexNormals();
  return geo;
}

/** A round soft shadow, dark in the middle and gone at the edge (stretched by the plane it is laid on). */
function softSpot(THREE) {
  const cv = document.createElement('canvas');
  cv.width = cv.height = 64;
  const g = cv.getContext('2d');
  const fade = g.createRadialGradient(32, 32, 8, 32, 32, 32);
  fade.addColorStop(0, 'rgba(0, 0, 0, 0.62)');
  fade.addColorStop(1, 'rgba(0, 0, 0, 0)');
  g.fillStyle = fade;
  g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(cv);
}

/** order: the pocket sequence around the wheel; reds: Set of red numbers. */
export async function createWheel3D(container, { order, reds }) {
  // everything is fetched before the canvas is added, so a failed download leaves the flat wheel in place
  const THREE = await loadThree();
  const textures = new THREE.TextureLoader();
  const [shape, woodTex, rotorTex, studio] = await Promise.all([
    fetch(asset('wheel.json')).then((r) => {
      if (!r.ok) throw new Error(`wheel.json ${r.status}`);
      return r.json();
    }),
    textures.loadAsync(asset('bowl.webp')),
    textures.loadAsync(asset('wheel-rotor.webp')),
    loadImage('wheel-studio.webp'),
  ]);
  // the numbers and colors are painted in the rotor's picture: it must be the wheel the game plays
  if (shape.order.join() !== order.join() || shape.reds.length !== reds.size || !shape.reds.every((n) => reds.has(n))) {
    throw new Error('wheel.json does not match the game wheel: rerun tools/assets/roulette-model.py');
  }
  const SURFACE = shape.surface;
  const surfaceY = (r) => {
    if (r <= SURFACE[0][0]) return SURFACE[0][1];
    for (let i = 1; i < SURFACE.length; i++) {
      if (r <= SURFACE[i][0]) {
        const [r0, y0] = SURFACE[i - 1];
        const [r1, y1] = SURFACE[i];
        return y0 + ((r - r0) / (r1 - r0)) * (y1 - y0);
      }
    }
    return SURFACE[SURFACE.length - 1][1];
  };
  const POCKET_R = (shape.frets.r0 + shape.frets.r1) / 2; // radius of the pocket centers
  const rest = surfaceY(POCKET_R) + BALL_R;

  const { renderer } = await createStageRenderer(container);
  renderer.toneMappingExposure = 1.05;
  const onScreen = trackOnScreen(container); // skip drawing while the wheel is scrolled out of view (the spin tween still runs, because the game awaits it)
  const scene = new THREE.Scene();
  scene.environment = studioEnvironment(THREE, renderer, studio);
  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 80);
  const key = new THREE.DirectionalLight(0xffedd0, 1.7);
  key.position.set(-6, 8, 3);
  scene.add(key);
  const fill = new THREE.DirectionalLight(0xd4e4ff, 0.5);
  fill.position.set(7, 4, 5);
  scene.add(fill);

  for (const t of [woodTex, rotorTex]) {
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = renderer.capabilities.getMaxAnisotropy();
  }
  const lacquer = (map, tint, roughness, clearcoat) => {
    const m = new THREE.MeshPhysicalMaterial({ map, roughness, clearcoat, clearcoatRoughness: 0.08, metalness: 0, vertexColors: true });
    m.color.setRGB(...tint);
    return m;
  };
  const metal = (rgb, roughness, vertexColors) => {
    const m = new THREE.MeshStandardMaterial({ metalness: 1, roughness, vertexColors });
    m.color.setRGB(...rgb);
    return m;
  };
  const BRASS = [0.86, 0.6, 0.24];
  const CHROME = [0.82, 0.83, 0.86];
  const turned = {
    wood: lacquer(woodTex, [0.62, 0.34, 0.25], 0.36, 0.7),
    wall: lacquer(woodTex, [0.36, 0.19, 0.14], 0.45, 0.25),
    track: lacquer(woodTex, [0.34, 0.18, 0.13], 0.28, 0.6),
    rotor: lacquer(rotorTex, [1, 1, 1], 0.34, 0.3),
    brass: metal(BRASS, 0.17, true),
  };
  const brass = metal(BRASS, 0.17, false);
  const chrome = metal(CHROME, 0.09, false);

  // the bowl stands still; the rotor, with its frets and turret, turns
  const wheel = new THREE.Group();
  scene.add(wheel);
  for (const part of shape.parts) {
    const mesh = new THREE.Mesh(turnedGeometry(THREE, part, shape.atlas), turned[part.m]);
    (part.g === 'rotor' ? wheel : scene).add(mesh);
  }

  const dummy = new THREE.Object3D();
  const repeat = (geometry, material, count, place, parent) => {
    const mesh = new THREE.InstancedMesh(geometry, material, count);
    for (let i = 0; i < count; i++) {
      place(dummy, i);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    parent.add(mesh);
  };
  const F = shape.frets;
  repeat(new THREE.BoxGeometry(F.t, F.y1 - F.y0, F.r1 - F.r0), chrome, 37, (o, i) => {
    const a = (i - 0.5) * STEP;
    o.position.set(Math.sin(a) * POCKET_R, (F.y0 + F.y1) / 2, -Math.cos(a) * POCKET_R);
    o.rotation.set(0, -a, 0);
  }, wheel);
  // eight brass diamonds stand on the sloped track, turned along it and up it by turns: the ball clips them on its way in
  const D = shape.deflectors;
  const turnOn = (o, k, lift) => {
    const a = (k / 8) * Math.PI * 2 + Math.PI / 8;
    o.position.set(Math.sin(a) * D.r, D.y + lift, -Math.cos(a) * D.r);
    if (k % 2) o.rotation.set(0, Math.PI / 2 - a, D.tilt, 'YXZ');
    else o.rotation.set(D.tilt, -a, 0, 'YXZ');
  };
  const gold = metal(BRASS, 0.24, false);
  gold.envMapIntensity = 1.7;
  gold.emissive.setRGB(0.07, 0.042, 0.012); // no side of a diamond goes black against the dark wood
  repeat(diamondGeometry(THREE, D.long / 2, D.h * 1.15, D.short * 0.62), gold, 8, (o, k) => turnOn(o, k, -0.012), scene);
  // the shadow each one throws on the lacquer, so it sits on the wood and does not float over it
  const seat = new THREE.MeshBasicMaterial({ map: softSpot(THREE), transparent: true, depthWrite: false });
  repeat(new THREE.PlaneGeometry(D.long * 1.5, D.short * 2.3).rotateX(-Math.PI / 2), seat, 8, (o, k) => turnOn(o, k, -D.h * 0.55), scene);
  const A = shape.arms;
  const barGeo = new THREE.CylinderGeometry(A.thick, A.thick, A.r1 - A.r0, 16).rotateX(Math.PI / 2);
  const knobGeo = new THREE.SphereGeometry(A.knob, 24, 16);
  for (let k = 0; k < 4; k++) {
    const arm = new THREE.Group();
    arm.rotation.y = -(k * (Math.PI / 2) + Math.PI / 4);
    const bar = new THREE.Mesh(barGeo, brass);
    bar.position.set(0, A.y, -(A.r0 + A.r1) / 2);
    const knob = new THREE.Mesh(knobGeo, brass);
    knob.position.set(0, A.y, -(A.r1 + 0.05));
    arm.add(bar, knob);
    wheel.add(arm);
  }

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

  // the ball
  const ball = new THREE.Mesh(new THREE.SphereGeometry(BALL_R, 28, 18), new THREE.MeshPhysicalMaterial({ color: 0xfaf6ec, metalness: 0, roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 1.6 }));
  scene.add(ball);
  // the ball's soft contact shadow, and a short light streak behind it while it is fast (the streak is off with reduced motion)
  const ballShadow = new THREE.Mesh(new THREE.CircleGeometry(0.15, 20).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.4, depthWrite: false }));
  scene.add(ballShadow);
  const TRAIL = 6;
  const trail = [];
  for (let i = 0; i < TRAIL; i++) {
    const g = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), new THREE.MeshBasicMaterial({ color: 0xfff4dc, transparent: true, opacity: 0.34 * (1 - i / TRAIL), depthWrite: false }));
    g.scale.setScalar(1 - i * 0.1);
    g.visible = false;
    scene.add(g);
    trail.push(g);
  }
  const wp = new THREE.Vector3();
  const hideTrail = () => trail.forEach((g) => (g.visible = false));
  // the streak lies on the ball's orbit, behind it: its length is the angle the ball covers in about 55 ms, so it looks the same at any frame rate
  const setTrail = (r, y, rate) => {
    const step = Math.min(0.2, (rate * 55) / TRAIL);
    for (let i = 0; i < TRAIL; i++) {
      const g = trail[i];
      g.visible = step > 0.015;
      const a = ballAngle + (i + 1) * step;
      g.position.set(Math.sin(a) * r, y, -Math.cos(a) * r);
    }
  };
  let ballAngle = -0.9;
  const placeBall = (r, y) => ball.position.set(Math.sin(ballAngle) * r, y, -Math.cos(ballAngle) * r);
  placeBall(POCKET_R, rest);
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
      // the ball's drop is its own short effect, as the wheel comes to rest
      if (!tween.dropped && now - tween.start >= tween.dur - 350) {
        tween.dropped = true;
        sfx('wheeldrop');
      }
      wheel.rotation.y = tween.a0 + (tween.a1 - tween.a0) * easeOutCubic(p);
      ballAngle = tween.b0 + (tween.b1 - tween.b0) * (1 - Math.pow(1 - p, 2.2));
      const q = Math.max(0, Math.min(1, (p - 0.55) / 0.45));
      const s = q * q * (3 - 2 * q);
      const r = 3.75 + (POCKET_R - 3.75) * s;
      let y = surfaceY(r) + BALL_R;
      if (q > 0.5) y += Math.abs(Math.sin((q - 0.5) * Math.PI * 7)) * 0.16 * (1 - q) * 2;
      if (p < 1) {
        scene.attach(ball);
        placeBall(r, y);
        if (reducedMotion()) hideTrail();
        else setTrail(r, y, (Math.abs(tween.b1 - tween.b0) * 2.2 * Math.pow(1 - p, 1.2)) / tween.dur);
      } else {
        hideTrail();
        ballAngle = tween.b1;
        scene.attach(ball);
        placeBall(POCKET_R, rest);
        wheel.attach(ball);
        const done = tween.resolve;
        tween = null;
        done();
      }
    } else if (!reducedMotion()) {
      wheel.rotation.y -= 0.0022;
    }
    if (onScreen.on) {
      scene.updateMatrixWorld();
      ball.getWorldPosition(wp);
      const floor = surfaceY(Math.hypot(wp.x, wp.z));
      const lift = Math.max(0, wp.y - floor - BALL_R);
      ballShadow.position.set(wp.x, floor + 0.012, wp.z);
      ballShadow.scale.setScalar(1 + lift * 0.8);
      ballShadow.material.opacity = 0.42 / (1 + lift * 5);
      renderer.render(scene, camera);
    }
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
        if (!reducedMotion()) sfx('wheel');
      });
    },
    dispose() {
      cancelAnimationFrame(raf);
      onScreen.stop();
      stopFit();
      container.removeEventListener('pointermove', onMove);
      container.removeEventListener('pointerleave', onLeave);
      scene.traverse((o) => {
        if (o.isInstancedMesh) o.dispose();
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
