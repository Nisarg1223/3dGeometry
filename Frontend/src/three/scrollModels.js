import * as T from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

const pi = Math.PI,
  tau = pi * 2;
const metal = (color, metalness = 0.75, roughness = 0.29) =>
  new T.MeshStandardMaterial({ color, metalness, roughness });
function attach(parent, obj, x = 0, y = 0, z = 0) {
  obj.position.set(x, y, z);
  parent.add(obj);
  return obj;
}
const group = (parent, ...xyz) => attach(parent, new T.Group(), ...xyz);
const mesh = (parent, geometry, material, ...xyz) => attach(parent, new T.Mesh(geometry, material), ...xyz);
const box = (parent, m, w, h, d, r, ...xyz) =>
  mesh(parent, r ? new RoundedBoxGeometry(w, h, d, 2, r) : new T.BoxGeometry(w, h, d), m, ...xyz);
const ball = (parent, m, r, ...xyz) => mesh(parent, new T.SphereGeometry(r, 40, 24), m, ...xyz);
const tube = (parent, m, r, h, ...xyz) => mesh(parent, new T.CylinderGeometry(r, r, h, 64), m, ...xyz);
const hoop = (parent, m, r, w, ...xyz) => mesh(parent, new T.TorusGeometry(r, w, 12, 96), m, ...xyz);
function lathe(parent, m, profile) {
  return mesh(
    parent,
    new T.LatheGeometry(
      profile.map(([r, y]) => new T.Vector2(r, y)),
      96,
    ),
    m,
  );
}
function radial(parent, count, build) {
  return Array.from({ length: count }, (_, i) => {
    const pivot = group(parent);
    pivot.rotation.z = (i * tau) / count;
    return build(pivot, i);
  });
}
// A parameterized surface gives each blade and shade a curved profile.
function surface(parent, mat, point) {
  const vertices = [],
    indices = [],
    n = 16;
  for (let j = 0; j <= n; j++)
    for (let i = 0; i <= n; i++) {
      vertices.push(...point(i / n, j / n));
      const k = j * (n + 1) + i;
      if (i < n && j < n) indices.push(k, k + 1, k + n + 1, k + 1, k + n + 2, k + n + 1);
    }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  mat.side = T.DoubleSide;
  return mesh(parent, geo, mat);
}

function vela({ root, accent, finish, silver, dark }) {
  box(root, accent, 1.06, 1.16, 1, 0.07);
  for (const x of [-0.49, 0.49])
    for (const z of [-0.46, 0.46]) box(root, silver, 0.092, 1.26, 0.092, 0.015, x, 0, z);
  for (const y of [-0.53, 0, 0.53]) box(root, dark, 1.12, 0.065, 1.04, 0.015, 0, y, 0);
  for (const x of [-0.23, 0.23])
    for (const y of [-0.27, 0.27]) box(root, accent, 0.42, 0.41, 0.06, 0.05, x, y, 0.51);
  tube(root, dark, 0.31, 0.17, 0, -0.67, 0);
  tube(root, silver, 0.23, 0.12, 0, -0.79, 0);
  const dish = group(root, 0, 0.66, 0);
  tube(dish, silver, 0.09, 0.34);
  const bowl = lathe(dish, metal(0xf3f5ff, 0.4), [
    [0, 0.12],
    [0.2, 0.13],
    [0.4, 0.2],
    [0.58, 0.32],
    [0.58, 0.35],
    [0.4, 0.23],
    [0.2, 0.16],
    [0, 0.15],
  ]);
  bowl.material.side = T.DoubleSide;
  for (let i = 0; i < 3; i++) {
    const arm = group(dish);
    arm.rotation.y = (i * tau) / 3;
    tube(arm, dark, 0.014, 0.56, 0.21, 0.46, 0).rotation.z = 0.82;
  }
  ball(dish, accent, 0.079, 0, 0.67, 0);
  const hinges = [];
  const receiver = ball(dish, silver, 0.035, 0, 0.745, 0);
  const antenna = group(root, 0.35, 0.55, -0.3);
  tube(antenna, silver, 0.015, 0.64, 0, 0.31, 0);
  ball(antenna, dark, 0.04, 0, 0.65, 0);
  for (const x of [-0.26, 0.26]) {
    const port = tube(root, dark, 0.124, 0.08, x, -0.25, 0.57);
    port.rotation.x = pi / 2;
    hoop(root, silver, 0.117, 0.012, x, -0.25, 0.615);
  }
  for (const side of [-1, 1]) {
    const arm = group(root);
    arm.rotation.y = side < 0 ? pi : 0;
    box(arm, silver, 0.44, 0.07, 0.08, 0, 0.68, 0, 0);
    const hinge = group(arm, 1.94, 0, 0);
    hinges.push(hinge);
    for (const [parent, x] of [
      [arm, 1.37],
      [hinge, 0.57],
    ]) {
      box(parent, silver, 1.12, 1.19, 0.05, 0.015, x, 0, 0);
      for (let i = 0; i < 4; i++)
        for (let j = 0; j < 6; j++) {
          box(parent, finish, 0.258, 0.181, 0.065, 0, x + (i - 1.5) * 0.267, (j - 2.5) * 0.19, 0);
        }
    }
  }
  const cell = group(hinges[0], 0.55, 0, 0);
  return (p, k, v) => {
    const fold = k(2.44, 0, 0.14, 0) + (1 - v.separation) * k(0, 1.8, 1.4, 1);
    hinges.forEach((h, i) => (h.rotation.y = fold + (i ? 1 : -1) * 0.28 * Math.sin(Math.min(1, p) * pi)));
    const orbit = k(0, 0, 0, v.action);
    root.position.y = k(0, -0.05, -0.22, 0.11) + 0.12 * Math.sin(orbit * tau);
    dish.rotation.x = k(0.32, 0.2, v.opening, 0.25);
    root.rotation.set(
      k(0.36, 0.12, 0.58, 0.32),
      k(-0.49, 0.1, -0.64, 0.32) + orbit * tau,
      k(-0.43, 0.08, 0.48, -0.26) + orbit * 0.45,
    );
    root.scale.setScalar(k(0.403, 0.29, 0.367, 0.22));
    return [cell, receiver, hinges[1]];
  };
}

function pulsepad({ root, accent, finish, silver, dark }) {
  box(root, finish, 3.68, 0.49, 3.68, 0.17, 0, -0.28, 0);
  box(root, dark, 3.42, 0.12, 3.42, 0.1, 0, -0.035, 0);
  box(root, accent, 0.68, 0.055, 0.03, 0.01, -1.15, -0.25, 1.84);
  const ivory = metal(0xfbf4dd, 0.05, 0.55),
    keys = [];
  for (let i = 0; i < 16; i++) {
    const x = ((i % 4) - 1.5) * 0.83,
      z = (Math.floor(i / 4) - 1.5) * 0.83;
    box(root, silver, 0.58, 0.18, 0.58, 0.045, x, 0.09, z);
    box(root, accent, 0.14, 0.33, 0.34, 0.02, x, 0.25, z);
    box(root, accent, 0.34, 0.33, 0.14, 0.02, x, 0.25, z);
    const key = group(root, x, 0.46, z);

    const spring = new T.CatmullRomCurve3(
      Array.from(
        { length: 50 },
        (_, j) => new T.Vector3(0.155 * Math.cos(j * 0.52), 0.14 + j * 0.006, 0.155 * Math.sin(j * 0.52)),
      ),
    );
    mesh(root, new T.TubeGeometry(spring, 50, 0.012, 5, false), silver, x, 0, z);
    box(key, i === 3 || i === 12 ? accent : i > 12 ? finish : ivory, 0.765, 0.39, 0.765, 0.09);
    const c = document.createElement('canvas');
    c.width = c.height = 96;
    const ctx = c.getContext('2d');
    ctx.fillStyle = i > 12 ? 'white' : '#161819';
    ctx.textAlign = 'center';
    ctx.font = 'bold 43px monospace';
    ctx.fillText(String(i + 1).padStart(2, '0'), 48, 63);
    const decal = mesh(
      key,
      new T.PlaneGeometry(0.48, 0.48),
      new T.MeshBasicMaterial({ map: new T.CanvasTexture(c), transparent: true }),
      0,
      0.2,
      0,
    );
    decal.rotation.x = -pi / 2;
    keys.push(key);
  }
  const stem = group(root, -0.415, 0.32, 0.415);
  const plate = group(root, 1.26, 0.07, 1.26);
  return (p, k, v) => {
    keys.forEach((key, i) => {
      const diagonal = (i % 4) + Math.floor(i / 4);
      key.position.y =
        0.37 +
        k(0, v.separation, 0, 0) * (p < 1 ? smooth((p - diagonal * 0.055) / 0.66) : 1) -
        (i === v.action ? 0.145 : 0) * k(0, 0, 0, 1) +
        k(0, 0, v.opening, 0) * (0.5 + 0.5 * Math.cos(1.32 * diagonal - p * 9));
    });
    root.position.y = k(0, -0.16, -0.11, 0);
    root.rotation.order = 'XYZ';
    root.rotation.set(k(0.86, 0.31, 0.64, pi / 2), k(-0.5, 0.48, -0.36, 0), 0);
    root.scale.setScalar(k(0.365, 0.34, 0.36, 0.45));
    return [...keys, stem, plate];
  };
}

function solenne({ root, accent, finish, dark }) {
  const brass = metal(0xd99d49, 0.9, 0.21);
  lathe(root, brass, [
    [0, -1.62],
    [0.75, -1.62],
    [0.78, -1.55],
    [0.72, -1.49],
    [0.2, -1.42],
    [0.12, -1.33],
    [0.12, 0.03],
    [0, 0.03],
  ]);
  tube(root, dark, 0.74, 0.055, 0, -1.64, 0);
  tube(root, brass, 0.43, 0.13, 0, 0.02, 0);
  const bulb = metal(0xfff4df, 0.01, 0.35);
  bulb.emissive.set(0xffbd68);
  const globe = ball(root, bulb, 0.55, 0, 0.68, 0);
  const light = attach(root, new T.PointLight(0xffac53, 1, 4), 0, 0.77, 0);
  finish.metalness = 0.33;
  accent.metalness = 0.45;
  const petals = [];
  for (let layer = 0; layer < 2; layer++)
    for (let i = 0; i < 6; i++) {
      const axis = group(root);
      axis.rotation.y = ((i + layer * 0.5) * tau) / 6;
      const pivot = group(axis, 0, 0.04, 0.33 - layer * 0.08);
      surface(pivot, layer ? accent : finish, (u, t) => {
        const a = (u - 0.5) * 2,
          w = 0.13 + 0.56 * Math.sin(pi * t) ** 0.78;
        return [a * w, t * (1.8 - layer * 0.36), 0.55 * Math.sin(t * pi) - 0.19 * a * a * w];
      });
      petals.push({ pivot, layer, i, tip: group(pivot, 0, 1.72 - layer * 0.36, 0.04) });
    }
  return (p, k, v) => {
    petals.forEach(
      ({ pivot, layer, i }) =>
        (pivot.rotation.x =
          (p < 1
            ? T.MathUtils.lerp(0.14, v.separation, smooth((p - i * 0.043 - layer * 0.15) / 0.63))
            : k(0.14, v.separation, 0.85, 0.24 + 0.44 * v.action)) * (layer ? 0.53 : 1)),
    );
    const power = k(0.04, 0.18, v.opening, v.action * v.opening);
    bulb.emissiveIntensity = power;
    light.intensity = power * 2.7;
    root.rotation.set(k(0.13, 0.49, 1.49, 0.055), p * 1.3, 0);
    root.position.y = k(0, 0, -0.02, -0.05);
    root.scale.setScalar(k(0.49, 0.405, 0.46, 0.465));
    return [petals[3].tip, globe, petals[6].tip];
  };
}

function gimbal({ root, accent, finish, silver, dark }) {
  const rings = [root],
    pins = [];
  for (let i = 0; i < 3; i++) {
    const frame = group(rings[i]),
      r = 1.68 - i * 0.38;
    hoop(frame, i === 1 ? silver : finish, r, 0.099);
    hoop(frame, dark, r - 0.085, 0.021);
    for (const side of [-1, 1]) {
      const axle = group(frame);
      axle.rotation.z = i === 1 ? pi / 2 : 0;
      tube(axle, dark, 0.066, 0.42, 0, side * (r - 0.19), 0);
      const pin = ball(axle, accent, 0.126, 0, side * r, 0);
      if (side === (i === 2 ? -1 : 1)) pins.push(pin);
    }
    rings.push(frame);
  }
  const rotor = group(rings[3]);
  tube(rotor, silver, 0.065, 1.5);
  const gem = mesh(rotor, new T.OctahedronGeometry(0.65, 1), accent);
  gem.scale.y = 1.16;
  accent.flatShading = true;
  hoop(rotor, finish, 0.69, 0.04).rotation.x = pi / 2;
  radial(rings[1], 60, (g, i) => box(g, dark, 0.02, i % 5 ? 0.05 : 0.14, 0.022, 0, 0, 1.68, 0.098));
  return (p, k, v) => {
    const offset = (v.separation - 1) * k(0, 1, 0, 0);
    rings[1].rotation.set(k(0.46, 0, -0.66, 0.28), k(0.27, 0, 0.34, -0.38), 0);
    rings[2].rotation.y = k(1.16, 0, 0.67, 1.24) + offset;
    rings[3].rotation.x = k(1.05, 0, -1.14, 0.91) - offset;
    const bank = k(0, 0, 0, v.action);
    rings[1].rotation.x += bank * pi;
    rings[2].rotation.y -= bank * pi * 1.4;
    rings[3].rotation.x += bank * tau;
    rotor.rotation.y = (p * tau * v.opening) / 3 + bank * tau;
    rings[1].rotation.z = Math.sin(p * pi) * 0.36;
    root.rotation.z = k(-0.24, 0, 0.51, -0.64);
    root.scale.setScalar(k(0.465, 0.49, 0.55, 0.445));
    return pins;
  };
}

function vectorfx({ root, accent, finish, silver, dark }) {
  const housing = group(root),
    lip = group(root),
    fan = group(root);
  function shell(parent, mat, points) {
    const s = lathe(parent, mat, points);
    s.rotation.x = pi / 2;
    mat.side = T.DoubleSide;
  }
  shell(housing, finish, [
    [0.71, -1.44],
    [1, -1.12],
    [1.13, -0.36],
    [1.16, 0.53],
    [1.08, 0.53],
    [0.98, -0.61],
    [0.63, -1.44],
  ]);
  shell(housing, dark, [
    [0.43, -1.77],
    [0.72, -1.3],
    [0.61, -1.27],
    [0.34, -1.77],
  ]);
  shell(lip, silver, [
    [1.16, 0.53],
    [1.165, 0.8],
    [1.14, 0.94],
    [1.1, 0.99],
    [1.03, 0.97],
    [0.99, 0.89],
    [0.99, 0.52],
  ]);
  hoop(lip, accent, 1.151, 0.026, 0, 0, 0.58);
  for (let i = 0; i < 7; i++) hoop(housing, dark, 0.89 + i * 0.024, 0.025, 0, 0, -1.24 + i * 0.073);
  const attachment = group(housing, 0, 0.88, -1.2);
  const intake = group(lip, 0, 1.15, 0.76);
  radial(housing, 36, (pivot) => box(pivot, dark, 0.017, 0.019, 1.06, 0, 0, 1.145, -0.04));
  radial(lip, 48, (pivot) => ball(pivot, dark, 0.015, 0, 1.162, 0.72));
  const shaft = tube(root, dark, 0.12, 1);
  shaft.rotation.x = pi / 2;
  const bladeMat = metal(0x9da5b4, 0.91, 0.32);
  radial(fan, 12, (g) =>
    surface(g, bladeMat, (u, t) => [
      (u - 0.5) * (0.12 + 0.255 * t) + 0.31 * t * t,
      0.23 + 0.69 * t,
      (u - 0.5) * 0.26 + 0.14 * t,
    ]),
  );
  shell(fan, dark, [
    [0.29, -0.19],
    [0.295, 0.12],
    [0.23, 0.28],
    [0.1, 0.39],
    [0.001, 0.42],
  ]);
  const path = Array.from({ length: 64 }, (_, i) => {
    const t = i / 63;
    return new T.Vector3(0.21 * t * Math.cos(9 * t), 0.21 * t * Math.sin(9 * t), 0.43 - 0.115 * t * t);
  });
  mesh(fan, new T.TubeGeometry(new T.CatmullRomCurve3(path), 64, 0.022, 6, false), accent);
  return (p, k, v) => {
    const spread = k(0, v.separation, 0, 0);
    housing.position.z = -spread;
    fan.position.z = 0.32 + 0.43 * spread;
    const shaftEnd = housing.position.z - 1.47;
    shaft.scale.y = fan.position.z - shaftEnd;
    shaft.position.z = (fan.position.z + shaftEnd) / 2;
    lip.position.z = 1.32 * spread;
    fan.rotation.z = (p * v.opening * tau) / 3 + k(0, 0, 0, v.action * tau * 1.8);
    root.rotation.set(k(-0.25, 0.12, 0, 0), k(-0.68, -1.21, 0, -1.79), k(0.13, -0.16, 0, 0), 'YXZ');
    // Keep the exhaust inside the frame, even halfway through the turn.
    const angle = Math.abs(root.rotation.y);
    const extent = Math.max(
      1.17 * Math.cos(angle) + (1.14 + spread) * Math.sin(angle),
      0.74 * Math.cos(angle) + (1.77 + spread) * Math.sin(angle),
    );
    root.scale.setScalar(Math.min(0.96 / extent, k(0.485, 0.328, 0.81, 0.395)));
    return [intake, fan, attachment];
  };
}

function smooth(value) {
  const t = T.MathUtils.clamp(value, 0, 1);
  return t * t * (3 - 2 * t);
}

const builders = { vela, pulsepad, solenne, gimbal, vectorfx };
export function createScrollModel(host, id) {
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('webgl2', { alpha: true, antialias: true });
  if (!context) return null;
  const renderer = new T.WebGLRenderer({ canvas, context, alpha: true, antialias: true });
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.85;
  host.appendChild(canvas);
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 50);
  camera.position.z = 12;
  const envScene = new RoomEnvironment(),
    pmrem = new T.PMREMGenerator(renderer);
  const env = pmrem.fromScene(envScene, 0.04);
  scene.environment = env.texture;
  scene.environmentIntensity = 0.72;
  pmrem.dispose();
  envScene.dispose();
  const key = attach(scene, new T.DirectionalLight(0xfff3dc, 2.25), -3, 5, 4);
  attach(scene, new T.DirectionalLight(0xa3cfff, 3), 3, 3, -4);
  const stage = group(scene),
    root = group(stage),
    accent = metal(0xffffff, 0.38),
    finish = metal(0xffffff, 0.64);
  const pose = builders[id]({ root, accent, finish, silver: metal(0xc5c6cc), dark: metal(0x161923) });
  return {
    resize(w, h) {
      renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
      renderer.setSize(w, h, false);
      camera.left = -w / h;
      camera.right = w / h;
      camera.updateProjectionMatrix();
      stage.scale.setScalar(Math.min(1, w / h));
    },
    draw(p, v) {
      const index = Math.min(Math.floor(p), 2),
        f = p - index;
      const k = (...values) => T.MathUtils.lerp(values[index], values[index + 1], f * f * (3 - 2 * f));
      finish.color.set(v.coating);
      accent.color.set(v.accent);
      key.position.x = k(-3, 1, -2, 3);
      const anchors = pose(p, k, v);
      if (id === 'solenne') {
        scene.environmentIntensity = k(0.82, 0.6, 0.34, 0.14 + v.action * 0.36);
        key.intensity = k(2.8, 1.8, 0.4, 0.25 + v.action);
      }
      renderer.render(scene, camera);
      return anchors.map((obj) => {
        const point = obj.getWorldPosition(new T.Vector3()).project(camera);
        return [(point.x + 1) * 50, (1 - point.y) * 50];
      });
    },
    dispose() {
      const materials = new Set();
      scene.traverse((o) => {
        o.geometry?.dispose();
        if (o.material) materials.add(o.material);
      });
      materials.forEach((m) => {
        m.map?.dispose();
        m.dispose();
      });
      env.dispose();
      renderer.dispose();
      canvas.remove();
    },
  };
}
