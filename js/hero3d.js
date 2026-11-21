// The lobby hero: the Blender-modelled gold coin (raised ₿, rim beads) and two brilliant-cut gems, orbiting in real 3D.
// The models come from assets/3d/ (see tools/assets/). If they fail to load, the caller keeps the rendered sprite gems.
import { createStageRenderer, makeEnvironment, fitToContainer } from './three-kit.js';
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

export async function mountHero3D(container) {
  // Load the models first: if one fails, nothing has been drawn yet and the sprite gems stay in place.
  const [coinModel, diamondModel, rubyModel] = await Promise.all([
    load('assets/3d/coin-gold.glb'),
    load('assets/3d/gem-diamond.glb'),
    load('assets/3d/gem-ruby.glb'),
  ]);
  const { THREE, renderer } = await createStageRenderer(container);
  const scene = new THREE.Scene();
  scene.environment = makeEnvironment(THREE, renderer);
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 50);
  camera.position.set(0, 0.25, 7.8);
  scene.add(new THREE.AmbientLight(0xffffff, 0.6));
  renderer.toneMappingExposure = 1.6; // the lobby hero is on a dark background, so it is lit a little brighter
  const key = new THREE.DirectionalLight(0xffeccc, 3.2);
  key.position.set(3, 4, 6);
  scene.add(key);

  // the environment reflection is what makes gold and glass read as real, so the models get a little more of it
  for (const m of [coinModel, diamondModel, rubyModel]) m.traverse((o) => { if (o.material && 'envMapIntensity' in o.material) o.material.envMapIntensity = 3.2; });
  const coin = normalised(THREE, coinModel, 2.0);
  scene.add(coin);
  const diamond = normalised(THREE, diamondModel, 0.95);
  const ruby = normalised(THREE, rubyModel, 0.7);
  scene.add(diamond, ruby);

  const stopFit = fitToContainer(container, renderer, (w, h) => {
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  });
  const t0 = performance.now();
  let raf = 0;
  const loop = (now) => {
    raf = requestAnimationFrame(loop);
    if (document.visibilityState !== 'visible') return;
    const t = (now - t0) / 1000;
    const k = reducedMotion() ? 0 : 1;
    // the coin turns slowly and is tilted a little, so the ₿ face reads most of the time
    coin.rotation.y = t * 0.8 * k + 0.4;
    coin.rotation.x = 0.28 + Math.sin(t * 0.7) * 0.08 * k;
    coin.position.y = Math.sin(t * 1.3) * 0.1 * k;
    diamond.position.set(Math.cos(t * 0.8) * 1.4 + 0.2, Math.sin(t * 1.1) * 0.6 + 0.5, Math.sin(t * 0.8) * 0.9);
    // tilted toward the camera so the table and facets show, rather than the thin edge
    diamond.rotation.set(-0.45, t * 0.9 * k, 0.1);
    // a smaller orbit, centred a little left, so the ruby never reaches the card's edge
    ruby.position.set(Math.cos(t * 0.7 + 3) * 1.15 - 0.35, Math.sin(t * 0.9 + 2) * 0.5 - 0.6, Math.sin(t * 0.7 + 3) * 0.8);
    ruby.rotation.set(0, t * 0.7 * k + 1, 0.1);
    renderer.render(scene, camera);
  };
  raf = requestAnimationFrame(loop);

  return {
    dispose() {
      cancelAnimationFrame(raf);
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
