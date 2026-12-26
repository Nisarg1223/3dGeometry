import * as T from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

const tau = Math.PI * 2;
const smooth = (t) => t * t * (3 - 2 * t);

// Wrap the engraving round the front face, leaving a clear optical path.
function faceMap() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 1024;
  const c = canvas.getContext('2d');
  c.translate(512, 512);
  c.fillStyle = '#17181c';
  c.fillRect(-512, -512, 1024, 1024);
  c.fillStyle = '#efeee9';
  c.textAlign = 'center';
  c.font = 'bold 29px Arial';
  for (const [text, angle] of [
    ['I R I S   /   0 1', 0],
    ['3 5  m m', 1.57],
    ['C I N E   P R I M E', Math.PI],
    ['Ø  7 7', -1.57],
  ]) {
    [...text].forEach((letter, i) => {
      c.save();
      c.rotate(angle + (i - (text.length - 1) / 2) * 0.047);
      c.fillText(letter, 0, -434);
      c.restore();
    });
  }
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}

// A thin coating over the real iris. The glints move with the viewing angle.
function glass() {
  return new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { tint: { value: new T.Color() }, opacity: { value: 1 } },
    vertexShader: `varying vec2 p;varying vec3 n;
   void main(){p=uv*2.-1.; n=normalMatrix*normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec2 p; varying vec3 n; uniform vec3 tint;uniform float opacity;
   float spot(vec2 pos,vec2 size){vec2 d=(p-pos)/size;return exp(-dot(d,d));}
   void main(){
    float r=length(p);
    vec2 shift=n.xy*.28;
    vec3 col=vec3(.004,.007,.017);
    col+=tint*(spot(vec2(-.34,.59)+shift,vec2(.66,.26))*.94+.17*spot(vec2(.4,-.4),vec2(.42)));
    col+=vec3(.04,.54,.63)*spot(vec2(.48,-.61)+shift,vec2(.31,.19));
    col+=vec3(.9,.35,.11)*spot(vec2(-.57,-.5)-shift,vec2(.19,.28))*.36;
    col+=vec3(.67,.79,1.)*spot(vec2(-.26,.48)+shift,vec2(.095,.046));
    col+=tint*(.32*pow(r,6.)+.64*exp(-abs(r-.91)*95.)+.29*exp(-abs(r-.67)*110.));
    gl_FragColor=vec4(col,opacity*(.85+.14*r));
    #include <colorspace_fragment>
   }`,
  });
}

export function createLens(host) {
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('webgl2', { alpha: true, antialias: true });
  if (!context) return null;
  const renderer = new T.WebGLRenderer({ canvas, context, alpha: true, antialias: true });
  host.appendChild(canvas);
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-2, 2, 2, -2, 0.1, 50);
  camera.position.z = 12;
  const room = new RoomEnvironment(),
    pmrem = new T.PMREMGenerator(renderer);
  const env = pmrem.fromScene(room, 0.035);
  scene.environment = env.texture;
  room.dispose();
  pmrem.dispose();
  const key = new T.DirectionalLight(0xfff2df, 2.7);
  key.position.set(-4, 5, 2);
  const rim = new T.DirectionalLight(0xb7cdff, 4);
  rim.position.set(3, 3, -4);
  const root = new T.Group();
  scene.add(root, key, rim);
  const parts = Array.from({ length: 5 }, () => {
    const g = new T.Group();
    root.add(g);
    return g;
  });
  const [mount, barrel, iris, focus, front] = parts;
  const metal = (color, roughness = 0.35, metalness = 0.82) =>
    new T.MeshStandardMaterial({ color, roughness, metalness });
  const dark = metal(0x222328),
    edge = metal(0x55565b, 0.26),
    black = metal(0x08090c, 0.46, 0.4),
    silver = metal(0xb6b6b7, 0.22),
    mark = metal(0xff632d, 0.36, 0.2);
  const white = new T.MeshBasicMaterial({ color: 0xe8e6dc });
  function add(parent, geometry, material, z) {
    const mesh = new T.Mesh(geometry, material);
    mesh.position.z = z;
    parent.add(mesh);
    return mesh;
  }
  // Bevelled annuli built around the local optical axis (+Z).
  function ring(parent, z, r, h, mat, hole = 0.72) {
    const m = Math.min(0.018, h * 0.24, (r - hole) * 0.3),
      d = h / 2;
    const profile = [
      [hole, -d],
      [r - m, -d],
      [r, -d + m],
      [r, d - m],
      [r - m, d],
      [hole, d],
      [hole, -d],
    ];
    const geometry = new T.LatheGeometry(
      profile.map(([x, y]) => new T.Vector2(x, y)),
      112,
    );
    geometry.rotateX(Math.PI / 2);
    return add(parent, geometry, mat, z);
  }
  function ticks(parent, z, r, n, width, length, mat, skip = 0) {
    const geo = new T.BoxGeometry(width, 0.022, length);
    const mesh = new T.InstancedMesh(geo, mat, n);
    const dummy = new T.Object3D();
    for (let i = 0; i < n; i++) {
      const a = (i * tau) / n;
      dummy.position.set(-Math.sin(a) * r, Math.cos(a) * r, z);
      dummy.rotation.z = a;
      dummy.scale.z = skip && i % skip === 0 ? 1.9 : 1;
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    parent.add(mesh);
  }
  ring(mount, -1.03, 0.91, 0.21, silver);
  ring(mount, -1.15, 0.84, 0.05, black);
  ring(mount, -0.88, 1, 0.1, dark);
  ticks(mount, -0.88, 1, 12, 0.075, 0.056, black);
  ring(barrel, -0.57, 1.06, 0.51, dark);
  ring(barrel, -0.79, 1.075, 0.035, edge);
  ring(barrel, -0.73, 1.07, 0.034, mark);
  ticks(barrel, -0.55, 1.057, 96, 0.018, 0.09, white, 4);
  ring(barrel, -0.37, 1.085, 0.08, black);
  ring(iris, -0.13, 1.04, 0.38, black, 0.78);
  ring(iris, 0.06, 1.055, 0.04, silver, 0.79);
  ring(iris, 0.002, 0.81, 0.08, edge, 0.77);
  // Each blade spans one ninth of the iris. Its inner edge follows a
  // rotating regular nonagon while the outer arc stays under the housing.
  const blades = [],
    steps = 12,
    sector = tau / 9;
  for (let i = 0; i < 9; i++) {
    const geo = new T.BufferGeometry(),
      indices = [];
    const positions = new T.BufferAttribute(new Float32Array((steps + 1) * 6), 3);
    geo.setAttribute('position', positions);
    for (let j = 0; j <= steps; j++) {
      const a = (j * sector) / steps;
      positions.setXYZ(2 * j + 1, 0.8 * Math.cos(a), 0.8 * Math.sin(a), 0);
      const k = 2 * j;
      if (j < steps) indices.push(k, k + 1, k + 2, k + 2, k + 1, k + 3);
    }
    geo.setIndex(indices);
    const blade = add(iris, geo, metal(new T.Color().setScalar(0.012 + i * 0.009), 0.46, 0.54), -0.025);
    blade.rotation.z = i * sector;
    blade.material.metalness = 0.35;
    blades.push(geo);
  }
  function aperture(opening) {
    const twist = (0.75 - opening) * 1.6;
    for (const geometry of blades) {
      const positions = geometry.attributes.position;
      for (let j = 0; j <= steps; j++) {
        const u = j / steps;
        positions.setXYZ(
          j * 2,
          opening * T.MathUtils.lerp(Math.cos(twist), Math.cos(twist + sector), u),
          opening * T.MathUtils.lerp(Math.sin(twist), Math.sin(twist + sector), u),
          0,
        );
      }
      positions.needsUpdate = true;
    }
  }
  aperture(0.68);
  blades.forEach((geometry) => geometry.computeVertexNormals());
  add(iris, new T.CircleGeometry(0.79, 96), new T.MeshBasicMaterial({ color: 0x020207 }), -0.29);
  ring(focus, 0.39, 1.14, 0.52, dark, 0.81);
  ring(focus, 0.14, 1.13, 0.055, edge, 0.83);
  ring(focus, 0.61, 1.155, 0.06, edge, 0.82);
  ticks(focus, 0.38, 1.147, 144, 0.029, 0.37, edge);
  ring(front, 0.86, 1.16, 0.39, dark, 0.82);
  ring(front, 0.69, 1.175, 0.027, mark, 0.84);
  ring(front, 1.055, 1.17, 0.045, edge, 1.13);
  ring(front, 0.98, 0.91, 0.16, black, 0.78);
  for (let i = 0; i < 6; i++) ring(front, 1.049 - i * 0.018, 0.93 - i * 0.019, 0.016, dark, 0.9 - i * 0.019);
  const map = faceMap();
  const face = new T.RingGeometry(0.928, 1.13, 128);
  add(front, face, new T.MeshBasicMaterial({ map }), 1.061);
  const notch = add(front, new T.BoxGeometry(0.053, 0.133, 0.012), mark, 1.067);
  notch.position.set(0.726, 0.726, 1.067);
  notch.rotation.z = -0.785;
  const lens = glass();
  add(front, new T.CircleGeometry(0.804, 128), lens, 0.945);
  const rearGlass = glass();
  add(barrel, new T.CircleGeometry(0.74, 96), rearGlass, -0.304);
  return {
    resize(w, h) {
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
      renderer.setSize(w, h, false);
      const aspect = w / h;
      camera.left = -aspect;
      camera.right = aspect;
      camera.top = 1;
      camera.bottom = -1;
      camera.updateProjectionMatrix();
    },
    draw(p, v) {
      const chapter = Math.min(2, Math.floor(p)),
        t = smooth(p - chapter);
      const track = (...stops) => T.MathUtils.lerp(stops[chapter], stops[chapter + 1], t);
      const spread = track(0, 1, 0, 0) * v.separation;
      const inspect = track(0, 0, 1, 0);
      const opening = track(0.68, 0.59, v.opening, 0.67);
      mark.color.set(v.accent);
      for (const coating of [lens, rearGlass]) coating.uniforms.tint.value.set(v.coating);
      lens.uniforms.opacity.value = 1 - 0.86 * inspect;
      parts.forEach((part, i) => {
        part.position.z = (i - 2) * spread * 0.73;
      });
      root.rotation.set(
        track(-0.36, 0.23, 0, 0.37),
        track(-0.64, -1.18, 0, 0.73),
        track(-0.23, 0.28, 0, -0.18),
        'YXZ',
      );
      focus.rotation.z = p * 1.9;
      iris.rotation.z = inspect * 0.52;
      aperture(opening);
      // Fit the projected cylinder throughout the transition, including at
      // intermediate angles where it is wider than either endpoint.
      const axis = new T.Vector3(0, 0, 1).applyQuaternion(root.quaternion);
      const extent = (n) => 1.18 * Math.sqrt(Math.max(0, 1 - n * n)) + (1.18 + 1.46 * spread) * Math.abs(n);
      const fit = Math.min(camera.right / extent(axis.x), 1 / extent(axis.y));
      root.scale.setScalar(Math.min(fit * 0.94, Math.min(1, camera.right) * track(0.55, 0.32, 0.77, 0.55)));
      renderer.render(scene, camera);
    },
    dispose() {
      const materials = new Set();
      scene.traverse((o) => {
        o.geometry?.dispose();
        if (o.material) materials.add(o.material);
        if (o.isInstancedMesh) o.dispose();
      });
      materials.forEach((m) => m.dispose());
      map.dispose();
      env.dispose();
      renderer.dispose();
      canvas.remove();
    },
  };
}
