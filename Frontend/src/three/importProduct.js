import * as T from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

// Embedded assets only. Opening a user file must never fetch external dependencies.
export async function readModel(data) {
  const manager = new T.LoadingManager();
  manager.setURLModifier((url) => {
    if (!/^(data:|blob:)/.test(url)) throw new Error('Embed all textures and buffers in a single file.');
    return url;
  });
  const bytes = Uint8Array.from(atob(data.split(',')[1]), (c) => c.charCodeAt(0));
  const { scene } = await new GLTFLoader(manager).parseAsync(bytes.buffer, '');
  const bounds = new T.Box3().setFromObject(scene);
  const size = bounds.getSize(new T.Vector3()).length();
  if (!Number.isFinite(size) || !size) throw new Error('Model has no visible geometry.');
  return scene;
}
export function surfaces(scene) {
  const result = [];
  scene.traverse((o) => {
    if (!o.isMesh || !o.geometry.attributes.uv) return;
    for (const m of [o.material].flat()) if (m.color && !result.includes(m)) result.push(m);
  });
  return result;
}
export function paint(scene, image, index, imported) {
  const materials = surfaces(scene);
  const m = materials[index] || materials[0];
  if (!m) return;
  const map = new T.Texture(image);
  map.flipY = !imported;
  map.colorSpace = T.SRGBColorSpace;
  map.needsUpdate = true;
  if (m.map) {
    map.repeat.copy(m.map.repeat);
    map.offset.copy(m.map.offset);
    map.wrapS = m.map.wrapS;
    map.wrapT = m.map.wrapT;
    m.map.dispose();
  }
  m.color.set(0xffffff);
  m.map = map;
  m.needsUpdate = true;
}
