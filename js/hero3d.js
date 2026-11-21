// The lobby hero: a spinning gold coin (the Blender model in assets/3d/coin-gold.glb) with two orbiting gems, in real 3D.
// If the model cannot load, the coin falls back to a plain gold disc with the flat coin artwork on its faces.
import { createStageRenderer, makeEnvironment, fitToContainer } from './three-kit.js';
import { reducedMotion } from './ui.js';

function coinFaceTexture(THREE, renderer) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const c = document.createElement('canvas');
      c.width = c.height = 512;
      // crop the artwork to the coin circle (centered at 100,98 in the 200x200 art), skipping the drop shadow
      c.getContext('2d').drawImage(img, 20, 18, 160, 160, 0, 0, 512, 512);
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = renderer.capabilities.getMaxAnisotropy();
      resolve(t);
    };
    img.onerror = () => resolve(null);
    img.src = 'assets/symbols/coin.svg';
  });
}

// The Blender coin: its disc axis is glTF +Y, so it is turned to face the camera along Z, the way the spin expects.
async function loadCoinModel() {
  try {
    const { GLTFLoader } = await import('../assets/vendor/three/addons/GLTFLoader.js');
    return await new Promise((resolve, reject) => {
      new GLTFLoader().load('assets/3d/coin-gold.glb', (g) => resolve(g.scene), undefined, reject);
    });
  } catch {
    return null;
  }
}

export async function mountHero3D(container) {
  const { THREE, renderer } = await createStageRenderer(container);
  const scene = new THREE.Scene();
  scene.environment = makeEnvironment(THREE, renderer);
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 50);
  camera.position.set(0, 0.25, 7);
  scene.add(new THREE.AmbientLight(0xffffff, 0.9));
  const key = new THREE.DirectionalLight(0xffeccc, 2.6);
  key.position.set(3, 4, 6);
  scene.add(key);

  const coin = new THREE.Group();
  const model = await loadCoinModel();
  if (model) {
    // the lobby's environment is dark and violet: lift the gold's reflections so the coin reads as gold
    model.traverse((o) => {
      if (o.isMesh) for (const m of [o.material].flat()) m.envMapIntensity = 1.8;
    });
    const holder = new THREE.Group();
    holder.add(model);
    holder.rotation.x = Math.PI / 2;
    // the glTF coin has a radius of about 1 unit, the same as the fallback disc
    coin.add(holder);
  } else {
    const gold = new THREE.MeshStandardMaterial({ color: 0xf2b830, metalness: 1, roughness: 0.22, envMapIntensity: 1.6 });
    const face = await coinFaceTexture(THREE, renderer);
    coin.add(new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.2, 72).rotateX(Math.PI / 2), gold));
    const faceMat = new THREE.MeshStandardMaterial({ map: face, roughness: 0.3, metalness: 0.5, envMapIntensity: 1.2 });
    const front = new THREE.Mesh(new THREE.CircleGeometry(0.995, 72), faceMat);
    front.position.z = 0.101;
    const back = new THREE.Mesh(new THREE.CircleGeometry(0.995, 72), faceMat);
    back.position.z = -0.101;
    back.rotation.y = Math.PI;
    coin.add(front, back);
  }
  coin.scale.setScalar(1.35);
  scene.add(coin);

  const gem = (geo, color) => {
    const m = new THREE.Mesh(geo, new THREE.MeshPhysicalMaterial({ color, metalness: 0.15, roughness: 0.04, clearcoat: 1, flatShading: true, envMapIntensity: 2.2 }));
    scene.add(m);
    return m;
  };
  const blue = gem(new THREE.OctahedronGeometry(0.5).scale(1, 1.3, 1), 0x4cc9ff);
  const red = gem(new THREE.IcosahedronGeometry(0.42, 0), 0xff3a55);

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
    coin.rotation.y = t * 0.9 * k + 0.5;
    coin.rotation.x = Math.sin(t * 0.7) * 0.12 * k;
    coin.position.y = Math.sin(t * 1.3) * 0.12 * k;
    blue.position.set(Math.cos(t * 0.8) * 2.1, Math.sin(t * 1.1) * 0.7 + 0.4, Math.sin(t * 0.8) * 1.2);
    blue.rotation.set(t * 0.9 * k, t * 1.2 * k, 0);
    red.position.set(Math.cos(t * 0.7 + 3) * 2.2, Math.sin(t * 0.9 + 2) * 0.7 - 0.5, Math.sin(t * 0.7 + 3) * 1.2);
    red.rotation.set(t * 1.1 * k, t * 0.8 * k, t * 0.6 * k);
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
