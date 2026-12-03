// The lobby hero: the Blender-modelled gold coin (raised ₿, rim beads) and two brilliant-cut gems, orbiting in real 3D.
// The models come from assets/3d/ (see tools/assets/). If they fail to load, the caller keeps the rendered sprite gems.
import { createStageRenderer, fitToContainer, trackOnScreen } from './three-kit.js';
import { reducedMotion } from './ui.js';
import { GLTFLoader } from '../assets/vendor/three/GLTFLoader.js';

const loader = new GLTFLoader();
const load = (url) => loader.loadAsync(url).then((gltf) => gltf.scene);

// Wraps a model so its centre sits at the origin and its largest side is `size` units.
function normalised(THREE, model, size) {
  const box = new THREE.Box3().setFromObject(model);
  const centre = box.getCenter(new THREE.Vector3());
  const big = Math.max(...box.getSize(new THREE.Vector3()).toArray());
  model.position.sub(centre);
  const wrap = new THREE.Group();
  wrap.add(model);
  wrap.scale.setScalar(size / big);
  return wrap;
}

// The hero's own studio. The shared lobby environment is violet, and gold takes its colour from what it reflects, so the
// coin read purple. This one is warm and neutral: a bright key soft-box, warm fills and a dim warm floor, so the gold
// reflects gold light.
function heroEnvironment(THREE, renderer) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x2a2620);
  const panel = (w, h, color, k, pos) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k), side: THREE.DoubleSide }));
    m.position.set(...pos);
    m.lookAt(0, 0, 0);
    scene.add(m);
  };
  panel(12, 4, 0xfff4dc, 9, [0, 8, 5]);      // key soft-box, high and in front
  panel(5, 8, 0xffe7b8, 4, [-9, 1, 4]);      // warm fill, left
  panel(5, 8, 0xfff0d0, 3, [9, 1, 2]);       // warm fill, right
  panel(14, 3, 0xffd890, 1.6, [0, -7, 5]);   // warm floor bounce
  panel(10, 4, 0xfff4dc, 6, [0, 7, -6]);    // a soft-box behind and above the gems: the table reflects it, so the top catches a highlight (art lane, round 251, KS trial)
  const pmrem = new THREE.PMREMGenerator(renderer);
  const texture = pmrem.fromScene(scene, 0.04).texture;
  pmrem.dispose();
  return texture;
}

export async function mountHero3D(container) {
  // Load the models first: if one fails, nothing has been drawn yet and the sprite gems stay in place.
  const [coinModel, diamondModel, rubyModel] = await Promise.all([
    load('assets/3d/coin-gold.glb'),
    load('assets/3d/gem-diamond.glb'),
    load('assets/3d/gem-ruby.glb'),
  ]);
  const { THREE, renderer } = await createStageRenderer(container);
  const scene = new THREE.Scene();
  scene.environment = heroEnvironment(THREE, renderer);
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 50);
  // the camera is 6.5 units out (it was 7.8): the coin, the diamond and the ruby are about 20 percent bigger in the same canvas, so the hero's
  // picture reads at a phone width (art lane, round one hundred and nine: the 390 px hero showed the three as a small cluster, about 13 percent of the card)
  camera.position.set(0, 0.25, 6.5);
  scene.add(new THREE.AmbientLight(0xffffff, 0.6));
  renderer.toneMappingExposure = 1.6; // the lobby hero is on a dark background, so it is lit a little brighter
  const key = new THREE.DirectionalLight(0xffeccc, 3.2);
  key.position.set(3, 4, 6);
  scene.add(key);

  // the environment reflection is what makes gold and glass read as real. The models have no envMap of their own, so the renderer reads the scene's
  // intensity (scene.environmentIntensity, 1 by default), not material.envMapIntensity (the old 3.2 loop did nothing). A higher value lifts the coin's luma by about
  // 10 levels, but it cuts the coin's chroma by a third at 1280 (32.8 to 21.2 at 2.4), so the gold reads paler: it stays at 1 (art lane, round 255, ZS5 and ZW5)
  const coin = normalised(THREE, coinModel, 2.0);
  scene.add(coin);
  const diamond = normalised(THREE, diamondModel, 0.95);
  const ruby = normalised(THREE, rubyModel, 0.95);
  // at 320 px the ruby was about 9 CSS px and sank into the maroon card; a red glow of its own keeps it readable as a spark (art lane, 2026-11-25).
  // At 0.95 it is about 13 CSS px (art lane, round 255, YE5). The glow is 0.9 at every width: 10 percent more colour contrast from the card than 0.6 at 390, 768, 1024 and 1280
  // (art lane, round 255, ZU5 and ZAB5)
  ruby.traverse((o) => { if (o.material && 'emissive' in o.material) { o.material.emissive = new THREE.Color(0xb0102a); o.material.emissiveIntensity = 0.9; } });
  // the diamond is pale and translucent, so at 320 px its glint is lost on the maroon card; a cool glow of its own keeps it a bright glint (art lane, 2026-11-25)
  diamond.traverse((o) => { if (o.material && 'emissive' in o.material) { o.material.emissive = new THREE.Color(0xbfd8ff); o.material.emissiveIntensity = 0.6; } });
  scene.add(diamond, ruby);

  // the ruby's x swing, set by the hero's width in the resize callback below (art lane, round 255, ZAV5)
  let rubyAmp = 1;
  // the diamond's drop at a phone width, set in the resize callback below (art lane, ZBG5): at 2 s and 18 s its top went above the card's top edge
  let diamondDrop = 0;
  const stopFit = fitToContainer(container, renderer, (w, h) => {
    camera.aspect = w / h;
    // a wide canvas (a phone's, 142 by 81 px) is limited by its height, so the camera comes closer there: the three models fill about 60 percent of it,
    // not about a third (art lane, round one hundred and thirty-one, item DA). A tall desktop canvas keeps 6.5 units, as before.
    // a wide canvas also sits the camera lower, so the models sit higher in it: the ruby's swing no longer touches the bottom edge
    camera.position.set(0, camera.aspect > 1.2 ? 0.15 : 0.25, camera.aspect > 1.2 ? 5.6 : 6.5);
    camera.updateProjectionMatrix();
    // the diamond's glow is strong on a phone and a tablet, where its glint is lost, and gentle on a desktop, where a strong glow flattens it to a white shape (art lane, 2026-11-25)
    // w is the hero's own width, not the window's: 177 px on a phone, 195 on a tablet, 254 at 1024 and 269 from 1280 up (art lane, round 255, ZR5). The old test,
    // w < 600, held at every width, so the desktop kept the phone's 0.6. The threshold of 230 separates the two. The desktop value 0.05 raises the diamond's mean sd
    // by about 20 percent: 27.80 against 23.12 at 1280 (twice), 27.99 against 23.37 at 1024
    const glow = w < 230 ? 0.6 : 0.05;
    diamond.traverse((o) => { if (o.material && 'emissiveIntensity' in o.material) o.material.emissiveIntensity = glow; });
    // the ruby's x swing is 0.9 on a desktop: at 1024 by 768 (a hero of 254 px) the full swing touched the picture's left and right edges at 0, 14 and 18 s, 7 to 9 px,
    // so the ruby was cut off there; at 0.9 the edges are clear at 1024 and 1280 (coin coverage 7 percent on average, from 6). A phone and a tablet keep 1.0, where the sweep is clear
    rubyAmp = w < 230 ? 1 : 0.9;
    // at a phone or tablet width (a hero under 230 px) the diamond's top is kept inside the card: the card clips the canvas's top 4 CSS px at a phone, and the diamond rose
    // above the top edge at 2 s and 18 s at 320, 390 and 768 px (ZBG5, ZBL5: the lift is applied only near the top of the swing, see the loop)
    diamondDrop = w < 230 ? 0.45 : 0;
  });
  const t0 = performance.now();
  let raf = 0;
  // Skip drawing while the hero is scrolled out of view (see trackOnScreen). The clock below is performance.now(), so the orbit carries on from where it would be, with no jump.
  const onScreen = trackOnScreen(container);
  const loop = (now) => {
    raf = requestAnimationFrame(loop);
    if (document.visibilityState !== 'visible' || !onScreen.on) return;
    const t = (now - t0) / 1000;
    const k = reducedMotion() ? 0 : 1;
    // the coin turns slowly and is tilted so the ₿ face reads most of the time. Its face is its local y axis (the coin lies flat in the GLB), so the
    // spin does not move the face and the tilt sets what the camera sees: at 0.28 rad the face was about 72 degrees from the camera, a grazing sliver
    // for the whole 20 seconds; at 1.0 rad it is within 35 degrees for about 80 percent of the time (tools/playtest/coin-face.cjs, art lane, round 255, YB5)
    coin.rotation.y = t * 0.8 * k + 0.4;
    coin.rotation.x = 1.0 + Math.sin(t * 0.7) * 0.08 * k;
    coin.position.y = Math.sin(t * 1.3) * 0.1 * k;
    // at 1024 px the card's right edge is about 1.37 units from the centre, and the diamond (about 0.95 wide) reached it when its centre passed 0.9 (14 of 150
    // frames, 2026-11-24), so the swing is 0.8 and the centre sits at -0.1: its tips keep about 0.2 units clear of the card's edge on each side at 1024 px
    // the diamond's height is lifted down only near the top of its swing (a smooth lift from 0.7 up to 1.1, art lane, ZBL5): a uniform drop put it behind the coin
    // for a moment at 6 s and 14 s, so the drop is kept to the times the top of the diamond would pass the card's top edge
    const dy = Math.sin(t * 1.1) * 0.6 + 0.5;
    const lu = Math.min(1, Math.max(0, (dy - 0.7) / 0.4));
    diamond.position.set(Math.cos(t * 0.8) * 0.7 - 0.05, dy - diamondDrop * lu * lu * (3 - 2 * lu), Math.sin(t * 0.8) * 0.9);
    // tilted toward the camera so the table and facets show, rather than the thin edge
    diamond.rotation.set(-0.45, t * 0.9 * k, 0.1);
    // the ruby's orbit (art lane, round 255, YE5): at 0.95 it is centred on the coin and a little toward the camera, so it is in front of the coin's
    // plane for more of the turn. The sweep (tools/playtest/hero-diamond.cjs, SWEEP=1) keeps its edges clear at 320 and 1280 px over 20 seconds.
    // The depth offset is 0.6 (art lane, round 255, ZG5; it was 0.3): in front of the coin for 79 percent of its footprint at both widths, against 66 and 67
    ruby.position.set(Math.cos(t * 0.7 + 3) * rubyAmp, Math.sin(t * 0.9 + 2) * 0.4 - 0.4, Math.sin(t * 0.7 + 3) * 0.8 + 0.6);
    ruby.rotation.set(0, t * 0.7 * k + 1, 0.1);
    renderer.render(scene, camera);
  };
  raf = requestAnimationFrame(loop);

  return {
    dispose() {
      cancelAnimationFrame(raf);
      onScreen.stop();
      stopFit();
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
