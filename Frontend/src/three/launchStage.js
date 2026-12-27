import * as T from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { buildProduct } from './launchObjects';

const angles = {
  'edition-keys': [1.01, 0.72, 1.32, 0.27, 1.04, 0.89],
  'edition-cup': [0.32, 0.65, 0.19, 0.34, 0.88, 0.31],
  'edition-lamp': [0.1, 0.31, -0.25, 0.64, -0.2, 0.16],
  'edition-vinyl': [0.03, -0.18, 0.12, 0.31, -0.1, 0.04],
  'edition-book': [0.07, 0.19, 0.1, -0.19, 0.14, 0.08],
  'edition-camera': [0.19, 0.38, 0.06, 0.35, 0.48, 0.14],
  'edition-can': [0.17, 0.3, 0.62, -0.18, 0.83, 0.14],
  smartspeaker: [0.25, 0.32, 0.15, 0.99, 0.61, 0.18],
  earbuds: [0.31, 0.52, 0.47, 0.07, 0.43, 0.24],
  can: [0.16, 0.48, 0.21, -0.24, 1.13, 0.15],
  lamp: [0.17, -0.16, -0.52, 0.24, 0.76, 0.18],
  sunglasses: [0.15, 0.38, 0.06, 0.17, 0.42, 0.12],
  controller: [0.26, 0.34, 0.12, 0.4, 0.23, 0.14],
};
function dispose(group) {
  const resources = new Set();
  group.traverse((o) => {
    if (o.geometry) resources.add(o.geometry);
    if (o.material) {
      resources.add(o.material);
      if (o.material.map) resources.add(o.material.map);
    }
    if (o.isInstancedMesh) o.dispose();
  });
  resources.forEach((o) => o.dispose());
}

export function launchStage(host, id) {
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('webgl2', { alpha: true, antialias: true });
  if (!context) return null;
  const renderer = new T.WebGLRenderer({ canvas, context, alpha: true, antialias: true });
  host.appendChild(canvas);
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.88;
  const studio = new T.Scene(),
    camera = new T.PerspectiveCamera(32, 1, 0.1, 160);
  camera.position.z = 10;
  const pmrem = new T.PMREMGenerator(renderer),
    room = new RoomEnvironment();
  const env = pmrem.fromScene(room, 0.045, 0.1, 100, { size: 128 });
  studio.environment = env.texture;
  room.dispose();
  pmrem.dispose();
  const key = new T.DirectionalLight(0xfff5eb, 2.05),
    rim = new T.DirectionalLight(0xbddcff, 2.6);
  rim.position.set(2, 4, -3);
  const pivot = new T.Group(),
    model = new T.Group(),
    world = new T.Group();
  pivot.add(model);
  studio.add(world, pivot, key, rim);
  let signature, update, span, width, height;
  const aspectY = Math.tan((16 * Math.PI) / 180);
  return {
    resize(w, h) {
      width = w;
      height = h;
      renderer.setPixelRatio(Math.min(1.5, window.devicePixelRatio));
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    },
    draw(p, v, turn, still) {
      const next = JSON.stringify([
        v.brand,
        v.primary,
        v.accent,
        v.shell,
        v.rings,
        v.roughness,
        v.background,
        v.liquid,
        v.sand,
        v.horizon,
        v.cap,
        v.duneHeight,
      ]);
      if (next !== signature) {
        signature = next;
        for (const g of [model, world]) {
          dispose(g);
          g.clear();
        }
        model.position.set(0, 0, 0);
        pivot.rotation.set(0, 0, 0);
        pivot.scale.setScalar(1);
        pivot.position.set(0, 0, 0);
        update = buildProduct(id, model, world, studio, v);
        update?.(0);
        const bounds = new T.Box3().setFromObject(model);
        span = bounds.getSize(new T.Vector3());
        model.position.copy(bounds.getCenter(new T.Vector3())).negate();
      }
      const index = Math.min(4, Math.floor(p)),
        f = p - index,
        t = f * f * (3 - 2 * f);
      const track = (...stops) => T.MathUtils.lerp(stops[index], stops[index + 1], t);
      const mobile = width / height <= 1.09;
      const side = v.composition === 'reverse' ? -1 : 1;
      const x = mobile
        ? track(0.48, 0.5, 0.535, 0.465, 0.535, 0.5)
        : 0.5 + side * track(0.224, 0, -0.226, 0.226, -0.226, 0.226);
      const y = mobile
        ? track(0.303, 0.462, 0.31, 0.31, 0.31, 0.31)
        : track(0.456, 0.554, 0.51, 0.48, 0.515, 0.48);
      const z = track(0, -1.32, 0.6, 0.16, 0.74, 0);
      const halfH = (10 - z) * aspectY;
      pivot.position.set((x * 2 - 1) * halfH * camera.aspect, (1 - y * 2) * halfH, z);
      const wide = ['sunglasses', 'headset', 'controller', 'edition-keys', 'edition-speaker'].includes(id);
      const fit = Math.min(
        (mobile ? 0.39 : 0.592) / span.y,
        ((mobile ? 0.745 : 0.425) * camera.aspect) / span.x,
      );
      pivot.scale.setScalar(20 * aspectY * fit * v.zoom * (id === 'earbuds' ? 0.81 : wide ? 0.9 : 0.94));
      const roll = id === 'edition-vinyl' ? p * Math.PI : track(-0.105, 0.04, 0.1, -0.1, 0.09, -0.04);
      const lookingBack = ['edition-speaker', 'headset', 'sunglasses'].includes(id);
      const yaw = track(
        v.composition === 'reverse' ? 0.23 : -0.34,
        0.13,
        0.41,
        lookingBack ? 2.88 : -0.54,
        0.23,
        -0.25,
      );
      const spin = still
        ? 0
        : Math.sin(Math.PI * t) * v.speed * (index === 1 ? 1.14 : index === 3 ? -0.72 : 0.32);
      pivot.rotation.set(
        track(...(angles[id] || [0.12, 0.45, 0.05, 0.3, -0.11, 0.08])),
        yaw + spin + (turn * Math.max(0, p - 4) * Math.PI) / 180,
        roll + (v.tilt * Math.PI) / 180,
        'YXZ',
      );
      key.position.set(track(-3, 4, -5, 3, -2, 4), 4, 6);
      update?.(p);
      renderer.render(studio, camera);
      return { x, y };
    },
    dispose() {
      dispose(studio);
      env.dispose();
      renderer.dispose();
      canvas.remove();
    },
  };
}
